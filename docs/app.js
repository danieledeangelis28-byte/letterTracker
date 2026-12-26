const GITHUB_CONFIG = {
  owner: "danieledeangelis28-byte",
  repo: "letterTracker",
  workflow: "update_watchlist.yaml",
  branch: "main"
};

const REMOTE_DATA_URL = "https://danieledeangelis28-byte.github.io/letterTracker/data.json";
const STORAGE_CACHED_DATA_KEY = "watchlist_cached_data_json";

const STORAGE_VIEW_KEY = "watchlist_view";
const STORAGE_TOKEN_KEY = "watchlist_gh_token";
const STORAGE_SELECTED_USERS_KEY = "watchlist_selected_users";
const STORAGE_MATCH_MODE_KEY = "watchlist_match_mode";
const STORAGE_ACTIVE_TAB_KEY = "watchlist_active_tab";
const STORAGE_LAST_DAILY_SYNC_DATE_KEY = "watchlist_last_daily_sync_date";
const STORAGE_LAST_BG_SYNC_TS_KEY = "watchlist_last_bg_sync_ts";
const STORAGE_LOCAL_REMOVALS_KEY = "watchlist_local_removals";

const LETTERBOXD_RESERVED_SLUGS = new Set([
  "film", "films", "list", "lists", "members", "member", "journal", "search",
  "s", "pro", "patron", "about", "settings", "sign-in", "create-account",
  "activity", "apps", "contact", "legal", "welcome", "year", "actor", "director",
  "crew", "studio", "genre", "country", "language", "tag", "ajax", "csi"
]);

const SORT_OPTIONS = [
  { value: "default", label: "Predefinito" },
  { value: "rating-desc", label: "Voto: dal più alto" },
  { value: "rating-asc", label: "Voto: dal più basso" },
  { value: "alpha-asc", label: "Titolo: A → Z" },
  { value: "alpha-desc", label: "Titolo: Z → A" },
  { value: "duration-asc", label: "Durata: più brevi" },
  { value: "duration-desc", label: "Durata: più lunghi" }
];

const PLATFORM_LABELS = {
  all: "Tutti",
  available: "Disponibili",
  expiring: "In scadenza",
  netflix: "Netflix",
  prime: "Prime Video",
  disney: "Disney+",
  hbo: "HBO",
  unavailable: "Non disponibili"
};

/* --- ELEMENTI DOM --- */

const appShell = document.getElementById("app-shell");
const metaInfo = document.getElementById("meta-info");
const statusDot = document.getElementById("status-dot");

const topTabs = document.getElementById("top-tabs");
const tabIndicator = document.getElementById("tab-indicator");
const tabsViewport = document.getElementById("tabs-viewport");
const tabsTrack = document.getElementById("tabs-track");
const tabCountMovies = document.getElementById("tab-count-movies");
const tabCountSeries = document.getElementById("tab-count-series");
const tabCountAll = document.getElementById("tab-count-all");
const expiringTabDot = document.getElementById("expiring-tab-dot");

const searchDrawer = document.getElementById("search-drawer");
const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");
const searchCloseBtn = document.getElementById("search-close-btn");

const activeFiltersStrip = document.getElementById("active-filters-strip");
const errorPanel = document.getElementById("error-panel");
const errorList = document.getElementById("error-list");

const bgSyncBanner = document.getElementById("bg-sync-banner");
const bgSyncTitle = document.getElementById("bg-sync-title");
const bgSyncDetail = document.getElementById("bg-sync-detail");
const bgSyncReloadBtn = document.getElementById("bg-sync-reload-btn");
const bgSyncDismissBtn = document.getElementById("bg-sync-dismiss-btn");

const moviesContainer = document.getElementById("movies-container");
const seriesContainer = document.getElementById("series-container");
const expiringContainer = document.getElementById("expiring-container");
const allContainer = document.getElementById("all-container");
const tabPanes = Array.from(document.querySelectorAll(".tab-pane"));

const bottomNav = document.getElementById("bottom-nav");
const navCatalogBtn = document.getElementById("nav-catalog");
const navSearchBtn = document.getElementById("nav-search");
const navUpdateBtn = document.getElementById("nav-update");
const updateNavLabel = document.getElementById("update-nav-label");
const navFiltersBtn = document.getElementById("nav-filters");
const navUsersBtn = document.getElementById("nav-users");
const searchBadgeDot = document.getElementById("search-badge-dot");
const filtersBadgeDot = document.getElementById("filters-badge-dot");
const usersBadgeDot = document.getElementById("users-badge-dot");

const filtersSheet = document.getElementById("filters-sheet");
const filtersSheetClose = document.getElementById("filters-sheet-close");
const filtersResetBtn = document.getElementById("filters-reset-btn");
const filtersApplyBtn = document.getElementById("filters-apply-btn");
const filterBar = document.getElementById("filter-bar");
const viewToggle = document.getElementById("view-toggle");
const counter = document.getElementById("counter");
const genreDropdownEl = document.getElementById("genre-dropdown");
const sortDropdownEl = document.getElementById("sort-dropdown");

const pickerSheet = document.getElementById("picker-sheet");
const pickerSheetTitle = document.getElementById("picker-sheet-title");
const pickerSheetClose = document.getElementById("picker-sheet-close");
const pickerSheetList = document.getElementById("picker-sheet-list");

const usersSheet = document.getElementById("users-sheet");
const usersSheetClose = document.getElementById("users-sheet-close");
const usersSubtabs = document.getElementById("users-subtabs");
const usersFilterPanel = document.getElementById("users-filter-panel");
const usersManagePanel = document.getElementById("users-manage-panel");
const usersCancelBtn = document.getElementById("users-cancel-btn");
const usersSaveBtn = document.getElementById("users-save-btn");

const usersFilterBar = document.getElementById("users-filter-bar");
const usersFilterHint = document.getElementById("users-filter-hint");
const userMatchSection = document.getElementById("user-match-section");
const userMatchToggle = document.getElementById("user-match-toggle");
const trackedUsersList = document.getElementById("tracked-users-list");
const manualUserForm = document.getElementById("manual-user-form");
const manualUserInput = document.getElementById("manual-user-input");
const userSuggestionsMenu = document.getElementById("user-suggestions-menu");
const socialTabs = document.getElementById("social-tabs");
const socialSearchInput = document.getElementById("social-search-input");
const socialUsersList = document.getElementById("social-users-list");
const usersTokenBox = document.getElementById("users-token-box");
const usersTokenInput = document.getElementById("users-token-input");
const usersModalError = document.getElementById("users-modal-error");

const updateModal = document.getElementById("update-modal");
const updateModalCard = document.getElementById("update-modal-card");
const updateConfirmView = document.getElementById("update-confirm-view");
const modalConfirmDesc = document.getElementById("modal-confirm-desc");
const githubTokenBox = document.getElementById("github-token-box");
const githubTokenInput = document.getElementById("github-token-input");
const githubTokenSaved = document.getElementById("github-token-saved");
const githubTokenChange = document.getElementById("github-token-change");
const modalInlineError = document.getElementById("modal-inline-error");
const updateConfirmBtn = document.getElementById("update-confirm-btn");
const updateCancelBtn = document.getElementById("update-cancel-btn");
const updateProgressView = document.getElementById("update-progress-view");
const updateProgressText = document.getElementById("update-progress-text");
const updateFeedbackView = document.getElementById("update-feedback-view");
const updateFeedbackIcon = document.getElementById("update-feedback-icon");
const updateFeedbackTitle = document.getElementById("update-feedback-title");
const updateFeedbackText = document.getElementById("update-feedback-text");
const updateFeedbackClose = document.getElementById("update-feedback-close");

/* --- STATO APPLICAZIONE --- */

let currentRawData = null;
let baseHeaderMetaText = "";
let headerMetaRevertTimer = null;
let bannerAutoHideTimer = null;
let baselineItemsSnapshot = [];
let allItems = [];
let ownerUsername = "";
let activeUsersData = [];
let socialConnections = [];
let selectedUsers = new Set();
let userMatchMode = loadSavedMatchMode();

let draftSelectedUsers = new Set();
let draftMatchMode = userMatchMode;
let draftExtraUsers = [];
let activeSocialTab = "all";
let activeUsersSubtab = "filter";

let activeTabIndex = loadSavedActiveTab();
let activeFilter = "all";
let activeSort = "default";
let activeGenre = "all";
let activeView = loadSavedView();
let currentUpdatedAt = null;
let currentFullSyncAt = null;
let pollTimer = null;
let isUpdating = false;
let isBackgroundSyncing = false;
let isLiveSyncing = false;
let lastLiveSyncFinishedAt = 0;
let pendingFreshData = null;
let wakeLockSentinel = null;

let userSearchTimer = null;
let userSearchSeq = 0;

const overlayCloseTimers = new WeakMap();
const pickerConfigs = new WeakMap();
let activePickerDropdownEl = null;

let maxViewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
let wasKeyboardOpen = false;

/* --- UTILITY --- */

function normalizeUsername(raw) {
  return String(raw || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
}

function isCapacitorApp() {
  return Boolean(
    window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform()
  );
}

function getCapacitorHttpPlugin() {
  if (!isCapacitorApp()) return null;
  const cap = window.Capacitor;
  if (typeof cap.isPluginAvailable === "function" && !cap.isPluginAvailable("CapacitorHttp")) {
    return null;
  }
  const plugin = cap.Plugins?.CapacitorHttp;
  return plugin && (typeof plugin.get === "function" || typeof plugin.request === "function")
    ? plugin
    : null;
}

function getLetterboxdBrowserPlugin() {
  if (!isCapacitorApp()) return null;
  const plugin = window.Capacitor?.Plugins?.LetterboxdBrowser;
  return plugin && typeof plugin.fetchHtml === "function" ? plugin : null;
}

function hasNativeLetterboxdAccess() {
  return Boolean(getLetterboxdBrowserPlugin() || getCapacitorHttpPlugin());
}

function isLocalMode() {
  if (isCapacitorApp()) return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getLocalDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function extractFilmSlug(url) {
  const match = String(url || "").match(/\/film\/([^/?#]+)/i);
  return match ? match[1].toLowerCase() : "";
}

function getItemSlug(item) {
  const explicit = String(item?.slug || "").trim().toLowerCase();
  return explicit || extractFilmSlug(item?.letterboxd_url);
}

function getItemKey(item) {
  const slug = getItemSlug(item);
  if (slug) return `slug:${slug}`;
  return `title:${String(item.title || "").trim().toLowerCase()}:${item.year || ""}`;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function blurActiveInput() {
  const el = document.activeElement;
  if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
    el.blur();
  }
}

function setHeaderStatusText(shortText = "", revertAfterMs = 0) {
  clearTimeout(headerMetaRevertTimer);
  metaInfo.textContent = shortText || baseHeaderMetaText;
  if (shortText && revertAfterMs > 0) {
    headerMetaRevertTimer = setTimeout(() => {
      if (!isBackgroundSyncing && !isLiveSyncing) {
        metaInfo.textContent = baseHeaderMetaText;
      }
    }, revertAfterMs);
  }
}

function loadSavedView() {
  try {
    return localStorage.getItem(STORAGE_VIEW_KEY) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

function saveView(view) {
  try {
    localStorage.setItem(STORAGE_VIEW_KEY, view);
  } catch {
    // Ignora
  }
}

function loadSavedActiveTab() {
  try {
    const idx = parseInt(localStorage.getItem(STORAGE_ACTIVE_TAB_KEY), 10);
    return Number.isInteger(idx) && idx >= 0 && idx <= 3 ? idx : 0;
  } catch {
    return 0;
  }
}

function saveActiveTab(index) {
  try {
    localStorage.setItem(STORAGE_ACTIVE_TAB_KEY, String(index));
  } catch {
    // Ignora
  }
}

function loadSavedMatchMode() {
  try {
    return localStorage.getItem(STORAGE_MATCH_MODE_KEY) === "intersection"
      ? "intersection"
      : "union";
  } catch {
    return "union";
  }
}

function saveMatchMode(mode) {
  try {
    localStorage.setItem(STORAGE_MATCH_MODE_KEY, mode);
  } catch {
    // Ignora
  }
}

function loadSavedSelectedUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_SELECTED_USERS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeUsername).filter(Boolean) : null;
  } catch {
    return null;
  }
}

function saveSelectedUsers() {
  try {
    localStorage.setItem(STORAGE_SELECTED_USERS_KEY, JSON.stringify(Array.from(selectedUsers)));
  } catch {
    // Ignora
  }
}

function loadGithubToken() {
  try {
    return (localStorage.getItem(STORAGE_TOKEN_KEY) || "").trim();
  } catch {
    return "";
  }
}

function saveGithubToken(token) {
  try {
    if (token) {
      localStorage.setItem(STORAGE_TOKEN_KEY, token.trim());
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  } catch {
    // Ignora
  }
}

function loadLocalRemovals(updatedAt) {
  if (!updatedAt) return {};
  try {
    const raw = localStorage.getItem(STORAGE_LOCAL_REMOVALS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && parsed.updated_at === updatedAt && parsed.byUser) {
      return parsed.byUser;
    }
  } catch {
    // Ignora
  }
  return {};
}

function saveLocalRemovals(updatedAt, byUser) {
  try {
    if (!updatedAt || !byUser || Object.keys(byUser).length === 0) {
      localStorage.removeItem(STORAGE_LOCAL_REMOVALS_KEY);
      return;
    }
    localStorage.setItem(
      STORAGE_LOCAL_REMOVALS_KEY,
      JSON.stringify({ updated_at: updatedAt, byUser })
    );
  } catch {
    // Ignora
  }
}

function ensureAtLeastOneUser(targetSet) {
  const validUsers = activeUsersData.map((u) => u.username).filter(Boolean);
  for (const u of Array.from(targetSet)) {
    if (!validUsers.includes(u)) {
      targetSet.delete(u);
    }
  }
  if (targetSet.size === 0) {
    if (ownerUsername && validUsers.includes(ownerUsername)) {
      targetSet.add(ownerUsername);
    } else if (validUsers.length > 0) {
      targetSet.add(validUsers[0]);
    }
  }
}

/* --- GESTIONE ANIMAZIONI OVERLAY & SWIPE-TO-DISMISS --- */

function isOverlayOpen(el) {
  return Boolean(el && el.classList.contains("is-open") && !el.classList.contains("hidden"));
}

function openOverlayAnimated(el) {
  if (!el) return;
  const prevTimer = overlayCloseTimers.get(el);
  if (prevTimer) {
    clearTimeout(prevTimer);
    overlayCloseTimers.delete(el);
  }
  const card = el.querySelector(".sheet-card, .modal-card");
  if (card) {
    card.classList.remove("is-dragging");
    card.style.transform = "";
  }
  el.style.backgroundColor = "";
  el.classList.remove("hidden");
  void el.offsetHeight;
  el.classList.add("is-open");
}

function closeOverlayAnimated(el, immediate = false) {
  if (!el || el.classList.contains("hidden")) return;
  const prevTimer = overlayCloseTimers.get(el);
  if (prevTimer) {
    clearTimeout(prevTimer);
    overlayCloseTimers.delete(el);
  }
  const card = el.querySelector(".sheet-card, .modal-card");
  if (card) {
    card.classList.remove("is-dragging");
    card.style.transform = "";
  }
  el.style.backgroundColor = "";
  el.classList.remove("is-open");

  if (immediate) {
    el.classList.add("hidden");
    return;
  }

  const timer = setTimeout(() => {
    overlayCloseTimers.delete(el);
    if (!el.classList.contains("is-open")) {
      el.classList.add("hidden");
    }
  }, 260);
  overlayCloseTimers.set(el, timer);
}

function attachSheetSwipeToDismiss(overlayEl, onDismiss) {
  const card = overlayEl?.querySelector(".sheet-card");
  if (!overlayEl || !card) return;

  let startY = 0;
  let startX = 0;
  let startTime = 0;
  let currentDy = 0;
  let dragging = false;
  let canDrag = false;

  const isScrollableAtTop = (target) => {
    let node = target;
    while (node && node !== card) {
      if (node.nodeType === 1) {
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight + 2) {
          if (node.scrollTop > 1) return false;
        }
      }
      node = node.parentElement;
    }
    return true;
  };

  card.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1 || !isOverlayOpen(overlayEl)) return;
      if (e.target.closest("input, textarea, select")) {
        canDrag = false;
        return;
      }
      const inChrome = Boolean(e.target.closest(".sheet-handle, .sheet-header, .sheet-subtabs"));
      canDrag = inChrome || isScrollableAtTop(e.target);
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      startTime = Date.now();
      currentDy = 0;
      dragging = false;
    },
    { passive: true }
  );

  card.addEventListener(
    "touchmove",
    (e) => {
      if (!canDrag || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - startY;
      const dx = e.touches[0].clientX - startX;

      if (!dragging) {
        if (dy < 8) {
          if (dy < -8 || Math.abs(dx) > 12) canDrag = false;
          return;
        }
        if (dy > Math.abs(dx) * 1.2) {
          dragging = true;
          blurActiveInput();
          card.classList.add("is-dragging");
        } else {
          canDrag = false;
          return;
        }
      }

      if (dragging) {
        currentDy = Math.max(0, dy);
        card.style.transform = `translateY(${currentDy}px)`;
        const progress = Math.min(1, currentDy / Math.max(220, card.offsetHeight || 300));
        overlayEl.style.backgroundColor = `rgba(0, 0, 0, ${(0.66 * (1 - progress * 0.7)).toFixed(3)})`;
      }
    },
    { passive: true }
  );

  const endDrag = () => {
    if (!dragging) {
      canDrag = false;
      return;
    }
    const elapsed = Math.max(1, Date.now() - startTime);
    const velocity = currentDy / elapsed;
    const shouldClose = currentDy > 95 || (currentDy > 42 && velocity > 0.45);

    card.classList.remove("is-dragging");
    overlayEl.style.backgroundColor = "";

    if (shouldClose) {
      card.style.transform = "";
      onDismiss();
    } else {
      card.style.transform = "";
    }

    dragging = false;
    canDrag = false;
    currentDy = 0;
  };

  card.addEventListener("touchend", endDrag, { passive: true });
  card.addEventListener("touchcancel", endDrag, { passive: true });
}

/* --- GESTIONE TASTIERA MOBILE (FOCUS, SCROLL E VISUAL VIEWPORT) --- */

function syncKeyboardState() {
  const activeEl = document.activeElement;
  const isInputFocused = Boolean(
    activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")
  );
  const currentH = window.visualViewport ? window.visualViewport.height : window.innerHeight;

  if (!isInputFocused && currentH > maxViewportHeight) {
    maxViewportHeight = currentH;
  }

  const shrunk = maxViewportHeight - currentH > 110;
  const keyboardNowOpen = isInputFocused && shrunk;

  document.body.classList.toggle("keyboard-open", keyboardNowOpen);

  if (keyboardNowOpen && activeEl) {
    const insideSheet = activeEl.closest(".sheet-body");
    if (insideSheet) {
      requestAnimationFrame(() => {
        activeEl.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  } else if (wasKeyboardOpen && !shrunk && isInputFocused) {
    activeEl.blur();
  }

  wasKeyboardOpen = keyboardNowOpen;
}

function initKeyboardBehaviors() {
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncKeyboardState);
  }
  window.addEventListener("resize", syncKeyboardState);
  window.addEventListener("orientationchange", () => {
    setTimeout(() => {
      maxViewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      syncKeyboardState();
    }, 300);
  });

  document.addEventListener("focusin", (e) => {
    const target = e.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
      setTimeout(() => {
        syncKeyboardState();
        if (target.closest(".sheet-body")) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 160);
    }
  });

  document.addEventListener("focusout", () => {
    setTimeout(syncKeyboardState, 80);
  });

  // Chiude la tastiera appena si inizia a scorrere risultati o contatti
  let scrollStartY = 0;
  let scrollTrackActive = false;

  document.addEventListener(
    "touchstart",
    (e) => {
      const activeEl = document.activeElement;
      if (!activeEl || (activeEl.tagName !== "INPUT" && activeEl.tagName !== "TEXTAREA")) {
        scrollTrackActive = false;
        return;
      }
      if (e.target.closest("input, textarea, .search-clear")) {
        scrollTrackActive = false;
        return;
      }
      scrollTrackActive = Boolean(
        e.target.closest(".tab-pane, .social-list, .user-suggestions-menu, .sheet-body")
      );
      scrollStartY = e.touches[0]?.clientY || 0;
    },
    { passive: true }
  );

  document.addEventListener(
    "touchmove",
    (e) => {
      if (!scrollTrackActive) return;
      const dy = Math.abs((e.touches[0]?.clientY || 0) - scrollStartY);
      if (dy > 14) {
        blurActiveInput();
        scrollTrackActive = false;
      }
    },
    { passive: true }
  );
}

/* --- GESTIONE TASTO INDIETRO NATIVO (ANDROID & ESC) --- */

window.handleAppBackNavigation = function () {
  if (isOverlayOpen(pickerSheet)) {
    closePickerSheet();
    return true;
  }

  if (isOverlayOpen(updateModal)) {
    if (isUpdating) return true;
    closeModal();
    return true;
  }

  if (isOverlayOpen(usersSheet)) {
    if (userSuggestionsMenu && !userSuggestionsMenu.classList.contains("hidden")) {
      hideUserSuggestions();
      blurActiveInput();
      return true;
    }
    closeAllSheets();
    return true;
  }

  if (isOverlayOpen(filtersSheet)) {
    closeAllSheets();
    return true;
  }

  if (isSearchOpen()) {
    toggleSearchDrawer(false);
    return true;
  }

  if (activeTabIndex !== 0) {
    setActiveTab(0);
    return true;
  }

  return false;
};

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    window.handleAppBackNavigation();
  }
});

/* --- HTTP NATIVO ANDROID (BYPASS CORS E CLOUDFLARE PER LETTERBOXD) --- */

async function nativeBrowserGet(url, options = {}) {
  const browserPlugin = getLetterboxdBrowserPlugin();
  if (!browserPlugin) {
    return { ok: false, status: 0, blocked: false, text: "", error: "browser_plugin_non_disponibile" };
  }
  try {
    const res = await browserPlugin.fetchHtml({
      url,
      waitSelector: options.waitSelector || "",
      timeoutMs: options.timeoutMs || 14000
    });
    const text = typeof res?.html === "string" ? res.html : "";
    const status = Number(res?.status) || 0;
    const blocked = Boolean(res?.blocked);
    return {
      ok: Boolean(res?.ok) && !blocked && text.length > 0,
      status,
      blocked,
      text,
      error: res?.error || ""
    };
  } catch (err) {
    return { ok: false, status: 0, blocked: false, text: "", error: err?.message || "errore_browser" };
  }
}

async function nativeHttpGet(url, extraHeaders = {}, options = {}) {
  if (options.preferBrowser && getLetterboxdBrowserPlugin()) {
    return await nativeBrowserGet(url, options);
  }

  const httpPlugin = getCapacitorHttpPlugin();
  let httpResult = { ok: false, status: 0, blocked: false, text: "", error: "plugin_non_disponibile" };

  if (httpPlugin) {
    try {
      const reqOptions = {
        url,
        responseType: "text",
        headers: {
          "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7",
          ...extraHeaders
        },
        connectTimeout: 10000,
        readTimeout: 12000
      };
      const response =
        typeof httpPlugin.get === "function"
          ? await httpPlugin.get(reqOptions)
          : await httpPlugin.request({ ...reqOptions, method: "GET" });

      const text =
        typeof response.data === "string"
          ? response.data
          : response.data != null
            ? String(response.data)
            : "";
      const status = Number(response.status) || 0;
      const isBlocked =
        status === 403 ||
        status === 429 ||
        status === 503 ||
        /Just a moment|cf-browser-verification|challenge-platform|Attention Required/i.test(text);
      httpResult = {
        ok: status >= 200 && status < 300 && !isBlocked,
        status,
        blocked: isBlocked,
        text,
        error: ""
      };
    } catch (err) {
      httpResult = {
        ok: false,
        status: 0,
        blocked: false,
        text: "",
        error: err?.message || "errore_rete"
      };
    }
  }

  if (httpResult.ok) return httpResult;

  if (getLetterboxdBrowserPlugin()) {
    const browserRes = await nativeBrowserGet(url, options);
    if (browserRes.ok || !httpResult.status) {
      return browserRes;
    }
  }

  return httpResult;
}

/* --- SCHERMO SEMPRE ATTIVO & RIATTIVAZIONE LIVE AL RIENTRO --- */

async function requestScreenWakeLock() {
  if (!("wakeLock" in navigator)) return;
  try {
    wakeLockSentinel = await navigator.wakeLock.request("screen");
    wakeLockSentinel.addEventListener("release", () => {
      wakeLockSentinel = null;
    });
  } catch {
    // Ignora
  }
}

async function handleAppBecameActive() {
  requestScreenWakeLock();
  if (isUpdating || isLiveSyncing || isBackgroundSyncing || !currentRawData) return;
  if (Date.now() - lastLiveSyncFinishedAt < 6000) return;

  const scanResult = await fastScanWatchlistAndSync();
  maybeRunBackgroundSync(scanResult);
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    handleAppBecameActive();
  }
});

document.addEventListener("resume", () => {
  handleAppBecameActive();
});

/* --- NAVIGAZIONE TAB + SWIPE FLUIDO CON INDICATORE 1:1 --- */

function updateTabIndicator() {
  const buttons = topTabs.querySelectorAll(".tab-btn");
  const activeBtn = buttons[activeTabIndex];
  if (!activeBtn) return;

  tabIndicator.classList.remove("is-dragging");
  tabIndicator.style.width = `${activeBtn.offsetWidth}px`;
  tabIndicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
}

function updateTabIndicatorForDrag(dx, width) {
  const buttons = topTabs.querySelectorAll(".tab-btn");
  const currentBtn = buttons[activeTabIndex];
  if (!currentBtn || !width) return;

  const ratio = Math.max(-1, Math.min(1, -dx / width));
  const targetIdx =
    ratio > 0 ? Math.min(3, activeTabIndex + 1) : Math.max(0, activeTabIndex - 1);
  const targetBtn = buttons[targetIdx];
  const t = Math.abs(ratio);

  const left = currentBtn.offsetLeft + (targetBtn.offsetLeft - currentBtn.offsetLeft) * t;
  const w = currentBtn.offsetWidth + (targetBtn.offsetWidth - currentBtn.offsetWidth) * t;

  tabIndicator.classList.add("is-dragging");
  tabIndicator.style.width = `${w}px`;
  tabIndicator.style.transform = `translateX(${left}px)`;
}

function setActiveTab(index, options = {}) {
  const { animate = true } = options;
  const clamped = Math.max(0, Math.min(3, index));
  activeTabIndex = clamped;
  saveActiveTab(clamped);

  topTabs.querySelectorAll(".tab-btn").forEach((btn, idx) => {
    const isSelected = idx === clamped;
    btn.classList.toggle("active", isSelected);
    btn.setAttribute("aria-selected", String(isSelected));
  });

  if (!animate) {
    tabsTrack.classList.add("is-dragging");
    tabIndicator.classList.add("is-dragging");
  } else {
    tabsTrack.classList.remove("is-dragging");
    tabIndicator.classList.remove("is-dragging");
  }

  tabsTrack.style.transform = `translateX(-${clamped * 100}%)`;
  updateTabIndicator();

  if (!animate) {
    requestAnimationFrame(() => {
      tabsTrack.classList.remove("is-dragging");
      tabIndicator.classList.remove("is-dragging");
    });
  }
}

function initTabSwipe() {
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let currentDx = 0;
  let swipeMode = null;

  tabsViewport.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTime = Date.now();
      currentDx = 0;
      swipeMode = null;
    },
    { passive: true }
  );

  tabsViewport.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (swipeMode === null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        swipeMode = Math.abs(dx) > Math.abs(dy) * 1.25 ? "horizontal" : "vertical";
      }

      if (swipeMode !== "horizontal") return;

      currentDx = dx;
      let resistedDx = dx;
      if ((activeTabIndex === 0 && dx > 0) || (activeTabIndex === 3 && dx < 0)) {
        resistedDx = dx * 0.25;
      }

      const width = tabsViewport.offsetWidth || 1;
      const percentOffset = -activeTabIndex * 100 + (resistedDx / width) * 100;
      tabsTrack.classList.add("is-dragging");
      tabsTrack.style.transform = `translateX(${percentOffset}%)`;
      updateTabIndicatorForDrag(resistedDx, width);
    },
    { passive: true }
  );

  const finishSwipe = () => {
    if (swipeMode !== "horizontal") {
      swipeMode = null;
      return;
    }

    tabsTrack.classList.remove("is-dragging");
    tabIndicator.classList.remove("is-dragging");

    const width = tabsViewport.offsetWidth || 300;
    const elapsed = Math.max(1, Date.now() - startTime);
    const velocity = Math.abs(currentDx) / elapsed;
    const isFlick = Math.abs(currentDx) > 36 && velocity > 0.35;
    const threshold = width * 0.2;

    if ((currentDx < -threshold || (isFlick && currentDx < 0)) && activeTabIndex < 3) {
      setActiveTab(activeTabIndex + 1);
    } else if ((currentDx > threshold || (isFlick && currentDx > 0)) && activeTabIndex > 0) {
      setActiveTab(activeTabIndex - 1);
    } else {
      setActiveTab(activeTabIndex);
    }

    swipeMode = null;
    currentDx = 0;
  };

  tabsViewport.addEventListener("touchend", finishSwipe, { passive: true });
  tabsViewport.addEventListener("touchcancel", finishSwipe, { passive: true });
}

/* --- PICKER MODALE DEDICATO (GENERE E ORDINAMENTO MAI TRONCATI) --- */

function closePickerSheet(immediate = false) {
  if (activePickerDropdownEl) {
    activePickerDropdownEl.classList.remove("open");
    const trigger = activePickerDropdownEl.querySelector(".custom-select-trigger");
    if (trigger) trigger.setAttribute("aria-expanded", "false");
    activePickerDropdownEl = null;
  }
  closeOverlayAnimated(pickerSheet, immediate);
}

function openPickerSheetFor(dropdownEl) {
  const cfg = pickerConfigs.get(dropdownEl);
  if (!cfg) return;

  blurActiveInput();

  if (activePickerDropdownEl && activePickerDropdownEl !== dropdownEl) {
    activePickerDropdownEl.classList.remove("open");
    const prevTrigger = activePickerDropdownEl.querySelector(".custom-select-trigger");
    if (prevTrigger) prevTrigger.setAttribute("aria-expanded", "false");
  }

  activePickerDropdownEl = dropdownEl;
  dropdownEl.classList.add("open");
  const trigger = dropdownEl.querySelector(".custom-select-trigger");
  if (trigger) trigger.setAttribute("aria-expanded", "true");

  pickerSheetTitle.textContent = cfg.title || "Seleziona";
  pickerSheetList.innerHTML = "";

  let selectedBtn = null;
  const fragment = document.createDocumentFragment();

  cfg.options.forEach((opt) => {
    const isSelected = opt.value === cfg.currentValue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `picker-option${isSelected ? " selected" : ""}`;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(isSelected));

    const labelSpan = document.createElement("span");
    labelSpan.textContent = opt.label;
    btn.appendChild(labelSpan);

    if (isSelected) {
      const check = document.createElement("span");
      check.className = "picker-option-check";
      check.textContent = "✓";
      btn.appendChild(check);
      selectedBtn = btn;
    }

    btn.addEventListener("click", () => {
      closePickerSheet();
      cfg.onSelect(opt.value);
    });

    fragment.appendChild(btn);
  });

  pickerSheetList.appendChild(fragment);
  openOverlayAnimated(pickerSheet);

  if (selectedBtn) {
    requestAnimationFrame(() => {
      selectedBtn.scrollIntoView({ block: "center", behavior: "instant" });
    });
  } else {
    pickerSheetList.scrollTop = 0;
  }
}

function setupCustomSelect(dropdownEl, options, currentValue, onSelect) {
  const trigger = dropdownEl.querySelector(".custom-select-trigger");
  const valueEl = dropdownEl.querySelector(".custom-select-value");

  const activeOpt = options.find((o) => o.value === currentValue) || options[0];
  valueEl.textContent = activeOpt ? activeOpt.label : "";

  pickerConfigs.set(dropdownEl, {
    title: dropdownEl.dataset.pickerTitle || "Seleziona",
    options,
    currentValue: activeOpt ? activeOpt.value : "",
    onSelect
  });

  if (!dropdownEl.dataset.bound) {
    dropdownEl.dataset.bound = "true";
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      openPickerSheetFor(dropdownEl);
    });
  }
}

/* --- SUGGERIMENTO AUTOMATICO UTENTI ESISTENTI (LETTERBOXD) --- */

function hideUserSuggestions() {
  if (!userSuggestionsMenu) return;
  userSuggestionsMenu.classList.add("hidden");
  userSuggestionsMenu.innerHTML = "";
}

function scrollUserAutocompleteIntoView() {
  const wrap = manualUserInput?.closest(".user-autocomplete-wrap");
  if (!wrap) return;
  requestAnimationFrame(() => {
    wrap.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function parseLetterboxdMemberSearchHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const results = [];
  const seen = new Set();

  const tryAddAnchor = (a) => {
    if (a.closest("header, footer, nav, .site-nav, .pagination, .search-filter, aside")) return;
    const rawHref = (a.getAttribute("href") || "").trim();
    const cleanPath = rawHref.replace(/^https?:\/\/(?:www\.)?letterboxd\.com/i, "");
    const match = cleanPath.match(/^\/([a-zA-Z0-9_-]{2,30})\/?$/);
    if (!match) return;

    const uname = normalizeUsername(match[1]);
    if (!uname || LETTERBOXD_RESERVED_SLUGS.has(uname) || seen.has(uname)) return;

    const container = a.closest("li, .person-summary, .table-person, tr, article");
    const nameEl = container?.querySelector("a.name, .title-2 a, .title-3 a, h3 a, h2 a");
    const imgAlt = container?.querySelector("img")?.getAttribute("alt") || "";
    const displayName = (nameEl?.textContent || a.textContent || imgAlt || uname).trim() || uname;

    seen.add(uname);
    results.push({ username: uname, display_name: displayName, source: "letterboxd" });
  };

  const primaryAnchors = doc.querySelectorAll(
    "ul.results li a.name, ul.results li .title-2 a, ul.results li .title-3 a, " +
    ".search-result a.name, .person-summary a.name, .person-summary a.avatar, " +
    ".table-person a.name, .member-summary a"
  );
  primaryAnchors.forEach(tryAddAnchor);

  if (results.length === 0) {
    const fallbackAnchors = doc.querySelectorAll(
      "ul.results a[href], .search-results a[href], section.section a[href]"
    );
    fallbackAnchors.forEach(tryAddAnchor);
  }

  return results.slice(0, 8);
}

async function checkExactLetterboxdProfile(username) {
  const norm = normalizeUsername(username);
  if (!norm || !/^[a-z0-9_-]{2,30}$/.test(norm) || LETTERBOXD_RESERVED_SLUGS.has(norm)) {
    return null;
  }

  const resp = await nativeHttpGet(
    `https://letterboxd.com/${encodeURIComponent(norm)}/`,
    {},
    { preferBrowser: true, waitSelector: "h1, .profile-name-wrap, .person-display-name", timeoutMs: 10000 }
  );
  if (resp.ok && resp.text) {
    const doc = new DOMParser().parseFromString(resp.text, "text/html");
    if (!/Page not found|404/i.test(doc.title || "")) {
      const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute("content") || "";
      const h1Text = doc.querySelector("h1.title-1, .profile-name-wrap h1, .person-display-name")?.textContent || "";
      const rawTitle = (h1Text || ogTitle)
        .replace(/’s profile.*$/i, "")
        .replace(/'s profile.*$/i, "")
        .trim();
      return {
        username: norm,
        display_name: rawTitle || norm,
        source: "letterboxd"
      };
    }
  }

  const rssResp = await nativeHttpGet(`https://letterboxd.com/${encodeURIComponent(norm)}/rss/`, {
    Accept: "application/rss+xml, application/xml, text/xml, */*"
  });
  if (rssResp.ok && rssResp.text && /<rss[\s>]/i.test(rssResp.text)) {
    const titleMatch = rssResp.text.match(/<title>(?:<!\[CDATA\[)?\s*Letterboxd\s*[-–—]\s*([^<\]]+)/i);
    const displayName = titleMatch ? titleMatch[1].trim() : norm;
    return {
      username: norm,
      display_name: displayName || norm,
      source: "letterboxd"
    };
  }

  return null;
}

function renderUserSuggestions(items, statusMessage = "") {
  if (!userSuggestionsMenu) return;
  userSuggestionsMenu.innerHTML = "";

  if (statusMessage && items.length === 0) {
    const statusEl = document.createElement("div");
    statusEl.className = "user-suggestion-status";
    statusEl.textContent = statusMessage;
    userSuggestionsMenu.appendChild(statusEl);
    userSuggestionsMenu.classList.remove("hidden");
    scrollUserAutocompleteIntoView();
    return;
  }

  if (items.length === 0) {
    hideUserSuggestions();
    return;
  }

  const fragment = document.createDocumentFragment();
  items.forEach((person) => {
    const uname = normalizeUsername(person.username);
    const isOwner = uname === ownerUsername;
    const isAdded = isOwner || draftExtraUsers.includes(uname);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "user-suggestion-item";
    btn.disabled = isAdded;

    const meta = document.createElement("div");
    meta.className = "user-suggestion-meta";

    const name = document.createElement("div");
    name.className = "user-suggestion-name";
    name.textContent = person.display_name || uname;

    const handle = document.createElement("div");
    handle.className = "user-suggestion-handle";
    handle.textContent = `@${uname}`;

    meta.append(name, handle);

    const badge = document.createElement("span");
    badge.className = `user-suggestion-badge${isAdded ? " is-added" : ""}`;
    badge.textContent = isOwner ? "Principale" : isAdded ? "Aggiunto" : "+ Aggiungi";

    btn.append(meta, badge);
    if (!isAdded) {
      btn.addEventListener("click", () => {
        addDraftUser(uname);
        manualUserInput.value = "";
        hideUserSuggestions();
        blurActiveInput();
      });
    }

    fragment.appendChild(btn);
  });

  if (statusMessage) {
    const footerStatus = document.createElement("div");
    footerStatus.className = "user-suggestion-status";
    footerStatus.textContent = statusMessage;
    fragment.appendChild(footerStatus);
  }

  userSuggestionsMenu.appendChild(fragment);
  userSuggestionsMenu.classList.remove("hidden");
  scrollUserAutocompleteIntoView();
}

function handleManualUserInputChange() {
  const raw = manualUserInput.value.trim();
  const q = normalizeUsername(raw);
  clearTimeout(userSearchTimer);
  userSearchSeq += 1;
  const currentSeq = userSearchSeq;

  if (raw.length < 2) {
    hideUserSuggestions();
    return;
  }

  const localMatches = socialConnections
    .filter((p) => {
      const u = (p.username || "").toLowerCase();
      const d = (p.display_name || "").toLowerCase();
      return u.includes(q) || d.includes(raw.toLowerCase());
    })
    .slice(0, 5)
    .map((p) => ({
      username: normalizeUsername(p.username),
      display_name: p.display_name || p.username,
      source: "local"
    }));

  const hasNative = hasNativeLetterboxdAccess();
  const canSearchLive = hasNative && raw.length >= 3;

  if (canSearchLive) {
    renderUserSuggestions(localMatches, "Ricerca profili su Letterboxd...");
    userSearchTimer = setTimeout(async () => {
      const encoded = encodeURIComponent(raw);

      const resp = await nativeHttpGet(
        `https://letterboxd.com/search/members/${encoded}/`,
        { Referer: "https://letterboxd.com/" },
        {
          preferBrowser: true,
          waitSelector: "ul.results li, .person-summary, .table-person, .search-results-empty, p.empty-text",
          timeoutMs: 12000
        }
      );
      if (currentSeq !== userSearchSeq) return;

      let liveResults = resp.ok ? parseLetterboxdMemberSearchHtml(resp.text) : [];

      if (!liveResults.some((r) => r.username === q) && /^[a-z0-9_-]{3,30}$/.test(q)) {
        const exact = await checkExactLetterboxdProfile(q);
        if (currentSeq !== userSearchSeq) return;
        if (exact) {
          liveResults = [exact, ...liveResults];
        }
      }

      const merged = [];
      const seen = new Set();
      [...localMatches, ...liveResults].forEach((p) => {
        if (!p.username || seen.has(p.username)) return;
        seen.add(p.username);
        merged.push(p);
      });

      if (merged.length > 0) {
        renderUserSuggestions(merged.slice(0, 8), "");
      } else if (resp.blocked) {
        renderUserSuggestions(
          [],
          `Ricerca bloccata da Letterboxd (HTTP ${resp.status || 403}). Digita lo username esatto e premi Aggiungi.`
        );
      } else if (!resp.ok && resp.status > 0) {
        renderUserSuggestions(
          [],
          `Letterboxd ha risposto HTTP ${resp.status}. Puoi comunque usare Aggiungi.`
        );
      } else if (!resp.ok && resp.error) {
        renderUserSuggestions(
          [],
          `Errore richiesta (${resp.error}). Puoi comunque usare Aggiungi.`
        );
      } else {
        renderUserSuggestions([], "Nessun profilo Letterboxd trovato.");
      }
    }, 600);
  } else if (!hasNative && raw.length >= 3) {
    renderUserSuggestions(
      localMatches,
      "Suggerimenti live disponibili sull'app Android. Qui digita lo username e premi Aggiungi."
    );
  } else {
    renderUserSuggestions(localMatches, "");
  }
}

/* --- SCANSIONE VELOCE WATCHLIST + RIMOZIONE IMMEDIATA + SCRAPING MIRATO --- */

async function fastScanWatchlistAndSync() {
  const emptyResult = { addedSlugs: [], removedSlugs: [], userLinkChanged: false };
  const browserPlugin = getLetterboxdBrowserPlugin();
  if (
    isLiveSyncing ||
    !browserPlugin ||
    typeof browserPlugin.scanWatchlists !== "function" ||
    activeUsersData.length === 0
  ) {
    return emptyResult;
  }

  isLiveSyncing = true;
  setHeaderStatusText("Controllo...");

  const addedSlugsSet = new Set();
  const removedSlugsSet = new Set();
  let removedLocallyCount = 0;
  let userLinkChanged = false;

  try {
    const usernames = activeUsersData.slice(0, 5).map((u) => u.username);
    const scanRes = await browserPlugin.scanWatchlists({ usernames, timeoutMs: 18000 });
    const resultsMap = scanRes?.results || {};

    const bySlug = new Map();
    allItems.forEach((item) => {
      const s = getItemSlug(item);
      if (s) bySlug.set(s, item);
    });

    const localRemovals = loadLocalRemovals(currentUpdatedAt);
    let removalsChanged = false;

    for (const uname of usernames) {
      const userRes = resultsMap[uname];
      if (!userRes || !userRes.ok || !Array.isArray(userRes.slugs)) continue;

      const liveSlugSet = new Set(
        userRes.slugs.map((s) => String(s || "").trim().toLowerCase()).filter(Boolean)
      );

      liveSlugSet.forEach((slug) => {
        const existing = bySlug.get(slug);
        if (existing) {
          const usersList = getItemUsers(existing);
          if (!usersList.includes(uname)) {
            if (existing.checked && existing.poster_url) {
              existing.users = [...usersList, uname];
              userLinkChanged = true;
            } else {
              addedSlugsSet.add(slug);
            }
          }
        } else {
          addedSlugsSet.add(slug);
        }
      });

      if (userRes.complete) {
        for (let i = allItems.length - 1; i >= 0; i--) {
          const item = allItems[i];
          const slug = getItemSlug(item);
          if (!slug) continue;
          const usersList = getItemUsers(item);
          if (usersList.includes(uname) && !liveSlugSet.has(slug)) {
            const remaining = usersList.filter((u) => u !== uname);
            if (remaining.length === 0) {
              allItems.splice(i, 1);
              bySlug.delete(slug);
            } else {
              item.users = remaining;
            }
            removedSlugsSet.add(slug);
            removedLocallyCount += 1;

            if (!Array.isArray(localRemovals[uname])) localRemovals[uname] = [];
            if (!localRemovals[uname].includes(slug)) {
              localRemovals[uname].push(slug);
              removalsChanged = true;
            }
          }
        }
      }
    }

    if (removalsChanged) {
      saveLocalRemovals(currentUpdatedAt, localRemovals);
    }

    if (removedLocallyCount > 0 || userLinkChanged) {
      activeUsersData.forEach((u) => {
        u.count = allItems.filter((item) => getItemUsers(item).includes(u.username)).length;
      });
      renderUsersFilterBar();
      refreshDynamicFiltersAndList();
    }

    const addedCount = addedSlugsSet.size;
    if (addedCount > 0) {
      setHeaderStatusText(`+${addedCount} ${addedCount === 1 ? "nuovo" : "nuovi"} · Sync...`);
    } else if (removedLocallyCount > 0) {
      setHeaderStatusText(
        `-${removedLocallyCount} ${removedLocallyCount === 1 ? "rimosso" : "rimossi"}`,
        3500
      );
    } else {
      setHeaderStatusText("");
    }
  } catch {
    setHeaderStatusText("");
  } finally {
    isLiveSyncing = false;
    lastLiveSyncFinishedAt = Date.now();
  }

  return {
    addedSlugs: Array.from(addedSlugsSet),
    removedSlugs: Array.from(removedSlugsSet),
    userLinkChanged
  };
}

/* --- CONFRONTO VARIAZIONI E BANNER BACKGROUND --- */

function computeDataDiff(oldItems, newItems) {
  const oldMap = new Map();
  (oldItems || []).forEach((item) => oldMap.set(getItemKey(item), item));

  const newMap = new Map();
  (newItems || []).forEach((item) => newMap.set(getItemKey(item), item));

  let addedTitles = 0;
  let removedTitles = 0;
  let newStreaming = 0;
  let lostStreaming = 0;
  let newExpiring = 0;

  newMap.forEach((newItem, key) => {
    const oldItem = oldMap.get(key);
    const newPlats = new Set((newItem.platforms || []).map((p) => p.id));
    const newExp = isExpiring(newItem);

    if (!oldItem) {
      addedTitles += 1;
      if (newPlats.size > 0) newStreaming += 1;
      if (newExp) newExpiring += 1;
      return;
    }

    const oldPlats = new Set((oldItem.platforms || []).map((p) => p.id));
    const oldExp = isExpiring(oldItem);

    let gainedPlat = false;
    newPlats.forEach((id) => {
      if (!oldPlats.has(id)) gainedPlat = true;
    });
    if (gainedPlat) newStreaming += 1;

    let droppedPlat = false;
    oldPlats.forEach((id) => {
      if (!newPlats.has(id)) droppedPlat = true;
    });
    if (droppedPlat) lostStreaming += 1;

    if (newExp && !oldExp) newExpiring += 1;
  });

  oldMap.forEach((_, key) => {
    if (!newMap.has(key)) removedTitles += 1;
  });

  const parts = [];
  if (addedTitles > 0) parts.push(`+${addedTitles} ${addedTitles === 1 ? "titolo" : "titoli"}`);
  if (removedTitles > 0) parts.push(`-${removedTitles} ${removedTitles === 1 ? "rimosso" : "rimossi"}`);
  if (newStreaming > 0) parts.push(`${newStreaming} ${newStreaming === 1 ? "nuova disponibilità" : "nuove disponibilità"}`);
  if (lostStreaming > 0) parts.push(`${lostStreaming} ${lostStreaming === 1 ? "uscita" : "uscite"} streaming`);
  if (newExpiring > 0) parts.push(`${newExpiring} in scadenza`);

  return {
    addedTitles,
    removedTitles,
    hasChanges: parts.length > 0,
    summary: parts.length > 0 ? parts.join(" · ") : "Nessuna variazione"
  };
}

function showAutoReloadedToast(diffSummary) {
  clearTimeout(bannerAutoHideTimer);
  pendingFreshData = null;
  bgSyncTitle.textContent = "Watchlist aggiornata";
  bgSyncDetail.textContent = diffSummary || "Nuovi titoli aggiunti";
  bgSyncReloadBtn.classList.add("hidden");
  bgSyncBanner.classList.remove("hidden");
  bannerAutoHideTimer = setTimeout(() => {
    hideBackgroundReloadBanner();
  }, 4500);
}

function showBackgroundReloadBanner(freshData, diff) {
  clearTimeout(bannerAutoHideTimer);
  pendingFreshData = freshData;
  bgSyncTitle.textContent = "Aggiornamento pronto";
  bgSyncDetail.textContent = diff.summary;
  bgSyncReloadBtn.classList.remove("hidden");
  bgSyncBanner.classList.remove("hidden");
}

function hideBackgroundReloadBanner() {
  clearTimeout(bannerAutoHideTimer);
  bgSyncBanner.classList.add("hidden");
}

function applyFreshDataAndSaveCache(freshData) {
  saveLocalRemovals(null, null);
  try {
    localStorage.setItem(STORAGE_CACHED_DATA_KEY, JSON.stringify(freshData));
  } catch {
    // Ignora
  }
  applyLoadedData(freshData);
}

function applyPendingFreshData() {
  if (!pendingFreshData) {
    hideBackgroundReloadBanner();
    return;
  }
  const fresh = pendingFreshData;
  pendingFreshData = null;
  hideBackgroundReloadBanner();
  applyFreshDataAndSaveCache(fresh);
}

/* --- GESTIONE BOTTOM NAV & PANNELLI --- */

function isSearchOpen() {
  return searchDrawer.classList.contains("is-open");
}

function syncBottomNavActiveState() {
  const filtersOpen = isOverlayOpen(filtersSheet);
  const usersOpen = isOverlayOpen(usersSheet);
  const searchOpen = isSearchOpen();

  navCatalogBtn.classList.toggle("active", !filtersOpen && !usersOpen && !searchOpen);
  navSearchBtn.classList.toggle("active", searchOpen && !filtersOpen && !usersOpen);
  navFiltersBtn.classList.toggle("active", filtersOpen);
  navUsersBtn.classList.toggle("active", usersOpen);

  const hasSearch = searchInput.value.trim().length > 0;
  const hasFilters = activeFilter !== "all" || activeGenre !== "all" || activeSort !== "default";
  const hasUserFilter = activeUsersData.length > 1 && selectedUsers.size < activeUsersData.length;

  searchBadgeDot.classList.toggle("hidden", !hasSearch);
  filtersBadgeDot.classList.toggle("hidden", !hasFilters);
  usersBadgeDot.classList.toggle("hidden", !hasUserFilter);
}

function closeAllSheets(immediate = false) {
  blurActiveInput();
  closePickerSheet(immediate);
  hideUserSuggestions();
  closeOverlayAnimated(filtersSheet, immediate);
  closeOverlayAnimated(usersSheet, immediate);
  showUsersFilterHint("");
  showUsersModalError("");
  syncBottomNavActiveState();
}

function openFiltersSheet() {
  if (isUpdating) return;
  closeAllSheets(true);
  openOverlayAnimated(filtersSheet);
  syncBottomNavActiveState();
}

function switchUsersSubtab(panelName) {
  blurActiveInput();
  activeUsersSubtab = panelName === "manage" ? "manage" : "filter";
  usersSubtabs.querySelectorAll(".sheet-subtab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.panel === activeUsersSubtab);
  });
  usersFilterPanel.classList.toggle("hidden", activeUsersSubtab !== "filter");
  usersManagePanel.classList.toggle("hidden", activeUsersSubtab !== "manage");
  if (activeUsersSubtab !== "manage") {
    hideUserSuggestions();
  }
}

function openUsersSheet(initialSubtab = "filter") {
  if (isUpdating) return;
  closeAllSheets(true);

  draftSelectedUsers = new Set(selectedUsers);
  ensureAtLeastOneUser(draftSelectedUsers);
  draftMatchMode = userMatchMode;
  draftExtraUsers = [...getCurrentSavedExtraUsers()];

  activeSocialTab = "all";
  socialSearchInput.value = "";
  manualUserInput.value = "";
  hideUserSuggestions();
  showUsersFilterHint("");
  showUsersModalError("");

  socialTabs.querySelectorAll(".segmented-btn").forEach((t) => {
    t.classList.toggle("active", t.dataset.rel === "all");
  });

  if (!isLocalMode() && !loadGithubToken()) {
    usersTokenInput.value = "";
    usersTokenBox.classList.remove("hidden");
  } else {
    usersTokenBox.classList.add("hidden");
  }

  renderUsersFilterBar();
  renderTrackedUsersDraft();
  renderSocialPickerList();
  switchUsersSubtab(initialSubtab);

  openOverlayAnimated(usersSheet);
  syncBottomNavActiveState();
}

function toggleSearchDrawer(forceState = null) {
  closeAllSheets();
  const shouldOpen = forceState !== null ? forceState : !isSearchOpen();

  if (shouldOpen) {
    searchDrawer.inert = false;
    searchDrawer.setAttribute("aria-hidden", "false");
    searchDrawer.classList.add("is-open");
    // Flush sincrono + focus dentro il gesto utente per aprire subito la tastiera nativa
    void searchDrawer.offsetWidth;
    searchInput.focus({ preventScroll: true });
  } else {
    searchInput.blur();
    searchDrawer.classList.remove("is-open");
    searchDrawer.setAttribute("aria-hidden", "true");
    searchDrawer.inert = true;
  }

  syncBottomNavActiveState();
}

/* --- MODALE AGGIORNAMENTO --- */

function showInlineError(message) {
  modalInlineError.textContent = message || "";
  modalInlineError.classList.toggle("hidden", !message);
}

function showUsersFilterHint(message) {
  usersFilterHint.textContent = message || "";
  usersFilterHint.classList.toggle("hidden", !message);
}

function showUsersModalError(message) {
  usersModalError.textContent = message || "";
  usersModalError.classList.toggle("hidden", !message);
}

function prepareConfirmView() {
  showInlineError("");

  if (isLocalMode()) {
    modalConfirmDesc.textContent =
      "Verranno sincronizzate le watchlist da Letterboxd e verificate le disponibilità streaming in Italia.";
    githubTokenBox.classList.add("hidden");
    githubTokenSaved.classList.add("hidden");
    return;
  }

  modalConfirmDesc.textContent =
    "Avvia la verifica completa su GitHub Actions: i nuovi dati compariranno automaticamente al termine (1–2 minuti).";

  const savedToken = loadGithubToken();
  if (savedToken) {
    githubTokenBox.classList.add("hidden");
    githubTokenSaved.classList.remove("hidden");
  } else {
    githubTokenInput.value = "";
    githubTokenBox.classList.remove("hidden");
    githubTokenSaved.classList.add("hidden");
  }
}

function openModal(mode, options = {}) {
  closeAllSheets(true);
  if (appShell) appShell.inert = true;

  updateModalCard.classList.remove("modal-error");
  updateConfirmView.classList.add("hidden");
  updateProgressView.classList.add("hidden");
  updateFeedbackView.classList.add("hidden");

  if (mode === "confirm") {
    prepareConfirmView();
    updateConfirmView.classList.remove("hidden");
  } else if (mode === "progress") {
    updateProgressView.classList.remove("hidden");
    if (options.text) updateProgressText.textContent = options.text;
  } else if (mode === "feedback") {
    updateFeedbackView.classList.remove("hidden");
    updateFeedbackTitle.textContent = options.title || "Watchlist aggiornata";
    updateFeedbackText.textContent = options.text || "Tutti i dati sono stati ricaricati.";

    if (options.isError) {
      updateModalCard.classList.add("modal-error");
      updateFeedbackIcon.className = "modal-icon modal-icon-error";
      updateFeedbackIcon.textContent = "!";
    } else {
      updateFeedbackIcon.className = "modal-icon modal-icon-accent";
      updateFeedbackIcon.textContent = "✓";
    }
  }

  openOverlayAnimated(updateModal);
}

function closeModal() {
  if (isUpdating) return;
  blurActiveInput();
  closeOverlayAnimated(updateModal);
  showInlineError("");
  if (appShell) appShell.inert = false;
}

function setUpdatingUi(running, lineText = "") {
  isUpdating = running;
  navUpdateBtn.disabled = running;
  navUsersBtn.disabled = running;
  navUpdateBtn.classList.toggle("is-loading", running || isBackgroundSyncing);
  updateNavLabel.textContent = running ? "Aggiorno..." : isBackgroundSyncing ? "Sync..." : "Aggiorna";
  if (running) {
    openModal("progress", { text: lineText || "Aggiornamento in corso..." });
  }
}

function setBackgroundSyncUi(running, headerShortText = "") {
  isBackgroundSyncing = running;
  navUpdateBtn.classList.toggle("is-loading", running || isUpdating);
  if (!isUpdating) {
    updateNavLabel.textContent = running ? "Sync..." : "Aggiorna";
  }
  if (running && headerShortText) {
    setHeaderStatusText(headerShortText);
  } else if (!running && !isLiveSyncing) {
    setHeaderStatusText("");
  }
}

/* --- GESTIONE UTENTI (BOZZA FINO A SALVA) --- */

function getCurrentSavedExtraUsers() {
  return activeUsersData
    .filter((u) => !u.is_owner)
    .map((u) => normalizeUsername(u.username))
    .filter(Boolean);
}

function hasDraftUsersChanged() {
  const current = getCurrentSavedExtraUsers();
  if (current.length !== draftExtraUsers.length) return true;
  const setA = new Set(current);
  return draftExtraUsers.some((u) => !setA.has(u));
}

function addDraftUser(rawUsername) {
  const norm = normalizeUsername(rawUsername);
  if (!norm) return;
  if (!/^[a-z0-9_-]+$/.test(norm)) {
    showUsersModalError("Username non valido: usa solo lettere, numeri, trattini o underscore.");
    return;
  }
  if (norm === ownerUsername) {
    showUsersModalError("La tua watchlist principale è già sempre inclusa.");
    return;
  }
  showUsersModalError("");
  if (!draftExtraUsers.includes(norm)) {
    draftExtraUsers.push(norm);
  }
  renderTrackedUsersDraft();
  renderSocialPickerList();
}

function removeDraftUser(rawUsername) {
  const norm = normalizeUsername(rawUsername);
  draftExtraUsers = draftExtraUsers.filter((u) => u !== norm);
  renderTrackedUsersDraft();
  renderSocialPickerList();
}

function renderTrackedUsersDraft() {
  trackedUsersList.innerHTML = "";

  const ownerPill = document.createElement("span");
  ownerPill.className = "tracked-pill tracked-pill-owner";
  ownerPill.textContent = `@${ownerUsername || "tu"} (principale)`;
  trackedUsersList.appendChild(ownerPill);

  draftExtraUsers.forEach((uname) => {
    const pill = document.createElement("span");
    pill.className = "tracked-pill";
    const label = document.createElement("span");
    label.textContent = `@${uname}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tracked-remove-btn";
    btn.title = `Rimuovi @${uname}`;
    btn.textContent = "×";
    btn.addEventListener("click", () => removeDraftUser(uname));
    pill.append(label, btn);
    trackedUsersList.appendChild(pill);
  });
}

function renderSocialPickerList() {
  socialUsersList.innerHTML = "";

  if (!socialConnections.length) {
    const note = document.createElement("div");
    note.className = "social-empty-note";
    note.textContent =
      "Contatti non ancora sincronizzati. Puoi comunque cercare e aggiungere qualsiasi profilo qui sopra.";
    socialUsersList.appendChild(note);
    return;
  }

  const q = socialSearchInput.value.trim().toLowerCase();
  const filtered = socialConnections.filter((person) => {
    if (activeSocialTab === "following" && !person.is_following) return false;
    if (activeSocialTab === "followers" && !person.is_follower) return false;
    if (!q) return true;
    const uname = (person.username || "").toLowerCase();
    const dname = (person.display_name || "").toLowerCase();
    return uname.includes(q) || dname.includes(q);
  });

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "social-empty-note";
    empty.textContent = "Nessun contatto trovato.";
    socialUsersList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((person) => {
    const uname = normalizeUsername(person.username);
    const isAdded = draftExtraUsers.includes(uname);

    const row = document.createElement("div");
    row.className = "social-user-row";

    const meta = document.createElement("div");
    meta.className = "social-user-meta";

    const name = document.createElement("div");
    name.className = "social-user-name";
    name.textContent = person.display_name || uname;

    const sub = document.createElement("div");
    sub.className = "social-user-sub";
    const handle = document.createElement("span");
    handle.textContent = `@${uname}`;

    const badge = document.createElement("span");
    badge.className = "social-rel-badge";
    if (person.is_following && person.is_follower) {
      badge.textContent = "Reciproco";
    } else if (person.is_following) {
      badge.textContent = "Segui";
    } else {
      badge.textContent = "Ti segue";
    }

    sub.append(handle, badge);
    meta.append(name, sub);

    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    actionBtn.className = `social-toggle-btn${isAdded ? " is-added" : ""}`;
    actionBtn.textContent = isAdded ? "Rimuovi" : "+ Aggiungi";
    actionBtn.addEventListener("click", () => {
      if (isAdded) {
        removeDraftUser(uname);
      } else {
        addDraftUser(uname);
      }
    });

    row.append(meta, actionBtn);
    fragment.appendChild(row);
  });

  socialUsersList.appendChild(fragment);
}

async function saveUsersSheetChanges() {
  ensureAtLeastOneUser(draftSelectedUsers);
  const extraUsersChanged = hasDraftUsersChanged();

  if (extraUsersChanged && !isLocalMode()) {
    let token = loadGithubToken();
    if (!token) {
      const typed = usersTokenInput.value.trim();
      if (!typed) {
        switchUsersSubtab("manage");
        usersTokenBox.classList.remove("hidden");
        showUsersModalError("Inserisci il tuo token GitHub per salvare e sincronizzare la lista utenti.");
        usersTokenInput.focus();
        return;
      }
      token = typed;
      saveGithubToken(token);
    }
  }

  selectedUsers = new Set(draftSelectedUsers);
  if (extraUsersChanged) {
    const allowedAfterSave = new Set([ownerUsername, ...draftExtraUsers].filter(Boolean));
    const previousExtra = new Set(getCurrentSavedExtraUsers());

    draftExtraUsers.forEach((u) => {
      if (!previousExtra.has(u)) {
        selectedUsers.add(u);
      }
    });

    for (const u of Array.from(selectedUsers)) {
      if (!allowedAfterSave.has(u)) {
        selectedUsers.delete(u);
      }
    }

    if (selectedUsers.size === 0 && ownerUsername) {
      selectedUsers.add(ownerUsername);
    }
  } else {
    ensureAtLeastOneUser(selectedUsers);
  }

  userMatchMode = draftMatchMode;
  saveSelectedUsers();
  saveMatchMode(userMatchMode);
  refreshDynamicFiltersAndList();

  if (!extraUsersChanged) {
    closeAllSheets();
    return;
  }

  if (isLocalMode()) {
    try {
      const resp = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ extra_users: draftExtraUsers })
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      closeAllSheets();
      await triggerLocalUpdate();
    } catch (err) {
      switchUsersSubtab("manage");
      showUsersModalError(`Impossibile salvare la lista utenti in locale (${err.message}).`);
    }
    return;
  }

  const extraCopy = [...draftExtraUsers];
  closeAllSheets();
  await triggerGithubUpdate({
    sync_mode: "full",
    update_users_list: "true",
    extra_users: extraCopy.join(",")
  });
}

/* --- AGGIORNAMENTO LOCALE (src/server.py) --- */

async function checkInitialUpdateStatus() {
  if (!isLocalMode()) return;
  try {
    const resp = await fetch(`/api/status?t=${Date.now()}`);
    if (!resp.ok) return;
    const status = await resp.json();
    if (status.running) {
      setUpdatingUi(true, status.last_line);
      startPollingLocalStatus();
    }
  } catch {
    // Server statico
  }
}

function startPollingLocalStatus() {
  clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    try {
      const resp = await fetch(`/api/status?t=${Date.now()}`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const status = await resp.json();

      if (status.running) {
        if (status.last_line) updateProgressText.textContent = status.last_line;
        return;
      }

      clearInterval(pollTimer);
      pollTimer = null;
      setUpdatingUi(false);
      await loadData({ runAutoSync: false });

      if (status.last_exit_code === 0) {
        openModal("feedback", {
          title: "Watchlist aggiornata",
          text: status.last_line || "Tutti i dati sono stati ricaricati automaticamente.",
          isError: false
        });
      } else {
        openModal("feedback", {
          title: "Aggiornamento con errore",
          text: status.last_line || "Controlla il pannello avvisi o il server locale.",
          isError: true
        });
      }
    } catch (err) {
      clearInterval(pollTimer);
      pollTimer = null;
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Connessione persa",
        text: `Impossibile verificare lo stato (${err.message}).`,
        isError: true
      });
    }
  }, 1500);
}

async function triggerLocalUpdate() {
  setUpdatingUi(true, "Avvio dello script di aggiornamento...");
  try {
    const resp = await fetch("/api/update", { method: "POST" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const result = await resp.json();
    if (result.last_line) updateProgressText.textContent = result.last_line;
    startPollingLocalStatus();
  } catch (err) {
    setUpdatingUi(false);
    openModal("feedback", {
      title: "Impossibile aggiornare",
      text: `Assicurati che il server locale sia avviato (${err.message}).`,
      isError: true
    });
  }
}

/* --- AGGIORNAMENTO ONLINE (GITHUB ACTIONS: MIRATO E GIORNALIERO) --- */

function githubHeaders(token) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28"
  };
}

async function fetchLatestDispatchRun(token) {
  const { owner, repo, workflow } = GITHUB_CONFIG;
  const url = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflow)}/runs?event=workflow_dispatch&per_page=5`;
  const resp = await fetch(url, { headers: githubHeaders(token), cache: "no-store" });
  if (!resp.ok) return null;
  const data = await resp.json();
  return Array.isArray(data.workflow_runs) ? data.workflow_runs : [];
}

async function fetchActiveStepName(token, runId) {
  const { owner, repo } = GITHUB_CONFIG;
  const url = `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/jobs`;
  try {
    const resp = await fetch(url, { headers: githubHeaders(token), cache: "no-store" });
    if (!resp.ok) return null;
    const data = await resp.json();
    const job = Array.isArray(data.jobs) ? data.jobs[0] : null;
    if (!job || !Array.isArray(job.steps)) return null;
    const active = job.steps.find((s) => s.status === "in_progress");
    return active ? active.name : null;
  } catch {
    return null;
  }
}

async function waitForPagesPublishAndFetch(previousUpdatedAt, onStatus = null) {
  if (onStatus) onStatus("Script completato! Attendo la pubblicazione...");
  const dataUrl = isCapacitorApp() ? REMOTE_DATA_URL : "./data.json";

  for (let attempt = 0; attempt < 30; attempt++) {
    await sleep(3500);
    try {
      const resp = await fetch(`${dataUrl}?t=${Date.now()}`, { cache: "no-store" });
      if (!resp.ok) continue;
      const freshData = await resp.json();
      if (freshData.updated_at && freshData.updated_at !== previousUpdatedAt) {
        return freshData;
      }
    } catch {
      // Riprova
    }
  }
  return null;
}

async function triggerBackgroundGithubSync(options = {}) {
  const {
    mode = "full",
    targetSlugs = [],
    removedSlugs = [],
    autoReloadOnComplete = false,
    silentNoBanner = false
  } = options;

  if (isLocalMode() || isUpdating || isBackgroundSyncing) return;
  const token = loadGithubToken();
  if (!token) return;

  const previousUpdatedAt = currentUpdatedAt;
  const { owner, repo, workflow, branch } = GITHUB_CONFIG;

  const headerText =
    targetSlugs.length > 0
      ? `+${targetSlugs.length} ${targetSlugs.length === 1 ? "nuovo" : "nuovi"} · Sync...`
      : mode === "full"
        ? "Sync giornaliero..."
        : "";

  setBackgroundSyncUi(true, headerText);
  try {
    if (mode === "full") {
      localStorage.setItem(STORAGE_LAST_DAILY_SYNC_DATE_KEY, getLocalDateKey());
    }
    localStorage.setItem(STORAGE_LAST_BG_SYNC_TS_KEY, String(Date.now()));
  } catch {
    // Ignora
  }

  try {
    const existingRuns = await fetchLatestDispatchRun(token);
    const activeExisting = (existingRuns || []).find(
      (r) => r.status === "in_progress" || r.status === "queued"
    );

    let targetRun = activeExisting || null;

    if (!targetRun) {
      const previousRunId = existingRuns && existingRuns.length > 0 ? existingRuns[0].id : 0;
      const dispatchUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`;
      const dispatchResp = await fetch(dispatchUrl, {
        method: "POST",
        headers: { ...githubHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify({
          ref: branch,
          inputs: {
            sync_mode: mode,
            target_slugs: targetSlugs.join(","),
            removed_slugs: removedSlugs.join(",")
          }
        })
      });

      if (!dispatchResp.ok) {
        setBackgroundSyncUi(false);
        return;
      }

      for (let i = 0; i < 20; i++) {
        await sleep(2500);
        const runs = await fetchLatestDispatchRun(token);
        if (runs) {
          const found = runs.find((r) => r.id > previousRunId);
          if (found) {
            targetRun = found;
            break;
          }
        }
      }
    }

    if (!targetRun) {
      setBackgroundSyncUi(false);
      return;
    }

    const runUrl = `https://api.github.com/repos/${owner}/${repo}/actions/runs/${targetRun.id}`;
    let finalRun = targetRun;

    for (let i = 0; i < 120; i++) {
      const resp = await fetch(runUrl, { headers: githubHeaders(token), cache: "no-store" });
      if (resp.ok) {
        finalRun = await resp.json();
        if (finalRun.status === "completed") break;
      }
      await sleep(4000);
    }

    if (finalRun.status !== "completed" || finalRun.conclusion !== "success") {
      setBackgroundSyncUi(false);
      return;
    }

    const freshData = await waitForPagesPublishAndFetch(previousUpdatedAt);
    setBackgroundSyncUi(false);

    if (!freshData) return;

    const diff = computeDataDiff(baselineItemsSnapshot, freshData.movies || []);

    if (autoReloadOnComplete || diff.addedTitles > 0) {
      applyFreshDataAndSaveCache(freshData);
      if (!silentNoBanner && diff.hasChanges) {
        showAutoReloadedToast(diff.summary);
      }
    } else if (silentNoBanner) {
      applyFreshDataAndSaveCache(freshData);
    } else if (diff.hasChanges) {
      showBackgroundReloadBanner(freshData, diff);
    } else {
      applyFreshDataAndSaveCache(freshData);
    }
  } catch {
    setBackgroundSyncUi(false);
  }
}

function maybeRunBackgroundSync(scanResult = { addedSlugs: [], removedSlugs: [], userLinkChanged: false }) {
  if (isLocalMode() || isUpdating || isBackgroundSyncing) return;
  if (!loadGithubToken()) return;

  const todayKey = getLocalDateKey();
  const fullSyncDateKey = currentFullSyncAt ? getLocalDateKey(new Date(currentFullSyncAt)) : "";

  let lastDailyDate = "";
  let lastBgTs = 0;
  try {
    lastDailyDate = localStorage.getItem(STORAGE_LAST_DAILY_SYNC_DATE_KEY) || "";
    lastBgTs = parseInt(localStorage.getItem(STORAGE_LAST_BG_SYNC_TS_KEY) || "0", 10) || 0;
  } catch {
    // Ignora
  }

  const addedSlugs = Array.isArray(scanResult.addedSlugs) ? scanResult.addedSlugs : [];
  const removedSlugs = Array.isArray(scanResult.removedSlugs) ? scanResult.removedSlugs : [];
  const hasAdded = addedSlugs.length > 0;
  const hasRemoved = removedSlugs.length > 0;
  const needsDailyFullSync = fullSyncDateKey !== todayKey && lastDailyDate !== todayKey;

  if (needsDailyFullSync) {
    triggerBackgroundGithubSync({
      mode: "full",
      targetSlugs: addedSlugs,
      removedSlugs,
      autoReloadOnComplete: hasAdded
    });
    return;
  }

  if (hasAdded) {
    if (Date.now() - lastBgTs < 45 * 1000) return;
    triggerBackgroundGithubSync({
      mode: "targeted",
      targetSlugs: addedSlugs,
      removedSlugs,
      autoReloadOnComplete: true
    });
    return;
  }

  if (hasRemoved || scanResult.userLinkChanged) {
    if (Date.now() - lastBgTs < 45 * 1000) return;
    triggerBackgroundGithubSync({
      mode: "targeted",
      targetSlugs: [],
      removedSlugs,
      autoReloadOnComplete: false,
      silentNoBanner: true
    });
  }
}

async function triggerGithubUpdate(workflowInputs = null) {
  let token = loadGithubToken();

  if (!workflowInputs && !githubTokenBox.classList.contains("hidden")) {
    const typed = githubTokenInput.value.trim();
    if (!typed) {
      showInlineError("Inserisci il tuo token GitHub per avviare l'aggiornamento.");
      githubTokenInput.focus();
      return;
    }
    token = typed;
    saveGithubToken(token);
  }

  if (!token) {
    openModal("confirm");
    githubTokenBox.classList.remove("hidden");
    githubTokenSaved.classList.add("hidden");
    showInlineError("Inserisci il tuo token GitHub per avviare l'aggiornamento.");
    return;
  }

  showInlineError("");
  hideBackgroundReloadBanner();
  const previousUpdatedAt = currentUpdatedAt;
  setUpdatingUi(true, "Invio richiesta a GitHub Actions...");

  const { owner, repo, workflow, branch } = GITHUB_CONFIG;

  try {
    const existingRuns = await fetchLatestDispatchRun(token);
    const previousRunId = existingRuns && existingRuns.length > 0 ? existingRuns[0].id : 0;

    const dispatchBody = {
      ref: branch,
      inputs: workflowInputs || { sync_mode: "full" }
    };

    const dispatchUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`;
    const dispatchResp = await fetch(dispatchUrl, {
      method: "POST",
      headers: { ...githubHeaders(token), "Content-Type": "application/json" },
      body: JSON.stringify(dispatchBody)
    });

    if (dispatchResp.status === 401) {
      saveGithubToken("");
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Token non valido o scaduto",
        text: "Il token salvato è stato rimosso. Riapri 'Aggiorna' e inserisci un nuovo token.",
        isError: true
      });
      return;
    }

    if (dispatchResp.status === 403) {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Permessi insufficienti",
        text: "Verifica su GitHub che il token abbia 'Actions: Read and write' su letterTracker.",
        isError: true
      });
      return;
    }

    if (!dispatchResp.ok) {
      throw new Error(`GitHub HTTP ${dispatchResp.status}`);
    }

    updateProgressText.textContent = "Richiesta inviata, attendo l'avvio...";
    let targetRun = null;

    for (let i = 0; i < 20; i++) {
      await sleep(3000);
      const runs = await fetchLatestDispatchRun(token);
      if (runs) {
        const found = runs.find((r) => r.id > previousRunId);
        if (found) {
          targetRun = found;
          break;
        }
      }
    }

    if (!targetRun) {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Avviato in background",
        text: "L'aggiornamento è in coda su GitHub Actions. Riapri l'app tra 1–2 minuti.",
        isError: false
      });
      return;
    }

    const runUrl = `https://api.github.com/repos/${owner}/${repo}/actions/runs/${targetRun.id}`;
    let finalRun = targetRun;

    for (let i = 0; i < 120; i++) {
      const resp = await fetch(runUrl, { headers: githubHeaders(token), cache: "no-store" });
      if (resp.ok) {
        finalRun = await resp.json();
        if (finalRun.status === "completed") break;
        if (finalRun.status === "in_progress") {
          const stepName = await fetchActiveStepName(token, targetRun.id);
          updateProgressText.textContent = stepName
            ? `In esecuzione: ${stepName}...`
            : "Aggiornamento watchlist in corso...";
        } else {
          updateProgressText.textContent = "Workflow in coda su GitHub Actions...";
        }
      }
      await sleep(4000);
    }

    if (finalRun.status !== "completed") {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Ancora in esecuzione",
        text: "Il workflow sta impiegando più del solito. Riprova tra qualche minuto.",
        isError: false
      });
      return;
    }

    if (finalRun.conclusion !== "success") {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Errore su GitHub Actions",
        text: `Esito: ${finalRun.conclusion || "errore"}. Controlla i log nella scheda Actions.`,
        isError: true
      });
      return;
    }

    const freshData = await waitForPagesPublishAndFetch(previousUpdatedAt, (txt) => {
      updateProgressText.textContent = txt;
    });
    setUpdatingUi(false);

    if (freshData) {
      try {
        localStorage.setItem(STORAGE_LAST_DAILY_SYNC_DATE_KEY, getLocalDateKey());
      } catch {
        // Ignora
      }
      const diff = computeDataDiff(baselineItemsSnapshot, freshData.movies || []);
      applyFreshDataAndSaveCache(freshData);
      openModal("feedback", {
        title: "Watchlist aggiornata",
        text: diff.hasChanges
          ? `Variazioni rilevate: ${diff.summary}.`
          : "Tutti i dati sono aggiornati (nessuna variazione rilevata).",
        isError: false
      });
    } else {
      await loadData({ runAutoSync: false });
      openModal("feedback", {
        title: "Completato su GitHub",
        text: "Lo script è terminato: i dati appariranno entro pochi secondi.",
        isError: false
      });
    }
  } catch (err) {
    setUpdatingUi(false);
    openModal("feedback", {
      title: "Errore di connessione",
      text: `Impossibile comunicare con GitHub (${err.message}).`,
      isError: true
    });
  }
}

/* --- CARICAMENTO DATI E FILTRI --- */

function initUsersFromData(data) {
  ownerUsername = normalizeUsername(data.username);
  socialConnections = Array.isArray(data.social) ? data.social : [];

  if (Array.isArray(data.users) && data.users.length > 0) {
    activeUsersData = data.users.map((u) => ({
      username: normalizeUsername(u.username),
      display_name: u.display_name || u.username,
      is_owner: Boolean(u.is_owner),
      count: typeof u.count === "number" ? u.count : 0
    }));
  } else {
    activeUsersData = [
      {
        username: ownerUsername || "utente",
        display_name: data.username || "Utente",
        is_owner: true,
        count: Array.isArray(data.movies) ? data.movies.length : 0
      }
    ];
  }

  const validSet = new Set(activeUsersData.map((u) => u.username));
  const savedSelection = loadSavedSelectedUsers();

  selectedUsers.clear();
  if (savedSelection && savedSelection.length > 0) {
    savedSelection.forEach((u) => {
      if (validSet.has(u)) selectedUsers.add(u);
    });
  }

  if (selectedUsers.size === 0) {
    activeUsersData.forEach((u) => selectedUsers.add(u.username));
  }
  ensureAtLeastOneUser(selectedUsers);
  saveSelectedUsers();

  draftSelectedUsers = new Set(selectedUsers);
  draftMatchMode = userMatchMode;
}

function syncViewButtons() {
  viewToggle.querySelectorAll(".segmented-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === activeView);
  });
}

function syncMatchModeButtons() {
  const showToggle = draftSelectedUsers.size > 1;
  userMatchSection.classList.toggle("hidden", !showToggle);
  userMatchToggle.querySelectorAll(".segmented-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === draftMatchMode);
  });
}

function renderUsersFilterBar() {
  ensureAtLeastOneUser(draftSelectedUsers);
  usersFilterBar.innerHTML = "";

  if (activeUsersData.length > 1) {
    const allSelected = draftSelectedUsers.size === activeUsersData.length;
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = `chip-btn${allSelected ? " active" : ""}`;
    allBtn.textContent = "Tutti";
    allBtn.addEventListener("click", () => {
      activeUsersData.forEach((u) => draftSelectedUsers.add(u.username));
      showUsersFilterHint("");
      renderUsersFilterBar();
    });
    usersFilterBar.appendChild(allBtn);
  }

  activeUsersData.forEach((user) => {
    const isSelected = draftSelectedUsers.has(user.username);
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `chip-btn${isSelected ? " active" : ""}`;
    chip.textContent = user.is_owner
      ? `Tu (@${user.username}) · ${user.count}`
      : `@${user.username} · ${user.count}`;

    chip.addEventListener("click", () => {
      if (draftSelectedUsers.has(user.username)) {
        if (draftSelectedUsers.size <= 1) {
          showUsersFilterHint("Deve rimanere selezionato almeno un utente.");
          return;
        }
        draftSelectedUsers.delete(user.username);
        showUsersFilterHint("");
      } else {
        draftSelectedUsers.add(user.username);
        showUsersFilterHint("");
      }
      renderUsersFilterBar();
    });

    usersFilterBar.appendChild(chip);
  });

  syncMatchModeButtons();
}

function getItemUsers(item) {
  if (Array.isArray(item.users) && item.users.length > 0) {
    return item.users.map(normalizeUsername).filter(Boolean);
  }
  return ownerUsername ? [ownerUsername] : [];
}

function getItemsForSelectedUsers() {
  ensureAtLeastOneUser(selectedUsers);
  if (selectedUsers.size === 0) return allItems;
  const selectedArr = Array.from(selectedUsers);

  return allItems.filter((item) => {
    const itemUsers = getItemUsers(item);
    if (selectedArr.length > 1 && userMatchMode === "intersection") {
      return selectedArr.every((u) => itemUsers.includes(u));
    }
    return selectedArr.some((u) => itemUsers.includes(u));
  });
}

function refreshDynamicFiltersAndList() {
  const userItems = getItemsForSelectedUsers();
  updateFilterCounts(userItems);
  applyFilters(userItems, { refreshGenres: true });
}

async function fetchWatchlistData() {
  if (!isCapacitorApp()) {
    const response = await fetch(`./data.json?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  }

  try {
    const response = await fetch(`${REMOTE_DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    try {
      localStorage.setItem(STORAGE_CACHED_DATA_KEY, JSON.stringify(data));
    } catch {
      // Ignora
    }
    return data;
  } catch (remoteErr) {
    try {
      const cachedRaw = localStorage.getItem(STORAGE_CACHED_DATA_KEY);
      if (cachedRaw) return JSON.parse(cachedRaw);
    } catch {
      // Ignora
    }
    const localResp = await fetch(`./data.json?t=${Date.now()}`, { cache: "no-store" });
    if (localResp.ok) return await localResp.json();
    throw new Error(`Impossibile scaricare i dati (${remoteErr.message})`);
  }
}

function applyLocalRemovalsToItems(items, updatedAt) {
  const byUser = loadLocalRemovals(updatedAt);
  const removedUsers = Object.keys(byUser);
  if (removedUsers.length === 0) return items;

  const result = [];
  items.forEach((item) => {
    const slug = getItemSlug(item);
    let users = getItemUsers(item);
    if (slug && users.length > 0) {
      users = users.filter((u) => !(Array.isArray(byUser[u]) && byUser[u].includes(slug)));
      if (users.length === 0) return;
      result.push({ ...item, users });
    } else {
      result.push(item);
    }
  });
  return result;
}

function applyLoadedData(data) {
  currentRawData = data;
  currentUpdatedAt = data.updated_at || null;
  currentFullSyncAt = data.full_sync_at || data.updated_at || null;

  const rawMovies = Array.isArray(data.movies) ? data.movies : [];
  baselineItemsSnapshot = rawMovies.map((m) => ({
    ...m,
    platforms: Array.isArray(m.platforms) ? m.platforms.map((p) => ({ ...p })) : [],
    users: Array.isArray(m.users) ? [...m.users] : []
  }));

  initUsersFromData(data);

  const cloned = rawMovies.map((m) => ({
    ...m,
    platforms: Array.isArray(m.platforms) ? [...m.platforms] : [],
    users: Array.isArray(m.users) ? [...m.users] : []
  }));
  allItems = applyLocalRemovalsToItems(cloned, currentUpdatedAt);

  activeUsersData.forEach((u) => {
    u.count = allItems.filter((item) => getItemUsers(item).includes(u.username)).length;
  });

  renderHeader(data);
  renderErrors(data.errors || []);
  renderUsersFilterBar();
  refreshDynamicFiltersAndList();
}

async function loadData(options = {}) {
  const { runAutoSync = true } = options;
  syncViewButtons();
  renderSortDropdown();
  try {
    const data = await fetchWatchlistData();
    applyLoadedData(data);

    if (runAutoSync) {
      const scanResult = await fastScanWatchlistAndSync();
      maybeRunBackgroundSync(scanResult);
    }
  } catch (err) {
    setStatusDot("error");
    baseHeaderMetaText = "Errore caricamento";
    metaInfo.textContent = baseHeaderMetaText;
    renderErrors([{ code: "LOAD_ERROR", stage: "app", message: err.message }]);
    renderCollection(moviesContainer, [], "Nessun film da mostrare.");
    renderCollection(seriesContainer, [], "Nessuna serie TV da mostrare.");
    renderCollection(expiringContainer, [], "Nessun titolo in scadenza.");
    renderCollection(allContainer, [], "Nessun titolo da mostrare.");
  }
}

function formatCompactUpdateTime(isoString) {
  if (!isoString) return "Mai aggiornato";
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return "Mai aggiornato";

  const timeStr = dt.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  if (getLocalDateKey(dt) === getLocalDateKey()) {
    return `Aggiornato ${timeStr}`;
  }
  const dayStr = dt.toLocaleDateString("it-IT", { day: "2-digit", month: "short" });
  return `Aggiornato ${dayStr}, ${timeStr}`;
}

function renderHeader(data) {
  baseHeaderMetaText = formatCompactUpdateTime(data.updated_at);
  if (!isLiveSyncing && !isBackgroundSyncing) {
    metaInfo.textContent = baseHeaderMetaText;
  }

  const hasErrors = Array.isArray(data.errors) && data.errors.length > 0;
  if (data.status === "error") {
    setStatusDot("error");
  } else if (data.status === "warning" || hasErrors) {
    setStatusDot("warning");
  } else {
    setStatusDot("ok");
  }
}

function setStatusDot(type) {
  statusDot.className = `status-dot status-${type}`;
}

function renderErrors(errors) {
  errorList.innerHTML = "";
  if (!errors.length) {
    errorPanel.classList.add("hidden");
    return;
  }

  errors.forEach((err) => {
    const li = document.createElement("li");
    const code = err.code ? `[${err.code}] ` : "";
    const stage = err.stage ? `(${err.stage}) ` : "";
    li.textContent = `${code}${stage}${err.message}`;
    errorList.appendChild(li);
  });
  errorPanel.classList.remove("hidden");
}

function isTvSeries(item) {
  return item.tmdb_type === "tv";
}

function hasPlatform(item, platformId) {
  return Array.isArray(item.platforms) && item.platforms.some((p) => p.id === platformId);
}

function getExpiringPlatforms(item) {
  const platforms = Array.isArray(item.platforms) ? item.platforms : [];
  return platforms.filter((p) => Boolean(p.expires_soon));
}

function isExpiring(item) {
  return getExpiringPlatforms(item).length > 0;
}

function getExpiringSummary(item) {
  const expPlatforms = getExpiringPlatforms(item);
  if (!expPlatforms.length) return null;

  const dated = expPlatforms
    .filter((p) => typeof p.expires_on === "number" && p.expires_on > 0)
    .sort((a, b) => a.expires_on - b.expires_on);

  const earliest = dated.length > 0 ? dated[0] : null;
  const shortDate = earliest
    ? new Date(earliest.expires_on * 1000).toLocaleDateString("it-IT", {
        day: "2-digit",
        month: "2-digit"
      })
    : null;

  return { shortDate };
}

function hasGenre(item, genre) {
  return Array.isArray(item.genres) && item.genres.includes(genre);
}

function matchesPlatformFilter(item) {
  const platforms = Array.isArray(item.platforms) ? item.platforms : [];
  if (activeFilter === "available") return platforms.length > 0;
  if (activeFilter === "unavailable") return platforms.length === 0;
  if (activeFilter === "expiring") return isExpiring(item);
  if (["netflix", "prime", "disney", "hbo"].includes(activeFilter)) {
    return hasPlatform(item, activeFilter);
  }
  return true;
}

function normalizeSearchText(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’'`´]/g, "'")
    .replace(/[-–—_.:,!?/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesSearchQuery(item, query) {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return true;
  const compactQuery = normQuery.replace(/'/g, "");

  const candidates = [
    item.title,
    item.title_it,
    item.original_title,
    item.year ? String(item.year) : "",
    Array.isArray(item.genres) ? item.genres.join(" ") : ""
  ];

  return candidates.some((field) => {
    if (!field) return false;
    const normField = normalizeSearchText(field);
    if (normField.includes(normQuery)) return true;
    return compactQuery.length > 0 && normField.replace(/'/g, "").includes(compactQuery);
  });
}

function updateFilterCounts(baseItems) {
  const counts = {
    all: baseItems.length,
    available: baseItems.filter((m) => Array.isArray(m.platforms) && m.platforms.length > 0).length,
    expiring: baseItems.filter((m) => isExpiring(m)).length,
    netflix: baseItems.filter((m) => hasPlatform(m, "netflix")).length,
    prime: baseItems.filter((m) => hasPlatform(m, "prime")).length,
    disney: baseItems.filter((m) => hasPlatform(m, "disney")).length,
    hbo: baseItems.filter((m) => hasPlatform(m, "hbo")).length,
    unavailable: baseItems.filter((m) => !m.platforms || m.platforms.length === 0).length
  };

  filterBar.querySelectorAll(".chip-btn").forEach((btn) => {
    const key = btn.dataset.filter;
    btn.textContent = `${PLATFORM_LABELS[key]} (${counts[key] ?? 0})`;
  });
}

function renderSortDropdown() {
  setupCustomSelect(sortDropdownEl, SORT_OPTIONS, activeSort, (val) => {
    activeSort = val;
    renderSortDropdown();
    applyFilters(getItemsForSelectedUsers(), { refreshGenres: false });
  });
}

function populateGenreDropdown(itemsForGenres) {
  const genreCounts = new Map();
  itemsForGenres.forEach((item) => {
    if (!Array.isArray(item.genres)) return;
    item.genres.forEach((g) => {
      genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    });
  });

  if (activeGenre !== "all" && !genreCounts.has(activeGenre)) {
    activeGenre = "all";
  }

  const sortedGenres = Array.from(genreCounts.keys()).sort((a, b) =>
    a.localeCompare(b, "it", { sensitivity: "base" })
  );

  const options = [
    { value: "all", label: "Tutti i generi" },
    ...sortedGenres.map((g) => ({ value: g, label: `${g} (${genreCounts.get(g)})` }))
  ];

  setupCustomSelect(genreDropdownEl, options, activeGenre, (val) => {
    activeGenre = val;
    populateGenreDropdown(itemsForGenres);
    applyFilters(getItemsForSelectedUsers(), { refreshGenres: false });
  });
}

function sortItems(items) {
  if (activeSort === "default") return items;
  const sorted = [...items];

  if (activeSort === "alpha-asc" || activeSort === "alpha-desc") {
    const dir = activeSort === "alpha-asc" ? 1 : -1;
    sorted.sort((a, b) =>
      dir * (a.title || "").trim().localeCompare((b.title || "").trim(), "it", { sensitivity: "base" })
    );
    return sorted;
  }

  if (activeSort === "duration-asc" || activeSort === "duration-desc") {
    const dir = activeSort === "duration-asc" ? 1 : -1;
    sorted.sort((a, b) => {
      const durA = typeof a.runtime_minutes === "number" && a.runtime_minutes > 0 ? a.runtime_minutes : null;
      const durB = typeof b.runtime_minutes === "number" && b.runtime_minutes > 0 ? b.runtime_minutes : null;
      if (durA === null && durB === null) return 0;
      if (durA === null) return 1;
      if (durB === null) return -1;
      return dir * (durA - durB);
    });
    return sorted;
  }

  if (activeSort === "rating-desc" || activeSort === "rating-asc") {
    const dir = activeSort === "rating-asc" ? 1 : -1;
    sorted.sort((a, b) => {
      const ratA = typeof a.rating === "number" && a.rating > 0 ? a.rating : null;
      const ratB = typeof b.rating === "number" && b.rating > 0 ? b.rating : null;
      if (ratA === null && ratB === null) return 0;
      if (ratA === null) return 1;
      if (ratB === null) return -1;
      return dir * (ratA - ratB);
    });
    return sorted;
  }

  return sorted;
}

function renderActiveFiltersStrip() {
  ensureAtLeastOneUser(selectedUsers);
  activeFiltersStrip.innerHTML = "";
  const pills = [];

  const q = searchInput.value.trim();
  if (q) {
    pills.push({
      label: `"${q}"`,
      removable: true,
      action: () => {
        searchInput.value = "";
        applyFilters();
      }
    });
  }

  if (activeFilter !== "all") {
    pills.push({
      label: PLATFORM_LABELS[activeFilter] || activeFilter,
      removable: true,
      action: () => {
        activeFilter = "all";
        filterBar.querySelectorAll(".chip-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.filter === "all");
        });
        applyFilters();
      }
    });
  }

  if (activeGenre !== "all") {
    pills.push({
      label: activeGenre,
      removable: true,
      action: () => {
        activeGenre = "all";
        applyFilters();
      }
    });
  }

  if (activeSort !== "default") {
    const sortObj = SORT_OPTIONS.find((s) => s.value === activeSort);
    pills.push({
      label: sortObj ? sortObj.label : activeSort,
      removable: true,
      action: () => {
        activeSort = "default";
        renderSortDropdown();
        applyFilters(getItemsForSelectedUsers(), { refreshGenres: false });
      }
    });
  }

  const hasUserFilter = activeUsersData.length > 1 && selectedUsers.size < activeUsersData.length;
  if (hasUserFilter) {
    const selectedArr = Array.from(selectedUsers);
    const canRemoveIndividual = selectedArr.length > 1;

    selectedArr.forEach((uname) => {
      const displayLabel = uname === ownerUsername ? "Tu" : `@${uname}`;
      pills.push({
        label: displayLabel,
        removable: canRemoveIndividual,
        locked: !canRemoveIndividual,
        action: () => {
          if (selectedUsers.size <= 1) {
            openUsersSheet("filter");
            return;
          }
          selectedUsers.delete(uname);
          ensureAtLeastOneUser(selectedUsers);
          draftSelectedUsers = new Set(selectedUsers);
          saveSelectedUsers();
          renderUsersFilterBar();
          refreshDynamicFiltersAndList();
        }
      });
    });

    if (selectedArr.length > 1 && userMatchMode === "intersection") {
      pills.push({
        label: "In comune",
        removable: true,
        action: () => {
          userMatchMode = "union";
          draftMatchMode = "union";
          saveMatchMode("union");
          syncMatchModeButtons();
          refreshDynamicFiltersAndList();
        }
      });
    }
  }

  if (!pills.length) {
    activeFiltersStrip.classList.add("hidden");
    syncBottomNavActiveState();
    return;
  }

  pills.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `active-pill${p.locked ? " active-pill-locked" : ""}`;
    btn.innerHTML = p.removable
      ? `<span>${escapeHtml(p.label)}</span><span>×</span>`
      : `<span>${escapeHtml(p.label)}</span>`;
    btn.addEventListener("click", p.action);
    activeFiltersStrip.appendChild(btn);
  });

  const hasResettable =
    Boolean(q) || activeFilter !== "all" || activeGenre !== "all" || activeSort !== "default" || hasUserFilter;

  if (hasResettable && pills.length > 1) {
    const resetAll = document.createElement("button");
    resetAll.type = "button";
    resetAll.className = "active-pill active-pill-reset";
    resetAll.textContent = "Azzera filtri";
    resetAll.addEventListener("click", resetAllFilters);
    activeFiltersStrip.appendChild(resetAll);
  }

  activeFiltersStrip.classList.remove("hidden");
  syncBottomNavActiveState();
}

function resetAllFilters() {
  activeFilter = "all";
  activeGenre = "all";
  activeSort = "default";
  searchInput.value = "";
  filterBar.querySelectorAll(".chip-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.filter === "all");
  });
  renderSortDropdown();
  if (activeUsersData.length > 0) {
    activeUsersData.forEach((u) => selectedUsers.add(u.username));
    ensureAtLeastOneUser(selectedUsers);
    draftSelectedUsers = new Set(selectedUsers);
    userMatchMode = "union";
    draftMatchMode = "union";
    saveSelectedUsers();
    saveMatchMode("union");
    renderUsersFilterBar();
  }
  refreshDynamicFiltersAndList();
}

function applyFilters(baseItems = getItemsForSelectedUsers(), options = {}) {
  const { refreshGenres = true } = options;
  const query = searchInput.value.trim().toLowerCase();
  searchClear.classList.toggle("hidden", query.length === 0);

  const preGenreItems = baseItems.filter(
    (item) => matchesPlatformFilter(item) && matchesSearchQuery(item, query)
  );

  if (refreshGenres) {
    populateGenreDropdown(preGenreItems);
  }

  const filtered = preGenreItems.filter((item) => {
    if (activeGenre !== "all" && !hasGenre(item, activeGenre)) return false;
    return true;
  });

  const filteredAll = sortItems(filtered);
  const filteredMovies = filteredAll.filter((item) => !isTvSeries(item));
  const filteredSeries = filteredAll.filter((item) => isTvSeries(item));
  const filteredExpiring = filteredAll.filter((item) => isExpiring(item));

  const totalExpiringAny = baseItems.filter((item) => isExpiring(item)).length;
  expiringTabDot.classList.toggle("hidden", totalExpiringAny === 0);

  tabCountMovies.textContent = String(filteredMovies.length);
  tabCountSeries.textContent = String(filteredSeries.length);
  tabCountAll.textContent = String(filteredAll.length);
  counter.textContent = `${filteredAll.length} di ${baseItems.length} titoli`;

  const emptyCommonHint =
    selectedUsers.size > 1 && userMatchMode === "intersection"
      ? "Nessun titolo in comune per i profili e i filtri selezionati."
      : null;

  renderCollection(moviesContainer, filteredMovies, emptyCommonHint || "Nessun film trovato.");
  renderCollection(seriesContainer, filteredSeries, emptyCommonHint || "Nessuna serie TV trovata.");
  renderCollection(expiringContainer, filteredExpiring, "Nessun titolo in scadenza al momento.");
  renderCollection(allContainer, filteredAll, emptyCommonHint || "Nessun titolo trovato.");

  renderActiveFiltersStrip();
}

/* --- RENDER SCHEDE --- */

function formatRuntime(minutes) {
  if (typeof minutes !== "number" || minutes <= 0) return "—";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function buildUsersBadgesRow(item) {
  if (activeUsersData.length <= 1) return null;
  const itemUsers = getItemUsers(item);
  if (!itemUsers.length) return null;

  const row = document.createElement("div");
  row.className = "card-users-row";
  const isShared = itemUsers.length > 1;

  itemUsers.forEach((uname) => {
    const tag = document.createElement("span");
    tag.className = `card-user-tag${isShared ? " is-shared" : ""}`;
    tag.textContent = uname === ownerUsername ? "Tu" : `@${uname}`;
    row.appendChild(tag);
  });

  return row;
}

function buildPosterElement(item, includeOverlays = false) {
  const frame = document.createElement("div");
  frame.className = "poster-frame";

  const makeFallback = () => {
    const fb = document.createElement("div");
    fb.className = "poster-fallback";
    fb.textContent = item.title || "—";
    return fb;
  };

  if (item.poster_url) {
    const img = document.createElement("img");
    img.className = "poster-img";
    img.src = item.poster_url;
    img.alt = item.title || "Locandina";
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => {
      img.remove();
      frame.appendChild(makeFallback());
    });
    frame.appendChild(img);
  } else {
    frame.appendChild(makeFallback());
  }

  if (includeOverlays) {
    const expSummary = getExpiringSummary(item);
    const hasRating = typeof item.rating === "number" && item.rating > 0;

    if (expSummary || hasRating) {
      const overlays = document.createElement("div");
      overlays.className = "poster-top-overlays";

      if (expSummary) {
        const expBadge = document.createElement("div");
        expBadge.className = "poster-expiring-overlay";
        expBadge.textContent = expSummary.shortDate || "Scade";
        overlays.appendChild(expBadge);
      }

      if (hasRating) {
        const badge = document.createElement("div");
        badge.className = "poster-rating-overlay";
        badge.innerHTML = `<span class="rating-star">★</span><span>${item.rating.toFixed(1)}</span>`;
        overlays.appendChild(badge);
      }

      frame.appendChild(overlays);
    }
  }

  return frame;
}

function appendPlatforms(container, item, compact = false) {
  const platforms = Array.isArray(item.platforms) ? item.platforms : [];

  if (platforms.length > 0) {
    platforms.forEach((p) => {
      const el = p.url ? document.createElement("a") : document.createElement("span");
      el.className = `platform-pill platform-${p.id || "generic"}`;
      if (p.url) {
        el.href = p.url;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
      }

      const nameSpan = document.createElement("span");
      nameSpan.textContent = compact && p.id === "prime" ? "Prime" : p.name;
      el.appendChild(nameSpan);

      if (p.verified && !compact) {
        const tick = document.createElement("span");
        tick.className = "platform-tag";
        tick.textContent = "✓";
        el.appendChild(tick);
      }

      if (p.expires_soon && !compact) {
        const exp = document.createElement("span");
        exp.className = "expiring-tag";
        exp.textContent = p.expires_on
          ? new Date(p.expires_on * 1000).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" })
          : "scade";
        el.appendChild(exp);
      }

      container.appendChild(el);
    });
    return;
  }

  const muted = document.createElement("span");
  muted.className = "status-muted-pill";
  muted.textContent = item.checked ? "Non incluso" : "In verifica";
  container.appendChild(muted);
}

function attachCardClick(el, url) {
  if (!url) return;
  el.classList.add("clickable");
  el.addEventListener("click", (event) => {
    if (event.target.closest("a")) return;
    window.open(url, "_blank", "noopener,noreferrer");
  });
}

function buildListCard(item) {
  const card = document.createElement("article");
  card.className = "media-card";
  attachCardClick(card, item.letterboxd_url);

  const poster = buildPosterElement(item, false);
  const main = document.createElement("div");
  main.className = "card-main";

  const titleRow = document.createElement("div");
  titleRow.className = "card-title-row";

  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = item.title || "Senza titolo";
  titleRow.appendChild(title);

  if (item.year) {
    const year = document.createElement("span");
    year.className = "card-year";
    year.textContent = String(item.year);
    titleRow.appendChild(year);
  }

  const expSummary = getExpiringSummary(item);
  if (expSummary) {
    const banner = document.createElement("span");
    banner.className = "expiring-banner";
    banner.textContent = expSummary.shortDate ? `Scade ${expSummary.shortDate}` : "In scadenza";
    titleRow.appendChild(banner);
  }

  const metaRow = document.createElement("div");
  metaRow.className = "card-meta-row";

  const ratingItem = document.createElement("span");
  ratingItem.className = "meta-item";
  if (typeof item.rating === "number" && item.rating > 0) {
    ratingItem.innerHTML = `<span class="rating-star">★</span><span class="rating-value">${item.rating.toFixed(1)}</span>`;
  } else {
    ratingItem.classList.add("meta-item-muted");
    ratingItem.textContent = "—";
  }
  metaRow.appendChild(ratingItem);

  const runtimeItem = document.createElement("span");
  runtimeItem.className = "meta-item meta-item-muted";
  runtimeItem.textContent = formatRuntime(item.runtime_minutes);
  metaRow.appendChild(runtimeItem);

  main.append(titleRow, metaRow);

  if (Array.isArray(item.genres) && item.genres.length > 0) {
    const genresWrap = document.createElement("div");
    genresWrap.className = "genre-chips";
    item.genres.slice(0, 3).forEach((g) => {
      const chip = document.createElement("span");
      chip.className = "genre-chip";
      chip.textContent = g;
      genresWrap.appendChild(chip);
    });
    main.appendChild(genresWrap);
  }

  const usersRow = buildUsersBadgesRow(item);
  if (usersRow) main.appendChild(usersRow);

  const platformsWrap = document.createElement("div");
  platformsWrap.className = "card-platforms";
  appendPlatforms(platformsWrap, item, false);
  main.appendChild(platformsWrap);

  card.append(poster, main);
  return card;
}

function buildGridCard(item) {
  const card = document.createElement("article");
  card.className = "poster-card";
  attachCardClick(card, item.letterboxd_url);

  const poster = buildPosterElement(item, true);
  const body = document.createElement("div");
  body.className = "poster-card-body";

  const title = document.createElement("div");
  title.className = "poster-card-title";
  title.textContent = item.title || "Senza titolo";

  const subParts = [];
  if (item.year) subParts.push(String(item.year));
  const dur = formatRuntime(item.runtime_minutes);
  if (dur !== "—") subParts.push(dur);

  const sub = document.createElement("div");
  sub.className = "poster-card-sub";
  sub.textContent = subParts.join(" · ") || "—";

  body.append(title, sub);

  if (Array.isArray(item.genres) && item.genres.length > 0) {
    const genresWrap = document.createElement("div");
    genresWrap.className = "poster-card-genres";
    item.genres.slice(0, 3).forEach((g) => {
      const chip = document.createElement("span");
      chip.className = "genre-chip";
      chip.textContent = g;
      genresWrap.appendChild(chip);
    });
    body.appendChild(genresWrap);
  }

  const platformsWrap = document.createElement("div");
  platformsWrap.className = "poster-card-platforms";
  appendPlatforms(platformsWrap, item, true);

  body.appendChild(platformsWrap);
  card.append(poster, body);
  return card;
}

function renderCollection(container, items, emptyMessage) {
  container.innerHTML = "";
  container.className = activeView === "grid" ? "media-grid" : "media-list";

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = emptyMessage;
    container.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  items.forEach((item) => {
    fragment.appendChild(activeView === "grid" ? buildGridCard(item) : buildListCard(item));
  });
  container.appendChild(fragment);
}

/* --- EVENTI --- */

topTabs.addEventListener("click", (e) => {
  const btn = e.target.closest(".tab-btn");
  if (!btn) return;
  const targetIdx = parseInt(btn.dataset.tab, 10);
  if (targetIdx === activeTabIndex) {
    if (tabPanes[activeTabIndex]) {
      tabPanes[activeTabIndex].scrollTo({ top: 0, behavior: "smooth" });
    }
    return;
  }
  setActiveTab(targetIdx);
});

window.addEventListener("resize", updateTabIndicator);

bgSyncReloadBtn.addEventListener("click", applyPendingFreshData);
bgSyncDismissBtn.addEventListener("click", hideBackgroundReloadBanner);

bottomNav.addEventListener("click", (e) => {
  const btn = e.target.closest(".bottom-nav-btn");
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === "catalog") {
    const hadOverlay =
      isOverlayOpen(filtersSheet) ||
      isOverlayOpen(usersSheet) ||
      isOverlayOpen(pickerSheet) ||
      isSearchOpen();
    closeAllSheets();
    if (isSearchOpen()) toggleSearchDrawer(false);
    syncBottomNavActiveState();
    if (!hadOverlay && tabPanes[activeTabIndex]) {
      tabPanes[activeTabIndex].scrollTo({ top: 0, behavior: "smooth" });
    }
  } else if (action === "search") {
    toggleSearchDrawer();
  } else if (action === "update") {
    if (isUpdating) return;
    if (isBackgroundSyncing) {
      openModal("feedback", {
        title: "Sincronizzazione già attiva",
        text: "L'aggiornamento è già in esecuzione in background. I dati si ricaricheranno appena pronti.",
        isError: false
      });
      return;
    }
    openModal("confirm");
  } else if (action === "filters") {
    if (!isOverlayOpen(filtersSheet)) {
      openFiltersSheet();
    } else {
      closeAllSheets();
    }
  } else if (action === "users") {
    if (!isOverlayOpen(usersSheet)) {
      openUsersSheet("filter");
    } else {
      closeAllSheets();
    }
  }
});

searchInput.addEventListener("input", () => applyFilters());
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    searchInput.blur();
  }
});
searchClear.addEventListener("click", () => {
  searchInput.value = "";
  applyFilters();
  searchInput.focus({ preventScroll: true });
});
searchCloseBtn.addEventListener("click", () => toggleSearchDrawer(false));

filtersSheetClose.addEventListener("click", () => closeAllSheets());
filtersApplyBtn.addEventListener("click", () => closeAllSheets());
filtersResetBtn.addEventListener("click", () => {
  activeFilter = "all";
  activeGenre = "all";
  activeSort = "default";
  filterBar.querySelectorAll(".chip-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.filter === "all");
  });
  renderSortDropdown();
  applyFilters();
});

filtersSheet.addEventListener("click", (e) => {
  if (e.target === filtersSheet) closeAllSheets();
});

pickerSheetClose.addEventListener("click", () => closePickerSheet());
pickerSheet.addEventListener("click", (e) => {
  if (e.target === pickerSheet) closePickerSheet();
});

usersSheet.addEventListener("click", (e) => {
  if (e.target === usersSheet) closeAllSheets();
  if (!e.target.closest(".user-autocomplete-wrap")) hideUserSuggestions();
});

usersSheetClose.addEventListener("click", () => closeAllSheets());
usersCancelBtn.addEventListener("click", () => closeAllSheets());
usersSaveBtn.addEventListener("click", saveUsersSheetChanges);

usersSubtabs.addEventListener("click", (e) => {
  const btn = e.target.closest(".sheet-subtab");
  if (!btn) return;
  switchUsersSubtab(btn.dataset.panel);
});

manualUserInput.addEventListener("input", handleManualUserInputChange);

manualUserForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = manualUserInput.value.trim();
  if (!val) return;
  addDraftUser(val);
  manualUserInput.value = "";
  hideUserSuggestions();
  manualUserInput.blur();
});

socialTabs.addEventListener("click", (e) => {
  const btn = e.target.closest(".segmented-btn");
  if (!btn) return;
  activeSocialTab = btn.dataset.rel;
  socialTabs.querySelectorAll(".segmented-btn").forEach((b) => {
    b.classList.toggle("active", b === btn);
  });
  renderSocialPickerList();
});

socialSearchInput.addEventListener("input", renderSocialPickerList);
socialSearchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    socialSearchInput.blur();
  }
});

userMatchToggle.addEventListener("click", (e) => {
  const btn = e.target.closest(".segmented-btn");
  if (!btn) return;
  draftMatchMode = btn.dataset.mode === "intersection" ? "intersection" : "union";
  syncMatchModeButtons();
});

filterBar.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip-btn");
  if (!btn) return;
  activeFilter = btn.dataset.filter;
  filterBar.querySelectorAll(".chip-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.filter === btn.dataset.filter);
  });
  applyFilters();
});

viewToggle.addEventListener("click", (e) => {
  const btn = e.target.closest(".segmented-btn");
  if (!btn) return;
  activeView = btn.dataset.view;
  saveView(activeView);
  syncViewButtons();
  applyFilters(getItemsForSelectedUsers(), { refreshGenres: false });
});

updateModal.addEventListener("click", (e) => {
  if (e.target === updateModal && !isUpdating) closeModal();
});
updateCancelBtn.addEventListener("click", closeModal);
updateFeedbackClose.addEventListener("click", closeModal);

githubTokenChange.addEventListener("click", () => {
  githubTokenInput.value = "";
  githubTokenSaved.classList.add("hidden");
  githubTokenBox.classList.remove("hidden");
  showInlineError("");
  githubTokenInput.focus();
});

githubTokenInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    updateConfirmBtn.click();
  }
});

updateConfirmBtn.addEventListener("click", () => {
  if (isLocalMode()) {
    triggerLocalUpdate();
  } else {
    triggerGithubUpdate();
  }
});

/* --- AVVIO --- */

attachSheetSwipeToDismiss(filtersSheet, () => closeAllSheets());
attachSheetSwipeToDismiss(usersSheet, () => closeAllSheets());
attachSheetSwipeToDismiss(pickerSheet, () => closePickerSheet());
initKeyboardBehaviors();
initTabSwipe();
setActiveTab(activeTabIndex, { animate: false });
requestScreenWakeLock();
loadData();
checkInitialUpdateStatus();

if ("serviceWorker" in navigator && !isCapacitorApp()) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Ignora
    });
  });
}