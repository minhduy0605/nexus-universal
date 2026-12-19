/* N.E.X.U.S. // Universal - Popup Controller (Zero innerHTML) */
"use strict";

const STORAGE_KEYS = {
  config: "nexus_config_v1",
  remoteCatalog: "nexus_remote_catalog_v1"
};

let config = {};
let catalogThemes = [];
let activeCat = "all";
let searchQuery = "";

const $ = (id) => document.getElementById(id);

function setStatus(msg) {
  $("statusBar").textContent = msg || "";
}

async function saveConfig() {
  await chrome.storage.local.set({ [STORAGE_KEYS.config]: config });
}

function renderModes() {
  document.querySelectorAll(".nx-mode-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === config.mode);
  });
}

function renderThemes() {
  const listEl = $("themeList");
  while (listEl.firstChild) listEl.removeChild(listEl.firstChild);

  const q = searchQuery.trim().toLowerCase();
  const filtered = catalogThemes.filter((t) => {
    const catOk = activeCat === "all" || (t.category || "").toLowerCase() === activeCat;
    const qOk = !q || (t.name || "").toLowerCase().includes(q) || (t.id || "").toLowerCase().includes(q);
    return catOk && qOk;
  });

  $("themeCount").textContent = String(filtered.length);

  for (const t of filtered) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nx-theme-card" + (config.bgKind === "theme" && config.themeId === t.id ? " active" : "");
    btn.title = t.description || t.name;

    const dot = document.createElement("span");
    dot.className = "nx-dot";
    dot.style.background = t.accentColor || "#00e5ff";

    const name = document.createElement("span");
    name.className = "nx-theme-name";
    name.textContent = t.name || t.id;

    btn.appendChild(dot);
    btn.appendChild(name);
    btn.addEventListener("click", async () => {
      config.enabled = true;
      config.bgKind = "theme";
      config.themeId = t.id;
      $("toggleEnabled").checked = true;
      await saveConfig();
      renderThemes();
      setStatus(`Đã áp dụng: ${t.name}`);
    });
    listEl.appendChild(btn);
  }
}

function syncControlsFromConfig() {
  $("toggleEnabled").checked = Boolean(config.enabled);
  $("rngGlass").value = String(config.glassOpacity ?? 42);
  $("valGlass").textContent = `${config.glassOpacity ?? 42}%`;
  $("rngCanvas").value = String(config.canvasOpacity ?? 76);
  $("valCanvas").textContent = `${config.canvasOpacity ?? 76}%`;
  $("rngDim").value = String(config.oledDim ?? 40);
  $("valDim").textContent = `${config.oledDim ?? 40}%`;
  $("rngBlur").value = String(config.blurPx ?? 4);
  $("valBlur").textContent = `${config.blurPx ?? 4}px`;
  $("rngSpeed").value = String(config.speed ?? 1.0);
  $("valSpeed").textContent = `${Number(config.speed ?? 1.0).toFixed(1)}x`;
  $("chkWelcome").checked = Boolean(config.showWelcome);
  $("chkSeam").checked = Boolean(config.showSeam);
  $("chkCorner").checked = Boolean(config.showCornerBtn);
  $("inpOperator").value = config.operatorName || "";
  $("inpAssistant").value = config.assistantName || "";
  renderModes();
}

async function sendToActiveTab(payload) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      await chrome.tabs.sendMessage(tab.id, payload);
      return true;
    }
  } catch {}
  return false;
}

async function loadCatalog() {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.remoteCatalog);
  if (stored[STORAGE_KEYS.remoteCatalog] && Array.isArray(stored[STORAGE_KEYS.remoteCatalog].themes)) {
    catalogThemes = stored[STORAGE_KEYS.remoteCatalog].themes;
  } else {
    const url = chrome.runtime.getURL("data/catalog.json");
    const res = await fetch(url);
    const data = await res.json();
    catalogThemes = Array.isArray(data.themes) ? data.themes : [];
  }
  renderThemes();
}

async function init() {
  const defRes = await chrome.runtime.sendMessage({ type: "NEXUS_GET_DEFAULTS" });
  const stored = await chrome.storage.local.get(STORAGE_KEYS.config);
  config = Object.assign({}, (defRes && defRes.defaults) || {}, stored[STORAGE_KEYS.config] || {});
  syncControlsFromConfig();
  await loadCatalog();

  $("toggleEnabled").addEventListener("change", async (e) => {
    config.enabled = e.target.checked;
    await saveConfig();
    setStatus(config.enabled ? "Đã bật N.E.X.U.S." : "Đã tắt N.E.X.U.S.");
  });

  document.querySelectorAll(".nx-mode-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      config.mode = btn.dataset.mode;
      renderModes();
      await saveConfig();
      setStatus(`Chế độ: ${btn.textContent}`);
    });
  });

  $("btnReplayWelcome").addEventListener("click", async () => {
    const ok = await sendToActiveTab({ type: "NEXUS_REPLAY_WELCOME", mode: config.mode });
    setStatus(ok ? "Đang chạy hiệu ứng trên tab hiện tại" : "Mở Gemini / Claude / ChatGPT / DeepSeek để thử");
  });

  $("btnStopBg").addEventListener("click", async () => {
    config.bgKind = "none";
    await saveConfig();
    renderThemes();
    setStatus("Đã tắt nền động (chỉ giữ kính)");
  });

  document.querySelectorAll(".nx-cat").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.cat;
      document.querySelectorAll(".nx-cat").forEach((b) => b.classList.toggle("active", b === btn));
      renderThemes();
    });
  });

  $("themeSearch").addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderThemes();
  });

  const bindRange = (id, key, valId, suffix, isFloat = false) => {
    $(id).addEventListener("input", async (e) => {
      const n = isFloat ? parseFloat(e.target.value) : parseInt(e.target.value, 10);
      config[key] = n;
      $(valId).textContent = (isFloat ? n.toFixed(1) : String(n)) + suffix;
      await saveConfig();
    });
  };
  bindRange("rngGlass", "glassOpacity", "valGlass", "%");
  bindRange("rngCanvas", "canvasOpacity", "valCanvas", "%");
  bindRange("rngDim", "oledDim", "valDim", "%");
  bindRange("rngBlur", "blurPx", "valBlur", "px");
  bindRange("rngSpeed", "speed", "valSpeed", "x", true);

  $("chkWelcome").addEventListener("change", async (e) => { config.showWelcome = e.target.checked; await saveConfig(); });
  $("chkSeam").addEventListener("change", async (e) => { config.showSeam = e.target.checked; await saveConfig(); });
  $("chkCorner").addEventListener("change", async (e) => { config.showCornerBtn = e.target.checked; await saveConfig(); });

  $("inpOperator").addEventListener("change", async (e) => {
    config.operatorName = (e.target.value || "OPERATOR").trim().slice(0, 32);
    await saveConfig();
  });
  $("inpAssistant").addEventListener("change", async (e) => {
    config.assistantName = (e.target.value || "J.A.R.V.I.S.").trim().slice(0, 32);
    await saveConfig();
  });

  $("btnSyncHub").addEventListener("click", async () => {
    setStatus("Đang đồng bộ từ GitHub Pages...");
    const res = await chrome.runtime.sendMessage({ type: "NEXUS_SYNC_CATALOG", hubUrl: config.hubUrl });
    if (res && res.ok) {
      await loadCatalog();
      setStatus(`Đã đồng bộ ${res.count} nền mới nhất!`);
    } else {
      setStatus("Đang dùng kho nền offline (25 nền)");
    }
  });

  $("btnOpenHub").addEventListener("click", () => {
    chrome.tabs.create({ url: config.hubUrl || "https://minhduy0605.github.io/nexus-universal/" });
  });
}

init();
