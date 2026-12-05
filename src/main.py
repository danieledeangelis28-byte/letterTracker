import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import checker
import exporter
import scraper


def main():
    try:
        result = scraper.get_watchlist_with_details()
        errors = result["errors"]
        movies = checker.check_streaming_availability(result["movies"], errors)

        payload = exporter.save_webapp_data(
            source=result["source"],
            movies=movies,
            errors=errors,
            users=result.get("users", []),
            social=result.get("social", []),
        )
    except Exception as exc:
        payload = exporter.save_webapp_data(
            source="errore_imprevisto",
            movies=[],
            errors=[
                {
                    "code": "UNEXPECTED_ERROR",
                    "stage": "main",
                    "message": f"Errore imprevisto durante l'esecuzione: {exc}",
                }
            ],
        )
        print(f"[ERRORE IMPREVISTO] {exc}", file=sys.stderr)
        sys.exit(1)

    available_count = sum(1 for m in payload["movies"] if m.get("platforms"))
    print(
        f"\nCompletato! Stato: {payload['status']} | "
        f"Utenti: {len(payload.get('users', []))} | "
        f"Titoli unici salvati: {len(payload['movies'])} | "
        f"Disponibili su Netflix/Prime/Disney+: {available_count} | "
        f"Errori/Avvisi: {len(payload['errors'])}"
    )
    for err in payload["errors"]:
        print(f" - [{err['code']}] ({err['stage']}) {err['message']}")


if __name__ == "__main__":
    main()