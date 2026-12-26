import json
import time
from datetime import datetime, timedelta, timezone

import requests

import config


def make_error(code, stage, message):
    return {"code": code, "stage": stage, "message": message}


def load_json_dict(path):
    if not path.exists():
        return {}
    raw = path.read_text(encoding="utf-8").strip()
    if not raw:
        return {}
    try:
        data = json.loads(raw)
        return data if isinstance(data, dict) else {}
    except json.JSONDecodeError:
        return {}


def save_json_dict(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def parse_iso_utc(raw_value):
    if not raw_value:
        return None
    try:
        dt = datetime.fromisoformat(raw_value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        return None


def prune_daily_timestamps(streaming_cache, now_utc):
    meta = streaming_cache.setdefault("_meta", {})
    raw_list = meta.get("call_timestamps")
    if not isinstance(raw_list, list):
        raw_list = []

    cutoff = now_utc - timedelta(hours=24)
    recent = []
    for ts in raw_list:
        dt = parse_iso_utc(ts)
        if dt and dt > cutoff:
            recent.append(dt.isoformat(timespec="seconds"))

    meta["call_timestamps"] = recent
    return recent


def record_motn_call(streaming_cache, now_utc):
    meta = streaming_cache.setdefault("_meta", {})
    timestamps = meta.setdefault("call_timestamps", [])
    timestamps.append(now_utc.isoformat(timespec="seconds"))


def tmdb_get(session, path, params=None):
    url = f"https://api.themoviedb.org/3{path}"
    query = dict(params or {})
    headers = {"Accept": "application/json"}
    key = config.TMDB_API_KEY

    if key.startswith("eyJ") and len(key) > 60:
        headers["Authorization"] = f"Bearer {key}"
    else:
        query["api_key"] = key

    resp = session.get(url, params=query, headers=headers, timeout=config.REQUEST_TIMEOUT)
    if resp.status_code == 429:
        time.sleep(2)
        resp = session.get(url, params=query, headers=headers, timeout=config.REQUEST_TIMEOUT)
    return resp


def extract_result_year(item, media_type):
    date_field = "release_date" if media_type == "movie" else "first_air_date"
    date_str = item.get(date_field) or ""
    if len(date_str) >= 4 and date_str[:4].isdigit():
        return int(date_str[:4])
    return None


def resolve_tmdb_id(session, movie, errors):
    title = movie.get("title")
    year = movie.get("year")
    if not title:
        return None, None

    for media_type in ("movie", "tv"):
        params = {"query": title, "language": "it-IT"}
        if year:
            params["year" if media_type == "movie" else "first_air_date_year"] = year
        try:
            resp = tmdb_get(session, f"/search/{media_type}", params=params)
        except requests.RequestException as exc:
            errors.append(
                make_error(
                    "TMDB_NETWORK",
                    "checker_tmdb",
                    f"Errore di rete cercando '{title}' su TMDB: {exc}",
                )
            )
            return None, None

        if resp.status_code == 401:
            errors.append(
                make_error(
                    "TMDB_401",
                    "checker_tmdb",
                    "Chiave TMDB_API_KEY non valida (HTTP 401). Controlla il file .env.",
                )
            )
            return "AUTH_ERROR", None

        if resp.status_code == 200:
            results = resp.json().get("results") or []
            if results:
                return results[0]["id"], media_type

    if year:
        for media_type in ("movie", "tv"):
            params = {"query": title, "language": "it-IT"}
            try:
                resp = tmdb_get(session, f"/search/{media_type}", params=params)
            except requests.RequestException:
                return None, None

            if resp.status_code == 401:
                return "AUTH_ERROR", None

            if resp.status_code == 200:
                results = resp.json().get("results") or []
                for item in results:
                    res_year = extract_result_year(item, media_type)
                    if res_year is not None and abs(res_year - year) <= 1:
                        return item["id"], media_type

    return None, None


def query_tmdb_details_and_providers(session, tmdb_id, tmdb_type, title):
    media_type = tmdb_type if tmdb_type in ("movie", "tv") else "movie"
    params = {
        "language": "it-IT",
        "append_to_response": "watch/providers",
    }
    try:
        resp = tmdb_get(session, f"/{media_type}/{tmdb_id}", params=params)
    except requests.RequestException as exc:
        return None, make_error(
            "TMDB_NETWORK",
            "checker_tmdb",
            f"Errore di rete TMDB per '{title}': {exc}",
        )

    if resp.status_code == 401:
        return "AUTH_ERROR", make_error(
            "TMDB_401",
            "checker_tmdb",
            "Chiave TMDB_API_KEY non valida (HTTP 401). Controlla il file .env.",
        )

    if resp.status_code == 429:
        return None, make_error(
            "TMDB_429",
            "checker_tmdb",
            f"Limite richieste TMDB superato (HTTP 429) su '{title}'.",
        )

    if resp.status_code == 404:
        return {
            "services": [],
            "tmdb_link": None,
            "genres": [],
            "runtime": None,
            "poster_url": None,
            "title_it": None,
            "original_title": None,
        }, None

    if resp.status_code != 200:
        return None, make_error(
            f"TMDB_{resp.status_code}",
            "checker_tmdb",
            f"Errore HTTP {resp.status_code} da TMDB per '{title}'.",
        )

    data = resp.json()

    raw_title_it = data.get("title") if media_type == "movie" else data.get("name")
    title_it = raw_title_it.strip() if isinstance(raw_title_it, str) and raw_title_it.strip() else None

    raw_original_title = data.get("original_title") if media_type == "movie" else data.get("original_name")
    original_title = (
        raw_original_title.strip()
        if isinstance(raw_original_title, str) and raw_original_title.strip()
        else None
    )

    genres = [g["name"].strip() for g in (data.get("genres") or []) if g.get("name")]
    tmdb_runtime = data.get("runtime") if isinstance(data.get("runtime"), int) and data.get("runtime") > 0 else None

    poster_path = data.get("poster_path")
    poster_url = f"https://image.tmdb.org/t/p/w342{poster_path}" if poster_path else None

    providers_root = (data.get("watch/providers") or {}).get("results") or {}
    region_data = providers_root.get(config.WATCH_REGION) or {}
    candidate_providers = (region_data.get("flatrate") or []) + (region_data.get("ads") or [])
    tmdb_link = region_data.get("link")

    found_ids = []
    for item in candidate_providers:
        provider_id = item.get("provider_id")
        canonical = config.TMDB_PROVIDER_MAP.get(provider_id)
        if not canonical:
            provider_name = (item.get("provider_name") or "").strip().lower()
            is_hbo_standalone = (
                provider_name in ("hbo max", "max")
                or provider_name.startswith("hbo max ")
                or provider_name.startswith("max ")
            ) and not any(
                excl in provider_name
                for excl in ("amazon", "channel", "apple", "sky", "now", "bundle")
            )
            if is_hbo_standalone:
                canonical = "hbo"
        if canonical and canonical not in found_ids:
            found_ids.append(canonical)

    return {
        "services": found_ids,
        "tmdb_link": tmdb_link,
        "genres": genres,
        "runtime": tmdb_runtime,
        "poster_url": poster_url,
        "title_it": title_it,
        "original_title": original_title,
    }, None


def query_motn_verification(session, tmdb_id, tmdb_type, title, source_label="both"):
    media_type = tmdb_type if tmdb_type in ("movie", "tv") else "movie"
    url = f"https://api.movieofthenight.com/v4/shows/{media_type}/{tmdb_id}"
    headers = {
        "X-API-Key": config.MOTN_API_KEY,
        "Accept": "application/json",
    }
    params = {"country": config.WATCH_REGION.lower()}

    try:
        resp = session.get(url, headers=headers, params=params, timeout=config.REQUEST_TIMEOUT)
    except requests.RequestException as exc:
        return None, make_error(
            "MOTN_NETWORK",
            "checker_motn",
            f"Errore di rete su Streaming Availability API per '{title}': {exc}",
        ), False

    if resp.status_code in (401, 403):
        return "STOP", make_error(
            f"MOTN_{resp.status_code}",
            "checker_motn",
            f"Chiave MOTN_API_KEY non valida o non autorizzata (HTTP {resp.status_code}). Verifica la chiave in .env.",
        ), True

    if resp.status_code == 429:
        return "STOP", make_error(
            "MOTN_429",
            "checker_motn",
            "Limite richieste raggiunto su Streaming Availability API (HTTP 429). I titoli rimanenti usano i dati disponibili.",
        ), True

    if resp.status_code == 404:
        return "NOT_FOUND", None, True

    if resp.status_code != 200:
        return None, make_error(
            f"MOTN_{resp.status_code}",
            "checker_motn",
            f"Errore HTTP {resp.status_code} su Streaming Availability API per '{title}'.",
        ), True

    data = resp.json()
    options = (data.get("streamingOptions") or {}).get(config.WATCH_REGION.lower()) or []

    verified_map = {}
    for opt in options:
        if opt.get("type") != "subscription":
            continue
        service_id = (opt.get("service") or {}).get("id")
        if service_id == "max":
            service_id = "hbo"
        if service_id not in config.PLATFORM_LABELS:
            continue

        link = opt.get("link")
        expires_soon = bool(opt.get("expiresSoon"))
        expires_on = opt.get("expiresOn")

        existing = verified_map.get(service_id)
        if not existing or (not existing.get("url") and link):
            verified_map[service_id] = {
                "id": service_id,
                "name": config.PLATFORM_LABELS[service_id],
                "url": link,
                "verified": True,
                "source": source_label,
                "expires_soon": expires_soon,
                "expires_on": expires_on,
            }

    return list(verified_map.values()), None, True


def is_hit_cache_fresh(entry, tmdb_services, now_utc):
    if not entry:
        return False
    if sorted(entry.get("tmdb_services") or []) != sorted(tmdb_services):
        return False
    checked_at = parse_iso_utc(entry.get("checked_at"))
    if not checked_at:
        return False
    return (now_utc - checked_at) < timedelta(hours=config.MOTN_HIT_CACHE_HOURS)


def is_miss_cache_fresh(entry, now_utc):
    if not entry:
        return False
    if entry.get("platforms"):
        return False
    checked_at = parse_iso_utc(entry.get("checked_at"))
    if not checked_at:
        return False
    return (now_utc - checked_at) < timedelta(days=config.MOTN_MISS_CACHE_DAYS)


def build_tmdb_only_platforms(service_ids, tmdb_link):
    return [
        {
            "id": sid,
            "name": config.PLATFORM_LABELS[sid],
            "url": tmdb_link,
            "verified": False,
            "source": "tmdb_only",
            "expires_soon": False,
            "expires_on": None,
        }
        for sid in service_ids
    ]


def check_streaming_availability(
    movies,
    errors,
    sync_mode="full",
    target_slugs=None,
    existing_movies_by_slug=None,
):
    if not movies:
        return movies

    is_targeted = sync_mode == "targeted"
    target_set = {s.strip().lower() for s in (target_slugs or []) if s and s.strip()}
    existing_map = existing_movies_by_slug or {}

    indices_to_check = []
    reused_count = 0

    for idx, movie in enumerate(movies):
        slug = (movie.get("slug") or "").strip().lower()
        prev = existing_map.get(slug)

        if is_targeted and prev and slug not in target_set and prev.get("checked") and prev.get("poster_url"):
            movie["checked"] = True
            movie["genres"] = prev.get("genres") or []
            movie["poster_url"] = prev.get("poster_url")
            movie["platforms"] = prev.get("platforms") or []
            if prev.get("title_it"):
                movie["title_it"] = prev.get("title_it")
            if prev.get("original_title"):
                movie["original_title"] = prev.get("original_title")
            if not movie.get("runtime_minutes") and prev.get("runtime_minutes"):
                movie["runtime_minutes"] = prev.get("runtime_minutes")
            if not movie.get("tmdb_id") and prev.get("tmdb_id"):
                movie["tmdb_id"] = prev.get("tmdb_id")
                movie["tmdb_type"] = prev.get("tmdb_type") or movie.get("tmdb_type")
            if not movie.get("rating") and prev.get("rating"):
                movie["rating"] = prev.get("rating")
                movie["vote_count"] = prev.get("vote_count") or 0
            reused_count += 1
        else:
            indices_to_check.append(idx)

    streaming_cache = load_json_dict(config.STREAMING_CACHE_FILE)
    streaming_cache_dirty = False

    if is_targeted and not indices_to_check:
        active_cache_keys = {
            f"{(m.get('tmdb_type') or 'movie')}/{m['tmdb_id']}"
            for m in movies
            if m.get("tmdb_id")
        }
        if active_cache_keys:
            stale_keys = [
                k for k in list(streaming_cache.keys())
                if k != "_meta" and k not in active_cache_keys
            ]
            if stale_keys:
                for k in stale_keys:
                    del streaming_cache[k]
                save_json_dict(config.STREAMING_CACHE_FILE, streaming_cache)
                print(f"Rimossi dalla cache streaming {len(stale_keys)} titoli non più in watchlist.")

        print(
            f"Modalità mirata: nessuna nuova ricerca sulle piattaforme "
            f"({reused_count} titoli invariati riutilizzati)."
        )
        return movies

    if not config.TMDB_API_KEY:
        errors.append(
            make_error(
                "TMDB_KEY_MISSING",
                "checker_tmdb",
                "Chiave TMDB_API_KEY mancante nel file .env: impossibile verificare la disponibilità in streaming.",
            )
        )
        return movies

    session = requests.Session()
    scraper_cache = load_json_dict(config.CACHE_FILE)
    scraper_cache_dirty = False

    now_utc = datetime.now(timezone.utc)
    recent_calls = prune_daily_timestamps(streaming_cache, now_utc)
    remaining_budget = max(0, config.MOTN_MAX_DAILY_CALLS - len(recent_calls))

    motn_enabled = bool(config.MOTN_API_KEY)
    motn_stopped = False

    if not motn_enabled:
        print("Nota: MOTN_API_KEY non impostata. Eseguo la verifica con la sola API TMDB.")

    mode_label = "mirata" if is_targeted else "completa"
    print(
        f"Fase 1/2 — Scansione TMDB Italia ({mode_label}) su {len(indices_to_check)} titoli "
        f"(riutilizzati da cache: {reused_count})..."
    )

    tmdb_info = {}
    unresolved_titles = []
    tmdb_hits = 0

    for progress_i, movie_idx in enumerate(indices_to_check, start=1):
        movie = movies[movie_idx]
        title = movie.get("title", "Senza titolo")
        tmdb_id = movie.get("tmdb_id")
        tmdb_type = movie.get("tmdb_type") or "movie"

        if not tmdb_id:
            resolved_id, resolved_type = resolve_tmdb_id(session, movie, errors)
            if resolved_id == "AUTH_ERROR":
                break
            if resolved_id:
                tmdb_id = resolved_id
                tmdb_type = resolved_type or "movie"
                movie["tmdb_id"] = tmdb_id
                movie["tmdb_type"] = tmdb_type
                slug = movie.get("slug")
                if slug and slug in scraper_cache:
                    scraper_cache[slug]["tmdb_id"] = tmdb_id
                    scraper_cache[slug]["tmdb_type"] = tmdb_type
                    scraper_cache_dirty = True

        if not tmdb_id:
            movie["checked"] = False
            movie["platforms"] = []
            unresolved_titles.append(title)
            continue

        tmdb_result, err = query_tmdb_details_and_providers(session, tmdb_id, tmdb_type, title)
        if tmdb_result == "AUTH_ERROR":
            errors.append(err)
            break
        if err:
            errors.append(err)
            movie["checked"] = False
            movie["platforms"] = []
            continue

        movie["checked"] = True
        movie["genres"] = tmdb_result["genres"]
        if tmdb_result["poster_url"]:
            movie["poster_url"] = tmdb_result["poster_url"]
        if tmdb_result.get("title_it"):
            movie["title_it"] = tmdb_result["title_it"]
        if tmdb_result.get("original_title"):
            movie["original_title"] = tmdb_result["original_title"]
        if not movie.get("runtime_minutes") and tmdb_result["runtime"]:
            movie["runtime_minutes"] = tmdb_result["runtime"]

        service_ids = tmdb_result["services"]
        tmdb_link = tmdb_result["tmdb_link"]
        if service_ids:
            tmdb_hits += 1

        tmdb_info[movie_idx] = {
            "tmdb_id": tmdb_id,
            "tmdb_type": tmdb_type,
            "cache_key": f"{tmdb_type}/{tmdb_id}",
            "services": service_ids,
            "tmdb_link": tmdb_link,
        }

        if progress_i % 35 == 0 or progress_i == len(indices_to_check):
            print(f"  TMDB avanzamento: {progress_i}/{len(indices_to_check)}")

        time.sleep(config.TMDB_DELAY_SECONDS)

    if scraper_cache_dirty:
        save_json_dict(config.CACHE_FILE, scraper_cache)

    active_cache_keys = {
        f"{(m.get('tmdb_type') or 'movie')}/{m['tmdb_id']}"
        for m in movies
        if m.get("tmdb_id")
    }
    if active_cache_keys:
        stale_keys = [
            k for k in list(streaming_cache.keys())
            if k != "_meta" and k not in active_cache_keys
        ]
        if stale_keys:
            for k in stale_keys:
                del streaming_cache[k]
            streaming_cache_dirty = True
            print(f"Rimossi dalla cache streaming {len(stale_keys)} titoli non più in watchlist.")

    if unresolved_titles:
        sample = ", ".join(unresolved_titles[:5])
        extra = f" (+ altri {len(unresolved_titles) - 5})" if len(unresolved_titles) > 5 else ""
        errors.append(
            make_error(
                "TMDB_UNMATCHED",
                "checker_tmdb",
                f"{len(unresolved_titles)} titoli non abbinati su TMDB (contrassegnati come 'Non verificato'): {sample}{extra}.",
            )
        )

    priority_1_queue = []
    rotation_queue = []

    for movie_idx, info in tmdb_info.items():
        movie = movies[movie_idx]
        service_ids = info["services"]
        tmdb_link = info["tmdb_link"]
        cache_key = info["cache_key"]
        cached = streaming_cache.get(cache_key)

        if not motn_enabled:
            movie["platforms"] = build_tmdb_only_platforms(service_ids, tmdb_link) if service_ids else []
            continue

        if is_targeted:
            if service_ids and is_hit_cache_fresh(cached, service_ids, now_utc):
                movie["platforms"] = cached.get("platforms") or []
            elif not service_ids and is_miss_cache_fresh(cached, now_utc):
                movie["platforms"] = []
            else:
                priority_1_queue.append((movie_idx, info))
            continue

        cached_has_platforms = bool(cached and cached.get("platforms"))

        if service_ids or cached_has_platforms:
            if is_hit_cache_fresh(cached, service_ids, now_utc):
                movie["platforms"] = cached.get("platforms") or []
            else:
                priority_1_queue.append((movie_idx, info))
        else:
            if is_miss_cache_fresh(cached, now_utc):
                movie["platforms"] = []
            else:
                last_checked = parse_iso_utc(cached.get("checked_at")) if cached else None
                sort_key = last_checked or datetime(1970, 1, 1, tzinfo=timezone.utc)
                rotation_queue.append((sort_key, movie_idx, info))

    rotation_queue.sort(key=lambda item: item[0])

    motn_p1_calls = 0
    motn_rotation_calls = 0
    recovered_false_negatives = 0

    if motn_enabled:
        print(
            f"Fase 2/2 — MOTN (budget residuo 24h: {remaining_budget}/{config.MOTN_MAX_DAILY_CALLS} | "
            f"priorità alta: {len(priority_1_queue)} | coda rotazione: {len(rotation_queue)})..."
        )

        for movie_idx, info in priority_1_queue:
            movie = movies[movie_idx]
            title = movie.get("title", "Senza titolo")
            service_ids = info["services"]
            tmdb_link = info["tmdb_link"]
            cache_key = info["cache_key"]
            cached = streaming_cache.get(cache_key)

            if motn_stopped or remaining_budget <= 0:
                if service_ids:
                    movie["platforms"] = build_tmdb_only_platforms(service_ids, tmdb_link)
                elif cached and cached.get("platforms"):
                    movie["platforms"] = cached["platforms"]
                else:
                    movie["platforms"] = []
                continue

            source_label = "both" if service_ids else "motn_only"
            print(f"  [Verifica] {title}")
            motn_platforms, motn_err, counted = query_motn_verification(
                session, info["tmdb_id"], info["tmdb_type"], title, source_label=source_label
            )

            if counted:
                now_call = datetime.now(timezone.utc)
                record_motn_call(streaming_cache, now_call)
                remaining_budget -= 1
                motn_p1_calls += 1
                streaming_cache_dirty = True

            if motn_err:
                errors.append(motn_err)

            if motn_platforms == "STOP":
                motn_stopped = True
                movie["platforms"] = (
                    build_tmdb_only_platforms(service_ids, tmdb_link)
                    if service_ids
                    else (cached.get("platforms") if cached else [])
                )
            elif motn_platforms == "NOT_FOUND":
                fallback_platforms = build_tmdb_only_platforms(service_ids, tmdb_link) if service_ids else []
                movie["platforms"] = fallback_platforms
                streaming_cache[cache_key] = {
                    "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                    "tmdb_services": service_ids,
                    "platforms": fallback_platforms,
                }
                streaming_cache_dirty = True
            elif motn_platforms is None:
                movie["platforms"] = (
                    build_tmdb_only_platforms(service_ids, tmdb_link)
                    if service_ids
                    else (cached.get("platforms") if cached else [])
                )
            else:
                movie["platforms"] = motn_platforms
                streaming_cache[cache_key] = {
                    "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                    "tmdb_services": service_ids,
                    "platforms": motn_platforms,
                }
                streaming_cache_dirty = True

            if (motn_p1_calls + motn_rotation_calls) % 10 == 0:
                save_json_dict(config.STREAMING_CACHE_FILE, streaming_cache)

            time.sleep(config.MOTN_DELAY_SECONDS)

        for _, movie_idx, info in rotation_queue:
            movie = movies[movie_idx]
            title = movie.get("title", "Senza titolo")
            cache_key = info["cache_key"]

            if motn_stopped or remaining_budget <= 0:
                movie["platforms"] = []
                continue

            print(f"  [Rotazione anti falsi negativi] {title}")
            motn_platforms, motn_err, counted = query_motn_verification(
                session, info["tmdb_id"], info["tmdb_type"], title, source_label="motn_only"
            )

            if counted:
                now_call = datetime.now(timezone.utc)
                record_motn_call(streaming_cache, now_call)
                remaining_budget -= 1
                motn_rotation_calls += 1
                streaming_cache_dirty = True

            if motn_err:
                errors.append(motn_err)

            if motn_platforms == "STOP":
                motn_stopped = True
                movie["platforms"] = []
            elif motn_platforms == "NOT_FOUND":
                movie["platforms"] = []
                streaming_cache[cache_key] = {
                    "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                    "tmdb_services": [],
                    "platforms": [],
                }
                streaming_cache_dirty = True
            elif motn_platforms is None:
                movie["platforms"] = []
            else:
                movie["platforms"] = motn_platforms
                if motn_platforms:
                    recovered_false_negatives += 1
                    names = ", ".join(p["name"] for p in motn_platforms)
                    print(f"    -> TROVATO su MOTN (mancante su TMDB): {title} [{names}]")
                streaming_cache[cache_key] = {
                    "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                    "tmdb_services": [],
                    "platforms": motn_platforms,
                }
                streaming_cache_dirty = True

            if (motn_p1_calls + motn_rotation_calls) % 10 == 0:
                save_json_dict(config.STREAMING_CACHE_FILE, streaming_cache)

            time.sleep(config.MOTN_DELAY_SECONDS)

    if streaming_cache_dirty:
        save_json_dict(config.STREAMING_CACHE_FILE, streaming_cache)

    used_24h = config.MOTN_MAX_DAILY_CALLS - remaining_budget
    print(
        f"Verifica completata ({mode_label}): {tmdb_hits} candidati TMDB | "
        f"MOTN priorità: {motn_p1_calls} | MOTN rotazione: {motn_rotation_calls} | "
        f"Falsi negativi recuperati: {recovered_false_negatives} | "
        f"Budget MOTN 24h usato: {used_24h}/{config.MOTN_MAX_DAILY_CALLS}"
    )
    return movies