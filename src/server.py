import json
import subprocess
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import config
import scraper

STATE_LOCK = threading.Lock()
UPDATE_STATE = {
    "running": False,
    "last_line": "",
    "last_exit_code": None,
}


def run_update_job():
    cmd = [sys.executable, "-u", str(Path(__file__).resolve().parent / "main.py")]
    try:
        proc = subprocess.Popen(
            cmd,
            cwd=str(config.BASE_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        for line in proc.stdout:
            cleaned = line.strip()
            if cleaned:
                print(cleaned)
                with STATE_LOCK:
                    UPDATE_STATE["last_line"] = cleaned
        proc.wait()
        with STATE_LOCK:
            UPDATE_STATE["last_exit_code"] = proc.returncode
            UPDATE_STATE["running"] = False
    except Exception as exc:
        with STATE_LOCK:
            UPDATE_STATE["last_line"] = f"Errore avvio script: {exc}"
            UPDATE_STATE["last_exit_code"] = 1
            UPDATE_STATE["running"] = False


class WatchlistRequestHandler(SimpleHTTPRequestHandler):
    def _send_json(self, status_code, payload):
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
            with STATE_LOCK:
                snapshot = dict(UPDATE_STATE)
            self._send_json(200, snapshot)
            return
        if parsed.path == "/api/users":
            state = scraper.load_tracked_users_state()
            self._send_json(200, {"extra_users": state["extra_users"]})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/users":
            length = int(self.headers.get("Content-Length", "0") or "0")
            raw = self.rfile.read(length).decode("utf-8", errors="replace") if length > 0 else "{}"
            try:
                body = json.loads(raw)
            except json.JSONDecodeError:
                self._send_json(400, {"error": "JSON non valido"})
                return
            extra_users = body.get("extra_users") if isinstance(body.get("extra_users"), list) else []
            saved = scraper.save_tracked_users_state(extra_users)
            self._send_json(200, {"ok": True, "extra_users": saved["extra_users"]})
            return

        if parsed.path == "/api/update":
            with STATE_LOCK:
                if not UPDATE_STATE["running"]:
                    UPDATE_STATE["running"] = True
                    UPDATE_STATE["last_line"] = "Avvio aggiornamento watchlist..."
                    UPDATE_STATE["last_exit_code"] = None
                    threading.Thread(target=run_update_job, daemon=True).start()
                snapshot = dict(UPDATE_STATE)
            self._send_json(200, snapshot)
            return

        self._send_json(404, {"error": "Endpoint non trovato"})


def main():
    port = 8000
    handler = partial(WatchlistRequestHandler, directory=str(config.DOCS_DIR))
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    print(f"Server Watchlist Tracker attivo su http://localhost:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nChiusura server.")


if __name__ == "__main__":
    main()