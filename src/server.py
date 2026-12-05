import json
import os
import subprocess
import sys
import threading
import time
import webbrowser
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent.parent
DOCS_DIR = BASE_DIR / "docs"
MAIN_SCRIPT = BASE_DIR / "src" / "main.py"

HOST = "127.0.0.1"
PORT = 8000

state_lock = threading.Lock()
update_state = {
    "running": False,
    "run_id": 0,
    "last_line": "",
    "last_exit_code": None,
    "started_at": None,
    "finished_at": None,
}


def run_update_worker(run_id):
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    env["PYTHONUNBUFFERED"] = "1"

    cmd = [sys.executable, "-u", str(MAIN_SCRIPT)]
    print(f"\n=== Avvio aggiornamento #{run_id} dalla webapp ===", flush=True)

    try:
        proc = subprocess.Popen(
            cmd,
            cwd=str(BASE_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            env=env,
        )

        if proc.stdout:
            for raw_line in proc.stdout:
                line = raw_line.strip()
                if line:
                    print(line, flush=True)
                    with state_lock:
                        update_state["last_line"] = line

        exit_code = proc.wait()
    except Exception as exc:
        print(f"[ERRORE SERVER] Impossibile avviare src/main.py: {exc}", flush=True)
        with state_lock:
            update_state["last_line"] = f"Errore avvio script: {exc}"
        exit_code = 1

    with state_lock:
        update_state["running"] = False
        update_state["last_exit_code"] = exit_code
        update_state["finished_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")

    print(f"=== Aggiornamento #{run_id} terminato (codice {exit_code}) ===\n", flush=True)


class WatchlistHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DOCS_DIR), **kwargs)

    def log_message(self, format_str, *args):
        # Evita di riempire la console con il polling continuo di /api/status
        if args and "/api/status" in str(args[0]):
            return
        super().log_message(format_str, *args)

    def send_json(self, status_code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/status":
            with state_lock:
                payload = {"available": True, **update_state}
            self.send_json(200, payload)
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/update":
            self.send_json(404, {"error": "Endpoint non trovato"})
            return

        content_length = int(self.headers.get("Content-Length") or 0)
        if content_length > 0:
            self.rfile.read(content_length)

        with state_lock:
            if update_state["running"]:
                payload = {"started": False, "already_running": True, **update_state}
                self.send_json(200, payload)
                return

            update_state["running"] = True
            update_state["run_id"] += 1
            run_id = update_state["run_id"]
            update_state["last_line"] = "Avvio aggiornamento watchlist..."
            update_state["last_exit_code"] = None
            update_state["started_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
            update_state["finished_at"] = None
            payload = {"started": True, "already_running": False, **update_state}

        thread = threading.Thread(target=run_update_worker, args=(run_id,), daemon=True)
        thread.start()
        self.send_json(200, payload)


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True


def main():
    url = f"http://localhost:{PORT}"
    try:
        server = ReusableThreadingHTTPServer((HOST, PORT), WatchlistHandler)
    except OSError as exc:
        print(f"[ERRORE] La porta {PORT} è già occupata ({exc}). Chiudi eventuali altre finestre di avvia_webapp.bat.")
        sys.exit(1)

    print(f"Webapp avviata su {url}")
    print("Puoi aggiornare la watchlist direttamente dal pulsante nella pagina.")
    print("Lascia aperta questa finestra finché usi la webapp (Ctrl+C per chiudere).\n")

    if "--open" in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nChiusura server locale...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()