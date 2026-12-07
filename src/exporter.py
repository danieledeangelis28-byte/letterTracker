import json
from datetime import datetime, timezone

import config


def save_webapp_data(
    source,
    movies,
    errors,
    users=None,
    social=None,
    sync_mode="full",
    previous_full_sync_at=None,
):
    has_errors = len(errors) > 0
    if has_errors and not movies:
        status = "error"
    elif has_errors:
        status = "warning"
    else:
        status = "ok"

    now_iso = datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")
    full_sync_at = now_iso if sync_mode != "targeted" else (previous_full_sync_at or now_iso)

    payload = {
        "updated_at": now_iso,
        "full_sync_at": full_sync_at,
        "sync_mode": sync_mode,
        "username": config.LETTERBOXD_USERNAME or "non impostato",
        "users": users or [],
        "social": social or [],
        "source": source,
        "status": status,
        "errors": errors,
        "movies": movies,
    }

    config.OUTPUT_JSON_FILE.parent.mkdir(parents=True, exist_ok=True)
    config.OUTPUT_JSON_FILE.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return payload