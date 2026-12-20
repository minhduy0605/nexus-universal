import { mountDeclarativeTheme } from "./theme-engine.js";

const CAT_META = {
  all: "Tất cả",
  nature: "Bốn mùa & Thiên nhiên",
  chill: "Đô thị & Đời sống",
  cosmic: "Vũ trụ & Khoa học",
  spider: "Spider-Verse",
  custom: "Của tôi"
};

const NATURE_IDS = new Set([
  "SAKURA-3D", "SPRING-BLOSSOM", "SUMMER-OCEAN", "LIGHTHOUSE-NIGHT",
  "AUTUMN-MAPLE", "WINTER-SNOW", "NOEL-NIGHT", "MID-AUTUMN",
  "CLOUD-DRIFT", "KOI-POND", "FIREFLIES"
]);
const CHILL_IDS = new Set([
  "LOFI-STUDY", "RAINY-CAFE", "BOBA-MILKTEA", "HALLOWEEN-NIGHT",
  "GAMING-RGB", "LOFI-WAVES", "RUBIK-CUBE", "CYBER-TOKYO"
]);
const COSMIC_IDS = new Set([
  "STAR-VOYAGE", "MOONLIT", "JELLYFISH", "BLACK-HOLE", "QUANTUM-LAB"
]);

function mapHubCategory(item) {
  const id = String(item.id || "").toUpperCase();
  if (NATURE_IDS.has(id)) return "nature";
  if (CHILL_IDS.has(id)) return "chill";
  if (COSMIC_IDS.has(id)) return "cosmic";
  return "spider";
}

const gridEl = document.getElementById("theme-grid");
const emptyEl = document.getElementById("empty-state");
const searchIn = document.getElementById("search-input");
const catTabs = Array.from(document.querySelectorAll(".cat-tab"));
const loaderEl = document.getElementById("nexus-loader");
const loaderFill = document.getElementById("loader-bar-fill");
const loaderCount = document.getElementById("loader-count");
const bridgePill = document.getElementById("hub-bridge-pill");
const bridgeText = document.getElementById("hub-bridge-text");
const toastEl = document.getElementById("toast");

const modalEl = document.getElementById("preview-modal");
const modalCanvas = document.getElementById("modal-canvas");
const modalCtx = modalCanvas.getContext("2d", { alpha: false, desynchronized: true });
const modalCat = document.getElementById("modal-cat");
const modalTitle = document.getElementById("modal-title");
const modalSendBtn = document.getElementById("modal-send-btn");
const modalCopyBtn = document.getElementById("modal-copy-btn");
const modalCloseBtn = document.getElementById("modal-close-btn");

const CUSTOM_STORAGE_KEY = "ev_hub_custom_themes_v1";
let officialCatalog = [];
let customThemes = [];
let catalog = [];
let activeCat = "all";
let searchTerm = "";
const specCache = new Map();
const cardRegistry = new Map();
let modalUnmount = null;
let modalActiveItem = null;
let hudConnected = false;
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

// Extension Bridge
window.addEventListener("message", (e) => {
  if (!e.data || typeof e.data !== "object") return;
  if (e.data.type === "EV_HUD_PONG" || e.data.type === "NEXUS_EXT_READY") {
    hudConnected = true;
    bridgePill.classList.add("connected");
    bridgeText.textContent = "Đã kết nối HUD";
  } else if (e.data.type === "EV_HUD_PUSH_OK") {
    showToast("Đã gửi nền sang HUD thành công!");
  } else if (e.data.type === "EV_HUD_PUSH_ERR") {
    showToast("Không gửi được sang HUD, hãy mở lại tab AI.");
  }
});
try { window.postMessage({ type: "EV_HUB_PING" }, location.origin); } catch {}

async function loadSpec(item) {
  if (specCache.has(item.id)) return specCache.get(item.id);
  if (item.isCustom && item.spec) { specCache.set(item.id, item.spec); return item.spec; }
  const rawFile = item.file || `themes/${item.id}.json`;
  const path = rawFile.startsWith("./") ? rawFile : "./" + rawFile;
  let spec;
  if (/\.json(\?.*)?$/i.test(path)) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${path}`);
    spec = await res.json();
  } else {
    const mod = await import(path);
    spec = mod.default || mod.THEME || mod.theme || Object.values(mod)[0];
  }
  specCache.set(item.id, spec);
  return spec;
}

function sendToHud(item, spec) {
  const reqId = "req_" + Date.now();
  try {
    window.postMessage({ type: "EV_HUB_PUSH_THEME", reqId, spec }, location.origin);
    window.postMessage({ type: "NEXUS_HUB_APPLY_THEME", themeId: item.id, spec: spec || null }, "*");
  } catch {}
  copyText(item.id);
  showToast(hudConnected ? `Đã gửi ${item.name} sang HUD!` : `Đã gửi tín hiệu HUD & chép mã ${item.id}`);
}

function copyText(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).catch(() => {});
  } else {
    const ta = document.createElement("textarea");
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch {}
    ta.remove();
  }
}

// Smart Viewport Observer: ONLY visible cards animate (144Hz butter smooth, zero black cards!)
const cardObserver = new IntersectionObserver((entries) => {
  for (const ent of entries) {
    const id = ent.target.dataset.id;
    const reg = cardRegistry.get(id);
    if (!reg) continue;
    if (ent.isIntersecting) {
      if (reg.unmount) {
        reg.unmount.resume?.();
      } else if (!reg.loading) {
        reg.loading = true;
        loadSpec(reg.item).then((spec) => {
          if (!reg.canvas.isConnected) return;
          reg.spec = spec;
          reg.unmount = mountDeclarativeTheme(reg.canvas, reg.ctx, spec, {
            dim: 8,
            speed: 1,
            preview: true,
            width: 340,
            height: 192
          });
        }).catch(() => {}).finally(() => { reg.loading = false; });
      }
    } else if (reg.unmount) {
      // Pause offscreen to save CPU/GPU while keeping rendered pixels intact!
      reg.unmount.pause?.();
    }
  }
}, { rootMargin: "120px 0px" });

function renderGrid() {
  // Pause existing cards before re-rendering
  for (const reg of cardRegistry.values()) {
    if (reg.unmount) { try { reg.unmount(); } catch {} }
  }
  cardRegistry.clear();
  cardObserver.disconnect();
  gridEl.innerHTML = "";

  const q = searchTerm.trim().toLowerCase();
  const filtered = catalog.filter((item) => {
    if (activeCat !== "all" && item.hubCat !== activeCat) return false;
    if (!q) return true;
    return (
      String(item.name || "").toLowerCase().includes(q) ||
      String(item.id || "").toLowerCase().includes(q) ||
      String(item.description || "").toLowerCase().includes(q)
    );
  });

  emptyEl.hidden = filtered.length > 0;

  const frag = document.createDocumentFragment();
  for (const item of filtered) {
    const card = document.createElement("article");
    card.className = "theme-card";
    card.dataset.id = item.id;
    if (item.accentColor) card.style.setProperty("--card-accent", item.accentColor);

    const stage = document.createElement("div");
    stage.className = "card-stage";
    const canvas = document.createElement("canvas");
    canvas.className = "card-canvas";
    canvas.width = 340;
    canvas.height = 192;
    const badge = document.createElement("span");
    badge.className = "card-cat-badge";
    badge.textContent = CAT_META[item.hubCat] || item.category;
    stage.append(canvas, badge);
    stage.addEventListener("click", () => openModal(item));

    const body = document.createElement("div");
    body.className = "card-body";
    body.innerHTML = `
      <div class="card-head">
        <h3 class="card-title">${item.name}</h3>
        <span class="card-id">${item.id}</span>
      </div>
      <p class="card-desc">${item.description || ""}</p>
      <div class="card-actions">
        <button type="button" class="btn-card-primary" data-act="send">Gửi HUD</button>
        <button type="button" class="btn-card-ghost" data-act="preview">Xem thử</button>
        <button type="button" class="btn-card-ghost" data-act="copy">${item.isCustom ? "Copy JSON" : "Copy ID"}</button>
        ${item.isCustom ? '<button type="button" class="btn-del-custom" data-act="del">Xóa</button>' : ""}
      </div>
    `;

    body.querySelector('[data-act="send"]').addEventListener("click", async () => {
      const spec = await loadSpec(item);
      sendToHud(item, spec);
    });
    body.querySelector('[data-act="preview"]').addEventListener("click", () => openModal(item));
    body.querySelector('[data-act="copy"]').addEventListener("click", () => {
      copyText(item.isCustom && item.spec ? JSON.stringify(item.spec, null, 2) : item.id);
      showToast(item.isCustom ? `Đã chép JSON ${item.name}` : `Đã chép mã ${item.id}`);
    });
    const delBtn = body.querySelector('[data-act="del"]');
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        customThemes = customThemes.filter((c) => c.id !== item.id);
        specCache.delete(item.id);
        saveCustomThemes();
        rebuildCatalog();
        updateCategoryCounts();
        renderGrid();
        showToast(`Đã xóa nền ${item.name}`);
      });
    }

    card.append(stage, body);
    frag.appendChild(card);

    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
    cardRegistry.set(item.id, { item, canvas, ctx, unmount: null, loading: false, spec: null });
    cardObserver.observe(card);
  }
  gridEl.appendChild(frag);
}

async function openModal(item) {
  for (const reg of cardRegistry.values()) { if (reg.unmount) reg.unmount.pause?.(); }
  modalActiveItem = item;
  modalCat.textContent = `${CAT_META[item.hubCat]} · ${item.id}`;
  modalTitle.textContent = item.name;
  modalEl.hidden = false;
  document.body.style.overflow = "hidden";
  // Pause background grid cards so fullscreen modal hits full 144Hz!
  for (const reg of cardRegistry.values()) reg.unmount?.pause?.();

  if (modalUnmount) { try { modalUnmount(); } catch {} modalUnmount = null; }
  const spec = await loadSpec(item);
  modalCanvas.width = Math.round(window.innerWidth * Math.min(window.devicePixelRatio || 1, 1.25));
  modalCanvas.height = Math.round(window.innerHeight * Math.min(window.devicePixelRatio || 1, 1.25));
  modalUnmount = mountDeclarativeTheme(modalCanvas, modalCtx, spec, { dim: 10, speed: 1 });
}

function closeModal() {
  for (const reg of cardRegistry.values()) {
    if (reg.unmount && reg.canvas.isConnected) {
      const r = reg.canvas.getBoundingClientRect();
      if (r.bottom > -80 && r.top < window.innerHeight + 80) reg.unmount.resume?.();
    }
  }
  if (modalUnmount) { try { modalUnmount(); } catch {} modalUnmount = null; }
  modalEl.hidden = true;
  document.body.style.overflow = "";
  modalActiveItem = null;
}

modalCloseBtn.addEventListener("click", closeModal);
modalSendBtn.addEventListener("click", async () => {
  if (!modalActiveItem) return;
  const spec = await loadSpec(modalActiveItem);
  sendToHud(modalActiveItem, spec);
});
modalCopyBtn.addEventListener("click", () => {
  if (!modalActiveItem) return;
  copyText(modalActiveItem.id);
  showToast(`Đã chép mã ${modalActiveItem.id}`);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!modalEl.hidden) closeModal(); if (studioModal && !studioModal.hidden) closeStudioModal(); }
});

catTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    catTabs.forEach((b) => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    activeCat = btn.dataset.cat;
    renderGrid();
  });
});

searchIn.addEventListener("input", () => {
  searchTerm = searchIn.value;
  renderGrid();
});

async function init() {
  const res = await fetch("./catalog.json");
  const raw = await res.json();
  const list = Array.isArray(raw) ? raw : (raw.themes || []);
  officialCatalog = list.map((item) => ({ ...item, hubCat: mapHubCategory(item) }));
  loadCustomThemes();
  rebuildCatalog();
  updateCategoryCounts();

  renderGrid();

  // Fast preload ONLY first 8 visible cards so Loading Screen finishes cleanly with zero lag!
  const firstBatch = catalog.slice(0, 8);
  let loaded = 0;
  const total = Math.max(1, firstBatch.length);
  const finishLoader = () => loaderEl.classList.add("done");
  const safety = setTimeout(finishLoader, 2400);

  await Promise.allSettled(firstBatch.map(async (item) => {
    try {
      const spec = await loadSpec(item);
      const reg = cardRegistry.get(item.id);
      if (reg && !reg.unmount && reg.canvas.isConnected) {
        reg.spec = spec;
        reg.unmount = mountDeclarativeTheme(reg.canvas, reg.ctx, spec, {
          dim: 8, speed: 1, width: 340, height: 192
        });
      }
    } catch {}
    loaded++;
    loaderFill.style.width = Math.round((loaded / total) * 100) + "%";
    loaderCount.textContent = `${loaded} / ${total}`;
  }));

  clearTimeout(safety);
  setTimeout(finishLoader, 160);
}


function updateCategoryCounts() {
  const counts = { all: catalog.length, nature: 0, chill: 0, cosmic: 0, spider: 0, custom: 0 };
  for (const t of catalog) counts[t.hubCat] = (counts[t.hubCat] || 0) + 1;
  for (const [k, v] of Object.entries(counts)) {
    const el = document.querySelector(`[data-cnt="${k}"]`);
    if (el) el.textContent = String(v);
  }
}

// ============================================================================
// WEB HUB STUDIO: CUSTOM THEME BUILDER & LOCALSTORAGE (v1.9.1)
// ============================================================================
function hexToRgbStr(hex) {
  const clean = String(hex || "#38bdf8").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return "56, 189, 248";
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function sanitizeCustomId(raw) {
  const s = String(raw || "").toUpperCase().replace(/[^A-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return s || ("CUSTOM-" + Date.now().toString(36).toUpperCase().slice(-5));
}

function loadCustomThemes() {
  try {
    const arr = JSON.parse(localStorage.getItem(CUSTOM_STORAGE_KEY) || "[]");
    if (!Array.isArray(arr)) { customThemes = []; return; }
    customThemes = arr.filter((s) => s && s.id).map((spec) => {
      specCache.set(spec.id, spec);
      return {
        id: spec.id,
        name: spec.name || spec.id,
        origin: spec.origin || "Web Hub Studio",
        category: "custom",
        hubCat: "custom",
        accentColor: spec.accentColor || "#38bdf8",
        accentRgb: spec.accentRgb || hexToRgbStr(spec.accentColor),
        description: spec.description || "Nền tùy chỉnh tạo từ Web Hub Studio.",
        isCustom: true,
        spec
      };
    });
  } catch { customThemes = []; }
}

function saveCustomThemes() {
  try {
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customThemes.map((c) => c.spec)));
  } catch {}
}

function rebuildCatalog() {
  const customIds = new Set(customThemes.map((c) => c.id));
  catalog = [...customThemes, ...officialCatalog.filter((t) => !customIds.has(t.id))];
}

function buildPresetLayers(preset, rgb) {
  switch (preset) {
    case "rain":
      return [
        { type: "rain", count: 84, slant: 0.14, colors: [`rgba(${rgb}, 0.45)`, "rgba(186, 230, 253, 0.35)"] },
        { type: "sparks", count: 22, rgb }
      ];
    case "petals":
      return [
        { type: "petals", count: 44, colors: [`rgba(${rgb}, 0.78)`, "rgba(255, 228, 235, 0.66)"] }
      ];
    case "fireflies":
      return [
        { type: "fireflies", count: 46, rgb, minR: 1.5, maxR: 3.6 }
      ];
    case "portal":
      return [
        { type: "hex", rgb, alpha: 0.14, speed: 1.1 },
        { type: "portal", x: 0.82, y: 0.48, rFrac: 0.10, c1: `rgba(${rgb}, 0.50)`, c2: "rgba(59, 130, 246, 0.36)" },
        { type: "sparks", count: 28, rgb, speedMult: 1.3 }
      ];
    case "lightning":
      return [
        { type: "lightning", chance: 0.42, outerColor: `rgba(${rgb}, 0.56)`, coreColor: "rgba(254, 249, 195, 0.92)" },
        { type: "sparks", count: 30, rgb, speedMult: 1.5 }
      ];
    case "stars":
      return [
        { type: "stars", count: 120, rgb },
        { type: "sparks", count: 18, rgb, minR: 0.8, maxR: 1.8 }
      ];
    case "waves":
      return [
        { type: "waves", rgb, count: 4, speed: 0.9 },
        { type: "sparks", count: 20, rgb }
      ];
    default:
      return [
        { type: "web", x: 0.86, y: 0.18, radius: 0.64, spokes: 14, rings: 6, stroke: `rgba(${rgb}, 0.24)`, pulseSpeed: 0.04, pulseColor: `rgba(${rgb}, 0.56)` },
        { type: "corners", color: `rgba(${rgb}, 0.36)` },
        { type: "sparks", count: 32, rgb }
      ];
  }
}

const studioModal = document.getElementById("studio-modal");
const openStudioBtn = document.getElementById("open-studio-btn");
const studioCloseBtn = document.getElementById("studio-close-btn");
const studioCanvas = document.getElementById("studio-canvas");
const studioCtx = studioCanvas ? studioCanvas.getContext("2d", { alpha: false, desynchronized: true }) : null;
const stName = document.getElementById("st-name");
const stId = document.getElementById("st-id");
const stColor = document.getElementById("st-color");
const stHex = document.getElementById("st-hex");
const stPreset = document.getElementById("st-preset");
const stDesc = document.getElementById("st-desc");
const stJson = document.getElementById("st-json");
let studioUnmount = null;
let studioJsonOverride = null;

function buildStudioSpecFromForm() {
  const hex = /^#[0-9a-f]{3,6}$/i.test((stHex.value || "").trim()) ? stHex.value.trim() : (stColor.value || "#38bdf8");
  const rgb = hexToRgbStr(hex);
  const id = sanitizeCustomId(stId.value || stName.value);
  return {
    id,
    name: (stName.value || "").trim() || "Custom Theme",
    origin: "Web Hub Studio",
    category: "custom",
    accentColor: hex,
    accentRgb: rgb,
    secondaryColor: "#0f172a",
    description: (stDesc.value || "").trim() || "Nền tùy chỉnh tạo trực tiếp từ N.E.X.U.S. Web Hub Studio.",
    bg: ["#05070d", "#090f1d", "#04060b"],
    blooms: [
      { x: 0.84, y: 0.24, r: 0.46, color: `rgba(${rgb}, 0.24)` },
      { x: 0.16, y: 0.78, r: 0.42, color: `rgba(${rgb}, 0.16)`, px: -0.7, py: -0.7 }
    ],
    vignetteRgb: rgb,
    layers: buildPresetLayers(stPreset.value, rgb)
  };
}

function getActiveStudioSpec() {
  return studioJsonOverride || buildStudioSpecFromForm();
}

function refreshStudioPreview() {
  if (!studioCanvas || !studioCtx) return;
  const spec = getActiveStudioSpec();
  if (stJson) stJson.value = JSON.stringify(spec, null, 2);
  if (studioUnmount) { try { studioUnmount(); } catch {} studioUnmount = null; }
  studioUnmount = mountDeclarativeTheme(studioCanvas, studioCtx, spec, {
    dim: 6, speed: 1, preview: true, width: 420, height: 240
  });
}

function openStudioModal() {
  if (!studioModal) return;
  for (const reg of cardRegistry.values()) { if (reg.unmount) reg.unmount.pause?.(); }
  studioJsonOverride = null;
  studioModal.hidden = false;
  refreshStudioPreview();
}

function closeStudioModal() {
  if (!studioModal) return;
  studioModal.hidden = true;
  if (studioUnmount) { try { studioUnmount(); } catch {} studioUnmount = null; }
  for (const reg of cardRegistry.values()) {
    if (reg.unmount && reg.canvas.isConnected) {
      const r = reg.canvas.getBoundingClientRect();
      if (r.bottom > -80 && r.top < window.innerHeight + 80) reg.unmount.resume?.();
    }
  }
}

function saveStudioTheme(andPush) {
  const spec = getActiveStudioSpec();
  spec.id = sanitizeCustomId(spec.id);
  spec.accentRgb = spec.accentRgb || hexToRgbStr(spec.accentColor);
  const entry = {
    id: spec.id,
    name: spec.name || spec.id,
    origin: spec.origin || "Web Hub Studio",
    category: "custom",
    hubCat: "custom",
    accentColor: spec.accentColor || "#38bdf8",
    accentRgb: spec.accentRgb,
    description: spec.description || "Nền tùy chỉnh tạo từ Web Hub Studio.",
    isCustom: true,
    spec
  };
  specCache.set(spec.id, spec);
  customThemes = [entry, ...customThemes.filter((c) => c.id !== spec.id)];
  saveCustomThemes();
  rebuildCatalog();
  updateCategoryCounts();
  activeCat = "custom";
  document.querySelectorAll(".cat-tab").forEach((b) => {
    const on = b.dataset.cat === "custom";
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
  });
  renderGrid();
  closeStudioModal();
  if (andPush) sendToHud(entry, spec);
  else showToast(`Đã lưu ${entry.name} vào mục Của tôi!`);
}

if (openStudioBtn) openStudioBtn.addEventListener("click", openStudioModal);
if (studioCloseBtn) studioCloseBtn.addEventListener("click", closeStudioModal);
if (studioModal) {
  studioModal.addEventListener("click", (e) => { if (e.target === studioModal) closeStudioModal(); });
}
document.querySelectorAll(".studio-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".studio-tab").forEach((b) => b.classList.toggle("active", b === btn));
    document.getElementById("studio-pane-form").classList.toggle("active", btn.dataset.stab === "form");
    document.getElementById("studio-pane-json").classList.toggle("active", btn.dataset.stab === "json");
  });
});
if (stColor) stColor.addEventListener("input", () => { stHex.value = stColor.value; studioJsonOverride = null; refreshStudioPreview(); });
if (stHex) stHex.addEventListener("input", () => {
  if (/^#[0-9a-f]{6}$/i.test(stHex.value.trim())) stColor.value = stHex.value.trim();
  studioJsonOverride = null; refreshStudioPreview();
});
[stName, stId, stPreset, stDesc].forEach((el) => {
  if (el) el.addEventListener("input", () => { studioJsonOverride = null; refreshStudioPreview(); });
});
const stApplyJson = document.getElementById("st-apply-json");
if (stApplyJson) stApplyJson.addEventListener("click", () => {
  try {
    const parsed = JSON.parse(stJson.value);
    if (!parsed || typeof parsed !== "object") throw new Error("JSON không hợp lệ");
    studioJsonOverride = parsed;
    refreshStudioPreview();
    showToast("Đã nạp JSON vào khung xem thử!");
  } catch (err) {
    showToast("JSON lỗi cú pháp: " + err.message);
  }
});
const stCopyJson = document.getElementById("st-copy-json");
if (stCopyJson) stCopyJson.addEventListener("click", () => {
  copyText(stJson.value);
  showToast("Đã chép mã JSON!");
});
const stSaveBtn = document.getElementById("st-save-btn");
if (stSaveBtn) stSaveBtn.addEventListener("click", () => saveStudioTheme(false));
const stPushBtn = document.getElementById("st-push-btn");
if (stPushBtn) stPushBtn.addEventListener("click", () => saveStudioTheme(true));
init();
