import os
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import checker
import exporter
import scraper


def parse_slug_list_env(var_name):
    raw = os.getenv(var_name, "").strip()
    if not raw:
        return []
    parts = [p.strip().lower() for p in re.split(r"[,\s]+", raw) if p.strip()]
    seen = set()
    cleaned = []
    for slug in parts:
        if slug not in seen:
            seen.add(slug)
            cleaned.append(slug)
    return cleaned


def main():
    sync_mode = os.getenv("SYNC_MODE", "full").strip().lower()
    if sync_mode not in ("full", "targeted"):
        sync_mode = "full"

    if os.getenv("UPDATE_USERS_LIST", "").strip().lower() == "true":
        sync_mode = "full"

    target_slugs = parse_slug_list_env("TARGET_SLUGS")
    removed_slugs = parse_slug_list_env("REMOVED_SLUGS")

    print(
        f"Modalità esecuzione: {sync_mode} | "
        f"Nuovi segnalati: {len(target_slugs)} | Rimossi segnalati: {len(removed_slugs)}"
    )

    try:
        result = scraper.get_watchlist_with_details(
            sync_mode=sync_mode,
            target_slugs=target_slugs,
            removed_slugs=removed_slugs,
        )
        errors = result["errors"]
        movies = checker.check_streaming_availability(
            result["movies"],
            errors,
            sync_mode=sync_mode,
            target_slugs=result.get("effective_target_slugs"),
            existing_movies_by_slug=result.get("existing_movies_by_slug"),
        )

        payload = exporter.save_webapp_data(
            source=result["source"],
            movies=movies,
            errors=errors,
            users=result.get("users", []),
            social=result.get("social", []),
            sync_mode=sync_mode,
            previous_full_sync_at=result.get("previous_full_sync_at"),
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
            sync_mode=sync_mode,
        )
        print(f"[ERRORE IMPREVISTO] {exc}", file=sys.stderr)
        sys.exit(1)

    available_count = sum(1 for m in payload["movies"] if m.get("platforms"))
    print(
        f"\nCompletato ({sync_mode})! Stato: {payload['status']} | "
        f"Utenti: {len(payload.get('users', []))} | "
        f"Titoli unici salvati: {len(payload['movies'])} | "
        f"Disponibili su Netflix/Prime/Disney+: {available_count} | "
        f"Errori/Avvisi: {len(payload['errors'])}"
    )
    for err in payload["errors"]:
        print(f" - [{err['code']}] ({err['stage']}) {err['message']}")


if __name__ == "__main__":
    main()