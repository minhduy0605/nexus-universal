import { mountDeclarativeTheme } from "./theme-engine.js";

// E.V. Universal AI HUD Web Hub v11.3 — Hover-to-Play Live Preview, Custom Studio & HUD Bridge

const CUSTOM_STORAGE_KEY = "ev_hub_custom_themes_v1";
const SAFE_ID_RE = /^[A-Z0-9_-]{2,40}$/;

const gridEl = document.getElementById("themes-grid");
const searchInput = document.getElementById("search-input");
const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
const toastEl = document.getElementById("toast");

const btnOpenImporter = document.getElementById("btn-open-importer");
const hudBridgeBadge = document.getElementById("hud-bridge-badge");

const modalEl = document.getElementById("preview-modal");
const modalCanvas = document.getElementById("modal-canvas");
const modalCtx = modalCanvas.getContext("2d", { alpha: false });
const modalAccentDot = document.getElementById("modal-accent-dot");
const modalTitle = document.getElementById("modal-title");
const modalId = document.getElementById("modal-id");
const modalDesc = document.getElementById("modal-desc");
const modalDim = document.getElementById("modal-dim");
const modalDimVal = document.getElementById("modal-dim-val");
const modalPushBtn = document.getElementById("modal-push-btn");
const modalCopyBtn = document.getElementById("modal-copy-btn");
const modalJsonBtn = document.getElementById("modal-json-btn");
const modalCloseBtn = document.getElementById("modal-close-btn");

const impModal = document.getElementById("importer-modal");
const impCloseBtn = document.getElementById("imp-close-btn");
const impTabs = Array.from(document.querySelectorAll(".imp-tab"));
const impPaneForm = document.getElementById("imp-pane-form");
const impPaneJson = document.getElementById("imp-pane-json");
const impName = document.getElementById("imp-name");
const impId = document.getElementById("imp-id");
const impCat = document.getElementById("imp-cat");
const impColor = document.getElementById("imp-color");
const impColorHex = document.getElementById("imp-color-hex");
const impBg0 = document.getElementById("imp-bg0");
const impBg2 = document.getElementById("imp-bg2");
const impBg1 = document.getElementById("imp-bg1");
const impPreset = document.getElementById("imp-preset");
const impDesc = document.getElementById("imp-desc");
const impDropzone = document.getElementById("imp-dropzone");
const impFileInput = document.getElementById("imp-file-input");
const impLoadSampleBtn = document.getElementById("imp-load-sample-btn");
const impJsonText = document.getElementById("imp-json-text");
const impStatus = document.getElementById("imp-status");
const impPreviewCanvas = document.getElementById("imp-preview-canvas");
const impPreviewCtx = impPreviewCanvas.getContext("2d", { alpha: false });
const impSaveBtn = document.getElementById("imp-save-btn");
const impPushBtn = document.getElementById("imp-push-btn");
const impCopyCodeBtn = document.getElementById("imp-copy-code-btn");
const impDownloadBtn = document.getElementById("imp-download-btn");
const impCatalogBtn = document.getElementById("imp-catalog-btn");

const CATEGORY_LABEL = {
  suit: "Suit",
  skill: "Skill",
  art: "Art Live",
  custom: "Của tôi"
};

let catalogThemes = [];
let customThemes = [];
let allThemes = [];
let activeCategory = "all";
let searchQuery = "";
let toastTimer = null;

let hudBridgeReady = false;
const pushWaiters = new Map();

const moduleCache = new Map();
const customSpecsMap = new Map();
const cardState = new Map();
let modalUnmount = null;
let modalTheme = null;
let impUnmount = null;
let impOpen = false;
let impEditingJson = false;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}

async function copyText(text, successMsg, btn) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const tmp = document.createElement("textarea");
    tmp.value = text;
    tmp.setAttribute("readonly", "");
    tmp.style.position = "fixed";
    tmp.style.opacity = "0";
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand("copy");
    tmp.remove();
  }
  if (successMsg) showToast(successMsg);
  if (btn) {
    const orig = btn.textContent;
    btn.textContent = "✓ Đã chép";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = orig;
      btn.classList.remove("copied");
    }, 1500);
  }
}

function encodeEvJsonCode(spec) {
  const json = JSON.stringify(spec);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return "EVJSON:" + btoa(bin);
}

function hexToRgbString(hex) {
  const clean = String(hex || "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `${r}, ${g}, ${b}`;
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return "0, 229, 255";
}

function sanitizeId(raw, fallback = "CUSTOM-THEME") {
  const cleaned = String(raw || fallback)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return SAFE_ID_RE.test(cleaned) ? cleaned : fallback;
}

function normalizeThemeSpec(raw, fallbackId) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.layers) || raw.layers.length === 0) {
    throw new Error("Đặc tả JSON phải là object có mảng 'layers' không rỗng.");
  }
  const id = sanitizeId(raw.id || fallbackId, "CUSTOM-" + Date.now().toString(36).toUpperCase().slice(0, 6));
  const accentColor = /^#[0-9a-f]{3,8}$/i.test(String(raw.accentColor || "").trim()) ? String(raw.accentColor).trim() : "#00e5ff";
  const accentRgb = String(raw.accentRgb || hexToRgbString(accentColor));
  const secondaryColor = String(raw.secondaryColor || "#3b82f6");
  const bg = Array.isArray(raw.bg) && raw.bg.length >= 2
    ? raw.bg.slice(0, 3).map(String)
    : ["#030713", "#040a18", "#071024"];

  return {
    id,
    name: String(raw.name || id).trim() || id,
    origin: String(raw.origin || "Web Hub Studio").trim() || "Web Hub Studio",
    category: ["suit", "skill", "art", "custom"].includes(raw.category) ? raw.category : "custom",
    accentColor,
    accentRgb,
    secondaryColor,
    description: String(raw.description || "Nền tùy chỉnh nạp từ Web Hub Studio."),
    bg,
    blooms: Array.isArray(raw.blooms) ? raw.blooms : [
      { x: 0.85, y: 0.22, r: 0.44, color: `rgba(${accentRgb}, 0.22)` },
      { x: 0.15, y: 0.78, r: 0.40, color: `rgba(${accentRgb}, 0.16)`, px: -0.8, py: -0.8 }
    ],
    vignetteRgb: String(raw.vignetteRgb || accentRgb),
    vignetteAlpha: raw.vignetteAlpha ?? 0.12,
    layers: raw.layers
  };
}

// =========================================================================
// CUSTOM THEMES STORAGE (localStorage on Web Hub)
// =========================================================================
function loadCustomThemesFromStorage() {
  try {
    const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = [];
    customSpecsMap.clear();
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        try {
          const spec = normalizeThemeSpec(item);
          customSpecsMap.set(spec.id, spec);
          list.push({ ...spec, isCustom: true, file: null });
        } catch {}
      }
    }
    customThemes = list;
  } catch {
    customThemes = [];
    customSpecsMap.clear();
  }
}

function saveCustomThemesToStorage() {
  const specs = customThemes.map((t) => customSpecsMap.get(t.id) || t);
  try {
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(specs));
  } catch (err) {
    showToast("Không thể lưu vào trình duyệt: " + err.message);
  }
}

function rebuildAllThemes() {
  const customIds = new Set(customThemes.map((t) => t.id));
  const official = catalogThemes.filter((t) => !customIds.has(t.id));
  allThemes = [...customThemes, ...official];

  document.getElementById("count-all").textContent = String(allThemes.length);
  document.getElementById("count-suit").textContent = String(allThemes.filter((t) => t.category === "suit").length);
  document.getElementById("count-skill").textContent = String(allThemes.filter((t) => t.category === "skill").length);
  document.getElementById("count-art").textContent = String(allThemes.filter((t) => t.category === "art").length);
  const ch = document.getElementById("count-hero"); if (ch) ch.textContent = String(allThemes.filter((t) => t.category === "hero").length);
  const cl = document.getElementById("count-lifestyle"); if (cl) cl.textContent = String(allThemes.filter((t) => t.category === "lifestyle").length);
  document.getElementById("count-custom").textContent = String(customThemes.length);
}

// =========================================================================
// TAMPERMONKEY HUD BRIDGE (Same-origin postMessage sync)
// =========================================================================
function updateBridgeVisibility() {
  hudBridgeBadge.hidden = !hudBridgeReady;
  if (impPushBtn) impPushBtn.hidden = !hudBridgeReady;
  if (modalPushBtn && modalTheme) modalPushBtn.hidden = !hudBridgeReady;
  for (const entry of cardState.values()) {
    if (entry.btnPush) entry.btnPush.hidden = !hudBridgeReady;
  }
}

window.addEventListener("message", (e) => {
  if (e.source !== window || e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
  if (e.data.type === "EV_HUD_PONG") {
    hudBridgeReady = true;
    if (e.data.version) hudBridgeBadge.textContent = `● HUD v${e.data.version} đã kết nối`;
    updateBridgeVisibility();
  } else if (e.data.type === "EV_HUD_PUSH_OK") {
    const req = pushWaiters.get(e.data.reqId);
    if (req) {
      pushWaiters.delete(e.data.reqId);
      req.resolve(e.data);
    }
  } else if (e.data.type === "EV_HUD_PUSH_ERR") {
    const req = pushWaiters.get(e.data.reqId);
    if (req) {
      pushWaiters.delete(e.data.reqId);
      req.reject(new Error(e.data.error || "HUD từ chối nền"));
    }
  }
});

function pingHudBridge() {
  try {
    window.postMessage({ type: "EV_HUB_PING" }, location.origin);
  } catch {}
}

async function pushThemeToHud(themeOrSpec, btn) {
  let spec = themeOrSpec;
  if (!Array.isArray(spec?.layers)) {
    spec = await loadThemeModule(themeOrSpec);
  }
  spec = normalizeThemeSpec(spec);

  const reqId = "push_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
  const promise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pushWaiters.delete(reqId);
      reject(new Error("HUD không phản hồi — hãy copy Mã hoặc ID để nạp thủ công."));
    }, 3000);
    pushWaiters.set(reqId, {
      resolve: (d) => { clearTimeout(timer); resolve(d); },
      reject: (err) => { clearTimeout(timer); reject(err); }
    });
  });

  window.postMessage({ type: "EV_HUB_PUSH_THEME", reqId, spec }, location.origin);
  try {
    await promise;
    showToast(`✓ Đã gửi "${spec.name}" vào danh sách tải của HUD!`);
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = "✓ Đã gửi HUD";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove("copied");
      }, 1700);
    }
  } catch (err) {
    showToast(err.message);
  }
}

// =========================================================================
// CONCURRENCY-LIMITED MODULE LOADER & CARD PREVIEW LIFECYCLE
// =========================================================================
const MAX_CONCURRENT_IMPORTS = 2;
let activeImports = 0;
const importQueue = [];

function pumpImportQueue() {
  while (activeImports < MAX_CONCURRENT_IMPORTS && importQueue.length > 0) {
    const job = importQueue.shift();
    activeImports++;
    fetch(`./${job.file}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((spec) => {
        activeImports--;
        job.resolve(spec);
        pumpImportQueue();
      })
      .catch((err) => {
        activeImports--;
        moduleCache.delete(job.id);
        job.reject(err);
        pumpImportQueue();
      });
  }
}

function loadThemeModule(theme) {
  if (customSpecsMap.has(theme.id)) {
    return Promise.resolve(customSpecsMap.get(theme.id));
  }
  if (theme.isCustom) {
    return Promise.reject(new Error("Không tìm thấy dữ liệu nền tùy chỉnh."));
  }
  if (!moduleCache.has(theme.id)) {
    const p = new Promise((resolve, reject) => {
      importQueue.push({ id: theme.id, file: theme.file, resolve, reject });
      pumpImportQueue();
    }).catch((err) => {
      moduleCache.delete(theme.id);
      throw err;
    });
    moduleCache.set(theme.id, p);
  }
  return moduleCache.get(theme.id);
}

async function mountCardPreview(entry) {
  if (!entry || entry.unmount || !entry.visible || modalTheme || impOpen || document.hidden) return;
  entry.mounting = true;
  try {
    const spec = await loadThemeModule(entry.theme);
    if (!entry.visible || modalTheme || impOpen || document.hidden || entry.unmount || !entry.card.isConnected) {
      entry.mounting = false;
      return;
    }
    // Hover-to-Play: draw 1 static snapshot by default (0% idle CPU), animate 60fps only while hovered
    entry.unmount = mountDeclarativeTheme(entry.canvas, entry.ctx, spec, {
      preview: true,
      dim: 0,
      speed: 1,
      paused: !entry.hovered
    });
  } catch (err) {
    console.warn("Preview load error:", entry.theme.id, err);
  }
  entry.mounting = false;
}

function unmountCardPreview(entry) {
  if (!entry) return;
  entry.hovered = false;
  if (entry.unmount) {
    try { entry.unmount(); } catch {}
    entry.unmount = null;
  }
}

function pauseAllCardPreviews() {
  for (const entry of cardState.values()) {
    if (entry.unmount) entry.unmount.pause?.();
  }
}

function resumeVisibleCardPreviews() {
  if (modalTheme || impOpen || document.hidden) return;
  for (const entry of cardState.values()) {
    if (!entry.visible || !entry.card.isConnected) continue;
    if (!entry.unmount && !entry.mounting) mountCardPreview(entry);
    else if (entry.unmount && entry.hovered) entry.unmount.resume?.();
  }
}

const cardObserver = new IntersectionObserver(
  (entries) => {
    for (const io of entries) {
      const id = io.target.dataset.themeId;
      const entry = cardState.get(id);
      if (!entry) continue;
      entry.visible = io.isIntersecting;
      if (io.isIntersecting) {
        if (!entry.unmount) {
          mountCardPreview(entry);
        } else if (entry.hovered && !modalTheme && !impOpen && !document.hidden) {
          entry.unmount.resume?.();
        }
      } else {
        unmountCardPreview(entry);
      }
    }
  },
  { rootMargin: "120px 0px" }
);

function buildCardElement(theme) {
  const card = document.createElement("article");
  card.className = "theme-card";
  card.dataset.themeId = theme.id;
  card.style.setProperty("--card-hex", theme.accentColor);
  card.style.setProperty("--card-rgb", theme.accentRgb);

  const stage = document.createElement("div");
  stage.className = "card-stage";

  const canvas = document.createElement("canvas");
  canvas.className = "card-canvas";
  const ctx = canvas.getContext("2d", { alpha: false });

  const stageTop = document.createElement("div");
  stageTop.className = "card-stage-top";

  const catPill = document.createElement("span");
  catPill.className = "cat-pill";
  catPill.textContent = theme.isCustom ? "Của tôi" : (CATEGORY_LABEL[theme.category] || theme.category);

  const hint = document.createElement("span");
  hint.className = "card-stage-hint";
  hint.textContent = "Bấm để xem toàn màn hình";

  stageTop.append(catPill, hint);
  stage.append(canvas, stageTop);

  const body = document.createElement("div");
  body.className = "card-body";

  const head = document.createElement("div");
  head.className = "card-head";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = theme.name;

  const origin = document.createElement("span");
  origin.className = "card-origin";
  origin.textContent = theme.origin;
  head.append(title, origin);

  const idRow = document.createElement("div");
  idRow.className = "id-row";
  const idBadge = document.createElement("code");
  idBadge.className = "id-badge";
  idBadge.textContent = theme.id;
  idRow.appendChild(idBadge);

  const desc = document.createElement("p");
  desc.className = "card-desc";
  desc.textContent = theme.description;

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const btnCopy = document.createElement("button");
  btnCopy.className = "btn-copy";
  btnCopy.type = "button";
  btnCopy.textContent = theme.isCustom ? "📋 Copy Mã" : "📋 Copy ID";
  btnCopy.addEventListener("click", (e) => {
    e.stopPropagation();
    if (theme.isCustom) {
      const spec = customSpecsMap.get(theme.id);
      if (spec) copyText(encodeEvJsonCode(spec), `Đã chép Mã nạp HUD cho "${theme.name}"!`, btnCopy);
    } else {
      copyText(theme.id, `Đã sao chép ID: ${theme.id}`, btnCopy);
    }
  });

  const btnPreview = document.createElement("button");
  btnPreview.className = "btn-preview";
  btnPreview.type = "button";
  btnPreview.textContent = "⛶ Xem thử";
  btnPreview.addEventListener("click", (e) => {
    e.stopPropagation();
    openModal(theme);
  });

  const btnPush = document.createElement("button");
  btnPush.className = "btn-push";
  btnPush.type = "button";
  btnPush.textContent = "⚡ Gửi HUD";
  btnPush.hidden = !hudBridgeReady;
  btnPush.addEventListener("click", (e) => {
    e.stopPropagation();
    pushThemeToHud(theme, btnPush);
  });

  actions.append(btnCopy, btnPreview, btnPush);

  if (theme.isCustom) {
    const btnDel = document.createElement("button");
    btnDel.className = "btn-del-custom";
    btnDel.type = "button";
    btnDel.title = "Xóa nền tùy chỉnh khỏi Web Hub";
    btnDel.textContent = "🗑";
    btnDel.addEventListener("click", (e) => {
      e.stopPropagation();
      customThemes = customThemes.filter((t) => t.id !== theme.id);
      customSpecsMap.delete(theme.id);
      moduleCache.delete(theme.id);
      saveCustomThemesToStorage();
      rebuildAllThemes();
      renderFilteredGrid();
      showToast(`Đã xóa nền "${theme.name}" khỏi Web Hub.`);
    });
    actions.append(btnDel);
  }

  stage.addEventListener("click", () => openModal(theme));

  body.append(head, idRow, desc, actions);
  card.append(stage, body);

  const entry = { card, canvas, ctx, theme, btnPush, unmount: null, mounting: false, visible: false, hovered: false };
  card.addEventListener("mouseenter", () => {
    entry.hovered = true;
    if (modalTheme || impOpen || document.hidden) return;
    if (entry.unmount) entry.unmount.resume?.();
    else if (entry.visible && !entry.mounting) mountCardPreview(entry);
  });
  card.addEventListener("mouseleave", () => {
    entry.hovered = false;
    entry.unmount?.pause?.();
  });
  cardState.set(theme.id, entry);
  return entry;
}

function clearGrid() {
  for (const entry of cardState.values()) {
    cardObserver.unobserve(entry.card);
    unmountCardPreview(entry);
  }
  cardState.clear();
  gridEl.replaceChildren();
}

function renderFilteredGrid() {
  clearGrid();
  const q = searchQuery.trim().toLowerCase();
  const filtered = allThemes.filter((t) => {
    if (activeCategory === "custom") {
      if (!t.isCustom) return false;
    } else if (activeCategory !== "all" && t.category !== activeCategory) {
      return false;
    }
    if (!q) return true;
    return (
      t.id.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.origin.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q)
    );
  });

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = activeCategory === "custom"
      ? "Bạn chưa nạp nền tùy chỉnh nào. Hãy bấm nút \"+ Nạp / Tạo nền mới\" ở phía trên để thêm nền!"
      : "Không tìm thấy nền phù hợp với từ khóa của bạn.";
    gridEl.appendChild(empty);
    return;
  }

  for (const theme of filtered) {
    const entry = buildCardElement(theme);
    gridEl.appendChild(entry.card);
    cardObserver.observe(entry.card);
  }
}

// =========================================================================
// FULLSCREEN INTERACTIVE PREVIEW MODAL
// =========================================================================
async function openModal(theme) {
  modalTheme = theme;
  pauseAllCardPreviews();

  modalAccentDot.style.background = theme.accentColor;
  modalAccentDot.style.color = theme.accentColor;
  modalTitle.textContent = `${theme.name} (${theme.origin})`;
  modalId.textContent = theme.id;
  modalDesc.textContent = theme.description;
  modalDimVal.textContent = `${modalDim.value}%`;
  modalCopyBtn.textContent = theme.isCustom ? "📋 Copy Mã" : "📋 Copy ID";
  modalPushBtn.hidden = !hudBridgeReady;

  modalEl.hidden = false;
  document.body.style.overflow = "hidden";

  if (modalUnmount) {
    try { modalUnmount(); } catch {}
    modalUnmount = null;
  }

  try {
    const spec = await loadThemeModule(theme);
    if (!modalTheme || modalTheme.id !== theme.id) return;
    modalUnmount = mountDeclarativeTheme(modalCanvas, modalCtx, spec, {
      preview: false,
      dim: Number(modalDim.value) || 0,
      speed: 1
    });
  } catch (err) {
    showToast("Lỗi tải xem thử nền!");
    console.error(err);
  }
}

function closeModal() {
  if (!modalTheme) return;
  modalTheme = null;
  if (modalUnmount) {
    try { modalUnmount(); } catch {}
    modalUnmount = null;
  }
  modalEl.hidden = true;
  document.body.style.overflow = "";
  resumeVisibleCardPreviews();
}

let prevX = 0;
let prevY = 0;
modalEl.addEventListener("mousemove", (e) => {
  if (!modalUnmount) return;
  const dx = e.clientX - prevX;
  const dy = e.clientY - prevY;
  prevX = e.clientX;
  prevY = e.clientY;
  const vel = Math.hypot(dx, dy);
  const burst = vel > 26 ? Math.min(1, vel * 0.012) : 0;
  const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
  const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  modalUnmount.setPointer?.(nx, ny, burst);
}, { passive: true });

modalDim.addEventListener("input", () => {
  const val = Number(modalDim.value) || 0;
  modalDimVal.textContent = `${val}%`;
  modalUnmount?.setConfig?.({ dim: val });
});

modalCopyBtn.addEventListener("click", () => {
  if (!modalTheme) return;
  if (modalTheme.isCustom) {
    const spec = customSpecsMap.get(modalTheme.id);
    if (spec) copyText(encodeEvJsonCode(spec), `Đã chép Mã nạp HUD cho "${modalTheme.name}"!`, modalCopyBtn);
  } else {
    copyText(modalTheme.id, `Đã sao chép ID: ${modalTheme.id}`, modalCopyBtn);
  }
});

modalJsonBtn.addEventListener("click", async () => {
  if (!modalTheme) return;
  try {
    const spec = await loadThemeModule(modalTheme);
    await copyText(JSON.stringify(spec, null, 2), `Đã chép JSON nền "${spec.name}"!`, modalJsonBtn);
  } catch {
    showToast("Không thể đọc JSON của nền này.");
  }
});

modalPushBtn.addEventListener("click", () => {
  if (modalTheme) pushThemeToHud(modalTheme, modalPushBtn);
});

modalCloseBtn.addEventListener("click", closeModal);

// =========================================================================
// WEB HUB STUDIO / CUSTOM THEME IMPORTER MODAL
// =========================================================================
function buildLayersForPreset(preset, accentRgb) {
  switch (preset) {
    case "portal-2099":
      return [
        { type: "hex", rgb: accentRgb, alpha: 0.16, speed: 1.2 },
        { type: "portal", x: 0.86, y: 0.48, rFrac: 0.08, c1: `rgba(${accentRgb}, 0.46)`, c2: "rgba(59, 130, 246, 0.38)" },
        { type: "sparks", count: 28, rgb: accentRgb, speedMult: 1.4 }
      ];
    case "neon-tokyo":
      return [
        { type: "skyline" },
        { type: "rain", count: 80, slant: 0.14, colors: [`rgba(${accentRgb}, 0.42)`, "rgba(34, 211, 238, 0.38)"] },
        { type: "sparks", count: 24, rgb: accentRgb }
      ];
    case "koi-zen":
      return [
        { type: "pondDecor" },
        { type: "koi", count: 5 },
        { type: "sparks", count: 20, rgb: accentRgb, minR: 0.8, maxR: 1.6 }
      ];
    case "fireflies-forest":
      return [
        { type: "forestTrunks" },
        { type: "fireflies", count: 44, rgb: accentRgb, minR: 1.5, maxR: 3.6 }
      ];
    case "sakura-dusk":
      return [
        { type: "sakuraBranch" },
        { type: "petals", count: 44, colors: [`rgba(${accentRgb}, 0.72)`, "rgba(253, 164, 175, 0.62)"] }
      ];
    case "venom-lightning":
      return [
        { type: "coronaArcs" },
        { type: "lightning", chance: 0.42, outerColor: `rgba(${accentRgb}, 0.54)`, coreColor: "rgba(254, 240, 138, 0.92)" },
        { type: "sparks", count: 32, rgb: accentRgb, speedMult: 1.6 }
      ];
    case "star-voyage":
      return [
        { type: "stars", count: 120 },
        { type: "shoots", count: 3 },
        { type: "sparks", count: 22, rgb: accentRgb }
      ];
    case "cyber-web":
    default:
      return [
        { type: "web", x: 0.88, y: 0.16, radius: 0.64, spokes: 14, rings: 6, stroke: `rgba(${accentRgb}, 0.22)`, pulseSpeed: 0.04, pulseColor: `rgba(${accentRgb}, 0.52)` },
        { type: "corners", color: `rgba(${accentRgb}, 0.34)` },
        { type: "sparks", count: 36, rgb: accentRgb }
      ];
  }
}

function buildSpecFromForm() {
  const accentHex = /^#[0-9a-f]{3,8}$/i.test(impColorHex.value.trim()) ? impColorHex.value.trim() : impColor.value;
  const rgb = hexToRgbString(accentHex);
  const rawId = impId.value.trim() || impName.value.trim() || "MY-CUSTOM-THEME";
  const spec = {
    id: sanitizeId(rawId, "MY-CUSTOM-THEME"),
    name: impName.value.trim() || "My Custom Theme",
    origin: "Web Hub Studio",
    category: impCat.value || "custom",
    accentColor: accentHex,
    accentRgb: rgb,
    secondaryColor: "#38bdf8",
    description: impDesc.value.trim() || "Nền tùy chỉnh tạo trực tiếp từ Web Hub Studio.",
    bg: [impBg0.value || "#030713", impBg1.value || "#040a18", impBg2.value || "#071024"],
    vignetteRgb: rgb,
    vignetteAlpha: 0.12,
    blooms: [
      { x: 0.84, y: 0.24, r: 0.44, color: `rgba(${rgb}, 0.22)` },
      { x: 0.16, y: 0.78, r: 0.40, color: `rgba(${rgb}, 0.15)`, px: -0.8, py: -0.8 }
    ],
    layers: buildLayersForPreset(impPreset.value, rgb)
  };
  return spec;
}

function setImpStatus(msg, ok = false, err = false) {
  impStatus.textContent = msg;
  impStatus.classList.remove("ok", "err");
  if (ok) impStatus.classList.add("ok");
  if (err) impStatus.classList.add("err");
}

function mountImporterPreview(spec) {
  if (impUnmount) {
    try { impUnmount(); } catch {}
    impUnmount = null;
  }
  impUnmount = mountDeclarativeTheme(impPreviewCanvas, impPreviewCtx, spec, {
    preview: true,
    dim: 0,
    speed: 1
  });
}

function syncFormToJsonAndPreview() {
  const spec = buildSpecFromForm();
  impJsonText.value = JSON.stringify(spec, null, 2);
  impEditingJson = false;
  setImpStatus(`✓ Sẵn sàng: ${spec.name} (${spec.id}) — ${spec.layers.length} lớp đồ họa`, true);
  mountImporterPreview(spec);
  return spec;
}

function parseJsonEditorToPreview() {
  const spec = normalizeThemeSpec(JSON.parse(impJsonText.value));
  setImpStatus(`✓ JSON hợp lệ: ${spec.name} (${spec.id}) — ${spec.layers.length} lớp`, true);
  mountImporterPreview(spec);
  return spec;
}

function getCurrentStudioSpec() {
  if (impEditingJson || impPaneJson.classList.contains("active")) {
    return normalizeThemeSpec(JSON.parse(impJsonText.value));
  }
  return buildSpecFromForm();
}

function setImporterTab(tabName) {
  impTabs.forEach((b) => b.classList.toggle("active", b.dataset.impTab === tabName));
  impPaneForm.classList.toggle("active", tabName === "form");
  impPaneJson.classList.toggle("active", tabName === "json");
}

function openImporterModal() {
  impOpen = true;
  pauseAllCardPreviews();
  impPushBtn.hidden = !hudBridgeReady;
  impModal.hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => {
    try {
      if (!impJsonText.value.trim()) syncFormToJsonAndPreview();
      else parseJsonEditorToPreview();
    } catch {
      syncFormToJsonAndPreview();
    }
  });
}

function closeImporterModal() {
  if (!impOpen) return;
  impOpen = false;
  if (impUnmount) {
    try { impUnmount(); } catch {}
    impUnmount = null;
  }
  impModal.hidden = true;
  document.body.style.overflow = "";
  resumeVisibleCardPreviews();
}

function saveStudioThemeToHub() {
  const spec = getCurrentStudioSpec();
  const entry = { ...spec, isCustom: true, file: null };
  customSpecsMap.set(spec.id, spec);
  moduleCache.delete(spec.id);
  customThemes = [entry, ...customThemes.filter((t) => t.id !== spec.id)];
  saveCustomThemesToStorage();
  rebuildAllThemes();

  filterTabs.forEach((t) => t.classList.toggle("active", t.dataset.cat === "custom"));
  activeCategory = "custom";
  renderFilteredGrid();
  setImpStatus(`✓ Đã lưu "${spec.name}" (${spec.id}) vào mục Của tôi trên Web Hub!`, true);
  showToast(`Đã lưu nền "${spec.name}" vào Web Hub!`);
  return spec;
}

btnOpenImporter.addEventListener("click", openImporterModal);
impCloseBtn.addEventListener("click", closeImporterModal);
impModal.addEventListener("click", (e) => {
  if (e.target === impModal) closeImporterModal();
});
impTabs.forEach((tab) => tab.addEventListener("click", () => setImporterTab(tab.dataset.impTab)));

impColor.addEventListener("input", () => {
  impColorHex.value = impColor.value;
  syncFormToJsonAndPreview();
});
impColorHex.addEventListener("input", () => {
  if (/^#[0-9a-f]{6}$/i.test(impColorHex.value.trim())) impColor.value = impColorHex.value.trim();
  syncFormToJsonAndPreview();
});
[impName, impId, impCat, impBg0, impBg1, impBg2, impPreset, impDesc].forEach((node) => {
  node.addEventListener("input", syncFormToJsonAndPreview);
  node.addEventListener("change", syncFormToJsonAndPreview);
});

impJsonText.addEventListener("input", () => {
  impEditingJson = true;
  try {
    parseJsonEditorToPreview();
  } catch (err) {
    setImpStatus(`Lỗi JSON: ${err.message}`, false, true);
  }
});

impLoadSampleBtn.addEventListener("click", () => {
  syncFormToJsonAndPreview();
  setImporterTab("json");
});

async function handleJsonFile(file) {
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    const spec = normalizeThemeSpec(raw, file.name.replace(/\.json$/i, ""));
    impJsonText.value = JSON.stringify(spec, null, 2);
    impEditingJson = true;
    parseJsonEditorToPreview();
  } catch (err) {
    setImpStatus(`File JSON không hợp lệ: ${err.message}`, false, true);
  }
}

impDropzone.addEventListener("click", () => impFileInput.click());
impDropzone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); impFileInput.click(); }
});
impFileInput.addEventListener("change", (e) => {
  const f = e.target.files && e.target.files[0];
  impFileInput.value = "";
  handleJsonFile(f);
});
["dragenter", "dragover"].forEach((ev) => {
  impDropzone.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); impDropzone.classList.add("drag"); });
});
["dragleave", "drop"].forEach((ev) => {
  impDropzone.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); impDropzone.classList.remove("drag"); });
});
impDropzone.addEventListener("drop", (e) => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  handleJsonFile(f);
});

impSaveBtn.addEventListener("click", () => {
  try {
    saveStudioThemeToHub();
  } catch (err) {
    setImpStatus(`Lỗi: ${err.message}`, false, true);
  }
});

impPushBtn.addEventListener("click", async () => {
  try {
    const spec = saveStudioThemeToHub();
    await pushThemeToHud(spec, impPushBtn);
  } catch (err) {
    setImpStatus(`Lỗi: ${err.message}`, false, true);
  }
});

impCopyCodeBtn.addEventListener("click", () => {
  try {
    const spec = getCurrentStudioSpec();
    copyText(encodeEvJsonCode(spec), `Đã chép Mã nạp HUD cho "${spec.name}" — dán vào ô nhập ID trong HUD!`, impCopyCodeBtn);
  } catch (err) {
    setImpStatus(`Lỗi: ${err.message}`, false, true);
  }
});

impDownloadBtn.addEventListener("click", () => {
  try {
    const spec = getCurrentStudioSpec();
    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.id}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Đã tải xuống ${spec.id}.json!`);
  } catch (err) {
    setImpStatus(`Lỗi: ${err.message}`, false, true);
  }
});

impCatalogBtn.addEventListener("click", () => {
  try {
    const spec = getCurrentStudioSpec();
    const entry = {
      id: spec.id,
      name: spec.name,
      origin: spec.origin,
      category: spec.category === "custom" ? "art" : spec.category,
      accentColor: spec.accentColor,
      accentRgb: spec.accentRgb,
      secondaryColor: spec.secondaryColor,
      description: spec.description,
      file: `themes/${spec.id}.json`
    };
    copyText(JSON.stringify(entry, null, 2), `Đã chép mục catalog.json cho ${spec.id}!`, impCatalogBtn);
  } catch (err) {
    setImpStatus(`Lỗi: ${err.message}`, false, true);
  }
});

// =========================================================================
// GLOBAL FILTER, SEARCH & INIT
// =========================================================================
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (modalTheme) closeModal();
    else if (impOpen) closeImporterModal();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseAllCardPreviews();
    modalUnmount?.pause?.();
    impUnmount?.pause?.();
  } else {
    if (modalTheme) modalUnmount?.resume?.();
    else if (impOpen) impUnmount?.resume?.();
    else resumeVisibleCardPreviews();
  }
});

filterTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    filterTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    activeCategory = tab.dataset.cat || "all";
    renderFilteredGrid();
  });
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderFilteredGrid();
});

async function initHub() {
  loadCustomThemesFromStorage();
  pingHudBridge();
  setTimeout(pingHudBridge, 700);

  try {
    const res = await fetch("./catalog.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    catalogThemes = Array.isArray(data.themes) ? data.themes : [];
    rebuildAllThemes();
    renderFilteredGrid();
  } catch (err) {
    catalogThemes = [];
    rebuildAllThemes();
    if (customThemes.length > 0) {
      renderFilteredGrid();
    } else {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Không thể tải danh mục catalog.json. Vui lòng thử tải lại trang.";
      gridEl.appendChild(empty);
    }
    console.error("Failed to load catalog.json:", err);
  }
}

initHub();


// N.E.X.U.S. // Universal Extension 2-way bridge helper
window.applyThemeToNexusExtension = function(themeId, spec) {
  window.postMessage({ type: "NEXUS_HUB_APPLY_THEME", themeId, spec: spec || null }, "*");
};
