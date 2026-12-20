/* N.E.X.U.S. // Universal v1.4.0 - Native MV3 Browser Extension (Clean / E.V. / J.A.R.V.I.S. + 100% Original Intro & E.V. Engine) */
(function () {
  "use strict";

  // Never run in iframes or mount a second instance across Tampermonkey sandboxes
  if (window.top !== window.self) return;
  if (document.getElementById("ev-spidey-root") || document.documentElement.hasAttribute("data-ev-hud-mounted")) return;
  document.documentElement.setAttribute("data-ev-hud-mounted", "1");

  const SCRIPT_VERSION = "1.7.0";
  const HUB_BASE = "https://minhduy0605.github.io/nexus-universal/";
  const CATALOG_URL = HUB_BASE + "catalog.json";
  const SAFE_ID_RE = /^[A-Z0-9_-]{2,40}$/;

  const DEFAULT_ACCENT = {
    hex: "#00e5ff",
    rgb: "0, 229, 255",
    secondary: "#3b82f6"
  };

  try { localStorage.removeItem("ev_v11_downloaded_specs"); } catch {}
  const STORE_KEYS = {
    downloaded: "ev_v17_downloaded_specs",
    active: "ev_v11_active",
    glassAlpha: "ev_v112_glass_alpha",
    glassBlur: "ev_v112_glass_blur",
    dim: "ev_v11_dim",
    speed: "ev_v112_speed",
    sound: "ev_v112_sound",
    hideDisclaimer: "ev_v11_hide_disclaimer",
    autoIntro: "ev_v11_auto_intro",
    introVol: "ev_v11_intro_vol",
    lastIntroId: "ev_v11_last_intro_id",
    ownerName: "ev_v11_owner_name",
    ownerDevice: "ev_v11_owner_device",
    ownerLevel: "ev_v11_owner_level",
    optGlass: "ev_v114_opt_glass",
    optBorders: "ev_v114_opt_borders",
    optSeam: "ev_v114_opt_seam",
    optCodeGlass: "ev_v114_opt_code_glass",
    optSweeper: "ev_v114_opt_sweeper",
    hudMode: "ev_v12_hud_mode",
    cleanIntro: "ev_v12_clean_intro",
    bgBlur: "ev_v13_bg_blur",
    sidebarBlur: "ev_v18_sidebar_blur",
    optDockEffect: "ev_v13_opt_dock_effect",
    onboarded: "ev_v13_onboarded"
  };

  function storeGet(key, fallback) {
    try {
      if (typeof GM_getValue === "function") {
        const val = GM_getValue(key, undefined);
        if (val !== undefined) return val;
      }
    } catch {}
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      if (typeof fallback === "object" || typeof fallback === "boolean" || typeof fallback === "number") {
        return JSON.parse(raw);
      }
      return raw;
    } catch {
      return fallback;
    }
  }

  function storeSet(key, val) {
    try { if (typeof GM_setValue === "function") GM_setValue(key, val); } catch {}
    try { localStorage.setItem(key, typeof val === "string" ? val : JSON.stringify(val)); } catch {}
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ [key]: val }).catch(() => {});
      }
    } catch {}
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (Number.isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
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
      throw new Error("JSON nền thiếu mảng 'layers' hợp lệ");
    }
    const id = sanitizeId(raw.id || fallbackId, "CUSTOM-" + Date.now().toString(36).toUpperCase().slice(0, 6));
    return {
      id,
      name: String(raw.name || id).trim() || id,
      origin: String(raw.origin || "CUSTOM").trim() || "CUSTOM",
      category: String(raw.category || "custom"),
      accentColor: String(raw.accentColor || DEFAULT_ACCENT.hex),
      accentRgb: String(raw.accentRgb || DEFAULT_ACCENT.rgb),
      secondaryColor: String(raw.secondaryColor || DEFAULT_ACCENT.secondary),
      description: String(raw.description || "Nền tùy chỉnh nạp từ Web Hub."),
      bg: Array.isArray(raw.bg) && raw.bg.length >= 2 ? raw.bg : ["#030713", "#071024", "#040a18"],
      blooms: Array.isArray(raw.blooms) ? raw.blooms : [],
      vignetteRgb: raw.vignetteRgb || raw.accentRgb || DEFAULT_ACCENT.rgb,
      vignetteAlpha: raw.vignetteAlpha ?? 0.12,
      dockEffect: raw.dockEffect || null,
      bgImage: raw.bgImage ? String(raw.bgImage) : null,
      bgImageOpacity: typeof raw.bgImageOpacity === "number" ? raw.bgImageOpacity : undefined,
      bgImageScrim: typeof raw.bgImageScrim === "number" ? raw.bgImageScrim : undefined,
      layers: raw.layers
    };
  }

  // =========================================================================
  // WEB HUB <-> HUD BRIDGE (Runs bridge only on GitHub Pages Web Hub, zero UI)
  // =========================================================================
  const isOfficialHub = location.hostname === "minhduy0605.github.io" && (location.pathname.startsWith("/ev-universal-ai-hud") || location.pathname.startsWith("/nexus-universal"));
  const isLocalHub = (location.hostname === "127.0.0.1" || location.hostname === "localhost") &&
    Boolean(document.getElementById("importer-modal")) && Boolean(document.getElementById("themes-grid"));

  if (isOfficialHub || isLocalHub) {
    if (!window.__evHubBridgeMounted) {
      window.__evHubBridgeMounted = true;
      window.addEventListener("message", (e) => {
        if (e.source !== window || e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
        if (e.data.type === "EV_HUB_PING") {
          window.postMessage({ type: "EV_HUD_PONG", version: SCRIPT_VERSION }, location.origin);
        } else if (e.data.type === "EV_HUB_PUSH_THEME") {
          try {
            const spec = normalizeThemeSpec(e.data.spec);
            const finishPush = (curList) => {
              const cur = Array.isArray(curList) ? curList : [];
              const next = [spec, ...cur.filter((t) => t && t.id !== spec.id)];
              storeSet(STORE_KEYS.downloaded, next);
              window.postMessage({ type: "EV_HUD_PUSH_OK", reqId: e.data.reqId, id: spec.id }, location.origin);
            };
            if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
              chrome.storage.local.get(STORE_KEYS.downloaded, (res) => {
                const stored = res && Array.isArray(res[STORE_KEYS.downloaded]) ? res[STORE_KEYS.downloaded] : storeGet(STORE_KEYS.downloaded, []);
                finishPush(stored);
              });
            } else {
              finishPush(storeGet(STORE_KEYS.downloaded, []));
            }
          } catch (err) {
            window.postMessage({ type: "EV_HUD_PUSH_ERR", reqId: e.data.reqId, error: err && err.message ? err.message : "INVALID_SPEC" }, location.origin);
          }
        }
      });
    }
    return;
  }

  if (document.getElementById("ev-spidey-root")) return;

  function detectSite(hostname = location.hostname, pathname = location.pathname) {
    const h = String(hostname || "").toLowerCase();
    const p = String(pathname || "").toLowerCase();
    if (h === "gemini.google.com") return { id: "gemini", name: "GEMINI", isGemini: true };
    if (h === "chatgpt.com" || h === "chat.openai.com") return { id: "chatgpt", name: "CHATGPT", isGemini: false };
    if (h === "claude.ai" || h.endsWith(".claude.ai")) return { id: "claude", name: "CLAUDE", isGemini: false };
    if (h === "chat.deepseek.com" || h.endsWith(".deepseek.com")) return { id: "deepseek", name: "DEEPSEEK", isGemini: false };
    if (h === "grok.com" || h.endsWith(".grok.com") || ((h === "x.com" || h.endsWith(".x.com")) && p.startsWith("/i/grok"))) {
      return { id: "grok", name: "GROK", isGemini: false };
    }
    if (h === "perplexity.ai" || h === "www.perplexity.ai" || h.endsWith(".perplexity.ai")) return { id: "perplexity", name: "PERPLEXITY", isGemini: false };
    if (h === "chat.mistral.ai" || h.endsWith(".mistral.ai")) return { id: "mistral", name: "MISTRAL", isGemini: false };
    if (h === "poe.com" || h.endsWith(".poe.com")) return { id: "poe", name: "POE", isGemini: false };
    if (h === "copilot.microsoft.com") return { id: "copilot", name: "COPILOT", isGemini: false };
    if (h === "chat.qwen.ai" || h.endsWith(".qwen.ai")) return { id: "qwen", name: "QWEN", isGemini: false };
    if (h === "kimi.moonshot.cn" || h === "www.kimi.com" || h === "kimi.com") return { id: "kimi", name: "KIMI", isGemini: false };
    if (h === "notebooklm.google.com") return { id: "notebooklm", name: "NOTEBOOKLM", isGemini: false };
    return { id: "aiweb", name: "AI WEB", isGemini: false };
  }

  const SITE = detectSite();
  document.documentElement.classList.add("ev-site-" + SITE.id);
  if (!SITE.isGemini) document.documentElement.classList.add("ev-site-universal");

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "0 MB";
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  // =========================================================================
  // TRUSTED-TYPES SAFE DOM & SVG HELPERS
  // =========================================================================
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null) continue;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k === "style") node.setAttribute("style", v);
      else node.setAttribute(k, String(v));
    }
    for (const c of children) if (c) node.appendChild(c);
    return node;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs = {}, children = []) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    for (const c of children) if (c) node.appendChild(c);
    return node;
  }

  if (!document.querySelector('link[href*="Be+Vietnam+Pro"]')) {
    (document.head || document.documentElement).appendChild(
      el("link", {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap"
      })
    );
  }

  // =========================================================================
  // ZERO-RAM-LEAK INDEXEDDB MEDIA VAULT (media_meta vs media_blobs)
  // =========================================================================
  const MEDIA_DB_NAME = "ev_universal_media_v1";
  const STORE_META = "media_meta";
  const STORE_BLOBS = "media_blobs";
  let mediaDbPromise = null;

  function openMediaDB() {
    if (mediaDbPromise) return mediaDbPromise;
    mediaDbPromise = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(MEDIA_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META, { keyPath: "id" });
          if (!db.objectStoreNames.contains(STORE_BLOBS)) db.createObjectStore(STORE_BLOBS);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { mediaDbPromise = null; reject(req.error); };
      } catch (err) { mediaDbPromise = null; reject(err); }
    });
    return mediaDbPromise;
  }

  async function listMediaMeta(kind) {
    try {
      const db = await openMediaDB();
      const all = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_META, "readonly");
        const req = tx.objectStore(STORE_META).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error);
      });
      return all.filter((m) => !kind || m.kind === kind).sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
    } catch { return []; }
  }

  async function saveMediaFile(file, kind) {
    const db = await openMediaDB();
    const id = `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const meta = { id, kind, name: file.name || `${kind}.mp4`, size: file.size || 0, type: file.type || "video/mp4", addedAt: Date.now() };
    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_META, STORE_BLOBS], "readwrite");
      tx.objectStore(STORE_META).put(meta);
      tx.objectStore(STORE_BLOBS).put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return meta;
  }

  async function getMediaBlob(id) {
    if (!id) return null;
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_BLOBS, "readonly");
        const req = tx.objectStore(STORE_BLOBS).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch { return null; }
  }

  async function deleteMediaById(id) {
    if (!id) return;
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_META, STORE_BLOBS], "readwrite");
      tx.objectStore(STORE_META).delete(id);
      tx.objectStore(STORE_BLOBS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // =========================================================================
  // APPLICATION STATE (Default glassAlpha = 0 -> Crystal Liquid Glass!)
  // =========================================================================
  const savedDownloaded = storeGet(STORE_KEYS.downloaded, []);
  const savedActive = storeGet(STORE_KEYS.active, { kind: "none", id: null });

  const savedHudMode = String(storeGet(STORE_KEYS.hudMode, "ev"));
  const state = {
    hudMode: ["clean", "ev", "jarvis"].includes(savedHudMode) ? savedHudMode : "ev",
    downloadedThemes: Array.isArray(savedDownloaded) ? savedDownloaded : [],
    activeMode: savedActive && typeof savedActive === "object" ? savedActive : { kind: "none", id: null },
    glassAlpha: clampNum(storeGet(STORE_KEYS.glassAlpha, 0), 0, 100, 0),
    glassBlur: clampNum(storeGet(STORE_KEYS.glassBlur, 8), 0, 24, 8),
    bgBlur: clampNum(storeGet(STORE_KEYS.bgBlur, 0), 0, 18, 0),
    sidebarBlur: clampNum(storeGet(STORE_KEYS.sidebarBlur, 8), 0, 32, 8),
    dim: clampNum(storeGet(STORE_KEYS.dim, 18), 0, 80, 18),
    speed: clampNum(storeGet(STORE_KEYS.speed, 1), 0.25, 3, 1),
    sound: Boolean(storeGet(STORE_KEYS.sound, true)),
    hideDisclaimer: Boolean(storeGet(STORE_KEYS.hideDisclaimer, true)),
    optGlass: Boolean(storeGet(STORE_KEYS.optGlass, true)),
    optBorders: Boolean(storeGet(STORE_KEYS.optBorders, true)),
    optSeam: Boolean(storeGet(STORE_KEYS.optSeam, true)),
    optCodeGlass: Boolean(storeGet(STORE_KEYS.optCodeGlass, true)),
    optSweeper: Boolean(storeGet(STORE_KEYS.optSweeper, true)),
    optDockEffect: Boolean(storeGet(STORE_KEYS.optDockEffect, true)),
    autoIntro: Boolean(storeGet(STORE_KEYS.autoIntro, true)),
    cleanIntro: Boolean(storeGet(STORE_KEYS.cleanIntro, true)),
    introVol: clampNum(storeGet(STORE_KEYS.introVol, 80), 0, 100, 80),
    lastIntroId: String(storeGet(STORE_KEYS.lastIntroId, "")),
    ownerName: String(storeGet(STORE_KEYS.ownerName, "USER")),
    onboarded: Boolean(storeGet(STORE_KEYS.onboarded, false)),
    ownerDevice: String(storeGet(STORE_KEYS.ownerDevice, "DESKTOP // WORKSTATION")),
    ownerLevel: String(storeGet(STORE_KEYS.ownerLevel, "OMEGA-01")),
    stage: "hidden", // hidden | preload | video | boot | access | verify | mask | fabricator
    focusIdx: 0,
    settingsOpen: false,
    mediaModalOpen: false,
    mediaTab: "intro", // intro | bg | profile
    freezeActive: false,
    videoFading: false,
    introRunId: 0,
    introAborted: false,
    timers: [],
    loadTimer: null,
    bgList: [],
    introList: []
  };

  function persistDownloaded() { storeSet(STORE_KEYS.downloaded, state.downloadedThemes); }
  function persistActive() { storeSet(STORE_KEYS.active, state.activeMode); }
  function getDownloadedTheme(id) { return state.downloadedThemes.find((t) => t && t.id === id) || null; }
  function isHudActive() { return state.activeMode.kind === "theme" || state.activeMode.kind === "video"; }
  function getPersona() {
    if (state.hudMode === "jarvis") {
      return {
        code: "J.A.R.V.I.S.",
        fab: "J.A.R.V.I.S.",
        full: "J.A.R.V.I.S. (STARK AI)",
        accent: { hex: "#38bdf8", rgb: "56, 189, 248", secondary: "#f59e0b" }
      };
    }
    if (state.hudMode === "clean") {
      return {
        code: "N.E.X.U.S.",
        fab: "NEXUS",
        full: "N.E.X.U.S. CLEAN",
        accent: DEFAULT_ACCENT
      };
    }
    return {
      code: "E.V.",
      fab: "E.V.",
      full: "E.V. (ENHANCED VISION)",
      accent: DEFAULT_ACCENT
    };
  }

  function clearStageTimers() {
    state.timers.forEach((t) => clearTimeout(t));
    state.timers = [];
    if (state.loadTimer) { clearInterval(state.loadTimer); state.loadTimer = null; }
  }

  // =========================================================================
  // STATIC ONE-TIME PAGE STYLESHEET (Crystal Liquid Glass + Transparent Sidebar + Strict Code/Canvas Protection)
  // =========================================================================
  const pageStyle = el("style", { id: "ev-spidey-page-style" });
  (document.head || document.documentElement).appendChild(pageStyle);

  function buildGlassSurfaceCss(p = "") {
    return `
      ${p}.ev-prompt-dock.ev-prompt-dock {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1.25px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.62)) !important;
        border-radius: 28px !important;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28), 0 0 18px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.18), inset 0 1px 0 rgba(255, 255, 255, var(--ev-glass-spec-a, 0.28)), inset 0 -1px 0 rgba(var(--ev-accent-rgb, 0, 229, 255), 0.18) !important;
        isolation: isolate;
      }
      ${p}.ev-prompt-dock.ev-prompt-dock.ev-prompt-dock-pad { padding: 7px 14px !important; }
      ${p}.ev-prompt-dock.ev-prompt-dock:focus-within {
        border-color: rgba(var(--ev-accent-rgb, 0, 229, 255), 0.92) !important;
        box-shadow: 0 10px 32px rgba(0, 0, 0, 0.36), 0 0 26px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.36), inset 0 -1px 0 rgba(var(--ev-accent-rgb, 0, 229, 255), 0.26) !important;
      }
      ${p}.ev-user-bubble.ev-user-bubble {
        background: linear-gradient(135deg, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 0%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 55%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1.25px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.62)) !important;
        border-radius: 28px !important;
        box-shadow: 0 6px 22px rgba(0, 0, 0, 0.24), 0 0 16px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.16), inset 0 1px 0 rgba(255, 255, 255, var(--ev-glass-spec-a, 0.28)), inset 0 -1px 0 rgba(var(--ev-accent-rgb, 0, 229, 255), 0.14) !important;
        color: #f8fafc !important;
      }
      ${p}.ev-dock-no-pseudo::before,
      ${p}.ev-dock-no-pseudo::after {
        background: transparent !important; background-color: transparent !important; background-image: none !important; box-shadow: none !important; border: none !important;
      }
      ${p}.ev-prompt-dock .ev-glass-clear,
      ${p}.ev-user-bubble .ev-glass-clear,
      ${p}.ev-user-bubble > *:not(button):not([role="button"]):not(img):not(pre):not(code):not(code-block),
      ${p}.ev-prompt-dock form,
      ${p}.ev-prompt-dock fieldset,
      ${p}.ev-prompt-dock .input-area,
      ${p}.ev-prompt-dock .text-input-field,
      ${p}.ev-prompt-dock .text-input-field-main-area,
      ${p}.ev-prompt-dock .text-input-field_textarea-wrapper,
      ${p}.ev-prompt-dock .ql-container,
      ${p}.ev-prompt-dock .input-box,
      ${p}.ev-prompt-dock .input-area-container,
      ${p}.ev-prompt-dock .file-preview-wrapper,
      ${p}.ev-prompt-dock .file-preview-container,
      ${p}.ev-prompt-dock .attachment-preview,
      ${p}.ev-prompt-dock [class*="file-preview" i],
      ${p}.ev-prompt-dock [class*="attachment" i]:not(button):not([role="button"]),
      ${p}.ev-prompt-dock [class*="upload-preview" i],
      ${p}.ev-prompt-dock uploader-file-preview,
      ${p}.ev-prompt-dock .ProseMirror,
      ${p}.ev-prompt-dock #prompt-textarea,
      ${p}.ev-prompt-dock rich-textarea,
      ${p}.ev-prompt-dock [role="textbox"],
      ${p}.ev-prompt-dock [contenteditable="true"],
      ${p}.ev-prompt-dock textarea,
      ${p}.ev-prompt-dock .ql-editor,
      ${p}.ev-prompt-dock .input-buttons-wrapper-bottom,
      ${p}.ev-prompt-dock .input-buttons-wrapper-top,
      ${p}.ev-prompt-dock .leading-actions-wrapper,
      ${p}.ev-prompt-dock .trailing-actions-wrapper,
      ${p}.ev-prompt-dock uploader-file-preview-container,
      ${p}.ev-prompt-dock xap-attachments-carousel,
      ${p}.ev-prompt-dock *:not(button):not([role="button"]):not(img):not(svg):not(canvas):not(video) {
        background: transparent !important; background-color: transparent !important; background-image: none !important;
        box-shadow: none !important;
      }
      ${p}.ev-prompt-dock button.send-button {
        background: linear-gradient(135deg, var(--ev-accent, #00e5ff), rgba(var(--ev-accent-rgb, 0, 229, 255), 0.72)) !important;
        color: #030712 !important;
        box-shadow: 0 0 16px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.48) !important;
      }
    `;
  }

  function ensureShadowGlassStyle(sr) {
    if (!sr || sr.getElementById("ev-dock-shadow-style")) return;
    const st = el("style", { id: "ev-dock-shadow-style" });
    st.textContent = buildGlassSurfaceCss("");
    sr.appendChild(st);
  }

  function initPageStylesOnce() {
    const dockCss = buildGlassSurfaceCss("html.ev-hud-on ");
    pageStyle.textContent = `
      html.ev-hud-on, html.ev-hud-on body, html.ev-hud-on body.dark-theme, html.ev-hud-on chat-app {
        --bard-color-sidenav-background: transparent !important;
        --bard-color-sidenav-background-desktop: transparent !important;
        --bard-color-nav-rail-background: transparent !important;
        --bard-color-main-bg: transparent !important;
        --bard-color-top-bar-background: transparent !important;
        --bard-color-footer-background: transparent !important;
        --gem-sys-color--surface: transparent !important;
        --gem-sys-color--surface-dim: transparent !important;
        --gem-sys-color--surface-container-lowest: transparent !important;
        --gem-sys-color--surface-container-low: transparent !important;
        --gem-sys-color--surface-container: transparent !important;
        --gm3-sys-color-surface: transparent !important;
        --gm3-sys-color-surface-dim: transparent !important;
        --gm3-sys-color-surface-container: transparent !important;
        --gm3-sys-color-surface-container-low: transparent !important;
        --gm3-sys-color-surface-container-lowest: transparent !important;
        --mat-sidenav-container-background-color: transparent !important;
        --mat-sidenav-content-background-color: transparent !important;
        --mat-drawer-container-background-color: transparent !important;
      }

      /* Global Material 3 / Gemini surface overrides including overlays & /customize */
      html.ev-hud-on,
      html.ev-hud-on body,
      html.ev-hud-on chat-app,
      html.ev-hud-on .cdk-overlay-container,
      html.ev-hud-on chat-window,
      html.ev-hud-on input-area-v2,
      html.ev-hud-on input-container,
      html.ev-hud-on bard-sidenav,
      html.ev-hud-on side-navigation-v2,
      html.ev-hud-on side-navigation-content,
      html.ev-hud-on mat-sidenav,
      html.ev-hud-on user-query {
        --gem-sys-color--surface-container-high: transparent !important;
        --gem-sys-color--surface-container-highest: transparent !important;
        --gm3-sys-color-surface-container-high: transparent !important;
        --gm3-sys-color-surface-container-highest: transparent !important;
        --bard-color-surface-container: transparent !important;
        --bard-color-surface-container-high: transparent !important;
        --bard-color-surface-container-highest: transparent !important;
        --mat-sys-surface-container: transparent !important;
        --mat-sys-surface-container-low: transparent !important;
        --mat-sys-surface-container-high: transparent !important;
        --mat-sys-surface-container-highest: transparent !important;
        --mat-menu-container-color: transparent !important;
        --mat-dialog-container-color: transparent !important;
        --mdc-filled-button-container-color: transparent !important;
        --bard-color-code-block-background: transparent !important;
        --bard-color-input-area-background: transparent !important;
        --gem-sys-color--surface-variant: transparent !important;
        --gm3-sys-color-surface-variant: transparent !important;
      }

      /* Unified Liquid Glass + Thin Accent Border for Popups, Header Pills, Search, Active Tabs & Code Block Shells */
      html.ev-hud-on:not(.ev-no-glass) .ev-glass-surface.ev-glass-surface,
      html.ev-hud-on .cdk-overlay-container .mat-mdc-menu-panel,
      html.ev-hud-on .cdk-overlay-container .mat-mdc-select-panel,
      html.ev-hud-on .cdk-overlay-container .mat-mdc-dialog-surface,
      html.ev-hud-on .cdk-overlay-container [role="menu"],
      html.ev-hud-on .cdk-overlay-container [role="listbox"],
      html.ev-hud-on .cdk-overlay-container [role="dialog"],
      html.ev-hud-on header button[mat-flat-button],
      html.ev-hud-on header button[mat-stroked-button],
      html.ev-hud-on header button.mdc-button,
      html.ev-hud-on top-bar-actions button.mdc-button,
      html.ev-hud-on top-bar-actions button.mat-mdc-button-base:not(.mat-mdc-icon-button),
      html.ev-hud-on .top-bar button.mat-mdc-button-base:not(.mat-mdc-icon-button),
      html.ev-hud-on [role="tab"][aria-selected="true"],
      html.ev-hud-on .mdc-tab--active,
      html.ev-hud-on [role="search"],
      html.ev-hud-on .search-box,
      html.ev-hud-on [class*="search-bar" i],
      html.ev-hud-on [class*="search-input" i]:not(input),
      html.ev-hud-on:not(.ev-no-code-glass) code-block,
      html.ev-hud-on:not(.ev-no-code-glass) .code-block,
      html.ev-hud-on:not(.ev-no-code-glass) .md-code-block {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        border: 1.15px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.58)) !important;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.24), 0 0 14px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.14), inset 0 1px 0 rgba(255, 255, 255, var(--ev-glass-spec-a, 0.24)) !important;
      }
      html.ev-hud-on .cdk-overlay-container .mat-mdc-menu-panel,
      html.ev-hud-on .cdk-overlay-container .mat-mdc-select-panel,
      html.ev-hud-on .cdk-overlay-container .mat-mdc-dialog-surface,
      html.ev-hud-on .cdk-overlay-container [role="menu"],
      html.ev-hud-on .cdk-overlay-container [role="listbox"],
      html.ev-hud-on .cdk-overlay-container [role="dialog"] {
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border-radius: 18px !important;
      }
      html.ev-hud-on .ev-glass-pill.ev-glass-pill,
      html.ev-hud-on header button[mat-flat-button],
      html.ev-hud-on header button[mat-stroked-button],
      html.ev-hud-on header button.mdc-button,
      html.ev-hud-on top-bar-actions button.mat-mdc-button-base:not(.mat-mdc-icon-button),
      html.ev-hud-on [role="tab"][aria-selected="true"],
      html.ev-hud-on [role="search"],
      html.ev-hud-on .search-box,
      html.ev-hud-on [class*="search-bar" i] {
        border-radius: 999px !important;
      }
      /* Code / Plaintext block: transparent glass outer shell + clean inner (zero borders on CodeMirror/cm lines) */
      html.ev-hud-on code-block,
      html.ev-hud-on .code-block,
      html.ev-hud-on .md-code-block {
        border-radius: 16px !important;
        overflow: hidden;
      }
      html.ev-hud-on code-block *:not(button):not([role="button"]):not(svg),
      html.ev-hud-on .code-block *:not(button):not([role="button"]):not(svg),
      html.ev-hud-on .md-code-block *:not(button):not([role="button"]):not(svg),
      html.ev-hud-on code-block pre,
      html.ev-hud-on .code-block pre,
      html.ev-hud-on .md-code-block pre,
      html.ev-hud-on code-block code,
      html.ev-hud-on .code-block code,
      html.ev-hud-on .md-code-block code {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        border: none !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      html.ev-hud-on code-block .code-block-decoration,
      html.ev-hud-on .code-block .code-block-decoration {
        border-bottom: 1px solid rgba(var(--ev-accent-rgb, 0, 229, 255), 0.24) !important;
      }
      /* Direct Gemini Canvas / Immersive Panel & Code Editor Shell Transparency (NO line borders!) */
      html.ev-hud-on:not(.ev-no-code-glass) code-immersive-panel,
      html.ev-hud-on:not(.ev-no-code-glass) immersive-panel,
      html.ev-hud-on:not(.ev-no-code-glass) .immersive-panel,
      html.ev-hud-on:not(.ev-no-code-glass) extended-response-panel,
      html.ev-hud-on:not(.ev-no-code-glass) response-element > div:has(> code-block),
      html.ev-hud-on:not(.ev-no-code-glass) .code-editor-container {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        border: 1.15px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.58)) !important;
        border-radius: 20px !important;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28), 0 0 18px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.14) !important;
      }
      html.ev-hud-on:not(.ev-no-code-glass) code-immersive-panel .cm-editor,
      html.ev-hud-on:not(.ev-no-code-glass) code-immersive-panel .cm-scroller,
      html.ev-hud-on:not(.ev-no-code-glass) code-immersive-panel .cm-gutters,
      html.ev-hud-on:not(.ev-no-code-glass) code-immersive-panel .cm-content,
      html.ev-hud-on:not(.ev-no-code-glass) immersive-panel .cm-editor,
      html.ev-hud-on:not(.ev-no-code-glass) immersive-panel .cm-scroller,
      html.ev-hud-on:not(.ev-no-code-glass) immersive-panel .cm-gutters,
      html.ev-hud-on:not(.ev-no-code-glass) immersive-panel .cm-content,
      html.ev-hud-on:not(.ev-no-code-glass) .immersive-panel .cm-editor,
      html.ev-hud-on:not(.ev-no-code-glass) .immersive-panel .cm-scroller,
      html.ev-hud-on:not(.ev-no-code-glass) .immersive-panel .cm-gutters,
      html.ev-hud-on:not(.ev-no-code-glass) .immersive-panel .CodeMirror,
      html.ev-hud-on:not(.ev-no-code-glass) .immersive-panel .monaco-editor,
      html.ev-hud-on:not(.ev-no-code-glass) .immersive-panel .monaco-editor-background,
      html.ev-hud-on:not(.ev-no-code-glass) code-immersive-panel > div,
      html.ev-hud-on:not(.ev-no-code-glass) immersive-panel > div,
      html.ev-hud-on:not(.ev-no-code-glass) code-immersive-panel header,
      html.ev-hud-on:not(.ev-no-code-glass) immersive-panel header,
      html.ev-hud-on:not(.ev-no-code-glass) [class*="immersive" i] [class*="toolbar" i],
      html.ev-hud-on:not(.ev-no-code-glass) [class*="immersive" i] [class*="header" i] {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      /* Force ALL Gemini prompt dock shells transparent + rounded glass border even when Canvas is open */
      html.ev-hud-on input-area-v2 .text-input-field.text-input-field,
      html.ev-hud-on input-area-v2 .input-area-container.input-area-container {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1.25px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.62)) !important;
        border-radius: 28px !important;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28), 0 0 18px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.18) !important;
      }
      html.ev-hud-on input-area-v2 .input-area-container:has(.text-input-field),
      html.ev-hud-on input-area-v2 .input-area-container:has(.ev-prompt-dock) {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      /* Scroll-to-bottom circle button & Gemini header action pills */
      html.ev-hud-on:not(.ev-no-glass) button.scroll-to-bottom-button,
      html.ev-hud-on:not(.ev-no-glass) [data-test-id*="scroll-to-bottom" i],
      html.ev-hud-on:not(.ev-no-glass) top-bar-actions a.mat-mdc-button-base,
      html.ev-hud-on:not(.ev-no-glass) .top-bar a.mat-mdc-button-base,
      html.ev-hud-on:not(.ev-no-glass) .boqOnegoogleliteOgbOneGoogleBar button.mdc-button,
      html.ev-hud-on:not(.ev-no-glass) button.mdc-button--unelevated,
      html.ev-hud-on:not(.ev-no-glass) button.mat-mdc-unelevated-button,
      html.ev-hud-on:not(.ev-no-glass) button.mat-mdc-raised-button {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        border: 1.15px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.58)) !important;
        border-radius: 999px !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.24), 0 0 12px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.14) !important;
      }
      html.ev-hud-on .CodeMirror-line,
      html.ev-hud-on .cm-line,
      html.ev-hud-on .monaco-editor .view-line {
        border: none !important;
        outline: none !important;
        background: transparent !important;
        backdrop-filter: none !important;
      }
      /* React / StyleX-proof Data-Attribute Liquid Glass Rules (survive React className re-renders!) */
      html.ev-hud-on [data-ev-dock="1"] {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1.25px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.62)) !important;
        border-radius: 28px !important;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28), 0 0 18px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.18), inset 0 1px 0 rgba(255, 255, 255, var(--ev-glass-spec-a, 0.28)) !important;
      }
      html.ev-hud-on [data-ev-dock="1"] *:not(button):not([role="button"]):not(img):not(svg):not(canvas):not(video) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
      }
      html.ev-hud-on:not(.ev-no-glass) [data-ev-glass="1"][data-ev-glass="1"] {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1.15px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.58)) !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22), 0 0 10px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.12) !important;
      }
      html.ev-hud-on:not(.ev-no-glass) [data-ev-glass="1"]::before,
      html.ev-hud-on:not(.ev-no-glass) [data-ev-glass="1"]::after {
        background: transparent !important;
        background-color: transparent !important;
      }
      html.ev-hud-on:not(.ev-no-glass) [data-ev-pill="1"] {
        border-radius: 999px !important;
      }
      html.ev-hud-on:not(.ev-no-glass) [data-ev-popup="1"] {
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border-radius: 18px !important;
      }
      html.ev-hud-on:not(.ev-no-code-glass) [data-ev-code-shell="1"] {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1.15px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.58)) !important;
        border-radius: 18px !important;
        box-shadow: 0 6px 22px rgba(0, 0, 0, 0.24), 0 0 14px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.12) !important;
      }
      html.ev-hud-on:not(.ev-no-code-glass) [data-ev-clear="1"][data-ev-clear="1"],
      html.ev-hud-on:not(.ev-no-code-glass) [data-ev-code-shell="1"] *:not(button):not([role="button"]):not(svg):not(img):not([data-ev-dock="1"]):not(.ev-prompt-dock):not([data-ev-dock="1"] *) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
      }
      html.ev-hud-on.ev-no-borders [data-ev-dock="1"],
      html.ev-hud-on.ev-no-borders [data-ev-glass="1"],
      html.ev-hud-on.ev-no-borders [data-ev-code-shell="1"] {
        border-color: transparent !important;
        box-shadow: none !important;
      }

      
      /* Sidebar Frosted Blur applied below transparent shell rules */

      /* Claude.ai Clean Surface Rules (transparent top header + glass active sidebar item) */
      html.ev-hud-on.ev-site-claude header,
      html.ev-hud-on.ev-site-claude main > div > header,
      html.ev-hud-on.ev-site-claude [data-testid="chat-header"],
      html.ev-hud-on.ev-site-claude [class*="sticky"][class*="top-0"] {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        border-bottom-color: rgba(var(--ev-accent-rgb, 0, 229, 255), 0.14) !important;
        box-shadow: none !important;
      }
      html.ev-hud-on.ev-site-claude nav a[aria-current="page"],
      html.ev-hud-on.ev-site-claude aside a[aria-current="page"],
      html.ev-hud-on.ev-site-claude nav [aria-current="page"] {
        background: rgba(var(--ev-accent-rgb, 0, 229, 255), 0.12) !important;
        background-color: rgba(var(--ev-accent-rgb, 0, 229, 255), 0.12) !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1px solid rgba(var(--ev-accent-rgb, 0, 229, 255), 0.50) !important;
        border-radius: 10px !important;
      }
      html.ev-hud-on.ev-site-claude:not(.ev-no-glass) [data-ev-claude-glass="1"] {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 55%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.58)) !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, var(--ev-glass-spec-a, 0.28)) !important;
      }
      html.ev-hud-on.ev-site-claude:not(.ev-no-code-glass) [data-ev-claude-code="1"] {
        background: rgba(var(--ev-glass-base-rgb, 8, 12, 22), max(var(--ev-glass-bg-a, 0), 0.24)) !important;
        background-color: rgba(var(--ev-glass-base-rgb, 8, 12, 22), max(var(--ev-glass-bg-a, 0), 0.24)) !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 10px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 10px)) !important;
        border: 1px solid rgba(var(--ev-accent-rgb, 0, 229, 255), 0.36) !important;
        border-radius: 12px !important;
      }

      /* User-controllable On/Off Overrides */
      html.ev-hud-on.ev-no-seam #ev-energy-seam { opacity: 0 !important; display: none !important; }
      html.ev-hud-on.ev-no-borders .ev-prompt-dock.ev-prompt-dock,
      html.ev-hud-on.ev-no-borders .ev-user-bubble.ev-user-bubble,
      html.ev-hud-on.ev-no-borders .ev-glass-surface.ev-glass-surface,
      html.ev-hud-on.ev-no-borders code-immersive-panel,
      html.ev-hud-on.ev-no-borders immersive-panel,
      html.ev-hud-on.ev-no-borders .immersive-panel,
      html.ev-hud-on.ev-no-borders code-block,
      html.ev-hud-on.ev-no-borders .code-block,
      html.ev-hud-on.ev-no-borders .md-code-block,
      html.ev-hud-on.ev-no-borders header button[mat-flat-button],
      html.ev-hud-on.ev-no-borders header button[mat-stroked-button],
      html.ev-hud-on.ev-no-borders header button.mdc-button,
      html.ev-hud-on.ev-no-borders top-bar-actions button.mat-mdc-button-base:not(.mat-mdc-icon-button),
      html.ev-hud-on.ev-no-borders [role="tab"][aria-selected="true"],
      html.ev-hud-on.ev-no-borders [role="search"],
      html.ev-hud-on.ev-no-borders .search-box,
      html.ev-hud-on.ev-no-borders [class*="search-bar" i],
      html.ev-hud-on.ev-no-borders .cdk-overlay-container .mat-mdc-menu-panel,
      html.ev-hud-on.ev-no-borders .cdk-overlay-container .mat-mdc-select-panel,
      html.ev-hud-on.ev-no-borders .cdk-overlay-container .mat-mdc-dialog-surface,
      html.ev-hud-on.ev-no-borders .cdk-overlay-container [role="menu"],
      html.ev-hud-on.ev-no-borders .cdk-overlay-container [role="listbox"],
      html.ev-hud-on.ev-no-borders .cdk-overlay-container [role="dialog"] {
        border-color: transparent !important;
        box-shadow: none !important;
      }
      html.ev-hud-on.ev-no-glass .cdk-overlay-container .mat-mdc-menu-panel,
      html.ev-hud-on.ev-no-glass .cdk-overlay-container .mat-mdc-select-panel,
      html.ev-hud-on.ev-no-glass .cdk-overlay-container .mat-mdc-dialog-surface,
      html.ev-hud-on.ev-no-glass .cdk-overlay-container [role="menu"],
      html.ev-hud-on.ev-no-glass .cdk-overlay-container [role="listbox"],
      html.ev-hud-on.ev-no-glass .cdk-overlay-container [role="dialog"],
      html.ev-hud-on.ev-no-glass header button[mat-flat-button],
      html.ev-hud-on.ev-no-glass header button[mat-stroked-button],
      html.ev-hud-on.ev-no-glass header button.mdc-button,
      html.ev-hud-on.ev-no-glass top-bar-actions button.mat-mdc-button-base:not(.mat-mdc-icon-button),
      html.ev-hud-on.ev-no-glass [role="tab"][aria-selected="true"],
      html.ev-hud-on.ev-no-glass [role="search"],
      html.ev-hud-on.ev-no-glass .search-box,
      html.ev-hud-on.ev-no-glass [class*="search-bar" i] {
        background: revert !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border: revert !important;
        box-shadow: revert !important;
      }
      html.ev-hud-on.ev-no-code-glass code-immersive-panel,
      html.ev-hud-on.ev-no-code-glass immersive-panel,
      html.ev-hud-on.ev-no-code-glass .immersive-panel,
      html.ev-hud-on.ev-no-code-glass code-block,
      html.ev-hud-on.ev-no-code-glass .code-block,
      html.ev-hud-on.ev-no-code-glass .md-code-block {
        background: revert !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border: revert !important;
        box-shadow: revert !important;
      }

      #ev-bg-stage {
        position: fixed; inset: 0; width: 100vw; height: 100vh;
        pointer-events: none; z-index: 0; overflow: hidden; background: #04060e; display: none;
      }
      html.ev-hud-on #ev-bg-stage { display: block; }
      #ev-bg-canvas, #ev-bg-video { filter: blur(var(--ev-bg-blur, 0px)); transform: scale(var(--ev-bg-scale, 1)); transition: filter 0.22s ease, transform 0.22s ease; }
      #ev-bg-canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; display: block; pointer-events: none; transform: translateZ(0); will-change: transform; contain: strict; }
      #ev-bg-video-wrap { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; display: none; }
      #ev-bg-video { width: 100%; height: 100%; object-fit: cover; display: block; }
      #ev-bg-dim-veil { position: absolute; inset: 0; pointer-events: none; }

      #ev-energy-seam {
        position: fixed; top: 0; bottom: 0; width: 2px; pointer-events: none; z-index: 5; opacity: 0;
        background: linear-gradient(180deg, transparent 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), 0.78) 18%, rgba(var(--ev-accent-rgb, 0, 229, 255), 0.36) 50%, rgba(var(--ev-accent-rgb, 0, 229, 255), 0.78) 82%, transparent 100%);
        box-shadow: 0 0 12px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.55);
        transition: opacity 0.24s ease, left 0.18s ease;
      }
      html.ev-hud-on #ev-energy-seam.show { opacity: 1; }
      #ev-sidebar-frost {
        position: fixed; top: 0; left: 0; bottom: 0; width: 0px; pointer-events: none; z-index: 0; opacity: 0;
        background: rgba(8, 11, 18, var(--ev-sidebar-tint, 0.28));
        backdrop-filter: blur(min(var(--ev-sidebar-blur, 10px), 16px));
        -webkit-backdrop-filter: blur(min(var(--ev-sidebar-blur, 10px), 16px));
        border-right: 1px solid rgba(255, 255, 255, 0.08);
        transform: translateZ(0); contain: layout style paint;
        transition: width 0.16s ease, opacity 0.18s ease;
      }
      html.ev-hud-on #ev-sidebar-frost.show { opacity: 1; }

      /* 100% Transparent Main Shell & Left Sidebar */
      html.ev-hud-on, html.ev-hud-on body, html.ev-hud-on chat-app, html.ev-hud-on .bard-app,
      html.ev-hud-on bard-sidenav-container, html.ev-hud-on .bard-sidenav-container,
      html.ev-hud-on .mat-drawer-container, html.ev-hud-on mat-sidenav-container,
      html.ev-hud-on main, html.ev-hud-on [role="main"], html.ev-hud-on chat-window, html.ev-hud-on .chat-window,
      html.ev-hud-on .chat-history-scroll-container, html.ev-hud-on bard-sidenav-content, html.ev-hud-on .mat-drawer-content,
      html.ev-hud-on infinite-scroller,
      html.ev-hud-on side-navigation-content, html.ev-hud-on .side-navigation-content,
      html.ev-hud-on .mat-drawer, html.ev-hud-on .mat-drawer-inner-container,
      html.ev-hud-on .sidenav-with-history-container, html.ev-hud-on .side-nav-container,
      html.ev-hud-on [data-test-id="bard-sidenav"], html.ev-hud-on .ev-glass-shell, html.ev-hud-on .ev-side-clear,
      html.ev-hud-on bard-sidenav > *:not([aria-current="page"]):not(.selected),
      html.ev-hud-on side-navigation-v2 > *:not([aria-current="page"]):not(.selected),
      html.ev-hud-on side-navigation-content > *:not([aria-current="page"]):not(.selected) {
        background: transparent !important; background-color: transparent !important; background-image: none !important;
        backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
        border-right: none !important; box-shadow: none !important;
      }
      html.ev-hud-on .ev-side-clear::before,
      html.ev-hud-on .ev-side-clear::after,
      html.ev-hud-on bard-sidenav::before,
      html.ev-hud-on bard-sidenav::after,
      html.ev-hud-on side-navigation-v2::before,
      html.ev-hud-on side-navigation-v2::after {
        background: transparent !important; background-color: transparent !important; background-image: none !important; box-shadow: none !important;
      }
      html.ev-hud-on chat-app { position: relative; z-index: 1; }
      /* Sidebar blur handled by dedicated GPU-composited #ev-sidebar-frost layer (v1.9.3) */
      html.ev-hud-on, html.ev-hud-on body, html.ev-hud-on chat-app {
        font-family: "Be Vietnam Pro", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif !important;
      }

      /* NEVER draw a box around giant outer user-query container; only the tight inner bubble gets .ev-user-bubble */
      html.ev-hud-on user-query,
      html.ev-hud-on user-query-content {
        background: transparent !important; background-color: transparent !important; background-image: none !important;
        border: none !important; box-shadow: none !important; backdrop-filter: none !important;
      }

      /* Bottom Scrims & Disclaimer Removal (visibility: hidden preserves prompt dock bottom offset) */
      html.ev-hud-on input-container, html.ev-hud-on .input-gradient, html.ev-hud-on .bottom-container,
      html.ev-hud-on .chat-window-content, html.ev-hud-on .input-container-wrapper, html.ev-hud-on hallucination-disclaimer,
      html.ev-hud-on .disclaimer-container, html.ev-hud-on .disclaimer, html.ev-hud-on [data-test-id*="disclaimer"],
      html.ev-hud-on [class*="disclaimer" i], html.ev-hud-on [class*="bottom-gradient" i], html.ev-hud-on footer,
      html.ev-hud-on .ev-glass-clear, html.ev-hud-on .ev-fog-kill {
        background: transparent !important; background-color: transparent !important; background-image: none !important;
        box-shadow: none !important; mask-image: none !important; -webkit-mask-image: none !important;
      }
      html.ev-hud-on input-container::before, html.ev-hud-on input-container::after,
      html.ev-hud-on .input-area-container::before, html.ev-hud-on .input-area-container::after,
      html.ev-hud-on .bottom-container::before, html.ev-hud-on .bottom-container::after,
      html.ev-hud-on .chat-window::before, html.ev-hud-on .chat-window::after,
      html.ev-hud-on .ev-fog-kill::before, html.ev-hud-on .ev-fog-kill::after {
        background: none !important; background-color: transparent !important; background-image: none !important; box-shadow: none !important;
      }
      html.ev-hud-on input-container::before, html.ev-hud-on input-container::after,
      html.ev-hud-on .ev-fog-kill-pseudo::before, html.ev-hud-on .ev-fog-kill-pseudo::after {
        display: none !important; content: none !important;
      }
      html.ev-hud-on.ev-hide-disclaimer hallucination-disclaimer,
      html.ev-hud-on.ev-hide-disclaimer .disclaimer-container,
      html.ev-hud-on.ev-hide-disclaimer [data-test-id*="disclaimer"],
      html.ev-hud-on.ev-hide-disclaimer .ev-disclaimer-node {
        visibility: hidden !important; opacity: 0 !important; pointer-events: none !important;
        background: transparent !important; background-image: none !important; box-shadow: none !important;
      }
      html.ev-hud-on:not(.ev-hide-disclaimer) .ev-disclaimer-node {
        visibility: visible !important; opacity: 0.62 !important; color: rgba(226, 232, 240, 0.8) !important;
        text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9) !important;
      }

      ${dockCss}
      html.ev-hud-on input-area-v2 .text-input-field:not(.ev-glass-clear):not(:has(.ev-prompt-dock)),
      html.ev-hud-on fieldset.input-area:not(.ev-glass-clear):not(:has(.ev-prompt-dock)) {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 52%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: transparent !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1.25px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.62)) !important;
        border-radius: 28px !important;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28), 0 0 18px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.18), inset 0 1px 0 rgba(255, 255, 255, var(--ev-glass-spec-a, 0.28)) !important;
      }
      html.ev-hud-on input-area-v2 rich-textarea, html.ev-hud-on input-area-v2 .ql-editor { background: transparent !important; box-shadow: none !important; }
      html.ev-hud-on header, html.ev-hud-on top-bar-actions, html.ev-hud-on .top-bar, html.ev-hud-on .header-container,
      html.ev-hud-on .boqOnegoogleliteOgbOneGoogleBar { background: transparent !important; border-bottom: none !important; box-shadow: none !important; }

      html.ev-hud-on bard-sidenav [aria-current="page"], html.ev-hud-on bard-sidenav .selected,
      html.ev-hud-on side-navigation-v2 .selected, html.ev-hud-on [data-test-id="conversation"].selected {
        background: linear-gradient(90deg, rgba(var(--ev-accent-rgb, 0, 229, 255), 0.22), transparent) !important;
        border: 1px solid rgba(var(--ev-accent-rgb, 0, 229, 255), 0.44) !important;
        border-left: 3px solid var(--ev-accent, #00e5ff) !important; border-radius: 11px !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.18) !important;
      }
      html.ev-hud-on bard-sidenav a:hover,
      html.ev-hud-on side-navigation-v2 [role="button"]:hover,
      html.ev-hud-on [data-test-id="conversation"]:hover {
        background: rgba(var(--ev-accent-rgb, 0, 229, 255), 0.12) !important;
        border-radius: 11px !important;
      }

      html.ev-hud-on model-response .response-container, html.ev-hud-on .markdown { color: #f1f5f9 !important; }
      html.ev-hud-on .markdown p, html.ev-hud-on .markdown li, html.ev-hud-on .markdown h1, html.ev-hud-on .markdown h2, html.ev-hud-on .markdown h3 {
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.48);
      }
      html.ev-hud-on ::-webkit-scrollbar-thumb {
        background: linear-gradient(180deg, rgba(var(--ev-accent-rgb, 0, 229, 255), 0.52), rgba(var(--ev-accent-rgb, 0, 229, 255), 0.30)) !important;
        border-radius: 999px;
      }
      html.ev-hud-on ::-webkit-scrollbar-track { background: transparent !important; }

      /* Frosted Dark Glass + Crisp Left Divider for Gemini Remote Computer & Document Side Panels */
      html.ev-hud-on [data-ev-right-panel="1"][data-ev-right-panel="1"],
      html.ev-hud-on computer-use-panel,
      html.ev-hud-on document-immersive-panel,
      html.ev-hud-on side-panel,
      html.ev-hud-on [role="complementary"] {
        background: rgba(8, 12, 22, 0.76) !important;
        background-image: none !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 10px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 10px)) !important;
        border: 1px solid rgba(var(--ev-accent-rgb, 0, 229, 255), 0.32) !important;
        border-left: 1.5px solid rgba(var(--ev-accent-rgb, 0, 229, 255), 0.56) !important;
        border-radius: 16px !important;
        box-shadow: -8px 0 28px rgba(0, 0, 0, 0.44), inset 1px 0 0 rgba(var(--ev-accent-rgb, 0, 229, 255), 0.18) !important;
      }

      html.ev-hud-on.ev-site-universal {
        --main-surface-primary: transparent !important; --main-surface-secondary: transparent !important;
        --sidebar-surface-primary: transparent !important; --bg-primary: transparent !important;
        --bg-secondary: transparent !important; --bg-100: transparent !important; --bg-200: transparent !important;
        --dsr-bg: transparent !important; --dsr-side-bg: transparent !important;
        --background: transparent !important; --surface-base: transparent !important;
      }
      html.ev-hud-on.ev-site-universal body { background: transparent !important; background-color: transparent !important; }
      html.ev-hud-on.ev-site-universal body > div:not(#ev-spidey-root):not(#ev-bg-stage):not(#ev-energy-seam):not(#ev-sidebar-frost):not([data-radix-popper-content-wrapper]):not([data-floating-ui-portal]):not([role="dialog"]),
      html.ev-hud-on.ev-site-universal #__next, html.ev-hud-on.ev-site-universal #root,
      html.ev-hud-on.ev-site-universal #app, html.ev-hud-on.ev-site-universal main { position: relative; z-index: 1; }
      html.ev-hud-on.ev-site-universal #__next, html.ev-hud-on.ev-site-universal #root,
      html.ev-hud-on.ev-site-universal #app, html.ev-hud-on.ev-site-universal main,
      html.ev-hud-on.ev-site-universal [role="main"], html.ev-hud-on.ev-site-universal .bg-token-main-surface-primary,
      html.ev-hud-on.ev-site-universal .bg-token-sidebar-surface-primary, html.ev-hud-on.ev-site-universal .bg-bg-100,
      html.ev-hud-on.ev-site-universal .bg-surface-base, html.ev-hud-on.ev-site-universal #thread-bottom-container,
      html.ev-hud-on.ev-site-universal #thread-bottom, html.ev-hud-on.ev-site-universal [class*="bottom-scrim" i],
      html.ev-hud-on.ev-site-universal nav, html.ev-hud-on.ev-site-universal aside,
      html.ev-hud-on.ev-site-universal .ev-glass-shell, html.ev-hud-on.ev-site-universal .ev-side-clear {
        background: transparent !important; background-color: transparent !important; background-image: none !important;
      }

      /* ChatGPT 2026 Clean Surface + Kill Top/Bottom Black Fade Strips + Liquid Glass Pills & Cards */
      html.ev-hud-on.ev-site-chatgpt {
        --app-shell-content-fade: none !important;
        --bg-elevated-secondary: rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) !important;
        --sidebar-surface-secondary: rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) !important;
        --message-surface: rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) !important;
      }
      html.ev-hud-on.ev-site-chatgpt [class*="app-shell-content-fade"],
      html.ev-hud-on.ev-site-chatgpt [class*="content-fade"],
      html.ev-hud-on.ev-site-chatgpt header,
      html.ev-hud-on.ev-site-chatgpt #page-header {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
      }
      html.ev-hud-on.ev-site-chatgpt [class*="app-shell-content-fade"] {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      html.ev-hud-on.ev-site-chatgpt:not(.ev-no-glass) [data-ev-chatgpt-glass="1"] {
        background: linear-gradient(135deg, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) 0%, rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-tint-a, 0)) 55%, rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a2, 0)) 100%) !important;
        background-color: rgba(var(--ev-glass-base-rgb, 8, 12, 22), var(--ev-glass-bg-a, 0)) !important;
        backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        -webkit-backdrop-filter: blur(min(var(--ev-glass-blur, 8px), 12px)) !important;
        border: 1px solid rgba(var(--ev-accent-rgb, 0, 229, 255), var(--ev-glass-border-a, 0.58)) !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, var(--ev-glass-spec-a, 0.28)) !important;
      }
      /* Multi-Theme Effects clinging to the Chat Input Dock (.ev-prompt-dock) */
      @keyframes evDockRainDrip {
        0%   { background-position: 0px 0px, 0px 0px; opacity: 0.72; }
        50%  { background-position: 0px 5px, 0px 8px; opacity: 0.95; }
        100% { background-position: 0px 0px, 0px 0px; opacity: 0.72; }
      }
      @keyframes evDockRgbFlow {
        0%   { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }
      @keyframes evDockSpark {
        0%, 100% { opacity: 0.55; }
        45% { opacity: 1; }
        52% { opacity: 0.35; }
        60% { opacity: 0.98; }
      }
      /* 1) SNOW: Frosted snow cap & icicles (Noel & Winter) */
      html.ev-hud-on.ev-dock-snow .ev-prompt-dock.ev-prompt-dock {
        border-top: 2px solid rgba(240, 249, 255, 0.88) !important;
        box-shadow: 0 -4px 18px rgba(186, 230, 253, 0.34), inset 0 6px 14px rgba(240, 249, 255, 0.24), 0 8px 26px rgba(0, 0, 0, 0.32) !important;
      }
      html.ev-hud-on.ev-dock-snow .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 16px !important; right: 16px !important; top: -5px !important; height: 12px !important;
        pointer-events: none !important; z-index: 6 !important; border-radius: 999px !important;
        background:
          radial-gradient(ellipse 26px 7px at 6% 4px, rgba(255, 255, 255, 0.94) 55%, transparent 72%),
          radial-gradient(ellipse 36px 8px at 18% 4px, rgba(240, 249, 255, 0.92) 58%, transparent 74%),
          radial-gradient(ellipse 28px 6px at 33% 4px, rgba(255, 255, 255, 0.88) 55%, transparent 72%),
          radial-gradient(ellipse 40px 8px at 50% 4px, rgba(240, 249, 255, 0.94) 58%, transparent 74%),
          radial-gradient(ellipse 30px 7px at 67% 4px, rgba(255, 255, 255, 0.90) 55%, transparent 72%),
          radial-gradient(ellipse 36px 8px at 83% 4px, rgba(240, 249, 255, 0.93) 58%, transparent 74%),
          radial-gradient(ellipse 24px 6px at 94% 4px, rgba(255, 255, 255, 0.90) 55%, transparent 72%) !important;
        filter: drop-shadow(0 2px 4px rgba(186, 230, 253, 0.55)) !important;
      }
      /* 2) RAIN: Water droplets & condensation trickling along top edge (Rainy Cafe, Lofi Study, Batman) */
      html.ev-hud-on.ev-dock-rain .ev-prompt-dock.ev-prompt-dock {
        border-top: 1.5px solid rgba(186, 230, 253, 0.72) !important;
        box-shadow: 0 -2px 14px rgba(56, 189, 248, 0.22), inset 0 8px 14px rgba(186, 230, 253, 0.14), 0 8px 26px rgba(0, 0, 0, 0.34) !important;
      }
      html.ev-hud-on.ev-dock-rain .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 20px !important; right: 20px !important; top: -2px !important; height: 14px !important;
        pointer-events: none !important; z-index: 6 !important;
        background-image:
          radial-gradient(ellipse 3px 6px at 8% 4px, rgba(224, 242, 254, 0.92) 55%, transparent 72%),
          radial-gradient(ellipse 2.5px 5px at 21% 7px, rgba(186, 230, 253, 0.85) 55%, transparent 72%),
          radial-gradient(ellipse 3.5px 7px at 36% 5px, rgba(224, 242, 254, 0.90) 55%, transparent 72%),
          radial-gradient(ellipse 2.5px 5px at 54% 8px, rgba(186, 230, 253, 0.82) 55%, transparent 72%),
          radial-gradient(ellipse 3.5px 7px at 71% 4px, rgba(224, 242, 254, 0.92) 55%, transparent 72%),
          radial-gradient(ellipse 2.5px 6px at 88% 6px, rgba(186, 230, 253, 0.86) 55%, transparent 72%) !important;
        animation: evDockRainDrip 2.6s ease-in-out infinite !important;
      }
      /* 3) LEAVES: Autumn red/orange maple leaves resting on top rim (Autumn Maple) */
      html.ev-hud-on.ev-dock-leaves .ev-prompt-dock.ev-prompt-dock {
        border-top: 2px solid rgba(251, 146, 60, 0.78) !important;
        box-shadow: 0 -3px 16px rgba(234, 88, 12, 0.28), inset 0 4px 12px rgba(251, 146, 60, 0.16), 0 8px 26px rgba(0, 0, 0, 0.34) !important;
      }
      html.ev-hud-on.ev-dock-leaves .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 18px !important; right: 18px !important; top: -6px !important; height: 12px !important;
        pointer-events: none !important; z-index: 6 !important;
        background:
          radial-gradient(ellipse 14px 6px at 8% 6px, rgba(220, 38, 38, 0.92) 60%, transparent 75%),
          radial-gradient(ellipse 16px 6px at 26% 5px, rgba(234, 88, 12, 0.90) 60%, transparent 75%),
          radial-gradient(ellipse 13px 5px at 52% 6px, rgba(245, 158, 11, 0.90) 60%, transparent 75%),
          radial-gradient(ellipse 15px 6px at 78% 5px, rgba(220, 38, 38, 0.90) 60%, transparent 75%),
          radial-gradient(ellipse 12px 5px at 93% 6px, rgba(234, 88, 12, 0.88) 60%, transparent 75%) !important;
      }
      /* 4) PETALS (Pink Sakura / Golden Tet Mai) resting along top rim */
      html.ev-hud-on.ev-dock-petals .ev-prompt-dock.ev-prompt-dock {
        border-top: 1.8px solid rgba(249, 168, 212, 0.82) !important;
        box-shadow: 0 -3px 16px rgba(244, 114, 182, 0.28), inset 0 4px 12px rgba(251, 207, 232, 0.16), 0 8px 26px rgba(0, 0, 0, 0.32) !important;
      }
      html.ev-hud-on.ev-dock-petals .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 20px !important; right: 20px !important; top: -5px !important; height: 10px !important;
        pointer-events: none !important; z-index: 6 !important;
        background:
          radial-gradient(ellipse 9px 5px at 10% 5px, rgba(251, 207, 232, 0.94) 60%, transparent 76%),
          radial-gradient(ellipse 8px 4px at 30% 4px, rgba(244, 114, 182, 0.90) 60%, transparent 76%),
          radial-gradient(ellipse 10px 5px at 55% 5px, rgba(251, 207, 232, 0.94) 60%, transparent 76%),
          radial-gradient(ellipse 8px 4px at 76% 4px, rgba(244, 114, 182, 0.90) 60%, transparent 76%),
          radial-gradient(ellipse 9px 5px at 92% 5px, rgba(251, 207, 232, 0.92) 60%, transparent 76%) !important;
      }
      html.ev-hud-on.ev-dock-petals-gold .ev-prompt-dock.ev-prompt-dock {
        border-top: 2px solid rgba(250, 204, 21, 0.88) !important;
        box-shadow: 0 -3px 18px rgba(245, 158, 11, 0.34), inset 0 4px 12px rgba(254, 240, 138, 0.18), 0 8px 26px rgba(0, 0, 0, 0.34) !important;
      }
      html.ev-hud-on.ev-dock-petals-gold .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 20px !important; right: 20px !important; top: -5px !important; height: 10px !important;
        pointer-events: none !important; z-index: 6 !important;
        background:
          radial-gradient(circle 5px at 9% 5px, rgba(250, 204, 21, 0.95) 60%, transparent 78%),
          radial-gradient(circle 4.5px at 28% 4px, rgba(253, 224, 71, 0.92) 60%, transparent 78%),
          radial-gradient(circle 5.5px at 52% 5px, rgba(250, 204, 21, 0.95) 60%, transparent 78%),
          radial-gradient(circle 4.5px at 74% 4px, rgba(253, 224, 71, 0.92) 60%, transparent 78%),
          radial-gradient(circle 5px at 91% 5px, rgba(250, 204, 21, 0.94) 60%, transparent 78%) !important;
      }
      /* 5) BOBA: Creamy foam top + glossy dark tapioca pearls peeking at bottom rim */
      html.ev-hud-on.ev-dock-boba .ev-prompt-dock.ev-prompt-dock {
        border-top: 2.5px solid rgba(245, 222, 179, 0.90) !important;
        box-shadow: 0 -3px 16px rgba(214, 177, 132, 0.30), inset 0 5px 12px rgba(255, 247, 237, 0.18), 0 8px 26px rgba(0, 0, 0, 0.34) !important;
      }
      html.ev-hud-on.ev-dock-boba .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 18px !important; right: 18px !important; bottom: -5px !important; top: auto !important; height: 11px !important;
        pointer-events: none !important; z-index: 6 !important;
        background:
          radial-gradient(circle 5px at 8% 5px, #291810 68%, transparent 78%),
          radial-gradient(circle 5.5px at 18% 6px, #1c1008 68%, transparent 78%),
          radial-gradient(circle 5px at 32% 5px, #291810 68%, transparent 78%),
          radial-gradient(circle 5.5px at 50% 6px, #1c1008 68%, transparent 78%),
          radial-gradient(circle 5px at 68% 5px, #291810 68%, transparent 78%),
          radial-gradient(circle 5.5px at 82% 6px, #1c1008 68%, transparent 78%),
          radial-gradient(circle 5px at 93% 5px, #291810 68%, transparent 78%) !important;
      }
      /* 6) RGB: Animated rainbow neon strip along top rim (Gaming RGB, Esports, Lofi Waves) */
      html.ev-hud-on.ev-dock-rgb .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 18px !important; right: 18px !important; top: -1.5px !important; height: 3px !important;
        pointer-events: none !important; z-index: 6 !important; border-radius: 999px !important;
        background: linear-gradient(90deg, #ff0080, #7928ca, #00e5ff, #00ff88, #facc15, #ff0080) !important;
        background-size: 200% 100% !important;
        animation: evDockRgbFlow 3.2s linear infinite !important;
        box-shadow: 0 0 12px rgba(0, 229, 255, 0.65) !important;
      }
      /* 7) LIGHTNING: Electric plasma arc pulsing along top rim (Thor, Flash, Doom) */
      html.ev-hud-on.ev-dock-lightning .ev-prompt-dock.ev-prompt-dock::before {
        content: "" !important; position: absolute !important; left: 22px !important; right: 22px !important; top: -2px !important; height: 3px !important;
        pointer-events: none !important; z-index: 6 !important; border-radius: 999px !important;
        background: linear-gradient(90deg, transparent, rgba(var(--ev-accent-rgb, 0, 229, 255), 0.95), #ffffff, rgba(var(--ev-accent-rgb, 0, 229, 255), 0.95), transparent) !important;
        box-shadow: 0 0 14px rgba(var(--ev-accent-rgb, 0, 229, 255), 0.85) !important;
        animation: evDockSpark 1.4s ease-in-out infinite !important;
      }
      html.ev-hud-on.ev-site-chatgpt.ev-no-borders [data-ev-chatgpt-glass="1"] {
        border-color: rgba(255, 255, 255, 0.14) !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22) !important;
      }
    `;
  }
  initPageStylesOnce();

  // =========================================================================
  // DECLARATIVE 60FPS CANVAS ENGINE (Inline, Full v11.2 Layers, DPR=1)
  // =========================================================================
  const bgStage = el("div", { id: "ev-bg-stage", "aria-hidden": "true" });
  const bgCanvas = el("canvas", { id: "ev-bg-canvas", "aria-hidden": "true" });
  const bgCtx = bgCanvas.getContext("2d", { alpha: false });
  const bgVideoWrap = el("div", { id: "ev-bg-video-wrap" });
  const bgVideoEl = el("video", { id: "ev-bg-video", autoplay: "", loop: "", muted: "", playsinline: "" });
  bgVideoEl.muted = true;
  bgVideoEl.loop = true;
  const bgDimVeil = el("div", { id: "ev-bg-dim-veil" });
  bgVideoWrap.append(bgVideoEl, bgDimVeil);
  bgStage.append(bgCanvas, bgVideoWrap);

  const energySeamEl = el("div", { id: "ev-energy-seam", "aria-hidden": "true" });
  const sidebarFrostEl = el("div", { id: "ev-sidebar-frost", "aria-hidden": "true" });
  (document.body || document.documentElement).prepend(bgStage, sidebarFrostEl);
  (document.body || document.documentElement).appendChild(energySeamEl);

  let activeCanvasUnmount = null;
  let bgVideoUrl = null;
  let introVideoUrl = null;
  let activeThemeMeta = null;

  function fillGrad(ctx, W, H, top, bot, mid) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    if (mid) g.addColorStop(0.5, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

function drawCoverImage(ctx, img, W, H, t = 0, px = 0, py = 0, opts = {}) {
  if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight) return false;
  const zoom = 1.055 + Math.sin(t * 0.34) * 0.022;
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = W / Math.max(1, H);
  let dw, dh;
  if (cr > ir) { dw = W * zoom; dh = dw / ir; }
  else { dh = H * zoom; dw = dh * ir; }
  const driftX = Math.sin(t * 0.22) * W * 0.012 + (px || 0) * 14;
  const driftY = Math.cos(t * 0.18) * H * 0.010 + (py || 0) * 10;
  const dx = (W - dw) * 0.5 + driftX;
  const dy = (H - dh) * 0.5 + driftY;
  ctx.save();
  ctx.globalAlpha = opts.opacity ?? 0.94;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, dw, dh);
  const scrim = opts.scrim ?? 0.12;
  if (scrim > 0) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    g.addColorStop(0, `rgba(4, 6, 14, ${(scrim * 0.55).toFixed(3)})`);
    g.addColorStop(1, `rgba(4, 6, 14, ${scrim.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  return true;
}

  function radialBloom(ctx, x, y, r, rgba0, rgba1 = "rgba(0,0,0,0)") {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(r) || r <= 1) return;
    const g = ctx.createRadialGradient(x, y, Math.min(2, r * 0.05), x, y, r);
    g.addColorStop(0, rgba0);
    g.addColorStop(1, rgba1);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function drawEdgeVignette(ctx, W, H, rgb, strength = 0.12) {
    const rOut = Math.hypot(W, H) * 0.62;
    const rIn = Math.min(W, H) * 0.24;
    const g = ctx.createRadialGradient(W * 0.5, H * 0.5, rIn, W * 0.5, H * 0.5, rOut);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.68, `rgba(${rgb}, ${(strength * 0.35).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb}, ${strength.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  function drawSilkWeb(ctx, cx, cy, maxR, spokes, rings, rot, strokeStyle, pulseR = 0, pulseColor = null) {
    if (maxR <= 2) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = Math.max(0.75, Math.min(1.3, maxR / 340));
    ctx.beginPath();
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
    }
    for (let r = 1; r <= rings; r++) {
      const rad = (r / rings) * maxR;
      for (let i = 0; i < spokes; i++) {
        const a1 = (i / spokes) * Math.PI * 2, a2 = ((i + 1) / spokes) * Math.PI * 2, midA = (a1 + a2) * 0.5;
        ctx.moveTo(Math.cos(a1) * rad, Math.sin(a1) * rad);
        ctx.quadraticCurveTo(Math.cos(midA) * rad * 0.87, Math.sin(midA) * rad * 0.87, Math.cos(a2) * rad, Math.sin(a2) * rad);
      }
    }
    ctx.stroke();
    if (pulseR > 0) {
      const pCol = pulseColor || strokeStyle;
      ctx.strokeStyle = pCol; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, pulseR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = pCol;
      const nodeR = Math.max(1.5, Math.min(2.5, maxR / 170));
      for (let i = 0; i < spokes; i += 2) {
        const a = (i / spokes) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * pulseR, Math.sin(a) * pulseR, nodeR, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  function drawLightningArc(ctx, x1, y1, x2, y2, segs, jitter, color, width, branch = false) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1);
    let bx = x1, by = y1;
    for (let i = 1; i < segs; i++) {
      const k = i / segs;
      const nx = x1 + (x2 - x1) * k + (Math.random() - 0.5) * jitter;
      const ny = y1 + (y2 - y1) * k + (Math.random() - 0.5) * jitter;
      ctx.lineTo(nx, ny);
      if (branch && i === Math.floor(segs * 0.5)) { bx = nx; by = ny; }
    }
    ctx.lineTo(x2, y2); ctx.stroke();
    if (branch) {
      ctx.lineWidth = width * 0.55; ctx.beginPath(); ctx.moveTo(bx, by);
      const span = jitter * 4.5, ex = bx + (Math.random() - 0.5) * span, ey = by + (Math.random() - 0.5) * span;
      ctx.lineTo((bx + ex) * 0.5 + (Math.random() - 0.5) * jitter, (by + ey) * 0.5 + (Math.random() - 0.5) * jitter);
      ctx.lineTo(ex, ey); ctx.stroke();
    }
    ctx.restore();
  }
  function drawHexGridEdges(ctx, W, H, rgb, t, edgeFrac = 0.30, maxAlpha = 0.14) {
    const size = clampNum(Math.min(W, H) * 0.045, 16, 44, 32), dx = size * 1.5, dy = size * Math.sqrt(3);
    ctx.save(); ctx.lineWidth = 1;
    for (let col = 0; col <= Math.ceil(W / dx) + 1; col++) {
      const px = col * dx, edgeFactor = Math.max(0, 1 - Math.min(px, W - px) / (W * edgeFrac));
      if (edgeFactor <= 0.05) continue;
      for (let row = 0; row <= Math.ceil(H / dy) + 1; row++) {
        const py = row * dy + (col % 2 ? dy * 0.5 : 0);
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.5 + col * 0.65 + row * 0.5));
        ctx.strokeStyle = `rgba(${rgb}, ${(pulse * edgeFactor * maxAlpha).toFixed(3)})`;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2, hx = px + Math.cos(ang) * (size * 0.84), hy = py + Math.sin(ang) * (size * 0.84);
          if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawHalftoneCorner(ctx, cx, cy, rgb, rMax, t) {
    if (rMax <= 4) return;
    ctx.save(); ctx.fillStyle = `rgba(${rgb}, 0.18)`;
    const step = Math.max(10, Math.round(rMax / 12)), dotMax = Math.max(2.1, rMax / 64);
    for (let y = -rMax; y <= rMax; y += step) {
      for (let x = -rMax; x <= rMax; x += step) {
        const d = Math.hypot(x, y);
        if (d > rMax) continue;
        const rad = Math.max(0.6, (1 - d / rMax) * dotMax * (0.75 + 0.25 * Math.sin(t * 2 + d * 0.03)));
        ctx.beginPath(); ctx.arc(cx + x, cy + y, rad, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function mountDeclarativeTheme(canvas, ctx, spec) {
    const layers = Array.isArray(spec.layers) ? spec.layers : [];
    const bg = spec.bg || ["#030713", "#071024", "#040a18"];
    let bgImg = null;
    if (spec.bgImage && typeof Image !== "undefined") {
      bgImg = new Image();
      const cleanRel = spec.bgImage.replace(/^\//, "");
      let resolvedUrl = /^https?:|^data:/i.test(spec.bgImage) ? spec.bgImage : (HUB_BASE + cleanRel);
      try {
        if (!/^https?:|^data:/i.test(spec.bgImage) && typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.getURL === "function") {
          resolvedUrl = chrome.runtime.getURL(cleanRel);
        }
      } catch {}
      if (/^https?:/i.test(resolvedUrl)) bgImg.crossOrigin = "anonymous";
      bgImg.src = resolvedUrl;
    }
    const rainSplashes = [];
    const rainRings = [];
    let cachedDockRect = null;
    let lastDockCheck = 0;
    const blooms = Array.isArray(spec.blooms) ? spec.blooms : [];
    const vigRgb = spec.vignetteRgb || spec.accentRgb || "0, 229, 255";
    const vigAlpha = spec.vignetteAlpha ?? 0.12;

    const pools = layers.map((layer) => {
      const count = clampNum(layer.count ?? 30, 1, 160, 30);
      switch (layer.type) {
        case "sparks":
        case "fireflies":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.0005, vy: (Math.random() - 0.5) * 0.0005, r: (layer.minR ?? 0.9) + Math.random() * (layer.maxR ?? 2.1), p: Math.random() * Math.PI * 2 }));
        case "stars":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random() * (layer.maxY ?? 1), s: 0.6 + Math.random() * 1.6, p: Math.random() * Math.PI * 2, c: layer.colors ? layer.colors[Math.floor(Math.random() * layer.colors.length)] : "#ffffff" }));
        case "rain":
          return Array.from({ length: count }, (_, i) => ({ x: Math.random(), y: Math.random(), lenFrac: 0.018 + Math.random() * 0.034, sp: 0.011 + Math.random() * 0.016, depth: i % 2 === 0 ? 1 : 0.6, c: layer.colors ? layer.colors[i % layer.colors.length] : (layer.color || "rgba(186,230,253,0.38)") }));
        case "petals":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), vx: 0.00065 + Math.random() * 0.0008, vy: 0.00048 + Math.random() * 0.0008, sz: 4.2 + Math.random() * 4.5, p: Math.random() * Math.PI * 2, c: layer.colors ? layer.colors[Math.floor(Math.random() * layer.colors.length)] : "rgba(251,113,133,0.72)" }));
        case "speedLines":
          return Array.from({ length: count }, (_, i) => ({ side: i % 2, x: Math.random(), y: Math.random(), lenFrac: 0.04 + Math.random() * 0.09, sp: 0.018 + Math.random() * 0.026, w: 0.8 + Math.random() * 1.4, a: 0.16 + Math.random() * 0.34 }));
        case "koi":
          return Array.from({ length: count }, (_, i) => ({ x: Math.random(), y: i < 2 ? 0.14 + i * 0.13 : 0.68 + (i - 2) * 0.11, vx: (i % 2 ? -1 : 1) * (0.00048 + Math.random() * 0.00038), sz: 0.82 + Math.random() * 0.42, phase: i * 1.45, hue: i % 2 ? "#fb923c" : "#f8fafc", spot: i % 2 ? "#fff7ed" : "#ef4444" }));
        case "jellyfish":
          return Array.from({ length: count }, (_, i) => ({ x: i % 2 === 0 ? 0.09 + i * 0.055 : 0.78 + (i % 2) * 0.11, y: 0.24 + (i % 3) * 0.25, sz: 0.74 + Math.random() * 0.44, p: i * 1.7, c: i % 2 ? "#f472b6" : "#38bdf8" }));
        case "shoots":
          return Array.from({ length: count }, (_, i) => ({ x: Math.random() * 0.72, y: Math.random() * 0.34, life: i * 1.65 }));
        case "grain":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), a: 0.04 + Math.random() * 0.08 }));
        case "gwenDecor":
          return Array.from({ length: 14 }, (_, i) => ({ x: i % 2 === 0 ? 0.04 + Math.random() * 0.22 : 0.74 + Math.random() * 0.22, y: Math.random(), rFrac: 0.03 + Math.random() * 0.055, p: Math.random() * Math.PI * 2, c: i % 3 === 0 ? "255, 46, 147" : (i % 3 === 1 ? "34, 211, 238" : "248, 250, 252") }));
        default: return [];
      }
    });

    const s = { W: 1, H: 1, time: 0, lastTs: 0, speed: state.speed, dim: state.dim, mouseX: 0, mouseY: 0, targetMouseX: 0, targetMouseY: 0, tingBurst: 0, paused: false, unmounted: false };
    let rafId = null;

    const bgCache = document.createElement("canvas");
    const bgCtx = bgCache.getContext("2d", { alpha: false });
    function rebuildBgCache() {
      if (!bgCtx || s.W < 1 || s.H < 1) return;
      bgCache.width = s.W; bgCache.height = s.H;
      fillGrad(bgCtx, s.W, s.H, bg[0], bg[1] || bg[0], bg[2]);
      for (let i = 0; i < blooms.length; i++) {
        const b = blooms[i];
        radialBloom(bgCtx, (b.x ?? 0.5) * s.W, (b.y ?? 0.5) * s.H, (b.r ?? 0.4) * s.W, b.color);
      }
      if (vigAlpha > 0) drawEdgeVignette(bgCtx, s.W, s.H, vigRgb, vigAlpha);
    }

    function syncSize() {
      if (s.unmounted) return;
      const scale = 0.56;
      s.W = Math.max(1, Math.round((window.innerWidth || 1280) * scale));
      s.H = Math.max(1, Math.round((window.innerHeight || 720) * scale));
      if (canvas.width !== s.W) canvas.width = s.W;
      if (canvas.height !== s.H) canvas.height = s.H;
      rebuildBgCache();
    }
    syncSize();
    window.addEventListener("resize", syncSize, { passive: true });

    function renderFrame() {
      const { W, H, time: t } = s;
      const minDim = Math.min(W, H), maxR = Math.hypot(W, H) * 0.56;
      const px = s.mouseX * W * 0.012, py = s.mouseY * H * 0.012;

      if (bgCache.width === W && bgCache.height === H) {
        ctx.drawImage(bgCache, 0, 0);
      if (bgImg) drawCoverImage(ctx, bgImg, W, H, t, px, py, { opacity: spec.bgImageOpacity ?? 0.94, scrim: spec.bgImageScrim ?? 0.12 });
      } else {
        fillGrad(ctx, W, H, bg[0], bg[1] || bg[0], bg[2]);
      }

      for (let li = 0; li < layers.length; li++) {
        const l = layers[li], pool = pools[li];
        switch (l.type) {
          case "web": {
            const r = maxR * (l.radius ?? 0.65);
            drawSilkWeb(ctx, (l.x ?? 0.88) * W + px * (l.px ?? 0.5), (l.y ?? 0.14) * H + py * (l.py ?? 0.5), r, l.spokes ?? 14, l.rings ?? 6, t * (l.rotSpeed ?? 0.022), l.stroke || "rgba(0,229,255,0.16)", l.pulseSpeed ? (t * maxR * l.pulseSpeed) % r : 0, l.pulseColor || null);
            break;
          }
          case "corners": {
            const pad = Math.max(12, minDim * 0.024), arm = Math.max(18, minDim * 0.04);
            ctx.save(); ctx.strokeStyle = l.color || "rgba(0,229,255,0.28)"; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad);
            ctx.moveTo(W - pad, H - pad - arm); ctx.lineTo(W - pad, H - pad); ctx.lineTo(W - pad - arm, H - pad);
            ctx.stroke(); ctx.restore();
            break;
          }
          case "halftone":
            drawHalftoneCorner(ctx, (l.x ?? 0.93) * W, (l.y ?? 0.11) * H, l.rgb || "255,46,147", minDim * (l.rFrac ?? 0.24), t + (l.phase ?? 0));
            break;
          case "gwenDecor": {
            for (let i = 0; i < pool.length; i++) {
              const sp = pool[i];
              radialBloom(ctx, sp.x * W + Math.sin(t * 0.45 + sp.p) * W * 0.014 + px * 0.35, sp.y * H + Math.cos(t * 0.38 + sp.p) * H * 0.016 + py * 0.35, sp.rFrac * W * 2.1, `rgba(${sp.c}, 0.17)`);
            }
            ctx.save(); ctx.lineWidth = Math.max(1.2, minDim * 0.0022);
            ctx.strokeStyle = "rgba(255,46,147,0.28)";
            ctx.beginPath(); ctx.moveTo(0, H * 0.20); ctx.quadraticCurveTo(W * 0.14, H * 0.12 + py, W * 0.22, 0); ctx.stroke();
            ctx.strokeStyle = "rgba(34,211,238,0.26)";
            ctx.beginPath(); ctx.moveTo(W, H * 0.80); ctx.quadraticCurveTo(W * 0.86, H * 0.88 - py, W * 0.78, H); ctx.stroke();
            ctx.restore();
            break;
          }
          case "cape2099": {
            ctx.save();
            for (let side = 0; side < 2; side++) {
              const xEdge = side === 0 ? 0 : W, dir = side === 0 ? 1 : -1;
              ctx.strokeStyle = "rgba(255,30,66,0.20)"; ctx.lineWidth = Math.max(0.9, minDim * 0.0014);
              for (let r = 0; r < 9; r++) {
                const yBase = H * (0.06 + r * 0.11);
                const span = W * (0.075 + (r % 3) * 0.025) + Math.sin(t * 1.4 + r + side) * (W * 0.012);
                ctx.beginPath(); ctx.moveTo(xEdge, yBase); ctx.lineTo(xEdge + dir * span, yBase + (side === 0 ? H * 0.036 : -H * 0.036)); ctx.stroke();
              }
              ctx.fillStyle = "rgba(255,30,66,0.36)";
              const tw = Math.max(8, W * 0.013), th = Math.max(3, minDim * 0.007);
              for (let k = 0; k < 5; k++) {
                const ty = H * (0.28 + k * 0.10) + py * 0.3;
                ctx.beginPath(); ctx.moveTo(xEdge, ty - th); ctx.lineTo(xEdge + dir * tw, ty); ctx.lineTo(xEdge, ty + th); ctx.closePath(); ctx.fill();
              }
            }
            ctx.strokeStyle = "rgba(255,30,66,0.44)"; ctx.lineWidth = Math.max(1, minDim * 0.0015);
            const beamSpan = W * 0.28;
            for (let i = 0; i < 6; i++) {
              const sh = (t * beamSpan * 0.22 + i * (beamSpan * 0.17)) % beamSpan;
              ctx.beginPath(); ctx.moveTo(W * 0.66 + sh * 0.55, 0); ctx.lineTo(W, H * 0.34 - sh * 0.25); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(0, H * 0.66 + sh * 0.25); ctx.lineTo(W * 0.34 - sh * 0.55, H); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "hoodie": {
            ctx.save();
            const step = Math.max(36, W * 0.06), off = (t * step * 0.45) % step;
            ctx.strokeStyle = "rgba(59,130,246,0.15)"; ctx.lineWidth = 1.1;
            for (let x = -H; x < W + H; x += step) { ctx.beginPath(); ctx.moveTo(x + off, 0); ctx.lineTo(x + off - H * 0.45, H); ctx.stroke(); }
            ctx.setLineDash([Math.max(4, minDim * 0.01), Math.max(3, minDim * 0.008)]);
            ctx.strokeStyle = "rgba(244,63,94,0.40)"; ctx.lineWidth = Math.max(1.2, minDim * 0.002);
            ctx.beginPath(); ctx.moveTo(0, H * 0.18); ctx.lineTo(W * 0.16, 0); ctx.moveTo(W, H * 0.82); ctx.lineTo(W * 0.84, H); ctx.stroke();
            ctx.setLineDash([]);
            const pad = Math.max(10, W * 0.016), bw = Math.max(4, W * 0.006), bgap = Math.max(8, W * 0.011), bh = Math.max(10, H * 0.022);
            for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "rgba(59,130,246,0.42)" : "rgba(244,63,94,0.38)"; ctx.fillRect(pad + i * bgap, H - pad - bh, bw, bh); }
            const bSpan = W + W * 0.4, sweepX = ((t * bSpan * 0.12) % bSpan) - W * 0.2, beamW = Math.max(40, W * 0.075);
            const sg = ctx.createLinearGradient(sweepX - beamW * 0.7, 0, sweepX + beamW * 0.7, H * 0.5);
            sg.addColorStop(0, "rgba(37,99,235,0)"); sg.addColorStop(0.5, "rgba(59,130,246,0.18)"); sg.addColorStop(1, "rgba(244,63,94,0)");
            ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(sweepX, 0); ctx.lineTo(sweepX + beamW, 0); ctx.lineTo(sweepX - H * 0.34 + beamW, H); ctx.lineTo(sweepX - H * 0.34, H); ctx.closePath(); ctx.fill();
            ctx.restore();
            break;
          }
          case "noirLights": {
            ctx.save();
            const c1 = ctx.createRadialGradient(W * 0.86 + px * 0.3, -20, 8, W * 0.84, H * 0.35, H * 0.72);
            c1.addColorStop(0, "rgba(244,244,245,0.25)"); c1.addColorStop(0.45, "rgba(212,212,216,0.08)"); c1.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(W * 0.86, 0); ctx.lineTo(W * 0.62, H); ctx.lineTo(W * 1.05, H); ctx.closePath(); ctx.fill();
            const c2 = ctx.createRadialGradient(W * 0.14 - px * 0.2, -20, 8, W * 0.16, H * 0.32, H * 0.62);
            c2.addColorStop(0, "rgba(228,228,231,0.18)"); c2.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(W * 0.14, 0); ctx.lineTo(-W * 0.05, H); ctx.lineTo(W * 0.34, H); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "rgba(0,0,0,0.40)";
            const sMax = W * 0.08, sStep = Math.max(8, H * 0.02), sH = Math.max(2.5, H * 0.007);
            for (let st = 0; st < 5; st++) {
              const sw = Math.max(12, sMax - st * W * 0.01);
              ctx.fillRect(0, sStep + st * sStep, sw, sH);
              ctx.fillRect(W - sw, H - sStep * 5 + st * sStep, sw, sH);
            }
            for (let i = 0; i < 4; i++) radialBloom(ctx, ((i * W * 0.32 + t * W * 0.012) % (W * 1.3)) - W * 0.15, H * (0.78 + (i % 2) * 0.12), Math.max(55, W * 0.14), "rgba(212,212,216,0.07)");
            if (Math.sin(t * 9.7) > 0.82) {
              const sx = W * (0.08 + ((t * 0.37) % 0.14));
              ctx.strokeStyle = "rgba(244,244,245,0.16)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + 2, H); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "hex":
            drawHexGridEdges(ctx, W, H, l.rgb || "45,212,191", t * (l.speed ?? 1.2), l.edgeFrac ?? 0.30, l.alpha ?? 0.16);
            break;
          case "tendrils": {
            ctx.save(); ctx.lineCap = "round"; const cnt = l.count ?? 12;
            for (let i = 0; i < cnt; i++) {
              const fromLeft = i % 2 === 0, row = Math.floor(i / 2), y0 = (H / (cnt * 0.5 + 0.5)) * (row + 0.55);
              const reach = W * (0.08 + Math.sin(t * 1.15 + i * 1.7) * 0.03), sw1 = Math.cos(t * 1.35 + i * 1.3) * (H * 0.04), sw2 = Math.sin(t * 1.65 + i * 2.1) * (H * 0.03);
              const sx = fromLeft ? -14 : W + 14, c1x = fromLeft ? reach * 0.42 : W - reach * 0.42, c2x = fromLeft ? reach * 0.78 : W - reach * 0.78, ex = fromLeft ? reach : W - reach;
              const w = Math.max(5, minDim * 0.02 - (i % 3) * (minDim * 0.003));
              ctx.strokeStyle = l.outerColor || "rgba(82,82,91,0.28)"; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(sx, y0); ctx.bezierCurveTo(c1x, y0 + sw1, c2x, y0 - sw2, ex, y0 + sw1 * 0.2); ctx.stroke();
              ctx.strokeStyle = l.coreColor || "#030305"; ctx.lineWidth = w; ctx.stroke();
              ctx.strokeStyle = l.veinColor || "rgba(228,228,231,0.36)"; ctx.lineWidth = Math.max(0.9, minDim * 0.0018); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "shockwaves": {
            ctx.save();
            const maxP = Math.max(W, H) * 0.42;
            for (let i = 0; i < 4; i++) {
              const rad = ((t * maxP * 0.1 + i * (maxP * 0.25)) % maxP), alpha = Math.max(0, 1 - rad / maxP) * 0.26;
              ctx.strokeStyle = `rgba(248,250,252,${alpha.toFixed(3)})`; ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.arc(W * 0.86 + px * 0.3, H * 0.24 + py * 0.3, rad, 0, Math.PI * 2); ctx.stroke();
              ctx.strokeStyle = `rgba(125,211,252,${(alpha * 0.85).toFixed(3)})`;
              ctx.beginPath(); ctx.arc(W * 0.14 - px * 0.3, H * 0.78 - py * 0.3, rad * 0.82, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "cloakBands": {
            ctx.save();
            const bH = Math.max(18, H * 0.042), total = H + bH * 3.5;
            for (let i = 0; i < 3; i++) {
              const ry = ((t * total * 0.09 + i * (H / 3)) % total) - bH;
              const g = ctx.createLinearGradient(0, ry - bH, 0, ry + bH);
              g.addColorStop(0, "rgba(45,212,191,0)"); g.addColorStop(0.45, "rgba(45,212,191,0.15)");
              g.addColorStop(0.65, "rgba(56,189,248,0.10)"); g.addColorStop(1, "rgba(14,165,233,0)");
              ctx.fillStyle = g; ctx.fillRect(0, ry - bH, W, bH * 2);
              ctx.strokeStyle = "rgba(153,246,228,0.20)"; ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "synthwave": {
            ctx.save();
            for (let i = 0; i < 6; i++) {
              const y = H * (0.12 + i * 0.15) + Math.sin(t * 0.9 + i) * (H * 0.014);
              const g = ctx.createLinearGradient(0, y, W, y);
              g.addColorStop(0, "rgba(168,85,247,0)");
              g.addColorStop(0.5, i % 2 ? "rgba(168,85,247,0.16)" : "rgba(236,72,153,0.14)");
              g.addColorStop(1, "rgba(236,72,153,0)");
              ctx.fillStyle = g; ctx.fillRect(0, y, W, 2);
            }
            if (Math.sin(t * 14) > 0.72) {
              const gy = ((Math.sin(t * 47.3) * 0.5 + 0.5) * H);
              ctx.fillStyle = "rgba(168,85,247,0.24)"; ctx.fillRect(0, gy, W * 0.25, 3);
              ctx.fillStyle = "rgba(74,222,128,0.22)"; ctx.fillRect(W * 0.75, gy + 5, W * 0.25, 2);
            }
            ctx.restore();
            break;
          }
          case "waldos": {
            ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
            [[0, H * 0.14, W * 0.11, H * 0.22, W * 0.19, H * 0.34], [0, H * 0.86, W * 0.10, H * 0.76, W * 0.18, H * 0.65], [W, H * 0.14, W * 0.89, H * 0.22, W * 0.81, H * 0.34], [W, H * 0.86, W * 0.90, H * 0.76, W * 0.82, H * 0.65]].forEach(([x0, y0, x1, y1, x2, y2], i) => {
              const jx = Math.sin(t * 1.2 + i) * (W * 0.006);
              ctx.strokeStyle = l.outerColor || "rgba(245,158,11,0.28)"; ctx.lineWidth = Math.max(3, minDim * 0.007);
              ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + jx, y1); ctx.lineTo(x2 + jx * 0.6, y2); ctx.stroke();
              ctx.strokeStyle = l.coreColor || "rgba(254,240,138,0.52)"; ctx.lineWidth = Math.max(1, minDim * 0.0022); ctx.stroke();
              ctx.fillStyle = l.jointColor || "rgba(220,38,38,0.72)"; ctx.beginPath(); ctx.arc(x1 + jx, y1, Math.max(2, minDim * 0.0036), 0, Math.PI * 2); ctx.fill();
            });
            ctx.restore();
            break;
          }
          case "reticle": {
            ctx.save(); ctx.translate(W * 0.5 + px * 0.35, H * 0.5 + py * 0.35);
            const R1 = minDim * 0.44; ctx.strokeStyle = l.color || "rgba(220,38,38,0.34)"; ctx.lineWidth = Math.max(1.2, minDim * 0.0022);
            ctx.beginPath(); ctx.arc(0, 0, R1, t * 0.24, t * 0.24 + Math.PI * 0.38); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, R1, t * 0.24 + Math.PI, t * 0.24 + Math.PI * 1.38); ctx.stroke();
            ctx.restore();
            break;
          }
          case "portal": {
            ctx.save(); ctx.translate((l.x ?? 0.87) * W + px * 0.45, (l.y ?? 0.48) * H + py * 0.45);
            const baseR = minDim * (l.rFrac ?? 0.075);
            for (let i = 0; i < 4; i++) {
              ctx.save(); ctx.rotate(t * (i % 2 ? 0.36 : -0.26));
              ctx.strokeStyle = i % 2 ? (l.c1 || "rgba(255,30,66,0.44)") : (l.c2 || "rgba(59,130,246,0.38)");
              ctx.lineWidth = i === 1 ? Math.max(1.5, minDim * 0.0024) : Math.max(1, minDim * 0.0014);
              ctx.setLineDash([Math.max(5, minDim * 0.014 + i * 5), Math.max(3, minDim * 0.008)]);
              ctx.beginPath(); ctx.arc(0, 0, baseR + i * (minDim * 0.044), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
            }
            ctx.setLineDash([]); ctx.restore();
            break;
          }
          case "coronaArcs": {
            const seed = Math.floor(t * 9), jBig = Math.max(6, minDim * 0.016), jMid = Math.max(4, minDim * 0.010);
            for (let k = 0; k < 2; k++) {
              const ax1 = k === 0 ? W * (0.76 + 0.04 * Math.sin(seed + k)) : W * 0.04, ay1 = k === 0 ? H * 0.02 : H * (0.70 + 0.05 * Math.cos(seed));
              const ax2 = k === 0 ? W * 0.96 : W * (0.24 + 0.04 * Math.sin(seed + 2)), ay2 = k === 0 ? H * (0.28 + 0.04 * Math.cos(seed)) : H * 0.98;
              drawLightningArc(ctx, ax1, ay1, ax2, ay2, 7, jBig, "rgba(251,146,60,0.36)", Math.max(2, minDim * 0.0032), false);
              drawLightningArc(ctx, ax1, ay1, ax2, ay2, 7, jMid, "rgba(253,224,71,0.72)", Math.max(0.9, minDim * 0.0014), false);
            }
            break;
          }
          case "lightning": {
            const jBig = Math.max(6, minDim * 0.016);
            if (Math.random() < (l.chance ?? 0.35)) {
              const side = Math.floor(Math.random() * 4);
              let x1, y1, x2, y2;
              if (side === 0) { x1 = Math.random() * W; y1 = 0; x2 = x1 + (Math.random() - 0.5) * W * 0.18; y2 = H * 0.18; }
              else if (side === 1) { x1 = W; y1 = Math.random() * H; x2 = W * 0.84; y2 = y1 + (Math.random() - 0.5) * H * 0.2; }
              else if (side === 2) { x1 = Math.random() * W; y1 = H; x2 = x1 + (Math.random() - 0.5) * W * 0.18; y2 = H * 0.82; }
              else { x1 = 0; y1 = Math.random() * H; x2 = W * 0.16; y2 = y1 + (Math.random() - 0.5) * H * 0.2; }
              drawLightningArc(ctx, x1, y1, x2, y2, 8, jBig, l.outerColor || "rgba(251,146,60,0.52)", Math.max(2.2, minDim * 0.004), true);
              drawLightningArc(ctx, x1, y1, x2, y2, 8, jBig * 0.7, l.coreColor || "rgba(253,224,71,0.92)", Math.max(1.0, minDim * 0.0018), false);
            }
            break;
          }
          case "radar": {
            const rgb = l.rgb || "34,197,94";
            ctx.save();
            const gStepX = Math.max(18, W * 0.025), gStepY = Math.max(20, H * 0.04);
            ctx.strokeStyle = `rgba(${rgb}, 0.08)`; ctx.lineWidth = 1;
            for (let x = 0; x < W * 0.24; x += gStepX) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let x = W; x > W * 0.76; x -= gStepX) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += gStepY) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * 0.18, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.82, y); ctx.lineTo(W, y); ctx.stroke(); }
            const rx = (l.x ?? 0.84) * W + px * 0.35, ry = (l.y ?? 0.32) * H + py * 0.35, rMax = Math.max(36, minDim * (l.rFrac ?? 0.18));
            for (let r = 1; r <= 4; r++) { ctx.strokeStyle = `rgba(${rgb}, ${(0.10 + r * 0.04).toFixed(2)})`; ctx.beginPath(); ctx.arc(rx, ry, (r / 4) * rMax, 0, Math.PI * 2); ctx.stroke(); }
            const sweep = t * 1.15, cone = ctx.createRadialGradient(rx, ry, 2, rx, ry, rMax);
            cone.addColorStop(0, `rgba(${rgb}, 0.36)`); cone.addColorStop(1, `rgba(${rgb}, 0.02)`);
            ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.arc(rx, ry, rMax, sweep - 0.55, sweep); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = l.beamColor || "rgba(134,239,172,0.75)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(sweep) * rMax, ry + Math.sin(sweep) * rMax); ctx.stroke();
            for (let b = 0; b < 3; b++) {
              const bAng = b * 2.1 + 0.5, bDist = rMax * (0.36 + b * 0.22), diff = (((sweep - bAng) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
              if (diff < 2.2) {
                const pingA = (1 - diff / 2.2) * 0.88, bx = rx + Math.cos(bAng) * bDist, by = ry + Math.sin(bAng) * bDist, boxHalf = Math.max(4, minDim * 0.007);
                ctx.fillStyle = `rgba(134,239,172,${pingA.toFixed(2)})`; ctx.beginPath(); ctx.arc(bx, by, Math.max(2, minDim * 0.0032), 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = `rgba(${rgb},${(pingA * 0.65).toFixed(2)})`; ctx.strokeRect(bx - boxHalf, by - boxHalf, boxHalf * 2, boxHalf * 2);
              }
            }
            ctx.fillStyle = `rgba(${rgb}, 0.38)`; const barGap = Math.max(6, H * 0.015);
            for (let i = 0; i < 14; i++) { const bw = W * (0.006 + (Math.sin(t * 2.1 + i * 0.7) * 0.5 + 0.5) * 0.014); ctx.fillRect(W - W * 0.01 - bw, H * 0.60 + i * barGap, bw, 2); }
            ctx.restore();
            break;
          }
          case "sense": {
            const alertPulse = 0.5 + 0.5 * Math.sin(t * 3.8), boost = Math.min(1, s.tingBurst), maxCR = minDim * 0.28;
            ctx.save();
            [[0, 0, 0, Math.PI * 0.5], [W, 0, Math.PI * 0.5, Math.PI], [W, H, Math.PI, Math.PI * 1.5], [0, H, Math.PI * 1.5, Math.PI * 2]].forEach(([cx2, cy2, a0, a1], cIdx) => {
              for (let r = 0; r < 3; r++) {
                const rad = ((t * maxCR * 0.28 + r * maxCR * 0.31 + cIdx * maxCR * 0.1) % maxCR) + minDim * 0.03;
                const al = Math.max(0, 1 - rad / (maxCR + minDim * 0.04)) * (0.30 + boost * 0.30);
                ctx.strokeStyle = r % 2 === 0 ? `rgba(255,87,34,${al.toFixed(3)})` : `rgba(250,204,21,${(al * 0.88).toFixed(3)})`;
                ctx.lineWidth = Math.max(1.2, minDim * 0.002); ctx.beginPath();
                for (let st = 0; st <= 18; st++) {
                  const ang = a0 + (a1 - a0) * (st / 18), rr = rad + Math.sin(ang * 14 + t * 5 + r) * (minDim * 0.007 + boost * minDim * 0.008);
                  if (st === 0) ctx.moveTo(cx2 + Math.cos(ang) * rr, cy2 + Math.sin(ang) * rr); else ctx.lineTo(cx2 + Math.cos(ang) * rr, cy2 + Math.sin(ang) * rr);
                }
                ctx.stroke();
              }
            });
            const ting = Math.max(boost, alertPulse > 0.88 ? 0.48 : 0.16);
            ctx.strokeStyle = `rgba(250,204,21,${(ting * 0.85).toFixed(3)})`; ctx.lineWidth = Math.max(1.1, minDim * 0.0019);
            for (let i = 0; i < 6; i++) {
              const ang = -0.35 + (i / 5) * 0.7, ox = i < 3 ? W * 0.05 : W * 0.95, dir = i < 3 ? 1 : -1, oy = H * (0.20 + (i % 3) * 0.28), len = W * (0.045 + ting * 0.06);
              ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + dir * len * 0.35, oy + Math.sin(ang) * H * 0.02 - H * 0.012); ctx.lineTo(ox + dir * len * 0.65, oy + Math.sin(ang) * H * 0.02 + H * 0.010); ctx.lineTo(ox + dir * len, oy + Math.sin(ang) * H * 0.03); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "mandala": {
            const drawRing = (cx2, cy2, rad, dir) => {
              ctx.save(); ctx.translate(cx2, cy2); ctx.rotate(t * 0.14 * dir);
              ctx.strokeStyle = l.color || "rgba(234,179,8,0.32)"; ctx.lineWidth = Math.max(1, minDim * 0.0014);
              ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2); ctx.stroke();
              for (let sq = 0; sq < 2; sq++) { ctx.save(); ctx.rotate(sq * Math.PI * 0.25); const side = rad * 0.84 * Math.SQRT2; ctx.strokeRect(-side * 0.5, -side * 0.5, side, side); ctx.restore(); }
              ctx.strokeStyle = "rgba(234,179,8,0.42)";
              for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * rad * 0.86, Math.sin(a) * rad * 0.86); ctx.lineTo(Math.cos(a) * rad * 0.98, Math.sin(a) * rad * 0.98); ctx.stroke(); }
              ctx.restore();
            };
            drawRing(W * 0.87 + px * 0.4, H * 0.24 + py * 0.4, minDim * 0.16, 1);
            drawRing(W * 0.12 - px * 0.3, H * 0.82 - py * 0.3, minDim * 0.125, -1.2);
            ctx.save();
            const x1 = W * 0.015, x2 = W * 0.036, x3 = W * 0.025, x4 = W * 0.046;
            ctx.strokeStyle = "rgba(234,179,8,0.26)"; ctx.lineWidth = Math.max(0.9, minDim * 0.0013);
            ctx.beginPath();
            ctx.moveTo(x1, H * 0.12); ctx.lineTo(x1, H * 0.34); ctx.lineTo(x2, H * 0.40); ctx.lineTo(x2, H * 0.62);
            ctx.moveTo(x3, H * 0.16); ctx.lineTo(x3, H * 0.30); ctx.lineTo(x4, H * 0.36);
            ctx.moveTo(W - x1, H * 0.88); ctx.lineTo(W - x1, H * 0.60); ctx.lineTo(W - x2, H * 0.54);
            ctx.moveTo(W - x3, H * 0.82); ctx.lineTo(W - x3, H * 0.65); ctx.lineTo(W - x4, H * 0.59);
            ctx.stroke();
            ctx.fillStyle = "rgba(254,240,138,0.50)"; const nr = Math.max(1.6, minDim * 0.0026);
            [[x2, H * 0.62], [x4, H * 0.36], [W - x2, H * 0.54], [W - x4, H * 0.59]].forEach(([nx, ny]) => { ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill(); });
            ctx.restore();
            break;
          }
          case "circuit": {
            ctx.save(); const mx = Math.max(8, W * 0.014), ix = Math.max(20, W * 0.038);
            const rails = [
              [[mx, H * 0.08], [mx, H * 0.36], [ix, H * 0.42], [ix, H * 0.74], [mx, H * 0.80], [mx, H * 0.94]],
              [[W - mx, H * 0.06], [W - mx, H * 0.26], [W - ix, H * 0.33], [W - ix, H * 0.68], [W - mx, H * 0.75], [W - mx, H * 0.94]],
              [[W * 0.08, mx], [W * 0.28, mx], [W * 0.32, ix], [W * 0.44, ix]],
              [[W * 0.92, H - mx], [W * 0.72, H - mx], [W * 0.68, H - ix], [W * 0.56, H - ix]]
            ];
            rails.forEach((pts, rIdx) => {
              ctx.strokeStyle = l.color || "rgba(74,222,128,0.28)"; ctx.lineWidth = Math.max(1.1, minDim * 0.0016);
              ctx.beginPath(); pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
              const prog = ((t * 0.45 + rIdx * 0.27) % 1) * (pts.length - 1), seg = Math.floor(prog), frac = prog - seg, p0 = pts[seg], p1 = pts[Math.min(pts.length - 1, seg + 1)];
              const lx = p0[0] + (p1[0] - p0[0]) * frac, ly = p0[1] + (p1[1] - p0[1]) * frac;
              radialBloom(ctx, lx, ly, Math.max(10, minDim * 0.028), l.pulseColor || "rgba(74,222,128,0.56)");
              ctx.fillStyle = "#dcfce7"; ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.8, minDim * 0.0028), 0, Math.PI * 2); ctx.fill();
            });
            const maxRing = minDim * 0.21, cOff = Math.max(16, minDim * 0.04);
            for (let i = 0; i < 3; i++) {
              const sr = ((t * maxRing * 0.24 + i * (maxRing * 0.33)) % maxRing), sa = Math.max(0, 1 - sr / maxRing) * 0.24;
              ctx.strokeStyle = `rgba(74,222,128,${sa.toFixed(3)})`; ctx.lineWidth = 1.2;
              ctx.beginPath(); ctx.arc(W - cOff, cOff, sr, Math.PI * 0.5, Math.PI); ctx.stroke();
              ctx.beginPath(); ctx.arc(cOff, H - cOff, sr, Math.PI * 1.5, Math.PI * 2); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "blueprint": {
            ctx.save(); ctx.strokeStyle = l.color || "rgba(148,163,184,0.08)"; ctx.lineWidth = 1;
            const gStep = Math.max(18, minDim * 0.04);
            for (let x = 0; x <= W; x += gStep) { if (x > W * 0.25 && x < W * 0.75) continue; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y <= H; y += gStep) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * 0.24, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.76, y); ctx.lineTo(W, y); ctx.stroke(); }
            ctx.strokeStyle = "rgba(148,163,184,0.26)"; const tickStep = Math.max(10, W * 0.012);
            for (let i = 0; i * tickStep < W; i++) {
              const x = i * tickStep; if (x < W * 0.03 || x > W * 0.97 || (x > W * 0.30 && x < W * 0.70)) continue;
              ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, i % 5 === 0 ? Math.max(6, H * 0.013) : Math.max(3, H * 0.006)); ctx.stroke();
            }
            const bx = W * 0.85 + px * 0.35, by = H * 0.26 + py * 0.35;
            ctx.strokeStyle = "rgba(148,163,184,0.32)"; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(bx, by, minDim * 0.095, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(bx, by, minDim * 0.128, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
            ctx.beginPath(); ctx.moveTo(bx - minDim * 0.15, by); ctx.lineTo(bx + minDim * 0.15, by); ctx.moveTo(bx, by - minDim * 0.15); ctx.lineTo(bx, by + minDim * 0.15); ctx.stroke();
            ctx.fillStyle = "rgba(148,163,184,0.36)"; const pGap = Math.max(6, H * 0.014);
            for (let i = 0; i < 12; i++) { const psi = W * (0.012 + (Math.sin(t * 1.6 + i * 0.5) * 0.5 + 0.5) * 0.025); ctx.fillRect(W - W * 0.014 - psi, H * 0.62 + i * pGap, psi, 2.5); }
            ctx.restore();
            break;
          }
          case "claws": {
            const pulse = 0.26 + 0.44 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 3);
            ctx.save(); ctx.lineCap = "round";
            for (let k = 0; k < 3; k++) {
              ctx.strokeStyle = `rgba(${l.rgb1 || "236,72,153"}, ${pulse.toFixed(3)})`; ctx.lineWidth = Math.max(1.5, minDim * 0.003);
              ctx.beginPath(); ctx.moveTo(W * 0.97 - k * W * 0.014, H * 0.12 + k * H * 0.018); ctx.lineTo(W * 0.82 - k * W * 0.014, H * 0.42 + k * H * 0.018); ctx.stroke();
              ctx.strokeStyle = `rgba(255,255,255,${(pulse * 0.65).toFixed(3)})`; ctx.lineWidth = Math.max(0.7, minDim * 0.001); ctx.stroke();
              ctx.strokeStyle = `rgba(${l.rgb2 || "168,85,247"}, ${pulse.toFixed(3)})`; ctx.lineWidth = Math.max(1.5, minDim * 0.003);
              ctx.beginPath(); ctx.moveTo(W * 0.03 + k * W * 0.014, H * 0.88 - k * H * 0.018); ctx.lineTo(W * 0.18 + k * W * 0.014, H * 0.58 - k * H * 0.018); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "armorRibs": {
            ctx.save(); ctx.strokeStyle = "rgba(147,197,253,0.24)"; ctx.lineWidth = 1.4;
            for (let i = 0; i < 4; i++) {
              const dy = H * (0.20 + i * 0.18);
              ctx.beginPath(); ctx.moveTo(0, dy); ctx.quadraticCurveTo(W * 0.12, dy - H * 0.024, W * 0.22, dy + H * 0.008); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(W, dy); ctx.quadraticCurveTo(W * 0.88, dy + H * 0.024, W * 0.78, dy - H * 0.008); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "speedLines": {
            ctx.save(); ctx.lineCap = "round"; const laneW = W * 0.28;
            for (let i = 0; i < pool.length; i++) {
              const p = pool[i]; p.x = (p.x + p.sp * s.speed) % 1.4;
              const sx = p.side === 0 ? (p.x - 0.2) * laneW : W - laneW + (p.x - 0.2) * laneW, sy = p.y * H + py * 0.5, len = p.lenFrac * W;
              const g = ctx.createLinearGradient(sx, sy, sx + len, sy - len * 0.08);
              g.addColorStop(0, `rgba(${l.rgb || "96,165,250"}, 0)`);
              g.addColorStop(0.65, `rgba(${l.rgb || "96,165,250"}, ${p.a.toFixed(2)})`);
              g.addColorStop(1, `rgba(224,242,254,${Math.min(1, p.a * 1.25).toFixed(2)})`);
              ctx.strokeStyle = g; ctx.lineWidth = p.w; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy - len * 0.08); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case "skyline": {
            ctx.save();
            [[0, 0.06, 0.34, "236,72,153"], [0.06, 0.05, 0.48, "6,182,212"], [0.11, 0.045, 0.28, "236,72,153"], [0.85, 0.045, 0.30, "6,182,212"], [0.895, 0.05, 0.46, "236,72,153"], [0.945, 0.055, 0.36, "6,182,212"]].forEach(([x, w, h, col], i) => {
              const bx = x * W, bw = w * W, bh = h * H;
              ctx.fillStyle = "rgba(6,5,16,0.72)"; ctx.fillRect(bx, H - bh, bw, bh);
              ctx.fillStyle = `rgba(${col},${(0.22 + 0.12 * Math.sin(t * 2 + i)).toFixed(2)})`;
              ctx.fillRect(bx + bw * 0.22, H - bh + H * 0.03, Math.max(2, bw * 0.12), bh * 0.55);
            });
            for (let i = 0; i < 14; i++) radialBloom(ctx, ((i * 0.143 + 0.05) % 1) * W, H * (0.58 + (i % 4) * 0.09) + Math.sin(t * 0.55 + i) * (H * 0.01), Math.max(12, W * (0.02 + (i % 3) * 0.012)), i % 2 ? "rgba(236,72,153,0.15)" : "rgba(6,182,212,0.15)");
            ctx.restore();
            break;
          }
          case "pondDecor": {
            ctx.save();
            [[0.07, 0.16, 0.042, 0.4], [0.13, 0.22, 0.028, 1.9], [0.91, 0.78, 0.048, 2.5], [0.85, 0.85, 0.032, 4.1]].forEach(([x, y, r, rot]) => {
              const pr = r * minDim; ctx.fillStyle = "rgba(6,78,59,0.56)"; ctx.strokeStyle = "rgba(52,211,153,0.22)"; ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.moveTo(x * W, y * H); ctx.arc(x * W, y * H, pr, rot + 0.22, rot + Math.PI * 2 - 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
            });
            const maxRip = Math.max(60, minDim * 0.34); ctx.strokeStyle = "rgba(52,211,153,0.16)"; ctx.lineWidth = 1.2;
            for (let r = 0; r < 5; r++) { const rad = ((t * maxRip * 0.1 + r * (maxRip * 0.24)) % maxRip); ctx.globalAlpha = Math.max(0, 1 - rad / maxRip) * 0.44; ctx.beginPath(); ctx.arc(W * (0.14 + r * 0.19), H * (0.22 + (r % 2) * 0.52), rad, 0, Math.PI * 2); ctx.stroke(); }
            ctx.globalAlpha = 1; ctx.restore();
            break;
          }
          case "forestTrunks": {
            ctx.save(); ctx.fillStyle = "rgba(3,10,6,0.55)";
            [0.02, 0.08, 0.91, 0.96].forEach((tx) => ctx.fillRect(tx * W, 0, Math.max(8, W * 0.018), H));
            ctx.restore();
            break;
          }
          case "sunbeams": {
            ctx.save();
            for (let b = 0; b < 3; b++) {
              const bx = W * (0.16 + b * 0.34) + Math.sin(t * 0.3 + b) * (W * 0.02);
              const bgG = ctx.createLinearGradient(bx, 0, bx + W * 0.08, H * 0.8);
              bgG.addColorStop(0, "rgba(56,189,248,0.10)"); bgG.addColorStop(1, "rgba(56,189,248,0)");
              ctx.fillStyle = bgG; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + W * 0.06, 0); ctx.lineTo(bx + W * 0.15, H); ctx.lineTo(bx + W * 0.05, H); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
            break;
          }
          case "sakuraBranch": {
            ctx.save(); ctx.strokeStyle = "rgba(20,6,22,0.65)"; ctx.lineWidth = Math.max(3, minDim * 0.008); ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(W, H * 0.16); ctx.quadraticCurveTo(W * 0.89, H * 0.21, W * 0.82, H * 0.13);
            ctx.moveTo(W * 0.90, H * 0.18); ctx.quadraticCurveTo(W * 0.86, H * 0.25, W * 0.79, H * 0.26); ctx.stroke();
            ctx.restore();
            break;
          }
          case "rain": {
            const nowMs = performance.now();
            if (nowMs - lastDockCheck > 800) {
              lastDockCheck = nowMs;
              const dockEl = state.optDockEffect ? document.querySelector(".ev-prompt-dock") : null;
              if (dockEl) {
                const r = dockEl.getBoundingClientRect();
                const vw = window.innerWidth || W;
                const vh = window.innerHeight || H;
                const sx = W / Math.max(1, vw);
                const sy = H / Math.max(1, vh);
                if (r.width > 80 && r.top > 30 && r.top < vh) {
                  cachedDockRect = {
                    left: r.left * sx,
                    right: r.right * sx,
                    top: r.top * sy,
                    bottom: r.bottom * sy,
                    sx,
                    sy
                  };
                } else {
                  cachedDockRect = null;
                }
              } else {
                cachedDockRect = null;
              }
            }
            const stepMul = (s.step || 1) * s.speed;
            ctx.save(); ctx.lineCap = "round"; const slant = l.slant ?? 0.16;
            const dock = cachedDockRect;
            const padX = dock ? 12 * dock.sx : 0;
            for (let i = 0; i < pool.length; i++) {
              const d = pool[i];
              const len = d.lenFrac * H;
              const prevTipY = d.y * H + len;
              d.y = d.y + d.sp * 0.55 * stepMul;
              d.x = (d.x - d.sp * 0.55 * slant * stepMul + 1) % 1;
              const curX = d.x * W, curY = d.y * H;
              const tipX = curX - len * slant, tipY = curY + len;

              // Real physics impact on chat input dock top edge (properly scaled to canvas coords!)
              if (dock && tipX >= dock.left + padX && tipX <= dock.right - padX && prevTipY <= dock.top + 8 && tipY >= dock.top) {
                // Draw the clipped raindrop striking right onto the dock top border
                const hitRatio = Math.max(0, Math.min(1, (dock.top - curY) / Math.max(1, len)));
                const hitX = curX - len * slant * hitRatio;
                const hitY = dock.top;
                ctx.strokeStyle = d.c; ctx.lineWidth = d.depth > 0.8 ? 1.5 : 0.95;
                ctx.beginPath(); ctx.moveTo(curX, curY); ctx.lineTo(hitX, hitY); ctx.stroke();

                // Spawn crisp upward bouncing water droplets + tiny surface splash ripple
                if (rainSplashes.length < 90) {
                  const pieces = 3 + (i % 3);
                  for (let k = 0; k < pieces; k++) {
                    const spread = (k / Math.max(1, pieces - 1) - 0.5) * 2;
                    rainSplashes.push({
                      x: hitX + (Math.random() - 0.5) * 3,
                      y: hitY - 1,
                      vx: spread * (1.1 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.6,
                      vy: -(1.8 + Math.random() * 2.4),
                      r: 1.15 + Math.random() * 1.25,
                      a: 0.96
                    });
                  }
                }
                if (rainRings.length < 24) {
                  rainRings.push({ x: hitX, y: hitY, r: 1.5, maxR: 7 + Math.random() * 6, a: 0.78 });
                }
                d.y = -0.05 - Math.random() * 0.14;
                d.x = Math.random();
                continue;
              }
              if (d.y > 1.04) { d.y = -0.04; d.x = Math.random(); }
              ctx.strokeStyle = d.c; ctx.lineWidth = d.depth > 0.8 ? 1.45 : 0.9;
              ctx.beginPath(); ctx.moveTo(curX, curY); ctx.lineTo(tipX, tipY); ctx.stroke();
            }

            // Render expanding tiny water impact ripples along dock top edge
            for (let r = rainRings.length - 1; r >= 0; r--) {
              const rg = rainRings[r];
              rg.r += 0.45 * (s.step || 1);
              rg.a -= 0.045 * (s.step || 1);
              if (rg.a <= 0.02 || rg.r >= rg.maxR) { rainRings.splice(r, 1); continue; }
              ctx.globalAlpha = rg.a;
              ctx.strokeStyle = "rgba(186, 230, 253, 0.92)";
              ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
            }

            // Render & update bouncing water splash droplets arching above the chat box
            for (let j = rainSplashes.length - 1; j >= 0; j--) {
              const sp = rainSplashes[j];
              const step = s.step || 1;
              const prevX = sp.x, prevY = sp.y;
              sp.x += sp.vx * step;
              sp.y += sp.vy * step;
              sp.vy += 0.17 * step;
              sp.a -= 0.030 * step;
              if (sp.a <= 0.02 || (dock && sp.y > dock.top + 3 && sp.vy > 0)) { rainSplashes.splice(j, 1); continue; }
              ctx.globalAlpha = sp.a;
              ctx.strokeStyle = "rgba(186, 230, 253, 0.72)";
              ctx.lineWidth = Math.max(0.8, sp.r * 0.7);
              ctx.beginPath(); ctx.moveTo(prevX, prevY); ctx.lineTo(sp.x, sp.y); ctx.stroke();
              ctx.fillStyle = "rgba(224, 242, 254, 0.98)";
              ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.restore();
            break;
          }
          case "grain": {
            for (let i = 0; i < pool.length; i++) {
              const g = pool[i]; ctx.fillStyle = `rgba(244,244,245,${g.a.toFixed(3)})`;
              ctx.fillRect(((g.x + Math.sin(t * 23 + i * 7.1) * 0.5 + 1) % 1) * W, ((g.y + Math.cos(t * 19 + i * 5.3) * 0.5 + 1) % 1) * H, 1.5, 1.5);
            }
            break;
          }
          case "stars": {
            const scaleS = Math.max(0.65, Math.min(1.15, minDim / 780));
            for (let i = 0; i < pool.length; i++) {
              const st = pool[i]; ctx.fillStyle = st.c; ctx.globalAlpha = 0.2 + 0.72 * Math.abs(Math.sin(t * 1.35 + st.p));
              ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.s * scaleS, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
            break;
          }
          case "shoots": {
            for (let i = 0; i < pool.length; i++) {
              const sh = pool[i]; sh.life += 0.016 * s.speed;
              if (sh.life > 4.6) { sh.life = 0; sh.x = Math.random() * 0.72; sh.y = Math.random() * 0.34; }
              if (sh.life < 0.78) {
                const sx = (sh.x + sh.life * 0.36) * W, sy = (sh.y + sh.life * 0.16) * H;
                const g = ctx.createLinearGradient(sx, sy, sx - W * 0.08, sy - H * 0.06);
                g.addColorStop(0, "rgba(255,255,255,0.92)"); g.addColorStop(1, "rgba(192,132,252,0)");
                ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - W * 0.08, sy - H * 0.06); ctx.stroke();
              }
            }
            break;
          }
          case "moon": {
            const mx = (l.x ?? 0.84) * W + px * 0.3, my = (l.y ?? 0.20) * H + py * 0.3, moonR = Math.max(14, minDim * 0.045);
            radialBloom(ctx, mx, my, moonR * 5.8, "rgba(252,211,77,0.24)");
            radialBloom(ctx, mx, my, moonR * 2.4, "rgba(254,240,138,0.20)");
            ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(mx, my, moonR, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = bg[0]; ctx.beginPath(); ctx.arc(mx + moonR * 0.4, my - moonR * 0.24, moonR * 0.89, 0, Math.PI * 2); ctx.fill();
            break;
          }

        case "snowflakes": {
          const cnt = l.count ?? 56;
          const sPool = pool || (pools[li] = []);
          if (!sPool.length) {
            for (let i = 0; i < cnt; i++) {
              sPool.push({
                x: Math.random(), y: Math.random(),
                r: 4.5 + Math.random() * 9.5,
                vy: 0.00055 + Math.random() * 0.00125,
                vx: (Math.random() - 0.5) * 0.00032,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.018,
                sway: Math.random() * Math.PI * 2,
                alpha: 0.45 + Math.random() * 0.50
              });
            }
          }
          const snowSc = Math.max(0.28, Math.min(1.0, minDim / 780));
          const stepMul = (s.step || 1) * s.speed;
          ctx.save();
          for (let i = 0; i < sPool.length; i++) {
            const f = sPool[i];
            f.y += f.vy * stepMul;
            f.x += (f.vx + Math.sin(t * 1.05 + f.sway) * 0.00024) * stepMul;
            f.rot += f.vr * stepMul;
            if (f.y > 1.06) { f.y = -0.06; f.x = Math.random(); }
            if (f.x < -0.06) f.x = 1.06;
            if (f.x > 1.06) f.x = -0.06;
            const fx = f.x * W + px * 0.4, fy = f.y * H + py * 0.4;
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(f.rot);
            const fr = f.r * snowSc;
            ctx.globalAlpha = f.alpha;
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = Math.max(0.65, snowSc * 1.15) * Math.max(1, fr * 0.14);
            ctx.lineCap = "round";
            for (let b = 0; b < 6; b++) {
              ctx.rotate(Math.PI / 3);
              ctx.beginPath();
              ctx.moveTo(0, 0); ctx.lineTo(0, -fr);
              ctx.moveTo(0, -fr * 0.58); ctx.lineTo(fr * 0.28, -fr * 0.80);
              ctx.moveTo(0, -fr * 0.58); ctx.lineTo(-fr * 0.28, -fr * 0.80);
              ctx.stroke();
            }
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "winterScene": {
          // Arctic Aurora Ribbons + Frosted Mountain Silhouette + Snowbank
          const sc = Math.max(0.36, Math.min(1.2, minDim / 640));
          ctx.save();
          // Soft Aurora Ribbons across top
          for (let r = 0; r < 2; r++) {
            const ag = ctx.createLinearGradient(0, H * 0.05, W, H * 0.36);
            ag.addColorStop(0, "rgba(56, 189, 248, 0)");
            ag.addColorStop(0.32, r === 0 ? "rgba(56, 189, 248, 0.16)" : "rgba(129, 140, 248, 0.14)");
            ag.addColorStop(0.68, r === 0 ? "rgba(45, 212, 191, 0.18)" : "rgba(186, 230, 253, 0.15)");
            ag.addColorStop(1, "rgba(56, 189, 248, 0)");
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.moveTo(0, H * (0.16 + r * 0.08));
            for (let x = 0; x <= W; x += Math.max(24, W / 20)) {
              const y = H * (0.14 + r * 0.08) + Math.sin(x * 0.006 + t * (0.7 + r * 0.3) + r * 2) * (24 * sc);
              ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H * (0.34 + r * 0.08));
            ctx.lineTo(0, H * (0.34 + r * 0.08));
            ctx.closePath();
            ctx.fill();
          }
          // Snow-capped arctic mountain peaks along bottom
          ctx.fillStyle = "rgba(15, 29, 54, 0.82)";
          ctx.beginPath();
          ctx.moveTo(0, H);
          ctx.lineTo(0, H * 0.82);
          ctx.lineTo(W * 0.16, H * 0.68);
          ctx.lineTo(W * 0.32, H * 0.80);
          ctx.lineTo(W * 0.54, H * 0.64);
          ctx.lineTo(W * 0.74, H * 0.78);
          ctx.lineTo(W * 0.90, H * 0.66);
          ctx.lineTo(W, H * 0.76);
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fill();
          // Snowbank edge glow
          const sg = ctx.createLinearGradient(0, H * 0.86, 0, H);
          sg.addColorStop(0, "rgba(224, 242, 254, 0.22)");
          sg.addColorStop(1, "rgba(186, 230, 253, 0.38)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(0, H);
          ctx.quadraticCurveTo(W * 0.28, H * 0.86, W * 0.55, H * 0.92);
          ctx.quadraticCurveTo(W * 0.82, H * 0.97, W, H * 0.88);
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          break;
        }

        case "christmasTree": {
          // Full Christmas Scene: Top Fairy String Lights + Snowbank + Detailed 4-Tier Tree + Cute Snowman + Gifts
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          ctx.save();
          // 1) Festive String Lights draped across top edge
          ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
          ctx.lineWidth = Math.max(1, 1.5 * sc);
          ctx.beginPath();
          ctx.moveTo(0, H * 0.04);
          ctx.quadraticCurveTo(W * 0.25, H * 0.12, W * 0.5, H * 0.05);
          ctx.quadraticCurveTo(W * 0.75, H * 0.12, W, H * 0.04);
          ctx.stroke();
          const bulbColors = ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#f472b6"];
          const bulbCount = 13;
          for (let b = 0; b < bulbCount; b++) {
            const u = (b + 0.5) / bulbCount;
            const bx = u * W;
            const seg = u < 0.5 ? u * 2 : (u - 0.5) * 2;
            const sag = Math.sin(seg * Math.PI) * (H * 0.055);
            const by = H * 0.045 + sag;
            const tw = 0.55 + 0.45 * Math.sin(t * 3.8 + b * 1.1);
            const bc = bulbColors[b % bulbColors.length];
            radialBloom(ctx, bx, by, 14 * sc * tw, bc);
            ctx.fillStyle = bc;
            ctx.beginPath(); ctx.arc(bx, by, 3.2 * sc, 0, Math.PI * 2); ctx.fill();
          }
          // 2) Snowy ground hill along bottom
          const snowG = ctx.createLinearGradient(0, H * 0.88, 0, H);
          snowG.addColorStop(0, "rgba(241, 245, 249, 0.28)");
          snowG.addColorStop(1, "rgba(226, 232, 240, 0.46)");
          ctx.fillStyle = snowG;
          ctx.beginPath();
          ctx.moveTo(0, H);
          ctx.quadraticCurveTo(W * 0.25, H * 0.89, W * 0.58, H * 0.94);
          ctx.quadraticCurveTo(W * 0.84, H * 0.90, W, H * 0.93);
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fill();
          // 3) Cute Snowman on Bottom-Left
          const smx = W * 0.14, smy = H * 0.90;
          ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
          ctx.beginPath(); ctx.arc(smx, smy - 12 * sc, 18 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(smx, smy - 36 * sc, 12.5 * sc, 0, Math.PI * 2); ctx.fill();
          // Red scarf
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(smx - 11 * sc, smy - 26 * sc, 22 * sc, 4.5 * sc);
          ctx.fillRect(smx + 4 * sc, smy - 23 * sc, 4.5 * sc, 11 * sc);
          // Carrot nose & eyes
          ctx.fillStyle = "#0f172a";
          ctx.beginPath(); ctx.arc(smx - 4 * sc, smy - 39 * sc, 1.8 * sc, 0, Math.PI * 2); ctx.arc(smx + 4 * sc, smy - 39 * sc, 1.8 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.moveTo(smx, smy - 36 * sc); ctx.lineTo(smx + 9 * sc, smy - 34 * sc); ctx.lineTo(smx, smy - 32.5 * sc); ctx.closePath(); ctx.fill();
          // 4) Detailed 4-Tier Evergreen Christmas Tree on Right
          const cx = W * (l.x ?? 0.84);
          const baseY = H * (l.y ?? 0.94);
          const treeH = Math.min(H * 0.62, 340 * sc);
          const maxW = treeH * 0.56;
          radialBloom(ctx, cx, baseY - treeH * 0.52, treeH * 0.65, "rgba(250, 204, 21, 0.14)");
          ctx.fillStyle = "#5c3419";
          ctx.fillRect(cx - maxW * 0.11, baseY - treeH * 0.12, maxW * 0.22, treeH * 0.12);
          const tiers = 4;
          for (let i = 0; i < tiers; i++) {
            const frac = i / tiers;
            const ty = baseY - treeH * (0.10 + frac * 0.72);
            const topY = ty - treeH * (0.34 - frac * 0.04);
            const halfW = maxW * (0.54 - frac * 0.115);
            const grad = ctx.createLinearGradient(cx - halfW, topY, cx + halfW, ty);
            grad.addColorStop(0, "#14532d"); grad.addColorStop(0.5, "#15803d"); grad.addColorStop(1, "#052e16");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx, topY); ctx.lineTo(cx + halfW, ty);
            ctx.quadraticCurveTo(cx, ty + 8 * sc, cx - halfW, ty);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "rgba(241, 245, 249, 0.82)";
            ctx.lineWidth = Math.max(1.5, 2.8 * sc);
            ctx.beginPath(); ctx.moveTo(cx - halfW * 0.90, ty - 2 * sc); ctx.quadraticCurveTo(cx, ty + 6 * sc, cx + halfW * 0.90, ty - 2 * sc); ctx.stroke();
          }
          // Glowing Golden Star at top
          const starY = baseY - treeH * 0.92;
          const starR = 15 * sc;
          radialBloom(ctx, cx, starY, starR * 3.4, "rgba(250, 204, 21, 0.55)");
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          for (let p = 0; p < 10; p++) {
            const r = p % 2 === 0 ? starR : starR * 0.44;
            const a = -Math.PI / 2 + (p * Math.PI) / 5;
            if (p === 0) ctx.moveTo(cx + Math.cos(a) * r, starY + Math.sin(a) * r);
            else ctx.lineTo(cx + Math.cos(a) * r, starY + Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill();
          // Ornaments
          const bulbs = [[-0.22,0.22,"#ef4444"],[0.18,0.25,"#facc15"],[0.0,0.34,"#38bdf8"],[-0.26,0.44,"#facc15"],[0.24,0.48,"#ef4444"],[-0.12,0.58,"#4ade80"],[0.15,0.62,"#f472b6"],[-0.08,0.74,"#fde047"],[0.10,0.78,"#ef4444"]];
          bulbs.forEach(([ox, oy, col], idx) => {
            const bx = cx + ox * maxW, by = baseY - treeH * oy;
            const tw = 0.55 + 0.45 * Math.sin(t * 3.5 + idx * 1.3);
            radialBloom(ctx, bx, by, 10 * sc * tw, col);
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(bx, by, 3.6 * sc, 0, Math.PI * 2); ctx.fill();
          });
          // Wrapped Gifts
          const gx = cx - maxW * 0.34, gy = baseY - 18 * sc;
          ctx.fillStyle = "#dc2626"; ctx.fillRect(gx, gy, 24 * sc, 18 * sc);
          ctx.fillStyle = "#facc15"; ctx.fillRect(gx + 10 * sc, gy, 4 * sc, 18 * sc); ctx.fillRect(gx, gy + 7 * sc, 24 * sc, 4 * sc);
          const g2x = cx + maxW * 0.14, g2y = baseY - 15 * sc;
          ctx.fillStyle = "#2563eb"; ctx.fillRect(g2x, g2y, 20 * sc, 15 * sc);
          ctx.fillStyle = "#f8fafc"; ctx.fillRect(g2x + 8.5 * sc, g2y, 3 * sc, 15 * sc);
          ctx.restore();
          break;
        }

        case "tetScene": {
          // Authentic Vietnamese Tet: 5-Petal Golden Mai Blossoms + Swaying Red Lanterns + Floating Bao Li Xi + Fireworks (ZERO Mandala!)
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 26; i++) {
              pool.push({
                kind: i < 20 ? "mai" : "lixi",
                x: Math.random(), y: Math.random(),
                vy: 0.00045 + Math.random() * 0.0008,
                vx: (Math.random() - 0.5) * 0.0003,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.018,
                s: 0.75 + Math.random() * 0.65,
                phase: Math.random() * Math.PI * 2
              });
            }
          }
          ctx.save();
          // Subtle golden firework bursts in upper sky
          const fwPos = [[W * 0.24, H * 0.24, 0], [W * 0.62, H * 0.20, 1.8]];
          fwPos.forEach(([fx, fy, off]) => {
            const cyc = (t * 0.45 + off) % 2.4;
            if (cyc < 1.6) {
              const p = cyc / 1.6;
              const rad = (18 + p * 68) * sc;
              const a = Math.max(0, 1 - p);
              ctx.strokeStyle = `rgba(253, 224, 71, ${(a * 0.55).toFixed(3)})`;
              ctx.lineWidth = 1.6 * sc;
              for (let k = 0; k < 12; k++) {
                const ang = (k * Math.PI * 2) / 12;
                ctx.beginPath();
                ctx.moveTo(fx + Math.cos(ang) * rad * 0.45, fy + Math.sin(ang) * rad * 0.45);
                ctx.lineTo(fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad);
                ctx.stroke();
              }
            }
          });
          // Swaying Red Vietnamese Tet Lanterns on Right
          [[W * 0.82, H * 0.02, 1.0, 0], [W * 0.91, H * 0.02, 0.76, 1.6]].forEach(([lx, ly, ls, ph]) => {
            const sway = Math.sin(t * 1.4 + ph) * 0.07;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(sway);
            const cord = 34 * sc * ls, rw = 26 * sc * ls, rh = 34 * sc * ls;
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, cord); ctx.stroke();
            radialBloom(ctx, 0, cord + rh * 0.5, rw * 3.0, "rgba(245, 158, 11, 0.30)");
            const lg = ctx.createRadialGradient(-rw * 0.2, cord + rh * 0.35, 2, 0, cord + rh * 0.5, rh);
            lg.addColorStop(0, "#fde047"); lg.addColorStop(0.35, "#ef4444"); lg.addColorStop(1, "#7f1d1d");
            ctx.fillStyle = lg;
            ctx.beginPath(); ctx.ellipse(0, cord + rh * 0.5, rw, rh * 0.55, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15";
            ctx.fillRect(-rw * 0.44, cord - 3 * sc, rw * 0.88, 6 * sc);
            ctx.fillRect(-rw * 0.38, cord + rh - 2 * sc, rw * 0.76, 5 * sc);
            ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 1.6 * sc;
            for (let k = -2; k <= 2; k++) {
              ctx.beginPath(); ctx.moveTo(k * 3 * sc * ls, cord + rh + 3 * sc);
              ctx.lineTo(k * 4.2 * sc * ls, cord + rh + 24 * sc * ls); ctx.stroke();
            }
            ctx.restore();
          });
          // Falling 5-Petal Golden Mai Blossoms + Cute Red Bao Li Xi
          for (const it of pool) {
            it.y += it.vy * (s.step || 1) * s.speed;
            it.x += (it.vx + Math.sin(t + it.phase) * 0.0002) * (s.step || 1) * s.speed;
            it.rot += it.vr * (s.step || 1) * s.speed;
            if (it.y > 1.08) { it.y = -0.06; it.x = Math.random(); }
            if (it.x < -0.06) it.x = 1.06;
            if (it.x > 1.06) it.x = -0.06;
            const px2 = it.x * W, py2 = it.y * H;
            ctx.save();
            ctx.translate(px2, py2);
            ctx.rotate(it.rot);
            if (it.kind === "mai") {
              const r = 6.2 * sc * it.s;
              ctx.fillStyle = "#facc15";
              for (let p = 0; p < 5; p++) {
                const a = (p * Math.PI * 2) / 5;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.45, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = "#dc2626";
              ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
            } else {
              // Cute Red Bao Li Xi (Lucky Envelope)
              const bw = 14 * sc * it.s, bh = 20 * sc * it.s;
              ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.3 * sc;
              ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 3 * sc); ctx.fill(); ctx.stroke();
              ctx.fillStyle = "#facc15";
              ctx.beginPath(); ctx.arc(0, -bh * 0.08, 3.2 * sc * it.s, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "midAutumnDecor": {
          // Big Glowing Full Moon + Vietnamese Star Lantern (Den Ong Sao) + Rising Sky Lanterns
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 12; i++) {
              pool.push({ x: Math.random(), y: Math.random(), s: 0.65 + Math.random() * 0.65, vy: 0.00032 + Math.random() * 0.0005, ph: Math.random() * Math.PI * 2 });
            }
          }
          ctx.save();
          // Big Golden Full Moon top-left
          const mx = W * 0.18, my = H * 0.24, mr = 42 * sc;
          radialBloom(ctx, mx, my, mr * 3.8, "rgba(251, 191, 36, 0.28)");
          const mg = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, 2, mx, my, mr);
          mg.addColorStop(0, "#fef9c3"); mg.addColorStop(0.75, "#fde047"); mg.addColorStop(1, "#f59e0b");
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Rising Sky Lanterns
          for (const sl of pool) {
            sl.y -= sl.vy * (s.step || 1) * s.speed;
            sl.x += Math.sin(t * 0.9 + sl.ph) * 0.00018 * (s.step || 1) * s.speed;
            if (sl.y < -0.1) { sl.y = 1.1; sl.x = Math.random(); }
            const sx = sl.x * W, sy = sl.y * H, sw = 12 * sc * sl.s, sh = 17 * sc * sl.s;
            radialBloom(ctx, sx, sy, sw * 2.5, "rgba(251, 146, 60, 0.22)");
            ctx.fillStyle = "rgba(249, 115, 22, 0.85)";
            ctx.beginPath(); ctx.moveTo(sx - sw * 0.65, sy - sh * 0.5); ctx.lineTo(sx + sw * 0.65, sy - sh * 0.5);
            ctx.lineTo(sx + sw * 0.42, sy + sh * 0.5); ctx.lineTo(sx - sw * 0.42, sy + sh * 0.5); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(sx, sy + sh * 0.35, sw * 0.24, 0, Math.PI * 2); ctx.fill();
          }
          // Traditional 5-Point Star Lantern on Right
          const cx = W * 0.83, cy = H * 0.32, R = 42 * sc;
          ctx.translate(cx, cy);
          ctx.rotate(Math.sin(t * 1.1) * 0.09);
          radialBloom(ctx, 0, 0, R * 2.6, "rgba(250, 204, 21, 0.30)");
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.arc(0, 0, R * 1.06, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(239, 68, 68, 0.88)";
          ctx.beginPath();
          for (let p = 0; p < 10; p++) {
            const r = p % 2 === 0 ? R : R * 0.42;
            const a = -Math.PI / 2 + (p * Math.PI) / 5;
            if (p === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          break;
        }

        case "halloweenDecor": {
          // Haunted Moon + Glowing Jack-o'-Lantern + Cute Floating Vector Ghosts + Flapping Bats
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 8; i++) {
              pool.push({ kind: i < 5 ? "bat" : "ghost", x: Math.random(), y: 0.14 + Math.random() * 0.52, vx: (i < 5 ? 0.0011 : 0.00045) + Math.random() * 0.0008, ph: Math.random() * Math.PI * 2, s: 0.75 + Math.random() * 0.5 });
            }
          }
          ctx.save();
          // Haunted Orange Moon top-left
          const mx = W * 0.18, my = H * 0.24, mr = 38 * sc;
          radialBloom(ctx, mx, my, mr * 3.5, "rgba(249, 115, 22, 0.26)");
          ctx.fillStyle = "#fdba74"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Bats & Cute Floating Ghosts
          for (const b of pool) {
            b.x += b.vx * (s.step || 1) * s.speed;
            if (b.x > 1.1) { b.x = -0.1; b.y = 0.14 + Math.random() * 0.52; }
            const bx = b.x * W, by = b.y * H + Math.sin(t * 2.6 + b.ph) * 14 * sc;
            if (b.kind === "bat") {
              const wing = Math.sin(t * 10 + b.ph) * 8 * sc * b.s, bs = 14 * sc * b.s;
              ctx.fillStyle = "#1e1b4b";
              ctx.beginPath(); ctx.moveTo(bx, by);
              ctx.quadraticCurveTo(bx - bs * 0.7, by - bs * 0.6 + wing, bx - bs * 1.4, by + wing * 0.4);
              ctx.quadraticCurveTo(bx - bs * 0.5, by + bs * 0.25, bx, by + bs * 0.2);
              ctx.quadraticCurveTo(bx + bs * 0.5, by + bs * 0.25, bx + bs * 1.4, by + wing * 0.4);
              ctx.quadraticCurveTo(bx + bs * 0.7, by - bs * 0.6 + wing, bx, by);
              ctx.closePath(); ctx.fill();
            } else {
              // Cute translucent ghost
              const gs = 16 * sc * b.s;
              ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
              ctx.beginPath();
              ctx.arc(bx, by - gs * 0.2, gs * 0.65, Math.PI, 0);
              ctx.lineTo(bx + gs * 0.65, by + gs * 0.65);
              ctx.lineTo(bx + gs * 0.25, by + gs * 0.42);
              ctx.lineTo(bx, by + gs * 0.68);
              ctx.lineTo(bx - gs * 0.25, by + gs * 0.42);
              ctx.lineTo(bx - gs * 0.65, by + gs * 0.65);
              ctx.closePath(); ctx.fill();
              ctx.fillStyle = "#0f172a";
              ctx.beginPath(); ctx.arc(bx - gs * 0.22, by - gs * 0.2, 2.2 * sc, 0, Math.PI * 2); ctx.arc(bx + gs * 0.22, by - gs * 0.2, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
            }
          }
          // Glowing Carved Jack-o'-Lantern bottom-right
          const px2 = W * 0.83, py2 = H * 0.80, pr = 36 * sc;
          const flick = 0.75 + 0.25 * Math.sin(t * 8.5);
          radialBloom(ctx, px2, py2, pr * 3.0 * flick, "rgba(249, 115, 22, 0.34)");
          ctx.fillStyle = "#166534"; ctx.fillRect(px2 - 4.5 * sc, py2 - pr * 1.15, 9 * sc, pr * 0.38);
          ctx.fillStyle = "#ea580c";
          ctx.beginPath(); ctx.ellipse(px2 - pr * 0.42, py2, pr * 0.62, pr * 0.82, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(px2 + pr * 0.42, py2, pr * 0.62, pr * 0.82, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.ellipse(px2, py2, pr * 0.68, pr * 0.88, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(254, 240, 138, ${flick.toFixed(2)})`;
          ctx.beginPath(); ctx.moveTo(px2 - pr * 0.38, py2 - pr * 0.14); ctx.lineTo(px2 - pr * 0.12, py2 - pr * 0.36); ctx.lineTo(px2 - pr * 0.05, py2 - pr * 0.10); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(px2 + pr * 0.38, py2 - pr * 0.14); ctx.lineTo(px2 + pr * 0.12, py2 - pr * 0.36); ctx.lineTo(px2 + pr * 0.05, py2 - pr * 0.10); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(px2 - pr * 0.44, py2 + pr * 0.18); ctx.quadraticCurveTo(px2, py2 + pr * 0.56, px2 + pr * 0.44, py2 + pr * 0.18);
          ctx.lineTo(px2 + pr * 0.22, py2 + pr * 0.28); ctx.lineTo(px2, py2 + pr * 0.18); ctx.lineTo(px2 - pr * 0.22, py2 + pr * 0.28); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }

        case "mapleLeaves": {
          // Real 5-Lobed Jagged Autumn Maple Leaves tumbling (NOT generic oval petals!)
          const sc = Math.max(0.4, Math.min(1.2, minDim / 680));
          const cnt = l.count ?? 28;
          if (!pool.length) {
            const cols = ["#dc2626", "#ea580c", "#f59e0b", "#b91c1c", "#d97706"];
            for (let i = 0; i < cnt; i++) {
              pool.push({
                x: Math.random(), y: Math.random(),
                vy: 0.0005 + Math.random() * 0.0009,
                vx: 0.00025 + Math.random() * 0.0004,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.025,
                s: (0.7 + Math.random() * 0.7) * sc,
                ph: Math.random() * Math.PI * 2,
                col: cols[i % cols.length]
              });
            }
          }
          ctx.save();
          for (const lf of pool) {
            lf.y += lf.vy * (s.step || 1) * s.speed;
            lf.x += (lf.vx + Math.sin(t * 1.2 + lf.ph) * 0.0003) * (s.step || 1) * s.speed;
            lf.rot += lf.vr * (s.step || 1) * s.speed;
            if (lf.y > 1.08) { lf.y = -0.06; lf.x = Math.random(); }
            if (lf.x > 1.08) lf.x = -0.06;
            const lx = lf.x * W, ly = lf.y * H, r = 12 * lf.s;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(lf.rot);
            ctx.fillStyle = lf.col;
            ctx.globalAlpha = 0.86;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.22, -r * 0.45);
            ctx.lineTo(r * 0.82, -r * 0.52);
            ctx.lineTo(r * 0.45, -r * 0.05);
            ctx.lineTo(r * 0.72, r * 0.36);
            ctx.lineTo(r * 0.18, r * 0.32);
            ctx.lineTo(0, r * 0.85);
            ctx.lineTo(-r * 0.18, r * 0.32);
            ctx.lineTo(-r * 0.72, r * 0.36);
            ctx.lineTo(-r * 0.45, -r * 0.05);
            ctx.lineTo(-r * 0.82, -r * 0.52);
            ctx.lineTo(-r * 0.22, -r * 0.45);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "butterflies": {
          // Spring Cute Glowing Butterflies with flapping wings + 5-petal sakura
          const sc = Math.max(0.4, Math.min(1.2, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 8; i++) {
              pool.push({ x: Math.random(), y: 0.18 + Math.random() * 0.65, vx: 0.0005 + Math.random() * 0.0006, ph: Math.random() * Math.PI * 2, s: 0.8 + Math.random() * 0.5 });
            }
          }
          ctx.save();
          for (const bf of pool) {
            bf.x += bf.vx * (s.step || 1) * s.speed;
            if (bf.x > 1.08) { bf.x = -0.08; bf.y = 0.18 + Math.random() * 0.65; }
            const bx = bf.x * W, by = bf.y * H + Math.sin(t * 2.4 + bf.ph) * 16 * sc;
            const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 7.5 + bf.ph));
            const r = 10 * sc * bf.s;
            ctx.save();
            ctx.translate(bx, by);
            ctx.fillStyle = "rgba(244, 114, 182, 0.85)";
            ctx.beginPath(); ctx.ellipse(-r * 0.55 * flap, -r * 0.3, r * 0.62 * flap, r * 0.48, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(r * 0.55 * flap, -r * 0.3, r * 0.62 * flap, r * 0.48, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(251, 207, 232, 0.85)";
            ctx.beginPath(); ctx.ellipse(-r * 0.42 * flap, r * 0.32, r * 0.44 * flap, r * 0.35, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(r * 0.42 * flap, r * 0.32, r * 0.44 * flap, r * 0.35, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "oceanWaves": {
          // Tropical Summer Animated Ocean Waves along bottom + Palm Tree Silhouette on Right
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          for (let wv = 0; wv < 3; wv++) {
            ctx.fillStyle = wv === 0 ? "rgba(14, 116, 144, 0.34)" : wv === 1 ? "rgba(6, 182, 212, 0.24)" : "rgba(56, 189, 248, 0.18)";
            ctx.beginPath();
            const baseY = H * (0.82 + wv * 0.055);
            ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += Math.max(20, W / 24)) {
              const y = baseY + Math.sin(x * 0.014 + t * (1.2 + wv * 0.45) + wv * 1.8) * (10 * sc);
              ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          }
          // Palm Tree Silhouette bottom-right
          const px2 = W * 0.89, py2 = H * 0.96;
          ctx.strokeStyle = "rgba(15, 23, 42, 0.72)"; ctx.lineWidth = 7 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(px2, py2); ctx.quadraticCurveTo(px2 - 14 * sc, py2 - 68 * sc, px2 - 28 * sc, py2 - 126 * sc); ctx.stroke();
          const tx = px2 - 28 * sc, ty = py2 - 126 * sc;
          ctx.lineWidth = 3.5 * sc;
          [-2.4, -1.7, -0.9, -0.2, 0.45].forEach((ang) => {
            const fx = tx + Math.cos(ang) * 44 * sc, fy = ty + Math.sin(ang) * 34 * sc + 10 * sc;
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + fx) * 0.5, ty - 14 * sc, fx, fy); ctx.stroke();
          });
          ctx.restore();
          break;
        }

        case "bobaDecor": {
          // Warm Creamy Milk-Tea Theme: Full Bed of Glossy Black Tapioca Pearls along Bottom + Cute Kawaii Cup + Cute Floating Icons (hearts, sparkles, smiling boba)
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            // Bottom pile of glossy black tapioca pearls across full width
            const pCount = 26;
            for (let i = 0; i < pCount; i++) {
              pool.push({
                kind: "pearl",
                x: (i + 0.35 + (Math.random() - 0.5) * 0.4) / pCount,
                row: i % 2,
                r: 12 + Math.random() * 6,
                ph: Math.random() * Math.PI * 2
              });
            }
            // Cute floating mini icons (hearts, sparkles, smiling pearls)
            for (let i = 0; i < 12; i++) {
              pool.push({
                kind: i % 3 === 0 ? "heart" : i % 3 === 1 ? "sparkle" : "miniBoba",
                x: 0.08 + Math.random() * 0.84,
                y: 0.14 + Math.random() * 0.62,
                vy: 0.00028 + Math.random() * 0.00035,
                ph: Math.random() * Math.PI * 2,
                s: 0.8 + Math.random() * 0.5
              });
            }
          }
          ctx.save();
          // Soft creamy milk-tea wave band along bottom
          const cg = ctx.createLinearGradient(0, H * 0.72, 0, H);
          cg.addColorStop(0, "rgba(232, 205, 168, 0)");
          cg.addColorStop(0.55, "rgba(214, 177, 132, 0.28)");
          cg.addColorStop(1, "rgba(180, 134, 88, 0.48)");
          ctx.fillStyle = cg;
          ctx.fillRect(0, H * 0.72, W, H * 0.28);

          // Glossy Black Tapioca Pearls piled & gently bobbing along the entire bottom!
          for (const p of pool) {
            if (p.kind !== "pearl") continue;
            const bx = p.x * W;
            const by = H - (p.row === 0 ? 14 : 30) * sc + Math.sin(t * 1.6 + p.ph) * 2.5 * sc;
            const br = p.r * sc;
            const pg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
            pg.addColorStop(0, "#4a2e1f");
            pg.addColorStop(0.45, "#1f120b");
            pg.addColorStop(1, "#0d0704");
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
            // Cute glossy highlight dot
            ctx.fillStyle = "rgba(255, 245, 230, 0.52)";
            ctx.beginPath(); ctx.ellipse(bx - br * 0.32, by - br * 0.32, br * 0.24, br * 0.14, -0.6, 0, Math.PI * 2); ctx.fill();
          }

          // Cute Floating Icons (hearts, sparkles, smiling pearls)
          for (const it of pool) {
            if (it.kind === "pearl") continue;
            it.y -= it.vy * (s.step || 1) * s.speed;
            if (it.y < 0.06) { it.y = 0.78; it.x = 0.08 + Math.random() * 0.84; }
            const ix = it.x * W + Math.sin(t * 1.4 + it.ph) * 8 * sc;
            const iy = it.y * H;
            const s = 9 * sc * it.s;
            if (it.kind === "heart") {
              ctx.fillStyle = "rgba(251, 182, 206, 0.78)";
              ctx.beginPath();
              ctx.moveTo(ix, iy + s * 0.45);
              ctx.bezierCurveTo(ix - s, iy - s * 0.2, ix - s * 0.5, iy - s * 0.9, ix, iy - s * 0.3);
              ctx.bezierCurveTo(ix + s * 0.5, iy - s * 0.9, ix + s, iy - s * 0.2, ix, iy + s * 0.45);
              ctx.fill();
            } else if (it.kind === "sparkle") {
              ctx.fillStyle = "rgba(254, 243, 199, 0.85)";
              ctx.beginPath();
              ctx.moveTo(ix, iy - s * 0.8); ctx.quadraticCurveTo(ix, iy, ix + s * 0.8, iy);
              ctx.quadraticCurveTo(ix, iy, ix, iy + s * 0.8); ctx.quadraticCurveTo(ix, iy, ix - s * 0.8, iy);
              ctx.quadraticCurveTo(ix, iy, ix, iy - s * 0.8); ctx.fill();
            } else {
              // Cute smiling floating boba pearl (^ᴗ^)
              ctx.fillStyle = "#291810";
              ctx.beginPath(); ctx.arc(ix, iy, s * 0.85, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = "#fde68a";
              ctx.beginPath(); ctx.arc(ix - s * 0.28, iy - s * 0.1, 1.4 * sc, 0, Math.PI * 2); ctx.arc(ix + s * 0.28, iy - s * 0.1, 1.4 * sc, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 1.2 * sc;
              ctx.beginPath(); ctx.arc(ix, iy + s * 0.05, s * 0.22, 0.15, Math.PI - 0.15); ctx.stroke();
            }
          }

          // Cute Kawaii Milk-Tea Cup on Right
          const cx = W * 0.84, cy = H * 0.66 + Math.sin(t * 1.5) * 5 * sc;
          const cw = 52 * sc, ch = 72 * sc;
          ctx.translate(cx, cy);
          // Fat pastel striped straw
          ctx.save(); ctx.rotate(0.18);
          ctx.fillStyle = "#f472b6"; ctx.fillRect(-5 * sc, -ch * 0.96, 10 * sc, ch * 0.56);
          ctx.fillStyle = "#fdf2f8"; ctx.fillRect(-5 * sc, -ch * 0.82, 10 * sc, 5 * sc); ctx.fillRect(-5 * sc, -ch * 0.64, 10 * sc, 5 * sc);
          ctx.restore();
          // Dome lid
          ctx.fillStyle = "rgba(255, 251, 245, 0.28)"; ctx.strokeStyle = "rgba(255, 247, 237, 0.85)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.arc(0, -ch * 0.42, cw * 0.55, Math.PI, 0); ctx.fill(); ctx.stroke();
          // Cup body (creamy milk-tea gradient)
          const cupG = ctx.createLinearGradient(0, -ch * 0.42, 0, ch * 0.48);
          cupG.addColorStop(0, "#f5deb3"); cupG.addColorStop(0.55, "#ddb483"); cupG.addColorStop(1, "#a67546");
          ctx.fillStyle = cupG;
          ctx.beginPath();
          ctx.moveTo(-cw * 0.55, -ch * 0.42); ctx.lineTo(cw * 0.55, -ch * 0.42);
          ctx.lineTo(cw * 0.39, ch * 0.48); ctx.lineTo(-cw * 0.39, ch * 0.48);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Cute kawaii face on the cup!
          ctx.fillStyle = "#291810";
          ctx.beginPath(); ctx.arc(-cw * 0.16, -ch * 0.04, 3 * sc, 0, Math.PI * 2); ctx.arc(cw * 0.16, -ch * 0.04, 3 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(244, 114, 182, 0.65)";
          ctx.beginPath(); ctx.ellipse(-cw * 0.26, ch * 0.03, 4.5 * sc, 2.5 * sc, 0, 0, Math.PI * 2); ctx.ellipse(cw * 0.26, ch * 0.03, 4.5 * sc, 2.5 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#291810"; ctx.lineWidth = 2 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.arc(0, ch * 0.01, 5 * sc, 0.15, Math.PI - 0.15); ctx.stroke();
          // Pearls inside bottom of cup
          [[-11, 24], [0, 27], [11, 23], [-5, 17], [7, 17]].forEach(([bx, by]) => {
            ctx.fillStyle = "#1c1008"; ctx.beginPath(); ctx.arc(bx * sc, by * sc, 4.8 * sc, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          break;
        }

        case "rubik3d": {
          // Kiểu A: Large 3D Isometric Rubik's Cube with Animated Layer-by-Layer 90-Degree Slice Turns (Zero Mouse Parallax!)
          const sc = Math.max(0.48, Math.min(1.25, minDim / 640));
          const cx = W * 0.74, cy = H * 0.52 + Math.sin(t * 1.1) * 8 * sc;
          const sz = 28 * sc;
          const ux = sz * 0.866, uy = sz * 0.5;
          // Cycle animated color permutation every 2.2s to simulate real speedcubing layer turns
          const phase = Math.floor(t / 2.2) % 4;
          const turnFrac = (t % 2.2) < 0.45 ? Math.sin(((t % 2.2) / 0.45) * Math.PI) : 0;
          const topSets = [
            ["#facc15","#f8fafc","#facc15","#ef4444","#facc15","#22c55e","#f8fafc","#f97316","#facc15"],
            ["#22c55e","#facc15","#f8fafc","#facc15","#facc15","#ef4444","#f97316","#f8fafc","#22c55e"],
            ["#ef4444","#22c55e","#facc15","#f8fafc","#facc15","#f97316","#22c55e","#facc15","#ef4444"],
            ["#f97316","#ef4444","#22c55e","#facc15","#facc15","#f8fafc","#ef4444","#22c55e","#f97316"]
          ];
          const leftSets = [
            ["#ef4444","#2563eb","#ef4444","#f97316","#ef4444","#facc15","#22c55e","#ef4444","#2563eb"],
            ["#2563eb","#f97316","#22c55e","#ef4444","#ef4444","#2563eb","#facc15","#22c55e","#f97316"],
            ["#f97316","#22c55e","#facc15","#2563eb","#ef4444","#f97316","#ef4444","#2563eb","#22c55e"],
            ["#22c55e","#facc15","#ef4444","#f97316","#ef4444","#22c55e","#2563eb","#f97316","#facc15"]
          ];
          const rightSets = [
            ["#2563eb","#22c55e","#f97316","#2563eb","#2563eb","#f8fafc","#facc15","#2563eb","#22c55e"],
            ["#22c55e","#f8fafc","#facc15","#f97316","#2563eb","#22c55e","#2563eb","#f97316","#f8fafc"],
            ["#f8fafc","#facc15","#2563eb","#22c55e","#2563eb","#f8fafc","#f97316","#22c55e","#facc15"],
            ["#facc15","#2563eb","#22c55e","#f8fafc","#2563eb","#f97316","#22c55e","#f8fafc","#2563eb"]
          ];
          const topC = topSets[phase], leftC = leftSets[phase], rightC = rightSets[phase];
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 0, -10 * sc, sz * 5.8, "rgba(56, 189, 248, 0.20)");
          const drawTile = (pts, col, liftY = 0) => {
            ctx.fillStyle = col; ctx.strokeStyle = "#05070e"; ctx.lineWidth = Math.max(2.2, 3.2 * sc);
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] + liftY);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1] + liftY);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          };
          const topLift = -turnFrac * 10 * sc; // Top layer lifts & snaps smoothly during turn!
          let idx = 0;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            const ox = (c - r) * ux, oy = (c + r) * uy - 3 * sz;
            drawTile([[ox, oy], [ox + ux, oy + uy], [ox, oy + 2 * uy], [ox - ux, oy + uy]], topC[idx++], topLift);
          }
          idx = 0;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            const ox = (c - 3) * ux, oy = (c + 3) * uy + (r - 3) * sz;
            drawTile([[ox, oy], [ox + ux, oy + uy], [ox + ux, oy + uy + sz], [ox, oy + sz]], leftC[idx++], r === 0 ? topLift : 0);
          }
          idx = 0;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            const ox = c * ux, oy = (6 - c) * uy + (r - 3) * sz;
            drawTile([[ox, oy], [ox + ux, oy - uy], [ox + ux, oy - uy + sz], [ox, oy + sz]], rightC[idx++], r === 0 ? topLift : 0);
          }
          ctx.restore();
          break;
        }

        case "gamingDecor": {
          // Bold Neon 2D Gamepad Controller Icon + Live Animated RGB Underglow Wave along Bottom
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          // Live animated RGB neon strip along bottom edge
          const hue = (t * 65) % 360;
          const rgbG = ctx.createLinearGradient(0, H, W, H);
          rgbG.addColorStop(0, `hsla(${hue}, 95%, 60%, 0.72)`);
          rgbG.addColorStop(0.5, `hsla(${(hue + 120) % 360}, 95%, 60%, 0.72)`);
          rgbG.addColorStop(1, `hsla(${(hue + 240) % 360}, 95%, 60%, 0.72)`);
          ctx.fillStyle = rgbG;
          ctx.fillRect(0, H - 5 * sc, W, 5 * sc);
          const glowG = ctx.createLinearGradient(0, H - 48 * sc, 0, H);
          glowG.addColorStop(0, "rgba(168, 85, 247, 0)");
          glowG.addColorStop(1, `hsla(${hue}, 90%, 55%, 0.22)`);
          ctx.fillStyle = glowG;
          ctx.fillRect(0, H - 48 * sc, W, 48 * sc);

          // Bold Glowing 2D Gamepad Controller on Right
          const cx = W * 0.80, cy = H * 0.48 + Math.sin(t * 1.6) * 6 * sc;
          ctx.translate(cx, cy);
          ctx.rotate(-0.08 + Math.sin(t * 0.9) * 0.04);
          const R = 52 * sc;
          radialBloom(ctx, 0, 0, R * 2.4, `hsla(${(hue + 60) % 360}, 90%, 60%, 0.22)`);
          ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
          ctx.strokeStyle = `hsla(${hue}, 95%, 68%, 0.95)`;
          ctx.lineWidth = 2.8 * sc;
          // Controller body silhouette
          ctx.beginPath();
          ctx.moveTo(-R * 0.65, -R * 0.36);
          ctx.lineTo(R * 0.65, -R * 0.36);
          ctx.quadraticCurveTo(R * 1.05, -R * 0.34, R * 1.12, R * 0.35);
          ctx.quadraticCurveTo(R * 1.05, R * 0.72, R * 0.68, R * 0.56);
          ctx.lineTo(R * 0.36, R * 0.24);
          ctx.lineTo(-R * 0.36, R * 0.24);
          ctx.lineTo(-R * 0.68, R * 0.56);
          ctx.quadraticCurveTo(-R * 1.05, R * 0.72, -R * 1.12, R * 0.35);
          ctx.quadraticCurveTo(-R * 1.05, -R * 0.34, -R * 0.65, -R * 0.36);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // D-Pad left
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(-R * 0.68, -R * 0.08, R * 0.32, R * 0.11);
          ctx.fillRect(-R * 0.575, -R * 0.185, R * 0.11, R * 0.32);
          // ABXY Colored Buttons right
          [[0.52, -0.14, "#22c55e"], [0.66, -0.02, "#ef4444"], [0.52, 0.10, "#3b82f6"], [0.38, -0.02, "#facc15"]].forEach(([bx, by, col]) => {
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(R * bx, R * by, 5.2 * sc, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          break;
        }

        case "esportsDecor": {
          // Esports Championship Trophy + Crossed Cyber Blades Emblem
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          const cx = W * 0.80, cy = H * 0.46;
          const R = 50 * sc;
          ctx.save();
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, 0, R * 2.5, "rgba(239, 68, 68, 0.26)");
          // Crossed neon cyber blades behind
          ctx.strokeStyle = "#f43f5e"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(-R * 0.92, -R * 0.82); ctx.lineTo(R * 0.92, R * 0.82); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(R * 0.92, -R * 0.82); ctx.lineTo(-R * 0.92, R * 0.82); ctx.stroke();
          // Championship Trophy Cup
          ctx.fillStyle = "rgba(250, 204, 21, 0.92)"; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath();
          ctx.moveTo(-R * 0.46, -R * 0.54); ctx.lineTo(R * 0.46, -R * 0.54);
          ctx.quadraticCurveTo(R * 0.42, R * 0.14, 0, R * 0.22);
          ctx.quadraticCurveTo(-R * 0.42, R * 0.14, -R * 0.46, -R * 0.54);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillRect(-R * 0.10, R * 0.22, R * 0.20, R * 0.34);
          ctx.fillRect(-R * 0.34, R * 0.56, R * 0.68, R * 0.14);
          ctx.restore();
          break;
        }

        case "musicEqualizer": {
          // Live 24-Bar Audio Equalizer across Bottom + Neon Vinyl / Headphones + Floating Notes
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          // 24 animated equalizer bars
          const bars = 24;
          const bw = (W * 0.84) / bars;
          const startX = W * 0.08;
          for (let i = 0; i < bars; i++) {
            const val = 0.22 + 0.78 * Math.abs(Math.sin(t * 2.8 + i * 0.55) * Math.cos(t * 1.4 - i * 0.32));
            const bh = val * H * 0.22;
            const bg2 = ctx.createLinearGradient(0, H - bh, 0, H);
            bg2.addColorStop(0, "#c084fc"); bg2.addColorStop(0.5, "#38bdf8"); bg2.addColorStop(1, "rgba(56, 189, 248, 0.15)");
            ctx.fillStyle = bg2;
            ctx.fillRect(startX + i * bw + bw * 0.18, H - bh, bw * 0.64, bh);
          }
          // Spinning Neon Vinyl Record top-right
          const vx = W * 0.82, vy = H * 0.36, vr = 42 * sc;
          ctx.translate(vx, vy);
          ctx.rotate(t * 1.2);
          radialBloom(ctx, 0, 0, vr * 2.2, "rgba(192, 132, 252, 0.24)");
          ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.arc(0, 0, vr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.2 * sc;
          ctx.beginPath(); ctx.arc(0, 0, vr * 0.72, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, vr * 0.52, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(0, 0, vr * 0.30, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#090d16"; ctx.beginPath(); ctx.arc(0, 0, vr * 0.08, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }

        case "stemAtom": {
          // Bohr Atom with Orbiting Electrons + Floating Math/Physics Formulas + DNA Helix
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          // Floating STEM symbols
          ctx.font = `700 ${Math.round(16 * sc)}px Georgia, serif`;
          ctx.fillStyle = "rgba(52, 211, 153, 0.38)";
          [["E = mc²", 0.10, 0.22], ["∑ f(x)", 0.16, 0.76], ["π ≈ 3.1415", 0.44, 0.18], ["ΔE · Δt ≥ ħ/2", 0.36, 0.84], ["∞", 0.24, 0.46]].forEach(([s, sx, sy], idx) => {
            ctx.fillText(s, W * sx, H * sy + Math.sin(t * 1.1 + idx) * 7 * sc);
          });
          // Animated Bohr Atom on Right
          const cx = W * 0.80, cy = H * 0.48, R = 54 * sc;
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, 0, R * 2.4, "rgba(16, 185, 129, 0.22)");
          ctx.fillStyle = "#34d399";
          ctx.beginPath(); ctx.arc(0, 0, 8.5 * sc, 0, Math.PI * 2); ctx.fill();
          for (let k = 0; k < 3; k++) {
            ctx.save();
            ctx.rotate((k * Math.PI) / 3 + t * 0.15);
            ctx.strokeStyle = "rgba(52, 211, 153, 0.65)"; ctx.lineWidth = 1.8 * sc;
            ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
            const ea = t * (2.2 + k * 0.4) + k * 2;
            const ex = Math.cos(ea) * R, ey = Math.sin(ea) * R * 0.38;
            ctx.fillStyle = "#a7f3d0"; ctx.beginPath(); ctx.arc(ex, ey, 4.2 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "blackHole": {
          // True 60fps Animated Gargantua Black Hole: Spinning Relativistic Accretion Disk, Spiralling Matter & Lensing Halo
          const sc = Math.max(0.45, Math.min(1.35, minDim / 640));
          const cx = W * (l.x ?? 0.64);
          const cy = H * (l.y ?? 0.48);
          const R = 56 * sc;
          const pulse = 1 + Math.sin(t * 1.8) * 0.035;
          ctx.save();
          ctx.translate(cx, cy);

          // 1. Expanding subtle gravitational wave ripples
          for (let w = 0; w < 3; w++) {
            const prog = (t * 0.22 + w / 3) % 1;
            const wr = R * (1.25 + prog * 4.2);
            ctx.strokeStyle = `rgba(251, 146, 60, ${((1 - prog) * 0.14).toFixed(3)})`;
            ctx.lineWidth = 1.4 * sc;
            ctx.beginPath(); ctx.arc(0, 0, wr, 0, Math.PI * 2); ctx.stroke();
          }

          // 2. Deep ambient relativistic glow
          radialBloom(ctx, 0, 0, R * 4.8 * pulse, "rgba(251, 146, 60, 0.22)");
          radialBloom(ctx, 0, 0, R * 2.5 * pulse, "rgba(254, 215, 170, 0.20)");

          // 3. Back half of warped gravitational lensing halo (upper & lower bent disk light)
          ctx.save();
          ctx.rotate(-0.22);
          for (let ring = 0; ring < 4; ring++) {
            const rr = R * (1.08 + ring * 0.11);
            const alpha = (0.72 - ring * 0.15) * (0.88 + 0.12 * Math.sin(t * 2.6 + ring));
            ctx.strokeStyle = ring === 0 ? `rgba(255, 247, 220, ${alpha.toFixed(3)})` : `rgba(251, 146, 60, ${alpha.toFixed(3)})`;
            ctx.lineWidth = (4.2 - ring * 0.8) * sc;
            ctx.beginPath(); ctx.arc(0, 0, rr, Math.PI * 1.03, Math.PI * 1.97); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, rr * 1.02, Math.PI * 0.06, Math.PI * 0.94); ctx.stroke();
          }

          // 4. Spinning tilted accretion disk (back-to-front animated plasma arcs)
          ctx.save();
          ctx.scale(1, 0.27);
          const dg = ctx.createRadialGradient(0, 0, R * 1.06, 0, 0, R * 3.8);
          dg.addColorStop(0, "rgba(255, 250, 225, 0.96)");
          dg.addColorStop(0.24, "rgba(251, 165, 65, 0.85)");
          dg.addColorStop(0.58, "rgba(194, 65, 12, 0.42)");
          dg.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(0, 0, R * 3.8, 0, Math.PI * 2); ctx.fill();

          // Animated rotating hot plasma streams & Doppler streaks
          for (let s = 0; s < 14; s++) {
            const orbitR = R * (1.22 + (s / 14) * 2.35);
            const angSpd = (1.9 - (s / 14) * 1.15) * (s % 2 === 0 ? 1 : 0.82);
            const a0 = t * angSpd + s * 1.37;
            const span = 0.55 + (s % 3) * 0.35;
            const bright = s < 5 ? "255, 244, 210" : "251, 146, 60";
            ctx.strokeStyle = `rgba(${bright}, ${(0.72 - (s / 14) * 0.45).toFixed(3)})`;
            ctx.lineWidth = (3.4 - (s / 14) * 2.0) * sc;
            ctx.beginPath();
            ctx.arc(0, 0, orbitR, a0, a0 + span);
            ctx.stroke();
          }

          // Spiralling infalling matter particles pulled into the event horizon
          for (let p = 0; p < 28; p++) {
            const life = (t * 0.38 + p / 28) % 1;
            const pr = R * (3.7 - life * 2.62);
            const pa = p * 2.399 + life * 5.8 + t * 0.9;
            const pxp = Math.cos(pa) * pr;
            const pyp = Math.sin(pa) * pr;
            const a = Math.sin(life * Math.PI) * 0.88;
            ctx.fillStyle = life > 0.65 ? `rgba(255, 251, 235, ${a.toFixed(3)})` : `rgba(251, 146, 60, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(pxp, pyp, (1.6 + (1 - life) * 1.8) * sc, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // 5. Pure pitch-black Event Horizon + razor-sharp shimmering photon ring
          ctx.fillStyle = "#000000";
          ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255, 248, 220, ${(0.88 + 0.12 * Math.sin(t * 4.2)).toFixed(3)})`;
          ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, Math.PI * 2); ctx.stroke();

          // 6. Front crossing equatorial plasma band in front of the black hole shadow
          ctx.save();
          ctx.scale(1, 0.27);
          for (let f = 0; f < 5; f++) {
            const fr = R * (1.28 + f * 0.34);
            const fa = (t * (1.7 - f * 0.22) + f * 1.1) % (Math.PI * 2);
            ctx.strokeStyle = f < 2 ? "rgba(255, 250, 225, 0.92)" : "rgba(251, 146, 60, 0.72)";
            ctx.lineWidth = (4.0 - f * 0.55) * sc;
            ctx.beginPath();
            ctx.arc(0, 0, fr, 0.08 + Math.sin(fa) * 0.08, Math.PI - 0.08 + Math.cos(fa) * 0.08);
            ctx.stroke();
          }
          ctx.restore();

          ctx.restore();
          ctx.restore();
          break;
        }
        case "bobaPearls": {
          // Cute 2D Animated Glossy Tapioca Pearls Floating & Bobbing Along the Bottom
          const count = l.count ?? 24;
          const sc = Math.max(0.55, Math.min(1.25, minDim / 720));
          ctx.save();
          for (let i = 0; i < count; i++) {
            const seed = (i * 1.6180339) % 1;
            const r = (10 + (i % 5) * 3.2) * sc;
            const bx = ((seed * 1.12 - 0.06) * W + Math.sin(t * (0.55 + (i % 4) * 0.14) + i * 1.7) * 18 * sc + W) % (W + 40) - 20;
            const baseDepth = H - r * 1.2 - ((i * 29) % Math.max(40, Math.round(H * 0.18)));
            const by = baseDepth + Math.sin(t * (1.1 + (i % 3) * 0.35) + i * 2.1) * (10 + (i % 4) * 4) * sc;
            // Soft shadow
            ctx.fillStyle = "rgba(74, 39, 16, 0.24)";
            ctx.beginPath(); ctx.arc(bx + 2 * sc, by + 3 * sc, r, 0, Math.PI * 2); ctx.fill();
            // Rich glossy dark brown pearl body
            const pg = ctx.createRadialGradient(bx - r * 0.32, by - r * 0.32, r * 0.08, bx, by, r);
            pg.addColorStop(0, "#6b3e26");
            pg.addColorStop(0.45, "#2d160c");
            pg.addColorStop(1, "#160904");
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
            // Cute 2D crisp specular highlight dot
            ctx.fillStyle = "rgba(255, 245, 230, 0.72)";
            ctx.beginPath(); ctx.arc(bx - r * 0.34, by - r * 0.34, r * 0.22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(255, 245, 230, 0.40)";
            ctx.beginPath(); ctx.arc(bx - r * 0.14, by - r * 0.52, r * 0.10, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "coffeeSteam": {
          // Soft Animated Hot Coffee Steam Wisps Rising Gently
          const sx = W * (l.x ?? 0.755), sy = H * (l.y ?? 0.69);
          const sc = Math.max(0.5, Math.min(1.25, minDim / 720));
          ctx.save();
          for (let i = 0; i < 6; i++) {
            const life = (t * 0.26 + i / 6) % 1;
            const y = sy - life * 125 * sc;
            const x = sx + Math.sin(life * 5.2 + i * 1.4 + t * 1.1) * (14 + life * 16) * sc + (i - 2.5) * 6 * sc;
            const rad = (10 + life * 24) * sc;
            const alpha = Math.sin(life * Math.PI) * 0.24;
            const sg = ctx.createRadialGradient(x, y, 1, x, y, rad);
            sg.addColorStop(0, `rgba(255, 248, 235, ${alpha.toFixed(3)})`);
            sg.addColorStop(1, "rgba(255, 248, 235, 0)");
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "sceneIronMan": {
          // Full Vector Portrait: Iron Man MK-85 Helmet, Shoulders, Glowing Eyes, Arc Reactor & Dual Repulsor Blasts
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.78 + px * 0.35, cy = H * 0.54 + py * 0.35;
          const pulse = 0.90 + 0.10 * Math.sin(t * 3.8);
          ctx.save();
          // Subtle Stark diagonal HUD lines
          ctx.strokeStyle = "rgba(239, 68, 68, 0.10)"; ctx.lineWidth = 1.2;
          for (let i = 0; i < 5; i++) {
            const ox = (i * 130 + (t * 20) % 130) - 60;
            ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox - H * 0.35, H); ctx.stroke();
          }
          ctx.translate(cx, cy + Math.sin(t * 1.4) * 5 * sc);
          radialBloom(ctx, 0, -10 * sc, 210 * sc * pulse, "rgba(56, 189, 248, 0.20)");
          // Armored Crimson Shoulders & Torso Silhouette
          ctx.fillStyle = "#5c0b16"; ctx.strokeStyle = "rgba(250, 204, 21, 0.55)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-115 * sc, 155 * sc); ctx.lineTo(-92 * sc, 36 * sc); ctx.lineTo(-44 * sc, 14 * sc);
          ctx.lineTo(44 * sc, 14 * sc); ctx.lineTo(92 * sc, 36 * sc); ctx.lineTo(115 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Gold shoulder trim accents
          ctx.fillStyle = "rgba(234, 179, 8, 0.72)";
          ctx.beginPath(); ctx.moveTo(-88 * sc, 42 * sc); ctx.lineTo(-46 * sc, 24 * sc); ctx.lineTo(-56 * sc, 62 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(88 * sc, 42 * sc); ctx.lineTo(46 * sc, 24 * sc); ctx.lineTo(56 * sc, 62 * sc); ctx.closePath(); ctx.fill();
          // MK-85 Helmet Dome (Crimson)
          ctx.fillStyle = "#881322"; ctx.strokeStyle = "rgba(254, 240, 138, 0.72)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-42 * sc, -48 * sc); ctx.quadraticCurveTo(-46 * sc, -118 * sc, 0, -124 * sc);
          ctx.quadraticCurveTo(46 * sc, -118 * sc, 42 * sc, -48 * sc);
          ctx.lineTo(34 * sc, 8 * sc); ctx.lineTo(0, 22 * sc); ctx.lineTo(-34 * sc, 8 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Gold Faceplate
          ctx.fillStyle = "#ca8a04";
          ctx.beginPath();
          ctx.moveTo(-30 * sc, -82 * sc); ctx.lineTo(-14 * sc, -96 * sc); ctx.lineTo(-8 * sc, -78 * sc);
          ctx.lineTo(8 * sc, -78 * sc); ctx.lineTo(14 * sc, -96 * sc); ctx.lineTo(30 * sc, -82 * sc);
          ctx.lineTo(26 * sc, -22 * sc); ctx.lineTo(16 * sc, 4 * sc); ctx.lineTo(-16 * sc, 4 * sc); ctx.lineTo(-26 * sc, -22 * sc);
          ctx.closePath(); ctx.fill();
          // Glowing Cyan Slit Eyes
          radialBloom(ctx, -14 * sc, -52 * sc, 18 * sc, "rgba(125, 211, 252, 0.65)");
          radialBloom(ctx, 14 * sc, -52 * sc, 18 * sc, "rgba(125, 211, 252, 0.65)");
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath(); ctx.moveTo(-24 * sc, -56 * sc); ctx.lineTo(-6 * sc, -50 * sc); ctx.lineTo(-20 * sc, -47 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(24 * sc, -56 * sc); ctx.lineTo(6 * sc, -50 * sc); ctx.lineTo(20 * sc, -47 * sc); ctx.closePath(); ctx.fill();
          // Jaw slit
          ctx.strokeStyle = "#450a0a"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-14 * sc, -12 * sc); ctx.lineTo(14 * sc, -12 * sc); ctx.stroke();
          // Glowing MK-85 Triangular Chest Arc Reactor
          radialBloom(ctx, 0, 74 * sc, 46 * sc * pulse, "rgba(56, 189, 248, 0.55)");
          ctx.fillStyle = "#e0f2fe"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3 * sc;
          ctx.beginPath(); ctx.moveTo(-22 * sc, 58 * sc); ctx.lineTo(22 * sc, 58 * sc); ctx.lineTo(0, 96 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Left Outstretched Repulsor Blast Orb
          const rx = -132 * sc, ry = 54 * sc;
          radialBloom(ctx, rx, ry, 58 * sc * pulse, "rgba(56, 189, 248, 0.55)");
          ctx.fillStyle = "#f0f9ff"; ctx.beginPath(); ctx.arc(rx, ry, 14 * sc * pulse, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(125, 211, 252, 0.80)"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.arc(rx, ry, 24 * sc * pulse, t * 2, t * 2 + Math.PI * 1.4); ctx.stroke();
          ctx.restore();
          break;
        }
        case "sceneThor": {
          // Full Vector Scene: Thor Armored Silhouette + Flowing Red Cape + Glowing Mjolnir + Bifrost Beams & Lightning
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          ctx.save();
          const prismCols = ["rgba(56,189,248,0.13)", "rgba(99,102,241,0.11)", "rgba(192,132,252,0.10)", "rgba(244,114,182,0.08)"];
          for (let i = 0; i < 8; i++) {
            const bx = ((i * 0.15 + t * 0.025) % 1.3 - 0.15) * W;
            const bw = (22 + (i % 3) * 16) * sc;
            ctx.fillStyle = prismCols[i % prismCols.length];
            ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + bw, 0); ctx.lineTo(bx - H * 0.34 + bw, H); ctx.lineTo(bx - H * 0.34, H); ctx.closePath(); ctx.fill();
          }
          const cx = W * 0.78 + px * 0.3, cy = H * 0.56 + py * 0.3;
          ctx.translate(cx, cy);
          // Flowing Crimson Cape billowing behind
          ctx.fillStyle = "rgba(153, 27, 27, 0.82)";
          ctx.beginPath();
          ctx.moveTo(-36 * sc, -48 * sc);
          ctx.quadraticCurveTo(-110 * sc + Math.sin(t * 2.2) * 14 * sc, 45 * sc, -135 * sc + Math.cos(t * 1.8) * 12 * sc, 155 * sc);
          ctx.lineTo(42 * sc, 155 * sc); ctx.lineTo(36 * sc, -48 * sc); ctx.closePath(); ctx.fill();
          // Armored Asgardian Torso & Head Silhouette
          ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "rgba(148, 163, 184, 0.55)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-48 * sc, 155 * sc); ctx.lineTo(-56 * sc, -28 * sc); ctx.lineTo(-22 * sc, -52 * sc);
          ctx.lineTo(22 * sc, -52 * sc); ctx.lineTo(54 * sc, -24 * sc); ctx.lineTo(46 * sc, 155 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Chest armor discs (6 glowing silver-blue Asgardian plates)
          ctx.fillStyle = "rgba(186, 230, 253, 0.65)";
          for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c += 2) {
            ctx.beginPath(); ctx.arc(c * 20 * sc, (-18 + r * 26) * sc, 6.5 * sc, 0, Math.PI * 2); ctx.fill();
          }
          // Head + glowing lightning eyes
          ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(0, -78 * sc, 24 * sc, 0, Math.PI * 2); ctx.fill();
          radialBloom(ctx, -8 * sc, -80 * sc, 12 * sc, "rgba(125, 211, 252, 0.85)");
          radialBloom(ctx, 8 * sc, -80 * sc, 12 * sc, "rgba(125, 211, 252, 0.85)");
          ctx.fillStyle = "#e0f2fe"; ctx.fillRect(-13 * sc, -82 * sc, 8 * sc, 3.5 * sc); ctx.fillRect(5 * sc, -82 * sc, 8 * sc, 3.5 * sc);
          // Raised Right Arm Gripping Mjolnir Hammer!
          const hx = -98 * sc, hy = -72 * sc + Math.sin(t * 2) * 4 * sc;
          ctx.strokeStyle = "#334155"; ctx.lineWidth = 14 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(-46 * sc, -22 * sc); ctx.lineTo(hx + 22 * sc, hy + 28 * sc); ctx.stroke();
          ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.48);
          radialBloom(ctx, 0, 0, 72 * sc, "rgba(56, 189, 248, 0.42)");
          ctx.fillStyle = "#78350f"; ctx.fillRect(-5 * sc, 18 * sc, 10 * sc, 54 * sc); // leather handle
          ctx.fillStyle = "#64748b"; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-34 * sc, -22 * sc, 68 * sc, 44 * sc, 6 * sc) : ctx.rect(-34 * sc, -22 * sc, 68 * sc, 44 * sc);
          ctx.fill(); ctx.stroke();
          ctx.restore();
          // Crackling lightning arcs from Mjolnir
          for (let b = 0; b < 4; b++) {
            const ang = t * 1.4 + b * 1.57;
            ctx.strokeStyle = b % 2 === 0 ? "rgba(224, 242, 254, 0.88)" : "rgba(56, 189, 248, 0.72)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.moveTo(hx, hy);
            for (let s = 1; s <= 5; s++) {
              const dist = s * 22 * sc, jit = Math.sin(t * 18 + b * 5 + s * 3) * 11 * sc;
              ctx.lineTo(hx + Math.cos(ang) * dist - Math.sin(ang) * jit, hy + Math.sin(ang) * dist + Math.cos(ang) * jit);
            }
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneDoom": {
          // Full Vector Portrait: Doctor Doom Hooded Cloak, Sculpted Steel Mask, Glowing Emerald Eyes & Mystic Hex Runes
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.78 + px * 0.3, cy = H * 0.54 + py * 0.3;
          const pulse = 0.88 + 0.12 * Math.sin(t * 2.4);
          ctx.save(); ctx.translate(cx, cy);
          // Rotating Latverian emerald arcane hex circle behind Doom
          radialBloom(ctx, 0, -24 * sc, 185 * sc * pulse, "rgba(16, 185, 129, 0.24)");
          ctx.save(); ctx.translate(0, -24 * sc); ctx.rotate(t * 0.16);
          ctx.strokeStyle = "rgba(52, 211, 153, 0.34)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath(); ctx.arc(0, 0, 128 * sc, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
              const a = (i / 6) * Math.PI * 2 + k * (Math.PI / 6);
              i === 0 ? ctx.moveTo(Math.cos(a) * 116 * sc, Math.sin(a) * 116 * sc) : ctx.lineTo(Math.cos(a) * 116 * sc, Math.sin(a) * 116 * sc);
            }
            ctx.stroke();
          }
          ctx.restore();
          // Deep Emerald-Black Hooded Cloak & Armored Shoulders
          ctx.fillStyle = "#042016"; ctx.strokeStyle = "rgba(52, 211, 153, 0.45)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-125 * sc, 155 * sc); ctx.quadraticCurveTo(-110 * sc, 32 * sc, -62 * sc, -6 * sc);
          ctx.quadraticCurveTo(-78 * sc, -96 * sc, 0, -134 * sc);
          ctx.quadraticCurveTo(78 * sc, -96 * sc, 62 * sc, -6 * sc);
          ctx.quadraticCurveTo(110 * sc, 32 * sc, 125 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Inner dark shadow under hood
          ctx.fillStyle = "#020b08";
          ctx.beginPath();
          ctx.moveTo(-54 * sc, -18 * sc); ctx.quadraticCurveTo(-56 * sc, -98 * sc, 0, -112 * sc);
          ctx.quadraticCurveTo(56 * sc, -98 * sc, 54 * sc, -18 * sc);
          ctx.quadraticCurveTo(0, 26 * sc, -54 * sc, -18 * sc); ctx.fill();
          // Sculpted Metallic Steel Doom Mask
          const mg = ctx.createLinearGradient(-42 * sc, -90 * sc, 42 * sc, 10 * sc);
          mg.addColorStop(0, "#1e293b"); mg.addColorStop(0.5, "#64748b"); mg.addColorStop(1, "#0f172a");
          ctx.fillStyle = mg; ctx.strokeStyle = "rgba(110, 231, 183, 0.62)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-36 * sc, -76 * sc); ctx.lineTo(0, -96 * sc); ctx.lineTo(36 * sc, -76 * sc);
          ctx.lineTo(38 * sc, -24 * sc); ctx.lineTo(24 * sc, 8 * sc); ctx.lineTo(0, 18 * sc);
          ctx.lineTo(-24 * sc, 8 * sc); ctx.lineTo(-38 * sc, -24 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Rivets & Brow Ridge
          ctx.strokeStyle = "rgba(15, 23, 42, 0.85)"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.moveTo(-34 * sc, -62 * sc); ctx.lineTo(0, -52 * sc); ctx.lineTo(34 * sc, -62 * sc); ctx.stroke();
          // Glowing Emerald Eyes inside dark recessed eye sockets
          ctx.fillStyle = "#020617";
          ctx.beginPath(); ctx.moveTo(-28 * sc, -54 * sc); ctx.lineTo(-7 * sc, -48 * sc); ctx.lineTo(-10 * sc, -38 * sc); ctx.lineTo(-26 * sc, -42 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(28 * sc, -54 * sc); ctx.lineTo(7 * sc, -48 * sc); ctx.lineTo(10 * sc, -38 * sc); ctx.lineTo(26 * sc, -42 * sc); ctx.closePath(); ctx.fill();
          radialBloom(ctx, -17 * sc, -46 * sc, 18 * sc * pulse, "rgba(52, 211, 153, 0.85)");
          radialBloom(ctx, 17 * sc, -46 * sc, 18 * sc * pulse, "rgba(52, 211, 153, 0.85)");
          ctx.fillStyle = "#a7f3d0";
          ctx.beginPath(); ctx.ellipse(-17 * sc, -46 * sc, 6.5 * sc, 2.8 * sc, 0.15, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(17 * sc, -46 * sc, 6.5 * sc, 2.8 * sc, -0.15, 0, Math.PI * 2); ctx.fill();
          // Metallic Mouth Grille Vents
          ctx.fillStyle = "#020617";
          for (let v = -2; v <= 2; v++) ctx.fillRect((v * 7 - 2) * sc, -14 * sc, 4 * sc, 18 * sc);
          // Twin Gold Cloak Clasps
          ctx.fillStyle = "#d97706";
          ctx.beginPath(); ctx.arc(-44 * sc, 36 * sc, 9 * sc, 0, Math.PI * 2); ctx.arc(44 * sc, 36 * sc, 9 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneWanda": {
          // Full Vector Silhouette: Scarlet Witch with Iconic Red Tiara Crown, Flowing Cloak & Channeling Chaos Hex Orbs
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.77 + px * 0.35, cy = H * 0.56 + py * 0.35;
          const hover = Math.sin(t * 1.8) * 7 * sc;
          ctx.save(); ctx.translate(cx, cy + hover);
          radialBloom(ctx, 0, -20 * sc, 210 * sc, "rgba(220, 38, 38, 0.28)");
          // Swirling Chaos Hex Rings behind Wanda
          for (let ring = 0; ring < 2; ring++) {
            ctx.save(); ctx.translate(0, -25 * sc); ctx.rotate(t * (ring === 0 ? 0.35 : -0.45));
            const rr = (96 + ring * 38) * sc;
            ctx.strokeStyle = ring === 0 ? "rgba(252, 165, 165, 0.55)" : "rgba(239, 68, 68, 0.38)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              i === 0 ? ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.stroke(); ctx.restore();
          }
          // Flowing Silhouette Dress & Outstretched Arms
          ctx.fillStyle = "#1a0308"; ctx.strokeStyle = "rgba(248, 113, 113, 0.55)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-66 * sc, 155 * sc); ctx.quadraticCurveTo(-36 * sc, 45 * sc, -24 * sc, -12 * sc);
          ctx.lineTo(-98 * sc, -6 * sc); ctx.lineTo(-94 * sc, -20 * sc); ctx.lineTo(-24 * sc, -34 * sc);
          ctx.lineTo(24 * sc, -34 * sc); ctx.lineTo(94 * sc, -20 * sc); ctx.lineTo(98 * sc, -6 * sc);
          ctx.lineTo(24 * sc, -12 * sc); ctx.quadraticCurveTo(36 * sc, 45 * sc, 66 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Flowing Hair & Head Silhouette
          ctx.fillStyle = "#1a0308";
          ctx.beginPath(); ctx.arc(0, -64 * sc, 24 * sc, 0, Math.PI * 2); ctx.fill();
          // Iconic Crimson Scarlet Witch Tiara Crown!
          ctx.fillStyle = "#ef4444"; ctx.strokeStyle = "#fecaca"; ctx.lineWidth = 1.4 * sc;
          ctx.beginPath();
          ctx.moveTo(-24 * sc, -68 * sc); ctx.lineTo(-30 * sc, -104 * sc); ctx.lineTo(-8 * sc, -82 * sc);
          ctx.lineTo(0, -94 * sc); ctx.lineTo(8 * sc, -82 * sc); ctx.lineTo(30 * sc, -104 * sc);
          ctx.lineTo(24 * sc, -68 * sc); ctx.lineTo(0, -75 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Glowing Red Eyes
          ctx.fillStyle = "#fecaca"; ctx.fillRect(-10 * sc, -66 * sc, 6 * sc, 2.5 * sc); ctx.fillRect(4 * sc, -66 * sc, 6 * sc, 2.5 * sc);
          // Twin Glowing Chaos Magic Orbs in Outstretched Hands
          for (const side of [-1, 1]) {
            const ox = side * 102 * sc, oy = -14 * sc;
            radialBloom(ctx, ox, oy, 46 * sc, "rgba(239, 68, 68, 0.65)");
            ctx.fillStyle = "#fecaca"; ctx.beginPath(); ctx.arc(ox, oy, 9 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "rgba(248, 113, 113, 0.85)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.arc(ox, oy, 18 * sc, t * 3 * side, t * 3 * side + Math.PI * 1.4); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneMoonKnight": {
          // Full Vector Scene: Hooded White-Caped Moon Knight Standing Before Crisp Silver Crescent Moon & Egyptian Pyramids
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.77 + px * 0.3, cy = H * 0.52 + py * 0.3;
          ctx.save();
          // Egyptian Pyramids on horizon
          ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
          ctx.beginPath(); ctx.moveTo(W * 0.04, H); ctx.lineTo(W * 0.18, H * 0.72); ctx.lineTo(W * 0.32, H); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(W * 0.24, H); ctx.lineTo(W * 0.35, H * 0.79); ctx.lineTo(W * 0.46, H); ctx.closePath(); ctx.fill();
          // Huge Crisp True-Vector Silver Crescent Moon behind Moon Knight
          const mr = 94 * sc;
          radialBloom(ctx, cx, cy - 30 * sc, mr * 2.8, "rgba(226, 232, 240, 0.20)");
          ctx.save(); ctx.translate(cx, cy - 30 * sc); ctx.rotate(-0.32);
          ctx.fillStyle = "#f1f5f9";
          ctx.beginPath();
          ctx.arc(0, 0, mr, Math.PI * 0.25, Math.PI * 1.75, false);
          ctx.arc(mr * 0.38, 0, mr * 0.82, Math.PI * 1.62, Math.PI * 0.38, true);
          ctx.closePath(); ctx.fill(); ctx.restore();
          // Moon Knight Hooded White Cloak & Standing Silhouette
          ctx.save(); ctx.translate(cx, cy + 28 * sc);
          // Flowing crescent-shaped white cape
          ctx.fillStyle = "rgba(226, 232, 240, 0.88)";
          ctx.beginPath();
          ctx.moveTo(-92 * sc, 130 * sc); ctx.quadraticCurveTo(-72 * sc, 10 * sc, -34 * sc, -48 * sc);
          ctx.quadraticCurveTo(0, -104 * sc, 34 * sc, -48 * sc);
          ctx.quadraticCurveTo(72 * sc, 10 * sc, 92 * sc, 130 * sc);
          ctx.quadraticCurveTo(0, 108 * sc, -92 * sc, 130 * sc); ctx.fill();
          // Dark shadowed face inside white hood + glowing white eyes
          ctx.fillStyle = "#090d1a";
          ctx.beginPath(); ctx.moveTo(-20 * sc, -52 * sc); ctx.lineTo(0, -84 * sc); ctx.lineTo(20 * sc, -52 * sc); ctx.lineTo(0, -26 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.ellipse(-7 * sc, -56 * sc, 4.5 * sc, 2 * sc, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(7 * sc, -56 * sc, 4.5 * sc, 2 * sc, -0.2, 0, Math.PI * 2); ctx.fill();
          // Silver crescent emblem on chest
          ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.arc(0, 8 * sc, 12 * sc, 0.4, Math.PI * 1.6); ctx.stroke();
          ctx.restore();
          // 3 Orbiting Silver Crescent Darts
          for (let d = 0; d < 3; d++) {
            const ang = t * 0.72 + (d * Math.PI * 2) / 3;
            const dx = cx + Math.cos(ang) * 135 * sc, dy = cy - 18 * sc + Math.sin(ang) * 82 * sc;
            ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang + Math.PI / 2);
            ctx.strokeStyle = "rgba(248, 250, 252, 0.85)"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.arc(0, 0, 11 * sc, -1.1, 1.1); ctx.stroke(); ctx.restore();
          }
          ctx.restore();
          break;
        }
        case "sceneBlackPanther": {
          // Full Vector Portrait: Wakandan Black Panther Cowl, Glowing Purple Kinetic Eyes, Claw-Tooth Necklace & Vibranium Hex
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const hexR = 30 * sc, dx = hexR * 1.732, dy = hexR * 1.5;
          ctx.save();
          // Vibranium kinetic hex-weave across right half
          for (let row = -1; row < Math.ceil(H / dy) + 1; row++) {
            for (let col = Math.floor((W * 0.42) / dx); col < Math.ceil(W / dx) + 2; col++) {
              const hx = col * dx + (row % 2 ? dx * 0.5 : 0);
              const hy = row * dy;
              const wave = 0.5 + 0.5 * Math.sin(t * 2.2 - Math.hypot(hx - W * 0.78, hy - H * 0.52) * 0.015);
              if (wave < 0.36) continue;
              ctx.strokeStyle = `rgba(168, 85, 247, ${((wave - 0.36) * 0.38).toFixed(3)})`; ctx.lineWidth = 1.2 * sc;
              ctx.beginPath();
              for (let i = 0; i <= 6; i++) {
                const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
                i === 0 ? ctx.moveTo(hx + Math.cos(a) * hexR * 0.9, hy + Math.sin(a) * hexR * 0.9) : ctx.lineTo(hx + Math.cos(a) * hexR * 0.9, hy + Math.sin(a) * hexR * 0.9);
              }
              ctx.stroke();
            }
          }
          const cx = W * 0.78 + px * 0.3, cy = H * 0.56 + py * 0.3;
          const pulse = 0.85 + 0.15 * Math.sin(t * 3.0);
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, -25 * sc, 180 * sc * pulse, "rgba(168, 85, 247, 0.28)");
          // Armored Panther Shoulders
          ctx.fillStyle = "#0b0714"; ctx.strokeStyle = "rgba(192, 132, 252, 0.58)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-116 * sc, 155 * sc); ctx.lineTo(-92 * sc, 28 * sc); ctx.lineTo(-34 * sc, 4 * sc);
          ctx.lineTo(34 * sc, 4 * sc); ctx.lineTo(92 * sc, 28 * sc); ctx.lineTo(116 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Silver Vibranium Claw-Tooth Necklace!
          ctx.fillStyle = "#e2e8f0";
          for (let k = -4; k <= 4; k++) {
            const a = (k / 5) * 1.1;
            const nx = Math.sin(a) * 58 * sc, ny = 22 * sc + Math.cos(a) * 28 * sc;
            ctx.beginPath(); ctx.moveTo(nx - 3.5 * sc, ny - 6 * sc); ctx.lineTo(nx + 3.5 * sc, ny - 6 * sc); ctx.lineTo(nx, ny + 12 * sc); ctx.closePath(); ctx.fill();
          }
          // Fierce Panther Cowl with Pointed Ears
          ctx.fillStyle = "#110a1e"; ctx.strokeStyle = "rgba(216, 180, 254, 0.72)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-38 * sc, -66 * sc); ctx.lineTo(-42 * sc, -118 * sc); ctx.lineTo(-16 * sc, -94 * sc);
          ctx.lineTo(16 * sc, -94 * sc); ctx.lineTo(42 * sc, -118 * sc); ctx.lineTo(38 * sc, -66 * sc);
          ctx.lineTo(44 * sc, -26 * sc); ctx.lineTo(24 * sc, 10 * sc); ctx.lineTo(0, 20 * sc);
          ctx.lineTo(-24 * sc, 10 * sc); ctx.lineTo(-44 * sc, -26 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Glowing Purple Kinetic Eyes & Vibranium Mask Markings
          radialBloom(ctx, -18 * sc, -50 * sc, 18 * sc * pulse, "rgba(192, 132, 252, 0.85)");
          radialBloom(ctx, 18 * sc, -50 * sc, 18 * sc * pulse, "rgba(192, 132, 252, 0.85)");
          ctx.fillStyle = "#f3e8ff";
          ctx.beginPath(); ctx.moveTo(-29 * sc, -56 * sc); ctx.lineTo(-8 * sc, -48 * sc); ctx.lineTo(-22 * sc, -44 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(29 * sc, -56 * sc); ctx.lineTo(8 * sc, -48 * sc); ctx.lineTo(22 * sc, -44 * sc); ctx.closePath(); ctx.fill();
          // Kinetic Purple Claw Slash Arcs
          for (let c = -1; c <= 1; c++) {
            ctx.strokeStyle = `rgba(216, 180, 254, ${(0.55 * pulse).toFixed(2)})`; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath();
            ctx.moveTo(-125 * sc + c * 16 * sc, -90 * sc + c * 14 * sc);
            ctx.quadraticCurveTo(-50 * sc + c * 12 * sc, -15 * sc, -10 * sc + c * 16 * sc, 65 * sc + c * 12 * sc);
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneBatman": {
          // Full Vector Scene: Caped Batman Silhouette Perched on Gotham Rooftop + Sweeping Bat-Signal Spotlight
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const sx = W * 0.24 + Math.sin(t * 0.42) * 38 * sc, sy = H * 0.25 + Math.cos(t * 0.34) * 14 * sc, sr = 54 * sc;
          ctx.save();
          // Sweeping Bat-Signal Beam
          const beam = ctx.createLinearGradient(W * 0.08, H * 0.96, sx, sy);
          beam.addColorStop(0, "rgba(250, 204, 21, 0.04)"); beam.addColorStop(1, "rgba(254, 240, 138, 0.24)");
          ctx.fillStyle = beam;
          ctx.beginPath(); ctx.moveTo(W * 0.06, H); ctx.lineTo(sx - sr, sy - sr * 0.2); ctx.lineTo(sx + sr, sy + sr * 0.3); ctx.lineTo(W * 0.12, H); ctx.closePath(); ctx.fill();
          radialBloom(ctx, sx, sy, sr * 2.2, "rgba(250, 204, 21, 0.20)");
          ctx.fillStyle = "rgba(254, 240, 138, 0.26)"; ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.68, -0.18, 0, Math.PI * 2); ctx.fill();
          // Gotham City Skyline Silhouettes
          const blds = [[0,0.24,0.11],[0.10,0.32,0.09],[0.18,0.19,0.12],[0.29,0.27,0.09],[0.54,0.20,0.11],[0.64,0.29,0.10],[0.73,0.18,0.16],[0.88,0.30,0.13]];
          ctx.fillStyle = "rgba(7, 10, 18, 0.92)";
          for (const [bx, bh, bw] of blds) ctx.fillRect(bx * W, H * (1 - bh), bw * W, H * bh);
          // Caped Batman Silhouette Standing on Right Rooftop!
          const bx = W * 0.80, by = H * 0.72;
          ctx.save(); ctx.translate(bx, by);
          // Billowing Scalloped Cape
          ctx.fillStyle = "#03050a"; ctx.strokeStyle = "rgba(148, 163, 184, 0.36)"; ctx.lineWidth = 1.6 * sc;
          ctx.beginPath();
          ctx.moveTo(-26 * sc, -66 * sc);
          ctx.quadraticCurveTo(-96 * sc + Math.sin(t * 2.2) * 10 * sc, 10 * sc, -112 * sc + Math.cos(t * 1.8) * 8 * sc, 118 * sc);
          ctx.lineTo(-68 * sc, 96 * sc); ctx.lineTo(-32 * sc, 122 * sc); ctx.lineTo(0, 102 * sc);
          ctx.lineTo(34 * sc, 122 * sc); ctx.lineTo(74 * sc, 106 * sc);
          ctx.quadraticCurveTo(64 * sc, 10 * sc, 28 * sc, -66 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Pointed Batman Cowl Head + Glowing White Eyes
          ctx.fillStyle = "#03050a";
          ctx.beginPath();
          ctx.moveTo(-16 * sc, -76 * sc); ctx.lineTo(-18 * sc, -116 * sc); ctx.lineTo(-7 * sc, -96 * sc);
          ctx.lineTo(7 * sc, -96 * sc); ctx.lineTo(18 * sc, -116 * sc); ctx.lineTo(16 * sc, -76 * sc);
          ctx.lineTo(12 * sc, -62 * sc); ctx.lineTo(-12 * sc, -62 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath(); ctx.moveTo(-11 * sc, -84 * sc); ctx.lineTo(-3 * sc, -81 * sc); ctx.lineTo(-10 * sc, -79 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(11 * sc, -84 * sc); ctx.lineTo(3 * sc, -81 * sc); ctx.lineTo(10 * sc, -79 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
          ctx.restore();
          break;
        }
        case "sceneSuperman": {
          // Full Vector Scene: Hovering Caped Superman Silhouette + Radiant Golden Solar Corona + Glowing Crimson Eyes
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.78 + px * 0.3, cy = H * 0.50 + py * 0.3 + Math.sin(t * 1.6) * 8 * sc;
          ctx.save();
          // Radiant Golden Yellow-Sun Corona behind Superman
          radialBloom(ctx, cx, cy - 30 * sc, 210 * sc, "rgba(250, 204, 21, 0.24)");
          radialBloom(ctx, cx, cy - 30 * sc, 110 * sc, "rgba(239, 68, 68, 0.18)");
          ctx.save(); ctx.translate(cx, cy - 30 * sc); ctx.rotate(t * 0.12);
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2, len = (110 + (i % 2) * 55) * sc;
            const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
            g.addColorStop(0, "rgba(254, 240, 138, 0.45)"); g.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.strokeStyle = g; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * 32 * sc, Math.sin(a) * 32 * sc); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
          }
          ctx.restore();
          // Hovering Superman Silhouette & Flowing Red Cape
          ctx.save(); ctx.translate(cx, cy);
          ctx.fillStyle = "rgba(185, 28, 28, 0.85)";
          ctx.beginPath();
          ctx.moveTo(-26 * sc, -42 * sc); ctx.quadraticCurveTo(-86 * sc + Math.sin(t * 2.4) * 12 * sc, 35 * sc, -105 * sc, 135 * sc);
          ctx.lineTo(48 * sc, 135 * sc); ctx.quadraticCurveTo(42 * sc, 35 * sc, 26 * sc, -42 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#0a1633"; ctx.strokeStyle = "rgba(96, 165, 250, 0.55)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-36 * sc, 135 * sc); ctx.lineTo(-42 * sc, -26 * sc); ctx.lineTo(-16 * sc, -46 * sc);
          ctx.lineTo(16 * sc, -46 * sc); ctx.lineTo(42 * sc, -26 * sc); ctx.lineTo(36 * sc, 135 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Head + Glowing Crimson Heat-Vision Eyes!
          ctx.fillStyle = "#0a1633"; ctx.beginPath(); ctx.arc(0, -68 * sc, 20 * sc, 0, Math.PI * 2); ctx.fill();
          radialBloom(ctx, -7 * sc, -70 * sc, 14 * sc, "rgba(239, 68, 68, 0.90)");
          radialBloom(ctx, 7 * sc, -70 * sc, 14 * sc, "rgba(239, 68, 68, 0.90)");
          ctx.fillStyle = "#fecaca"; ctx.fillRect(-11 * sc, -72 * sc, 6 * sc, 3 * sc); ctx.fillRect(5 * sc, -72 * sc, 6 * sc, 3 * sc);
          // Glowing Kryptonian Chest Diamond Crest
          ctx.fillStyle = "rgba(239, 68, 68, 0.85)"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-16 * sc, -16 * sc); ctx.lineTo(16 * sc, -16 * sc); ctx.lineTo(22 * sc, -6 * sc); ctx.lineTo(0, 18 * sc); ctx.lineTo(-22 * sc, -6 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.restore();
          break;
        }
        case "sceneFlash": {
          // Upgraded Dynamic Sprinting Flash Bust with Sculpted Cowl, Chin Strap, Winged Ear-Bolts & Speed Force Trails
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          ctx.save();
          for (let b = 0; b < 7; b++) {
            const baseY = H * (0.14 + b * 0.13), phase = t * (5.2 + b * 0.7) + b * 2.1;
            ctx.strokeStyle = b % 2 === 0 ? "rgba(250, 204, 21, 0.54)" : "rgba(248, 113, 113, 0.36)";
            ctx.lineWidth = (b % 2 === 0 ? 2.1 : 1.3) * sc;
            ctx.beginPath();
            for (let s = 0; s <= 14; s++) {
              const x = (s / 14) * W, y = baseY + Math.sin(phase + s * 1.4) * 12 * sc;
              s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          const cx = W * 0.77 + Math.sin(t * 9) * 1.8 * sc, cy = H * 0.56;
          ctx.translate(cx, cy); ctx.rotate(0.11);
          radialBloom(ctx, 0, -10 * sc, 185 * sc, "rgba(239, 68, 68, 0.34)");
          // Speedster Sculpted Shoulders & Chest
          const suitGrad = ctx.createLinearGradient(-75 * sc, -30 * sc, 75 * sc, 120 * sc);
          suitGrad.addColorStop(0, "#b91c1c"); suitGrad.addColorStop(0.55, "#7f1d1d"); suitGrad.addColorStop(1, "#450a0a");
          ctx.fillStyle = suitGrad; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.1 * sc;
          ctx.beginPath();
          ctx.moveTo(-88 * sc, 132 * sc); ctx.quadraticCurveTo(-82 * sc, 18 * sc, -48 * sc, -6 * sc);
          ctx.lineTo(48 * sc, -6 * sc); ctx.quadraticCurveTo(82 * sc, 18 * sc, 88 * sc, 132 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Golden Lightning Seam Piping on Shoulders
          ctx.strokeStyle = "rgba(250, 204, 21, 0.72)"; ctx.lineWidth = 1.6 * sc;
          ctx.beginPath(); ctx.moveTo(-64 * sc, 24 * sc); ctx.lineTo(-26 * sc, 6 * sc); ctx.moveTo(64 * sc, 24 * sc); ctx.lineTo(26 * sc, 6 * sc); ctx.stroke();
          // Neck & Sculpted Cowl Head
          ctx.fillStyle = "#7f1d1d"; ctx.fillRect(-16 * sc, -32 * sc, 32 * sc, 28 * sc);
          ctx.beginPath();
          ctx.moveTo(-30 * sc, -58 * sc); ctx.quadraticCurveTo(-30 * sc, -98 * sc, 0, -98 * sc);
          ctx.quadraticCurveTo(30 * sc, -98 * sc, 30 * sc, -58 * sc);
          ctx.lineTo(22 * sc, -26 * sc); ctx.lineTo(0, -18 * sc); ctx.lineTo(-22 * sc, -26 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Exposed Lower Jaw & Chin
          ctx.fillStyle = "#d6a582";
          ctx.beginPath(); ctx.moveTo(-16 * sc, -44 * sc); ctx.lineTo(16 * sc, -44 * sc); ctx.lineTo(12 * sc, -24 * sc); ctx.lineTo(0, -19 * sc); ctx.lineTo(-12 * sc, -24 * sc); ctx.closePath(); ctx.fill();
          // Golden Winged Ear-Bolts
          ctx.fillStyle = "#facc15";
          ctx.beginPath(); ctx.moveTo(-28 * sc, -58 * sc); ctx.lineTo(-56 * sc, -86 * sc); ctx.lineTo(-34 * sc, -70 * sc); ctx.lineTo(-50 * sc, -58 * sc); ctx.lineTo(-28 * sc, -50 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(28 * sc, -58 * sc); ctx.lineTo(56 * sc, -86 * sc); ctx.lineTo(34 * sc, -70 * sc); ctx.lineTo(50 * sc, -58 * sc); ctx.lineTo(28 * sc, -50 * sc); ctx.closePath(); ctx.fill();
          // Glowing Speed Force Eyes
          ctx.fillStyle = "#fef08a";
          ctx.beginPath(); ctx.moveTo(-19 * sc, -64 * sc); ctx.lineTo(-5 * sc, -60 * sc); ctx.lineTo(-16 * sc, -56 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(19 * sc, -64 * sc); ctx.lineTo(5 * sc, -60 * sc); ctx.lineTo(16 * sc, -56 * sc); ctx.closePath(); ctx.fill();
          // Chest White Circle + Golden Bolt
          ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(0, 38 * sc, 24 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.2 * sc; ctx.stroke();
          ctx.fillStyle = "#eab308";
          ctx.beginPath(); ctx.moveTo(7 * sc, 15 * sc); ctx.lineTo(-12 * sc, 40 * sc); ctx.lineTo(0, 40 * sc); ctx.lineTo(-9 * sc, 61 * sc); ctx.lineTo(14 * sc, 35 * sc); ctx.lineTo(2 * sc, 35 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneAquaman": {
          // Upgraded Heroic Aquaman Bust + Flowing Hair, Golden Scale Pauldrons & Glowing Atlantean Trident
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          ctx.save();
          for (let r = 0; r < 7; r++) {
            const rx = W * (0.08 + r * 0.14) + Math.sin(t * 0.6 + r) * 26 * sc, rw = (34 + (r % 3) * 20) * sc;
            const g = ctx.createLinearGradient(rx, 0, rx + 70 * sc, H * 0.85);
            g.addColorStop(0, "rgba(45, 212, 191, 0.16)"); g.addColorStop(1, "rgba(6, 182, 212, 0)");
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx + rw, 0); ctx.lineTo(rx + rw * 2.3, H); ctx.lineTo(rx - rw * 0.4, H); ctx.closePath(); ctx.fill();
          }
          const cx = W * 0.76, cy = H * 0.60;
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 18 * sc, -30 * sc, 190 * sc, "rgba(20, 184, 166, 0.24)");
          // Ocean Rock Base
          ctx.fillStyle = "#04161e";
          ctx.beginPath(); ctx.moveTo(-130 * sc, 145 * sc); ctx.lineTo(-78 * sc, 78 * sc); ctx.lineTo(75 * sc, 72 * sc); ctx.lineTo(135 * sc, 145 * sc); ctx.closePath(); ctx.fill();
          // Golden Scale Armor Shoulders & Torso
          const goldGrad = ctx.createLinearGradient(-72 * sc, -25 * sc, 72 * sc, 95 * sc);
          goldGrad.addColorStop(0, "#f59e0b"); goldGrad.addColorStop(0.55, "#b45309"); goldGrad.addColorStop(1, "#78350f");
          ctx.fillStyle = goldGrad; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-78 * sc, 95 * sc); ctx.quadraticCurveTo(-84 * sc, 12 * sc, -46 * sc, -14 * sc);
          ctx.lineTo(46 * sc, -14 * sc); ctx.quadraticCurveTo(84 * sc, 12 * sc, 78 * sc, 95 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Emerald Atlantean Belt & Armor V-Trim
          ctx.fillStyle = "#047857";
          ctx.beginPath(); ctx.moveTo(-48 * sc, 42 * sc); ctx.lineTo(0, 62 * sc); ctx.lineTo(48 * sc, 42 * sc); ctx.lineTo(54 * sc, 95 * sc); ctx.lineTo(-54 * sc, 95 * sc); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-14 * sc, 54 * sc); ctx.lineTo(0, 40 * sc); ctx.lineTo(14 * sc, 54 * sc); ctx.stroke();
          // Flowing Wild Hair & Bearded Heroic Head
          ctx.fillStyle = "#292524";
          ctx.beginPath();
          ctx.moveTo(-44 * sc, -16 * sc); ctx.quadraticCurveTo(-52 * sc, -66 * sc, -26 * sc, -96 * sc);
          ctx.quadraticCurveTo(0, -110 * sc, 28 * sc, -94 * sc); ctx.quadraticCurveTo(50 * sc, -64 * sc, 42 * sc, -14 * sc);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#c28c64";
          ctx.beginPath(); ctx.ellipse(0, -56 * sc, 22 * sc, 28 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#292524";
          ctx.beginPath(); ctx.moveTo(-21 * sc, -48 * sc); ctx.quadraticCurveTo(0, -24 * sc, 21 * sc, -48 * sc); ctx.lineTo(16 * sc, -26 * sc); ctx.lineTo(0, -18 * sc); ctx.lineTo(-16 * sc, -26 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fef08a"; ctx.fillRect(-11 * sc, -62 * sc, 6 * sc, 2.8 * sc); ctx.fillRect(5 * sc, -62 * sc, 6 * sc, 2.8 * sc);
          // Glowing Golden 5-Prong Atlantean Trident Held Diagonally
          const tx = 66 * sc;
          radialBloom(ctx, tx, -96 * sc, 82 * sc, "rgba(250, 204, 21, 0.34)");
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4.2 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(tx, -144 * sc); ctx.lineTo(tx, 108 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(tx - 30 * sc, -120 * sc); ctx.quadraticCurveTo(tx - 30 * sc, -78 * sc, tx, -76 * sc); ctx.quadraticCurveTo(tx + 30 * sc, -78 * sc, tx + 30 * sc, -120 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(tx - 15 * sc, -126 * sc); ctx.lineTo(tx - 10 * sc, -82 * sc); ctx.moveTo(tx + 15 * sc, -126 * sc); ctx.lineTo(tx + 10 * sc, -82 * sc); ctx.stroke();
          ctx.restore();
          for (let b = 0; b < 22; b++) {
            const life = (t * (0.14 + (b % 4) * 0.04) + b / 22) % 1;
            const bx = ((b * 0.618) % 1) * W + Math.sin(t * 1.8 + b) * 14 * sc, by = H * (1.05 - life * 1.15);
            ctx.strokeStyle = "rgba(153, 246, 228, 0.48)"; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(bx, by, (3 + (b % 5) * 1.6) * sc, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneHulk": {
          // Upgraded Muscular Hulk Portrait: Sculpted Traps, Pecs, Fierce Brow, Wild Dark Hair, Clenched Roar & Gamma Veins
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          const cx = W * 0.77, cy = H * 0.60;
          const shake = Math.sin(t * 6.5) * 1.4 * sc;
          ctx.save(); ctx.translate(cx + shake, cy);
          for (let r = 0; r < 3; r++) {
            const p = (t * 0.35 + r / 3) % 1;
            ctx.strokeStyle = `rgba(34, 197, 94, ${((1 - p) * 0.48).toFixed(3)})`; ctx.lineWidth = 2.8 * sc;
            ctx.beginPath(); ctx.arc(0, -18 * sc, (48 + p * 185) * sc, 0, Math.PI * 2); ctx.stroke();
          }
          radialBloom(ctx, 0, -24 * sc, 210 * sc, "rgba(34, 197, 94, 0.30)");
          // Massive Sculpted Traps & Broad Shoulders
          const skinGrad = ctx.createLinearGradient(-120 * sc, -90 * sc, 120 * sc, 130 * sc);
          skinGrad.addColorStop(0, "#15803d"); skinGrad.addColorStop(0.5, "#166534"); skinGrad.addColorStop(1, "#052e16");
          ctx.fillStyle = skinGrad; ctx.strokeStyle = "rgba(134, 239, 172, 0.75)"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath();
          ctx.moveTo(-134 * sc, 140 * sc); ctx.quadraticCurveTo(-142 * sc, 26 * sc, -104 * sc, -22 * sc);
          ctx.quadraticCurveTo(-68 * sc, -66 * sc, -34 * sc, -68 * sc); ctx.lineTo(34 * sc, -68 * sc);
          ctx.quadraticCurveTo(68 * sc, -66 * sc, 104 * sc, -22 * sc); ctx.quadraticCurveTo(142 * sc, 26 * sc, 134 * sc, 140 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Sculpted Chest Muscle & Collarbone Lines
          ctx.strokeStyle = "rgba(74, 222, 128, 0.52)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-82 * sc, 28 * sc); ctx.quadraticCurveTo(-42 * sc, 48 * sc, -4 * sc, 30 * sc); ctx.moveTo(82 * sc, 28 * sc); ctx.quadraticCurveTo(42 * sc, 48 * sc, 4 * sc, 30 * sc); ctx.moveTo(0, -14 * sc); ctx.lineTo(0, 62 * sc); ctx.stroke();
          // Hulk Head & Heavy Jaw
          ctx.fillStyle = "#16a34a"; ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-34 * sc, -98 * sc); ctx.lineTo(34 * sc, -98 * sc); ctx.lineTo(38 * sc, -52 * sc);
          ctx.lineTo(24 * sc, -32 * sc); ctx.lineTo(-24 * sc, -32 * sc); ctx.lineTo(-38 * sc, -52 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Wild Dark Hair Crown
          ctx.fillStyle = "#05190d";
          ctx.beginPath();
          ctx.moveTo(-38 * sc, -84 * sc); ctx.lineTo(-42 * sc, -112 * sc); ctx.lineTo(-22 * sc, -124 * sc);
          ctx.lineTo(-8 * sc, -116 * sc); ctx.lineTo(8 * sc, -126 * sc); ctx.lineTo(26 * sc, -116 * sc);
          ctx.lineTo(42 * sc, -108 * sc); ctx.lineTo(36 * sc, -84 * sc); ctx.lineTo(14 * sc, -96 * sc); ctx.lineTo(-14 * sc, -96 * sc); ctx.closePath(); ctx.fill();
          // Fierce Furrowed Brow + Glowing Gamma Eyes + Clenched Teeth
          ctx.strokeStyle = "#052e16"; ctx.lineWidth = 3.2 * sc;
          ctx.beginPath(); ctx.moveTo(-24 * sc, -84 * sc); ctx.lineTo(-4 * sc, -76 * sc); ctx.moveTo(24 * sc, -84 * sc); ctx.lineTo(4 * sc, -76 * sc); ctx.stroke();
          radialBloom(ctx, -14 * sc, -74 * sc, 14 * sc, "rgba(187, 247, 208, 0.92)");
          radialBloom(ctx, 14 * sc, -74 * sc, 14 * sc, "rgba(187, 247, 208, 0.92)");
          ctx.fillStyle = "#ecfdf5"; ctx.fillRect(-20 * sc, -76 * sc, 11 * sc, 4 * sc); ctx.fillRect(9 * sc, -76 * sc, 11 * sc, 4 * sc);
          ctx.fillStyle = "#dcfce7"; ctx.fillRect(-18 * sc, -50 * sc, 36 * sc, 8 * sc);
          ctx.strokeStyle = "#052e16"; ctx.lineWidth = 1.4 * sc; ctx.strokeRect(-18 * sc, -50 * sc, 36 * sc, 8 * sc);
          ctx.restore();
          break;
        }
        case "sceneThanos": {
          // Upgraded Armored Titan Portrait: Gold Battle Pauldrons, Ribbed Chin, Crested Helmet & 6 Orbiting Infinity Stones
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          const cx = W * 0.77, cy = H * 0.58;
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 0, -25 * sc, 215 * sc, "rgba(168, 85, 247, 0.30)");
          // Armored Titan Torso + Heavy Layered Gold Pauldrons
          const armorGrad = ctx.createLinearGradient(-115 * sc, -20 * sc, 115 * sc, 140 * sc);
          armorGrad.addColorStop(0, "#3b1d5e"); armorGrad.addColorStop(0.55, "#1e1035"); armorGrad.addColorStop(1, "#0f0720");
          ctx.fillStyle = armorGrad; ctx.strokeStyle = "#eab308"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath();
          ctx.moveTo(-112 * sc, 145 * sc); ctx.lineTo(-104 * sc, 12 * sc); ctx.lineTo(-46 * sc, -20 * sc);
          ctx.lineTo(46 * sc, -20 * sc); ctx.lineTo(104 * sc, 12 * sc); ctx.lineTo(112 * sc, 145 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Gold Shoulder Pauldrons & Chest V-Plate
          ctx.fillStyle = "#ca8a04";
          ctx.beginPath(); ctx.moveTo(-118 * sc, 38 * sc); ctx.quadraticCurveTo(-116 * sc, -18 * sc, -52 * sc, -22 * sc); ctx.lineTo(-44 * sc, 16 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(118 * sc, 38 * sc); ctx.quadraticCurveTo(116 * sc, -18 * sc, 52 * sc, -22 * sc); ctx.lineTo(44 * sc, 16 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-46 * sc, -12 * sc); ctx.lineTo(0, 48 * sc); ctx.lineTo(46 * sc, -12 * sc); ctx.lineTo(28 * sc, 86 * sc); ctx.lineTo(0, 108 * sc); ctx.lineTo(-28 * sc, 86 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Titan Head with Ribbed Chin
          ctx.fillStyle = "#6b21a8"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-36 * sc, -96 * sc); ctx.lineTo(36 * sc, -96 * sc); ctx.lineTo(38 * sc, -48 * sc);
          ctx.lineTo(22 * sc, -24 * sc); ctx.lineTo(-22 * sc, -24 * sc); ctx.lineTo(-38 * sc, -48 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Iconic Vertical Ribbed Chin Lines
          ctx.strokeStyle = "rgba(30, 10, 50, 0.72)"; ctx.lineWidth = 1.6 * sc;
          for (let g = -12; g <= 12; g += 6) {
            ctx.beginPath(); ctx.moveTo(g * sc, -40 * sc); ctx.lineTo(g * sc * 0.85, -25 * sc); ctx.stroke();
          }
          // Golden Crested Warlord Helmet
          ctx.fillStyle = "#eab308";
          ctx.beginPath();
          ctx.moveTo(-40 * sc, -76 * sc); ctx.quadraticCurveTo(-38 * sc, -116 * sc, 0, -118 * sc);
          ctx.quadraticCurveTo(38 * sc, -116 * sc, 40 * sc, -76 * sc); ctx.lineTo(22 * sc, -82 * sc);
          ctx.lineTo(0, -64 * sc); ctx.lineTo(-22 * sc, -82 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fef08a"; ctx.fillRect(-19 * sc, -70 * sc, 11 * sc, 3.8 * sc); ctx.fillRect(8 * sc, -70 * sc, 11 * sc, 3.8 * sc);
          // 6 Orbiting Glowing Infinity Stones
          const stones = ["#a855f7", "#3b82f6", "#ef4444", "#f97316", "#22c55e", "#facc15"];
          for (let i = 0; i < 6; i++) {
            const a = t * 0.75 + (i / 6) * Math.PI * 2;
            const sx = Math.cos(a) * 110 * sc, sy = -36 * sc + Math.sin(a) * 58 * sc;
            radialBloom(ctx, sx, sy, 24 * sc, stones[i] + "77");
            ctx.fillStyle = stones[i]; ctx.beginPath(); ctx.arc(sx, sy, 6.8 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(sx - 1.8 * sc, sy - 1.8 * sc, 2 * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "sceneQuantumLab": {
          // Upgraded STEM Quantum Lab: 3D Spinning Atom + 10 Math/Physics/Chemistry Formulas Orbiting Around Atom!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const cx = W * 0.74, cy = H * 0.48, R = 68 * sc;
          ctx.save();
          // Subtle scientific blueprint hex/grid in background
          ctx.strokeStyle = "rgba(45, 212, 191, 0.06)"; ctx.lineWidth = 1;
          const step = 48 * sc;
          for (let x = 0; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 0; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          // Glowing 3D Quantum Atom Core
          radialBloom(ctx, cx, cy, R * 3.4, "rgba(20, 184, 166, 0.22)");
          ctx.save(); ctx.translate(cx, cy);
          for (let o = 0; o < 3; o++) {
            ctx.save(); ctx.rotate((o * Math.PI) / 3 + t * 0.25);
            ctx.strokeStyle = "rgba(94, 234, 212, 0.55)"; ctx.lineWidth = 1.8 * sc;
            ctx.beginPath(); ctx.ellipse(0, 0, R * 1.15, R * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
            const ea = t * (2.2 + o * 0.4) + o * 2.1;
            const ex = Math.cos(ea) * R * 1.15, ey = Math.sin(ea) * R * 0.42;
            ctx.fillStyle = "#ccfbf1"; ctx.beginPath(); ctx.arc(ex, ey, 4 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = "#5eead4"; ctx.beginPath(); ctx.arc(0, 0, 10 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          // 10 Math, Physics & Chemistry Formulas Actively Orbiting in Smooth Elliptical Paths!
          const formulas = [
            "E = mc²", "F = ma", "PV = nRT", "iℏ ∂ψ/∂t = Ĥψ", "λ = h / p",
            "ΔG = ΔH - TΔS", "∇×E = -∂B/∂t", "∫ eˣ dx = eˣ", "a² + b² = c²", "ΔE·Δt ≥ ℏ/2"
          ];
          ctx.font = `600 ${Math.max(11, Math.round(13 * sc))}px monospace`;
          ctx.textAlign = "center";
          for (let i = 0; i < formulas.length; i++) {
            const orbitRx = (155 + (i % 3) * 85) * sc;
            const orbitRy = (85 + (i % 3) * 48) * sc;
            const ang = t * (0.28 + (i % 3) * 0.08) * (i % 2 === 0 ? 1 : -0.85) + (i / formulas.length) * Math.PI * 2;
            const fx = cx + Math.cos(ang) * orbitRx;
            const fy = cy + Math.sin(ang) * orbitRy;
            const depthAlpha = 0.28 + 0.48 * (0.5 + 0.5 * Math.sin(ang));
            ctx.fillStyle = `rgba(94, 234, 212, ${depthAlpha.toFixed(3)})`;
            ctx.fillText(formulas[i], fx, fy);
          }
          ctx.restore();
          break;
        }
        case "sceneLofiStudy": {
          // Real Cozy Lofi Study Desk (Zero Rain!): Wooden Desk, Warm Brass Lamp Light Cone, Stacked Books, Open Notebook & Pen Cup
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Soft evening window light on left wall
          ctx.fillStyle = "rgba(30, 41, 72, 0.35)"; ctx.strokeStyle = "rgba(148, 163, 184, 0.22)"; ctx.lineWidth = 2 * sc;
          ctx.fillRect(W * 0.06, H * 0.12, 140 * sc, 175 * sc); ctx.strokeRect(W * 0.06, H * 0.12, 140 * sc, 175 * sc);
          ctx.beginPath(); ctx.moveTo(W * 0.06 + 70 * sc, H * 0.12); ctx.lineTo(W * 0.06 + 70 * sc, H * 0.12 + 175 * sc);
          ctx.moveTo(W * 0.06, H * 0.12 + 88 * sc); ctx.lineTo(W * 0.06 + 140 * sc, H * 0.12 + 88 * sc); ctx.stroke();
          // Warm Wooden Study Desk Surface along bottom
          const deskY = H * 0.80;
          const dg = ctx.createLinearGradient(0, deskY, 0, H);
          dg.addColorStop(0, "#3b2314"); dg.addColorStop(1, "#1f120a");
          ctx.fillStyle = dg; ctx.fillRect(0, deskY, W, H - deskY);
          ctx.strokeStyle = "rgba(251, 191, 36, 0.28)"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(0, deskY); ctx.lineTo(W, deskY); ctx.stroke();
          // Warm Brass Desk Lamp on Right + Volumetric Golden Light Cone!
          const lx = W * 0.86, ly = deskY;
          const lampGlow = 0.88 + 0.12 * Math.sin(t * 2.0);
          const cone = ctx.createLinearGradient(lx - 32 * sc, ly - 125 * sc, lx - 140 * sc, ly + 25 * sc);
          cone.addColorStop(0, `rgba(254, 240, 138, ${(0.34 * lampGlow).toFixed(3)})`);
          cone.addColorStop(1, "rgba(245, 158, 11, 0)");
          ctx.fillStyle = cone;
          ctx.beginPath(); ctx.moveTo(lx - 44 * sc, ly - 118 * sc); ctx.lineTo(lx - 14 * sc, ly - 118 * sc);
          ctx.lineTo(lx + 45 * sc, ly + 28 * sc); ctx.lineTo(lx - 210 * sc, ly + 28 * sc); ctx.closePath(); ctx.fill();
          // Lamp Base, Arm & Shade
          ctx.fillStyle = "#78350f"; ctx.fillRect(lx - 18 * sc, ly - 8 * sc, 48 * sc, 10 * sc);
          ctx.strokeStyle = "#d97706"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(lx + 6 * sc, ly - 8 * sc); ctx.lineTo(lx + 18 * sc, ly - 82 * sc); ctx.lineTo(lx - 24 * sc, ly - 122 * sc); ctx.stroke();
          ctx.fillStyle = "#b45309";
          ctx.beginPath(); ctx.moveTo(lx - 48 * sc, ly - 114 * sc); ctx.lineTo(lx - 22 * sc, ly - 134 * sc); ctx.lineTo(lx - 6 * sc, ly - 114 * sc); ctx.closePath(); ctx.fill();
          // Stacked Textbooks on Left of Desk
          const books = [[W * 0.14, ly - 14 * sc, 86 * sc, 14 * sc, "#1e3a8a"], [W * 0.15, ly - 27 * sc, 78 * sc, 13 * sc, "#7f1d1d"], [W * 0.16, ly - 39 * sc, 70 * sc, 12 * sc, "#065f46"]];
          for (const [bx, by, bw, bh, bc] of books) {
            ctx.fillStyle = bc; ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = "rgba(254, 243, 199, 0.65)"; ctx.fillRect(bx + 4 * sc, by + 3 * sc, bw - 8 * sc, 2 * sc);
          }
          // Open Notebook under Lamp Light
          const nx = lx - 130 * sc, ny = ly - 4 * sc;
          ctx.fillStyle = "#fef3c7";
          ctx.beginPath(); ctx.moveTo(nx - 48 * sc, ny + 14 * sc); ctx.lineTo(nx - 40 * sc, ny - 10 * sc); ctx.lineTo(nx, ny - 6 * sc); ctx.lineTo(nx + 40 * sc, ny - 10 * sc); ctx.lineTo(nx + 48 * sc, ny + 14 * sc); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#92400e"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(nx, ny - 6 * sc); ctx.lineTo(nx, ny + 14 * sc); ctx.stroke();
          // Pen Cup with Pencils
          const px0 = W * 0.28, py0 = ly - 34 * sc;
          ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.moveTo(px0 + 6 * sc, py0); ctx.lineTo(px0 + 2 * sc, py0 - 16 * sc);
          ctx.moveTo(px0 + 16 * sc, py0); ctx.lineTo(px0 + 22 * sc, py0 - 14 * sc); ctx.stroke();
          ctx.fillStyle = "#334155"; ctx.fillRect(px0, py0, 24 * sc, 34 * sc);
          ctx.restore();
          break;
        }
        case "sceneSummerBeach": {
          // Realistic Botanical Tropical Beach: Layered Sky, Sunlit Clouds, Shimmering Ocean Surf, Smooth Tapered Palm Trunks & Organic Multi-Blade Coastal Foliage (ZERO ovals!)
          const sc = Math.max(0.42, Math.min(1.25, minDim / 680));
          const horY = H * 0.55;
          ctx.save();
          // 1. Tropical Sky
          const sky = ctx.createLinearGradient(0, 0, 0, horY);
          sky.addColorStop(0, "#0b3b75"); sky.addColorStop(0.48, "#1971b8"); sky.addColorStop(0.84, "#5cb4e6"); sky.addColorStop(1, "#cdeeff");
          ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horY + 2);
          // Warm Sun + Halo
          const sunX = W * 0.65, sunY = H * 0.19;
          radialBloom(ctx, sunX, sunY, 175 * sc, "rgba(254, 249, 195, 0.34)");
          radialBloom(ctx, sunX, sunY, 58 * sc, "rgba(255, 255, 255, 0.72)");
          ctx.fillStyle = "#fffbeb"; ctx.beginPath(); ctx.arc(sunX, sunY, 18 * sc, 0, Math.PI * 2); ctx.fill();
          // Soft Wispy Horizon Clouds (blurred layered strokes instead of hard circles)
          for (let c = 0; c < 4; c++) {
            const cx = ((c * 0.28 + t * 0.007) % 1.25 - 0.12) * W;
            const cy = H * (0.16 + (c % 2) * 0.15);
            const cw = (74 + (c % 3) * 26) * sc;
            const cg = ctx.createRadialGradient(cx, cy, cw * 0.08, cx, cy, cw * 0.78);
            cg.addColorStop(0, "rgba(255, 255, 255, 0.76)");
            cg.addColorStop(0.55, "rgba(240, 249, 255, 0.38)");
            cg.addColorStop(1, "rgba(240, 249, 255, 0)");
            ctx.fillStyle = cg;
            ctx.beginPath(); ctx.ellipse(cx, cy, cw * 0.78, cw * 0.26, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(cx + cw * 0.28, cy - cw * 0.08, cw * 0.45, cw * 0.22, 0, 0, Math.PI * 2); ctx.fill();
          }
          // Distant Hazy Island
          ctx.fillStyle = "rgba(30, 96, 138, 0.40)";
          ctx.beginPath(); ctx.moveTo(W * 0.46, horY); ctx.quadraticCurveTo(W * 0.58, horY - 16 * sc, W * 0.70, horY); ctx.closePath(); ctx.fill();
          // 2. Turquoise Ocean
          const sea = ctx.createLinearGradient(0, horY, 0, H);
          sea.addColorStop(0, "#0369a1"); sea.addColorStop(0.32, "#0891b2"); sea.addColorStop(0.70, "#22d3ee"); sea.addColorStop(1, "#67e8f9");
          ctx.fillStyle = sea; ctx.fillRect(0, horY, W, H - horY);
          for (let s = 0; s < 24; s++) {
            const sy = horY + ((s + 0.5) / 24) * (H - horY) * 0.68;
            const spread = 15 * sc + (sy - horY) * 0.42;
            const sx = sunX + Math.sin(t * 2.3 + s * 1.9) * spread;
            const sw = (9 + (s % 4) * 7) * sc;
            ctx.fillStyle = `rgba(254, 249, 195, ${(0.20 + 0.34 * Math.abs(Math.sin(t * 3 + s))).toFixed(2)})`;
            ctx.fillRect(sx - sw * 0.5, sy, sw, 2 * sc);
          }
          // 3. Curved Beach Shoreline + Wet Sand + Rolling Surf Foam
          const surge = Math.sin(t * 1.35) * 12 * sc;
          ctx.fillStyle = "#b0804d";
          ctx.beginPath(); ctx.moveTo(0, H * 0.65); ctx.quadraticCurveTo(W * 0.36, H * 0.72, W * 0.72 + surge, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.84)"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W * 0.14, H * 0.66); ctx.quadraticCurveTo(W * 0.40 + surge * 0.5, H * 0.73, W * 0.75 + surge, H + 4); ctx.stroke();
          ctx.strokeStyle = "rgba(224, 242, 254, 0.46)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(W * 0.24, H * 0.64); ctx.quadraticCurveTo(W * 0.50 + Math.sin(t * 1.35 + 1.2) * 9 * sc, H * 0.71, W * 0.86 + surge * 0.7, H); ctx.stroke();
          const sandGrad = ctx.createLinearGradient(0, H * 0.70, W * 0.58, H);
          sandGrad.addColorStop(0, "#e5be82"); sandGrad.addColorStop(1, "#c89658");
          ctx.fillStyle = sandGrad;
          ctx.beginPath(); ctx.moveTo(0, H * 0.70); ctx.quadraticCurveTo(W * 0.30, H * 0.76, W * 0.60, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
          // 4. Smooth Continuously Tapered Coconut Palm Trees (NO blocky rectangles!)
          function drawBotanicalPalm(bx, by, height, lean, swayPhase) {
            const sway = Math.sin(t * 1.15 + swayPhase) * 8 * sc;
            const topX = bx + lean * height + sway, topY = by - height;
            const ctrlX = bx + lean * height * 0.36, ctrlY = by - height * 0.52;
            const ptsL = [], ptsR = [];
            for (let i = 0; i <= 14; i++) {
              const u = i / 14, inv = 1 - u;
              const px = inv * inv * bx + 2 * inv * u * ctrlX + u * u * topX;
              const py = inv * inv * by + 2 * inv * u * ctrlY + u * u * topY;
              const hw = (7.2 - u * 4.4) * sc;
              ptsL.push([px - hw, py]); ptsR.push([px + hw, py]);
            }
            const tg = ctx.createLinearGradient(bx - 10 * sc, by, topX + 10 * sc, topY);
            tg.addColorStop(0, "#4a2d18"); tg.addColorStop(0.55, "#6b4226"); tg.addColorStop(1, "#52321b");
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.moveTo(ptsL[0][0], ptsL[0][1]);
            for (let i = 1; i < ptsL.length; i++) ctx.lineTo(ptsL[i][0], ptsL[i][1]);
            for (let i = ptsR.length - 1; i >= 0; i--) ctx.lineTo(ptsR[i][0], ptsR[i][1]);
            ctx.closePath(); ctx.fill();
            // Subtle curved bark texture rings
            ctx.strokeStyle = "rgba(32, 18, 8, 0.35)"; ctx.lineWidth = 1.1 * sc;
            for (let i = 2; i < ptsL.length - 1; i += 2) {
              ctx.beginPath(); ctx.moveTo(ptsL[i][0], ptsL[i][1]); ctx.lineTo(ptsR[i][0], ptsR[i][1]); ctx.stroke();
            }
            // Coconuts
            ctx.fillStyle = "#3f2716";
            ctx.beginPath(); ctx.arc(topX - 4 * sc, topY + 5 * sc, 4.6 * sc, 0, Math.PI * 2); ctx.arc(topX + 4 * sc, topY + 6 * sc, 4.6 * sc, 0, Math.PI * 2); ctx.fill();
            // 9 Arching Natural Feathered Palm Fronds
            const frondAngles = [-2.85, -2.42, -1.98, -1.55, -1.10, -0.62, -0.15, 0.32, 0.72];
            for (let f = 0; f < frondAngles.length; f++) {
              const ang = frondAngles[f] + Math.sin(t * 1.4 + swayPhase + f * 0.45) * 0.055;
              const flen = (58 + (f % 3) * 15) * sc;
              const ex = topX + Math.cos(ang) * flen, ey = topY + Math.sin(ang) * flen + flen * 0.30;
              const mx = (topX + ex) * 0.5, my = (topY + ey) * 0.5 - 15 * sc;
              ctx.strokeStyle = f % 2 === 0 ? "#14532d" : "#166534"; ctx.lineWidth = 2.1 * sc;
              ctx.beginPath(); ctx.moveTo(topX, topY); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
              for (let k = 1; k <= 12; k++) {
                const u = k / 13, inv = 1 - u;
                const lx = inv * inv * topX + 2 * inv * u * mx + u * u * ex;
                const ly = inv * inv * topY + 2 * inv * u * my + u * u * ey;
                const ll = (17 - Math.abs(k - 5.5) * 2.1) * sc;
                ctx.fillStyle = k % 3 === 0 ? "#22c55e" : (k % 2 === 0 ? "#15803d" : "#14532d");
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.quadraticCurveTo(lx + Math.cos(ang + 1.1) * ll * 0.5, ly + Math.abs(Math.sin(ang + 1.1)) * ll * 0.5, lx + Math.cos(ang + 1.35) * ll, ly + Math.abs(Math.sin(ang + 1.35)) * ll + 5 * sc);
                ctx.quadraticCurveTo(lx + Math.cos(ang + 1.55) * ll * 0.45, ly + Math.abs(Math.sin(ang + 1.55)) * ll * 0.45, lx, ly);
                ctx.fill();
              }
            }
          }
          drawBotanicalPalm(W * 0.13, H * 0.72, 168 * sc, 0.22, 0.2);
          drawBotanicalPalm(W * 0.23, H * 0.74, 128 * sc, 0.34, 1.8);
          // 5. Realistic Botanical Coastal Dune & Tropical Fern/Grass Foliage on Left (ZERO big ovals!)
          const duneG = ctx.createLinearGradient(0, H * 0.62, 0, H * 0.80);
          duneG.addColorStop(0, "#0b311d"); duneG.addColorStop(1, "#072013");
          ctx.fillStyle = duneG;
          ctx.beginPath();
          ctx.moveTo(0, H * 0.76);
          ctx.lineTo(0, H * 0.62);
          ctx.quadraticCurveTo(W * 0.08, H * 0.59, W * 0.16, H * 0.64);
          ctx.quadraticCurveTo(W * 0.23, H * 0.67, W * 0.30, H * 0.75);
          ctx.quadraticCurveTo(W * 0.16, H * 0.78, 0, H * 0.76);
          ctx.closePath(); ctx.fill();
          // 170 Individual Pointed Curved Leaf Blades & Fern Sprigs in Layered Greens
          const bladeCols = ["#0a2e1a", "#114526", "#166534", "#1b7a3d", "#2c964c", "#47ad5c"];
          for (let b = 0; b < 170; b++) {
            const u = (b * 0.6180339) % 1;
            const bx = W * (0.0 + u * 0.29);
            const row = ((b * 37) % 100) / 100;
            const maxH = H * (0.61 + u * 0.12);
            const by = maxH + row * (H * 0.76 - maxH);
            const ang = -Math.PI * 0.5 + ((b % 11) - 5) * 0.14 + Math.sin(t * 1.4 + b * 0.3) * 0.04;
            const blen = (14 + (b % 5) * 4.8) * sc;
            const bw = (2.6 + (b % 3) * 1.1) * sc;
            const tx = bx + Math.cos(ang) * blen, ty = by + Math.sin(ang) * blen;
            const nx = -Math.sin(ang) * bw, ny = Math.cos(ang) * bw;
            const mx = (bx + tx) * 0.5, my = (by + ty) * 0.5;
            const shadeIdx = Math.min(bladeCols.length - 1, Math.floor((1 - row) * (bladeCols.length - 1) + (b % 2)));
            ctx.fillStyle = bladeCols[shadeIdx];
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.quadraticCurveTo(mx + nx, my + ny, tx, ty);
            ctx.quadraticCurveTo(mx - nx, my - ny, bx, by);
            ctx.fill();
          }
          // Natural Textured Coastal Stones along sand
          const stones = [[0.29,0.75,14,7],[0.34,0.77,10,5],[0.21,0.76,16,7]];
          for (const [rx, ry, rw, rh] of stones) {
            ctx.fillStyle = "#3b4252";
            ctx.beginPath();
            ctx.moveTo(W * rx - rw * sc, H * ry + rh * 0.4 * sc);
            ctx.lineTo(W * rx - rw * 0.6 * sc, H * ry - rh * 0.6 * sc);
            ctx.lineTo(W * rx + rw * 0.4 * sc, H * ry - rh * 0.5 * sc);
            ctx.lineTo(W * rx + rw * sc, H * ry + rh * 0.3 * sc);
            ctx.closePath(); ctx.fill();
          }
          // Soaring Seagulls
          ctx.strokeStyle = "rgba(255, 255, 255, 0.76)"; ctx.lineWidth = 1.5 * sc;
          for (let g = 0; g < 3; g++) {
            const gx = ((W * (0.42 + g * 0.12) + t * (15 + g * 4)) % (W * 0.85)) + W * 0.1;
            const gy = H * (0.23 + g * 0.06) + Math.sin(t * 2.2 + g) * 4 * sc;
            const flap = Math.sin(t * 6 + g * 2) * 3.5 * sc;
            ctx.beginPath(); ctx.moveTo(gx - 8 * sc, gy - flap); ctx.quadraticCurveTo(gx - 3.5 * sc, gy - 4.5 * sc, gx, gy); ctx.quadraticCurveTo(gx + 3.5 * sc, gy - 4.5 * sc, gx + 8 * sc, gy - flap); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneLighthouse": {
          // Upgraded Đèn Biển Đêm: Moonlit Ocean, Jagged Coastal Cliffs, Detailed Red-White Lighthouse with Sky-Only Sweeping Beam & Sailing Ship
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const horY = H * 0.65;
          ctx.save();
          // Glowing Crescent/Full Moon on Left Sky
          const moonX = W * 0.22, moonY = H * 0.22;
          radialBloom(ctx, moonX, moonY, 95 * sc, "rgba(186, 230, 253, 0.24)");
          ctx.fillStyle = "#e0f2fe"; ctx.beginPath(); ctx.arc(moonX, moonY, 22 * sc, 0, Math.PI * 2); ctx.fill();
          // Night Ocean + Moonlit Reflection Path
          const og = ctx.createLinearGradient(0, horY, 0, H);
          og.addColorStop(0, "#0b1930"); og.addColorStop(0.5, "#061022"); og.addColorStop(1, "#020612");
          ctx.fillStyle = og; ctx.fillRect(0, horY, W, H - horY);
          for (let w = 0; w < 18; w++) {
            const wy = horY + ((w + 0.4) / 18) * (H - horY);
            const mw = (16 + w * 2.6) * sc;
            ctx.fillStyle = `rgba(186, 230, 253, ${(0.24 - w * 0.008).toFixed(2)})`;
            ctx.fillRect(moonX - mw * 0.5 + Math.sin(t * 2.2 + w) * 8 * sc, wy, mw, 2 * sc);
          }
          // Distant Ship Silhouette with Mast & Cabin Lights Sailing Smoothly
          const shipX = ((t * 12) % (W * 0.52)) + W * 0.08, shipY = horY - 1 * sc;
          ctx.fillStyle = "#080d1a";
          ctx.beginPath(); ctx.moveTo(shipX - 38 * sc, shipY); ctx.lineTo(shipX + 38 * sc, shipY); ctx.lineTo(shipX + 28 * sc, shipY + 10 * sc); ctx.lineTo(shipX - 30 * sc, shipY + 10 * sc); ctx.closePath(); ctx.fill();
          ctx.fillRect(shipX - 15 * sc, shipY - 13 * sc, 26 * sc, 13 * sc);
          ctx.fillRect(shipX - 4 * sc, shipY - 25 * sc, 4 * sc, 12 * sc);
          if (Math.sin(t * 3.5) > -0.2) {
            radialBloom(ctx, shipX - 2 * sc, shipY - 27 * sc, 10 * sc, "rgba(248, 113, 113, 0.7)");
            ctx.fillStyle = "#fca5a5"; ctx.beginPath(); ctx.arc(shipX - 2 * sc, shipY - 27 * sc, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = "#fef08a";
          for (let k = -9; k <= 7; k += 8) ctx.fillRect(shipX + k * sc, shipY - 8 * sc, 3.2 * sc, 3.2 * sc);
          // Jagged Multi-Layered Coastal Cliffs (Right) + White Crashing Wave Foam
          const lx = W * 0.80, baseY = H * 0.72;
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.moveTo(W * 0.58, H); ctx.lineTo(W * 0.64, baseY + 18 * sc); ctx.lineTo(lx - 52 * sc, baseY - 6 * sc);
          ctx.lineTo(lx + 46 * sc, baseY - 4 * sc); ctx.lineTo(W * 0.96, baseY + 16 * sc); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#1e293b";
          ctx.beginPath();
          ctx.moveTo(W * 0.65, H); ctx.lineTo(lx - 44 * sc, baseY - 2 * sc); ctx.lineTo(lx - 10 * sc, baseY + 14 * sc); ctx.lineTo(lx - 26 * sc, H); ctx.closePath(); ctx.fill();
          // Crashing Sea Foam at Rock Base
          const foamS = Math.sin(t * 2.1) * 5 * sc;
          ctx.strokeStyle = "rgba(224, 242, 254, 0.55)"; ctx.lineWidth = 3 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W * 0.56, H - 10 * sc + foamS); ctx.quadraticCurveTo(W * 0.63, H - 18 * sc, W * 0.72, H - 8 * sc - foamS * 0.5); ctx.stroke();
          // Lighthouse Lantern Volumetric Beam (Sweeps ONLY in upper-left night sky, never dips into rocks!)
          const topY = baseY - 146 * sc;
          const beamAngle = -Math.PI * 0.84 + Math.sin(t * 0.68) * 0.16;
          const beamLen = W * 0.82;
          const bgBeam = ctx.createLinearGradient(lx, topY, lx + Math.cos(beamAngle) * beamLen, topY + Math.sin(beamAngle) * beamLen);
          bgBeam.addColorStop(0, "rgba(254, 240, 138, 0.56)"); bgBeam.addColorStop(0.45, "rgba(250, 204, 21, 0.16)"); bgBeam.addColorStop(1, "rgba(250, 204, 21, 0)");
          ctx.fillStyle = bgBeam;
          ctx.beginPath(); ctx.moveTo(lx, topY);
          ctx.lineTo(lx + Math.cos(beamAngle - 0.12) * beamLen, topY + Math.sin(beamAngle - 0.12) * beamLen);
          ctx.lineTo(lx + Math.cos(beamAngle + 0.12) * beamLen, topY + Math.sin(beamAngle + 0.12) * beamLen);
          ctx.closePath(); ctx.fill();
          // Detailed Red-and-White Striped Lighthouse Tower with 3D Cylindrical Shading
          for (let s = 0; s < 5; s++) {
            const y0 = baseY - (s / 5) * 132 * sc, y1 = baseY - ((s + 1) / 5) * 132 * sc;
            const w0 = (26 - s * 2.2) * sc, w1 = (26 - (s + 1) * 2.2) * sc;
            const tg = ctx.createLinearGradient(lx - w0, 0, lx + w0, 0);
            if (s % 2 === 0) { tg.addColorStop(0, "#f8fafc"); tg.addColorStop(0.65, "#cbd5e1"); tg.addColorStop(1, "#64748b"); }
            else { tg.addColorStop(0, "#ef4444"); tg.addColorStop(0.65, "#b91c1c"); tg.addColorStop(1, "#7f1d1d"); }
            ctx.fillStyle = tg;
            ctx.beginPath(); ctx.moveTo(lx - w0, y0); ctx.lineTo(lx + w0, y0); ctx.lineTo(lx + w1, y1); ctx.lineTo(lx - w1, y1); ctx.closePath(); ctx.fill();
          }
          // Warm Lit Lighthouse Windows + Balcony Gallery
          ctx.fillStyle = "#fde047"; ctx.fillRect(lx - 3.5 * sc, baseY - 46 * sc, 7 * sc, 11 * sc); ctx.fillRect(lx - 3 * sc, baseY - 94 * sc, 6 * sc, 10 * sc);
          ctx.fillStyle = "#1e293b"; ctx.fillRect(lx - 19 * sc, topY + 6 * sc, 38 * sc, 6 * sc);
          // Lantern Room + Glowing Fresnel Lens + Red Dome Roof
          radialBloom(ctx, lx, topY - 2 * sc, 62 * sc, "rgba(254, 240, 138, 0.65)");
          ctx.fillStyle = "#fef9c3"; ctx.fillRect(lx - 11 * sc, topY - 14 * sc, 22 * sc, 20 * sc);
          ctx.fillStyle = "#991b1b"; ctx.beginPath(); ctx.moveTo(lx - 16 * sc, topY - 14 * sc); ctx.lineTo(lx, topY - 30 * sc); ctx.lineTo(lx + 16 * sc, topY - 14 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneAutumnPark": {
          // Painterly Autumn Park: Stone Wall, Slatted Wooden Bench & Realistic Branching Maple Tree with 260+ Individual Pointed Maple Leaves (ZERO ovals!)
          const sc = Math.max(0.42, Math.min(1.25, minDim / 680));
          const groundY = H * 0.78;
          ctx.save();
          radialBloom(ctx, W * 0.62, H * 0.42, 260 * sc, "rgba(251, 146, 60, 0.22)");
          // Low Stone Park Wall
          ctx.fillStyle = "#261712"; ctx.fillRect(0, groundY - 46 * sc, W, 46 * sc);
          ctx.fillStyle = "#3b2319"; ctx.fillRect(0, groundY - 50 * sc, W, 6 * sc);
          ctx.strokeStyle = "rgba(180, 120, 80, 0.14)"; ctx.lineWidth = 1;
          for (let sx = 0; sx < W; sx += 44 * sc) { ctx.beginPath(); ctx.moveTo(sx, groundY - 44 * sc); ctx.lineTo(sx, groundY); ctx.stroke(); }
          // Park Walkway + Fallen Leaves Carpet
          const gg = ctx.createLinearGradient(0, groundY, 0, H);
          gg.addColorStop(0, "#3b1c0e"); gg.addColorStop(1, "#1a0b05");
          ctx.fillStyle = gg; ctx.fillRect(0, groundY, W, H - groundY);
          const leafCols = ["#991b1b", "#dc2626", "#ea580c", "#d97706", "#f59e0b"];
          for (let i = 0; i < 46; i++) {
            const fx = ((i * 0.618033) % 1) * W, fy = groundY + 6 * sc + ((i * 37) % 100) * 0.01 * (H - groundY - 8 * sc);
            const ls = (4.2 + (i % 4) * 1.4) * sc;
            ctx.fillStyle = leafCols[i % leafCols.length];
            ctx.beginPath(); ctx.moveTo(fx - ls, fy); ctx.lineTo(fx, fy - ls * 0.45); ctx.lineTo(fx + ls, fy); ctx.lineTo(fx, fy + ls * 0.45); ctx.closePath(); ctx.fill();
          }
          // Detailed Wooden Slatted Park Bench
          const bx = W * 0.50, by = groundY + 4 * sc;
          ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(bx, by + 6 * sc, 72 * sc, 7 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#1c1917";
          ctx.fillRect(bx - 56 * sc, by - 24 * sc, 6 * sc, 30 * sc); ctx.fillRect(bx + 50 * sc, by - 24 * sc, 6 * sc, 30 * sc);
          ctx.fillRect(bx - 54 * sc, by - 52 * sc, 5 * sc, 30 * sc); ctx.fillRect(bx + 49 * sc, by - 52 * sc, 5 * sc, 30 * sc);
          const slatCols = ["#b45309", "#c2410c", "#9a3412"];
          for (let s = 0; s < 3; s++) { ctx.fillStyle = slatCols[s]; ctx.fillRect(bx - 64 * sc, by - 50 * sc + s * 10 * sc, 128 * sc, 7 * sc); }
          ctx.fillStyle = "#d97706"; ctx.fillRect(bx - 68 * sc, by - 19 * sc, 136 * sc, 8 * sc);
          // Realistic Gnarled Autumn Maple Tree Trunk + Forked Branches
          const tx = W * 0.77;
          ctx.fillStyle = "#21120b";
          ctx.beginPath();
          ctx.moveTo(tx - 24 * sc, groundY + 8 * sc);
          ctx.quadraticCurveTo(tx - 15 * sc, groundY - 75 * sc, tx - 11 * sc, groundY - 148 * sc);
          ctx.lineTo(tx + 11 * sc, groundY - 148 * sc);
          ctx.quadraticCurveTo(tx + 17 * sc, groundY - 75 * sc, tx + 28 * sc, groundY + 8 * sc);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#2c1810"; ctx.lineCap = "round";
          const limbs = [
            [-6, -135, -76, -192, 8.5], [-4, -142, -34, -222, 6.8],
            [4, -140, 38, -220, 7.0], [8, -132, 80, -184, 7.5],
            [-42, -168, -98, -172, 4.2], [40, -165, 96, -158, 4.2],
            [-18, -184, -56, -238, 3.6], [22, -184, 62, -236, 3.6]
          ];
          for (const [x1, y1, x2, y2, lw] of limbs) {
            ctx.lineWidth = lw * sc;
            ctx.beginPath(); ctx.moveTo(tx + x1 * sc, groundY + y1 * sc); ctx.quadraticCurveTo(tx + (x1 + x2) * 0.45 * sc, groundY + (y1 + y2) * 0.52 * sc, tx + x2 * sc, groundY + y2 * sc); ctx.stroke();
          }
          // 280 Individual Pointed 5-Lobe / Diamond Maple Leaves Clustered Organically Around Branches (ZERO big ovals!)
          const canopyPal = ["#5c1111", "#7f1d1d", "#991b1b", "#b91c1c", "#c2410c", "#ea580c", "#d97706", "#f59e0b", "#fbbf24"];
          const branchHubs = [
            [0, -212, 68, 42], [-66, -190, 56, 38], [68, -186, 56, 38],
            [-36, -232, 48, 34], [40, -230, 48, 34], [-88, -166, 38, 28], [86, -162, 38, 28]
          ];
          const sway = Math.sin(t * 0.85) * 3 * sc;
          for (let i = 0; i < 280; i++) {
            const hub = branchHubs[i % branchHubs.length];
            const ang = i * 2.39996;
            const frac = Math.sqrt(((i * 19) % 100) / 100);
            const lx = tx + (hub[0] + Math.cos(ang) * hub[2] * frac) * sc + sway * (0.4 + (i % 3) * 0.25);
            const ly = groundY + (hub[1] + Math.sin(ang) * hub[3] * frac) * sc;
            const sz = (5.5 + (i % 5) * 1.45) * sc;
            const rot = (i * 0.73) + Math.sin(t * 1.3 + i * 0.2) * 0.08;
            // Top leaves catch warm golden sunlight, lower leaves sit in deep crimson shadow
            const normY = Math.max(0, Math.min(0.99, (groundY - 128 * sc - ly) / (145 * sc)));
            const colIdx = Math.min(canopyPal.length - 1, Math.max(0, Math.floor(normY * canopyPal.length + ((i % 3) - 1) * 0.5)));
            ctx.fillStyle = canopyPal[colIdx];
            ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(0, -sz * 1.15);
            ctx.lineTo(sz * 0.36, -sz * 0.32);
            ctx.lineTo(sz * 1.05, -sz * 0.25);
            ctx.lineTo(sz * 0.44, sz * 0.22);
            ctx.lineTo(sz * 0.62, sz * 0.92);
            ctx.lineTo(0, sz * 0.52);
            ctx.lineTo(-sz * 0.62, sz * 0.92);
            ctx.lineTo(-sz * 0.44, sz * 0.22);
            ctx.lineTo(-sz * 1.05, -sz * 0.25);
            ctx.lineTo(-sz * 0.36, -sz * 0.32);
            ctx.closePath(); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }
        case "sceneHalloween": {
          // Rich Halloween Night Scene (NO lightning): Harvest Blood Moon, Haunted Castle, Spooky Tree + Spider Web, Glowing Carved Pumpkins, Ghost, Bats & Flying Witch
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const groundY = H * 0.80;
          ctx.save();
          // Huge Glowing Harvest Orange Moon
          const mx = W * 0.72, my = H * 0.28, mr = 64 * sc;
          radialBloom(ctx, mx, my, mr * 2.8, "rgba(249, 115, 22, 0.28)");
          const mg = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, mr * 0.1, mx, my, mr);
          mg.addColorStop(0, "#fef08a"); mg.addColorStop(0.55, "#fb923c"); mg.addColorStop(1, "#c2410c");
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Witch on Broomstick Gliding Across the Moon!
          const wx = mx + Math.sin(t * 0.65) * 120 * sc, wy = my - 10 * sc + Math.cos(t * 1.1) * 14 * sc;
          ctx.fillStyle = "#09040f";
          ctx.beginPath(); ctx.moveTo(wx - 28 * sc, wy + 5 * sc); ctx.lineTo(wx + 24 * sc, wy - 2 * sc); ctx.lineTo(wx + 26 * sc, wy + 2 * sc); ctx.lineTo(wx - 28 * sc, wy + 8 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(wx - 26 * sc, wy + 6 * sc); ctx.lineTo(wx - 38 * sc, wy + 1 * sc); ctx.lineTo(wx - 36 * sc, wy + 12 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(wx - 6 * sc, wy + 2 * sc); ctx.lineTo(wx + 4 * sc, wy - 14 * sc); ctx.lineTo(wx + 10 * sc, wy + 1 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(wx - 4 * sc, wy - 13 * sc); ctx.lineTo(wx + 12 * sc, wy - 13 * sc); ctx.lineTo(wx + 5 * sc, wy - 27 * sc); ctx.closePath(); ctx.fill();
          // Distant Spooky Hill & Haunted Castle Silhouette
          ctx.fillStyle = "#0b0614";
          ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(W * 0.25, groundY - 30 * sc, W * 0.52, groundY); ctx.quadraticCurveTo(W * 0.78, groundY - 40 * sc, W, groundY - 12 * sc); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          const cx = W * 0.84, cy = groundY - 26 * sc;
          ctx.fillRect(cx - 34 * sc, cy - 58 * sc, 68 * sc, 62 * sc);
          ctx.fillRect(cx - 48 * sc, cy - 84 * sc, 20 * sc, 88 * sc);
          ctx.fillRect(cx + 28 * sc, cy - 92 * sc, 22 * sc, 96 * sc);
          ctx.beginPath(); ctx.moveTo(cx - 52 * sc, cy - 84 * sc); ctx.lineTo(cx - 38 * sc, cy - 116 * sc); ctx.lineTo(cx - 24 * sc, cy - 84 * sc); ctx.fill();
          ctx.beginPath(); ctx.moveTo(cx + 24 * sc, cy - 92 * sc); ctx.lineTo(cx + 39 * sc, cy - 128 * sc); ctx.lineTo(cx + 54 * sc, cy - 92 * sc); ctx.fill();
          ctx.fillStyle = "#facc15"; ctx.fillRect(cx - 42 * sc, cy - 68 * sc, 6 * sc, 10 * sc); ctx.fillRect(cx + 36 * sc, cy - 72 * sc, 6 * sc, 10 * sc); ctx.fillRect(cx - 6 * sc, cy - 38 * sc, 12 * sc, 16 * sc);
          // Hanging Spider Web + Bobbing Spider on Top-Left
          ctx.strokeStyle = "rgba(226, 232, 240, 0.22)"; ctx.lineWidth = 1.1;
          for (let a = 0; a <= 5; a++) { const ang = (a / 5) * Math.PI * 0.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * 125 * sc, Math.sin(ang) * 125 * sc); ctx.stroke(); }
          for (let r = 28; r <= 112; r += 28) { ctx.beginPath(); ctx.arc(0, 0, r * sc, 0, Math.PI * 0.5); ctx.stroke(); }
          const spY = 74 * sc + Math.sin(t * 2.1) * 16 * sc, spX = 86 * sc;
          ctx.strokeStyle = "rgba(226,232,240,0.4)"; ctx.beginPath(); ctx.moveTo(spX, 0); ctx.lineTo(spX, spY); ctx.stroke();
          ctx.fillStyle = "#09040f"; ctx.beginPath(); ctx.arc(spX, spY, 7 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#1e1b4b"; ctx.lineWidth = 1.6 * sc;
          for (let l = -1; l <= 1; l += 2) for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(spX, spY); ctx.lineTo(spX + l * 14 * sc, spY + k * 7 * sc); ctx.stroke(); }
          // Friendly Spooky Translucent Floating Ghost
          const gx = W * 0.22 + Math.sin(t * 0.9) * 24 * sc, gy = H * 0.44 + Math.cos(t * 1.5) * 14 * sc;
          ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
          ctx.beginPath(); ctx.arc(gx, gy, 18 * sc, Math.PI, 0); ctx.lineTo(gx + 18 * sc, gy + 28 * sc); ctx.quadraticCurveTo(gx + 9 * sc, gy + 20 * sc, gx, gy + 28 * sc); ctx.quadraticCurveTo(gx - 9 * sc, gy + 20 * sc, gx - 18 * sc, gy + 28 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#09040f"; ctx.beginPath(); ctx.arc(gx - 6 * sc, gy - 2 * sc, 2.8 * sc, 0, Math.PI * 2); ctx.arc(gx + 6 * sc, gy - 2 * sc, 2.8 * sc, 0, Math.PI * 2); ctx.fill();
          // 3 Glowing Carved Jack-o'-Lantern Pumpkins in Foreground
          function drawPumpkin(px, py, pr) {
            const flicker = 0.78 + 0.22 * Math.sin(t * 9 + px);
            radialBloom(ctx, px, py, pr * 2.2, `rgba(251, 146, 60, ${(0.24 * flicker).toFixed(2)})`);
            ctx.fillStyle = "#166534"; ctx.fillRect(px - pr * 0.14, py - pr * 1.12, pr * 0.28, pr * 0.34);
            ctx.fillStyle = "#c2410c"; ctx.beginPath(); ctx.ellipse(px - pr * 0.42, py, pr * 0.56, pr * 0.82, 0, 0, Math.PI * 2); ctx.ellipse(px + pr * 0.42, py, pr * 0.56, pr * 0.82, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ea580c"; ctx.beginPath(); ctx.ellipse(px, py, pr * 0.62, pr * 0.86, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgba(254, 240, 138, ${flicker.toFixed(2)})`;
            ctx.beginPath(); ctx.moveTo(px - pr * 0.42, py - pr * 0.12); ctx.lineTo(px - pr * 0.18, py - pr * 0.36); ctx.lineTo(px - pr * 0.08, py - pr * 0.12); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(px + pr * 0.42, py - pr * 0.12); ctx.lineTo(px + pr * 0.18, py - pr * 0.36); ctx.lineTo(px + pr * 0.08, py - pr * 0.12); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(px - pr * 0.44, py + pr * 0.16); ctx.lineTo(px - pr * 0.22, py + pr * 0.36); ctx.lineTo(px, py + pr * 0.22); ctx.lineTo(px + pr * 0.22, py + pr * 0.36); ctx.lineTo(px + pr * 0.44, py + pr * 0.16); ctx.lineTo(px + pr * 0.24, py + pr * 0.48); ctx.lineTo(px - pr * 0.24, py + pr * 0.48); ctx.closePath(); ctx.fill();
          }
          drawPumpkin(W * 0.64, groundY + 12 * sc, 28 * sc);
          drawPumpkin(W * 0.74, groundY + 18 * sc, 20 * sc);
          drawPumpkin(W * 0.16, groundY + 16 * sc, 22 * sc);
          // Swooping Bats
          ctx.fillStyle = "#09040f";
          for (let b = 0; b < 5; b++) {
            const bx = ((W * (0.35 + b * 0.11) + t * (26 + b * 5)) % (W + 40)) - 20;
            const by = H * (0.20 + (b % 3) * 0.09) + Math.sin(t * 3 + b) * 10 * sc;
            const wing = Math.sin(t * 10 + b * 2) * 6 * sc;
            ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - 8 * sc, by - 8 * sc + wing, bx - 14 * sc, by + wing); ctx.lineTo(bx - 5 * sc, by + 3 * sc); ctx.lineTo(bx, by + 1 * sc); ctx.lineTo(bx + 5 * sc, by + 3 * sc); ctx.lineTo(bx + 14 * sc, by + wing); ctx.quadraticCurveTo(bx + 8 * sc, by - 8 * sc + wing, bx, by); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "sceneRainyCafe": {
          // Cozy Rainy Night Cafe: Striped Warm Awning, Hanging Pendant Lamp, City Bokeh Outside, Wooden Counter & 2 Steaming Hot Coffee Cups
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const deskY = H * 0.78;
          ctx.save();
          // Out-of-focus Warm City Street Bokeh Lights Through Rainy Window
          const bokehs = [[0.14,0.44,24,"rgba(251,191,36,0.18)"],[0.24,0.52,18,"rgba(248,113,113,0.16)"],[0.36,0.46,28,"rgba(56,189,248,0.14)"],[0.54,0.48,22,"rgba(251,146,60,0.18)"],[0.86,0.45,26,"rgba(253,224,71,0.16)"]];
          for (const [bx, by, br, col] of bokehs) {
            radialBloom(ctx, W * bx, H * by, br * 2.2 * sc, col);
          }
          // Striped Cafe Awning Along Top Edge
          const awH = 38 * sc, stripes = 14, sw = W / stripes;
          for (let i = 0; i < stripes; i++) {
            ctx.fillStyle = i % 2 === 0 ? "#451a03" : "#78350f";
            ctx.fillRect(i * sw, 0, sw + 1, awH);
            ctx.beginPath(); ctx.arc((i + 0.5) * sw, awH, sw * 0.5, 0, Math.PI); ctx.fill();
          }
          // Warm Hanging Cafe Pendant Lamp (Right)
          const lampX = W * 0.78, lampY = H * 0.26;
          ctx.strokeStyle = "#292524"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.moveTo(lampX, awH); ctx.lineTo(lampX, lampY); ctx.stroke();
          // Warm Light Cone Shining Down on Coffee Cups
          const cone = ctx.createRadialGradient(lampX, lampY + 18 * sc, 10 * sc, lampX, deskY, 220 * sc);
          cone.addColorStop(0, "rgba(254, 240, 138, 0.36)"); cone.addColorStop(0.55, "rgba(245, 158, 11, 0.12)"); cone.addColorStop(1, "rgba(245, 158, 11, 0)");
          ctx.fillStyle = cone;
          ctx.beginPath(); ctx.moveTo(lampX - 18 * sc, lampY + 10 * sc); ctx.lineTo(lampX + 18 * sc, lampY + 10 * sc); ctx.lineTo(lampX + 145 * sc, deskY + 20 * sc); ctx.lineTo(lampX - 145 * sc, deskY + 20 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.moveTo(lampX - 28 * sc, lampY + 12 * sc); ctx.quadraticCurveTo(lampX, lampY - 14 * sc, lampX + 28 * sc, lampY + 12 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(lampX, lampY + 12 * sc, 7 * sc, 0, Math.PI); ctx.fill();
          // Warm Wooden Cafe Counter Table
          const wood = ctx.createLinearGradient(0, deskY, 0, H);
          wood.addColorStop(0, "#451a03"); wood.addColorStop(0.25, "#2d1204"); wood.addColorStop(1, "#180a02");
          ctx.fillStyle = wood; ctx.fillRect(0, deskY, W, H - deskY);
          ctx.fillStyle = "rgba(251, 191, 36, 0.20)"; ctx.fillRect(0, deskY, W, 2.5 * sc);
          // Prominent Steaming Ceramic Coffee Cup #1 (Main Hero Cup on Right) + Cup #2 (Smaller Espresso Cup beside it)
          function drawCoffeeCup(cx, cy, r) {
            // Saucer
            ctx.fillStyle = "#e7e5e4"; ctx.beginPath(); ctx.ellipse(cx, cy + 4 * sc, r * 1.45, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
            // Handle
            ctx.strokeStyle = "#f5f5f4"; ctx.lineWidth = 4.2 * sc;
            ctx.beginPath(); ctx.arc(cx + r * 0.92, cy - r * 0.56, r * 0.38, -Math.PI * 0.45, Math.PI * 0.48); ctx.stroke();
            // Cup Body
            const cg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy);
            cg.addColorStop(0, "#fafaf9"); cg.addColorStop(0.7, "#d6d3d1"); cg.addColorStop(1, "#a8a29e");
            ctx.fillStyle = cg;
            ctx.beginPath(); ctx.moveTo(cx - r, cy - r * 1.05); ctx.lineTo(cx + r, cy - r * 1.05); ctx.quadraticCurveTo(cx + r * 0.85, cy + 4 * sc, cx, cy + 4 * sc); ctx.quadraticCurveTo(cx - r * 0.85, cy + 4 * sc, cx - r, cy - r * 1.05); ctx.closePath(); ctx.fill();
            // Rich Espresso Top Rim
            ctx.fillStyle = "#451a03"; ctx.beginPath(); ctx.ellipse(cx, cy - r * 1.05, r * 0.96, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#d97706"; ctx.beginPath(); ctx.ellipse(cx, cy - r * 1.05, r * 0.52, r * 0.12, 0, 0, Math.PI * 2); ctx.fill();
            // Animated Rising Steam Curls!
            for (let s = 0; s < 3; s++) {
              const p = (t * 0.45 + s * 0.33) % 1;
              const sx = cx + (s - 1) * r * 0.42 + Math.sin(t * 2.2 + s * 2) * 8 * sc;
              const sy = cy - r * 1.25 - p * 68 * sc;
              ctx.strokeStyle = `rgba(255, 251, 235, ${((1 - p) * 0.48).toFixed(2)})`;
              ctx.lineWidth = (2.2 + p * 2.4) * sc; ctx.lineCap = "round";
              ctx.beginPath(); ctx.moveTo(sx, sy + 14 * sc); ctx.quadraticCurveTo(sx + 8 * sc, sy + 6 * sc, sx - 4 * sc, sy - 6 * sc); ctx.stroke();
            }
          }
          drawCoffeeCup(W * 0.76, deskY + 4 * sc, 28 * sc);
          drawCoffeeCup(W * 0.86, deskY + 8 * sc, 19 * sc);
          ctx.restore();
          break;
        }
        case "sceneGamingRgb": {
          // Rich Neon Gaming RGB Scene: Ambient RGB Wall Lightbar, Detailed Gamepad Controller, Gaming Headset, Mechanical Keys & Floating Symbols
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Sweeping Dual RGB Backlight Glow
          const hueShift = (t * 36) % 360;
          radialBloom(ctx, W * 0.22, H * 0.32, 240 * sc, `hsla(${hueShift}, 92%, 58%, 0.18)`);
          radialBloom(ctx, W * 0.78, H * 0.52, 260 * sc, `hsla(${(hueShift + 140) % 360}, 92%, 58%, 0.20)`);
          // Neon Circuit Grid Traces on Background
          ctx.strokeStyle = "rgba(56, 189, 248, 0.14)"; ctx.lineWidth = 1.4 * sc;
          for (let i = 0; i < 6; i++) {
            const y = H * (0.15 + i * 0.14);
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * 0.18, y); ctx.lineTo(W * 0.24, y + 18 * sc); ctx.lineTo(W * 0.42, y + 18 * sc); ctx.stroke();
          }
          // Hero Neon Gamepad Controller (Right-Center)
          const gx = W * 0.76, gy = H * 0.50 + Math.sin(t * 1.6) * 6 * sc;
          ctx.save(); ctx.translate(gx, gy); ctx.rotate(-0.08);
          ctx.fillStyle = "rgba(15, 23, 42, 0.88)"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath();
          ctx.moveTo(-64 * sc, -26 * sc); ctx.lineTo(64 * sc, -26 * sc);
          ctx.quadraticCurveTo(96 * sc, -24 * sc, 102 * sc, 34 * sc);
          ctx.quadraticCurveTo(100 * sc, 62 * sc, 76 * sc, 56 * sc);
          ctx.lineTo(44 * sc, 24 * sc); ctx.lineTo(-44 * sc, 24 * sc);
          ctx.lineTo(-76 * sc, 56 * sc); ctx.quadraticCurveTo(-100 * sc, 62 * sc, -102 * sc, 34 * sc);
          ctx.quadraticCurveTo(-96 * sc, -24 * sc, -64 * sc, -26 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // RGB Touchpad Bar
          ctx.fillStyle = `hsla(${(hueShift + 180) % 360}, 95%, 62%, 0.85)`; ctx.fillRect(-26 * sc, -20 * sc, 52 * sc, 16 * sc);
          // D-Pad (Left)
          ctx.fillStyle = "#e2e8f0"; ctx.fillRect(-62 * sc, -4 * sc, 24 * sc, 7 * sc); ctx.fillRect(-53.5 * sc, -12.5 * sc, 7 * sc, 24 * sc);
          // Dual Analog Sticks
          ctx.strokeStyle = "#a855f7"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.arc(-28 * sc, 14 * sc, 11 * sc, 0, Math.PI * 2); ctx.arc(28 * sc, 14 * sc, 11 * sc, 0, Math.PI * 2); ctx.stroke();
          // 4 Glowing Colored Action Buttons (Triangle, Circle, Cross, Square)
          const btns = [[54,-12,"#22c55e"],[66,0,"#ef4444"],[54,12,"#38bdf8"],[42,0,"#ec4899"]];
          for (const [bx, by, col] of btns) {
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx * sc, by * sc, 4.6 * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          // Neon Gaming Headset Silhouette (Top-Left)
          const hx = W * 0.20, hy = H * 0.34 + Math.cos(t * 1.4) * 5 * sc;
          ctx.strokeStyle = "#ec4899"; ctx.lineWidth = 3.2 * sc;
          ctx.beginPath(); ctx.arc(hx, hy, 34 * sc, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = "#1e1b4b"; ctx.strokeStyle = "#a855f7"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(hx - 42 * sc, hy - 4 * sc, 16 * sc, 30 * sc, 6 * sc) : ctx.rect(hx - 42 * sc, hy - 4 * sc, 16 * sc, 30 * sc); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(hx + 26 * sc, hy - 4 * sc, 16 * sc, 30 * sc, 6 * sc) : ctx.rect(hx + 26 * sc, hy - 4 * sc, 16 * sc, 30 * sc); ctx.fill(); ctx.stroke();
          // Floating Neon Geometric Gaming Symbols (△ ○ × □)
          const syms = [
            { x: 0.14, y: 0.70, k: 0, c: "#22c55e" }, { x: 0.32, y: 0.22, k: 1, c: "#ef4444" },
            { x: 0.56, y: 0.24, k: 2, c: "#38bdf8" }, { x: 0.62, y: 0.78, k: 3, c: "#ec4899" },
            { x: 0.88, y: 0.22, k: 0, c: "#a855f7" }, { x: 0.88, y: 0.80, k: 1, c: "#facc15" }
          ];
          for (let i = 0; i < syms.length; i++) {
            const s = syms[i], sx = W * s.x, sy = H * s.y + Math.sin(t * 1.8 + i) * 9 * sc, r = 11 * sc;
            ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.4 + i);
            ctx.strokeStyle = s.c; ctx.lineWidth = 2.2 * sc;
            if (s.k === 0) { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath(); ctx.stroke(); }
            else if (s.k === 1) { ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.stroke(); }
            else if (s.k === 2) { ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.7); ctx.lineTo(r * 0.7, r * 0.7); ctx.moveTo(r * 0.7, -r * 0.7); ctx.lineTo(-r * 0.7, r * 0.7); ctx.stroke(); }
            else { ctx.strokeRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); }
            ctx.restore();
          }
          // Glowing RGB Desk Strip along Bottom
          const rgbBar = ctx.createLinearGradient(0, H, W, H);
          rgbBar.addColorStop(0, `hsla(${hueShift}, 95%, 60%, 0.85)`);
          rgbBar.addColorStop(0.5, `hsla(${(hueShift + 120) % 360}, 95%, 60%, 0.85)`);
          rgbBar.addColorStop(1, `hsla(${(hueShift + 240) % 360}, 95%, 60%, 0.85)`);
          ctx.fillStyle = rgbBar; ctx.fillRect(0, H - 4 * sc, W, 4 * sc);
          ctx.restore();
          break;
        }
        case "sceneMidAutumn": {
          // Mid-Autumn Festival: Huge Golden Full Moon, Glowing Star Lantern (Đèn Ông Sao), Red Silk Lanterns & Floating Sky Lanterns
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Golden Full Moon
          const mx = W * 0.76, my = H * 0.28, mr = 66 * sc;
          radialBloom(ctx, mx, my, mr * 2.8, "rgba(250, 204, 21, 0.28)");
          ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Glowing Hanging Star Lantern (Đèn Ông Sao) on Right-Lower
          const sx = W * 0.82 + Math.sin(t * 1.3) * 6 * sc, sy = H * 0.62;
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.6 * sc;
          ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, sy - 34 * sc); ctx.stroke();
          radialBloom(ctx, sx, sy, 62 * sc, "rgba(239, 68, 68, 0.34)");
          ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 === 0 ? 34 * sc : 14 * sc;
            i === 0 ? ctx.moveTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr) : ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Hanging Red-Gold Silk Lanterns on Top-Left
          const lants = [[0.14, 0.24, 20], [0.24, 0.32, 16]];
          for (let i = 0; i < lants.length; i++) {
            const lx = W * lants[i][0] + Math.sin(t * 1.4 + i) * 5 * sc, ly = H * lants[i][1], lr = lants[i][2] * sc;
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, ly - lr); ctx.stroke();
            radialBloom(ctx, lx, ly, lr * 2.4, "rgba(249, 115, 22, 0.32)");
            ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.ellipse(lx, ly, lr * 0.85, lr, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15"; ctx.fillRect(lx - lr * 0.35, ly - lr - 3 * sc, lr * 0.7, 5 * sc); ctx.fillRect(lx - lr * 0.35, ly + lr - 2 * sc, lr * 0.7, 5 * sc);
          }
          // Rising Warm Floating Sky Lanterns (Đèn Trời)
          for (let k = 0; k < 10; k++) {
            const life = (t * (0.04 + (k % 3) * 0.015) + k * 0.11) % 1;
            const kx = ((k * 0.17 + 0.08) % 0.88) * W + Math.sin(t * 1.1 + k) * 14 * sc;
            const ky = H * (1.05 - life * 1.15);
            const kr = (6 + (k % 3) * 3) * sc;
            radialBloom(ctx, kx, ky, kr * 2.8, "rgba(251, 146, 60, 0.28)");
            ctx.fillStyle = "#fb923c"; ctx.fillRect(kx - kr * 0.65, ky - kr, kr * 1.3, kr * 1.6);
            ctx.fillStyle = "#fef08a"; ctx.fillRect(kx - kr * 0.35, ky + kr * 0.1, kr * 0.7, kr * 0.5);
          }
          ctx.restore();
          break;
        }
        case "sceneSpringTet": {
          // Merged Xuân & Tết Việt: Golden Hoa Mai + Pink Hoa Đào Blossoms + Swaying Red Lanterns + Festive Sparkles
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Sweeping Branches from Top-Right (Mai) & Top-Left (Đào)
          ctx.strokeStyle = "rgba(161, 98, 45, 0.75)"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W, H * 0.08); ctx.bezierCurveTo(W * 0.82, H * 0.14, W * 0.72, H * 0.28, W * 0.58, H * 0.24); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, H * 0.10); ctx.bezierCurveTo(W * 0.16, H * 0.16, W * 0.24, H * 0.28, W * 0.34, H * 0.24); ctx.stroke();
          // Golden 5-Petal Hoa Mai on Right
          for (let i = 0; i < 7; i++) {
            const fx = W * (0.92 - i * 0.05) + Math.sin(t * 1.4 + i) * 3 * sc, fy = H * (0.12 + (i % 3) * 0.06);
            const r = (12 + (i % 3) * 2) * sc;
            radialBloom(ctx, fx, fy, r * 2.2, "rgba(250, 204, 21, 0.22)");
            ctx.fillStyle = "#facc15";
            for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2 + i; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * r * 0.52, fy + Math.sin(a) * r * 0.52, r * 0.44, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = "#b45309"; ctx.beginPath(); ctx.arc(fx, fy, r * 0.22, 0, Math.PI * 2); ctx.fill();
          }
          // Pink 5-Petal Hoa Đào on Left
          for (let i = 0; i < 6; i++) {
            const fx = W * (0.08 + i * 0.048) + Math.cos(t * 1.3 + i) * 3 * sc, fy = H * (0.14 + (i % 3) * 0.05);
            const r = (11 + (i % 2) * 3) * sc;
            radialBloom(ctx, fx, fy, r * 2.2, "rgba(244, 114, 182, 0.22)");
            ctx.fillStyle = "#f472b6";
            for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2 + i; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * r * 0.52, fy + Math.sin(a) * r * 0.52, r * 0.44, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(fx, fy, r * 0.22, 0, Math.PI * 2); ctx.fill();
          }
          // 2 Swaying Red Silk Tet Lanterns
          for (let l = 0; l < 2; l++) {
            const lx = W * (0.85 + l * 0.09) + Math.sin(t * 1.3 + l * 1.6) * 7 * sc, ly = H * (0.30 + l * 0.09);
            ctx.strokeStyle = "rgba(250, 204, 21, 0.6)"; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(W * (0.85 + l * 0.09), H * 0.14); ctx.lineTo(lx, ly - 24 * sc); ctx.stroke();
            radialBloom(ctx, lx, ly, 56 * sc, "rgba(239, 68, 68, 0.28)");
            ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.8 * sc;
            ctx.beginPath(); ctx.ellipse(lx, ly, 17 * sc, 23 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(lx, ly + 23 * sc); ctx.lineTo(lx, ly + 42 * sc); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneSakuraBloom": {
          // Redesigned True Japanese Sakura: Arching Dark Cherry Tree Bough + Lush 5-Notched-Petal Pink Sakura Clusters!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Glowing pale pink moon in upper-left
          radialBloom(ctx, W * 0.16, H * 0.22, 110 * sc, "rgba(251, 207, 232, 0.18)");
          ctx.fillStyle = "rgba(253, 242, 248, 0.85)"; ctx.beginPath(); ctx.arc(W * 0.16, H * 0.22, 34 * sc, 0, Math.PI * 2); ctx.fill();
          // Sweeping Dark Sakura Tree Branch across top-right
          ctx.strokeStyle = "#2d1424"; ctx.lineWidth = 10 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W, H * 0.12); ctx.bezierCurveTo(W * 0.82, H * 0.16, W * 0.68, H * 0.30, W * 0.48, H * 0.22); ctx.stroke();
          ctx.lineWidth = 5 * sc;
          ctx.beginPath(); ctx.moveTo(W * 0.78, H * 0.20); ctx.quadraticCurveTo(W * 0.74, H * 0.36, W * 0.62, H * 0.42); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(W * 0.88, H * 0.15); ctx.quadraticCurveTo(W * 0.86, H * 0.32, W * 0.96, H * 0.40); ctx.stroke();
          // True 5-Notched-Petal Sakura Blossoms!
          const drawSakura = (bx, by, r, rot) => {
            ctx.save(); ctx.translate(bx, by); ctx.rotate(rot);
            for (let p = 0; p < 5; p++) {
              ctx.save(); ctx.rotate((p / 5) * Math.PI * 2);
              ctx.fillStyle = "#fbcfe8"; ctx.strokeStyle = "rgba(244, 114, 182, 0.65)"; ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.bezierCurveTo(-r * 0.48, -r * 0.35, -r * 0.42, -r * 0.95, -r * 0.12, -r);
              ctx.lineTo(0, -r * 0.82); // Signature sakura petal notch!
              ctx.lineTo(r * 0.12, -r);
              ctx.bezierCurveTo(r * 0.42, -r * 0.95, r * 0.48, -r * 0.35, 0, 0);
              ctx.fill(); ctx.stroke(); ctx.restore();
            }
            ctx.fillStyle = "#db2777"; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          };
          const bloomsPts = [[0.92,0.14,20],[0.84,0.18,22],[0.76,0.23,19],[0.68,0.27,21],[0.58,0.24,18],[0.50,0.22,16],[0.74,0.34,19],[0.64,0.40,17],[0.88,0.28,20],[0.94,0.38,18],[0.80,0.12,15]];
          for (let i = 0; i < bloomsPts.length; i++) {
            const [fx, fy, fr] = bloomsPts[i];
            const bx = W * fx + Math.sin(t * 1.2 + i) * 3 * sc, by = H * fy + Math.cos(t * 1.1 + i) * 2.5 * sc;
            radialBloom(ctx, bx, by, fr * 2.1 * sc, "rgba(244, 114, 182, 0.18)");
            drawSakura(bx, by, fr * sc, t * 0.08 + i * 0.7);
          }
          ctx.restore();
          break;
        }
        case "sceneNoel": {
          // Upgraded Christmas Night: Snow Floor + Lush Layered Tree + Colorful Gift Boxes + Flying Santa Sleigh & Reindeer!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const tx = W * 0.80, baseY = H * 0.88;
          ctx.save();
          // Glowing Full Winter Moon (Top-Left)
          const mx = W * 0.18, my = H * 0.22;
          radialBloom(ctx, mx, my, 120 * sc, "rgba(224, 242, 254, 0.22)");
          ctx.fillStyle = "#f0f9ff"; ctx.beginPath(); ctx.arc(mx, my, 38 * sc, 0, Math.PI * 2); ctx.fill();
          // Flying Santa Claus on Sleigh Pulled by 3 Reindeer Gliding Across Night Sky!
          const sx = ((t * 58) % (W + 320)) - 160, sy = H * 0.22 + Math.sin(t * 2.2) * 10 * sc;
          ctx.save(); ctx.translate(sx, sy);
          ctx.fillStyle = "#091526"; ctx.strokeStyle = "rgba(250, 204, 21, 0.55)"; ctx.lineWidth = 1.4 * sc;
          // Sleigh + Santa silhouette
          ctx.beginPath(); ctx.moveTo(-48 * sc, 10 * sc); ctx.lineTo(-10 * sc, 10 * sc); ctx.quadraticCurveTo(0, 10 * sc, 6 * sc, -4 * sc); ctx.lineTo(-12 * sc, -4 * sc); ctx.lineTo(-18 * sc, -18 * sc); ctx.lineTo(-42 * sc, -14 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(-28 * sc, -20 * sc, 8 * sc, 0, Math.PI * 2); ctx.fill(); // Santa hat/coat
          // Reins line + 3 Reindeer silhouettes with antlers & glowing red Rudolph nose!
          ctx.strokeStyle = "rgba(254, 240, 138, 0.50)"; ctx.beginPath(); ctx.moveTo(-4 * sc, -2 * sc); ctx.lineTo(106 * sc, -6 * sc); ctx.stroke();
          for (let d = 0; d < 3; d++) {
            const rx = (34 + d * 34) * sc, ry = Math.sin(t * 5 + d) * 4 * sc;
            ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.ellipse(rx, ry, 11 * sc, 5.5 * sc, -0.1, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(rx + 10 * sc, ry - 7 * sc, 4 * sc, 0, Math.PI * 2); ctx.fill();
            if (d === 2) { ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(rx + 14 * sc, ry - 7 * sc, 2.5 * sc, 0, Math.PI * 2); ctx.fill(); }
          }
          ctx.restore();
          // Rolling White Snow Floor Along Bottom
          const sg = ctx.createLinearGradient(0, H * 0.82, 0, H);
          sg.addColorStop(0, "rgba(224, 242, 254, 0.34)"); sg.addColorStop(1, "rgba(186, 230, 253, 0.16)");
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.moveTo(0, H * 0.88); ctx.quadraticCurveTo(W * 0.35, H * 0.82, W * 0.70, H * 0.88); ctx.quadraticCurveTo(W * 0.88, H * 0.91, W, H * 0.84); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
          // Tree Trunk
          ctx.fillStyle = "#451a03"; ctx.fillRect(tx - 14 * sc, baseY - 26 * sc, 28 * sc, 34 * sc);
          // Lush 4-Tier Pine Tree with Depth & Snow Tips
          radialBloom(ctx, tx, baseY - 135 * sc, 180 * sc, "rgba(250, 204, 21, 0.16)");
          for (let tier = 0; tier < 4; tier++) {
            const tw = (128 - tier * 24) * sc, ty = baseY - (26 + tier * 52) * sc, th = (78 - tier * 6) * sc;
            ctx.fillStyle = tier % 2 === 0 ? "#064e3b" : "#047857";
            ctx.strokeStyle = "rgba(167, 243, 208, 0.45)"; ctx.lineWidth = 1.6 * sc;
            ctx.beginPath(); ctx.moveTo(tx, ty - th); ctx.lineTo(tx + tw, ty); ctx.lineTo(tx - tw, ty); ctx.closePath(); ctx.fill(); ctx.stroke();
          }
          // Shining Golden Star Topper
          const starY = baseY - 252 * sc;
          radialBloom(ctx, tx, starY, 36 * sc, "rgba(254, 240, 138, 0.62)");
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = (i % 2 === 0 ? 16 : 7) * sc;
            i === 0 ? ctx.moveTo(tx + Math.cos(a) * rr, starY + Math.sin(a) * rr) : ctx.lineTo(tx + Math.cos(a) * rr, starY + Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill();
          // Twinkling Fairy Bulbs
          const lCols = ["#facc15", "#f87171", "#38bdf8", "#fde68a", "#4ade80"];
          for (let i = 0; i < 20; i++) {
            const prog = i / 20, ly = baseY - (36 + prog * 192) * sc, spread = (1 - prog * 0.82) * 94 * sc;
            const lx = tx + Math.sin(i * 2.2) * spread, twk = 0.45 + 0.55 * Math.sin(t * 3.8 + i * 1.4);
            ctx.fillStyle = lCols[i % lCols.length]; ctx.globalAlpha = twk;
            ctx.beginPath(); ctx.arc(lx, ly, (3.2 + twk * 1.8) * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
          // Colorful Ribbon-Wrapped Gift Boxes Under Tree!
          const gifts = [[-64, 28, 24, "#dc2626", "#facc15"], [-32, 34, 28, "#2563eb", "#f8fafc"], [32, 30, 26, "#16a34a", "#facc15"], [66, 26, 22, "#9333ea", "#fde047"]];
          for (const [gx, gw, gh, gc, rc] of gifts) {
            const x = tx + gx * sc - gw * sc * 0.5, y = baseY - gh * sc + 8 * sc;
            ctx.fillStyle = gc; ctx.fillRect(x, y, gw * sc, gh * sc);
            ctx.fillStyle = rc; ctx.fillRect(x + gw * sc * 0.42, y, gw * sc * 0.16, gh * sc); ctx.fillRect(x, y + gh * sc * 0.42, gw * sc, gh * sc * 0.16);
          }
          ctx.restore();
          break;
        }
        case "sceneBoba2d": {
          // Fixed Zero-Gap Animated Layered Caramel Milk-Tea Waves + Translucent Ice Cubes + Cute 2D Vector Boba Cup!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          const waves = [
            { y: 0.74, amp: 13, freq: 0.006, spd: 0.9, col: "rgba(180, 120, 65, 0.36)" },
            { y: 0.82, amp: 11, freq: 0.008, spd: -1.1, col: "rgba(146, 86, 40, 0.48)" },
            { y: 0.90, amp: 8, freq: 0.010, spd: 1.4, col: "rgba(96, 52, 22, 0.65)" }
          ];
          for (const wv of waves) {
            ctx.fillStyle = wv.col;
            ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W + 24; x += 20) {
              const cx = Math.min(x, W);
              ctx.lineTo(cx, H * wv.y + Math.sin(cx * wv.freq + t * wv.spd) * wv.amp * sc);
            }
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          }
          // Translucent Bobbing Ice Cubes
          for (let i = 0; i < 3; i++) {
            const cx = W * (0.18 + i * 0.30) + Math.sin(t * 0.9 + i * 2) * 8 * sc;
            const cy = H * (0.78 + (i % 2) * 0.05) + Math.cos(t * 1.3 + i) * 6 * sc;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 0.8 + i) * 0.18);
            ctx.fillStyle = "rgba(255, 250, 240, 0.22)"; ctx.strokeStyle = "rgba(255, 250, 240, 0.55)"; ctx.lineWidth = 1.6 * sc;
            const s = 26 * sc;
            ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s * 0.5, -s * 0.5, s, s, 6 * sc) : ctx.rect(-s * 0.5, -s * 0.5, s, s); ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          // Cute 2D Vector Boba Cup tucked at bottom-right
          const bx = W * 0.88, by = H * 0.82 + Math.sin(t * 1.5) * 4 * sc;
          ctx.save(); ctx.translate(bx, by);
          ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 5 * sc; ctx.beginPath(); ctx.moveTo(4 * sc, -48 * sc); ctx.lineTo(14 * sc, -78 * sc); ctx.stroke(); // straw
          ctx.fillStyle = "rgba(245, 222, 185, 0.88)"; ctx.strokeStyle = "#fffbeb"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-24 * sc, -36 * sc); ctx.lineTo(24 * sc, -36 * sc); ctx.lineTo(18 * sc, 28 * sc); ctx.lineTo(-18 * sc, 28 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, -36 * sc, 24 * sc, Math.PI, 0); ctx.stroke(); // dome lid
          ctx.fillStyle = "#29140a";
          for (const [px0, py0] of [[-9,18],[0,21],[9,17],[-5,10],[6,11]]) { ctx.beginPath(); ctx.arc(px0 * sc, py0 * sc, 4 * sc, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
          ctx.restore();
          break;
        }




        case "lofiWindow": {
          // Cozy Lofi / Rainy Cafe Scene: Warm Hanging Edison Bulbs + Steaming Coffee Mug + Stacked Books + Music Notes
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          ctx.save();
          // Warm hanging Edison cafe bulbs along top
          [0.20, 0.45, 0.72].forEach((bx, idx) => {
            const lx = W * bx, cord = (26 + (idx % 2) * 18) * sc;
            ctx.strokeStyle = "rgba(251, 191, 36, 0.38)"; ctx.lineWidth = 1.4 * sc;
            ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, cord); ctx.stroke();
            radialBloom(ctx, lx, cord + 6 * sc, 36 * sc, "rgba(251, 191, 36, 0.24)");
            ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(lx, cord + 5 * sc, 5 * sc, 0, Math.PI * 2); ctx.fill();
          });
          // Steaming Coffee Mug + Books bottom-right
          const cx = W * 0.82, cy = H * 0.80;
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, -14 * sc, 64 * sc, "rgba(251, 191, 36, 0.22)");
          // Book stack underneath
          ctx.fillStyle = "#4c1d95"; ctx.fillRect(-38 * sc, 16 * sc, 76 * sc, 10 * sc);
          ctx.fillStyle = "#92400e"; ctx.fillRect(-32 * sc, 7 * sc, 64 * sc, 9 * sc);
          // Mug
          ctx.fillStyle = "#f5f5f4"; ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.roundRect(-20 * sc, -26 * sc, 40 * sc, 33 * sc, [4 * sc, 4 * sc, 12 * sc, 12 * sc]); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(20 * sc, -10 * sc, 9 * sc, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
          // Rising curly steam
          ctx.strokeStyle = "rgba(254, 243, 199, 0.65)"; ctx.lineWidth = 2 * sc; ctx.lineCap = "round";
          for (let s = -1; s <= 1; s++) {
            const ph = t * 2.2 + s * 1.4;
            ctx.beginPath(); ctx.moveTo(s * 9 * sc, -30 * sc);
            ctx.quadraticCurveTo(s * 9 * sc + Math.sin(ph) * 7 * sc, -44 * sc, s * 9 * sc - Math.sin(ph) * 5 * sc, -58 * sc);
            ctx.stroke();
          }
          // Floating music notes
          ctx.font = `700 ${Math.round(16 * sc)}px sans-serif`;
          ctx.fillStyle = "rgba(253, 224, 71, 0.72)";
          ctx.fillText("♪", -44 * sc, -34 * sc - ((t * 14) % 24) * sc);
          ctx.fillText("♫", 30 * sc, -44 * sc - (((t * 14) + 12) % 24) * sc);
          ctx.restore();
          break;
        }

        case "heroEmblem": {
          // BOLD, LARGE, UNMISTAKABLE 2D VECTOR EMBLEMS FOR ALL 12 MARVEL & DC HEROES
          const sc = Math.max(0.46, Math.min(1.28, minDim / 640));
          const cx = W * (l.x ?? 0.78);
          const cy = H * (l.y ?? 0.48);
          const v = l.variant || "arcReactor";
          const pulse = 0.76 + 0.24 * Math.sin(t * 2.8);
          ctx.save();
          ctx.translate(cx, cy);

          if (v === "arcReactor") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(56, 189, 248, ${(0.38 * pulse).toFixed(3)})`);
            ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3.6 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
            ctx.save(); ctx.rotate(t * 0.45);
            for (let k = 0; k < 10; k++) {
              const a = (k * Math.PI * 2) / 10;
              ctx.strokeStyle = k % 2 === 0 ? "#bae6fd" : "#38bdf8"; ctx.lineWidth = 6 * sc;
              ctx.beginPath(); ctx.arc(0, 0, R * 0.78, a, a + 0.34); ctx.stroke();
            }
            ctx.restore();
            // MK-85 Triangular Core
            ctx.fillStyle = "rgba(224, 242, 254, 0.94)"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5 * sc;
            ctx.beginPath(); ctx.moveTo(0, R * 0.46); ctx.lineTo(-R * 0.44, -R * 0.28); ctx.lineTo(R * 0.44, -R * 0.28); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "batSignal") {
            const R = 64 * sc;
            // Dramatic spotlight beam from bottom-left
            const bg2 = ctx.createLinearGradient(-R * 3.2, R * 3.0, 0, 0);
            bg2.addColorStop(0, "rgba(254, 240, 138, 0.03)"); bg2.addColorStop(1, "rgba(254, 240, 138, 0.28)");
            ctx.fillStyle = bg2;
            ctx.beginPath(); ctx.moveTo(-R * 3.0, R * 3.2); ctx.lineTo(-R * 0.96, -R * 0.32); ctx.lineTo(R * 0.96, R * 0.32); ctx.closePath(); ctx.fill();
            radialBloom(ctx, 0, 0, R * 2.4, "rgba(254, 240, 138, 0.35)");
            ctx.fillStyle = "rgba(254, 249, 195, 0.90)";
            ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.64, -0.1, 0, Math.PI * 2); ctx.fill();
            // Sharp Iconic Bat Silhouette
            ctx.fillStyle = "#090d16";
            ctx.beginPath();
            ctx.moveTo(0, -R * 0.22); ctx.lineTo(-R * 0.11, -R * 0.42); ctx.lineTo(-R * 0.16, -R * 0.18);
            ctx.quadraticCurveTo(-R * 0.56, -R * 0.42, -R * 0.88, -R * 0.06);
            ctx.quadraticCurveTo(-R * 0.60, R * 0.06, -R * 0.46, R * 0.28);
            ctx.quadraticCurveTo(-R * 0.24, R * 0.10, 0, R * 0.40);
            ctx.quadraticCurveTo(R * 0.24, R * 0.10, R * 0.46, R * 0.28);
            ctx.quadraticCurveTo(R * 0.60, R * 0.06, R * 0.88, -R * 0.06);
            ctx.quadraticCurveTo(R * 0.56, -R * 0.42, R * 0.16, -R * 0.18);
            ctx.lineTo(R * 0.11, -R * 0.42); ctx.closePath(); ctx.fill();
          } else if (v === "doomMask") {
            const R = 60 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, `rgba(16, 185, 129, ${(0.34 * pulse).toFixed(3)})`);
            // Green Latverian Hood
            ctx.fillStyle = "#064e3b"; ctx.strokeStyle = "#34d399"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.moveTo(0, -R * 1.15); ctx.quadraticCurveTo(R * 1.05, -R * 0.55, R * 0.88, R * 0.85);
            ctx.lineTo(-R * 0.88, R * 0.85); ctx.quadraticCurveTo(-R * 1.05, -R * 0.55, 0, -R * 1.15); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Brushed Steel Doom Faceplate
            const mg = ctx.createLinearGradient(-R * 0.6, -R * 0.7, R * 0.6, R * 0.7);
            mg.addColorStop(0, "#cbd5e1"); mg.addColorStop(0.5, "#64748b"); mg.addColorStop(1, "#334155");
            ctx.fillStyle = mg; ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.moveTo(-R * 0.56, -R * 0.55); ctx.lineTo(R * 0.56, -R * 0.55);
            ctx.lineTo(R * 0.48, R * 0.44); ctx.lineTo(0, R * 0.72); ctx.lineTo(-R * 0.48, R * 0.44); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Glowing Emerald Eyes
            ctx.fillStyle = "#34d399";
            ctx.beginPath(); ctx.moveTo(-R * 0.40, -R * 0.16); ctx.lineTo(-R * 0.10, -R * 0.08); ctx.lineTo(-R * 0.36, -R * 0.01); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(R * 0.40, -R * 0.16); ctx.lineTo(R * 0.10, -R * 0.08); ctx.lineTo(R * 0.36, -R * 0.01); ctx.closePath(); ctx.fill();
            // Steel Mouth Grille
            ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.4 * sc;
            for (let g = -3; g <= 3; g++) { ctx.beginPath(); ctx.moveTo(g * 6.5 * sc, R * 0.18); ctx.lineTo(g * 6.5 * sc, R * 0.46); ctx.stroke(); }
          } else if (v === "mjolnir") {
            const R = 60 * sc;
            ctx.rotate(-0.34);
            radialBloom(ctx, 0, -R * 0.25, R * 2.8, `rgba(56, 189, 248, ${(0.38 * pulse).toFixed(3)})`);
            ctx.fillStyle = "#78350f"; ctx.fillRect(-R * 0.11, R * 0.08, R * 0.22, R * 1.15);
            ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2.2 * sc;
            for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-R * 0.11, R * (0.24 + k * 0.18)); ctx.lineTo(R * 0.11, R * (0.30 + k * 0.18)); ctx.stroke(); }
            const hg = ctx.createLinearGradient(-R * 0.72, -R * 0.65, R * 0.72, R * 0.12);
            hg.addColorStop(0, "#e2e8f0"); hg.addColorStop(0.5, "#94a3b8"); hg.addColorStop(1, "#475569");
            ctx.fillStyle = hg; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.roundRect(-R * 0.72, -R * 0.64, R * 1.44, R * 0.78, 8 * sc); ctx.fill(); ctx.stroke();
            // Electric Asgardian Rune
            ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 2.2 * sc;
            ctx.beginPath(); ctx.moveTo(0, -R * 0.50); ctx.lineTo(0, -R * 0.02); ctx.moveTo(-R * 0.22, -R * 0.36); ctx.lineTo(R * 0.22, -R * 0.16); ctx.stroke();
          } else if (v === "infinityGauntlet") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 2.6, "rgba(168, 85, 247, 0.30)");
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3.2 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R * 0.96, 0, Math.PI * 2); ctx.stroke();
            const stones = [
              ["#a855f7", -R * 0.54, -R * 0.34], ["#3b82f6", -R * 0.18, -R * 0.44],
              ["#ef4444", R * 0.18, -R * 0.44], ["#f97316", R * 0.54, -R * 0.34],
              ["#22c55e", -R * 0.42, R * 0.24], ["#facc15", 0, R * 0.06]
            ];
            stones.forEach(([col, sx, sy], idx) => {
              const sr = (idx === 5 ? 15 : 10.5) * sc;
              radialBloom(ctx, sx, sy, sr * 2.8, col);
              ctx.fillStyle = col; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2 * sc;
              ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 1.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
          } else if (v === "scarletCrown") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, `rgba(239, 68, 68, ${(0.38 * pulse).toFixed(3)})`);
            // Swirling Chaos Hex Aura
            ctx.save(); ctx.rotate(-t * 0.4);
            ctx.strokeStyle = "rgba(248, 113, 113, 0.55)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = (k * Math.PI) / 3;
              if (k === 0) ctx.moveTo(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1);
              else ctx.lineTo(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1);
            }
            ctx.closePath(); ctx.stroke(); ctx.restore();
            // Iconic Scarlet Witch Crown
            ctx.fillStyle = "rgba(220, 38, 38, 0.92)"; ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 2.8 * sc;
            ctx.beginPath();
            ctx.moveTo(-R * 0.96, R * 0.36); ctx.lineTo(-R * 0.64, -R * 0.78); ctx.lineTo(-R * 0.22, -R * 0.12);
            ctx.lineTo(0, -R * 0.56); ctx.lineTo(R * 0.22, -R * 0.12); ctx.lineTo(R * 0.64, -R * 0.78);
            ctx.lineTo(R * 0.96, R * 0.36); ctx.lineTo(R * 0.44, R * 0.10); ctx.lineTo(0, R * 0.44);
            ctx.lineTo(-R * 0.44, R * 0.10); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "mindStone") {
            const R = 60 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(250, 204, 21, ${(0.42 * pulse).toFixed(3)})`);
            ctx.strokeStyle = "rgba(45, 212, 191, 0.75)"; ctx.lineWidth = 2.8 * sc;
            ctx.beginPath(); ctx.moveTo(-R * 1.15, -R * 0.16); ctx.lineTo(-R * 0.46, R * 0.42); ctx.lineTo(R * 0.46, R * 0.42); ctx.lineTo(R * 1.15, -R * 0.16); ctx.stroke();
            ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#fef9c3"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.moveTo(0, -R * 0.76); ctx.lineTo(R * 0.48, 0); ctx.lineTo(0, R * 0.76); ctx.lineTo(-R * 0.48, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "moonCrescent") {
            const R = 62 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, "rgba(226, 232, 240, 0.32)");
            ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2.4 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R, 0.45, Math.PI * 2 - 0.45);
            ctx.arc(R * 0.42, 0, R * 0.76, Math.PI * 2 - 0.65, 0.65, true);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "flashBolt") {
            const R = 62 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(250, 204, 21, ${(0.38 * pulse).toFixed(3)})`);
            ctx.fillStyle = "rgba(248, 250, 252, 0.92)"; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 2 * sc;
            ctx.beginPath();
            ctx.moveTo(R * 0.32, -R * 1.12); ctx.lineTo(-R * 0.38, -R * 0.04); ctx.lineTo(R * 0.06, -R * 0.04);
            ctx.lineTo(-R * 0.32, R * 1.12); ctx.lineTo(R * 0.42, R * 0.06); ctx.lineTo(-R * 0.04, R * 0.06);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "kryptonCrest") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, "rgba(59, 130, 246, 0.32)");
            ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4.2 * sc;
            ctx.beginPath();
            ctx.moveTo(-R * 0.64, -R * 0.56); ctx.lineTo(R * 0.64, -R * 0.56); ctx.lineTo(R * 0.92, -R * 0.10);
            ctx.lineTo(0, R * 0.88); ctx.lineTo(-R * 0.92, -R * 0.10); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#fde047"; ctx.lineWidth = 7.5 * sc; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(R * 0.38, -R * 0.24); ctx.bezierCurveTo(-R * 0.46, -R * 0.36, -R * 0.46, 0, 0, R * 0.06);
            ctx.bezierCurveTo(R * 0.46, R * 0.12, R * 0.34, R * 0.44, -R * 0.28, R * 0.38); ctx.stroke();
          } else if (v === "trident") {
            const R = 62 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, "rgba(20, 184, 166, 0.32)");
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4.8 * sc; ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath(); ctx.moveTo(0, R * 1.15); ctx.lineTo(0, -R * 0.95); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-R * 0.56, -R * 0.72); ctx.quadraticCurveTo(-R * 0.58, R * 0.08, 0, R * 0.16);
            ctx.quadraticCurveTo(R * 0.58, R * 0.08, R * 0.56, -R * 0.72); ctx.stroke();
            ctx.fillStyle = "#fde047";
            [[0, -R * 1.05], [-R * 0.56, -R * 0.80], [R * 0.56, -R * 0.80]].forEach(([tx, ty]) => {
              ctx.beginPath(); ctx.moveTo(tx, ty - 12 * sc); ctx.lineTo(tx - 7 * sc, ty + 6 * sc); ctx.lineTo(tx + 7 * sc, ty + 6 * sc); ctx.closePath(); ctx.fill();
            });
          } else if (v === "gammaTrefoil") {
            const R = 60 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(34, 197, 94, ${(0.38 * pulse).toFixed(3)})`);
            // Jagged Gamma Cracks behind
            ctx.strokeStyle = "rgba(74, 222, 128, 0.62)"; ctx.lineWidth = 2.4 * sc;
            for (let c = 0; c < 5; c++) {
              const a = c * 1.25 + 0.3;
              ctx.beginPath(); ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8);
              ctx.lineTo(Math.cos(a + 0.14) * R * 1.45, Math.sin(a + 0.14) * R * 1.45);
              ctx.stroke();
            }
            ctx.rotate(t * 0.35);
            ctx.fillStyle = "rgba(34, 197, 94, 0.92)";
            for (let k = 0; k < 3; k++) {
              const a0 = k * (Math.PI * 2 / 3) - 0.45, a1 = a0 + 0.9;
              ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.arc(0, 0, R * 0.34, a1, a0, true); ctx.closePath(); ctx.fill();
            }
            ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }

        case "clouds": {
            const span = W + W * 0.44;
            for (let i = 0; i < (l.count ?? 8); i++) {
              const cx2 = ((i * (W * 0.22) + t * (W * 0.014 + (i % 3) * (W * 0.004))) % span) - W * 0.22;
              const cy2 = H * (0.14 + (i % 4) * 0.22) + py * 0.3, rad = Math.max(36, minDim * (0.14 + (i % 3) * 0.04));
              radialBloom(ctx, cx2, cy2, rad, l.color || "rgba(224,242,254,0.16)");
              radialBloom(ctx, cx2 + rad * 0.5, cy2 + rad * 0.12, rad * 0.7, "rgba(186,230,253,0.12)");
            }
            break;
          }
          case "koi": {
            const fScale = Math.max(0.45, Math.min(1.15, minDim / 820));
            for (let i = 0; i < pool.length; i++) {
              const f = pool[i]; f.x = (f.x + f.vx * s.speed + 1.2) % 1.2;
              const dir = f.vx >= 0 ? 1 : -1, fx = (f.x - 0.1) * W, fy = f.y * H + Math.sin(t * 1.35 + f.phase) * (H * 0.025), sc = f.sz * fScale;
              ctx.save(); ctx.translate(fx, fy); ctx.scale(dir * sc, sc);
              const wag = Math.sin(t * 4.4 + f.phase) * 6.5;
              ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(2, 10, 22, 6.5, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = f.hue; ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-36, -10 + wag); ctx.lineTo(-29, wag * 0.45); ctx.lineTo(-36, 10 + wag); ctx.closePath(); ctx.fill();
              ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(0, 0, 23, 7.6, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = f.spot; ctx.beginPath(); ctx.ellipse(5, -1, 7.5, 4.2, 0.18, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            }
            break;
          }
          case "fireflies": {
            const scaleF = Math.max(0.6, minDim / 800);
            for (let i = 0; i < pool.length; i++) {
              const f = pool[i]; f.x = (f.x + f.vx * s.speed + 1) % 1; f.y = (f.y + f.vy * s.speed + 1) % 1;
              const glow = 0.22 + 0.78 * Math.abs(Math.sin(t * 1.75 + f.p)), fx = f.x * W + Math.sin(t * 0.8 + f.p) * (W * 0.012), fy = f.y * H + Math.cos(t * 0.7 + f.p) * (H * 0.012), rad = f.r * scaleF;
              radialBloom(ctx, fx, fy, Math.max(6, rad * 8), `rgba(${l.rgb || "190,242,100"}, ${(glow * 0.26).toFixed(2)})`);
              ctx.fillStyle = `rgba(254,249,195,${glow.toFixed(2)})`; ctx.beginPath(); ctx.arc(fx, fy, Math.max(1, rad * 0.85), 0, Math.PI * 2); ctx.fill();
            }
            break;
          }
          case "jellyfish": {
            const scaleJ = Math.max(0.45, Math.min(1.15, minDim / 800));
            for (let i = 0; i < pool.length; i++) {
              const j = pool[i], jx = j.x * W + Math.sin(t * 0.62 + j.p) * (W * 0.018), jy = j.y * H + Math.cos(t * 0.82 + j.p) * (H * 0.022), pulse = 1 + Math.sin(t * 2.1 + j.p) * 0.09, sc = j.sz * scaleJ;
              radialBloom(ctx, jx, jy, Math.max(20, 68 * sc), j.c === "#f472b6" ? "rgba(244,114,182,0.20)" : "rgba(56,189,248,0.20)");
              ctx.save(); ctx.translate(jx, jy); ctx.scale(sc * pulse, sc / pulse);
              ctx.fillStyle = j.c; ctx.globalAlpha = 0.46; ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI, 0); ctx.quadraticCurveTo(0, 8, -26, 0); ctx.fill();
              ctx.globalAlpha = 0.74; ctx.beginPath(); ctx.arc(0, -6, 11, Math.PI, 0); ctx.fill();
              ctx.strokeStyle = j.c; ctx.globalAlpha = 0.58; ctx.lineWidth = 1.5;
              for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 8, 2); ctx.bezierCurveTo(k * 10 + Math.sin(t * 2.5 + k) * 12, 26, k * 8 - Math.cos(t * 2.3 + k) * 10, 50, k * 9, 74); ctx.stroke(); }
              ctx.restore();
            }
            break;
          }
          case "petals": {
            const scaleP = Math.max(0.55, Math.min(1.15, minDim / 820));
            for (let i = 0; i < pool.length; i++) {
              const p = pool[i]; const sm = (s.step || 1) * s.speed; p.x = (p.x + p.vx * sm + 1) % 1; p.y = (p.y + p.vy * sm + 1) % 1;
              const sz = p.sz * scaleP;
              ctx.save(); ctx.translate(p.x * W + Math.sin(t * 1.35 + p.p) * (W * 0.014), p.y * H); ctx.rotate(t * 1.15 + p.p); ctx.scale(1, 0.48 + 0.52 * Math.abs(Math.sin(t * 1.9 + p.p)));
              ctx.fillStyle = p.c; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.85, sz, -sz * 0.2); ctx.lineTo(sz * 0.65, 0); ctx.lineTo(sz, sz * 0.2); ctx.quadraticCurveTo(0, sz * 0.85, -sz, 0); ctx.closePath(); ctx.fill(); ctx.restore();
            }
            break;
          }
          default: {
            const scaleR = Math.max(0.65, Math.min(1.15, minDim / 900)), speedMult = l.speedMult ?? 1, edgeOnly = l.edgeOnly !== false;
            for (let i = 0; i < pool.length; i++) {
              const p = pool[i]; const sm = (s.step || 1) * s.speed * speedMult; p.x = (p.x + p.vx * sm + 1) % 1; p.y = (p.y + p.vy * sm + 1) % 1;
              let a = 0.24 + 0.56 * Math.abs(Math.sin(t * 1.8 + p.p));
              if (edgeOnly) a *= Math.min(1, 0.24 + Math.abs(p.x - 0.5) * 1.84);
              ctx.fillStyle = `rgba(${l.rgb || vigRgb}, ${a.toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * scaleR, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
      }
    }

    function tick(ts) {
      if (s.unmounted || s.paused) return;
      const dt = s.lastTs ? clampNum((ts - s.lastTs) / 1000, 0.001, 0.05, 0.0167) : 0.0167;
      s.step = clampNum(dt * 60, 0.14, 2.4, 1);
      s.lastTs = ts; s.time += dt * s.speed;
      const ml = 1 - Math.pow(0.008, dt); s.mouseX += (s.targetMouseX - s.mouseX) * ml; s.mouseY += (s.targetMouseY - s.mouseY) * ml;
      if (s.tingBurst > 0.004) s.tingBurst *= Math.pow(0.06, dt); else s.tingBurst = 0;

      ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; renderFrame(); ctx.restore();
      const dimA = clampNum(s.dim, 0, 80, 18) / 100;
      if (dimA > 0.004) { ctx.fillStyle = `rgba(4,6,14,${dimA.toFixed(3)})`; ctx.fillRect(0, 0, s.W, s.H); }
      if (!s.unmounted && !s.paused) rafId = requestAnimationFrame(tick);
    }

    function unmount() {
      if (s.unmounted) return; s.unmounted = true; s.paused = true;
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      window.removeEventListener("resize", syncSize);
      try { ctx.clearRect(0, 0, s.W, s.H); bgCache.width = 0; bgCache.height = 0; } catch {}
    }
    unmount.pause = () => { if (!s.unmounted && !s.paused) { s.paused = true; if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } } };
    unmount.resume = () => { if (!s.unmounted && s.paused) { s.paused = false; s.lastTs = 0; rafId = requestAnimationFrame(tick); } };
    unmount.setDim = (d) => { s.dim = clampNum(d, 0, 80, 18); };
    unmount.setSpeed = (sp) => { s.speed = clampNum(sp, 0.25, 3, 1); };
    unmount.setPointer = (x, y, b = 0) => { s.targetMouseX = x; s.targetMouseY = y; if (b > 0) s.tingBurst = Math.min(1, s.tingBurst + b); };

    rafId = requestAnimationFrame(tick);
    return unmount;
  }

  let prevClientX = 0, prevClientY = 0;
  window.addEventListener("mousemove", (e) => {
    if (!activeCanvasUnmount || document.hidden || state.stage !== "hidden") return;
    const dx = e.clientX - prevClientX, dy = e.clientY - prevClientY;
    prevClientX = e.clientX; prevClientY = e.clientY;
    const vel = Math.hypot(dx, dy);
    activeCanvasUnmount.setPointer(
      (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2,
      (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2,
      vel > 28 ? Math.min(1, vel * 0.012) : 0
    );
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      activeCanvasUnmount?.pause();
      if (state.activeMode.kind === "video") { try { bgVideoEl.pause(); } catch {} }
    } else if (state.stage === "hidden") {
      activeCanvasUnmount?.resume();
      if (state.activeMode.kind === "video" && bgVideoUrl) { try { bgVideoEl.play().catch(() => {}); } catch {} }
    }
  });

  // =========================================================================
  // LIQUID GLASS DOM SCANNER & ENERGY SEAM (Strict Code & Canvas Protection)
  // =========================================================================
  const DISCLAIMER_RE = /((gemini|chatgpt|claude|deepseek|grok|perplexity|copilot|qwen|kimi|mistral|notebooklm)\s+(là\s+(?:một\s+)?ai|is\s+(?:an?\s+)?ai|can make mistakes|có thể mắc sai sót|có thể mắc lỗi)|nhắn tin cho grok|check important info|kiểm tra thông tin quan trọng|có thể mắc sai sót|double-check|AI-generated|for reference only|verify important)/i;
  const PROMPT_LABEL_RE = /(hỏi gemini|đặt câu hỏi|ask gemini|hỏi chatgpt|ask chatgpt|bạn cần giúp|how can i help|message chatgpt|message claude|reply to claude|message deepseek|ask,\s*create|ask anything|hỏi bất cứ|enter a prompt|follow-up|nhập câu lệnh|send a message|gửi tin nhắn|nhập tin nhắn|ask grok|ask perplexity|ask copilot|ask qwen|ask kimi)/i;
  const PROMPT_BTN_RE = /(micro|mic|nói|voice|gửi|send|submit|record|dictate|đính kèm|tải tệp|tải lên|upload|thêm tệp|add files)/i;
  const CODE_CANVAS_GUARD = "code-block, .code-block, .md-code-block, pre, code, .CodeMirror, .CodeMirror-line, .cm-editor, .cm-line, .monaco-editor, code-immersive-panel, immersive-panel";
  const PROTECTED_SELECTOR = `#ev-spidey-root, #ev-bg-stage, #ev-energy-seam, [role='menu'], [role='listbox'], [role='dialog'], [role='alertdialog'], [role='tooltip'], .cdk-overlay-pane, .mat-mdc-menu-panel, .mat-mdc-dialog-container, [data-radix-popper-content-wrapper], [data-floating-ui-portal], ${CODE_CANVAS_GUARD}, user-query`;
  const EDITOR_EXCLUDE_SELECTOR = `#ev-spidey-root, #ev-bg-stage, [role='dialog'], .cdk-overlay-pane, [data-radix-popper-content-wrapper], [data-floating-ui-portal], bard-sidenav, side-navigation-v2, nav, aside, ${CODE_CANVAS_GUARD}`;

  function parseCssAlpha(str) { return !str ? 1 : (str.endsWith("%") ? parseFloat(str) / 100 : parseFloat(str)); }
  function isDarkBgColor(bg, minAlpha = 0.14) {
    if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") return false;
    let m = bg.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i);
    if (m) return parseCssAlpha(m[4]) >= minAlpha && +m[1] < 96 && +m[2] < 96 && +m[3] < 108;
    m = bg.match(/color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/i);
    if (m) return parseCssAlpha(m[4]) >= minAlpha && +m[1] < 0.38 && +m[2] < 0.38 && +m[3] < 0.42;
    m = bg.match(/okl(?:ch|ab)\(\s*([\d.]+%?)\s+[-+\d.e]+\s+[-+\d.e]+(?:\s*\/\s*([\d.]+%?))?\s*\)/i);
    if (m) {
      const L = m[1].endsWith("%") ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
      return parseCssAlpha(m[2]) >= minAlpha && L < 0.48;
    }
    return false;
  }
  function hasDarkBackdrop(cs, minAlpha = 0.14) {
    if (!cs) return false;
    if (isDarkBgColor(cs.backgroundColor, minAlpha)) return true;
    if (cs.backgroundImage && cs.backgroundImage !== "none" && cs.backgroundImage.includes("gradient")) return true;
    if ((cs.maskImage && cs.maskImage !== "none") || (cs.webkitMaskImage && cs.webkitMaskImage !== "none")) return true;
    return false;
  }
  // WeakSet caches prevent re-running getComputedStyle on already-processed DOM nodes during typing/streaming
  const sideDarkNodes = new WeakSet(), sideLightNodes = new WeakSet();
  let scannedCodeAnchors = new WeakSet();
  function parentAcrossShadow(node) {
    if (!node) return null;
    if (node.parentElement) return node.parentElement;
    const rn = node.getRootNode && node.getRootNode();
    return rn && rn.host ? rn.host : null;
  }
  function clearAncestorsFog(startEl) {
    let anc = parentAcrossShadow(startEl);
    while (anc && anc !== document.body && anc !== document.documentElement) {
      if (!anc.classList.contains("ev-prompt-dock") && !anc.classList.contains("ev-user-bubble") && !anc.closest(PROTECTED_SELECTOR + ", .ev-prompt-dock, .ev-user-bubble")) {
        anc.classList.add("ev-fog-kill");
        try {
          const b = getComputedStyle(anc, "::before"), a = getComputedStyle(anc, "::after");
          if ((b.content && b.content !== "none" && hasDarkBackdrop(b, 0.16)) || (a.content && a.content !== "none" && hasDarkBackdrop(a, 0.16))) {
            anc.classList.add("ev-fog-kill-pseudo");
          }
        } catch {}
      }
      if (anc.tagName === "MAIN" || anc.tagName === "CHAT-APP") break;
      anc = parentAcrossShadow(anc);
    }
  }

  function findPromptDock(vw, vh) {
    const candidates = Array.from(document.querySelectorAll("rich-textarea, #prompt-textarea, .ProseMirror[contenteditable='true'], [role='textbox'], [contenteditable='true'], textarea"));
    let bestAnchor = null, bestScore = -1;
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      if (cand.closest && cand.closest(EDITOR_EXCLUDE_SELECTOR)) continue;
      const r = cand.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.bottom < vh * 0.22) continue;
      let score = 10;
      const meta = [cand.getAttribute("aria-label") || "", cand.getAttribute("placeholder") || "", cand.getAttribute("data-placeholder") || "", (cand.textContent || "").slice(0, 60)].join(" ");
      if (PROMPT_LABEL_RE.test(meta)) score += 120;
      if (cand.tagName === "RICH-TEXTAREA" || cand.id === "prompt-textarea" || (cand.classList && cand.classList.contains("ProseMirror"))) score += 60;
      if (cand.closest && cand.closest("input-area-v2, input-container, fieldset.input-area, form")) score += 50;
      score += Math.round((r.bottom / Math.max(1, vh)) * 40);
      if (score > bestScore) { bestScore = score; bestAnchor = cand; }
    }
    if (!bestAnchor) {
      const btns = document.querySelectorAll("button[aria-label], [role='button'][aria-label]");
      for (let i = btns.length - 1; i >= 0; i--) {
        const b = btns[i];
        if (b.closest && b.closest(EDITOR_EXCLUDE_SELECTOR)) continue;
        if (!PROMPT_BTN_RE.test(b.getAttribute("aria-label") || "")) continue;
        if (b.getBoundingClientRect().bottom > vh * 0.40) { bestAnchor = b; break; }
      }
    }
    let bestDock = null, bestDockScore = -1;
    if (bestAnchor) {
      let cur = parentAcrossShadow(bestAnchor), steps = 0;
      while (cur && cur !== document.body && cur !== document.documentElement && steps < 16) {
        steps++;
        const tag = cur.tagName;
        if (tag === "MAIN" || tag === "CHAT-WINDOW" || tag === "CHAT-APP") break;
        if (cur.querySelector && cur.querySelector(".ev-disclaimer-node, hallucination-disclaimer, model-response, user-query, infinite-scroller")) break;
        if (DISCLAIMER_RE.test((cur.textContent || "").slice(-220))) break;
        const rect = cur.getBoundingClientRect();
        if (rect.height > 540 || rect.width > Math.min(1200, vw * 0.94)) break;
        const btnCount = cur.querySelectorAll ? cur.querySelectorAll("button, [role='button'], [role='combobox']").length : 0;
        if (rect.width >= 240 && rect.height >= 40 && btnCount >= 1) {
          const cs = getComputedStyle(cur), br = parseFloat(cs.borderTopLeftRadius) || 0, hasDark = isDarkBgColor(cs.backgroundColor, 0.20), already = cur.classList.contains("ev-prompt-dock");
          const hasAttach = Boolean(cur.querySelector && cur.querySelector("img, uploader-file-preview, [class*='file-preview' i], [class*='attachment' i]"));
          let sc = 0;
          if (btnCount >= 2 && br >= 12 && (hasDark || already)) sc = 100;
          else if (btnCount >= 2 && br >= 12) sc = 70;
          else if (btnCount >= 1 && br >= 12 && (hasDark || already)) sc = 50;
          else if (btnCount >= 2 && rect.width <= 1080) sc = 30;
          if (sc > 0 && hasAttach) sc += 15;
          if (sc > bestDockScore) { bestDockScore = sc; bestDock = cur; }
        }
        if ((tag === "INPUT-CONTAINER" || tag === "FIELDSET") && bestDock) break;
        cur = parentAcrossShadow(cur);
      }
    }
    return bestDock || document.querySelector("input-area-v2 .text-input-field, fieldset.input-area, input-area-v2 > div, form[data-type='unified-composer'], form:has(#prompt-textarea), form:has(.ProseMirror)");
  }

  function clearDockChildren(node, depth = 0) {
    if (!node || depth > 10) return;
    const roots = [];
    if (node.shadowRoot) { ensureShadowGlassStyle(node.shadowRoot); roots.push(node.shadowRoot); }
    roots.push(node);
    for (let r = 0; r < roots.length; r++) {
      const kids = roots[r].children || [];
      for (let i = 0; i < kids.length; i++) {
        const d = kids[i];
        if (d.closest && d.closest(CODE_CANVAS_GUARD)) continue;
        if (d.matches && d.matches("button, [role='button'], [role='menu'], [role='listbox'], [role='option'], mat-chip, img, svg, canvas, video")) continue;
        const dCs = getComputedStyle(d);
        if (isDarkBgColor(dCs.backgroundColor, 0.08) || (dCs.backgroundImage && dCs.backgroundImage !== "none" && dCs.backgroundImage.includes("gradient")) || parseFloat(dCs.borderTopLeftRadius) >= 10) {
          d.classList.add("ev-glass-clear");
        }
        try {
          const db = getComputedStyle(d, "::before"), da = getComputedStyle(d, "::after");
          if ((db.content && db.content !== "none" && hasDarkBackdrop(db, 0.14)) || (da.content && da.content !== "none" && hasDarkBackdrop(da, 0.14))) {
            d.classList.add("ev-dock-no-pseudo");
          }
        } catch {}
        clearDockChildren(d, depth + 1);
      }
    }
  }

  function clearBubbleChildren(node, depth = 0) {
    if (!node || depth > 5) return;
    const roots = [];
    if (node.shadowRoot) { ensureShadowGlassStyle(node.shadowRoot); roots.push(node.shadowRoot); }
    roots.push(node);
    for (let r = 0; r < roots.length; r++) {
      const kids = roots[r].children || [];
      for (let i = 0; i < kids.length; i++) {
        const d = kids[i];
        if (d.closest && d.closest(CODE_CANVAS_GUARD)) continue;
        if (d.matches && d.matches(`button, [role='button'], mat-icon, svg, img, [role='menu'], [role='tooltip'], ${CODE_CANVAS_GUARD}`)) continue;
        const cs = getComputedStyle(d);
        if (isDarkBgColor(cs.backgroundColor, 0.10) || (cs.backgroundImage && cs.backgroundImage !== "none" && cs.backgroundImage.includes("gradient"))) {
          d.classList.add("ev-glass-clear");
        }
        clearBubbleChildren(d, depth + 1);
      }
    }
  }

  function markBubbleInContainer(container) {
    if (!container) return false;
    const queue = [{ node: container, depth: 0 }];
    while (queue.length) {
      const { node, depth } = queue.shift();
      if (!node || depth > 6) continue;
      if (node.nodeType === 1) {
        if (node.matches && node.matches(`button, [role='button'], mat-icon, svg, img, [role='menu'], [role='tooltip'], ${CODE_CANVAS_GUARD}`)) continue;
        if (node !== container || (node.matches && node.matches("[data-testid='user-message'], .user-message-bubble-color"))) {
          const rect = node.getBoundingClientRect();
          if (rect.width >= 40 && rect.height >= 24) {
            const cs = getComputedStyle(node);
            const br = parseFloat(cs.borderTopLeftRadius) || 0;
            const knownBubble = node.classList.contains("ev-user-bubble") ||
              (node.matches && node.matches(".user-query-bubble-with-background, .query-content, [data-test-id='user-query-content'], [class*='query-bubble' i], [data-testid='user-message'], .user-message-bubble-color"));
            const visualBubble = isDarkBgColor(cs.backgroundColor, 0.22) && br >= 10;
            if (knownBubble || visualBubble) {
              node.classList.remove("ev-glass-clear", "ev-fog-kill", "ev-fog-kill-pseudo");
              node.classList.add("ev-user-bubble");
              const rn = node.getRootNode && node.getRootNode();
              if (rn && rn !== document && rn.host) ensureShadowGlassStyle(rn);
              clearBubbleChildren(node, 0);
              return true;
            }
          }
        }
      }
      if (node.shadowRoot) {
        const sk = node.shadowRoot.children || [];
        for (let i = 0; i < sk.length; i++) queue.push({ node: sk[i], depth: depth + 1 });
      }
      const kids = node.children || [];
      for (let i = 0; i < kids.length; i++) queue.push({ node: kids[i], depth: depth + 1 });
    }
    return false;
  }

  function tagUserBubbles() {
    const queryHosts = document.querySelectorAll("user-query, user-query-content, [data-test-id*='user-query'], [data-message-author-role='user'], [data-testid='user-message'], [data-testid*='user-turn'], [class*='user-message' i], [class*='human-message' i]");
    for (let i = 0; i < queryHosts.length; i++) {
      const qh = queryHosts[i];
      if (!qh.closest(CODE_CANVAS_GUARD)) markBubbleInContainer(qh);
    }
  }

  function clearSideTree(root) {
    if (!root) return;
    const toClear = [];
    const walk = (node, depth) => {
      if (!node || depth > 8) return;
      const kids = (node.shadowRoot ? node.shadowRoot.children : null) || node.children;
      if (!kids) return;
      for (let i = 0; i < kids.length; i++) {
        const n = kids[i];
        if (n.id === "ev-spidey-root" || n.id === "ev-bg-stage" || n.id === "ev-energy-seam") continue;
        if (n.getAttribute && (n.getAttribute("aria-current") === "page" || n.classList.contains("selected"))) continue;
        if (n.matches && n.matches(`[role='menu'], [role='listbox'], [role='dialog'], [role='tooltip'], .cdk-overlay-pane, ${CODE_CANVAS_GUARD}`)) continue;
        if (sideDarkNodes.has(n)) {
          if (!n.classList.contains("ev-side-clear")) toClear.push(n);
        } else if (!sideLightNodes.has(n)) {
          try {
            const cs = getComputedStyle(n);
            if (isDarkBgColor(cs.backgroundColor, 0.08) || (cs.backgroundImage && cs.backgroundImage !== "none" && cs.backgroundImage.includes("gradient"))) {
              sideDarkNodes.add(n);
              toClear.push(n);
            } else {
              sideLightNodes.add(n);
            }
          } catch {}
        }
        walk(n, depth + 1);
      }
    };
    walk(root, 0);
    for (let i = 0; i < toClear.length; i++) toClear[i].classList.add("ev-side-clear");
  }

  function clearUniversalShell(vw, vh) {
    if (SITE.isGemini || !document.body) return;
    const walk = (root, depth) => {
      if (!root || depth > 5 || !root.children) return;
      for (const n of root.children) {
        if (n.id === "ev-spidey-root" || n.id === "ev-bg-stage" || n.id === "ev-energy-seam") continue;
        if (n.matches && n.matches(`button, [role='button'], [role='dialog'], [role='menu'], ${CODE_CANVAS_GUARD}`)) continue;
        const r = n.getBoundingClientRect();
        if ((r.width >= vw * 0.45 && r.height >= vh * 0.45) || (r.left <= 24 && r.height >= vh * 0.55 && r.width >= 60 && r.width <= 420)) {
          const cs = getComputedStyle(n);
          if (isDarkBgColor(cs.backgroundColor, 0.14) || (cs.backgroundImage && cs.backgroundImage.includes("gradient"))) n.classList.add("ev-glass-shell");
          walk(n, depth + 1);
        }
      }
    };
    walk(document.body, 0);
  }

  function sweepBottomLayoutNodes(root, vw, vh, depth = 0) {
    if (!root || depth > 5 || !root.children) return;
    for (let i = 0; i < root.children.length; i++) {
      const n = root.children[i];
      if (n.id === "ev-spidey-root" || n.id === "ev-bg-stage" || n.id === "ev-energy-seam") continue;
      if (n.classList.contains("ev-prompt-dock") || n.classList.contains("ev-user-bubble") || n.classList.contains("ev-disclaimer-node")) continue;
      if (n.matches && n.matches(`button, [role='button'], model-response, user-query, bard-sidenav, side-navigation-v2, ${CODE_CANVAS_GUARD}`)) continue;
      if (n.closest && n.closest(PROTECTED_SELECTOR + ", .ev-prompt-dock, .ev-user-bubble")) continue;

      const rect = n.getBoundingClientRect();
      if (rect.width >= Math.min(320, vw * 0.35) && rect.bottom >= vh - 170) {
        if (rect.top >= vh - 290 && rect.height <= 260 && !n.classList.contains("ev-fog-kill")) {
          const cs = getComputedStyle(n);
          const wideShadow = cs.boxShadow && cs.boxShadow !== "none" && rect.width >= vw * 0.45 && rect.height <= 140;
          if (hasDarkBackdrop(cs, 0.18) || wideShadow) n.classList.add("ev-fog-kill");
          try {
            const b = getComputedStyle(n, "::before"), a = getComputedStyle(n, "::after");
            if ((b.content && b.content !== "none" && hasDarkBackdrop(b, 0.16)) || (a.content && a.content !== "none" && hasDarkBackdrop(a, 0.16))) {
              n.classList.add("ev-fog-kill", "ev-fog-kill-pseudo");
            }
          } catch {}
        }
        sweepBottomLayoutNodes(n, vw, vh, depth + 1);
      }
    }
  }

  function updateSidebarSeam(vw, vh, clearTree = false) {
    let seamX = null;
    const roots = document.querySelectorAll("bard-sidenav, side-navigation-v2, side-navigation-content, mat-sidenav, nav, aside, [role='navigation']");
    for (let i = 0; i < roots.length; i++) {
      const root = roots[i];
      if (!root.classList.contains("ev-side-clear")) root.classList.add("ev-glass-shell", "ev-side-clear");
      if (clearTree) {
        clearSideTree(root);
        let anc = parentAcrossShadow(root);
        while (anc && anc !== document.body && anc !== document.documentElement) {
          if (anc.tagName === "CHAT-APP" || anc.tagName === "BARD-SIDENAV-CONTAINER" || anc.tagName === "MAT-SIDENAV-CONTAINER") anc.classList.add("ev-glass-shell");
          if (anc.tagName === "CHAT-APP") break;
          anc = parentAcrossShadow(anc);
        }
      }
      const r = root.getBoundingClientRect();
      if (r.width < 150 || r.width > 420 || r.height < vh * 0.50 || r.left > 32 || r.right < 140) continue;
      const cs = getComputedStyle(root);
      if (cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity || "1") > 0.1) {
        seamX = seamX === null ? r.right : Math.max(seamX, r.right);
      }
    }
    if (seamX !== null && seamX < vw * 0.45) {
      const wPx = Math.round(seamX) + "px";
      energySeamEl.style.left = wPx;
      energySeamEl.classList.add("show");
      sidebarFrostEl.style.width = wPx;
      sidebarFrostEl.classList.toggle("show", state.sidebarBlur > 0);
    } else {
      energySeamEl.classList.remove("show");
      sidebarFrostEl.classList.remove("show");
    }
  }

  let currentDockEl = null;
  function scanSeamlessChat() {
    if (!isHudActive() || state.stage !== "hidden") return;
    const vh = window.innerHeight, vw = window.innerWidth;

    // 1. Tag Bottom AI Disclaimer preserving layout height (visibility: hidden, never display: none)
    try {
    document.querySelectorAll("hallucination-disclaimer, .disclaimer-container, [data-test-id*='disclaimer']").forEach((node) => {
      if (node.classList.contains("ev-disclaimer-node") || (node.closest && node.closest(PROTECTED_SELECTOR))) return;
      node.classList.add("ev-disclaimer-node", "ev-fog-kill");
      clearAncestorsFog(node);
    });
    const textCandidates = Array.from(document.querySelectorAll("hallucination-disclaimer, .disclaimer-container, [data-test-id*='disclaimer'], footer, [class*='disclaimer' i]"));
    const seenDisc = new Set(textCandidates);
    const probeXs = [Math.round(vw * 0.5), Math.round(vw * 0.58)];
    const probeYs = [vh - 6, vh - 14, vh - 24, vh - 36];
    for (let xi = 0; xi < probeXs.length; xi++) {
      for (let yi = 0; yi < probeYs.length; yi++) {
        if (probeYs[yi] < 100) continue;
        try {
          const stack = document.elementsFromPoint(probeXs[xi], probeYs[yi]);
          for (let k = 0; k < stack.length; k++) {
            const elP = stack[k];
            if (!seenDisc.has(elP) && elP.tagName !== "BODY" && elP.tagName !== "HTML" && elP.tagName !== "MAIN") {
              seenDisc.add(elP);
              textCandidates.push(elP);
            }
          }
        } catch {}
      }
    }
    for (let i = 0; i < textCandidates.length; i++) {
      const elNode = textCandidates[i];
      if (elNode.classList.contains("ev-disclaimer-node")) continue;
      if (elNode.closest && elNode.closest(`#ev-spidey-root, .ev-prompt-dock, .ev-user-bubble, model-response, user-query, [contenteditable='true'], ${CODE_CANVAS_GUARD}`)) continue;
      const txt = (elNode.textContent || "").trim();
      if (txt.length < 12 || txt.length > 200 || !DISCLAIMER_RE.test(txt)) continue;
      if (elNode.querySelector && elNode.querySelector("rich-textarea, [contenteditable='true'], textarea, model-response, user-query")) continue;
      const rect = elNode.getBoundingClientRect();
      if (rect.height === 0 || rect.height > 96 || rect.top < vh - 195) continue;
      let target = elNode, parent = parentAcrossShadow(target);
      while (parent && parent !== document.body && parent.tagName !== "MAIN" && parent.tagName !== "INPUT-CONTAINER") {
        if (parent.querySelector && parent.querySelector("rich-textarea, [contenteditable='true'], textarea, .ev-prompt-dock")) break;
        const pTxt = (parent.textContent || "").trim(), pRect = parent.getBoundingClientRect();
        if (pTxt.length <= 220 && pRect.height <= 72 && (!parent.querySelectorAll || parent.querySelectorAll("button").length === 0)) {
          target = parent; parent = parentAcrossShadow(parent);
        } else break;
      }
      target.classList.add("ev-disclaimer-node", "ev-fog-kill");
      clearAncestorsFog(target);
    }

    // 2. Tight User Bubbles & Universal Shell
    tagUserBubbles();
    clearUniversalShell(vw, vh);

    // 3. Prompt Input Dock (Crystal Liquid Glass with 0 opaque inner wrappers)
    const activeDock = findPromptDock(vw, vh);
    if (activeDock) {
      if (currentDockEl && currentDockEl !== activeDock) { currentDockEl.classList.remove("ev-prompt-dock", "ev-prompt-dock-pad", "ev-dock-no-pseudo"); currentDockEl.removeAttribute("data-ev-dock"); }
      currentDockEl = activeDock;
      activeDock.classList.remove("ev-glass-clear", "ev-fog-kill", "ev-fog-kill-pseudo");
      activeDock.classList.add("ev-prompt-dock");
      activeDock.setAttribute("data-ev-dock", "1");
      try {
        const b = getComputedStyle(activeDock, "::before"), a = getComputedStyle(activeDock, "::after");
        const hasPseudo = (b.content && b.content !== "none" && hasDarkBackdrop(b, 0.16)) || (a.content && a.content !== "none" && hasDarkBackdrop(a, 0.16));
        activeDock.classList.toggle("ev-dock-no-pseudo", Boolean(hasPseudo));
      } catch {}
      const dockCs = getComputedStyle(activeDock);
      activeDock.classList.toggle("ev-prompt-dock-pad", (parseFloat(dockCs.paddingLeft) || 0) < 6 && (parseFloat(dockCs.borderTopLeftRadius) || 0) < 10);
      const rn = activeDock.getRootNode && activeDock.getRootNode();
      if (rn && rn !== document && rn.host) ensureShadowGlassStyle(rn);
      clearDockChildren(activeDock, 0);
      clearAncestorsFog(activeDock);
    }

    // 4. 100% Transparent Left Sidebar + Energy Seam
    updateSidebarSeam(vw, vh, true);

    // 4b. Frosted separation for Gemini Remote Computer ("Máy tính từ xa") side panel
    if (SITE.isGemini) {
      const hdrs = document.querySelectorAll("h1, h2, h3, [role='heading'], span, div");
      for (let i = 0; i < hdrs.length; i++) {
        const elN = hdrs[i];
        if (elN.children && elN.children.length > 2) continue;
        const txt = (elN.textContent || "").trim();
        if (txt !== "Máy tính từ xa" && txt !== "Remote computer" && txt !== "Computer") continue;
        const r = elN.getBoundingClientRect();
        if (r.top > 120 || r.left < vw * 0.28) continue;
        let cur = elN.parentElement, steps = 0, bestP = null;
        while (cur && cur !== document.body && steps < 10) {
          steps++;
          const cr = cur.getBoundingClientRect();
          if (cr.width >= vw * 0.30 && cr.width <= vw * 0.72 && cr.height >= vh * 0.65 && cr.left >= vw * 0.22) bestP = cur;
          cur = cur.parentElement;
        }
        if (bestP) bestP.setAttribute("data-ev-right-panel", "1");
        break;
      }
    }

    // 5. Bounded Bottom-Band Sweeper
    const mainScope = SITE.isGemini ? document.querySelector("main, [role='main'], chat-app") : (document.querySelector("main, [role='main']") || document.body);
    if (mainScope) sweepBottomLayoutNodes(mainScope, vw, vh, 0);

    // 5b. ChatGPT 2026 Surface Pass (Kill black fade strips, glass active nav/promo/user-bubbles/file-cards)
    if (SITE.id === "chatgpt") {
      try {
        // Kill pointer-events-none gradient fade bars (top/bottom black strips)
        document.querySelectorAll("div.pointer-events-none, [class*='fade']").forEach((n) => {
          if (n.classList.contains("ev-fog-kill") || (n.closest && n.closest("#ev-spidey-root"))) return;
          const r = n.getBoundingClientRect();
          if (r.height > 0 && r.height <= 180 && r.width >= 260) {
            const cs = getComputedStyle(n);
            if (cs.backgroundImage && cs.backgroundImage.includes("gradient")) {
              n.classList.add("ev-fog-kill");
            }
          }
        });

        // Sidebar active item & bottom promo button ("Nhận ưu đãi") -> Liquid Glass instead of flat gray
        const navRoots = document.querySelectorAll("nav, aside, [role='navigation']");
        for (let ni = 0; ni < navRoots.length; ni++) {
          const items = navRoots[ni].querySelectorAll("a, button, [role='button'], li > div");
          for (let ii = 0; ii < items.length; ii++) {
            const it = items[ii];
            if (it.hasAttribute("data-ev-chatgpt-glass") || it.closest("#ev-spidey-root")) continue;
            const r = it.getBoundingClientRect();
            if (r.width < 90 || r.width > 340 || r.height < 24 || r.height > 66) continue;
            const cs = getComputedStyle(it);
            const br = parseFloat(cs.borderTopLeftRadius) || 0;
            if (br >= 6 && isDarkBgColor(cs.backgroundColor, 0.08)) {
              it.classList.remove("ev-side-clear");
              it.setAttribute("data-ev-chatgpt-glass", "1");
            }
          }
        }

        // Main thread: right-aligned user bubbles (even colored blue) + gray file/attachment cards
        if (mainScope) {
          const mainNodes = mainScope.querySelectorAll("div, a, button");
          for (let mi = 0; mi < mainNodes.length; mi++) {
            const elM = mainNodes[mi];
            if (elM.classList.contains("ev-user-bubble") || elM.classList.contains("ev-prompt-dock") || elM.hasAttribute("data-ev-chatgpt-glass")) continue;
            if (elM.closest && elM.closest(`#ev-spidey-root, .ev-prompt-dock, .ev-user-bubble, header, ${CODE_CANVAS_GUARD}`)) continue;
            const r = elM.getBoundingClientRect();
            if (r.width < 44 || r.height < 26 || r.height > 360 || r.top < 40 || r.bottom > vh - 72) continue;
            const cs = getComputedStyle(elM);
            const bg = cs.backgroundColor;
            if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") continue;
            const br = parseFloat(cs.borderTopLeftRadius) || 0;
            if (br < 10) continue;

            // Right-aligned user bubble (colored blue or dark gray)
            const mRgba = bg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+%?))?\s*\)/i);
            const alpha = mRgba ? parseCssAlpha(mRgba[4]) : 0;
            if (alpha < 0.25) continue;

            if (r.left >= vw * 0.42 && r.width <= vw * 0.56 && r.right >= vw * 0.62 && elM.tagName === "DIV" && (elM.textContent || "").trim().length > 0 && !elM.querySelector("textarea, [contenteditable='true']")) {
              elM.classList.remove("ev-glass-clear", "ev-fog-kill");
              elM.classList.add("ev-user-bubble");
              clearBubbleChildren(elM, 0);
              continue;
            }

            // Gray file / attachment / tool cards inside assistant messages (e.g. truc_12a1_redesign.html)
            if (r.width >= 180 && r.width <= 780 && r.height >= 36 && r.height <= 110 && isDarkBgColor(bg, 0.22) && !elM.querySelector("textarea, [contenteditable='true']")) {
              elM.setAttribute("data-ev-chatgpt-glass", "1");
            }
          }
        }
      } catch {}
    }
    } catch {}

    // 5c. Claude.ai Surface Pass (Clear top header bar, glass code blocks & notice banners, hide disclaimer)
    if (SITE.id === "claude") {
      try {
        // 1. Clear top header strip & any dark top bar (using oklab-aware isDarkBgColor)
        const hdr = document.querySelector("header");
        if (hdr) {
          hdr.classList.add("ev-fog-kill");
          let p = hdr.parentElement, steps = 0;
          while (p && p !== document.body && steps < 4) {
            steps++;
            const pr = p.getBoundingClientRect();
            if (pr.top <= 16 && pr.height > 20 && pr.height <= 96 && pr.width >= 320) {
              if (hasDarkBackdrop(getComputedStyle(p), 0.10)) p.classList.add("ev-fog-kill");
            }
            p = p.parentElement;
          }
          hdr.querySelectorAll("div").forEach((d) => {
            const dr = d.getBoundingClientRect();
            if (dr.width >= 300 && dr.height <= 90 && hasDarkBackdrop(getComputedStyle(d), 0.10)) d.classList.add("ev-fog-kill");
          });
        }
        // Also sweep any top fixed/sticky bar outside sidebar
        document.querySelectorAll("main div, body > div div").forEach((n) => {
          if (n.classList.contains("ev-fog-kill") || n.closest("#ev-spidey-root, nav, aside")) return;
          const r = n.getBoundingClientRect();
          if (r.top >= -4 && r.top <= 12 && r.height >= 28 && r.height <= 80 && r.width >= vw * 0.45) {
            const cs = getComputedStyle(n);
            if (isDarkBgColor(cs.backgroundColor, 0.14) || (cs.backgroundImage && cs.backgroundImage.includes("gradient"))) {
              n.classList.add("ev-fog-kill");
            }
          }
        });

        // 2. Code block outer shells (e.g. group/copy wrapping <pre>) -> Liquid Glass
        document.querySelectorAll("pre").forEach((pre) => {
          let cur = pre.parentElement, steps = 0;
          while (cur && cur !== document.body && steps < 4) {
            steps++;
            if (cur.hasAttribute("data-ev-claude-code")) break;
            const cs = getComputedStyle(cur);
            if (isDarkBgColor(cs.backgroundColor, 0.18)) {
              cur.setAttribute("data-ev-claude-code", "1");
              break;
            }
            cur = cur.parentElement;
          }
        });

        // 3. Notice banner / rounded dark cards near composer (e.g. privacy notice banner)
        if (currentDockEl) {
          const dockRect = currentDockEl.getBoundingClientRect();
          document.querySelectorAll("div").forEach((d) => {
            if (d.hasAttribute("data-ev-claude-glass") || d.classList.contains("ev-prompt-dock") || d.closest("#ev-spidey-root, .ev-prompt-dock, nav, aside, pre")) return;
            const r = d.getBoundingClientRect();
            if (r.width >= 260 && r.width <= 900 && r.height >= 34 && r.height <= 130 && r.bottom <= dockRect.top + 8 && r.bottom >= dockRect.top - 160) {
              const cs = getComputedStyle(d);
              const br = parseFloat(cs.borderTopLeftRadius) || 0;
              if (br >= 8 && isDarkBgColor(cs.backgroundColor, 0.16)) {
                d.setAttribute("data-ev-claude-glass", "1");
              }
            }
          });
        }
      } catch {}
    }

    // 6. Auto Surface Sweeper (React/StyleX-proof via data-ev-* attributes, user toggleable)
    if (SITE.isGemini && !state.optSweeper) {
      scannedCodeAnchors = new WeakSet();
      document.querySelectorAll("[data-ev-glass], [data-ev-pill], [data-ev-popup], [data-ev-code-shell], [data-ev-clear]").forEach((n) => {
        n.removeAttribute("data-ev-glass"); n.removeAttribute("data-ev-pill"); n.removeAttribute("data-ev-popup");
        n.removeAttribute("data-ev-code-shell"); n.removeAttribute("data-ev-clear");
        n.classList.remove("ev-glass-surface", "ev-glass-pill");
      });
    } else if (SITE.isGemini) {
      // 6a. Direct StyleX Prompt Dock check (skip when active dock is already connected & tagged)
      if (!currentDockEl || !currentDockEl.isConnected || !currentDockEl.hasAttribute("data-ev-dock")) {
        const editables = document.querySelectorAll("[contenteditable='true'], rich-textarea, textarea");
        for (let ei = 0; ei < editables.length; ei++) {
          const editable = editables[ei];
          if (editable.closest && editable.closest("#ev-spidey-root, .cm-editor, .CodeMirror, .monaco-editor, [role='dialog']")) continue;
          const er = editable.getBoundingClientRect();
          if (er.width < 20 || er.height < 14 || er.bottom < vh * 0.45) continue;
          let cur = editable.parentElement, steps = 0;
          while (cur && cur !== document.body && steps < 10) {
            steps++;
            if (cur.tagName === "FORM" || cur.tagName === "MAIN") break;
            if (cur.hasAttribute("data-ev-dock")) break;
            try {
              const r = cur.getBoundingClientRect();
              const cs = getComputedStyle(cur);
              if (r.width >= 220 && r.height >= 36 && r.height <= 420 && isDarkBgColor(cs.backgroundColor, 0.25)) {
                cur.setAttribute("data-ev-dock", "1");
                cur.classList.add("ev-prompt-dock");
                cur.removeAttribute("data-ev-clear");
                break;
              }
            } catch {}
            cur = cur.parentElement;
          }
        }
      }

      // 6b. Single-pass Minimal Glass: floating popups + top-right header text pills (May tinh, Hoan tat, Chia se)
      try {
        const minPillLeft = Math.max(360, vw * 0.35);
        const uiTargets = document.querySelectorAll(
          "button:not([data-ev-glass]):not([data-ev-dock]), [role='button']:not([data-ev-glass]):not([data-ev-dock]), [role='menu']:not([data-ev-glass]), [role='listbox']:not([data-ev-glass]), [role='dialog']:not([data-ev-glass]), .cdk-overlay-container .mat-mdc-menu-panel:not([data-ev-glass]), .cdk-overlay-container .mat-mdc-dialog-surface:not([data-ev-glass])"
        );
        for (let i = 0; i < uiTargets.length; i++) {
          const node = uiTargets[i];
          if (node.classList.contains("send-button") || node.classList.contains("ev-user-bubble")) continue;
          if (node.closest && node.closest("#ev-spidey-root, #ev-bg-stage")) continue;
          try {
            const isPopup = node.matches && node.matches("[role='menu'], [role='listbox'], [role='dialog'], .mat-mdc-menu-panel, .mat-mdc-dialog-surface");
            if (isPopup) {
              if (node.closest && node.closest("bard-sidenav, side-navigation-v2, .CodeMirror, .cm-editor, .monaco-editor")) continue;
              const r = node.getBoundingClientRect();
              if (r.width < 24 || r.height < 20) continue;
              if (node.closest && node.closest("nav, aside, [role='navigation']") && r.left < 360) continue;
              const cs = getComputedStyle(node);
              if (isDarkBgColor(cs.backgroundColor, 0.18)) {
                node.setAttribute("data-ev-glass", "1");
                node.setAttribute("data-ev-popup", "1");
              }
              continue;
            }
            // Fast text check before layout read: top-right pills always have text >= 2 chars
            const txt = (node.textContent || "").trim();
            if (txt.length < 2 || txt.length > 48) continue;
            const r = node.getBoundingClientRect();
            if (r.top < 0 || r.top >= 96 || r.left < minPillLeft || r.width < 40 || r.height < 18 || r.height > 54) continue;
            node.setAttribute("data-ev-glass", "1");
            node.setAttribute("data-ev-pill", "1");
          } catch {}
        }
      } catch {}

      // 6c. All dark-filled Code / Canvas card containers (WeakSet-cached: each block scanned once)
      if (state.optCodeGlass) {
        try {
          const codeAnchors = document.querySelectorAll("pre, .cm-editor, .CodeMirror, .monaco-editor");
          for (let i = 0; i < codeAnchors.length; i++) {
            const anchor = codeAnchors[i];
            if (scannedCodeAnchors.has(anchor)) continue;
            if (anchor.closest && anchor.closest("#ev-spidey-root, #ev-bg-stage")) { scannedCodeAnchors.add(anchor); continue; }
            scannedCodeAnchors.add(anchor);
            let shell = null, cur = anchor, steps = 0;
            const darkInner = [];
            while (cur && cur !== document.body && steps < 10) {
              steps++;
              if (cur.tagName === "MAIN" || cur.tagName === "ARTICLE") break;
              try {
                const r = cur.getBoundingClientRect();
                const cs = getComputedStyle(cur);
                if (r.width > vw * 0.94 && r.height > vh * 0.90) break;
                if (isDarkBgColor(cs.backgroundColor, 0.25) || cur.hasAttribute("data-ev-code-shell")) {
                  if (shell) darkInner.push(shell);
                  shell = cur;
                }
              } catch {}
              cur = cur.parentElement;
            }
            if (shell && !shell.hasAttribute("data-ev-dock")) {
              shell.setAttribute("data-ev-code-shell", "1");
              for (let j = 0; j < darkInner.length; j++) {
                darkInner[j].removeAttribute("data-ev-code-shell");
                darkInner[j].setAttribute("data-ev-clear", "1");
              }
              let par = shell.parentElement;
              for (let up = 0; up < 6 && par && par !== document.body && par.tagName !== "MAIN" && par.tagName !== "ARTICLE"; up++) {
                try {
                  const pr = par.getBoundingClientRect();
                  if (pr.width > vw * 0.92 && pr.height > vh * 0.90) break;
                  if (!par.hasAttribute("data-ev-dock") && !par.classList.contains("ev-prompt-dock") && isDarkBgColor(getComputedStyle(par).backgroundColor, 0.16)) {
                    par.setAttribute("data-ev-clear", "1");
                  }
                } catch {}
                par = par.parentElement;
              }
            }
          }
        } catch {}
      }
    }
  }

  let scanDebounce = null, lastScanTs = 0, observerActive = false;
  const runIdle = (fn) => (typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 16));
  function scheduleScan() {
    if (!isHudActive() || state.stage !== "hidden" || document.hidden) return;
    if (scanDebounce) return;
    const elapsed = performance.now() - lastScanTs;
    const wait = elapsed >= 1800 ? 180 : Math.max(180, 1800 - elapsed);
    scanDebounce = setTimeout(() => {
      scanDebounce = null;
      runIdle(() => { if (isHudActive() && state.stage === "hidden" && !document.hidden) { lastScanTs = performance.now(); scanSeamlessChat(); } });
    }, wait);
  }
  // Only sync the seam line after sidebar slide finishes — never run full scan mid-animation
  document.addEventListener("click", (e) => {
    if (isHudActive() && state.stage === "hidden" && e.clientX < 360 && e.clientY < 100) {
      setTimeout(() => { if (isHudActive() && state.stage === "hidden") updateSidebarSeam(window.innerWidth, window.innerHeight, true); }, 340);
    }
  }, { passive: true, capture: true });
  // Ignore high-frequency typing & syntax-highlight token streaming inside existing code/input boxes
  const IGNORED_MUTATION_SCOPE = "pre, code, .cm-editor, .CodeMirror, .monaco-editor, [contenteditable='true'], textarea, #ev-spidey-root, #ev-bg-stage";
  const chatObserver = new MutationObserver((records) => {
    if (!isHudActive() || state.stage !== "hidden") return;
    let relevant = false;
    for (let i = 0; i < records.length; i++) {
      const t = records[i].target;
      if (!t || t.nodeType !== 1) continue;
      if (t.closest && t.closest(IGNORED_MUTATION_SCOPE)) continue;
      relevant = true;
      break;
    }
    if (relevant) scheduleScan();
  });
  function setObserverActive(on) {
    if (on && !observerActive && document.body) { chatObserver.observe(document.body, { childList: true, subtree: true }); observerActive = true; }
    else if (!on && observerActive) { chatObserver.disconnect(); observerActive = false; }
  }
  window.addEventListener("resize", scheduleScan, { passive: true });

  // =========================================================================
  // v10 STARK HUD + FREEZE-FRAME OUTRO + DUAL BIOMETRICS + FABRICATOR 3D
  // =========================================================================
  const host = el("div", { id: "ev-spidey-root" });
  host.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
  document.documentElement.appendChild(host);
  const shadow = host.attachShadow({ mode: "open" });

  const shadowStyle = el("style");
  shadowStyle.textContent = `
    :host {
      --accent: #00e5ff; --accent-rgb: 0, 229, 255; --accent-2: #3b82f6; --verify-green: #00ff88;
      --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
      font-family: "Be Vietnam Pro", "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }

    .ev-fab-dock { position: fixed; right: 16px; bottom: 16px; z-index: 2147483600; display: inline-flex; align-items: center; gap: 8px; pointer-events: auto; }
    .ev-fab-dock.site-chatgpt { right: 14px; bottom: 78px; gap: 6px; }
    .ev-fab-dock.site-chatgpt .ev-fab { padding: 6px 11px; font-size: 10.5px; }
    .ev-fab-dock.site-chatgpt .ev-media-fab { width: 29px; height: 29px; font-size: 12.5px; }
    .ev-fab, .ev-media-fab {
      appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      background: rgba(6, 10, 20, 0.88); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(var(--accent-rgb), 0.56); color: #f8fafc; font-family: inherit;
      border-radius: 999px; cursor: pointer;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.58), 0 0 18px rgba(var(--accent-rgb), 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      transition: transform 0.24s var(--ease-out), border-color 0.22s ease, box-shadow 0.24s ease;
    }
    .ev-fab { padding: 8px 15px; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
    .ev-media-fab { width: 34px; height: 34px; font-size: 14px; border-color: rgba(255, 255, 255, 0.24); }
    .ev-fab:hover, .ev-media-fab:hover { border-color: var(--accent); transform: translateY(-2px) scale(1.04); box-shadow: 0 10px 26px rgba(0, 0, 0, 0.65), 0 0 24px rgba(var(--accent-rgb), 0.42); }
    .ev-fab-dot { width: 8px; height: 8px; border-radius: 50%; background: #64748b; }
    .ev-fab.running { border-color: rgba(var(--fab-accent-rgb, var(--accent-rgb)), 0.55); } .ev-fab.running .ev-fab-dot { background: var(--fab-accent, var(--accent)); box-shadow: 0 0 10px var(--fab-accent, var(--accent)); animation: pulseDot 1.9s ease-in-out infinite; }
    @keyframes pulseDot { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.32); opacity: 0.62; } }

    .overlay {
      position: fixed; inset: 0; z-index: 2147483640; pointer-events: auto;
      background: radial-gradient(circle at 50% 42%, #091529 0%, #040812 58%, #020307 100%);
      display: none; flex-direction: column; align-items: center; justify-content: center;
      padding: 58px 20px 36px; color: #eaf6ff; user-select: none; overflow: hidden;
      opacity: 0; transform: scale(1.015);
      transition: opacity 0.36s var(--ease-out), transform 0.36s var(--ease-out);
      will-change: opacity, transform;
    }
    .overlay.mounted { display: flex; }
    .overlay.open { opacity: 1; transform: scale(1); }
    .overlay.video-mode { background: #000 !important; padding: 0 !important; transform: none !important; }
    .overlay.freeze-boot { background: rgba(2, 5, 12, 0.22) !important; }
    .overlay.freeze-boot .term-box { background: rgba(6, 11, 22, 0.78); backdrop-filter: blur(10px); }

    .tech-layer { position: fixed; inset: 0; pointer-events: none; z-index: 4; overflow: hidden; }
    .overlay.video-mode .tech-layer { display: none; }
    .tech-grid {
      position: absolute; inset: 0;
      background-image: linear-gradient(rgba(var(--accent-rgb), 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(var(--accent-rgb), 0.05) 1px, transparent 1px);
      background-size: 48px 48px;
      mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.85) 18%, transparent 78%);
      -webkit-mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.85) 18%, transparent 78%);
    }
    .tech-vignette { position: absolute; inset: 0; background: radial-gradient(circle at 50% 50%, rgba(var(--accent-rgb), 0.06) 0%, transparent 55%, rgba(0, 0, 0, 0.55) 100%); }
    .tech-scan { position: absolute; left: 0; right: 0; height: 2px; top: 0; background: linear-gradient(90deg, transparent 8%, rgba(var(--accent-rgb), 0.72) 50%, transparent 92%); box-shadow: 0 0 18px var(--accent); opacity: 0.42; animation: laserSweep 6s linear infinite; }
    @keyframes laserSweep { 0% { transform: translateY(0vh); opacity: 0; } 12%, 88% { opacity: 0.45; } 100% { transform: translateY(100vh); opacity: 0; } }
    .tech-radar { position: absolute; left: 50%; top: 50%; width: 560px; height: 560px; margin-left: -280px; margin-top: -280px; border-radius: 50%; border: 1px dashed rgba(var(--accent-rgb), 0.14); animation: spinSlow 32s linear infinite; }
    .tech-radar-2 { position: absolute; left: 50%; top: 50%; width: 410px; height: 410px; margin-left: -205px; margin-top: -205px; border-radius: 50%; border: 1px solid rgba(var(--accent-rgb), 0.08); border-top-color: rgba(var(--accent-rgb), 0.42); border-bottom-color: rgba(var(--accent-rgb), 0.42); animation: spinRev 20s linear infinite; }
    @keyframes spinSlow { to { transform: rotate(360deg); } }
    @keyframes spinRev { to { transform: rotate(-360deg); } }
    .corner { position: fixed; width: 26px; height: 26px; pointer-events: none; z-index: 4; border-color: rgba(var(--accent-rgb), 0.55); border-style: solid; border-width: 0; }
    .c-tl { top: 16px; left: 16px; border-top-width: 2px; border-left-width: 2px; }
    .c-tr { top: 16px; right: 16px; border-top-width: 2px; border-right-width: 2px; }
    .c-bl { bottom: 16px; left: 16px; border-bottom-width: 2px; border-left-width: 2px; }
    .c-br { bottom: 16px; right: 16px; border-bottom-width: 2px; border-right-width: 2px; }
    .tech-telemetry { position: fixed; left: 26px; bottom: 20px; z-index: 4; pointer-events: none; font-size: 10px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(var(--accent-rgb), 0.66); }

    .hud-top { position: fixed; top: 18px; left: 28px; right: 28px; display: flex; align-items: center; justify-content: space-between; z-index: 2147483645; }
    .overlay.video-mode .hud-top { display: none !important; }
    .hud-status { font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #94a3b8; display: flex; align-items: center; gap: 8px; }
    .hud-status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 9px var(--accent); }
    .top-right { position: relative; display: flex; align-items: center; gap: 8px; }
    .mini-btn {
      appearance: none; background: rgba(var(--accent-rgb), 0.12); border: 1px solid rgba(var(--accent-rgb), 0.42);
      color: #f8fafc; font-family: inherit; font-size: 11.5px; font-weight: 600; padding: 7px 13px; border-radius: 9px; cursor: pointer;
      transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s var(--ease-out);
    }
    .mini-btn:hover { background: rgba(var(--accent-rgb), 0.26); border-color: var(--accent); transform: translateY(-1px); }

    .settings-pop {
      position: absolute; top: 44px; right: 0; width: 328px; max-height: 82vh; overflow-y: auto; padding: 14px; border-radius: 18px;
      background: rgba(7, 12, 24, 0.94); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(var(--accent-rgb), 0.45); box-shadow: 0 22px 54px rgba(0, 0, 0, 0.86), 0 0 26px rgba(var(--accent-rgb), 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      display: flex; flex-direction: column; gap: 10px; z-index: 2147483646;
      opacity: 0; transform: translateY(-10px) scale(0.96); pointer-events: none; visibility: hidden;
      transition: opacity 0.22s var(--ease-out), transform 0.22s var(--ease-out), visibility 0.22s;
    }
    .settings-pop.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; visibility: visible; }
    .set-head { display: flex; align-items: center; justify-content: space-between; font-size: 10px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #94a3b8; padding: 2px 2px 0; }
    .set-mini-all { appearance: none; border: 1px solid rgba(var(--accent-rgb), 0.45); background: rgba(var(--accent-rgb), 0.14); color: #f8fafc; font-family: inherit; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 999px; cursor: pointer; letter-spacing: 0.02em; text-transform: none; }
    .set-mini-all:hover { background: rgba(var(--accent-rgb), 0.28); border-color: var(--accent); }
    .set-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; color: #cbd5e1; }
    .set-row > span:first-child { flex: 1; white-space: nowrap; }
    .set-row > span:last-child { min-width: 40px; text-align: right; font-weight: 700; font-size: 10.5px; color: var(--accent); padding: 2px 6px; border-radius: 6px; background: rgba(var(--accent-rgb), 0.12); }
    .set-sep { height: 1px; background: rgba(255, 255, 255, 0.08); margin: 1px 0; }
    .set-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .set-btn {
      appearance: none; width: 100%; text-align: center; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.11);
      color: #e2e8f0; font-family: inherit; font-size: 11px; font-weight: 600; padding: 7px 9px; border-radius: 10px; cursor: pointer;
      transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease, transform 0.16s var(--ease-out);
    }
    .set-btn:hover { border-color: var(--accent); background: rgba(var(--accent-rgb), 0.18); color: #fff; transform: translateY(-1px); }
    .set-btn.primary { background: rgba(var(--accent-rgb), 0.20); border-color: rgba(var(--accent-rgb), 0.68); color: #fff; }
    .set-btn.set-toggle { display: flex; align-items: center; justify-content: space-between; text-align: left; color: #94a3b8; padding: 7px 10px; }
    .set-btn.set-toggle::after { content: ""; width: 7px; height: 7px; border-radius: 999px; background: rgba(148, 163, 184, 0.35); flex-shrink: 0; transition: background 0.18s, box-shadow 0.18s; }
    .set-btn.set-toggle.on { color: #f8fafc; background: rgba(var(--accent-rgb), 0.14); border-color: rgba(var(--accent-rgb), 0.48); }
    .set-btn.set-toggle.on::after { background: var(--accent); box-shadow: 0 0 8px var(--accent); }
    .set-btn.hub-entry { grid-column: span 2; background: linear-gradient(135deg, rgba(0, 229, 255, 0.20), rgba(59, 130, 246, 0.18)); border-color: rgba(0, 229, 255, 0.56); padding: 8px 10px; color: #fff; }
    .settings-pop input[type="range"] { width: 114px; accent-color: var(--accent); cursor: pointer; }

    /* Intro Video + Freeze-Frame Outro */
    .intro-wrap { position: fixed; inset: 0; background: #000; display: none; align-items: center; justify-content: center; z-index: 3; opacity: 1; transform: scale(1); transition: opacity 0.58s var(--ease-out), transform 0.58s var(--ease-out); }
    .overlay.video-mode .intro-wrap { z-index: 2147483642; }
    .intro-wrap.active { display: flex; }
    .intro-wrap.frozen { display: flex; opacity: 1; z-index: 3; pointer-events: none; }
    .intro-wrap.fading { opacity: 0; transform: scale(1.04); pointer-events: none; }
    .intro-wrap video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .intro-scrim { position: absolute; inset: 0; opacity: 0; pointer-events: none; background: radial-gradient(circle at 50% 45%, rgba(4, 8, 18, 0.45) 0%, rgba(2, 5, 12, 0.62) 100%); transition: opacity 0.45s var(--ease-out); }
    .intro-wrap.frozen .intro-scrim { opacity: 1; }
    .video-controls { position: fixed; right: 20px; bottom: 20px; z-index: 2147483646; display: flex; align-items: center; gap: 8px; opacity: 0.65; transition: opacity 0.25s ease; }
    .intro-wrap.frozen .video-controls { opacity: 0; pointer-events: none; }
    .video-controls:hover { opacity: 1; }
    .vol-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 9px; background: rgba(8, 12, 24, 0.86); border: 1px solid rgba(var(--accent-rgb), 0.42); color: #e2e8f0; font-size: 11px; font-weight: 700; }
    .vol-step-btn { appearance: none; width: 22px; height: 22px; border-radius: 6px; background: rgba(var(--accent-rgb), 0.16); border: 1px solid rgba(var(--accent-rgb), 0.44); color: #fff; font-size: 13px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
    .vol-slider { width: 76px; accent-color: var(--accent); cursor: pointer; }
    .vol-pct { min-width: 34px; text-align: right; color: var(--accent); font-size: 11px; }

    .screen { position: relative; z-index: 10; display: none; flex-direction: column; align-items: center; text-align: center; width: 100%; max-width: 600px; animation: screenIn 0.40s var(--ease-out) forwards; }
    .screen.active { display: flex; }
    .screen.wide { max-width: 980px; }
    .screen.bio-screen { max-width: 680px; }
    @keyframes screenIn { from { opacity: 0; transform: translateY(16px) scale(0.965); } to { opacity: 1; transform: translateY(0) scale(1); } }

    .pre-core-wrap { position: relative; width: 158px; height: 158px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; }
    .pre-ring { position: absolute; border-radius: 50%; pointer-events: none; }
    .pre-ring.r1 { inset: 0; border: 2px solid transparent; border-top-color: var(--accent); border-bottom-color: var(--accent-2); box-shadow: 0 0 28px rgba(var(--accent-rgb), 0.36); animation: spinSlow 2.4s linear infinite; }
    .pre-ring.r2 { inset: 14px; border: 1.5px dashed rgba(var(--accent-rgb), 0.72); animation: spinRev 4s linear infinite; }
    .pre-ring.r3 { inset: 28px; border: 2px solid transparent; border-left-color: #fff; border-right-color: var(--accent); animation: spinSlow 1.5s linear infinite; }
    .pre-core { width: 78px; height: 78px; border-radius: 50%; background: radial-gradient(circle, rgba(var(--accent-rgb), 0.36), rgba(6, 10, 22, 0.96)); border: 1.5px solid rgba(var(--accent-rgb), 0.88); display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 0 38px rgba(var(--accent-rgb), 0.50); }
    .pre-pct { font-size: 20px; font-weight: 800; color: #fff; }
    .pre-tag { font-size: 8.5px; font-weight: 700; letter-spacing: 0.16em; color: var(--accent); }
    .pre-seg-bar { display: grid; grid-template-columns: repeat(20, 1fr); gap: 4px; width: min(440px, 86vw); margin: 8px auto 12px; }
    .pre-seg { height: 8px; border-radius: 3px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(var(--accent-rgb), 0.16); transition: background 0.16s ease, box-shadow 0.16s ease; }
    .pre-seg.lit { background: linear-gradient(180deg, #fff, var(--accent)); box-shadow: 0 0 12px var(--accent); border-color: #fff; }
    .pre-cta-wrap { min-height: 48px; display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 8px; }
    .pre-launch-btn { display: none; }
    .pre-launch-btn.show { display: inline-flex; }

    .boot-orb { width: 132px; height: 132px; border-radius: 50%; position: relative; display: flex; align-items: center; justify-content: center; margin-bottom: 18px; }
    .boot-ring-1 { position: absolute; inset: 0; border-radius: 50%; border: 2px solid rgba(var(--accent-rgb), 0.22); border-top-color: var(--accent); border-right-color: var(--accent); animation: spinSlow 1.6s linear infinite; }
    .boot-ring-2 { position: absolute; inset: 14px; border-radius: 50%; border: 1.5px dashed rgba(var(--accent-rgb), 0.62); animation: spinRev 2.6s linear infinite; }
    .boot-core { width: 68px; height: 68px; border-radius: 50%; background: radial-gradient(circle, rgba(var(--accent-rgb), 0.35), rgba(var(--accent-rgb), 0.06)); border: 1.5px solid var(--accent); display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 800; letter-spacing: 0.1em; color: #fff; box-shadow: 0 0 28px rgba(var(--accent-rgb), 0.36); }
    .boot-bar-wrap { width: min(400px, 86vw); height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); overflow: hidden; margin-bottom: 14px; }
    .boot-bar { height: 100%; width: 0%; border-radius: 999px; background: linear-gradient(90deg, var(--accent), #38bdf8, #fff); box-shadow: 0 0 14px var(--accent); transition: width 0.32s var(--ease-out); }

    .term-box { width: 100%; max-width: 500px; text-align: left; background: rgba(6, 11, 22, 0.90); border: 1px solid rgba(var(--accent-rgb), 0.38); border-radius: 14px; padding: 12px 16px; margin-bottom: 16px; display: flex; flex-direction: column; gap: 6px; box-shadow: inset 0 0 20px rgba(var(--accent-rgb), 0.06); }
    .term-box.bio-term { max-width: 540px; min-height: 176px; margin-bottom: 0; }
    .term-line { font-size: 11.5px; color: #cbd5e1; display: flex; justify-content: space-between; gap: 10px; opacity: 0; transform: translateX(-8px); animation: lineReveal 0.34s var(--ease-out) forwards; }
    .term-line span:first-child { color: #7dd3fc; font-weight: 600; }
    .term-line span:last-child { color: #f8fafc; font-weight: 700; text-align: right; }
    .term-line.ok span:last-child { color: #4ade80; }
    @keyframes lineReveal { to { opacity: 1; transform: translateX(0); } }

    .emblem { width: 106px; height: 106px; border-radius: 50%; border: 1.5px dashed rgba(var(--accent-rgb), 0.62); display: flex; align-items: center; justify-content: center; margin-bottom: 14px; box-shadow: 0 0 32px rgba(var(--accent-rgb), 0.28); }
    .eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: var(--accent); margin-bottom: 6px; }
    .title { font-size: clamp(22px, 3vw, 30px); font-weight: 800; letter-spacing: 0.07em; text-transform: uppercase; color: #fff; text-shadow: 0 0 22px rgba(var(--accent-rgb), 0.44); margin-bottom: 6px; }
    .sub { font-size: 12px; font-weight: 500; color: #94a3b8; margin-bottom: 12px; min-height: 18px; }

    .hud-btn {
      appearance: none; position: relative; overflow: hidden; padding: 12px 26px; min-width: 220px;
      background: rgba(var(--accent-rgb), 0.20); border: 1.5px solid var(--accent); color: #fff; font-family: inherit;
      font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; border-radius: 10px; cursor: pointer;
      box-shadow: 0 0 24px rgba(var(--accent-rgb), 0.30); transition: transform 0.22s var(--ease-out), background 0.22s ease;
    }
    .hud-btn:hover { background: rgba(var(--accent-rgb), 0.36); transform: translateY(-2px); }
    .hud-btn.danger { background: rgba(239, 68, 68, 0.18); border-color: rgba(239, 68, 68, 0.72); color: #fecaca; min-width: auto; padding: 12px 18px; }
    .hud-btn.danger:hover { background: rgba(239, 68, 68, 0.34); }
    .hud-btn:disabled { opacity: 0.42; pointer-events: none; }

    /* Dual Biometric Scanners (FaceID + Fingerprint) */
    .bio-stage { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; width: 100%; max-width: 540px; margin-bottom: 14px; }
    .bio-card {
      position: relative; overflow: hidden; padding: 14px 14px 12px; border-radius: 16px;
      background: linear-gradient(155deg, rgba(10, 16, 32, 0.88), rgba(var(--accent-rgb), 0.08));
      border: 1px solid rgba(var(--accent-rgb), 0.36); box-shadow: 0 12px 30px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      display: flex; flex-direction: column; align-items: center; gap: 10px;
    }
    .bio-stage.ok .bio-card { border-color: var(--verify-green); box-shadow: 0 12px 34px rgba(0, 0, 0, 0.6), 0 0 26px rgba(0, 255, 136, 0.28); }
    .face-box, .fp-box { position: relative; width: 108px; height: 108px; display: flex; align-items: center; justify-content: center; }
    .fc { position: absolute; width: 16px; height: 16px; border-color: var(--accent); border-style: solid; border-width: 0; }
    .bio-stage.ok .fc { border-color: var(--verify-green); }
    .fc.c1 { top: 0; left: 0; border-top-width: 2.2px; border-left-width: 2.2px; border-top-left-radius: 5px; }
    .fc.c2 { top: 0; right: 0; border-top-width: 2.2px; border-right-width: 2.2px; border-top-right-radius: 5px; }
    .fc.c3 { bottom: 0; left: 0; border-bottom-width: 2.2px; border-left-width: 2.2px; border-bottom-left-radius: 5px; }
    .fc.c4 { bottom: 0; right: 0; border-bottom-width: 2.2px; border-right-width: 2.2px; border-bottom-right-radius: 5px; }
    .face-svg { width: 88px; height: 88px; color: var(--accent); filter: drop-shadow(0 0 8px rgba(var(--accent-rgb), 0.50)); }
    .bio-stage.ok .face-svg { color: var(--verify-green); }
    .mesh-dot { animation: meshBlink 1.3s ease-in-out infinite alternate; }
    @keyframes meshBlink { 0% { opacity: 0.25; } 100% { opacity: 1; } }
    .face-laser { position: absolute; left: 6px; right: 6px; top: 8px; height: 2.5px; background: linear-gradient(90deg, transparent, var(--accent), #fff, var(--accent), transparent); box-shadow: 0 0 14px var(--accent); animation: faceLaser 1.9s ease-in-out infinite; }
    .bio-stage.ok .face-laser { opacity: 0; animation: none; }
    @keyframes faceLaser { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(88px); } }
    .fp-svg { position: absolute; inset: 8px; width: 92px; height: 92px; }
    .fp-svg.base { color: rgba(var(--accent-rgb), 0.22); }
    .fp-svg.lit { color: var(--accent); clip-path: inset(100% 0 0 0); transition: clip-path 0.14s linear, color 0.26s ease; }
    .bio-stage.ok .fp-svg.lit { color: var(--verify-green); filter: drop-shadow(0 0 16px rgba(0, 255, 136, 0.80)); }
    .fp-beam { position: absolute; left: 10px; right: 10px; bottom: 0%; height: 2px; background: linear-gradient(90deg, transparent, #fff, var(--accent), transparent); transition: bottom 0.14s linear, opacity 0.22s ease; }
    .bio-stage.ok .fp-beam { opacity: 0; }
    .bio-label-row { width: 100%; display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; font-weight: 700; color: #94a3b8; }
    .bio-label-row b { color: var(--accent); }
    .bio-stage.ok .bio-label-row b { color: var(--verify-green); }
    .bio-prog-row { width: 100%; max-width: 540px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 6px; }
    .bio-prog-meta { display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-weight: 700; color: #cbd5e1; }
    .bio-prog-meta b { color: var(--accent); font-size: 13px; }
    .bio-prog-row.ok .bio-prog-meta b { color: var(--verify-green); }
    .bio-prog-track { width: 100%; height: 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.09); overflow: hidden; border: 1px solid rgba(var(--accent-rgb), 0.22); }
    .bio-prog-bar { width: 0%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent), #38bdf8, #fff); transition: width 0.16s var(--ease-out); }
    .bio-prog-row.ok .bio-prog-bar { background: linear-gradient(90deg, #10b981, var(--verify-green), #dcfce7); }

    /* Spider-Man Mask Calibration */
    .mask-frame { position: relative; width: 196px; height: 224px; display: flex; align-items: center; justify-content: center; margin-bottom: 14px; }
    .mask-svg { width: 176px; height: 210px; color: var(--accent); filter: drop-shadow(0 0 18px rgba(var(--accent-rgb), 0.45)); transition: color 0.26s ease, filter 0.26s ease; }
    .mask-frame.ready .mask-svg { color: var(--verify-green); filter: drop-shadow(0 0 28px rgba(0, 255, 136, 0.78)); }

    /* Stark Fabricator 3D + Clean Hub Loader Bar */
    .fab-hub-bar {
      width: min(820px, 100%); display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center;
      padding: 11px 14px; border-radius: 16px; background: rgba(8, 13, 26, 0.86); border: 1px solid rgba(var(--accent-rgb), 0.36);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.12); margin-bottom: 8px;
    }
    .hub-input {
      flex: 1 1 240px; min-width: 0; padding: 9px 12px; border-radius: 10px; border: 1px solid rgba(148, 163, 184, 0.28);
      background: rgba(3, 6, 14, 0.86); color: #f8fafc; font-family: inherit; font-size: 12px; outline: none;
    }
    .hub-input:focus { border-color: var(--accent); }
    .hub-status { font-size: 11.5px; color: #94a3b8; min-height: 18px; margin-bottom: 4px; }
    .hub-status.ok { color: #4ade80; font-weight: 700; }
    .hub-status.err { color: #f87171; font-weight: 700; }

    .suit-counter { display: inline-flex; align-items: center; gap: 8px; padding: 4px 14px; border-radius: 999px; margin-bottom: 6px; background: rgba(var(--accent-rgb), 0.12); border: 1px solid rgba(var(--accent-rgb), 0.42); font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; color: #e2e8f0; }
    .suit-counter b { color: var(--accent); }
    .stage-wrap { display: flex; align-items: center; justify-content: center; gap: 16px; width: 100%; padding: 4px 0 8px; }
    .arrow-btn {
      appearance: none; flex: 0 0 auto; z-index: 20; width: 44px; height: 44px; border-radius: 50%;
      background: rgba(var(--accent-rgb), 0.14); border: 1.5px solid rgba(var(--accent-rgb), 0.56);
      color: #fff; font-size: 17px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 0 18px rgba(var(--accent-rgb), 0.22); transition: transform 0.22s var(--ease-out), background 0.2s ease;
    }
    .arrow-btn:hover { background: rgba(var(--accent-rgb), 0.34); transform: scale(1.1); }
    .tri-stage { position: relative; width: min(760px, calc(100vw - 140px)); height: 274px; perspective: 1150px; overflow: hidden; }
    .holo-card {
      appearance: none; position: absolute; left: 50%; top: 50%; width: 226px; height: 248px;
      display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 15px 14px;
      background: linear-gradient(180deg, rgba(12, 18, 34, 0.95), rgba(4, 7, 14, 0.98));
      border: 1.5px solid rgba(var(--c-rgb), 0.42); border-radius: 16px; color: #f8fafc; cursor: pointer; text-align: center; font-family: inherit;
      overflow: hidden; visibility: hidden; transition: transform 0.38s var(--ease-out), opacity 0.32s var(--ease-out);
    }
    .holo-card.near { visibility: visible; will-change: transform, opacity; }
    .holo-card.slot-center { border-color: var(--c); box-shadow: 0 16px 36px rgba(0, 0, 0, 0.78), 0 0 26px rgba(var(--c-rgb), 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.14); }
    .holo-card.slot-center::before { content: ""; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(125deg, transparent 36%, rgba(var(--c-rgb), 0.22) 50%, transparent 64%); animation: cardSheen 3.6s ease-in-out infinite; }
    @keyframes cardSheen { 0%, 55% { transform: translateX(-115%); } 100% { transform: translateX(115%); } }
    .holo-origin { font-size: 9.5px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; padding: 3px 10px; border-radius: 999px; color: var(--c); border: 1px solid rgba(var(--c-rgb), 0.48); background: rgba(0, 0, 0, 0.42); }
    .holo-icon-wrap { position: relative; width: 72px; height: 72px; display: flex; align-items: center; justify-content: center; }
    .holo-icon-ring { position: absolute; inset: 0; border-radius: 50%; border: 1.5px dashed rgba(var(--c-rgb), 0.56); opacity: 0; }
    .holo-card.slot-center .holo-icon-ring { opacity: 1; animation: spinSlow 9s linear infinite; }
    .holo-icon { width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--c); border: 1.5px solid rgba(var(--c-rgb), 0.62); box-shadow: 0 0 18px rgba(var(--c-rgb), 0.28); background: rgba(0, 0, 0, 0.42); font-size: 22px; font-weight: 800; }
    .holo-title { font-size: 13.5px; font-weight: 800; letter-spacing: 0.05em; color: #fff; margin-bottom: 4px; }
    .holo-desc { font-size: 11px; color: #94a3b8; line-height: 1.38; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .empty-holo {
      position: absolute; inset: 14px 36px; border-radius: 18px; border: 1.5px dashed rgba(var(--accent-rgb), 0.44);
      background: rgba(8, 14, 28, 0.72); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 18px;
    }
    .rail-beam { width: min(640px, 84vw); height: 3px; border-radius: 999px; margin: 2px auto 10px; background: linear-gradient(90deg, transparent, var(--accent), #fff, var(--accent), transparent); box-shadow: 0 0 22px var(--accent); }
    .dots-bar { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; max-width: 560px; margin-bottom: 10px; }
    .dot { width: 7px; height: 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); cursor: pointer; border: none; padding: 0; }
    .dot.active { width: 22px; background: var(--accent); box-shadow: 0 0 10px var(--accent); }
    .eq-bars { display: flex; align-items: flex-end; gap: 3px; height: 14px; margin-bottom: 10px; opacity: 0.72; }
    .eq-bar { width: 3px; border-radius: 2px; background: var(--accent); animation: eqBounce 1.1s ease-in-out infinite alternate; }
    @keyframes eqBounce { 0% { height: 3px; opacity: 0.42; } 100% { height: 14px; opacity: 1; } }
    .fab-actions-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: center; }

    .green-flash { position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; opacity: 0; background: radial-gradient(circle, rgba(0, 255, 136, 0.58) 0%, rgba(0, 255, 136, 0.12) 55%, rgba(4, 6, 10, 0.88) 100%); transition: opacity 0.22s ease; }
    .green-flash.show { opacity: 1; }
    .ev-sync-curtain {
      position: fixed; inset: 0; z-index: 95; background: rgba(4, 7, 15, 0.94);
      display: flex; align-items: flex-end; justify-content: center; padding-bottom: 34px;
      opacity: 0; pointer-events: none; transition: opacity 0.34s ease;
    }
    .ev-sync-curtain.show { opacity: 1; pointer-events: auto; }
    .ev-sync-pill {
      display: flex; align-items: center; gap: 12px; padding: 10px 18px; border-radius: 999px;
      background: rgba(8, 13, 25, 0.92); border: 1px solid rgba(var(--a-rgb), 0.55);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(var(--a-rgb), 0.22);
      color: #eef6ff; font: 600 12.5px/1.2 "Inter", system-ui, sans-serif;
    }
    .ev-sync-track { width: 150px; height: 5px; border-radius: 999px; background: rgba(255,255,255,0.12); overflow: hidden; }
    .ev-sync-fill { width: 0%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--a), var(--s)); transition: width 0.22s ease; }

    /* Frosted Media Vault & First-Run Setup Modal (.pl-modal) */
    .pl-backdrop { position: fixed; inset: 0; z-index: 2147483646; background: rgba(3, 6, 14, 0.62); display: none; align-items: center; justify-content: center; padding: 24px; opacity: 0; transition: opacity 0.30s var(--ease-out); pointer-events: auto; }
    .pl-backdrop.mounted { display: flex; }
    .pl-backdrop.open { opacity: 1; }
    .pl-modal {
      width: min(680px, 94vw); max-height: 88vh; overflow-y: auto; padding: 24px 26px 22px; border-radius: 24px;
      background: linear-gradient(155deg, rgba(12, 16, 28, 0.88), rgba(7, 10, 20, 0.94));
      backdrop-filter: blur(22px) saturate(145%); -webkit-backdrop-filter: blur(22px) saturate(145%);
      border: 1px solid rgba(var(--accent-rgb), 0.34); box-shadow: 0 28px 80px rgba(0, 0, 0, 0.78), 0 0 42px rgba(var(--accent-rgb), 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.16);
      color: #f8fafc; transform: translateY(18px) scale(0.96); opacity: 0; transition: transform 0.34s var(--ease-out), opacity 0.30s var(--ease-out);
      display: flex; flex-direction: column; gap: 12px;
    }
    .pl-backdrop.open .pl-modal { transform: translateY(0) scale(1); opacity: 1; }
    .pl-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 12px; }
    .pl-kicker { font-size: 10.5px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); margin-bottom: 4px; }
    .pl-title { font-size: 20px; font-weight: 800; color: #fff; }
    .pl-sub { font-size: 12px; color: #94a3b8; margin-top: 3px; }
    .setup-banner { display: none; padding: 10px 14px; border-radius: 12px; background: rgba(var(--accent-rgb), 0.12); border: 1px solid rgba(var(--accent-rgb), 0.45); font-size: 12px; color: #bae6fd; line-height: 1.5; }
    .setup-banner.show { display: block; }
    .pl-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .pl-tab { appearance: none; padding: 8px 14px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.05); color: #94a3b8; font-family: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
    .pl-tab.active { background: var(--accent); border-color: var(--accent); color: #030712; }
    .pl-pane { display: none; flex-direction: column; gap: 10px; }
    .pl-pane.active { display: flex; }
    .pl-dropzone { border: 1.5px dashed rgba(var(--accent-rgb), 0.52); background: rgba(var(--accent-rgb), 0.06); border-radius: 16px; padding: 16px; text-align: center; cursor: pointer; }
    .pl-dropzone:hover, .pl-dropzone.drag { border-color: var(--accent); background: rgba(var(--accent-rgb), 0.16); }
    .pl-drop-title { font-size: 13px; font-weight: 700; color: #fff; margin-bottom: 4px; }
    .pl-drop-sub { font-size: 11px; color: #94a3b8; }
    .pl-list { display: flex; flex-direction: column; gap: 8px; max-height: 220px; overflow-y: auto; }
    .pl-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.10); }
    .pl-item.active { border-color: rgba(var(--accent-rgb), 0.72); background: rgba(var(--accent-rgb), 0.12); }
    .pl-name { font-size: 12.5px; font-weight: 600; color: #f8fafc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pl-size { font-size: 10.5px; color: #94a3b8; margin-top: 2px; }
    .pl-actions { display: flex; gap: 6px; flex-shrink: 0; }
    .pl-btn { appearance: none; padding: 6px 10px; border-radius: 8px; background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.16); color: #f8fafc; font-family: inherit; font-size: 11px; font-weight: 600; cursor: pointer; }
    .pl-btn:hover { background: rgba(var(--accent-rgb), 0.24); border-color: var(--accent); }
    .pl-btn.del:hover { background: rgba(239, 68, 68, 0.24); border-color: #f87171; color: #fecaca; }
    .pl-profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .pl-field { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cbd5e1; }
    .pl-field input { padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(3, 6, 14, 0.86); color: #fff; font-family: inherit; font-size: 12px; }
    .pl-footer { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 12px; }
    /* =========================================================================
       CLEAN MODE: ZERO-LAG 60FPS SMOKED-GLASS LOADING + WILD KINETIC INTRO + ONBOARDING
       ========================================================================= */
    .ci-overlay {
      position: fixed; inset: 0; z-index: 2147483647;
      display: none; align-items: center; justify-content: center;
      overflow: hidden; pointer-events: auto; cursor: pointer;
      opacity: 0;
      background: radial-gradient(circle at 50% 44%, rgba(10, 16, 30, 0.94) 0%, rgba(4, 6, 13, 0.97) 68%, rgba(2, 3, 8, 0.99) 100%);
      will-change: opacity;
      transition: opacity 0.36s ease;
    }
    .ci-overlay.mounted { display: flex; }
    .ci-overlay.open { opacity: 1; }
    .ci-overlay.leaving { opacity: 0; transition: opacity 0.48s ease; }
    .ci-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }

    /* Phase 1: Sleek Pre-Loading Bar */
    .ci-loader {
      position: relative; z-index: 4;
      display: none; flex-direction: column; align-items: center; gap: 14px;
      padding: 28px 38px; border-radius: 22px; width: min(400px, 88vw);
      background: rgba(10, 15, 28, 0.86);
      border: 1px solid rgba(var(--accent-rgb), 0.32);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
      text-align: center;
    }
    .ci-loader.show { display: flex; }
    .ci-load-ring {
      width: 48px; height: 48px; border-radius: 50%;
      border: 2.5px solid rgba(var(--accent-rgb), 0.18);
      border-top-color: var(--accent); border-right-color: #fff;
      animation: spinSlow 0.85s linear infinite;
    }
    .ci-load-title { font-size: 13px; font-weight: 800; letter-spacing: 0.22em; color: #e0faff; text-transform: uppercase; }
    .ci-load-track { width: 100%; height: 5px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); overflow: hidden; }
    .ci-load-fill { width: 0%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent), #fff); transition: width 0.14s linear; }
    .ci-load-pct { font-size: 11px; font-weight: 700; color: #94a3b8; letter-spacing: 0.12em; }

    /* Phase 3: Zero-Lag Welcome Reveal (Pure GPU transform + opacity, ZERO filter:blur animation!) */
    .ci-welcome {
      position: relative; z-index: 4;
      display: none; flex-direction: column; align-items: center; text-align: center;
      padding: 36px 48px 32px; border-radius: 28px; max-width: min(820px, 92vw);
      background: linear-gradient(155deg, rgba(14, 22, 40, 0.78), rgba(6, 10, 20, 0.90));
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 30px 80px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.16);
      opacity: 0; transform: scale(0.86) translateY(18px);
      transition: transform 0.52s cubic-bezier(0.16, 1.2, 0.3, 1), opacity 0.36s ease;
    }
    .ci-welcome.mounted { display: flex; }
    .ci-welcome.show { opacity: 1; transform: scale(1) translateY(0); }
    .ci-kicker {
      font-size: clamp(12px, 1.6vw, 15px); font-weight: 800; letter-spacing: 0.30em;
      text-transform: uppercase; color: var(--accent); margin-bottom: 12px;
    }
    .ci-title {
      display: flex; justify-content: center; flex-wrap: nowrap;
      font-size: clamp(40px, 7.2vw, 82px); font-weight: 900; line-height: 1.04;
      letter-spacing: 0.14em; color: #ffffff; margin-bottom: 14px;
    }
    .ci-ch {
      display: inline-block; will-change: transform, opacity;
      opacity: 0; transform: translate3d(var(--sx, 0px), var(--sy, 0px), 0) rotate(var(--sr, 0deg)) scale(var(--ss, 1.6));
    }
    .ci-welcome.show .ci-ch {
      animation: ciChSnap 0.68s cubic-bezier(0.16, 1.24, 0.3, 1) var(--del, 0s) forwards;
    }
    @keyframes ciChSnap {
      0%   { opacity: 0; transform: translate3d(var(--sx, 0px), var(--sy, 0px), 0) rotate(var(--sr, 0deg)) scale(var(--ss, 1.6)); }
      100% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
    }
    .ci-beam {
      width: min(400px, 68vw); height: 2px; border-radius: 999px; margin-bottom: 14px;
      background: linear-gradient(90deg, transparent, var(--accent), #fff, var(--accent), transparent);
      transform: scaleX(0); opacity: 0;
      transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.28s, opacity 0.32s ease 0.28s;
    }
    .ci-welcome.show .ci-beam { transform: scaleX(1); opacity: 1; }
    .ci-sub { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .ci-pill {
      padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.12em;
      background: rgba(var(--accent-rgb), 0.14); border: 1px solid rgba(var(--accent-rgb), 0.38); color: #e0faff;
    }
    .ci-hint {
      position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 5;
      font-size: 11.5px; color: rgba(203, 213, 225, 0.68);
      padding: 6px 14px; border-radius: 999px;
      background: rgba(6, 10, 20, 0.62); border: 1px solid rgba(255, 255, 255, 0.10);
      pointer-events: none;
    }

    /* First-Run Onboarding Setup Card */
    .ci-onboard {
      position: relative; z-index: 6; cursor: default;
      display: none; flex-direction: column; gap: 14px;
      width: min(480px, 92vw); padding: 26px 28px 24px; border-radius: 24px;
      background: linear-gradient(155deg, rgba(12, 18, 34, 0.94), rgba(6, 10, 20, 0.98));
      border: 1px solid rgba(var(--accent-rgb), 0.42);
      box-shadow: 0 32px 84px rgba(0, 0, 0, 0.78);
      color: #f8fafc;
    }
    .ci-onboard.show { display: flex; }
    .ci-ob-kicker { font-size: 10.5px; font-weight: 800; letter-spacing: 0.2em; color: var(--accent); text-transform: uppercase; }
    .ci-ob-title { font-size: 20px; font-weight: 800; color: #fff; margin-top: 2px; }
    .ci-ob-sub { font-size: 12px; color: #94a3b8; line-height: 1.5; }
    .ci-ob-field { display: flex; flex-direction: column; gap: 6px; }
    .ci-ob-field label { font-size: 11.5px; font-weight: 700; color: #cbd5e1; }
    .ci-ob-input {
      padding: 10px 12px; border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(4, 7, 15, 0.85);
      color: #fff; font-family: inherit; font-size: 13px; outline: none;
    }
    .ci-ob-input:focus { border-color: var(--accent); }
    .ci-ob-modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .ci-ob-mode {
      appearance: none; padding: 9px 8px; border-radius: 11px;
      border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(15, 23, 42, 0.85);
      color: #cbd5e1; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    .ci-ob-mode.active { background: rgba(var(--accent-rgb), 0.22); border-color: var(--accent); color: #e0faff; }
    .ci-ob-guide {
      padding: 11px 13px; border-radius: 12px;
      background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.09);
      font-size: 11.5px; color: #cbd5e1; line-height: 1.6;
    }
    .ci-ob-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
    .ci-ob-btn {
      appearance: none; padding: 10px 18px; border-radius: 12px; font-family: inherit;
      font-size: 12.5px; font-weight: 700; cursor: pointer;
      border: 1px solid rgba(var(--accent-rgb), 0.65);
      background: linear-gradient(135deg, rgba(var(--accent-rgb), 0.28), rgba(59, 130, 246, 0.28));
      color: #fff;
    }
    .ci-ob-btn:hover { background: var(--accent); color: #040712; }
    .ci-ob-btn.ghost { background: transparent; border-color: rgba(255, 255, 255, 0.18); color: #cbd5e1; }
    .ci-ob-btn.ghost:hover { border-color: #fff; color: #fff; background: rgba(255, 255, 255, 0.08); }
  `;

  // Floating Dock
  const evFabLabel = el("span", { text: "E.V. HUD" });
  const evFab = el("button", { type: "button", class: "ev-fab", title: "Mở E.V. Stark Fabricator (Alt + E)" }, [el("span", { class: "ev-fab-dot" }), evFabLabel]);
  const evMediaFab = el("button", { type: "button", class: "ev-media-fab", text: "⚙", title: "Kho Media & Thiết lập Intro" });
  const evFabDock = el("div", { class: "ev-fab-dock" + (SITE.id === "chatgpt" ? " site-chatgpt" : "") }, [evMediaFab, evFab]);

  // Stark Tech Perimeter Layer
  const techTelemetry = el("div", { class: "tech-telemetry", text: `E.V. OS v11.2 // ${SITE.name} // ${state.ownerName}` });
  const techLayer = el("div", { class: "tech-layer" }, [
    el("div", { class: "tech-grid" }), el("div", { class: "tech-vignette" }), el("div", { class: "tech-scan" }),
    el("div", { class: "tech-radar" }), el("div", { class: "tech-radar-2" }),
    el("div", { class: "corner c-tl" }), el("div", { class: "corner c-tr" }), el("div", { class: "corner c-bl" }), el("div", { class: "corner c-br" }),
    techTelemetry
  ]);

  // Top Bar & Animated Settings Dropdown
  const evTopStatusText = el("span", { text: `E.V. CORE // ${SITE.name}` });
  const btnMenuToggle = el("button", { type: "button", class: "mini-btn", text: "⚙ Cài đặt E.V." });
  const btnCloseHud = el("button", { type: "button", class: "mini-btn", text: "✕", title: "Đóng (Esc)" });

  const btnReplayIntro = el("button", { type: "button", class: "set-btn primary", text: "▶ Phát lại Intro" });
  const btnManageMedia = el("button", { type: "button", class: "set-btn", text: "🎬 Video Intro & Nền (0)" });
  const btnReverify = el("button", { type: "button", class: "set-btn", text: "↻ Chạy xác minh" });
  const btnReonboard = el("button", { type: "button", class: "set-btn", text: "👤 Đổi tên & Thiết lập" });
  const btnSpeed = el("button", { type: "button", class: "set-btn", text: "⚡ Tốc độ nền: " + state.speed + "×" });
  const btnToggleBg = el("button", { type: "button", class: "set-btn", text: "⏹ Tắt nền hiện tại" });
  const btnSound = el("button", { type: "button", class: "set-btn set-toggle", text: "Âm thanh hiệu ứng" });
  const btnAutoIntro = el("button", { type: "button", class: "set-btn set-toggle", text: "Tự phát Video Intro" });
  const btnCleanIntro = el("button", { type: "button", class: "set-btn set-toggle", text: "Chào mừng kính đen" });
  const btnDisclaimer = el("button", { type: "button", class: "set-btn set-toggle", text: "Ẩn dòng nhắc AI" });
  const btnOptGlass = el("button", { type: "button", class: "set-btn set-toggle", text: "Kính trong suốt UI" });
  const btnOptBorders = el("button", { type: "button", class: "set-btn set-toggle", text: "Viền sáng theo nền" });
  const btnOptSeam = el("button", { type: "button", class: "set-btn set-toggle", text: "Vạch sáng thanh bên" });
  const btnOptCodeGlass = el("button", { type: "button", class: "set-btn set-toggle", text: "Kính mờ khung Code" });
  const btnOptSweeper = el("button", { type: "button", class: "set-btn set-toggle", text: "Làm trong nút tối" });
  const btnOptDockEffect = el("button", { type: "button", class: "set-btn set-toggle", text: "Hiệu ứng bám khung chat" });
  const btnOptAll = el("button", { type: "button", class: "set-mini-all", text: "Bật / Tắt hết" });
  const btnSetOpenHub = el("button", { type: "button", class: "set-btn hub-entry", text: "🌐 Mở kho 30+ nền (Web Hub)" });

  const dimVal = el("span", { text: state.dim + "%" });
  const dimSlider = el("input", { type: "range", min: "0", max: "80", value: String(state.dim) });
  const bgBlurVal = el("span", { text: state.bgBlur + "px" });
  const bgBlurSlider = el("input", { type: "range", min: "0", max: "18", value: String(state.bgBlur) });
  const glassAlphaVal = el("span", { text: state.glassAlpha + "%" });
  const glassAlphaSlider = el("input", { type: "range", min: "0", max: "100", value: String(state.glassAlpha) });
  const glassBlurVal = el("span", { text: state.glassBlur + "px" });
  const glassBlurSlider = el("input", { type: "range", min: "0", max: "24", value: String(state.glassBlur) });
  const sidebarBlurVal = el("span", { text: state.sidebarBlur + "px" });
  const sidebarBlurSlider = el("input", { type: "range", min: "0", max: "32", value: String(state.sidebarBlur) });
  const setVolVal = el("span", { text: state.introVol + "%" });
  const setVolSlider = el("input", { type: "range", min: "0", max: "100", value: String(state.introVol) });

  const btnHudClean = el("button", { type: "button", class: "set-btn" + (state.hudMode === "clean" ? " on" : ""), text: "Clean" });
  const btnHudEv = el("button", { type: "button", class: "set-btn" + (state.hudMode === "ev" ? " on" : ""), text: "E.V." });
  const btnHudJarvis = el("button", { type: "button", class: "set-btn" + (state.hudMode === "jarvis" ? " on" : ""), text: "J.A.R.V.I.S." });
  const settingsPop = el("div", { class: "settings-pop" }, [
    el("div", { class: "set-head" }, [el("span", { text: "1. Chế độ giao diện" })]),
    el("div", { class: "set-grid", style: "grid-template-columns:repeat(3,1fr);" }, [btnHudClean, btnHudEv, btnHudJarvis]),
    el("div", { class: "set-sep" }),
    el("div", { class: "set-head" }, [el("span", { text: "2. Thao tác nhanh" })]),
    el("div", { class: "set-grid" }, [btnReplayIntro, btnManageMedia, btnReverify, btnReonboard, btnSpeed, btnToggleBg, btnSetOpenHub]),
    el("div", { class: "set-sep" }),
    el("div", { class: "set-head" }, [el("span", { text: "3. Bật / Tắt hiệu ứng" }), btnOptAll]),
    el("div", { class: "set-grid" }, [btnOptGlass, btnOptBorders, btnOptSeam, btnOptCodeGlass, btnOptSweeper, btnOptDockEffect, btnDisclaimer, btnSound, btnAutoIntro, btnCleanIntro]),
    el("div", { class: "set-sep" }),
    el("div", { class: "set-head" }, [el("span", { text: "4. Thanh trượt tinh chỉnh" })]),
    el("div", { class: "set-row" }, [el("span", { text: "Làm tối nền" }), dimSlider, dimVal]),
    el("div", { class: "set-row" }, [el("span", { text: "Làm mờ nền (Blur)" }), bgBlurSlider, bgBlurVal]),
    el("div", { class: "set-row" }, [el("span", { text: "Độ đục kính UI" }), glassAlphaSlider, glassAlphaVal]),
    el("div", { class: "set-row" }, [el("span", { text: "Độ mờ kính UI" }), glassBlurSlider, glassBlurVal]),
    el("div", { class: "set-row" }, [el("span", { text: "Làm mờ thanh bên" }), sidebarBlurSlider, sidebarBlurVal]),
    el("div", { class: "set-row" }, [el("span", { text: "Âm lượng Intro" }), setVolSlider, setVolVal])
  ]);
  const hudTop = el("div", { class: "hud-top" }, [
    el("div", { class: "hud-status" }, [el("span", { class: "hud-status-dot" }), evTopStatusText]),
    el("div", { class: "top-right" }, [btnMenuToggle, btnCloseHud, settingsPop])
  ]);

  // Single <video> Intro + Freeze-Frame Outro
  const introVideo = el("video", { playsinline: "" });
  introVideo.muted = true;
  introVideo.volume = 0;
  introVideo.addEventListener("play", () => {
    if (state.stage !== "video" || state.videoFading) {
      try { introVideo.pause(); introVideo.muted = true; introVideo.volume = 0; } catch {}
    }
  });
  const btnVolDown = el("button", { type: "button", class: "vol-step-btn", text: "−", title: "Giảm âm lượng (↓)" });
  const volSlider = el("input", { type: "range", class: "vol-slider", min: "0", max: "100", value: String(state.introVol) });
  const volPctLabel = el("span", { class: "vol-pct", text: state.introVol + "%" });
  const btnVolUp = el("button", { type: "button", class: "vol-step-btn", text: "+", title: "Tăng âm lượng (↑)" });
  const btnMuteVideo = el("button", { type: "button", class: "mini-btn", text: state.introVol === 0 ? "🔇 Tắt" : "🔊 Bật" });
  const btnSkipVideo = el("button", { type: "button", class: "mini-btn", text: "Bỏ qua →" });
  const introScrim = el("div", { class: "intro-scrim" });
  const introVideoWrap = el("div", { class: "intro-wrap" }, [
    introVideo, introScrim,
    el("div", { class: "video-controls" }, [el("div", { class: "vol-pill" }, [btnVolDown, volSlider, volPctLabel, btnVolUp]), btnMuteVideo, btnSkipVideo])
  ]);

  // Screen 1: Pre-Intro Loading
  const prePct = el("span", { class: "pre-pct", text: "0%" });
  const preSub = el("p", { class: "sub", text: "ĐANG NẠP LUỒNG INTRO & ĐỒNG BỘ ÂM THANH STARK..." });
  const preSegBar = el("div", { class: "pre-seg-bar" });
  const preSegs = Array.from({ length: 20 }, () => { const s = el("span", { class: "pre-seg" }); preSegBar.appendChild(s); return s; });
  const preEq = el("div", { class: "eq-bars" }, Array.from({ length: 16 }, (_, i) => el("span", { class: "eq-bar", style: `animation-delay:${(i * 0.07).toFixed(2)}s` })));
  const preLogs = el("div", { class: "term-box" });
  const btnLaunchIntro = el("button", { type: "button", class: "hud-btn pre-launch-btn", text: "▶ PHÁT INTRO CÓ TIẾNG" });
  let preTitle, bootCoreEl, bootTitleEl;
  const btnSkipPreload = el("button", { type: "button", class: "mini-btn", text: "Vào thẳng E.V. →" });
  const sPreload = el("section", { id: "ev-stage-preload", class: "screen" }, [
    el("div", { class: "pre-core-wrap" }, [el("div", { class: "pre-ring r1" }), el("div", { class: "pre-ring r2" }), el("div", { class: "pre-ring r3" }), el("div", { class: "pre-core" }, [prePct, el("span", { class: "pre-tag", text: "E.V. LOAD" })])]),
    el("div", { class: "eyebrow", text: "STARK INDUSTRIES // INTRO STREAM LOADER" }),
    (preTitle = el("h1", { class: "title", text: "KHỞI TẠO INTRO E.V." })),
    preSub, preSegBar, preEq, preLogs,
    el("div", { class: "pre-cta-wrap" }, [btnLaunchIntro, btnSkipPreload])
  ]);

  // Screen 2: Boot Activation (Over Freeze-Frame Outro)
  const bootBar = el("div", { class: "boot-bar" });
  const bootSub = el("p", { class: "sub", text: "ĐANG KHỞI TẠO HỆ ĐIỀU HÀNH E.V. (ENHANCED VISION)..." });
  const bootLogs = el("div", { class: "term-box" });
  const sBoot = el("section", { id: "ev-stage-boot", class: "screen" }, [
    el("div", { class: "boot-orb" }, [el("div", { class: "boot-ring-1" }), el("div", { class: "boot-ring-2" }), (bootCoreEl = el("div", { class: "boot-core", text: "E.V." }))]),
    el("div", { class: "eyebrow", text: "STARK INDUSTRIES // NEURAL BOOT" }),
    (bootTitleEl = el("h2", { class: "title", text: "KÍCH HOẠT HỆ THỐNG E.V." })),
    bootSub, el("div", { class: "boot-bar-wrap" }, [bootBar]), bootLogs
  ]);

  // Screen 3: Access Request
  const webShooterSvg = svgEl("svg", { width: 56, height: 56, viewBox: "0 0 100 100", fill: "none" }, [
    svgEl("rect", { x: 24, y: 32, width: 10, height: 34, rx: 3, stroke: "var(--accent)", "stroke-width": 2.2 }),
    svgEl("rect", { x: 66, y: 32, width: 10, height: 34, rx: 3, stroke: "var(--accent)", "stroke-width": 2.2 }),
    svgEl("polygon", { points: "50,14 60,26 58,74 50,82 42,74 40,26", stroke: "#fff", "stroke-width": 2.2 }),
    svgEl("rect", { x: 46, y: 8, width: 8, height: 8, rx: 1.5, fill: "var(--accent)" }),
    svgEl("circle", { cx: 50, cy: 48, r: 8, stroke: "var(--accent)", "stroke-width": 2 }),
    svgEl("circle", { cx: 50, cy: 48, r: 3, fill: "var(--accent-2)" })
  ]);
  const accessLogs = el("div", { class: "term-box" });
  const btnGrant = el("button", { type: "button", class: "hud-btn", text: "CẤP QUYỀN TRUY CẬP" });
  const sAccess = el("section", { id: "ev-stage-access", class: "screen" }, [
    el("div", { class: "emblem" }, [webShooterSvg]),
    el("div", { class: "eyebrow", text: "E.V. NEURAL INTERFACE // MK-IV" }),
    el("h1", { class: "title", text: "YÊU CẦU QUYỀN TRUY CẬP" }),
    el("p", { class: "sub", text: `WEB-SHOOTER TELEMETRY LINK — ${SITE.name} WEB PC` }),
    accessLogs, btnGrant
  ]);

  // Screen 4: Biometric Verify (FaceID + Fingerprint)
  const bioTitle = el("h2", { class: "title", text: "XÁC MINH DANH TÍNH" });
  const bioSub = el("p", { class: "sub", text: "QUÉT FACE ID & VÂN TAY SINH TRẮC HỌC..." });
  const faceDots = [[50, 22], [35, 30], [65, 30], [28, 46], [72, 46], [39, 43], [61, 43], [50, 52], [36, 66], [64, 66], [50, 72], [50, 82]].map(([cx, cy], idx) => svgEl("circle", { class: "mesh-dot", cx, cy, r: 1.7, fill: "currentColor", style: `animation-delay:${(idx * 0.11).toFixed(2)}s` }));
  const faceWireSvg = svgEl("svg", { class: "face-svg", viewBox: "0 0 100 100", fill: "none", stroke: "currentColor", "stroke-width": 1.6 }, [
    svgEl("path", { d: "M50 15 C68 15, 76 30, 74 52 C72 72, 61 85, 50 87 C39 85, 28 72, 26 52 C24 30, 32 15, 50 15 Z", "stroke-opacity": "0.8" }),
    svgEl("path", { d: "M35 30 L50 22 L65 30 L72 46 L64 66 L50 72 L36 66 L28 46 Z", "stroke-opacity": "0.35", "stroke-dasharray": "2 2" }),
    svgEl("circle", { cx: 39, cy: 43, r: 6.2, "stroke-opacity": "0.9" }),
    svgEl("circle", { cx: 61, cy: 43, r: 6.2, "stroke-opacity": "0.9" }),
    svgEl("path", { d: "M50 40 L50 56 L45 59 M42 69 Q50 74 58 69", "stroke-linecap": "round", "stroke-opacity": "0.8" }),
    ...faceDots
  ]);
  const facePctEl = el("b", { text: "0%" });
  const faceCard = el("div", { class: "bio-card" }, [
    el("div", { class: "face-box" }, [el("span", { class: "fc c1" }), el("span", { class: "fc c2" }), el("span", { class: "fc c3" }), el("span", { class: "fc c4" }), faceWireSvg, el("div", { class: "face-laser" })]),
    el("div", { class: "bio-label-row" }, [el("span", { text: "FACE ID / VÕNG MẠC" }), facePctEl])
  ]);
  function makeFpSvg(cls) {
    return svgEl("svg", { class: cls, viewBox: "0 0 100 100", fill: "none", stroke: "currentColor", "stroke-width": 2.4, "stroke-linecap": "round" }, [
      svgEl("path", { d: "M22 52 C22 30, 34 18, 50 18 C66 18, 78 30, 78 52 C78 65, 75 76, 70 84" }),
      svgEl("path", { d: "M28 60 C27 36, 36 25, 50 25 C64 25, 71 36, 71 54 C71 67, 67 78, 61 86" }),
      svgEl("path", { d: "M35 68 C33 42, 40 32, 50 32 C60 32, 65 42, 64 58 C63 71, 58 80, 52 88" }),
      svgEl("path", { d: "M42 74 C40 48, 44 39, 50 39 C56 39, 58 49, 56 64 C55 74, 51 82, 44 88" }),
      svgEl("path", { d: "M49 52 C50 64, 48 74, 37 85" }),
      svgEl("path", { d: "M23 64 C24 72, 26 78, 30 83" })
    ]);
  }
  const fpLitSvg = makeFpSvg("fp-svg lit");
  const fpBeam = el("div", { class: "fp-beam" });
  const fpPctEl = el("b", { text: "0%" });
  const fpCard = el("div", { class: "bio-card" }, [
    el("div", { class: "fp-box" }, [makeFpSvg("fp-svg base"), fpLitSvg, fpBeam]),
    el("div", { class: "bio-label-row" }, [el("span", { text: "VÂN TAY SINH TRẮC" }), fpPctEl])
  ]);
  const bioStage = el("div", { class: "bio-stage" }, [faceCard, fpCard]);
  const bioPhaseChip = el("span", { text: "KHỞI ĐỘNG CẢM BIẾN..." });
  const bioPctLabel = el("b", { text: "0%" });
  const bioProgBar = el("div", { class: "bio-prog-bar" });
  const bioProgRow = el("div", { class: "bio-prog-row" }, [el("div", { class: "bio-prog-meta" }, [bioPhaseChip, bioPctLabel]), el("div", { class: "bio-prog-track" }, [bioProgBar])]);
  const verifyLogs = el("div", { class: "term-box bio-term" });
  const sVerify = el("section", { id: "ev-stage-verify", class: "screen bio-screen" }, [el("div", { class: "eyebrow", text: "BIOMETRIC AUTHENTICATION // STARK-ID v11.2" }), bioTitle, bioSub, bioStage, bioProgRow, verifyLogs]);

  // Screen 5: Spider-Man Mask Calibration (Full Multi-Path Web Mask + Glowing Lenses)
  const maskSvg = svgEl("svg", { class: "mask-svg", viewBox: "0 0 180 215", fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linejoin": "round" }, [
    svgEl("path", { d: "M90 12 C136 12, 162 48, 158 102 C154 150, 128 192, 90 202 C52 192, 26 150, 22 102 C18 48, 44 12, 90 12 Z", fill: "rgba(var(--accent-rgb), 0.08)", "stroke-width": 2.4 }),
    svgEl("path", { d: "M90 12 V202 M90 95 L26 62 M90 95 L154 62 M90 95 L22 112 M90 95 L158 112 M90 95 L42 158 M90 95 L138 158 M90 95 L60 22 M90 95 L120 22", "stroke-opacity": "0.34" }),
    svgEl("path", { d: "M42 52 Q90 36 138 52 M30 82 Q90 66 150 82 M32 132 Q90 122 148 132 M52 168 Q90 158 128 168", "stroke-opacity": "0.28" }),
    svgEl("path", { d: "M35 80 C44 74, 72 86, 80 105 C62 114, 38 106, 35 80 Z", fill: "rgba(255,255,255,0.16)", stroke: "#fff", "stroke-width": 2.4 }),
    svgEl("path", { d: "M145 80 C136 74, 108 86, 100 105 C118 114, 142 106, 145 80 Z", fill: "rgba(255,255,255,0.16)", stroke: "#fff", "stroke-width": 2.4 })
  ]);
  const maskFrame = el("div", { class: "mask-frame" }, [maskSvg]);
  const maskTitle = el("h2", { class: "title", text: "ĐỒNG BỘ MẶT NẠ E.V." });
  const maskBar = el("div", { class: "boot-bar" });
  const maskPctLabel = el("p", { class: "sub", text: "Hiệu chuẩn thấu kính HUD: 0%" });
  const sMask = el("section", { id: "ev-stage-mask", class: "screen" }, [el("div", { class: "eyebrow", text: "NANOTECH HELMET SYNC" }), maskFrame, maskTitle, maskPctLabel, el("div", { class: "boot-bar-wrap" }, [maskBar])]);

  // Screen 6: Stark Fabricator 3D (Strict 2-Step: Downloaded Themes ONLY + Web Hub Loader Bar)
  const btnOpenHub = el("button", { type: "button", class: "mini-btn", text: "🌐 Mở Web Hub" });
  const idInput = el("input", { type: "text", class: "hub-input", placeholder: "Dán Mã ID (SPIDER-2099) hoặc Mã Web Hub..." });
  const btnDownloadTheme = el("button", { type: "button", class: "mini-btn", text: "⬇ Tải nền" });
  const hubStatusEl = el("div", { class: "hub-status", text: "Chép Mã ID hoặc bấm ⚡ Gửi HUD trên Web Hub → chọn & kích hoạt tại đây." });
  const modeCounterVal = el("b", { text: "00 / 00" });
  const modeTitle = el("h2", { class: "title", text: "STARK FABRICATOR // KHO NỀN" });
  const modeHint = el("p", { class: "sub", text: "" });
  const btnPrevMode = el("button", { type: "button", class: "arrow-btn", text: "◀", title: "Nền trước (←)" });
  const btnNextMode = el("button", { type: "button", class: "arrow-btn", text: "▶", title: "Nền tiếp theo (→)" });
  const triStage = el("div", { class: "tri-stage" });
  const dotsBar = el("div", { class: "dots-bar" });
  const fabEq = el("div", { class: "eq-bars" }, Array.from({ length: 14 }, (_, i) => el("span", { class: "eq-bar", style: `animation-delay:${(i * 0.09).toFixed(2)}s` })));
  const btnApplyMode = el("button", { type: "button", class: "hud-btn", text: "▶ KÍCH HOẠT NỀN VÀO CHAT" });
  const btnDeleteCard = el("button", { type: "button", class: "hud-btn danger", text: "✕ Xóa nền" });
  const btnStopBg = el("button", { type: "button", class: "hud-btn danger", text: "⏹ Gỡ nền chạy" });
  const sMode = el("section", { id: "ev-stage-fabricator", class: "screen wide" }, [
    el("div", { class: "eyebrow", text: "STARK FABRICATOR // ZERO BLOAT 2-STEP LOADER" }),
    modeTitle,
    el("div", { class: "fab-hub-bar" }, [btnOpenHub, idInput, btnDownloadTheme]),
    hubStatusEl,
    el("div", { class: "suit-counter" }, [el("span", { text: "KHO NỀN ĐÃ TẢI" }), modeCounterVal]),
    modeHint,
    el("div", { class: "stage-wrap" }, [btnPrevMode, triStage, btnNextMode]),
    el("div", { class: "rail-beam" }),
    dotsBar,
    fabEq,
    el("div", { class: "fab-actions-row" }, [btnApplyMode, btnDeleteCard, btnStopBg])
  ]);

  // Frosted Media Vault & First-Run Setup Modal (3 Tabs: Intro, Background, Profile)
  const setupBanner = el("div", { class: "setup-banner", text: "⚡ Lần đầu kích hoạt! Hãy chọn Video Intro (.mp4/.webm), Video Nền hoặc chỉnh tên FaceID bên dưới, sau đó bấm \"▶ Chạy chuỗi E.V. ngay\" hoặc lưu để F5 tải lại." });
  const plTabBtns = [
    { id: "intro", label: "🎬 Video Intro" },
    { id: "bg", label: "🌌 Video Nền" },
    { id: "profile", label: "👤 Hồ sơ & Cài đặt" }
  ].map((t) => el("button", { type: "button", class: "pl-tab" + (t.id === "intro" ? " active" : ""), "data-pl-tab": t.id, text: t.label }));

  const introFileInput = el("input", { type: "file", accept: "video/mp4,video/webm,.mp4,.webm", multiple: "", style: "display:none" });
  const bgFileInput = el("input", { type: "file", accept: "video/mp4,video/webm,.mp4,.webm", style: "display:none" });
  const introDropzone = el("div", { class: "pl-dropzone" }, [el("div", { class: "pl-drop-title", text: "⬇ Kéo thả nhiều Video Intro (.mp4 / .webm) hoặc bấm chọn" }), el("div", { class: "pl-drop-sub", text: "Phát ngẫu nhiên khi F5 trang (IndexedDB tách riêng metadata — không ngốn RAM)" })]);
  const introListEl = el("div", { class: "pl-list" });
  const bgDropzone = el("div", { class: "pl-dropzone" }, [el("div", { class: "pl-drop-title", text: "⬇ Bấm chọn hoặc kéo thả Video Nền cá nhân (.mp4 / .webm)" }), el("div", { class: "pl-drop-sub", text: "Tự thu hồi ObjectURL & tạm dừng khi ẩn tab / mở HUD" })]);
  const bgListEl = el("div", { class: "pl-list" });

  const ownerNameIn = el("input", { type: "text", value: state.ownerName });
  const ownerDeviceIn = el("input", { type: "text", value: state.ownerDevice });
  const ownerLevelIn = el("input", { type: "text", value: state.ownerLevel });
  const btnModalAutoIntro = el("button", { type: "button", class: "set-btn primary", text: "Tự bật Intro khi F5: " + (state.autoIntro ? "Bật" : "Tắt") });

  const paneIntro = el("div", { class: "pl-pane active" }, [introDropzone, introListEl]);
  const paneBg = el("div", { class: "pl-pane" }, [bgDropzone, bgListEl]);
  const paneProfile = el("div", { class: "pl-pane" }, [
    el("div", { class: "pl-profile-grid" }, [
      el("label", { class: "pl-field" }, [el("span", { text: "Chủ sở hữu (FaceID)" }), ownerNameIn]),
      el("label", { class: "pl-field" }, [el("span", { text: "Thiết bị hiển thị" }), ownerDeviceIn]),
      el("label", { class: "pl-field" }, [el("span", { text: "Cấp độ truy cập" }), ownerLevelIn]),
      el("div", { class: "pl-field", style: "justify-content:flex-end;" }, [btnModalAutoIntro])
    ])
  ]);

  const btnPlRunNow = el("button", { type: "button", class: "mini-btn", text: "▶ Chạy chuỗi E.V. ngay" });
  const btnPlSaveClose = el("button", { type: "button", class: "mini-btn", text: "💾 Lưu (để F5 sau)" });
  const btnPlClose = el("button", { type: "button", class: "mini-btn", text: "✕ Đóng" });
  const plModal = el("div", { class: "pl-modal", role: "dialog", "aria-label": "Kho Media và Thiết lập E.V." }, [
    el("div", { class: "pl-head" }, [
      el("div", {}, [el("div", { class: "pl-kicker", text: "E.V. MEDIA VAULT & FIRST-RUN SETUP" }), el("div", { class: "pl-title", text: "🎬 Kho Media, Intro & Hồ Sơ" }), el("div", { class: "pl-sub", text: "Lưu cục bộ bằng IndexedDB riêng biệt từng máy — xả sạch 100% RAM khi dừng." })]),
      btnPlClose
    ]),
    setupBanner,
    el("div", { class: "pl-tabs" }, plTabBtns),
    paneIntro, paneBg, paneProfile,
    el("div", { class: "pl-footer" }, [btnPlRunNow, btnPlSaveClose])
  ]);
  const plBackdrop = el("div", { class: "pl-backdrop" }, [plModal, introFileInput, bgFileInput]);

  const evOverlay = el("div", { class: "overlay" }, [techLayer, hudTop, introVideoWrap, sPreload, sBoot, sAccess, sVerify, sMask, sMode]);
  const greenFlash = el("div", { class: "green-flash" });
  const syncLabel = el("span", { text: "Đang đồng bộ giao diện..." });
  const syncFill = el("div", { class: "ev-sync-fill" });
  const syncCurtain = el("div", { class: "ev-sync-curtain" }, [
    el("div", { class: "ev-sync-pill" }, [syncLabel, el("div", { class: "ev-sync-track" }, [syncFill])])
  ]);

  // =========================================================================
  // CLEAN MODE: ZERO-LAG 60FPS LOADING + 3.4S WILD FLYING CHAOS + WELCOME + ONBOARDING
  // =========================================================================
  const ciCanvas = el("canvas", { class: "ci-canvas" });
  const ciLoadRing = el("div", { class: "ci-load-ring" });
  const ciLoadTitle = el("div", { class: "ci-load-title", text: "ĐANG KHỞI TẠO N.E.X.U.S." });
  const ciLoadFill = el("div", { class: "ci-load-fill" });
  const ciLoadPct = el("div", { class: "ci-load-pct", text: "0%" });
  const ciLoader = el("div", { class: "ci-loader" }, [ciLoadRing, ciLoadTitle, el("div", { class: "ci-load-track" }, [ciLoadFill]), ciLoadPct]);

  const ciKicker = el("div", { class: "ci-kicker" });
  const ciTitle = el("div", { class: "ci-title" });
  const ciBeam = el("div", { class: "ci-beam" });
  const ciSub = el("div", { class: "ci-sub" });
  const ciWelcome = el("div", { class: "ci-welcome" }, [ciKicker, ciTitle, ciBeam, ciSub]);

  // First-Run Onboarding Card
  const obNameIn = el("input", { type: "text", class: "ci-ob-input", placeholder: "USER", value: state.ownerName || "USER", maxlength: "28" });
  const obModeClean = el("button", { type: "button", class: "ci-ob-mode" + (state.hudMode === "clean" ? " active" : ""), text: "Clean" });
  const obModeEv = el("button", { type: "button", class: "ci-ob-mode" + (state.hudMode === "ev" ? " active" : ""), text: "E.V." });
  const obModeJarvis = el("button", { type: "button", class: "ci-ob-mode" + (state.hudMode === "jarvis" ? " active" : ""), text: "J.A.R.V.I.S." });
  let obSelectedMode = state.hudMode || "clean";
  const syncObModes = () => {
    obModeClean.classList.toggle("active", obSelectedMode === "clean");
    obModeEv.classList.toggle("active", obSelectedMode === "ev");
    obModeJarvis.classList.toggle("active", obSelectedMode === "jarvis");
  };
  obModeClean.addEventListener("click", (e) => { e.stopPropagation(); obSelectedMode = "clean"; syncObModes(); });
  obModeEv.addEventListener("click", (e) => { e.stopPropagation(); obSelectedMode = "ev"; syncObModes(); });
  obModeJarvis.addEventListener("click", (e) => { e.stopPropagation(); obSelectedMode = "jarvis"; syncObModes(); });

  const obSkipBtn = el("button", { type: "button", class: "ci-ob-btn ghost", text: "Để mặc định (USER)" });
  const obSaveBtn = el("button", { type: "button", class: "ci-ob-btn", text: "Lưu & Bắt đầu →" });
  const obGuide = el("div", { class: "ci-ob-guide" }, [
    el("div", { text: "• Nhấn Alt + E hoặc nút góc phải dưới để mở kho nền Stark Fabricator." }),
    el("div", { text: "• Bấm biểu tượng N.E.X.U.S. trên thanh tiện ích để đổi chế độ hoặc bật/tắt Intro." }),
    el("div", { text: "• Mọi cài đặt và biệt danh chỉ lưu cục bộ trên máy bạn, hoàn toàn riêng tư." })
  ]);
  const ciOnboard = el("div", { class: "ci-onboard" }, [
    el("div", {}, [
      el("div", { class: "ci-ob-kicker", text: "N.E.X.U.S. // THIẾT LẬP LẦN ĐẦU" }),
      el("div", { class: "ci-ob-title", text: "Chào mừng bạn đến với N.E.X.U.S." }),
      el("div", { class: "ci-ob-sub", text: "Đặt biệt danh hiển thị (mặc định là USER) và chọn giao diện ưa thích. Bạn có thể đổi lại bất kỳ lúc nào." })
    ]),
    el("div", { class: "ci-ob-field" }, [el("label", { text: "Tên / Biệt danh hiển thị khi chào mừng" }), obNameIn]),
    el("div", { class: "ci-ob-field" }, [
      el("label", { text: "Chế độ giao diện mặc định" }),
      el("div", { class: "ci-ob-modes" }, [obModeClean, obModeEv, obModeJarvis])
    ]),
    obGuide,
    el("div", { class: "ci-ob-actions" }, [obSkipBtn, obSaveBtn])
  ]);
  ciOnboard.addEventListener("click", (e) => e.stopPropagation());

  const ciHint = el("div", { class: "ci-hint", text: "Nhấn bất kỳ đâu hoặc Esc để bỏ qua" });
  const cleanIntroOverlay = el("div", { id: "ev-clean-intro", class: "ci-overlay" }, [ciCanvas, ciLoader, ciWelcome, ciOnboard, ciHint]);

  let ciActive = false;
  let ciMode = "idle"; // idle | intro | onboard
  let ciRaf = 0;
  let ciTimers = [];

  function clearCleanIntroTimers() {
    ciTimers.forEach((t) => clearTimeout(t));
    ciTimers = [];
    if (ciRaf) { cancelAnimationFrame(ciRaf); ciRaf = 0; }
  }

  function closeCleanWelcomeIntro() {
    if (!ciActive) return;
    ciActive = false;
    ciMode = "idle";
    clearCleanIntroTimers();
    cleanIntroOverlay.classList.add("leaving");
    ciTimers.push(setTimeout(() => {
      cleanIntroOverlay.classList.remove("open", "leaving", "mounted");
      ciLoader.classList.remove("show");
      ciWelcome.classList.remove("show", "mounted");
      ciOnboard.classList.remove("show");
      const ctx = ciCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, ciCanvas.width, ciCanvas.height);
    }, 480));
  }

  function startCleanWildCanvas(durationChaosMs) {
    const ctx = ciCanvas.getContext("2d");
    if (!ctx) return;
    const dpr = 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ciCanvas.width = Math.max(1, Math.floor(w * dpr));
    ciCanvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const accentRgb = (getComputedStyle(host).getPropertyValue("--accent-rgb") || "0, 229, 255").trim() || "0, 229, 255";
    const glyphs = ["N", "E", "X", "U", "S", "✦", "◇", "+", "AI", "01", "★", "△"];
    const flyers = Array.from({ length: 28 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 4.2 + Math.random() * 8.5;
      return {
        x: Math.random() * w, y: Math.random() * h,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.14,
        size: 13 + Math.random() * 20,
        kind: i < 20 ? "glyph" : i < 32 ? "shard" : "orb",
        glyph: glyphs[i % glyphs.length],
        cyan: i % 3 !== 0, alpha: 0.45 + Math.random() * 0.5
      };
    });
    let shockR = 0, shockA = 0;
    const startTs = performance.now();

    function tick(now) {
      if (!ciActive) return;
      const elapsed = now - startTs;
      const collapsing = elapsed > durationChaosMs - 520 && elapsed < durationChaosMs + 120;
      const burst = elapsed >= durationChaosMs;
      if (burst && shockA === 0 && shockR === 0) { shockA = 0.95; shockR = 16; }

      ctx.clearRect(0, 0, w, h);
      for (const f of flyers) {
        if (collapsing) {
          const dx = w * 0.5 - f.x, dy = h * 0.5 - f.y;
          f.vx = f.vx * 0.84 + dx * 0.045 - dy * 0.022;
          f.vy = f.vy * 0.84 + dy * 0.045 + dx * 0.022;
        } else if (burst) {
          const dx = f.x - w * 0.5, dy = f.y - h * 0.5, d = Math.hypot(dx, dy) || 1;
          f.vx = f.vx * 0.94 + (dx / d) * 0.55;
          f.vy = f.vy * 0.94 + (dy / d) * 0.55;
        } else {
          if (f.x < 10 || f.x > w - 10) f.vx *= -1;
          if (f.y < 10 || f.y > h - 10) f.vy *= -1;
        }
        f.x += f.vx; f.y += f.vy; f.rot += f.vrot;
        const a = burst ? Math.max(0.08, f.alpha * Math.max(0, 1 - (elapsed - durationChaosMs) / 1400)) : f.alpha;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
        if (f.kind === "glyph") {
          ctx.font = `900 ${Math.round(f.size)}px Inter, system-ui, sans-serif`;
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillStyle = f.cyan ? `rgba(${accentRgb}, ${a.toFixed(2)})` : `rgba(255, 255, 255, ${(a * 0.85).toFixed(2)})`;
          ctx.fillText(f.glyph, 0, 0);
        } else if (f.kind === "shard") {
          ctx.beginPath(); ctx.moveTo(0, -f.size * 0.65); ctx.lineTo(f.size * 0.55, f.size * 0.45); ctx.lineTo(-f.size * 0.6, f.size * 0.3); ctx.closePath();
          ctx.fillStyle = f.cyan ? `rgba(${accentRgb}, ${(a * 0.22).toFixed(2)})` : `rgba(255, 255, 255, ${(a * 0.14).toFixed(2)})`;
          ctx.strokeStyle = f.cyan ? `rgba(${accentRgb}, ${(a * 0.9).toFixed(2)})` : `rgba(255, 255, 255, ${(a * 0.55).toFixed(2)})`;
          ctx.lineWidth = 1.2; ctx.fill(); ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${accentRgb}, ${a.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(0, 0, f.size * 0.14, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      if (shockA > 0.01) {
        shockR += 26; shockA *= 0.90;
        ctx.strokeStyle = `rgba(${accentRgb}, ${shockA.toFixed(2)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, shockR, 0, Math.PI * 2); ctx.stroke();
      }
      ciRaf = requestAnimationFrame(tick);
    }
    ciRaf = requestAnimationFrame(tick);
  }

  function runLoaderBar(labelText, durationMs, onDone) {
    ciLoadTitle.textContent = labelText;
    ciLoadFill.style.width = "0%"; ciLoadPct.textContent = "0%";
    ciLoader.classList.add("show");
    const steps = 10, stepMs = Math.max(40, Math.floor(durationMs / steps));
    for (let i = 1; i <= steps; i++) {
      ciTimers.push(setTimeout(() => {
        if (!ciActive) return;
        const pct = Math.min(100, i * 10);
        ciLoadFill.style.width = pct + "%"; ciLoadPct.textContent = pct + "%";
        if (i === steps) {
          ciTimers.push(setTimeout(() => {
            if (!ciActive) return;
            ciLoader.classList.remove("show");
            onDone();
          }, 120));
        }
      }, i * stepMs));
    }
  }

  function populateWelcomeCard() {
    const userLabel = (state.ownerName || "USER").trim() || "USER";
    ciKicker.textContent = `CHÀO MỪNG TRỞ LẠI • ${userLabel.toUpperCase()}`;
    while (ciTitle.firstChild) ciTitle.removeChild(ciTitle.firstChild);
    const brand = "N.E.X.U.S.";
    Array.from(brand).forEach((ch, idx) => {
      const sp = el("span", { class: "ci-ch", text: ch });
      const ang = (Math.PI * 2 * idx) / brand.length + (Math.random() - 0.5);
      sp.style.setProperty("--sx", Math.round(Math.cos(ang) * 260) + "px");
      sp.style.setProperty("--sy", Math.round(Math.sin(ang) * 180) + "px");
      sp.style.setProperty("--sr", Math.round((Math.random() - 0.5) * 140) + "deg");
      sp.style.setProperty("--ss", (1.4 + Math.random() * 0.8).toFixed(2));
      sp.style.setProperty("--del", (idx * 0.035).toFixed(3) + "s");
      ciTitle.appendChild(sp);
    });
    while (ciSub.firstChild) ciSub.removeChild(ciSub.firstChild);
    ["CLEAN GLASS MODE", SITE.name + " • READY", "v" + SCRIPT_VERSION].forEach((txt) => ciSub.appendChild(el("span", { class: "ci-pill", text: txt })));
  }

  function playCleanWelcomeIntro() {
    clearCleanIntroTimers();
    ciActive = true; ciMode = "intro";
    ciOnboard.classList.remove("show"); ciWelcome.classList.remove("show", "mounted");
    ciHint.style.display = "";
    cleanIntroOverlay.classList.remove("open", "leaving"); cleanIntroOverlay.classList.add("mounted");
    const userLabel = (state.ownerName || "USER").trim() || "USER";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!ciActive) return;
      cleanIntroOverlay.classList.add("open");
      runLoaderBar(`ĐANG TẢI N.E.X.U.S. // ${userLabel.toUpperCase()}`, 950, () => {
        if (!ciActive) return;
        const chaosMs = 3400;
        startCleanWildCanvas(chaosMs);
        if (state.sound) tone(560, 0.09, "sine", 0.022, 820);
        ciTimers.push(setTimeout(() => {
          if (!ciActive) return;
          populateWelcomeCard();
          ciWelcome.classList.add("mounted");
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!ciActive) return;
            ciWelcome.classList.add("show");
            if (state.sound) tone(860, 0.14, "triangle", 0.028, 1280);
          }));
          ciTimers.push(setTimeout(() => closeCleanWelcomeIntro(), 2100));
        }, chaosMs));
      });
    }));
  }

  function openFirstRunOnboarding() {
    clearCleanIntroTimers();
    ciActive = true; ciMode = "onboard";
    ciWelcome.classList.remove("show", "mounted"); ciOnboard.classList.remove("show");
    ciHint.style.display = "none";
    obNameIn.value = state.ownerName || "USER";
    obSelectedMode = state.hudMode || "clean";
    syncObModes();
    cleanIntroOverlay.classList.remove("open", "leaving"); cleanIntroOverlay.classList.add("mounted");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!ciActive) return;
      cleanIntroOverlay.classList.add("open");
      runLoaderBar("KHỞI TẠO LẦN ĐẦU // N.E.X.U.S.", 900, () => {
        if (!ciActive) return;
        ciOnboard.classList.add("show");
      });
    }));
  }

  function finishOnboarding(useDefault) {
    const chosenName = useDefault ? "USER" : (obNameIn.value.trim() || "USER");
    state.ownerName = chosenName;
    state.onboarded = true;
    storeSet(STORE_KEYS.ownerName, chosenName);
    storeSet(STORE_KEYS.onboarded, true);
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ [STORE_KEYS.ownerName]: chosenName, [STORE_KEYS.onboarded]: true, [STORE_KEYS.hudMode]: obSelectedMode });
      }
    } catch {}
    if (typeof ownerNameIn !== "undefined" && ownerNameIn) ownerNameIn.value = chosenName;
    applyHudMode(obSelectedMode);
    ciOnboard.classList.remove("show");
    if (obSelectedMode === "clean") {
      if (state.cleanIntro) playCleanWelcomeIntro();
      else closeCleanWelcomeIntro();
    } else {
      closeCleanWelcomeIntro();
      if (state.autoIntro) {
        if (state.introList.length > 0) showStage("preload");
        else setMediaModalOpen(true, true);
      }
    }
  }

  obSaveBtn.addEventListener("click", (e) => { e.stopPropagation(); finishOnboarding(false); });
  obSkipBtn.addEventListener("click", (e) => { e.stopPropagation(); finishOnboarding(true); });
  cleanIntroOverlay.addEventListener("click", () => { if (ciMode === "intro") closeCleanWelcomeIntro(); });

  shadow.append(shadowStyle, evFabDock, evOverlay, plBackdrop, greenFlash, syncCurtain, cleanIntroOverlay);

  // =========================================================================
  // SOUND, COLOR VARS & BACKGROUND CONTROLLERS
  // =========================================================================
  let audioCtx = null;
  function tone(freq, dur, type = "sine", vol = 0.04, slide = null) {
    if (!state.sound || state.stage === "video") return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, now + dur);
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + dur + 0.02);
    } catch {}
  }

  function syncDocumentVars() {
    const pAcc = getPersona().accent;
    const t = activeThemeMeta || pAcc;
    const hex = t.accentColor || pAcc.hex, rgb = t.accentRgb || pAcc.rgb, sec = t.secondaryColor || pAcc.secondary;
    const glassRatio = state.glassAlpha / 100;
    const rs = document.documentElement.style;
    rs.setProperty("--ev-accent", hex);
    rs.setProperty("--ev-accent-rgb", rgb);
    rs.setProperty("--ev-secondary", sec);
    rs.setProperty("--ev-glass-base-rgb", state.activeMode.id === "SYMBIOTE" ? "6, 6, 9" : "8, 12, 22");
    rs.setProperty("--ev-glass-bg-a", (glassRatio * 0.72).toFixed(3));
    rs.setProperty("--ev-glass-bg-a2", (glassRatio * 0.78).toFixed(3));
    rs.setProperty("--ev-glass-tint-a", (glassRatio * 0.20).toFixed(3));
    rs.setProperty("--ev-glass-border-a", (0.58 + glassRatio * 0.30).toFixed(3));
    rs.setProperty("--ev-glass-spec-a", (0.28 + glassRatio * 0.12).toFixed(3));
    rs.setProperty("--ev-glass-blur", state.glassBlur + "px");
    rs.setProperty("--ev-sidebar-blur", state.sidebarBlur + "px");
    rs.setProperty("--ev-sidebar-tint", state.sidebarBlur <= 0 ? "0" : (0.14 + (state.sidebarBlur / 32) * 0.48).toFixed(3));
    rs.setProperty("--ev-bg-blur", state.bgBlur + "px");
    rs.setProperty("--ev-bg-scale", state.bgBlur > 0 ? "1.04" : "1");

    host.style.setProperty("--accent", hex);
    host.style.setProperty("--accent-rgb", rgb);
    host.style.setProperty("--accent-2", sec);
    host.style.setProperty("--fab-accent", hex);
    host.style.setProperty("--fab-accent-rgb", rgb);
    if (shadow && shadow.host) {
      shadow.host.style.setProperty("--accent", hex);
      shadow.host.style.setProperty("--accent-rgb", rgb);
      shadow.host.style.setProperty("--accent-2", sec);
    }
    bgDimVeil.style.background = `rgba(4, 6, 14, ${(state.dim / 100).toFixed(3)})`;

    const active = isHudActive();
    document.documentElement.classList.toggle("ev-hud-on", active);
    document.documentElement.classList.toggle("ev-hide-disclaimer", active && state.hideDisclaimer);
    document.documentElement.classList.toggle("ev-no-glass", active && !state.optGlass);
    document.documentElement.classList.toggle("ev-no-borders", active && !state.optBorders);
    document.documentElement.classList.toggle("ev-no-seam", active && !state.optSeam);
    document.documentElement.classList.toggle("ev-no-code-glass", active && !state.optCodeGlass);
    const DOCK_CLASSES = ["ev-dock-snow", "ev-dock-rain", "ev-dock-leaves", "ev-dock-petals", "ev-dock-petals-gold", "ev-dock-boba", "ev-dock-rgb", "ev-dock-lightning"];
    DOCK_CLASSES.forEach((c) => document.documentElement.classList.remove(c));
    if (active && state.optDockEffect && state.activeMode.kind === "theme") {
      const id = state.activeMode.id || "";
      const eff = (activeThemeMeta && activeThemeMeta.dockEffect) || (
        (id === "NOEL-NIGHT" || id === "WINTER-SNOW") ? "snow" :
        (id === "RAINY-CAFE" || id === "LOFI-STUDY" || id === "BATMAN-GOTHAM") ? "rain" :
        (id === "AUTUMN-MAPLE") ? "leaves" :
        (id === "TET-HOA-MAI") ? "petals-gold" :
        (id === "SPRING-BLOSSOM" || id === "SAKURA-3D") ? "petals" :
        (id === "BOBA-MILKTEA") ? "boba" :
        (id === "GAMING-RGB" || id === "ESPORTS-GRID" || id === "LOFI-WAVES") ? "rgb" :
        (id === "THOR-STORM" || id === "THE-FLASH" || id === "DOCTOR-DOOM") ? "lightning" : ""
      );
      if (eff) document.documentElement.classList.add("ev-dock-" + eff);
    }
    if (!active) {
      energySeamEl.classList.remove("show");
      sidebarFrostEl.classList.remove("show");
    } else {
      sidebarFrostEl.classList.toggle("show", state.sidebarBlur > 0 && energySeamEl.classList.contains("show"));
    }
  }

  function updateFabLabel() {
    const active = isHudActive();
    const p = getPersona();
    evFab.classList.toggle("running", active);
    if (state.activeMode.kind === "theme") evFabLabel.textContent = p.fab + " • " + (state.activeMode.name || state.activeMode.id);
    else if (state.activeMode.kind === "video") evFabLabel.textContent = p.fab + " • VIDEO NỀN";
    else evFabLabel.textContent = p.fab + " • CHƯA BẬT NỀN";
  }

  function applyHudMode(nextMode) {
    if (!["clean", "ev", "jarvis"].includes(nextMode)) return;
    state.hudMode = nextMode;
    storeSet(STORE_KEYS.hudMode, nextMode);
    const p = getPersona();
    btnHudClean.classList.toggle("on", nextMode === "clean");
    btnHudEv.classList.toggle("on", nextMode === "ev");
    btnHudJarvis.classList.toggle("on", nextMode === "jarvis");
    btnMenuToggle.textContent = "⚙ Cài đặt " + p.code;
    btnSkipPreload.textContent = "Vào thẳng " + p.code + " →";
    if (preTitle) preTitle.textContent = "KHỞI TẠO INTRO " + p.code;
    if (bootCoreEl) bootCoreEl.textContent = nextMode === "jarvis" ? "J.A.R." : p.code;
    if (bootTitleEl) bootTitleEl.textContent = "KÍCH HOẠT HỆ THỐNG " + p.code;
    maskTitle.textContent = "ĐỒNG BỘ MẶT NẠ " + p.code;
    updateFabLabel();
    syncDocumentVars();
  }

  function releaseVideo(videoEl, kind) {
    if (!videoEl) return;
    try { videoEl.pause(); videoEl.muted = true; videoEl.volume = 0; videoEl.currentTime = 0; videoEl.src = ""; videoEl.removeAttribute("src"); videoEl.load(); } catch {}
    if (kind === "bg" && bgVideoUrl) { try { URL.revokeObjectURL(bgVideoUrl); } catch {} bgVideoUrl = null; }
    if (kind === "intro" && introVideoUrl) { try { URL.revokeObjectURL(introVideoUrl); } catch {} introVideoUrl = null; }
  }

  function unmountCanvasTheme() {
    if (activeCanvasUnmount) { try { activeCanvasUnmount(); } catch {} activeCanvasUnmount = null; }
    bgCanvas.style.display = "none";
  }

  function applyDownloadedTheme(id) {
    const spec = getDownloadedTheme(id);
    if (!spec) return;
    releaseVideo(bgVideoEl, "bg");
    bgVideoWrap.style.display = "none";
    unmountCanvasTheme();

    activeThemeMeta = spec;
    state.activeMode = { kind: "theme", id: spec.id, name: spec.name };
    persistActive();
    bgCanvas.style.display = "block";
    activeCanvasUnmount = mountDeclarativeTheme(bgCanvas, bgCtx, spec);
    if (state.stage !== "hidden" || document.hidden) activeCanvasUnmount.pause();

    syncDocumentVars();
    setObserverActive(true);
    scheduleScan();
    updateFabLabel();
    renderBgVideoList();
    updateCarousel();
  }

  async function applyPersonalBgVideo(meta) {
    if (!meta || !meta.id) return;
    const blob = await getMediaBlob(meta.id);
    if (!blob) return;
    unmountCanvasTheme();
    releaseVideo(bgVideoEl, "bg");
    bgVideoUrl = URL.createObjectURL(blob);
    bgVideoEl.muted = true; bgVideoEl.loop = true; bgVideoEl.src = bgVideoUrl;
    bgVideoWrap.style.display = "block";
    if (!document.hidden && state.stage === "hidden") bgVideoEl.play().catch(() => {});

    activeThemeMeta = DEFAULT_ACCENT;
    state.activeMode = { kind: "video", id: meta.id, name: meta.name };
    persistActive();
    syncDocumentVars();
    setObserverActive(true);
    scheduleScan();
    updateFabLabel();
    renderBgVideoList();
  }

  function stopActiveBackground() {
    unmountCanvasTheme();
    releaseVideo(bgVideoEl, "bg");
    bgVideoWrap.style.display = "none";
    activeThemeMeta = null;
    state.activeMode = { kind: "none", id: null };
    persistActive();
    setObserverActive(false);
    if (currentDockEl) { currentDockEl.classList.remove("ev-prompt-dock", "ev-prompt-dock-pad", "ev-dock-no-pseudo"); currentDockEl = null; }
    syncDocumentVars();
    updateFabLabel();
    renderBgVideoList();
    updateCarousel();
  }

  // =========================================================================
  // HUB THEME LOADER (Official ID, EVJSON: Payload & .json URL)
  // =========================================================================
  function setHubStatus(msg, ok = false, err = false) {
    hubStatusEl.textContent = msg;
    hubStatusEl.classList.remove("ok", "err");
    if (ok) hubStatusEl.classList.add("ok");
    if (err) hubStatusEl.classList.add("err");
  }

  function fetchRemoteText(url) {
    return new Promise((resolve, reject) => {
      if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ type: "EV_FETCH_TEXT", url }, (res) => {
          if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
          if (res && res.ok) return resolve(res.text);
          reject(new Error((res && res.error) || "FETCH_FAILED"));
        });
      } else {
        fetch(url).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`)))).then(resolve, reject);
      }
    });
  }

  function decodeEvJsonCode(code) {
    const b64 = String(code || "").slice(7).trim();
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  let cardNodes = [];
  let dotNodes = [];
  let mountedThemeSig = "";

  function saveDownloadedSpec(spec) {
    state.downloadedThemes = [spec, ...state.downloadedThemes.filter((t) => t && t.id !== spec.id)];
    persistDownloaded();
    state.focusIdx = 0;
    updateCarousel();
  }

  async function downloadThemeByInput(raw) {
    const val = String(raw || "").trim();
    if (!val) return;
    setHubStatus("Đang nạp dữ liệu nền từ Web Hub...", false);
    try {
      let spec;
      if (val.startsWith("EVJSON:")) {
        spec = normalizeThemeSpec(decodeEvJsonCode(val));
      } else if (/^https?:\/\//i.test(val)) {
        spec = normalizeThemeSpec(JSON.parse(await fetchRemoteText(val)));
      } else {
        const id = val.toUpperCase().replace(/_/g, "-").replace(/\s+/g, "-");
        if (!SAFE_ID_RE.test(id)) throw new Error("Mã ID không hợp lệ (VD: SPIDER-2099, KOI-POND) hoặc dán Mã EVJSON:");
        const catalog = JSON.parse(await fetchRemoteText(CATALOG_URL));
        const found = (catalog.themes || []).find((t) => String(t.id).toUpperCase() === id);
        if (!found) throw new Error(`Không tìm thấy "${id}" trên Web Hub.`);
        const jsonUrl = HUB_BASE + String(found.file || `themes/${found.id}.json`).replace(/^\/+/, "");
        spec = normalizeThemeSpec(JSON.parse(await fetchRemoteText(jsonUrl)), found.id);
      }
      saveDownloadedSpec(spec);
      idInput.value = "";
      setHubStatus(`✓ Đã nạp "${spec.name}" (${spec.id}) vào kho! Bấm ▶ KÍCH HOẠT NỀN để chạy.`, true);
      tone(880, 0.08, "triangle", 0.04, 1240);
    } catch (err) {
      setHubStatus(`Lỗi: ${err && err.message ? err.message : "Không thể tải"}`, false, true);
    }
  }

  function buildThemeGlyphSvg(t) {
    const id = String((t && t.id) || "").toUpperCase();
    const cat = String((t && t.category) || "").toLowerCase();
    const wrap = (paths) => {
      const s = svgEl("svg", { viewBox: "0 0 24 24", width: "26", height: "26", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" });
      for (const p of paths) s.appendChild(svgEl(p[0], p[1]));
      return s;
    };
    if (id.includes("SAKURA") || id.includes("SPRING")) return wrap([["circle", { cx: 12, cy: 12, r: 2.2 }], ["path", { d: "M12 3c2 2.5 2 5 0 6.5C10 8 10 5.5 12 3zM21 12c-2.5 2-5 2-6.5 0 1.5-2 4-2 6.5 0zM12 21c-2-2.5-2-5 0-6.5 2 1.5 2 4 0 6.5zM3 12c2.5-2 5-2 6.5 0-1.5 2-4 2-6.5 0z" }]]);
    if (id.includes("SUMMER")) return wrap([["circle", { cx: 12, cy: 9, r: 3.5 }], ["path", { d: "M12 2v2M5.6 4.6l1.4 1.4M18.4 4.6l-1.4 1.4M2 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M2 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0" }]]);
    if (id.includes("LIGHTHOUSE")) return wrap([["path", { d: "M9 21l1.2-11h3.6L15 21M8 10h8M10 10V6l2-2 2 2v4M4 7l4 1M20 7l-4 1M3 21h18" }]]);
    if (id.includes("AUTUMN")) return wrap([["path", { d: "M12 3l2 4 4-1-2 4 3 2-5 2 1 3-3-1-3 1 1-3-5-2 3-2-2-4 4 1 2-4zM12 16v5" }]]);
    if (id.includes("WINTER")) return wrap([["path", { d: "M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" }]]);
    if (id.includes("NOEL")) return wrap([["path", { d: "M12 3l4.5 6h-2.5l4 5h-3l3.5 4.5H5.5L9 14H6l4-5H7.5L12 3zM12 18.5V21" }]]);
    if (id.includes("MID-AUTUMN")) return wrap([["path", { d: "M12 3v2M8 7h8l1.5 5-1.5 5H8l-1.5-5L8 7zM12 17v4M9.5 21h5" }]]);
    if (id.includes("HALLOWEEN")) return wrap([["ellipse", { cx: 12, cy: 13.5, rx: 7, ry: 5.5 }], ["path", { d: "M12 8c0-2 1-3.5 2.5-4M9 12l1 1.5H8L9 12zM15 12l1 1.5h-2L15 12zM9 16c1.5 1 4.5 1 6 0" }]]);
    if (id.includes("BOBA")) return wrap([["path", { d: "M7 8h10l-1.2 12H8.2L7 8zM6 8h12M13 3l-1 5" }], ["circle", { cx: 10.5, cy: 17, r: 0.9 }], ["circle", { cx: 13.5, cy: 17, r: 0.9 }], ["circle", { cx: 12, cy: 14.5, r: 0.9 }]]);
    if (id.includes("RUBIK")) return wrap([["rect", { x: 4, y: 4, width: 16, height: 16, rx: 2 }], ["path", { d: "M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" }]]);
    if (id.includes("LOFI-STUDY")) return wrap([["path", { d: "M4 6.5A2.5 2.5 0 0 1 6.5 4H12v16H6.5A2.5 2.5 0 0 1 4 17.5v-11zM20 6.5A2.5 2.5 0 0 0 17.5 4H12v16h5.5a2.5 2.5 0 0 0 2.5-2.5v-11z" }]]);
    if (id.includes("GAMING")) return wrap([["rect", { x: 3, y: 8, width: 18, height: 9, rx: 4 }], ["path", { d: "M7 12.5h4M9 10.5v4" }], ["circle", { cx: 15.5, cy: 11.5, r: 0.8 }], ["circle", { cx: 17.5, cy: 13.5, r: 0.8 }]]);
    if (id.includes("CAFE")) return wrap([["path", { d: "M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9zM16 10h2a2 2 0 0 1 0 4h-2M8 5c0-1 .8-1.5.8-2.5M12 5c0-1 .8-1.5.8-2.5" }]]);
    if (id.includes("BLACK-HOLE")) return wrap([["circle", { cx: 12, cy: 12, r: 3.5 }], ["ellipse", { cx: 12, cy: 12, rx: 10, ry: 3.6, transform: "rotate(-20 12 12)" }]]);
    if (id.includes("QUANTUM")) return wrap([["circle", { cx: 12, cy: 12, r: 1.6 }], ["ellipse", { cx: 12, cy: 12, rx: 9, ry: 3.8, transform: "rotate(30 12 12)" }], ["ellipse", { cx: 12, cy: 12, rx: 9, ry: 3.8, transform: "rotate(-30 12 12)" }]]);
    if (id.includes("WAVES")) return wrap([["path", { d: "M4 12v2M8 8v8M12 5v14M16 9v6M20 11v2" }]]);
    if (id.includes("TOKYO")) return wrap([["path", { d: "M4 20V10h4v10M10 20V5h4v15M16 20v-8h4v8M2 20h20" }]]);
    if (id.includes("KOI")) return wrap([["path", { d: "M4 12c3-4 8-4 12 0-4 4-9 4-12 0zM16 12l4-3v6l-4-3z" }], ["circle", { cx: 8.5, cy: 11.5, r: 0.8 }]]);
    if (id.includes("FIREFLIES") || id.includes("STAR")) return wrap([["path", { d: "M12 3l2.2 6.2L20.5 11l-6.3 1.8L12 19l-2.2-6.2L3.5 11l6.3-1.8L12 3z" }]]);
    if (id.includes("MOON")) return wrap([["path", { d: "M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z" }]]);
    if (id.includes("CLOUD")) return wrap([["path", { d: "M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.5 3.8 3.8 0 0 0 6.5 18z" }]]);
    if (id.includes("JELLYFISH")) return wrap([["path", { d: "M6 11a6 6 0 0 1 12 0H6zM8 11v7M12 11v9M16 11v7" }]]);
    if (cat === "skill") return wrap([["path", { d: "M13 2L4 14h7l-1 8 9-12h-7l1-8z" }]]);
    return wrap([["circle", { cx: 12, cy: 11, r: 2.6 }], ["path", { d: "M12 13.6V19M9.5 9.8L5 7M14.5 9.8L19 7M9.3 12L4 13M14.7 12L20 13M10 13.8L6 18.5M14 13.8L18 18.5" }]]);
  }

  function mountCarouselCards() {
    const sig = state.downloadedThemes.map((t) => t.id).join("|");
    if (sig === mountedThemeSig && cardNodes.length === state.downloadedThemes.length && (sig !== "" || triStage.firstChild)) return;
    mountedThemeSig = sig;
    triStage.replaceChildren();
    dotsBar.replaceChildren();

    if (!state.downloadedThemes.length) {
      cardNodes = []; dotNodes = [];
      triStage.appendChild(el("div", { class: "empty-holo" }, [
        el("div", { style: "font-size:15px;font-weight:800;color:var(--accent);", text: "KHO NỀN ĐANG TRỐNG (0 NỀN TẢI VỀ)" }),
        el("div", { style: "font-size:12px;color:#94a3b8;max-width:460px;line-height:1.5;", text: "Bấm \"🌐 Mở Web Hub\" để xem 30+ nền 144Hz hoặc tự tạo nền mới, sau đó bấm \"⚡ Gửi HUD\" hoặc Copy Mã ID dán vào ô phía trên!" })
      ]));
      return;
    }

    cardNodes = state.downloadedThemes.map((t, idx) => {
      const hex = t.accentColor || DEFAULT_ACCENT.hex, rgb = t.accentRgb || DEFAULT_ACCENT.rgb;
      const card = el("button", { type: "button", class: "holo-card", "data-idx": String(idx), style: `--c:${hex};--c-rgb:${rgb}` }, [
        el("span", { class: "holo-origin", text: `${t.origin || "WEB HUB"} • ${t.id}` }),
        el("div", { class: "holo-icon-wrap" }, [el("span", { class: "holo-icon-ring" }), el("div", { class: "holo-icon" }, [buildThemeGlyphSvg(t)])]),
        el("div", {}, [el("div", { class: "holo-title", text: t.name }), el("div", { class: "holo-desc", text: t.description || "" })])
      ]);
      card.addEventListener("click", () => {
        if (state.focusIdx !== idx) { state.focusIdx = idx; tone(820, 0.06, "triangle", 0.035, 1140); updateCarousel(); }
      });
      triStage.appendChild(card);
      return card;
    });

    dotNodes = state.downloadedThemes.map((t, idx) => {
      const dot = el("button", { type: "button", class: "dot", title: t.name });
      dot.addEventListener("click", () => { state.focusIdx = idx; tone(760, 0.05); updateCarousel(); });
      dotsBar.appendChild(dot);
      return dot;
    });
  }

  function updateCarousel() {
    mountCarouselCards();
    const list = state.downloadedThemes, len = list.length;
    btnApplyMode.disabled = len === 0;
    btnDeleteCard.disabled = len === 0;
    btnStopBg.style.display = isHudActive() ? "inline-flex" : "none";

    if (!len) {
      modeCounterVal.textContent = "00 / 00";
      modeHint.textContent = "Chưa có nền nào trong máy — hãy tải từ Web Hub.";
      return;
    }

    const center = ((state.focusIdx % len) + len) % len;
    state.focusIdx = center;
    const cur = list[center];
    modeCounterVal.textContent = String(center + 1).padStart(2, "0") + " / " + String(len).padStart(2, "0");
    const isActive = state.activeMode.kind === "theme" && state.activeMode.id === cur.id;
    modeHint.textContent = (isActive ? "★ ĐANG CHẠY: " : "ĐANG CHỌN: ") + `${cur.name} (${cur.id}) — ${cur.description}`;
    sMode.style.setProperty("--accent", cur.accentColor || DEFAULT_ACCENT.hex);
    sMode.style.setProperty("--accent-rgb", cur.accentRgb || DEFAULT_ACCENT.rgb);
    sMode.style.setProperty("--accent-2", cur.secondaryColor || DEFAULT_ACCENT.secondary);

    for (let i = 0; i < len; i++) {
      let d = i - center;
      if (d > len / 2) d -= len;
      if (d < -len / 2) d += len;
      const card = cardNodes[i];
      card.classList.toggle("near", Math.abs(d) <= 2);
      card.classList.toggle("slot-center", d === 0);
      if (d === 0) { card.style.transform = "translate3d(-50%, -50%, 42px) scale(1.06) rotateY(0deg)"; card.style.opacity = "1"; card.style.zIndex = "10"; card.style.pointerEvents = "auto"; }
      else if (d === -1) { card.style.transform = "translate3d(calc(-50% - 248px), -50%, -40px) scale(0.84) rotateY(18deg)"; card.style.opacity = "0.62"; card.style.zIndex = "5"; card.style.pointerEvents = "auto"; }
      else if (d === 1) { card.style.transform = "translate3d(calc(-50% + 248px), -50%, -40px) scale(0.84) rotateY(-18deg)"; card.style.opacity = "0.62"; card.style.zIndex = "5"; card.style.pointerEvents = "auto"; }
      else { card.style.transform = `translate3d(calc(-50% ${d < 0 ? "-" : "+"} 440px), -50%, -120px) scale(0.64) rotateY(${d < 0 ? 28 : -28}deg)`; card.style.opacity = "0"; card.style.zIndex = "1"; card.style.pointerEvents = "none"; }
      if (dotNodes[i]) dotNodes[i].classList.toggle("active", i === center);
    }
  }

  // =========================================================================
  // MEDIA VAULT & FIRST-RUN SETUP MODAL RENDERERS
  // =========================================================================
  function setMediaTab(tabId) {
    state.mediaTab = tabId;
    plTabBtns.forEach((b) => b.classList.toggle("active", b.dataset.plTab === tabId));
    paneIntro.classList.toggle("active", tabId === "intro");
    paneBg.classList.toggle("active", tabId === "bg");
    paneProfile.classList.toggle("active", tabId === "profile");
  }

  let plCloseTimer = null;
  function setMediaModalOpen(open, showFirstRunBanner = false) {
    if (plCloseTimer) { clearTimeout(plCloseTimer); plCloseTimer = null; }
    state.mediaModalOpen = open;
    setupBanner.classList.toggle("show", open && showFirstRunBanner);
    if (open) {
      renderIntroList();
      renderBgVideoList();
      plBackdrop.classList.add("mounted");
      requestAnimationFrame(() => requestAnimationFrame(() => plBackdrop.classList.add("open")));
    } else {
      plBackdrop.classList.remove("open");
      plCloseTimer = setTimeout(() => { if (!state.mediaModalOpen) plBackdrop.classList.remove("mounted"); }, 320);
    }
  }

  function renderIntroList() {
    btnManageMedia.textContent = `🎬 Kho Media (${state.introList.length + state.bgList.length})`;
    introListEl.replaceChildren();
    if (!state.introList.length) {
      introListEl.appendChild(el("div", { style: "text-align:center;padding:16px;font-size:12px;color:#94a3b8;", text: "Chưa có clip Intro nào. Kéo thả .mp4 / .webm vào khung phía trên!" }));
      return;
    }
    state.introList.forEach((m) => {
      const playBtn = el("button", { type: "button", class: "pl-btn", text: "▶ Thử" });
      const delBtn = el("button", { type: "button", class: "pl-btn del", text: "✕ Xóa" });
      playBtn.addEventListener("click", () => { state.introAborted = false; setMediaModalOpen(false); state.stage = "preload"; startIntroById(m.id); });
      delBtn.addEventListener("click", async () => { await deleteMediaById(m.id); state.introList = state.introList.filter((x) => x.id !== m.id); renderIntroList(); });
      introListEl.appendChild(el("div", { class: "pl-item" + (m.id === state.lastIntroId ? " active" : "") }, [
        el("div", { style: "min-width:0;flex:1;" }, [el("div", { class: "pl-name", text: m.name }), el("div", { class: "pl-size", text: formatBytes(m.size) })]),
        el("div", { class: "pl-actions" }, [playBtn, delBtn])
      ]));
    });
  }

  function renderBgVideoList() {
    btnManageMedia.textContent = `🎬 Kho Media (${state.introList.length + state.bgList.length})`;
    bgListEl.replaceChildren();
    if (!state.bgList.length) {
      bgListEl.appendChild(el("div", { style: "text-align:center;padding:16px;font-size:12px;color:#94a3b8;", text: "Chưa có Video Nền cá nhân nào." }));
      return;
    }
    state.bgList.forEach((m) => {
      const active = state.activeMode.kind === "video" && state.activeMode.id === m.id;
      const runBtn = el("button", { type: "button", class: "pl-btn", text: active ? "⏹ Gỡ" : "▶ Áp dụng" });
      const delBtn = el("button", { type: "button", class: "pl-btn del", text: "✕ Xóa" });
      runBtn.addEventListener("click", () => (active ? stopActiveBackground() : applyPersonalBgVideo(m)));
      delBtn.addEventListener("click", async () => { if (active) stopActiveBackground(); await deleteMediaById(m.id); state.bgList = state.bgList.filter((x) => x.id !== m.id); renderBgVideoList(); });
      bgListEl.appendChild(el("div", { class: "pl-item" + (active ? " active" : "") }, [
        el("div", { style: "min-width:0;flex:1;" }, [el("div", { class: "pl-name", text: (active ? "★ " : "") + m.name }), el("div", { class: "pl-size", text: formatBytes(m.size) })]),
        el("div", { class: "pl-actions" }, [runBtn, delBtn])
      ]));
    });
  }

  // =========================================================================
  // STARK BOOT FLOW, FREEZE-FRAME OUTRO & HARD AUDIO CLEANUP
  // =========================================================================
  function streamLines(container, lines) {
    container.replaceChildren();
    lines.forEach((item) => {
      state.timers.push(setTimeout(() => {
        container.appendChild(el("div", { class: item.ok ? "term-line ok" : "term-line" }, [el("span", { text: item.k }), el("span", { text: item.v })]));
        if (item.beep) tone(item.beep, 0.04, "sine", 0.024);
      }, item.ms));
    });
  }

  function setIntroVolume(pct) {
    const v = clampNum(pct, 0, 100, 80);
    state.introVol = v;
    storeSet(STORE_KEYS.introVol, v);
    if (state.stage === "video") { introVideo.volume = v / 100; introVideo.muted = v === 0; }
    else { introVideo.muted = true; introVideo.volume = 0; }
    volSlider.value = String(v); setVolSlider.value = String(v);
    volPctLabel.textContent = v + "%"; setVolVal.textContent = v + "%";
    btnMuteVideo.textContent = v === 0 ? "🔇 Tắt" : "🔊 Bật";
  }

  let introFadeRaf = null;
  function stopIntroFadeRaf() {
    if (introFadeRaf !== null) { cancelAnimationFrame(introFadeRaf); introFadeRaf = null; }
  }
  function tickIntroAudioFade() {
    introFadeRaf = null;
    if (state.stage !== "video" || state.videoFading) return;
    const d = introVideo.duration;
    if (!Number.isFinite(d) || d <= 0.6) return;
    const rem = d - introVideo.currentTime;
    if (rem <= 0.15) {
      try { introVideo.volume = 0; } catch {}
      freezeVideoAndBoot();
      return;
    }
    const fadeDur = Math.min(3.0, Math.max(0.8, d * 0.25));
    const ratio = clampNum((rem - 0.15) / Math.max(0.1, fadeDur - 0.15), 0, 1, 0);
    const baseVol = clampNum(state.introVol, 0, 100, 80) / 100;
    if (baseVol > 0 && !introVideo.muted) {
      try { introVideo.volume = baseVol * ratio * ratio; } catch {}
    }
    introFadeRaf = requestAnimationFrame(tickIntroAudioFade);
  }
  function onIntroEnded() { stopIntroFadeRaf(); if (state.stage === "video" && !state.videoFading) freezeVideoAndBoot(); }
  function onIntroTimeUpdate() {
    if (state.stage !== "video" || state.videoFading) return;
    const d = introVideo.duration;
    if (!Number.isFinite(d) || d <= 0.6) return;
    const rem = d - introVideo.currentTime;
    if (rem <= 0.15) { stopIntroFadeRaf(); freezeVideoAndBoot(); return; }
    const fadeDur = Math.min(3.0, Math.max(0.8, d * 0.25));
    if (rem <= fadeDur + 0.15 && introFadeRaf === null) {
      introFadeRaf = requestAnimationFrame(tickIntroAudioFade);
    }
  }
  function onIntroError() { stopIntroFadeRaf(); if (state.stage === "video") { stopIntroHard(); showStage("boot"); } }
  function onIntroPlay() { if (state.stage !== "video") { stopIntroFadeRaf(); try { introVideo.pause(); introVideo.muted = true; introVideo.volume = 0; } catch {} } }
  function detachIntroListeners() {
    stopIntroFadeRaf();
    introVideo.removeEventListener("ended", onIntroEnded);
    introVideo.removeEventListener("timeupdate", onIntroTimeUpdate);
    introVideo.removeEventListener("error", onIntroError);
    introVideo.removeEventListener("play", onIntroPlay);
  }
  function attachIntroListeners() {
    detachIntroListeners();
    introVideo.addEventListener("ended", onIntroEnded);
    introVideo.addEventListener("timeupdate", onIntroTimeUpdate);
    introVideo.addEventListener("error", onIntroError);
    introVideo.addEventListener("play", onIntroPlay);
  }

  function stopIntroHard(opts = {}) {
    const preserveFrame = Boolean(opts.preserveFrame);
    state.introRunId++;
    pendingBlockedIntroId = null;
    if (opts.abort) state.introAborted = true;
    clearStageTimers();
    detachIntroListeners();
    if (preserveFrame) {
      try { introVideo.pause(); introVideo.muted = true; introVideo.volume = 0; } catch {}
    } else {
      state.freezeActive = false; state.videoFading = false;
      releaseVideo(introVideo, "intro");
      evOverlay.classList.remove("video-mode", "freeze-boot");
      introVideoWrap.classList.remove("active", "frozen", "fading");
    }
  }

  function freezeVideoAndBoot() {
    if (state.videoFading || state.stage !== "video") return;
    state.videoFading = true;
    stopIntroHard({ preserveFrame: true });
    state.freezeActive = true;
    introVideoWrap.classList.add("active", "frozen");
    introVideoWrap.classList.remove("fading");
    evOverlay.classList.remove("video-mode");
    evOverlay.classList.add("freeze-boot");
    showStage("boot", { preserveFreeze: true });
    tone(480, 0.22, "sine", 0.032, 860);
  }

  async function startIntroById(id) {
    if (state.introAborted) return;
    stopIntroHard();
    const runId = ++state.introRunId;
    const blob = await getMediaBlob(id);
    if (state.introAborted || runId !== state.introRunId || (state.stage !== "preload" && state.stage !== "video")) return;
    if (!blob) { showStage("boot"); return; }

    state.stage = "video"; state.videoFading = false; state.freezeActive = false;
    state.lastIntroId = id; storeSet(STORE_KEYS.lastIntroId, id);
    setObserverActive(false); activeCanvasUnmount?.pause();
    if (state.activeMode.kind === "video") { try { bgVideoEl.pause(); } catch {} }

    [sPreload, sBoot, sAccess, sVerify, sMask, sMode].forEach((s) => s.classList.remove("active"));
    evOverlay.classList.add("mounted", "open", "video-mode");
    introVideoWrap.classList.add("active"); introVideoWrap.classList.remove("frozen", "fading");

    if (state.introAborted || runId !== state.introRunId || state.stage !== "video") {
      stopIntroHard({ abort: true });
      return;
    }
    introVideoUrl = URL.createObjectURL(blob);
    introVideo.src = introVideoUrl;
    attachIntroListeners();
    setIntroVolume(state.introVol);

    try {
      await introVideo.play();
      if (state.introAborted || runId !== state.introRunId || state.stage !== "video") stopIntroHard({ abort: true });
    } catch {
      if (runId === state.introRunId && state.stage === "video") {
        stopIntroHard();
        showStage("preload", { autoplayBlocked: true, retryId: id });
      }
    }
  }

  function buildBiometricPlan() {
    const plan = []; let pct = 0, elapsed = 160; const stallAt = [20, 52, 78, 94]; let stallIdx = 0;
    while (pct < 100) {
      const targetStall = stallIdx < stallAt.length ? stallAt[stallIdx] : 101;
      if (pct >= targetStall) {
        elapsed += targetStall === 94 ? 360 + Math.round(Math.random() * 200) : 440 + Math.round(Math.random() * 380);
        stallIdx++;
        const phase = targetStall === 20 ? "GIẢI MÃ CẤU TRÚC KHUÔN MẶT..." : (targetStall === 52 ? "ĐỐI CHIẾU VÕNG MẠC & ĐƯỜNG VÂN..." : (targetStall === 78 ? `XÁC THỰC MÃ KHÓA ${state.ownerLevel}...` : "HOÀN TẤT ĐỒNG BỘ CHỮ KÝ SINH TRẮC..."));
        plan.push({ ms: elapsed, pct, phase });
        pct = Math.min(100, pct + 3 + Math.floor(Math.random() * 5));
        elapsed += 120 + Math.round(Math.random() * 70);
      } else {
        pct = Math.min(targetStall <= 100 ? targetStall : 100, pct + 3 + Math.floor(Math.random() * 6));
        elapsed += 100 + Math.round(Math.random() * 80);
        plan.push({ ms: elapsed, pct, phase: pct < 35 ? "QUÉT ĐỘ SÂU FACE ID 3D..." : (pct < 70 ? "ĐỌC CẢM BIẾN VÂN TAY..." : "ĐỒNG BỘ HỒ SƠ CHỦ SỞ HỮU...") });
      }
    }
    if (elapsed < 4800) { const scale = 5200 / Math.max(1, elapsed); plan.forEach((p) => { p.ms = Math.round(p.ms * scale); }); }
    if (plan.length && plan[plan.length - 1].pct < 100) plan.push({ ms: plan[plan.length - 1].ms + 200, pct: 100, phase: "XÁC THỰC THÀNH CÔNG!" });
    else if (plan.length) plan[plan.length - 1].phase = "XÁC THỰC THÀNH CÔNG!";
    return plan;
  }

  function runBiometricScan() {
    bioStage.classList.remove("ok"); bioProgRow.classList.remove("ok");
    bioTitle.style.color = "#fff"; bioTitle.textContent = "XÁC MINH DANH TÍNH";
    bioSub.textContent = "QUÉT FACE ID & VÂN TAY SINH TRẮC HỌC — ĐANG ĐỐI CHIẾU CHỦ SỞ HỮU...";
    bioPhaseChip.textContent = "KHỞI ĐỘNG CẢM BIẾN..."; bioPctLabel.textContent = "0%";
    facePctEl.textContent = "0%"; fpPctEl.textContent = "0%"; bioProgBar.style.width = "0%";
    fpLitSvg.style.clipPath = "inset(100% 0 0 0)"; fpBeam.style.bottom = "0%";

    const dynFace = (99.42 + Math.random() * 0.56).toFixed(2) + "% ✓";
    const dynBpm = Math.floor(65 + Math.random() * 19);
    const dynSess = "EV-" + Math.floor(0x1000 + Math.random() * 0xefff).toString(16).toUpperCase();
    const dynLat = Math.max(8, Math.round((performance.now() % 38) + 9));

    streamLines(verifyLogs, [
      { ms: 200, k: "▸ CHỦ SỞ HỮU", v: state.ownerName, ok: true, beep: 620 },
      { ms: 850, k: "▸ PHIÊN & THIẾT BỊ", v: `${dynSess} // ${state.ownerDevice}`, ok: false, beep: 680 },
      { ms: 1500, k: "▸ NÚT KẾT NỐI", v: `${SITE.name} • ${dynLat}ms`, ok: false, beep: 720 },
      { ms: 2150, k: "▸ CẤP ĐỘ TRUY CẬP", v: state.ownerLevel, ok: true, beep: 780 },
      { ms: 2850, k: "▸ FACE ID / VÕNG MẠC", v: `TRÙNG KHỚP ${dynFace}`, ok: true, beep: 920 },
      { ms: 3650, k: "▸ VÂN TAY SINH TRẮC", v: "MẪU VÂN HỢP LỆ ✓", ok: true, beep: 1020 },
      { ms: 4450, k: "▸ NHỊP TIM & TÍN HIỆU", v: `${dynBpm} BPM • ỔN ĐỊNH`, ok: true, beep: 1120 }
    ]);

    buildBiometricPlan().forEach((step) => {
      state.timers.push(setTimeout(() => {
        const p = step.pct;
        bioProgBar.style.width = p + "%"; bioPctLabel.textContent = p + "%"; bioPhaseChip.textContent = step.phase;
        facePctEl.textContent = p >= 100 ? dynFace : p + "%"; fpPctEl.textContent = p >= 100 ? "KHỚP 100% ✓" : p + "%";
        fpLitSvg.style.clipPath = `inset(${100 - p}% 0 0 0)`; fpBeam.style.bottom = p + "%";
        if (p >= 100) {
          bioStage.classList.add("ok"); bioProgRow.classList.add("ok");
          bioTitle.style.color = "#00ff88"; bioTitle.textContent = "HOÀN TẤT — ĐÃ XÁC THỰC";
          bioSub.textContent = `CHÀO ${state.ownerName} // ĐỒNG BỘ MẶT NẠ ${getPersona().code}...`;
          greenFlash.classList.add("show"); tone(587, 0.14, "sine", 0.06, 880);
          state.timers.push(setTimeout(() => tone(880, 0.24, "triangle", 0.06, 1318), 95));
          state.timers.push(setTimeout(() => greenFlash.classList.remove("show"), 260));
          state.timers.push(setTimeout(() => showStage("mask"), 820));
        }
      }, step.ms));
    });
  }

  let pendingBlockedIntroId = null;

  function showStage(stageName, opts = {}) {
    const keepFrozen = Boolean(opts.preserveFreeze && stageName === "boot" && state.freezeActive);
    const fadeFrozen = Boolean(state.freezeActive && stageName !== "hidden" && !keepFrozen);
    if (!keepFrozen) {
      if (fadeFrozen) {
        stopIntroHard({ preserveFrame: true });
        state.freezeActive = false; evOverlay.classList.remove("freeze-boot"); introVideoWrap.classList.add("fading");
        state.timers.push(setTimeout(() => { if (!state.freezeActive && state.stage !== "video") releaseVideo(introVideo, "intro"); introVideoWrap.classList.remove("active", "frozen", "fading"); }, 560));
      } else {
        stopIntroHard();
      }
    } else clearStageTimers();

    state.stage = stageName; state.videoFading = false; state.settingsOpen = false; settingsPop.classList.remove("open");
    [sPreload, sBoot, sAccess, sVerify, sMask, sMode].forEach((s) => s.classList.remove("active"));
    evOverlay.classList.remove("video-mode");

    if (stageName === "hidden") {
      evOverlay.classList.remove("open");
      state.timers.push(setTimeout(() => { if (state.stage === "hidden") evOverlay.classList.remove("mounted"); }, 380));
      if (!document.hidden) {
        activeCanvasUnmount?.resume();
        if (state.activeMode.kind === "video" && bgVideoUrl) { try { bgVideoEl.play().catch(() => {}); } catch {} }
        if (isHudActive()) { setObserverActive(true); scheduleScan(); }
      }
      return;
    }

    setObserverActive(false); activeCanvasUnmount?.pause();
    evOverlay.classList.add("mounted");
    requestAnimationFrame(() => requestAnimationFrame(() => { if (state.stage !== "hidden") evOverlay.classList.add("open"); }));
    const pCode = getPersona().code;
    techTelemetry.textContent = `N.E.X.U.S. [${pCode}] v${SCRIPT_VERSION} // ${SITE.name} // ${state.ownerName}`;

    if (stageName === "preload") {
      if (!opts.autoplayBlocked) stopIntroHard();
      state.introAborted = false;
      evTopStatusText.textContent = `${pCode} CORE // NẠP INTRO & ÂM THANH`;
      sPreload.classList.add("active");
      if (opts.autoplayBlocked) {
        pendingBlockedIntroId = opts.retryId || null;
        prePct.textContent = "100%"; preSegs.forEach((s) => s.classList.add("lit"));
        preSub.textContent = "TRÌNH DUYỆT CHẶN TỰ PHÁT CÓ TIẾNG — BẤM NÚT HOẶC SPACE / ENTER!";
        btnLaunchIntro.classList.add("show");
        return;
      }
      btnLaunchIntro.classList.remove("show"); prePct.textContent = "0%"; preSegs.forEach((s) => s.classList.remove("lit"));
      preSub.textContent = state.introList.length ? "ĐANG GIẢI MÃ LUỒNG INTRO & ĐỒNG BỘ ÂM THANH STARK..." : "CHƯA CÓ CLIP INTRO — ĐANG CHUẨN BỊ KHỞI ĐỘNG E.V....";
      streamLines(preLogs, [
        { ms: 80, k: "▸ KHO INTRO CỤC BỘ", v: state.introList.length ? `${state.introList.length} CLIP SẴN SÀNG` : "TRỐNG", ok: state.introList.length > 0, beep: 560 },
        { ms: 340, k: "▸ ÂM LƯỢNG INTRO", v: `${state.introVol}%`, ok: true, beep: 700 },
        { ms: 620, k: "▸ TRANG AI", v: `${SITE.name} // ĐÃ KẾT NỐI`, ok: true, beep: 860 }
      ]);
      let p = 0;
      state.loadTimer = setInterval(() => {
        if (state.stage !== "preload") { clearInterval(state.loadTimer); state.loadTimer = null; return; }
        p = Math.min(100, p + 8); prePct.textContent = p + "%";
        const lit = Math.round((p / 100) * preSegs.length);
        preSegs.forEach((seg, i) => seg.classList.toggle("lit", i < lit));
        if (p >= 100) {
          clearInterval(state.loadTimer); state.loadTimer = null;
          if (state.introList.length) {
            const pool = state.introList.filter((m) => m.id !== state.lastIntroId);
            const chosen = (pool.length ? pool : state.introList)[Math.floor(Math.random() * (pool.length ? pool.length : state.introList.length))];
            startIntroById(chosen.id);
          } else state.timers.push(setTimeout(() => showStage("boot"), 320));
        }
      }, 72);
    } else if (stageName === "boot") {
      evTopStatusText.textContent = state.freezeActive ? `${pCode} CORE // FREEZE-FRAME BOOT` : `${pCode} CORE // KHỞI ĐỘNG`;
      sBoot.classList.add("active"); bootBar.style.width = "8%";
      bootSub.textContent = state.freezeActive ? `ĐANG KÍCH HOẠT LÕI ${pCode} TRÊN KHUNG OUTRO...` : `ĐANG KÍCH HOẠT HỆ THỐNG ${pCode} (${SITE.name})...`;
      const steps = [
        { ms: 140, pct: "30%", k: "▸ TÍN HIỆU INTRO", v: state.freezeActive ? "OUTRO ĐÓNG BĂNG ✓" : "SẴN SÀNG", ok: true, beep: 640 },
        { ms: 540, pct: "65%", k: "▸ BỘ DỰNG NỀN", v: "24FPS TIẾT KIỆM RAM // AN TOÀN CSP", ok: true, beep: 780 },
        { ms: 1020, pct: "100%", k: "▸ TRẠNG THÁI LÕI E.V.", v: "CHỜ CẤP QUYỀN ✓", ok: true, beep: 980 }
      ];
      streamLines(bootLogs, steps);
      steps.forEach((s) => state.timers.push(setTimeout(() => { bootBar.style.width = s.pct; }, s.ms)));
      state.timers.push(setTimeout(() => showStage("access"), 1650));
    } else if (stageName === "access") {
      evTopStatusText.textContent = `${pCode} CORE // CHỜ CẤP QUYỀN`;
      sAccess.classList.add("active");
      streamLines(accessLogs, [
        { ms: 90, k: "CHẾ ĐỘ HIỂN THỊ", v: "LIQUID GLASS HUD", ok: false },
        { ms: 260, k: "NỀN TẢNG MỤC TIÊU", v: `${SITE.name} // WEB BROWSER`, ok: false },
        { ms: 440, k: "MÃ HÓA LƯỢNG TỬ", v: "TRẠNG THÁI AN TOÀN ✓", ok: true },
        { ms: 620, k: "TRẠNG THÁI QUYỀN", v: "CHỜ CHỦ SỞ HỮU CẤP QUYỀN", ok: false }
      ]);
    } else if (stageName === "verify") {
      evTopStatusText.textContent = `${pCode} CORE // FACE ID & VÂN TAY`;
      sVerify.classList.add("active");
      runBiometricScan();
    } else if (stageName === "mask") {
      evTopStatusText.textContent = `${pCode} CORE // HIỆU CHUẨN MẶT NẠ`;
      sMask.classList.add("active"); maskFrame.classList.remove("ready"); maskBar.style.width = "0%";
      let m = 0;
      state.loadTimer = setInterval(() => {
        m = Math.min(100, m + 10); maskBar.style.width = m + "%";
        maskPctLabel.textContent = `Hiệu chuẩn thấu kính HUD: ${m}%`;
        if (m >= 100) {
          clearInterval(state.loadTimer); state.loadTimer = null;
          maskFrame.classList.add("ready"); maskTitle.textContent = "MẶT NẠ ĐÃ KHÓA MỤC TIÊU";
          greenFlash.classList.add("show"); tone(920, 0.16, "triangle", 0.05, 1340);
          state.timers.push(setTimeout(() => { greenFlash.classList.remove("show"); showStage("fabricator"); }, 460));
        }
      }, 65);
    } else if (stageName === "fabricator") {
      evTopStatusText.textContent = `STARK FABRICATOR // ${state.downloadedThemes.length} NỀN ĐÃ TẢI`;
      sMode.classList.add("active");
      updateCarousel();
    }
  }

  // =========================================================================
  // EVENT WIRING
  // =========================================================================
  evFab.addEventListener("click", () => { tone(820, 0.06, "triangle", 0.04, 1140); showStage(state.stage === "hidden" ? "fabricator" : "hidden"); });
  evMediaFab.addEventListener("click", () => setMediaModalOpen(true, false));
  btnMenuToggle.addEventListener("click", (e) => { e.stopPropagation(); state.settingsOpen = !state.settingsOpen; settingsPop.classList.toggle("open", state.settingsOpen); });
  evOverlay.addEventListener("click", (e) => { if (state.settingsOpen && !settingsPop.contains(e.target) && e.target !== btnMenuToggle) { state.settingsOpen = false; settingsPop.classList.remove("open"); } });
  btnCloseHud.addEventListener("click", () => { stopIntroHard({ abort: true }); showStage("hidden"); });

  btnHudClean.addEventListener("click", () => { applyHudMode("clean"); tone(720, 0.05, "triangle", 0.03); });
  btnHudEv.addEventListener("click", () => { applyHudMode("ev"); tone(820, 0.05, "triangle", 0.03); });
  btnHudJarvis.addEventListener("click", () => { applyHudMode("jarvis"); tone(920, 0.05, "triangle", 0.03); });
  btnManageMedia.addEventListener("click", () => { state.settingsOpen = false; settingsPop.classList.remove("open"); setMediaModalOpen(true, false); });
  btnSetOpenHub.addEventListener("click", () => window.open(HUB_BASE, "_blank", "noopener,noreferrer"));
  btnReverify.addEventListener("click", () => showStage("verify"));
  btnReonboard.addEventListener("click", () => { showStage("hidden"); openFirstRunOnboarding(); });
  btnReplayIntro.addEventListener("click", () => { if (state.hudMode === "clean") { showStage("hidden"); playCleanWelcomeIntro(); } else if (state.introList.length) showStage("preload"); else setMediaModalOpen(true, true); });
  btnSpeed.addEventListener("click", () => {
    const order = [0.5, 1, 2]; state.speed = order[(order.indexOf(state.speed) + 1) % order.length];
    storeSet(STORE_KEYS.speed, state.speed); btnSpeed.textContent = "Tốc độ: " + state.speed + "×"; activeCanvasUnmount?.setSpeed(state.speed);
  });
  btnToggleBg.addEventListener("click", stopActiveBackground);
  function syncOptLabels() {
    btnOptGlass.classList.toggle("on", !!state.optGlass);
    btnOptBorders.classList.toggle("on", !!state.optBorders);
    btnOptSeam.classList.toggle("on", !!state.optSeam);
    btnOptCodeGlass.classList.toggle("on", !!state.optCodeGlass);
    btnOptSweeper.classList.toggle("on", !!state.optSweeper);
    btnOptDockEffect.classList.toggle("on", !!state.optDockEffect);
    btnSound.classList.toggle("on", !!state.sound);
    btnAutoIntro.classList.toggle("on", !!state.autoIntro);
    btnCleanIntro.classList.toggle("on", !!state.cleanIntro);
    btnDisclaimer.classList.toggle("on", !!state.hideDisclaimer);
    btnModalAutoIntro.textContent = "Tự bật Intro khi F5: " + (state.autoIntro ? "Bật" : "Tắt");
  }
  btnSound.addEventListener("click", () => { state.sound = !state.sound; storeSet(STORE_KEYS.sound, state.sound); syncOptLabels(); });
  btnOptDockEffect.addEventListener("click", () => { state.optDockEffect = !state.optDockEffect; storeSet(STORE_KEYS.optDockEffect, state.optDockEffect); syncDocumentVars(); syncOptLabels(); });
  btnAutoIntro.addEventListener("click", () => { state.autoIntro = !state.autoIntro; storeSet(STORE_KEYS.autoIntro, state.autoIntro); syncOptLabels(); });
  function setCleanIntroEnabled(nextVal) {
    state.cleanIntro = Boolean(nextVal);
    storeSet(STORE_KEYS.cleanIntro, state.cleanIntro);
    try { if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) chrome.storage.local.set({ [STORE_KEYS.cleanIntro]: state.cleanIntro }); } catch {}
    syncOptLabels();
  }
  btnCleanIntro.addEventListener("click", () => { setCleanIntroEnabled(!state.cleanIntro); tone(760, 0.05, "triangle", 0.03); });
  btnModalAutoIntro.addEventListener("click", () => btnAutoIntro.click());
  btnDisclaimer.addEventListener("click", () => { state.hideDisclaimer = !state.hideDisclaimer; storeSet(STORE_KEYS.hideDisclaimer, state.hideDisclaimer); syncOptLabels(); syncDocumentVars(); });
  syncOptLabels();
  btnOptGlass.addEventListener("click", () => { state.optGlass = !state.optGlass; storeSet(STORE_KEYS.optGlass, state.optGlass); syncOptLabels(); syncDocumentVars(); });
  btnOptBorders.addEventListener("click", () => { state.optBorders = !state.optBorders; storeSet(STORE_KEYS.optBorders, state.optBorders); syncOptLabels(); syncDocumentVars(); });
  btnOptSeam.addEventListener("click", () => { state.optSeam = !state.optSeam; storeSet(STORE_KEYS.optSeam, state.optSeam); syncOptLabels(); syncDocumentVars(); });
  btnOptCodeGlass.addEventListener("click", () => { state.optCodeGlass = !state.optCodeGlass; storeSet(STORE_KEYS.optCodeGlass, state.optCodeGlass); if (state.optCodeGlass) { scannedCodeAnchors = new WeakSet(); scanSeamlessChat(); } syncOptLabels(); syncDocumentVars(); });
  btnOptSweeper.addEventListener("click", () => { state.optSweeper = !state.optSweeper; storeSet(STORE_KEYS.optSweeper, state.optSweeper); syncOptLabels(); scanSeamlessChat(); });
  btnOptAll.addEventListener("click", () => {
    const anyOn = state.optGlass || state.optBorders || state.optSeam || state.optCodeGlass || state.optSweeper || state.sound || state.autoIntro;
    const next = !anyOn;
    state.optGlass = next; storeSet(STORE_KEYS.optGlass, next);
    state.optBorders = next; storeSet(STORE_KEYS.optBorders, next);
    state.optSeam = next; storeSet(STORE_KEYS.optSeam, next);
    state.optCodeGlass = next; storeSet(STORE_KEYS.optCodeGlass, next);
    state.optSweeper = next; storeSet(STORE_KEYS.optSweeper, next);
    state.sound = next; storeSet(STORE_KEYS.sound, next);
    state.autoIntro = next; storeSet(STORE_KEYS.autoIntro, next);
    syncOptLabels(); syncDocumentVars(); scanSeamlessChat();
  });

  dimSlider.addEventListener("input", () => { state.dim = clampNum(dimSlider.value, 0, 80, 18); dimVal.textContent = state.dim + "%"; storeSet(STORE_KEYS.dim, state.dim); syncDocumentVars(); activeCanvasUnmount?.setDim(state.dim); });
  bgBlurSlider.addEventListener("input", () => { state.bgBlur = clampNum(bgBlurSlider.value, 0, 18, 0); bgBlurVal.textContent = state.bgBlur + "px"; storeSet(STORE_KEYS.bgBlur, state.bgBlur); syncDocumentVars(); });
  glassAlphaSlider.addEventListener("input", () => { state.glassAlpha = clampNum(glassAlphaSlider.value, 0, 100, 0); glassAlphaVal.textContent = state.glassAlpha + "%"; storeSet(STORE_KEYS.glassAlpha, state.glassAlpha); syncDocumentVars(); });
  sidebarBlurSlider.addEventListener("input", () => {
    state.sidebarBlur = clampNum(sidebarBlurSlider.value, 0, 32, 8);
    sidebarBlurVal.textContent = state.sidebarBlur + "px";
    storeSet(STORE_KEYS.sidebarBlur, state.sidebarBlur);
    document.documentElement.style.setProperty("--ev-sidebar-blur", state.sidebarBlur + "px");
    document.documentElement.style.setProperty("--ev-sidebar-tint", state.sidebarBlur <= 0 ? "0" : (0.14 + (state.sidebarBlur / 32) * 0.48).toFixed(3));
  });
  glassBlurSlider.addEventListener("input", () => { state.glassBlur = clampNum(glassBlurSlider.value, 0, 24, 8); glassBlurVal.textContent = state.glassBlur + "px"; storeSet(STORE_KEYS.glassBlur, state.glassBlur); syncDocumentVars(); });
  setVolSlider.addEventListener("input", () => setIntroVolume(setVolSlider.value));
  volSlider.addEventListener("input", () => setIntroVolume(volSlider.value));
  btnVolDown.addEventListener("click", () => setIntroVolume(state.introVol - 15));
  btnVolUp.addEventListener("click", () => setIntroVolume(state.introVol + 15));
  btnMuteVideo.addEventListener("click", () => { if (state.stage === "video") { introVideo.muted = !introVideo.muted; btnMuteVideo.textContent = (introVideo.muted || state.introVol === 0) ? "🔇 Tắt" : "🔊 Bật"; } });
  btnSkipVideo.addEventListener("click", () => { stopIntroHard({ abort: true }); showStage("boot"); });
  btnLaunchIntro.addEventListener("click", () => { const id = pendingBlockedIntroId; pendingBlockedIntroId = null; btnLaunchIntro.classList.remove("show"); state.introAborted = false; if (id) startIntroById(id); else showStage("boot"); });
  btnSkipPreload.addEventListener("click", () => { state.introAborted = true; stopIntroHard({ abort: true }); showStage("boot"); });
  btnGrant.addEventListener("click", () => { tone(860, 0.07, "triangle", 0.05, 1280); showStage("verify"); });

  btnOpenHub.addEventListener("click", () => window.open(HUB_BASE, "_blank", "noopener,noreferrer"));
  btnDownloadTheme.addEventListener("click", () => downloadThemeByInput(idInput.value));
  idInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); downloadThemeByInput(idInput.value); } });
  btnPrevMode.addEventListener("click", () => { state.focusIdx--; tone(660, 0.05, "triangle", 0.03); updateCarousel(); });
  btnNextMode.addEventListener("click", () => { state.focusIdx++; tone(780, 0.05, "triangle", 0.03); updateCarousel(); });
  function finishWithUiSync(onReady) {
    syncFill.style.width = "18%";
    syncLabel.textContent = "Đang đồng bộ giao diện...";
    syncCurtain.classList.add("show");
    showStage("hidden");
    setTimeout(() => { syncFill.style.width = "55%"; if (isHudActive()) scanSeamlessChat(); }, 120);
    setTimeout(() => { syncFill.style.width = "90%"; if (isHudActive()) scanSeamlessChat(); }, 380);
    setTimeout(() => {
      syncFill.style.width = "100%";
      syncLabel.textContent = "Hoàn tất!";
      if (isHudActive()) scanSeamlessChat();
      setTimeout(() => { syncCurtain.classList.remove("show"); if (onReady) onReady(); }, 180);
    }, 640);
  }
  btnApplyMode.addEventListener("click", () => {
    const cur = state.downloadedThemes[state.focusIdx];
    if (!cur) return;
    applyDownloadedTheme(cur.id);
    tone(420, 0.18, "sawtooth", 0.03, 960);
    finishWithUiSync();
  });
  btnDeleteCard.addEventListener("click", () => {
    const cur = state.downloadedThemes[state.focusIdx];
    if (!cur) return;
    if (state.activeMode.kind === "theme" && state.activeMode.id === cur.id) stopActiveBackground();
    state.downloadedThemes = state.downloadedThemes.filter((t) => t.id !== cur.id);
    persistDownloaded();
    setHubStatus(`Đã xóa nền "${cur.name}" khỏi máy.`);
    updateCarousel();
  });
  btnStopBg.addEventListener("click", stopActiveBackground);

  // Media Vault Modal Events
  plTabBtns.forEach((b) => b.addEventListener("click", () => setMediaTab(b.dataset.plTab)));
  btnPlClose.addEventListener("click", () => setMediaModalOpen(false));
  plBackdrop.addEventListener("click", (e) => { if (e.target === plBackdrop) setMediaModalOpen(false); });
  introDropzone.addEventListener("click", () => introFileInput.click());
  bgDropzone.addEventListener("click", () => bgFileInput.click());
  async function handleIntroFiles(files) {
    for (const f of Array.from(files || [])) state.introList.push(await saveMediaFile(f, "intro"));
    setupBanner.classList.remove("show"); renderIntroList();
  }
  async function handleBgFiles(files) {
    const f = files && files[0];
    if (f) { state.bgList.push(await saveMediaFile(f, "bg")); renderBgVideoList(); }
  }
  introFileInput.addEventListener("change", (e) => { const fs = e.target.files; handleIntroFiles(fs); introFileInput.value = ""; });
  bgFileInput.addEventListener("change", (e) => { const fs = e.target.files; handleBgFiles(fs); bgFileInput.value = ""; });
  [introDropzone, bgDropzone].forEach((dz) => {
    ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.add("drag"); }));
    ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.remove("drag"); }));
  });
  introDropzone.addEventListener("drop", (e) => handleIntroFiles(e.dataTransfer?.files));
  bgDropzone.addEventListener("drop", (e) => handleBgFiles(e.dataTransfer?.files));

  function saveProfileInputs() {
    state.ownerName = ownerNameIn.value.trim() || "USER";
    state.ownerDevice = ownerDeviceIn.value.trim() || "DESKTOP // WORKSTATION";
    state.ownerLevel = ownerLevelIn.value.trim() || "OMEGA-01";
    storeSet(STORE_KEYS.ownerName, state.ownerName);
    storeSet(STORE_KEYS.ownerDevice, state.ownerDevice);
    storeSet(STORE_KEYS.ownerLevel, state.ownerLevel);
  }
  btnPlSaveClose.addEventListener("click", () => { saveProfileInputs(); setMediaModalOpen(false); });
  btnPlRunNow.addEventListener("click", () => { saveProfileInputs(); setMediaModalOpen(false); showStage("preload"); });

  window.addEventListener("keydown", (e) => {
    if (e.altKey && (e.key === "e" || e.key === "E")) { e.preventDefault(); showStage(state.stage === "hidden" ? "fabricator" : "hidden"); }
    else if (e.key === "Escape") { if (ciActive) closeCleanWelcomeIntro(); else if (state.mediaModalOpen) setMediaModalOpen(false); else if (state.stage === "video" || state.stage === "preload") { stopIntroHard({ abort: true }); showStage("boot"); } else if (state.stage !== "hidden") { stopIntroHard({ abort: true }); showStage("hidden"); } }
    else if (state.stage === "preload" && (e.key === " " || e.key === "Enter") && btnLaunchIntro.classList.contains("show")) { e.preventDefault(); btnLaunchIntro.click(); }
    else if (state.stage === "fabricator" && e.key === "ArrowLeft") { e.preventDefault(); btnPrevMode.click(); }
    else if (state.stage === "fabricator" && e.key === "ArrowRight") { e.preventDefault(); btnNextMode.click(); }
    else if (state.stage === "video" && (e.key === "ArrowDown" || e.key === "-")) { e.preventDefault(); setIntroVolume(state.introVol - 10); }
    else if (state.stage === "video" && (e.key === "ArrowUp" || e.key === "+" || e.key === "=")) { e.preventDefault(); setIntroVolume(state.introVol + 10); }
  });
  window.addEventListener("beforeunload", () => { stopIntroHard(); releaseVideo(bgVideoEl, "bg"); unmountCanvasTheme(); });

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  applyHudMode(state.hudMode);

  Promise.all([listMediaMeta("bg"), listMediaMeta("intro")]).then(async ([bgMeta, introMeta]) => {
    state.bgList = bgMeta;
    state.introList = introMeta;
    renderIntroList();
    renderBgVideoList();

    if (state.activeMode.kind === "theme" && state.activeMode.id && getDownloadedTheme(state.activeMode.id)) {
      applyDownloadedTheme(state.activeMode.id);
    } else if (state.activeMode.kind === "video" && state.activeMode.id) {
      const m = state.bgList.find((x) => x.id === state.activeMode.id);
      if (m) await applyPersonalBgVideo(m);
    }

    if (!state.onboarded) {
      openFirstRunOnboarding();
    } else if (state.hudMode === "clean") {
      if (state.cleanIntro) playCleanWelcomeIntro();
    } else if (state.autoIntro) {
      if (state.introList.length > 0) showStage("preload");
      else setMediaModalOpen(true, true);
    }
  });

  // Cross-origin Web Hub -> AI Tab sync via chrome.storage.local
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get([STORE_KEYS.downloaded, STORE_KEYS.hudMode, STORE_KEYS.cleanIntro, STORE_KEYS.onboarded, STORE_KEYS.ownerName], (res) => {
      if (!res) return;
      if (Array.isArray(res[STORE_KEYS.downloaded]) && res[STORE_KEYS.downloaded].length) {
        const merged = [...res[STORE_KEYS.downloaded]];
        for (const t of state.downloadedThemes) {
          if (t && t.id && !merged.some((x) => x && x.id === t.id)) merged.push(t);
        }
        state.downloadedThemes = merged;
        try { localStorage.setItem(STORE_KEYS.downloaded, JSON.stringify(merged)); } catch {}
        if (state.stage === "fabricator") updateCarousel();
      }
      if (res[STORE_KEYS.hudMode] && ["clean", "ev", "jarvis"].includes(res[STORE_KEYS.hudMode]) && res[STORE_KEYS.hudMode] !== state.hudMode) {
        applyHudMode(res[STORE_KEYS.hudMode]);
      }
      if (typeof res[STORE_KEYS.cleanIntro] === "boolean" && res[STORE_KEYS.cleanIntro] !== state.cleanIntro) {
        state.cleanIntro = res[STORE_KEYS.cleanIntro];
        storeSet(STORE_KEYS.cleanIntro, state.cleanIntro);
        syncOptLabels();
      }
      if (res[STORE_KEYS.onboarded] === true && !state.onboarded) {
        state.onboarded = true;
        storeSet(STORE_KEYS.onboarded, true);
      }
      if (typeof res[STORE_KEYS.ownerName] === "string" && res[STORE_KEYS.ownerName].trim()) {
        state.ownerName = res[STORE_KEYS.ownerName].trim();
        storeSet(STORE_KEYS.ownerName, state.ownerName);
      }
    });
    if (chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local" || !changes) return;
        if (changes[STORE_KEYS.downloaded] && Array.isArray(changes[STORE_KEYS.downloaded].newValue)) {
          state.downloadedThemes = changes[STORE_KEYS.downloaded].newValue;
          try { localStorage.setItem(STORE_KEYS.downloaded, JSON.stringify(state.downloadedThemes)); } catch {}
          if (state.stage === "fabricator") updateCarousel();
          else if (state.downloadedThemes[0]) setSyncToast(`✓ Đã đồng bộ nền "${state.downloadedThemes[0].name}" từ Web Hub!`, 100);
        }
        if (changes[STORE_KEYS.hudMode] && changes[STORE_KEYS.hudMode].newValue) {
          const nm = changes[STORE_KEYS.hudMode].newValue;
          if (["clean", "ev", "jarvis"].includes(nm) && nm !== state.hudMode) applyHudMode(nm);
        }
        if (changes[STORE_KEYS.cleanIntro] && typeof changes[STORE_KEYS.cleanIntro].newValue === "boolean") {
          state.cleanIntro = changes[STORE_KEYS.cleanIntro].newValue;
          storeSet(STORE_KEYS.cleanIntro, state.cleanIntro);
          syncOptLabels();
        }
      });
    }
  }

  // Extension Popup <-> N.E.X.U.S. HUD Bridge
  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "EV_POPUP_ACTION") {
        if (msg.action === "fabricator") showStage(state.stage === "hidden" ? "fabricator" : "hidden");
        else if (msg.action === "intro") { if (state.hudMode === "clean") { showStage("hidden"); playCleanWelcomeIntro(); } else if (state.introList.length) showStage("preload"); else setMediaModalOpen(true, true); }
        else if (msg.action === "verify") showStage("verify");
        else if (msg.action === "media") setMediaModalOpen(true, false);
        else if (msg.action === "stop_bg") stopActiveBackground();
        else if (msg.action === "set_mode" && msg.hudMode) applyHudMode(msg.hudMode);
        else if (msg.action === "set_clean_intro") setCleanIntroEnabled(msg.cleanIntro);
        sendResponse({ ok: true, hudMode: state.hudMode, cleanIntro: state.cleanIntro });
      } else if (msg.type === "EV_POPUP_STATUS") {
        sendResponse({ ok: true, active: isHudActive(), mode: state.activeMode, hudMode: state.hudMode, cleanIntro: state.cleanIntro, site: SITE.name, version: SCRIPT_VERSION });
      }
    });
  }
})();