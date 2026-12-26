import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
DOCS_DIR = BASE_DIR / "docs"

load_dotenv(BASE_DIR / ".env")

LETTERBOXD_USERNAME = os.getenv("LETTERBOXD_USERNAME", "").strip()
TMDB_API_KEY = os.getenv("TMDB_API_KEY", "").strip()
MOTN_API_KEY = os.getenv("MOTN_API_KEY", "").strip()

WATCH_REGION = "IT"

# ID TMDB -> piattaforma (include anche i piani con pubblicità)
TMDB_PROVIDER_MAP = {
    8: "netflix",
    1796: "netflix",
    119: "prime",
    2100: "prime",
    9: "prime",
    337: "disney",
    1899: "hbo",
    384: "hbo",
}

PLATFORM_LABELS = {
    "netflix": "Netflix",
    "prime": "Prime Video",
    "disney": "Disney+",
    "hbo": "HBO",
}

CACHE_FILE = DATA_DIR / "cache.json"
STREAMING_CACHE_FILE = DATA_DIR / "streaming_cache.json"
TRACKED_USERS_FILE = DATA_DIR / "tracked_users.json"
FALLBACK_CSV_FILE = DATA_DIR / "watchlist_fallback.csv"
OUTPUT_JSON_FILE = DOCS_DIR / "data.json"

REQUEST_TIMEOUT = 20
REQUEST_DELAY_SECONDS = 0.4
TMDB_DELAY_SECONDS = 0.1
MOTN_DELAY_SECONDS = 0.25

# Gestione cache e budget gratuito MOTN (max 1.000 richieste/mese)
MOTN_HIT_CACHE_HOURS = 48
MOTN_MISS_CACHE_DAYS = 7
MOTN_MAX_DAILY_CALLS = 28

MAX_WATCHLIST_PAGES = 50
MAX_SOCIAL_PAGES = 10

HTTP_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7",
}