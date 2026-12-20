import { mountDeclarativeTheme } from "./theme-engine.js";

const CAT_META = {
  all: "Tất cả",
  nature: "Bốn mùa & Thiên nhiên",
  chill: "Đô thị & Đời sống",
  cosmic: "Vũ trụ & Khoa học",
  spider: "Spider-Verse"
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
  const path = item.file.startsWith("./") ? item.file : "./" + item.file;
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
        <button type="button" class="btn-card-ghost" data-act="copy">Copy ID</button>
      </div>
    `;

    body.querySelector('[data-act="send"]').addEventListener("click", async () => {
      const spec = await loadSpec(item);
      sendToHud(item, spec);
    });
    body.querySelector('[data-act="preview"]').addEventListener("click", () => openModal(item));
    body.querySelector('[data-act="copy"]').addEventListener("click", () => {
      copyText(item.id);
      showToast(`Đã chép mã ${item.id}`);
    });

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
  if (e.key === "Escape" && !modalEl.hidden) closeModal();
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
  catalog = list.map((item) => ({ ...item, hubCat: mapHubCategory(item) }));

  // Update exact category counts
  const counts = { all: catalog.length, nature: 0, chill: 0, cosmic: 0, spider: 0 };
  for (const t of catalog) counts[t.hubCat] = (counts[t.hubCat] || 0) + 1;
  for (const [k, v] of Object.entries(counts)) {
    const el = document.querySelector(`[data-cnt="${k}"]`);
    if (el) el.textContent = String(v);
  }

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

init();
