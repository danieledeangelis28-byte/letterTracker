import csv
import json
import os
import re
import time
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

import config

RESERVED_LB_SLUGS = {
    "about", "activity", "apps", "contact", "create-account", "film", "films",
    "help", "journal", "legal", "lists", "members", "patron", "pro", "review",
    "reviews", "search", "settings", "showdown", "sign-in", "tag", "tags",
    "welcome", "year-in-review",
}


def make_error(code, stage, message):
    return {"code": code, "stage": stage, "message": message}


def normalize_username(raw):
    if not raw:
        return ""
    cleaned = str(raw).strip().lstrip("@").strip("/").lower()
    if not cleaned or cleaned in RESERVED_LB_SLUGS:
        return ""
    if not re.match(r"^[a-z0-9_-]+$", cleaned):
        return ""
    return cleaned


def load_tracked_users_state():
    default_state = {"extra_users": [], "cached_social": []}
    if not config.TRACKED_USERS_FILE.exists():
        return default_state
    raw = config.TRACKED_USERS_FILE.read_text(encoding="utf-8").strip()
    if not raw:
        return default_state
    try:
        data = json.loads(raw)
        if not isinstance(data, dict):
            return default_state
        extra = []
        seen = set()
        for u in data.get("extra_users") or []:
            norm = normalize_username(u)
            if norm and norm not in seen:
                seen.add(norm)
                extra.append(norm)
        social = data.get("cached_social") if isinstance(data.get("cached_social"), list) else []
        return {"extra_users": extra, "cached_social": social}
    except json.JSONDecodeError:
        return default_state


def save_tracked_users_state(extra_users, cached_social=None):
    current = load_tracked_users_state()
    cleaned_extra = []
    seen = set()
    owner_norm = normalize_username(config.LETTERBOXD_USERNAME)
    for u in extra_users or []:
        norm = normalize_username(u)
        if norm and norm != owner_norm and norm not in seen:
            seen.add(norm)
            cleaned_extra.append(norm)

    payload = {
        "extra_users": cleaned_extra,
        "cached_social": cached_social if cached_social is not None else current.get("cached_social", []),
    }
    config.TRACKED_USERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    config.TRACKED_USERS_FILE.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return payload


def apply_env_users_override_if_requested():
    if os.getenv("UPDATE_USERS_LIST", "").strip().lower() != "true":
        return
    raw_input = os.getenv("EXTRA_USERS_INPUT", "")
    parts = [p for p in re.split(r"[,\s]+", raw_input) if p.strip()]
    state = save_tracked_users_state(parts)
    print(f"Lista utenti extra aggiornata da remoto: {state['extra_users']}")


def load_previous_webapp_data():
    if not config.OUTPUT_JSON_FILE.exists():
        return {}
    try:
        data = json.loads(config.OUTPUT_JSON_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def load_previous_movies_for_user(username, prev_data=None):
    data = prev_data if isinstance(prev_data, dict) else load_previous_webapp_data()
    prev_movies = data.get("movies") or []
    recovered = []
    for m in prev_movies:
        users = [normalize_username(u) for u in (m.get("users") or [])]
        if username in users and m.get("slug"):
            recovered.append(
                {
                    "slug": m["slug"],
                    "title": m.get("title") or m["slug"],
                    "year": m.get("year"),
                    "letterboxd_url": m.get("letterboxd_url") or f"https://letterboxd.com/film/{m['slug']}/",
                }
            )
    return recovered


def load_cache(errors):
    if not config.CACHE_FILE.exists():
        return {}
    raw = config.CACHE_FILE.read_text(encoding="utf-8").strip()
    if not raw:
        return {}
    try:
        data = json.loads(raw)
        if isinstance(data, dict):
            return data
        errors.append(
            make_error(
                "CACHE_INVALID",
                "cache",
                "Il file data/cache.json non conteneva un oggetto JSON valido ed è stato reimpostato.",
            )
        )
        return {}
    except json.JSONDecodeError as exc:
        errors.append(
            make_error(
                "CACHE_CORRUPT",
                "cache",
                f"Errore di lettura in data/cache.json ({exc}). Cache reimpostata.",
            )
        )
        return {}


def save_cache(cache):
    config.CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    config.CACHE_FILE.write_text(
        json.dumps(cache, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def parse_title_and_year(raw_name):
    if not raw_name:
        return "", None
    cleaned = raw_name.strip()
    match = re.match(r"^(.*?)\s*\((\d{4})\)$", cleaned)
    if match:
        return match.group(1).strip(), int(match.group(2))
    return cleaned, None


def extract_slug_from_url(url):
    if not url:
        return ""
    match = re.search(r"/film/([^/?#]+)", url)
    return match.group(1).strip().lower() if match else ""


def extract_letterboxd_rating_and_poster(soup):
    rating_val = None
    rating_count = 0
    poster_url = None

    for script in soup.find_all("script", type="application/ld+json"):
        raw_ld = script.string or script.get_text() or ""
        cleaned_ld = re.sub(
            r"/\*\s*<!\[CDATA\[\s*\*/|/\*\s*\]\]>\s*\*/",
            "",
            raw_ld,
        ).strip()
        if not cleaned_ld:
            continue
        try:
            ld_data = json.loads(cleaned_ld)
        except json.JSONDecodeError:
            continue

        entries = ld_data if isinstance(ld_data, list) else [ld_data]
        for entry in entries:
            if not isinstance(entry, dict):
                continue

            if not poster_url:
                img_val = entry.get("image")
                if isinstance(img_val, str) and img_val.startswith("https://"):
                    poster_url = img_val

            if rating_val is None:
                agg = entry.get("aggregateRating")
                if isinstance(agg, dict) and agg.get("ratingValue") is not None:
                    try:
                        val = round(float(agg["ratingValue"]), 2)
                    except (TypeError, ValueError):
                        val = None
                    if val is not None and 0 < val <= 5:
                        rating_val = val
                        raw_count = agg.get("ratingCount")
                        try:
                            rating_count = int(raw_count) if raw_count is not None else 0
                        except (TypeError, ValueError):
                            rating_count = 0

    if rating_val is None:
        meta_rating = soup.find("meta", attrs={"name": "twitter:data2"})
        if meta_rating and meta_rating.get("content"):
            m_val = re.search(r"(\d+(?:\.\d+)?)\s*out of\s*5", meta_rating["content"], re.IGNORECASE)
            if m_val:
                try:
                    val = round(float(m_val.group(1)), 2)
                    if 0 < val <= 5:
                        rating_val = val
                except ValueError:
                    pass

    return rating_val, rating_count, poster_url


def parse_social_html(html, owner_norm):
    soup = BeautifulSoup(html, "html.parser")
    people = []
    seen = set()

    rows = soup.select("td.table-person, div.person-summary, li.person-item")
    for row in rows:
        link = row.select_one("a.name[href], h3 a[href], a.avatar[href]")
        if not link:
            continue
        href = link.get("href", "")
        m = re.match(r"^/([a-zA-Z0-9_-]+)/$", href)
        if not m:
            continue
        uname = normalize_username(m.group(1))
        if not uname or uname == owner_norm or uname in seen:
            continue

        name_el = row.select_one("a.name, h3 a")
        display_name = name_el.get_text(" ", strip=True) if name_el else ""
        if not display_name:
            img = row.find("img")
            display_name = (img.get("alt") or "").strip() if img else ""

        seen.add(uname)
        people.append(
            {
                "username": uname,
                "display_name": display_name or uname,
            }
        )

    next_link = soup.select_one("a.next")
    next_url = (
        urljoin("https://letterboxd.com", next_link["href"])
        if next_link and next_link.get("href")
        else None
    )
    return people, next_url


def fetch_social_list(session, owner_norm, kind):
    current_url = f"https://letterboxd.com/{owner_norm}/{kind}/"
    collected = []
    seen = set()
    page = 1

    while current_url and page <= config.MAX_SOCIAL_PAGES:
        try:
            resp = session.get(current_url, timeout=config.REQUEST_TIMEOUT)
        except requests.RequestException:
            return None

        if resp.status_code != 200:
            return None

        page_people, next_url = parse_social_html(resp.text, owner_norm)
        for person in page_people:
            if person["username"] not in seen:
                seen.add(person["username"])
                collected.append(person)

        if next_url and next_url != current_url:
            current_url = next_url
            page += 1
            time.sleep(config.REQUEST_DELAY_SECONDS)
        else:
            break

    return collected


def sync_owner_social_connections(session, owner_norm, fallback_social):
    print(f"Sincronizzazione following e follower di @{owner_norm}...")
    following = fetch_social_list(session, owner_norm, "following")
    followers = fetch_social_list(session, owner_norm, "followers")

    if following is None and followers is None:
        print("  Nota: impossibile aggiornare lista follower/following, mantengo elenco in cache.")
        return fallback_social or []

    merged = {}
    for item in following or []:
        u = item["username"]
        merged[u] = {
            "username": u,
            "display_name": item.get("display_name") or u,
            "is_following": True,
            "is_follower": False,
        }

    for item in followers or []:
        u = item["username"]
        if u in merged:
            merged[u]["is_follower"] = True
            if merged[u]["display_name"] == u and item.get("display_name"):
                merged[u]["display_name"] = item["display_name"]
        else:
            merged[u] = {
                "username": u,
                "display_name": item.get("display_name") or u,
                "is_following": False,
                "is_follower": True,
            }

    result = sorted(
        merged.values(),
        key=lambda x: (
            not (x["is_following"] and x["is_follower"]),
            not x["is_following"],
            x["display_name"].lower(),
        ),
    )
    print(f"  Trovati {len(result)} profili tra follower e following.")
    return result


def parse_watchlist_html(html):
    soup = BeautifulSoup(html, "html.parser")
    movies = []
    seen_slugs = set()

    candidates = soup.select(
        "div[data-item-link*='/film/'], div[data-target-link*='/film/'], "
        "div[data-item-slug], div[data-film-slug]"
    )

    for el in candidates:
        link = el.get("data-item-link") or el.get("data-target-link") or ""
        slug = (
            el.get("data-item-slug")
            or el.get("data-film-slug")
            or extract_slug_from_url(link)
        )
        slug = slug.strip().lower() if slug else ""
        if not slug or slug in seen_slugs:
            continue

        raw_name = el.get("data-item-name") or el.get("data-film-name") or ""
        if not raw_name:
            img = el.find("img")
            if img and img.get("alt"):
                raw_name = img["alt"]

        title, year = parse_title_and_year(raw_name)
        seen_slugs.add(slug)
        movies.append(
            {
                "slug": slug,
                "title": title or slug.replace("-", " ").title(),
                "year": year,
                "letterboxd_url": f"https://letterboxd.com/film/{slug}/",
            }
        )

    if not movies:
        for a in soup.select("ul.poster-list a[href*='/film/'], section.watchlist a[href*='/film/']"):
            href = a.get("href", "")
            slug = extract_slug_from_url(href)
            if not slug or slug in seen_slugs:
                continue
            raw_name = a.get("data-original-title") or a.get_text(strip=True)
            title, year = parse_title_and_year(raw_name)
            seen_slugs.add(slug)
            movies.append(
                {
                    "slug": slug,
                    "title": title or slug.replace("-", " ").title(),
                    "year": year,
                    "letterboxd_url": f"https://letterboxd.com/film/{slug}/",
                }
            )

    next_link = soup.select_one("a.next")
    next_url = (
        urljoin("https://letterboxd.com", next_link["href"])
        if next_link and next_link.get("href")
        else None
    )
    return movies, next_url


def fetch_watchlist_from_letterboxd(session, username, errors):
    base_url = f"https://letterboxd.com/{username}/watchlist/"
    current_url = base_url
    all_movies = []
    seen_slugs = set()
    page = 1

    while current_url and page <= config.MAX_WATCHLIST_PAGES:
        print(f"Lettura watchlist @{username} (pag. {page}): {current_url}")
        try:
            resp = session.get(
                current_url,
                headers={"Cache-Control": "no-cache", "Pragma": "no-cache"},
                timeout=config.REQUEST_TIMEOUT,
            )
        except requests.RequestException as exc:
            errors.append(
                make_error(
                    "NETWORK_ERROR",
                    "scraper_watchlist",
                    f"Errore di rete leggendo @{username} ({current_url}): {exc}",
                )
            )
            return None

        if resp.status_code == 403:
            errors.append(
                make_error(
                    "HTTP_403",
                    "scraper_watchlist",
                    f"Errore 403 Forbidden: Letterboxd ha bloccato la lettura su @{username}.",
                )
            )
            return None

        if resp.status_code == 404:
            errors.append(
                make_error(
                    "HTTP_404",
                    "scraper_watchlist",
                    f"Utente '@{username}' non trovato su Letterboxd (HTTP 404).",
                )
            )
            return []

        if resp.status_code == 429:
            errors.append(
                make_error(
                    "HTTP_429",
                    "scraper_watchlist",
                    f"Troppe richieste verso Letterboxd (HTTP 429) leggendo @{username}.",
                )
            )
            return None

        if resp.status_code != 200:
            errors.append(
                make_error(
                    f"HTTP_{resp.status_code}",
                    "scraper_watchlist",
                    f"Risposta HTTP {resp.status_code} leggendo la watchlist di @{username}.",
                )
            )
            return None

        page_movies, next_url = parse_watchlist_html(resp.text)

        if page == 1 and not page_movies:
            lower_html = resp.text.lower()
            if "watchlist is private" in lower_html or "made their watchlist private" in lower_html:
                errors.append(
                    make_error(
                        "WATCHLIST_PRIVATE",
                        "scraper_watchlist",
                        f"La watchlist di '@{username}' risulta privata su Letterboxd.",
                    )
                )
            return []

        for m in page_movies:
            if m["slug"] not in seen_slugs:
                seen_slugs.add(m["slug"])
                all_movies.append(m)

        if next_url and next_url != current_url:
            current_url = next_url
            page += 1
            time.sleep(config.REQUEST_DELAY_SECONDS)
        else:
            break

    return all_movies


def load_watchlist_from_csv(errors):
    if not config.FALLBACK_CSV_FILE.exists():
        return []
    raw = config.FALLBACK_CSV_FILE.read_text(encoding="utf-8-sig").strip()
    if not raw:
        return []

    movies = []
    try:
        with config.FALLBACK_CSV_FILE.open("r", encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            for row in reader:
                title = (row.get("Name") or row.get("Title") or "").strip()
                uri = (row.get("Letterboxd URI") or row.get("URL") or "").strip()
                year_raw = (row.get("Year") or "").strip()
                year = int(year_raw) if year_raw.isdigit() else None
                slug = extract_slug_from_url(uri) or re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
                if not title:
                    continue
                movies.append(
                    {
                        "slug": slug,
                        "title": title,
                        "year": year,
                        "letterboxd_url": uri or f"https://letterboxd.com/film/{slug}/",
                    }
                )
    except Exception as exc:
        errors.append(
            make_error(
                "CSV_ERROR",
                "fallback_csv",
                f"Errore durante la lettura di data/watchlist_fallback.csv: {exc}",
            )
        )
        return []

    return movies


def fetch_film_details(session, url):
    try:
        resp = session.get(url, timeout=config.REQUEST_TIMEOUT, allow_redirects=True)
    except requests.RequestException as exc:
        return None, make_error("NETWORK_ERROR", "scraper_details", f"Errore di rete su {url}: {exc}")

    if resp.status_code != 200:
        return None, make_error(
            f"HTTP_{resp.status_code}",
            "scraper_details",
            f"Errore HTTP {resp.status_code} durante la lettura dei dettagli su {url}.",
        )

    soup = BeautifulSoup(resp.text, "html.parser")

    og_title = soup.find("meta", property="og:title")
    title, year = parse_title_and_year(
        og_title["content"] if og_title and og_title.get("content") else ""
    )

    if not title:
        h1 = soup.select_one("h1.headline-1, h1.filmtitle")
        if h1:
            title = h1.get_text(" ", strip=True)

    if not year:
        year_el = soup.select_one("div.releaseyear a, small.number a")
        if year_el and year_el.get_text(strip=True).isdigit():
            year = int(year_el.get_text(strip=True))

    runtime_minutes = None
    footer = soup.select_one("p.text-link.text-footer, p.text-footer")
    if footer:
        footer_text = re.sub(r"\s+", " ", footer.get_text(" ", strip=True))
        match = re.search(r"(\d+)\s*mins?\b", footer_text, re.IGNORECASE)
        if match:
            runtime_minutes = int(match.group(1))

    tmdb_id = None
    tmdb_type = None
    tmdb_link = soup.select_one("a[href*='themoviedb.org/']")
    if tmdb_link and tmdb_link.get("href"):
        m_tmdb = re.search(r"themoviedb\.org/(movie|tv)/(\d+)", tmdb_link["href"])
        if m_tmdb:
            tmdb_type = m_tmdb.group(1)
            tmdb_id = int(m_tmdb.group(2))

    lb_rating, lb_vote_count, lb_poster = extract_letterboxd_rating_and_poster(soup)

    return (
        {
            "title": title,
            "year": year,
            "runtime_minutes": runtime_minutes,
            "tmdb_id": tmdb_id,
            "tmdb_type": tmdb_type,
            "letterboxd_rating": lb_rating,
            "letterboxd_vote_count": lb_vote_count,
            "letterboxd_poster": lb_poster,
            "letterboxd_url": resp.url,
            "details_fetched": True,
            "rating_fetched": True,
        },
        None,
    )


def get_watchlist_with_details(sync_mode="full", target_slugs=None, removed_slugs=None):
    errors = []
    is_targeted = sync_mode == "targeted"
    owner_norm = normalize_username(config.LETTERBOXD_USERNAME)

    if not owner_norm or owner_norm == "il_tuo_username":
        errors.append(
            make_error(
                "CONFIG_MISSING",
                "config",
                "Imposta il tuo vero username Letterboxd nel file .env (variabile LETTERBOXD_USERNAME).",
            )
        )
        return {
            "source": "nessuna",
            "movies": [],
            "users": [],
            "social": [],
            "errors": errors,
            "existing_movies_by_slug": {},
            "effective_target_slugs": [],
            "previous_full_sync_at": None,
        }

    apply_env_users_override_if_requested()
    users_state = load_tracked_users_state()
    extra_users = [u for u in users_state["extra_users"] if u != owner_norm]
    active_usernames = [owner_norm] + extra_users

    prev_data = load_previous_webapp_data()
    previous_full_sync_at = prev_data.get("full_sync_at") or prev_data.get("updated_at")
    existing_movies_by_slug = {
        m["slug"].strip().lower(): m
        for m in (prev_data.get("movies") or [])
        if m.get("slug")
    }

    session = requests.Session()
    session.headers.update(config.HTTP_HEADERS)

    if is_targeted:
        social_list = users_state.get("cached_social") or []
    else:
        social_list = sync_owner_social_connections(session, owner_norm, users_state.get("cached_social"))
        save_tracked_users_state(extra_users, cached_social=social_list)

    social_display_map = {item["username"]: item.get("display_name") or item["username"] for item in social_list}

    cache = load_cache(errors)
    source = "letterboxd"

    merged_by_slug = {}
    ordered_slugs = []
    user_counts = {u: 0 for u in active_usernames}

    target_slugs_clean = [s.strip().lower() for s in (target_slugs or []) if s and s.strip()]
    removed_slugs_set = {s.strip().lower() for s in (removed_slugs or []) if s and s.strip()}

    for idx_u, uname in enumerate(active_usernames):
        if idx_u > 0:
            time.sleep(config.REQUEST_DELAY_SECONDS)

        user_movies = fetch_watchlist_from_letterboxd(session, uname, errors)

        if user_movies is None:
            if uname == owner_norm:
                csv_movies = load_watchlist_from_csv(errors) if not is_targeted else []
                if csv_movies:
                    source = "csv_fallback"
                    user_movies = csv_movies
                    print(f"Usato fallback CSV per @{owner_norm} con {len(user_movies)} film.")
                else:
                    user_movies = load_previous_movies_for_user(uname, prev_data)
                    if is_targeted:
                        user_movies = [m for m in user_movies if m["slug"] not in removed_slugs_set]
                        present = {m["slug"] for m in user_movies}
                        for new_slug in reversed(target_slugs_clean):
                            if new_slug not in present:
                                user_movies.insert(
                                    0,
                                    {
                                        "slug": new_slug,
                                        "title": new_slug.replace("-", " ").title(),
                                        "year": None,
                                        "letterboxd_url": f"https://letterboxd.com/film/{new_slug}/",
                                    },
                                )
                                present.add(new_slug)
            else:
                user_movies = load_previous_movies_for_user(uname, prev_data)
                if user_movies:
                    print(f"Recuperati {len(user_movies)} titoli precedenti in cache per @{uname}.")

        user_counts[uname] = len(user_movies)

        for m in user_movies:
            slug = m["slug"]
            if slug not in merged_by_slug:
                merged_by_slug[slug] = {
                    **m,
                    "users": [uname],
                }
                ordered_slugs.append(slug)
            elif uname not in merged_by_slug[slug]["users"]:
                merged_by_slug[slug]["users"].append(uname)

    raw_movies = [merged_by_slug[s] for s in ordered_slugs]

    users_summary = [
        {
            "username": u,
            "display_name": config.LETTERBOXD_USERNAME if u == owner_norm else social_display_map.get(u, u),
            "is_owner": u == owner_norm,
            "count": user_counts.get(u, 0),
        }
        for u in active_usernames
    ]

    if not raw_movies and errors:
        return {
            "source": "nessuna",
            "movies": [],
            "users": users_summary,
            "social": social_list,
            "errors": errors,
            "existing_movies_by_slug": existing_movies_by_slug,
            "effective_target_slugs": [],
            "previous_full_sync_at": previous_full_sync_at,
        }

    # Identifica i soli titoli nuovi o incompleti da verificare in modalità mirata
    effective_target_set = set()
    active_slugs = {m["slug"] for m in raw_movies}
    for s in target_slugs_clean:
        if s in active_slugs:
            effective_target_set.add(s)

    for m in raw_movies:
        slug = m["slug"]
        prev = existing_movies_by_slug.get(slug)
        if not prev or not prev.get("checked") or not prev.get("poster_url"):
            effective_target_set.add(slug)

    cache_updated = False
    if raw_movies:
        stale_slugs = [slug for slug in list(cache.keys()) if slug not in active_slugs]
        if stale_slugs:
            for slug in stale_slugs:
                del cache[slug]
            cache_updated = True
            print(f"Rimossi dalla cache {len(stale_slugs)} titoli non più presenti in alcuna watchlist.")

    print(
        f"Trovati {len(raw_movies)} titoli unici su {len(active_usernames)} watchlist "
        f"(nuovi/da completare: {len(effective_target_set)})."
    )

    enriched_movies = []
    consecutive_blocks = 0

    for index, movie in enumerate(raw_movies, start=1):
        slug = movie["slug"]
        cached = cache.get(slug)
        prev = existing_movies_by_slug.get(slug)

        if cached and cached.get("details_fetched") and cached.get("rating_fetched"):
            details = cached
        elif is_targeted and prev and slug not in effective_target_set:
            details = {
                "title": prev.get("title"),
                "year": prev.get("year"),
                "runtime_minutes": prev.get("runtime_minutes"),
                "tmdb_id": prev.get("tmdb_id"),
                "tmdb_type": prev.get("tmdb_type"),
                "letterboxd_rating": prev.get("rating"),
                "letterboxd_vote_count": prev.get("vote_count") or 0,
                "letterboxd_poster": prev.get("poster_url"),
                "letterboxd_url": prev.get("letterboxd_url"),
            }
        elif consecutive_blocks >= 3:
            details = cached or {}
        else:
            print(f"[{index}/{len(raw_movies)}] Scarico dettagli e voto Letterboxd: {movie['title']}")
            details, err = fetch_film_details(session, movie["letterboxd_url"])
            if err:
                errors.append(err)
                if err["code"] in ("HTTP_403", "HTTP_429"):
                    consecutive_blocks += 1
                    if consecutive_blocks == 3:
                        errors.append(
                            make_error(
                                err["code"],
                                "scraper_details",
                                "Interrotto lo scaricamento dei dettagli rimanenti dopo 3 blocchi consecutivi da Letterboxd.",
                            )
                        )
                details = cached or {}
            else:
                consecutive_blocks = 0
                if cached:
                    if not details.get("tmdb_id") and cached.get("tmdb_id"):
                        details["tmdb_id"] = cached["tmdb_id"]
                        details["tmdb_type"] = cached.get("tmdb_type")
                    if not details.get("runtime_minutes") and cached.get("runtime_minutes"):
                        details["runtime_minutes"] = cached["runtime_minutes"]
                cache[slug] = details
                cache_updated = True
                if index % 10 == 0:
                    save_cache(cache)

            time.sleep(config.REQUEST_DELAY_SECONDS)

        enriched_movies.append(
            {
                "slug": slug,
                "title": details.get("title") or movie["title"],
                "year": details.get("year") or movie["year"],
                "runtime_minutes": details.get("runtime_minutes"),
                "tmdb_id": details.get("tmdb_id"),
                "tmdb_type": details.get("tmdb_type"),
                "letterboxd_url": details.get("letterboxd_url") or movie["letterboxd_url"],
                "poster_url": details.get("letterboxd_poster") or (prev.get("poster_url") if prev else None),
                "rating": details.get("letterboxd_rating"),
                "vote_count": details.get("letterboxd_vote_count") or 0,
                "users": movie["users"],
                "genres": [],
                "platforms": [],
            }
        )

    if cache_updated:
        save_cache(cache)

    return {
        "source": source,
        "movies": enriched_movies,
        "users": users_summary,
        "social": social_list,
        "errors": errors,
        "existing_movies_by_slug": existing_movies_by_slug,
        "effective_target_slugs": sorted(effective_target_set),
        "previous_full_sync_at": previous_full_sync_at,
    }