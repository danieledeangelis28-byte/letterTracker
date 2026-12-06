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

const appShell = document.getElementById("app-shell");
const metaInfo = document.getElementById("meta-info");
const statusBadge = document.getElementById("status-badge");
const manageUsersBtn = document.getElementById("manage-users-btn");
const addUserInlineBtn = document.getElementById("add-user-inline-btn");
const updateBtn = document.getElementById("update-btn");

const usersFilterBar = document.getElementById("users-filter-bar");
const userMatchToggle = document.getElementById("user-match-toggle");

const usersModal = document.getElementById("users-modal");
const usersModalCloseX = document.getElementById("users-modal-close-x");
const trackedUsersList = document.getElementById("tracked-users-list");
const manualUserForm = document.getElementById("manual-user-form");
const manualUserInput = document.getElementById("manual-user-input");
const socialTabs = document.getElementById("social-tabs");
const socialSearchInput = document.getElementById("social-search-input");
const socialUsersList = document.getElementById("social-users-list");
const usersTokenBox = document.getElementById("users-token-box");
const usersTokenInput = document.getElementById("users-token-input");
const usersModalError = document.getElementById("users-modal-error");
const usersCancelBtn = document.getElementById("users-cancel-btn");
const usersSaveBtn = document.getElementById("users-save-btn");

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

const errorPanel = document.getElementById("error-panel");
const errorList = document.getElementById("error-list");
const filterBar = document.getElementById("filter-bar");
const sortBar = document.getElementById("sort-bar");
const genreFilter = document.getElementById("genre-filter");
const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");
const viewToggle = document.getElementById("view-toggle");
const counter = document.getElementById("counter");
const moviesCount = document.getElementById("movies-count");
const moviesContainer = document.getElementById("movies-container");
const seriesCount = document.getElementById("series-count");
const seriesContainer = document.getElementById("series-container");

let allItems = [];
let ownerUsername = "";
let activeUsersData = [];
let socialConnections = [];
let selectedUsers = new Set();
let userMatchMode = loadSavedMatchMode(); // "union" (somma) | "intersection" (in comune)

let draftExtraUsers = [];
let activeSocialTab = "all";

let activeFilter = "all";
let activeSort = "default";
let activeGenre = "all";
let activeView = loadSavedView();
let currentUpdatedAt = null;
let pollTimer = null;
let isUpdating = false;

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

function isLocalMode() {
  if (isCapacitorApp()) return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

function syncViewButtons() {
  viewToggle.querySelectorAll(".view-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === activeView);
  });
}

function syncMatchModeButtons() {
  const showToggle = selectedUsers.size > 1;
  userMatchToggle.classList.toggle("hidden", !showToggle);
  userMatchToggle.querySelectorAll(".match-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === userMatchMode);
  });
}

/* --- GESTIONE POP-UP MODALE AGGIORNAMENTO --- */

function showInlineError(message) {
  if (!message) {
    modalInlineError.textContent = "";
    modalInlineError.classList.add("hidden");
    return;
  }
  modalInlineError.textContent = message;
  modalInlineError.classList.remove("hidden");
}

function showUsersModalError(message) {
  if (!message) {
    usersModalError.textContent = "";
    usersModalError.classList.add("hidden");
    return;
  }
  usersModalError.textContent = message;
  usersModalError.classList.remove("hidden");
}

function prepareConfirmView() {
  showInlineError("");

  if (isLocalMode()) {
    modalConfirmDesc.textContent =
      "Verranno sincronizzate le watchlist selezionate da Letterboxd e ricontrollate le disponibilità streaming in Italia.";
    githubTokenBox.classList.add("hidden");
    githubTokenSaved.classList.add("hidden");
    return;
  }

  modalConfirmDesc.textContent =
    "Verrà avviato l'aggiornamento su GitHub Actions e il sito si aggiornerà automaticamente al termine (circa 1–2 minuti).";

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
  document.body.classList.add("modal-open");
  if (appShell) appShell.inert = true;

  updateModal.classList.remove("hidden");
  updateModalCard.classList.remove("modal-error");
  updateConfirmView.classList.add("hidden");
  updateProgressView.classList.add("hidden");
  updateFeedbackView.classList.add("hidden");

  if (mode === "confirm") {
    prepareConfirmView();
    updateConfirmView.classList.remove("hidden");
    if (!githubTokenBox.classList.contains("hidden")) {
      githubTokenInput.focus();
    } else {
      updateConfirmBtn.focus();
    }
  } else if (mode === "progress") {
    updateProgressView.classList.remove("hidden");
    if (options.text) {
      updateProgressText.textContent = options.text;
    }
  } else if (mode === "feedback") {
    updateFeedbackView.classList.remove("hidden");
    updateFeedbackTitle.textContent = options.title || "Watchlist aggiornata";
    updateFeedbackText.textContent = options.text || "Tutti i dati della pagina sono stati ricaricati.";

    if (options.isError) {
      updateModalCard.classList.add("modal-error");
      updateFeedbackIcon.className = "modal-icon modal-icon-error";
      updateFeedbackIcon.textContent = "!";
    } else {
      updateFeedbackIcon.className = "modal-icon modal-icon-accent";
      updateFeedbackIcon.textContent = "✓";
    }
    updateFeedbackClose.focus();
  }
}

function closeModal() {
  if (isUpdating) return;
  updateModal.classList.add("hidden");
  updateModalCard.classList.remove("modal-error");
  showInlineError("");
  document.body.classList.remove("modal-open");
  if (appShell) appShell.inert = false;
  updateBtn.focus();
}

function setUpdatingUi(running, lineText = "") {
  isUpdating = running;
  updateBtn.disabled = running;
  manageUsersBtn.disabled = running;
  updateBtn.classList.toggle("is-loading", running);
  const label = updateBtn.querySelector("span");
  if (label) {
    label.textContent = running ? "Aggiorno..." : "Aggiorna";
  }
  if (running) {
    openModal("progress", { text: lineText || "Aggiornamento in corso..." });
  }
}

/* --- MENÙ GESTIONE UTENTI (FOLLOWER / FOLLOWING) --- */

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

function openUsersModal() {
  if (isUpdating) return;
  draftExtraUsers = [...getCurrentSavedExtraUsers()];
  activeSocialTab = "all";
  socialSearchInput.value = "";
  manualUserInput.value = "";
  showUsersModalError("");

  socialTabs.querySelectorAll(".social-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.rel === "all");
  });

  if (!isLocalMode() && !loadGithubToken()) {
    usersTokenInput.value = "";
    usersTokenBox.classList.remove("hidden");
  } else {
    usersTokenBox.classList.add("hidden");
  }

  renderTrackedUsersDraft();
  renderSocialPickerList();

  document.body.classList.add("modal-open");
  if (appShell) appShell.inert = true;
  usersModal.classList.remove("hidden");
  manualUserInput.focus();
}

function closeUsersModal() {
  usersModal.classList.add("hidden");
  showUsersModalError("");
  document.body.classList.remove("modal-open");
  if (appShell) appShell.inert = false;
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

  usersSaveBtn.textContent = hasDraftUsersChanged()
    ? "Salva e aggiorna watchlist"
    : "Chiudi senza modifiche";
}

function renderSocialPickerList() {
  socialUsersList.innerHTML = "";

  if (!socialConnections.length) {
    const note = document.createElement("div");
    note.className = "social-empty-note";
    note.textContent =
      "Elenco follower/following non ancora sincronizzato. Puoi già aggiungere qualsiasi @username manualmente qui sopra oppure avviare un aggiornamento per importare i tuoi contatti da Letterboxd.";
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
    empty.textContent = "Nessun profilo trovato per questo filtro.";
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

async function saveUsersAndTriggerSync() {
  if (!hasDraftUsersChanged()) {
    closeUsersModal();
    return;
  }

  draftExtraUsers.forEach((u) => selectedUsers.add(u));
  saveSelectedUsers();

  if (isLocalMode()) {
    try {
      const resp = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ extra_users: draftExtraUsers })
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      closeUsersModal();
      await triggerLocalUpdate();
    } catch (err) {
      showUsersModalError(`Impossibile salvare la lista utenti in locale (${err.message}).`);
    }
    return;
  }

  let token = loadGithubToken();
  if (!token) {
    const typed = usersTokenInput.value.trim();
    if (!typed) {
      usersTokenBox.classList.remove("hidden");
      showUsersModalError("Inserisci il tuo token GitHub per salvare e sincronizzare la lista utenti.");
      usersTokenInput.focus();
      return;
    }
    token = typed;
    saveGithubToken(token);
  }

  const extraCopy = [...draftExtraUsers];
  closeUsersModal();
  await triggerGithubUpdate({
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
    // Server statico senza /api/status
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
        if (status.last_line) {
          updateProgressText.textContent = status.last_line;
        }
        return;
      }

      clearInterval(pollTimer);
      pollTimer = null;
      setUpdatingUi(false);

      await loadData();

      if (status.last_exit_code === 0) {
        openModal("feedback", {
          title: "Watchlist aggiornata",
          text: status.last_line || "Tutti i dati sono stati ricaricati automaticamente.",
          isError: false
        });
      } else {
        openModal("feedback", {
          title: "Aggiornamento terminato con errore",
          text: status.last_line || "Controlla il pannello segnalazioni o la finestra del server.",
          isError: true
        });
      }
    } catch (err) {
      clearInterval(pollTimer);
      pollTimer = null;
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Connessione al server persa",
        text: `Impossibile verificare lo stato dell'aggiornamento (${err.message}).`,
        isError: true
      });
    }
  }, 1500);
}

async function triggerLocalUpdate() {
  setUpdatingUi(true, "Avvio dello script di aggiornamento...");
  try {
    const resp = await fetch("/api/update", { method: "POST" });
    if (resp.status === 404 || resp.status === 405 || resp.status === 501) {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Aggiornamento diretto non attivo",
        text: "Chiudi la vecchia finestra e riavvia la webapp con avvia_webapp.bat (che usa src/server.py).",
        isError: true
      });
      return;
    }
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const result = await resp.json();
    if (result.last_line) {
      updateProgressText.textContent = result.last_line;
    }
    startPollingLocalStatus();
  } catch (err) {
    setUpdatingUi(false);
    openModal("feedback", {
      title: "Impossibile avviare l'aggiornamento",
      text: `Assicurati che avvia_webapp.bat sia aperto (${err.message}).`,
      isError: true
    });
  }
}

/* --- AGGIORNAMENTO ONLINE (GITHUB ACTIONS + GITHUB PAGES) --- */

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

async function waitForPagesPublish(previousUpdatedAt) {
  updateProgressText.textContent = "Script completato! Attendo la pubblicazione su GitHub Pages...";
  const dataUrl = isCapacitorApp() ? REMOTE_DATA_URL : "./data.json";

  for (let attempt = 0; attempt < 30; attempt++) {
    await sleep(4000);
    try {
      const resp = await fetch(`${dataUrl}?t=${Date.now()}`, { cache: "no-store" });
      if (!resp.ok) continue;
      const freshData = await resp.json();
      if (freshData.updated_at && freshData.updated_at !== previousUpdatedAt) {
        return true;
      }
    } catch {
      // Riprova
    }
  }
  return false;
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
    githubTokenInput.focus();
    return;
  }

  showInlineError("");
  const previousUpdatedAt = currentUpdatedAt;
  setUpdatingUi(true, "Invio richiesta a GitHub Actions...");

  const { owner, repo, workflow, branch } = GITHUB_CONFIG;

  try {
    const existingRuns = await fetchLatestDispatchRun(token);
    const previousRunId = existingRuns && existingRuns.length > 0 ? existingRuns[0].id : 0;

    const dispatchBody = { ref: branch };
    if (workflowInputs) {
      dispatchBody.inputs = workflowInputs;
    }

    const dispatchUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`;
    const dispatchResp = await fetch(dispatchUrl, {
      method: "POST",
      headers: {
        ...githubHeaders(token),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(dispatchBody)
    });

    if (dispatchResp.status === 401) {
      saveGithubToken("");
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Token GitHub non valido o scaduto",
        text: "Il token salvato è stato rimosso. Riapri 'Aggiorna' e inserisci un Fine-grained token valido.",
        isError: true
      });
      return;
    }

    if (dispatchResp.status === 403) {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Permessi insufficienti sul token",
        text: "Verifica su GitHub che il token abbia il permesso 'Actions: Read and write' sul repository letterTracker.",
        isError: true
      });
      return;
    }

    if (dispatchResp.status === 422) {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Workflow YAML da aggiornare",
        text: "Assicurati di aver caricato su GitHub il nuovo file .github/workflows/update_watchlist.yaml con gli input extra_users.",
        isError: true
      });
      return;
    }

    if (!dispatchResp.ok) {
      throw new Error(`GitHub ha risposto HTTP ${dispatchResp.status}`);
    }

    updateProgressText.textContent = "Richiesta accettata: in attesa dell'avvio su GitHub Actions...";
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
        title: "Workflow avviato in background",
        text: "L'aggiornamento è stato richiesto ma sta impiegando più tempo del previsto ad avviarsi. Ricarica la pagina tra 1–2 minuti.",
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
        if (finalRun.status === "completed") {
          break;
        }
        if (finalRun.status === "in_progress") {
          const stepName = await fetchActiveStepName(token, targetRun.id);
          updateProgressText.textContent = stepName
            ? `In esecuzione: ${stepName}...`
            : "Aggiornamento watchlist in corso su GitHub...";
        } else {
          updateProgressText.textContent = "Workflow in coda su GitHub Actions...";
        }
      }
      await sleep(4000);
    }

    if (finalRun.status !== "completed") {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Aggiornamento ancora in corso",
        text: "Il workflow sta impiegando più del solito su GitHub Actions. Ricarica la pagina tra un paio di minuti.",
        isError: false
      });
      return;
    }

    if (finalRun.conclusion !== "success") {
      setUpdatingUi(false);
      openModal("feedback", {
        title: "Workflow terminato con errore",
        text: `Esito GitHub Actions: ${finalRun.conclusion || "errore"}. Controlla i log nella scheda Actions del repository.`,
        isError: true
      });
      return;
    }

    const published = await waitForPagesPublish(previousUpdatedAt);
    setUpdatingUi(false);
    await loadData();

    if (published) {
      openModal("feedback", {
        title: "Watchlist aggiornata",
        text: "Tutti i nuovi dati sono stati pubblicati e ricaricati automaticamente.",
        isError: false
      });
    } else {
      openModal("feedback", {
        title: "Aggiornamento completato su GitHub",
        text: "Lo script è terminato con successo; GitHub Pages potrebbe impiegare ancora qualche secondo a propagare i dati.",
        isError: false
      });
    }
  } catch (err) {
    setUpdatingUi(false);
    openModal("feedback", {
      title: "Errore durante l'aggiornamento",
      text: `Impossibile comunicare con GitHub (${err.message}).`,
      isError: true
    });
  }
}

/* --- CARICAMENTO, FILTRO UTENTI E RENDER DATI --- */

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
  saveSelectedUsers();
}

function renderUsersFilterBar() {
  usersFilterBar.innerHTML = "";

  if (activeUsersData.length > 1) {
    const allSelected = selectedUsers.size === activeUsersData.length;
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = `user-chip${allSelected ? " active" : ""}`;
    allBtn.textContent = "Tutti";
    allBtn.title = "Seleziona tutte le watchlist attive";
    allBtn.addEventListener("click", () => {
      activeUsersData.forEach((u) => selectedUsers.add(u.username));
      saveSelectedUsers();
      renderUsersFilterBar();
      syncMatchModeButtons();
      refreshDynamicFiltersAndList();
    });
    usersFilterBar.appendChild(allBtn);
  }

  activeUsersData.forEach((user) => {
    const isSelected = selectedUsers.has(user.username);
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `user-chip${isSelected ? " active" : ""}`;
    chip.title = user.is_owner
      ? `La tua watchlist (@${user.username})`
      : `Watchlist di @${user.username} (clicca per attivare/disattivare)`;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = user.is_owner ? `Tu (@${user.username})` : `@${user.username}`;

    const countSpan = document.createElement("span");
    countSpan.className = "user-chip-count";
    countSpan.textContent = `(${user.count})`;

    chip.append(nameSpan, countSpan);

    chip.addEventListener("click", () => {
      if (selectedUsers.has(user.username)) {
        if (selectedUsers.size > 1) {
          selectedUsers.delete(user.username);
        } else if (activeUsersData.length > 1) {
          selectedUsers.clear();
          selectedUsers.add(activeUsersData[0].username);
        }
      } else {
        selectedUsers.add(user.username);
      }
      saveSelectedUsers();
      renderUsersFilterBar();
      syncMatchModeButtons();
      refreshDynamicFiltersAndList();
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
    if (!response.ok) {
      throw new Error(`Impossibile leggere data.json (HTTP ${response.status})`);
    }
    return await response.json();
  }

  try {
    const response = await fetch(`${REMOTE_DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    try {
      localStorage.setItem(STORAGE_CACHED_DATA_KEY, JSON.stringify(data));
    } catch {
      // Ignora quota localStorage
    }
    return data;
  } catch (remoteErr) {
    try {
      const cachedRaw = localStorage.getItem(STORAGE_CACHED_DATA_KEY);
      if (cachedRaw) {
        return JSON.parse(cachedRaw);
      }
    } catch {
      // Ignora
    }
    const localResp = await fetch(`./data.json?t=${Date.now()}`, { cache: "no-store" });
    if (localResp.ok) {
      return await localResp.json();
    }
    throw new Error(`Impossibile scaricare i dati (${remoteErr.message})`);
  }
}

async function loadData() {
  syncViewButtons();
  try {
    const data = await fetchWatchlistData();
    currentUpdatedAt = data.updated_at || null;
    allItems = Array.isArray(data.movies) ? data.movies : [];
    initUsersFromData(data);
    renderHeader(data);
    renderErrors(data.errors || []);
    renderUsersFilterBar();
    refreshDynamicFiltersAndList();
  } catch (err) {
    setBadge("error", "Errore di caricamento");
    metaInfo.textContent = "Impossibile caricare i dati.";
    renderErrors([
      {
        code: "LOAD_ERROR",
        stage: "webapp",
        message: `${err.message}.`
      }
    ]);
    renderCollection(moviesContainer, [], "Nessun film da mostrare.");
    renderCollection(seriesContainer, [], "Nessuna serie TV da mostrare.");
  }
}

function renderHeader(data) {
  const user = data.username || "non impostato";
  const dateText = data.updated_at
    ? new Date(data.updated_at).toLocaleString("it-IT", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "mai aggiornato";

  const extraCount = Math.max(0, activeUsersData.length - 1);
  const extraLabel = extraCount > 0 ? ` (+${extraCount} profili)` : "";
  const sourceLabel = data.source === "csv_fallback" ? " · Sorgente: CSV fallback" : "";
  metaInfo.textContent = `@${user}${extraLabel} · Aggiornato ${dateText}${sourceLabel}`;

  const hasErrors = Array.isArray(data.errors) && data.errors.length > 0;
  if (data.status === "error") {
    setBadge("error", "Errore");
  } else if (data.status === "warning" || hasErrors) {
    setBadge("warning", "Avvisi rilevati");
  } else {
    setBadge("ok", "Aggiornato");
  }
}

function setBadge(type, label) {
  statusBadge.className = `status-pill status-${type}`;
  const textEl = statusBadge.querySelector(".status-text");
  if (textEl) textEl.textContent = label;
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

  const details = expPlatforms.map((p) => {
    if (typeof p.expires_on === "number" && p.expires_on > 0) {
      const d = new Date(p.expires_on * 1000).toLocaleDateString("it-IT");
      return `${p.name} (scade il ${d})`;
    }
    return `${p.name} (in scadenza)`;
  });

  return {
    shortDate,
    tooltip: `In scadenza su ${details.join(", ")}`
  };
}

function hasGenre(item, genre) {
  return Array.isArray(item.genres) && item.genres.includes(genre);
}

function matchesPlatformFilter(item) {
  const platforms = Array.isArray(item.platforms) ? item.platforms : [];
  if (activeFilter === "available") return platforms.length > 0;
  if (activeFilter === "unavailable") return platforms.length === 0;
  if (activeFilter === "expiring") return isExpiring(item);
  if (["netflix", "prime", "disney"].includes(activeFilter)) {
    return hasPlatform(item, activeFilter);
  }
  return true;
}

function matchesSearchQuery(item, query) {
  if (!query) return true;
  const title = (item.title || "").toLowerCase();
  const year = String(item.year || "");
  const genresText = Array.isArray(item.genres) ? item.genres.join(" ").toLowerCase() : "";
  return title.includes(query) || year.includes(query) || genresText.includes(query);
}

function updateFilterCounts(baseItems) {
  const counts = {
    all: baseItems.length,
    available: baseItems.filter((m) => Array.isArray(m.platforms) && m.platforms.length > 0).length,
    expiring: baseItems.filter((m) => isExpiring(m)).length,
    netflix: baseItems.filter((m) => hasPlatform(m, "netflix")).length,
    prime: baseItems.filter((m) => hasPlatform(m, "prime")).length,
    disney: baseItems.filter((m) => hasPlatform(m, "disney")).length,
    unavailable: baseItems.filter((m) => !m.platforms || m.platforms.length === 0).length
  };

  const labels = {
    all: "Tutti",
    available: "Disponibili",
    expiring: "In scadenza",
    netflix: "Netflix",
    prime: "Prime Video",
    disney: "Disney+",
    unavailable: "Non disponibili"
  };

  filterBar.querySelectorAll(".filter-btn").forEach((btn) => {
    const key = btn.dataset.filter;
    btn.textContent = `${labels[key]} (${counts[key] ?? 0})`;
  });
}

function populateGenreFilter(itemsForGenres) {
  const genreCounts = new Map();
  itemsForGenres.forEach((item) => {
    if (!Array.isArray(item.genres)) return;
    item.genres.forEach((g) => {
      genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    });
  });

  const sortedGenres = Array.from(genreCounts.keys()).sort((a, b) =>
    a.localeCompare(b, "it", { sensitivity: "base" })
  );

  genreFilter.innerHTML = "";
  const defaultOpt = document.createElement("option");
  defaultOpt.value = "all";
  defaultOpt.textContent = "Tutti i generi";
  genreFilter.appendChild(defaultOpt);

  sortedGenres.forEach((genre) => {
    const opt = document.createElement("option");
    opt.value = genre;
    opt.textContent = `${genre} (${genreCounts.get(genre)})`;
    genreFilter.appendChild(opt);
  });

  genreFilter.value = genreCounts.has(activeGenre) ? activeGenre : "all";
  activeGenre = genreFilter.value;
}

function sortItems(items) {
  if (activeSort === "default") {
    return items;
  }

  const sorted = [...items];

  if (activeSort === "alpha-asc" || activeSort === "alpha-desc") {
    const dir = activeSort === "alpha-asc" ? 1 : -1;
    sorted.sort((a, b) => {
      const titleA = (a.title || "").trim();
      const titleB = (b.title || "").trim();
      return dir * titleA.localeCompare(titleB, "it", { sensitivity: "base" });
    });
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

function applyFilters(baseItems = getItemsForSelectedUsers(), options = {}) {
  const { refreshGenres = true } = options;
  const query = searchInput.value.trim().toLowerCase();
  searchClear.classList.toggle("hidden", query.length === 0);

  const preGenreItems = baseItems.filter(
    (item) => matchesPlatformFilter(item) && matchesSearchQuery(item, query)
  );

  if (refreshGenres) {
    populateGenreFilter(preGenreItems);
  }

  const filtered = preGenreItems.filter((item) => {
    if (activeGenre !== "all" && !hasGenre(item, activeGenre)) {
      return false;
    }
    return true;
  });

  const totalMovies = baseItems.filter((item) => !isTvSeries(item)).length;
  const totalSeries = baseItems.filter((item) => isTvSeries(item)).length;

  const filteredMovies = sortItems(filtered.filter((item) => !isTvSeries(item)));
  const filteredSeries = sortItems(filtered.filter((item) => isTvSeries(item)));

  counter.textContent = `${filtered.length} di ${baseItems.length} titoli`;
  moviesCount.textContent = `${filteredMovies.length} di ${totalMovies}`;
  seriesCount.textContent = `${filteredSeries.length} di ${totalSeries}`;

  const emptyCommonHint =
    selectedUsers.size > 1 && userMatchMode === "intersection"
      ? "Nessun titolo in comune trovato per i profili e i filtri selezionati."
      : null;

  renderCollection(
    moviesContainer,
    filteredMovies,
    emptyCommonHint || (totalMovies === 0 ? "Nessun film in watchlist." : "Nessun film corrisponde ai filtri selezionati.")
  );
  renderCollection(
    seriesContainer,
    filteredSeries,
    emptyCommonHint || (totalSeries === 0 ? "Nessuna serie TV in watchlist." : "Nessuna serie TV corrisponde ai filtri selezionati.")
  );
}

function formatRuntime(minutes, compactOnly = false) {
  if (typeof minutes !== "number" || minutes <= 0) {
    return "—";
  }
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const compact = m > 0 ? `${h}h ${m}m` : `${h}h`;
  return compactOnly ? compact : `${compact} (${minutes} min)`;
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
    img.alt = `Locandina di ${item.title || "titolo"}`;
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
        expBadge.textContent = "In scadenza";
        expBadge.title = expSummary.tooltip;
        overlays.appendChild(expBadge);
      }

      if (hasRating) {
        const badge = document.createElement("div");
        badge.className = "poster-rating-overlay";
        const star = document.createElement("span");
        star.className = "rating-star";
        star.textContent = "★";
        const val = document.createElement("span");
        val.textContent = item.rating.toFixed(1);
        badge.append(star, val);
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

      if (p.source === "motn_only") {
        el.title = "Recuperato da Streaming Availability (non ancora segnalato su TMDB)";
      } else if (p.verified) {
        el.title = "Doppia verifica (TMDB + Streaming Availability)";
      } else {
        el.title = "Solo TMDB";
      }

      const nameSpan = document.createElement("span");
      nameSpan.textContent = compact && p.id === "prime" ? "Prime" : p.name;
      el.appendChild(nameSpan);

      if (p.verified) {
        const tick = document.createElement("span");
        tick.className = "platform-tag";
        tick.textContent = "✓";
        el.appendChild(tick);
      }

      if (p.expires_soon && !compact) {
        const exp = document.createElement("span");
        exp.className = "expiring-tag";
        if (p.expires_on) {
          const d = new Date(p.expires_on * 1000).toLocaleDateString("it-IT");
          exp.textContent = `scade ${d}`;
        } else {
          exp.textContent = "in scadenza";
        }
        el.appendChild(exp);
      }

      container.appendChild(el);
    });
    return;
  }

  const muted = document.createElement("span");
  muted.className = "status-muted-pill";
  muted.textContent = item.checked ? "Non incluso" : "Non verificato";
  container.appendChild(muted);
}

function attachCardClick(el, url) {
  if (!url) return;
  el.classList.add("clickable");
  el.tabIndex = 0;
  el.addEventListener("click", (event) => {
    if (event.target.closest("a")) return;
    if (window.getSelection && window.getSelection().toString().length > 0) return;
    window.open(url, "_blank", "noopener,noreferrer");
  });
  el.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.target.closest("a")) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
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
    banner.textContent = expSummary.shortDate
      ? `In scadenza · ${expSummary.shortDate}`
      : "In scadenza";
    banner.title = expSummary.tooltip;
    titleRow.appendChild(banner);
  }

  const metaRow = document.createElement("div");
  metaRow.className = "card-meta-row";

  const ratingItem = document.createElement("span");
  ratingItem.className = "meta-item";
  if (typeof item.rating === "number" && item.rating > 0) {
    const star = document.createElement("span");
    star.className = "rating-star";
    star.textContent = "★";
    const val = document.createElement("span");
    val.className = "rating-value";
    val.textContent = item.rating.toFixed(1);
    ratingItem.title = item.vote_count
      ? `Media Letterboxd: ${item.rating.toFixed(2)}/5 (${item.vote_count.toLocaleString("it-IT")} voti)`
      : `Media Letterboxd: ${item.rating.toFixed(2)}/5`;
    ratingItem.append(star, val);
  } else {
    ratingItem.classList.add("meta-item-muted");
    ratingItem.textContent = "—";
  }
  metaRow.appendChild(ratingItem);

  const runtimeItem = document.createElement("span");
  runtimeItem.className = "meta-item meta-item-muted";
  runtimeItem.textContent = formatRuntime(item.runtime_minutes, false);
  metaRow.appendChild(runtimeItem);

  main.append(titleRow, metaRow);

  if (Array.isArray(item.genres) && item.genres.length > 0) {
    const genresWrap = document.createElement("div");
    genresWrap.className = "genre-chips";
    item.genres.forEach((g) => {
      const chip = document.createElement("span");
      chip.className = "genre-chip";
      chip.textContent = g;
      genresWrap.appendChild(chip);
    });
    main.appendChild(genresWrap);
  }

  const usersRow = buildUsersBadgesRow(item);
  if (usersRow) {
    main.appendChild(usersRow);
  }

  const platformsWrap = document.createElement("div");
  platformsWrap.className = "card-platforms";
  appendPlatforms(platformsWrap, item, false);

  card.append(poster, main, platformsWrap);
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
  const dur = formatRuntime(item.runtime_minutes, true);
  if (dur !== "—") subParts.push(dur);
  if (!(typeof item.rating === "number" && item.rating > 0)) {
    subParts.push("Voto —");
  }

  const sub = document.createElement("div");
  sub.className = "poster-card-sub";
  sub.textContent = subParts.join(" · ") || "—";

  body.append(title, sub);

  if (Array.isArray(item.genres) && item.genres.length > 0) {
    const genres = document.createElement("div");
    genres.className = "poster-card-genres";
    const genresText = item.genres.join(" · ");
    genres.textContent = genresText;
    genres.title = genresText;
    body.appendChild(genres);
  }

  const usersRow = buildUsersBadgesRow(item);
  if (usersRow) {
    body.appendChild(usersRow);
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

manageUsersBtn.addEventListener("click", openUsersModal);
addUserInlineBtn.addEventListener("click", openUsersModal);
usersModalCloseX.addEventListener("click", closeUsersModal);
usersCancelBtn.addEventListener("click", closeUsersModal);
usersSaveBtn.addEventListener("click", saveUsersAndTriggerSync);

manualUserForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const val = manualUserInput.value.trim();
  if (!val) return;
  addDraftUser(val);
  manualUserInput.value = "";
  manualUserInput.focus();
});

socialTabs.addEventListener("click", (event) => {
  const tab = event.target.closest(".social-tab");
  if (!tab) return;
  activeSocialTab = tab.dataset.rel;
  socialTabs.querySelectorAll(".social-tab").forEach((t) => {
    t.classList.toggle("active", t === tab);
  });
  renderSocialPickerList();
});

socialSearchInput.addEventListener("input", renderSocialPickerList);

userMatchToggle.addEventListener("click", (event) => {
  const btn = event.target.closest(".match-btn");
  if (!btn) return;
  userMatchMode = btn.dataset.mode === "intersection" ? "intersection" : "union";
  saveMatchMode(userMatchMode);
  syncMatchModeButtons();
  refreshDynamicFiltersAndList();
});

updateBtn.addEventListener("click", () => {
  if (isUpdating) return;
  openModal("confirm");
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

githubTokenInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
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

filterBar.addEventListener("click", (event) => {
  const btn = event.target.closest(".filter-btn");
  if (!btn) return;
  activeFilter = btn.dataset.filter;
  filterBar.querySelectorAll(".filter-btn").forEach((b) => {
    b.classList.toggle("active", b === btn);
  });
  applyFilters();
});

sortBar.addEventListener("click", (event) => {
  const btn = event.target.closest(".sort-btn");
  if (!btn) return;
  activeSort = btn.dataset.sort;
  sortBar.querySelectorAll(".sort-btn").forEach((b) => {
    b.classList.toggle("active", b === btn);
  });
  applyFilters(getItemsForSelectedUsers(), { refreshGenres: false });
});

viewToggle.addEventListener("click", (event) => {
  const btn = event.target.closest(".view-btn");
  if (!btn) return;
  activeView = btn.dataset.view;
  saveView(activeView);
  syncViewButtons();
  applyFilters(getItemsForSelectedUsers(), { refreshGenres: false });
});

genreFilter.addEventListener("change", (event) => {
  activeGenre = event.target.value;
  applyFilters(getItemsForSelectedUsers(), { refreshGenres: false });
});

searchInput.addEventListener("input", () => applyFilters());

searchClear.addEventListener("click", () => {
  searchInput.value = "";
  applyFilters();
  searchInput.focus();
});

loadData();
checkInitialUpdateStatus();

if ("serviceWorker" in navigator && !isCapacitorApp()) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Ignora errori se aperto da file:// senza server
    });
  });
}