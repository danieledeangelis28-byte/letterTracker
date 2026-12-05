import csv
import json
import re
import time
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

import config


def make_error(code, stage, message):
    return {"code": code, "stage": stage, "message": message}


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
    return match.group(1).strip() if match else ""


def extract_letterboxd_rating(soup):
    # 1. Dati strutturati JSON-LD della scheda film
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
            agg = entry.get("aggregateRating")
            if isinstance(agg, dict) and agg.get("ratingValue") is not None:
                try:
                    rating_val = round(float(agg["ratingValue"]), 2)
                except (TypeError, ValueError):
                    continue
                if 0 < rating_val <= 5:
                    raw_count = agg.get("ratingCount")
                    try:
                        rating_count = int(raw_count) if raw_count is not None else 0
                    except (TypeError, ValueError):
                        rating_count = 0
                    return rating_val, rating_count

    # 2. Paracadute dal meta tag twitter:data2 (es. "4.21 out of 5")
    meta_rating = soup.find("meta", attrs={"name": "twitter:data2"})
    if meta_rating and meta_rating.get("content"):
        m_val = re.search(r"(\d+(?:\.\d+)?)\s*out of\s*5", meta_rating["content"], re.IGNORECASE)
        if m_val:
            try:
                rating_val = round(float(m_val.group(1)), 2)
                if 0 < rating_val <= 5:
                    return rating_val, 0
            except ValueError:
                pass

    return None, 0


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
    next_url = urljoin("https://letterboxd.com", next_link["href"]) if next_link and next_link.get("href") else None
    return movies, next_url


def fetch_watchlist_from_letterboxd(session, username, errors):
    base_url = f"https://letterboxd.com/{username}/watchlist/"
    current_url = base_url
    all_movies = []
    seen_slugs = set()
    page = 1

    while current_url and page <= config.MAX_WATCHLIST_PAGES:
        print(f"Lettura pagina watchlist {page}: {current_url}")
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
                    f"Errore di rete su {current_url}: {exc}",
                )
            )
            return None

        if resp.status_code == 403:
            errors.append(
                make_error(
                    "HTTP_403",
                    "scraper_watchlist",
                    f"Errore 403 Forbidden: Letterboxd ha bloccato la lettura automatica su {current_url}.",
                )
            )
            return None

        if resp.status_code == 404:
            errors.append(
                make_error(
                    "HTTP_404",
                    "scraper_watchlist",
                    f"Errore 404 Not Found: username '{username}' non trovato oppure watchlist inesistente ({current_url}).",
                )
            )
            return None

        if resp.status_code == 429:
            errors.append(
                make_error(
                    "HTTP_429",
                    "scraper_watchlist",
                    f"Errore 429 Too Many Requests: troppe richieste verso Letterboxd su {current_url}. Riprova più tardi.",
                )
            )
            return None

        if resp.status_code != 200:
            errors.append(
                make_error(
                    f"HTTP_{resp.status_code}",
                    "scraper_watchlist",
                    f"Risposta HTTP imprevista ({resp.status_code}) su {current_url}.",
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
                        f"La watchlist dell'utente '{username}' risulta privata su Letterboxd.",
                    )
                )
            else:
                errors.append(
                    make_error(
                        "PARSE_EMPTY",
                        "scraper_watchlist",
                        "La pagina della watchlist ha risposto 200 OK ma non sono stati trovati film (watchlist vuota o HTML di Letterboxd cambiato).",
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
    title, year = parse_title_and_year(og_title["content"] if og_title and og_title.get("content") else "")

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

    lb_rating, lb_vote_count = extract_letterboxd_rating(soup)

    return (
        {
            "title": title,
            "year": year,
            "runtime_minutes": runtime_minutes,
            "tmdb_id": tmdb_id,
            "tmdb_type": tmdb_type,
            "letterboxd_rating": lb_rating,
            "letterboxd_vote_count": lb_vote_count,
            "letterboxd_url": resp.url,
            "details_fetched": True,
            "rating_fetched": True,
        },
        None,
    )


def get_watchlist_with_details():
    errors = []
    username = config.LETTERBOXD_USERNAME

    if not username or username == "il_tuo_username":
        errors.append(
            make_error(
                "CONFIG_MISSING",
                "config",
                "Imposta il tuo vero username Letterboxd nel file .env (variabile LETTERBOXD_USERNAME).",
            )
        )
        return {"source": "nessuna", "movies": [], "errors": errors}

    session = requests.Session()
    session.headers.update(config.HTTP_HEADERS)

    cache = load_cache(errors)

    source = "letterboxd"
    raw_movies = fetch_watchlist_from_letterboxd(session, username, errors)

    if raw_movies is None:
        csv_movies = load_watchlist_from_csv(errors)
        if csv_movies:
            source = "csv_fallback"
            raw_movies = csv_movies
            print(f"Usato fallback CSV con {len(raw_movies)} film.")
        else:
            return {"source": "nessuna", "movies": [], "errors": errors}

    cache_updated = False

    if raw_movies:
        active_slugs = {m["slug"] for m in raw_movies}
        stale_slugs = [slug for slug in list(cache.keys()) if slug not in active_slugs]
        if stale_slugs:
            for slug in stale_slugs:
                del cache[slug]
            cache_updated = True
            print(f"Rimossi dalla cache {len(stale_slugs)} titoli eliminati dalla watchlist.")

    print(f"Trovati {len(raw_movies)} film in watchlist. Controllo dettagli, durata e voto Letterboxd...")

    enriched_movies = []
    consecutive_blocks = 0

    for index, movie in enumerate(raw_movies, start=1):
        slug = movie["slug"]
        cached = cache.get(slug)

        if cached and cached.get("details_fetched") and cached.get("rating_fetched"):
            details = cached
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
                "rating": details.get("letterboxd_rating"),
                "vote_count": details.get("letterboxd_vote_count") or 0,
                "genres": [],
                "platforms": [],
            }
        )

    if cache_updated:
        save_cache(cache)

    return {"source": source, "movies": enriched_movies, "errors": errors}