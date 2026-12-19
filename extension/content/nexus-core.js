/* N.E.X.U.S. // Universal - Content Core (MV3)
 * Zero innerHTML / Zero eval / Zero heavy MutationObserver polling.
 * 3 lazy-loaded modes: Clean, E.V. (DODC Brand New Day 3-Phase Scan), J.A.R.V.I.S. (Arc Reactor).
 * Bulletproof Intro Video cancellation via monotonic introSessionToken + DOM <video> removal.
 */
(function () {
  "use strict";

  if (window.top !== window.self) return;
  if (document.documentElement.dataset.nexusMounted === "1") return;
  document.documentElement.dataset.nexusMounted = "1";

  const STORAGE_KEYS = {
    config: "nexus_config_v1",
    remoteCatalog: "nexus_remote_catalog_v1",
    customThemes: "nexus_custom_themes_v1"
  };

  const DEFAULT_CONFIG = {
    enabled: true,
    mode: "clean",
    themeId: "FIREFLIES",
    bgKind: "theme",
    glassOpacity: 16,
    canvasOpacity: 72,
    oledDim: 14,
    blurPx: 6,
    speed: 1.0,
    showWelcome: true,
    showSeam: true,
    showCornerBtn: false,
    autoIntro: false,
    introVol: 55,
    operatorName: "OPERATOR",
    assistantName: "J.A.R.V.I.S.",
    hubUrl: "https://minhduy0605.github.io/nexus-universal/"
  };

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null) continue;
        if (k === "class") node.className = String(v);
        else if (k === "text") node.textContent = String(v);
        else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, String(v));
      }
    }
    if (Array.isArray(children)) {
      for (const c of children) {
        if (c === null || c === undefined) continue;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  function svgEl(tag, attrs, children) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    if (Array.isArray(children)) {
      for (const c of children) {
        if (c) node.appendChild(c);
      }
    }
    return node;
  }

  function detectSite() {
    const h = location.hostname.toLowerCase();
    if (h.includes("gemini.google.com")) return { id: "gemini", name: "GEMINI-NODE", sidebarSel: "bard-sidenav, side-navigation-v2, mat-sidenav, .mat-drawer" };
    if (h.includes("claude.ai")) return { id: "claude", name: "CLAUDE-NODE", sidebarSel: "nav, aside" };
    if (h.includes("chatgpt.com") || h.includes("chat.openai.com")) return { id: "chatgpt", name: "GPT-NODE", sidebarSel: "#stage-slideover-sidebar, nav" };
    if (h.includes("deepseek.com")) return { id: "deepseek", name: "DEEPSEEK-NODE", sidebarSel: "aside, nav" };
    return { id: "generic", name: "AI-NODE", sidebarSel: "aside, nav" };
  }

  const SITE = detectSite();

  // =========================================================================
  // INDEXEDDB MEDIA STORE (Metadata separated from Blobs - zero RAM bloat)
  // =========================================================================
  const MEDIA_DB_NAME = "nexus_universal_media_v1";
  const STORE_META = "media_meta";
  const STORE_BLOBS = "media_blobs";

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(MEDIA_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META, { keyPath: "id" });
        if (!db.objectStoreNames.contains(STORE_BLOBS)) db.createObjectStore(STORE_BLOBS, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function listMediaMeta(kind) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, "readonly");
      const req = tx.objectStore(STORE_META).getAll();
      req.onsuccess = () => resolve((req.result || []).filter((m) => !kind || m.kind === kind));
      req.onerror = () => reject(req.error);
    });
  }

  async function saveMediaFile(file, kind) {
    const db = await openMediaDB();
    const id = `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const meta = { id, kind, name: file.name, size: file.size, type: file.type || "video/mp4", createdAt: Date.now() };
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_META, STORE_BLOBS], "readwrite");
      tx.objectStore(STORE_META).put(meta);
      tx.objectStore(STORE_BLOBS).put({ id, blob: file });
      tx.oncomplete = () => resolve(meta);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getMediaBlob(id) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, "readonly");
      const req = tx.objectStore(STORE_BLOBS).get(id);
      req.onsuccess = () => resolve(req.result ? req.result.blob : null);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteMediaById(id) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_META, STORE_BLOBS], "readwrite");
      tx.objectStore(STORE_META).delete(id);
      tx.objectStore(STORE_BLOBS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  // =========================================================================
  // RUNTIME STATE
  // =========================================================================
  let config = Object.assign({}, DEFAULT_CONFIG);
  let activeThemeSpec = null;
  let canvasHandle = null;
  let bgRootEl = null;
  let bgCanvasEl = null;
  let bgVideoEl = null;
  let bgVideoUrl = null;
  let seamEl = null;
  let cornerBtnHost = null;

  // Bulletproof Intro Video cancellation state
  let introSessionToken = 0;
  let activeIntroHost = null;
  let activeIntroVideo = null;
  let activeIntroUrl = null;
  let activeWelcomeHost = null;
  let welcomeTimers = [];

  function clearWelcomeTimers() {
    for (const id of welcomeTimers) clearTimeout(id);
    welcomeTimers = [];
  }

  function syncCssVars() {
    const root = document.documentElement;
    if (!config.enabled) {
      root.classList.remove("nexus-on");
      return;
    }
    root.classList.add("nexus-on");
    const accent = (activeThemeSpec && activeThemeSpec.accentColor) || (config.mode === "jarvis" ? "#38bdf8" : "#00e5ff");
    const accentRgb = (activeThemeSpec && activeThemeSpec.accentRgb) || (config.mode === "jarvis" ? "56, 189, 248" : "0, 229, 255");
    const secondary = (activeThemeSpec && activeThemeSpec.secondaryColor) || (config.mode === "jarvis" ? "#f59e0b" : "#ff2a45");
    const ga = Math.max(0.08, Math.min(0.92, (config.glassOpacity || 42) / 100));
    const ca = Math.max(0.30, Math.min(0.95, (config.canvasOpacity || 76) / 100));
    root.style.setProperty("--nx-accent", accent);
    root.style.setProperty("--nx-accent-rgb", accentRgb);
    root.style.setProperty("--nx-secondary", secondary);
    root.style.setProperty("--nx-glass-a", ga.toFixed(2));
    root.style.setProperty("--nx-glass-a2", Math.min(0.94, ga + 0.14).toFixed(2));
    root.style.setProperty("--nx-canvas-a", ca.toFixed(2));
    root.style.setProperty("--nx-blur", `${Math.max(0, Math.min(16, Number(config.blurPx) || 0))}px`);
    root.style.setProperty("--nx-dim", ((Number(config.oledDim) || 40) / 100).toFixed(2));
  }

  // =========================================================================
  // BACKGROUND ENGINE (Canvas 24fps or Local Video)
  // =========================================================================
  function ensureBgRoot() {
    if (!document.body) return null;
    if (!bgRootEl || !bgRootEl.isConnected) {
      bgRootEl = el("div", { id: "nexus-bg-root" }, [
        (bgCanvasEl = el("canvas", { id: "nexus-bg-canvas" })),
        el("div", { id: "nexus-bg-dim" })
      ]);
      document.body.prepend(bgRootEl);
    }
    if (!seamEl || !seamEl.isConnected) {
      seamEl = el("div", { id: "nexus-energy-seam" });
      document.body.appendChild(seamEl);
    }
    return bgRootEl;
  }

  function stopBgVideo() {
    if (bgVideoEl) {
      try {
        bgVideoEl.pause();
        bgVideoEl.muted = true;
        bgVideoEl.removeAttribute("src");
        bgVideoEl.load();
      } catch {}
      bgVideoEl.remove();
      bgVideoEl = null;
    }
    if (bgVideoUrl) {
      try { URL.revokeObjectURL(bgVideoUrl); } catch {}
      bgVideoUrl = null;
    }
  }

  function unmountThemeCanvas() {
    if (typeof canvasHandle === "function") {
      try { canvasHandle(); } catch {}
    } else if (canvasHandle && typeof canvasHandle.unmount === "function") {
      try { canvasHandle.unmount(); } catch {}
    }
    canvasHandle = null;
  }

  async function resolveThemeSpec(themeId) {
    const safeId = String(themeId || "FIREFLIES").toUpperCase();
    // 1. Check custom themes in chrome.storage.local
    const stored = await chrome.storage.local.get([STORAGE_KEYS.customThemes, STORAGE_KEYS.remoteCatalog]);
    const custom = stored[STORAGE_KEYS.customThemes] || {};
    if (custom[safeId]) return custom[safeId];

    // 2. Try bundled offline extension theme JSON (instant, 0 network latency)
    try {
      const localUrl = chrome.runtime.getURL(`data/themes/${safeId}.json`);
      const res = await fetch(localUrl);
      if (res.ok) return await res.json();
    } catch {}

    // 3. Fallback to remote catalog on GitHub Pages via background worker
    const remote = stored[STORAGE_KEYS.remoteCatalog];
    if (remote && Array.isArray(remote.themes)) {
      const entry = remote.themes.find((t) => t.id === safeId);
      if (entry && entry.file) {
        const url = remote.hubUrl + entry.file.replace(/^\/+/, "");
        const resp = await chrome.runtime.sendMessage({ type: "NEXUS_FETCH_REMOTE_THEME", url });
        if (resp && resp.ok && resp.spec) return resp.spec;
      }
    }
    return null;
  }

  async function applyBackground() {
    if (!config.enabled || config.bgKind === "none") {
      unmountThemeCanvas();
      stopBgVideo();
      if (bgRootEl) bgRootEl.style.display = "none";
      if (seamEl) seamEl.classList.remove("visible");
      syncCssVars();
      return;
    }

    if (!ensureBgRoot()) return;
    bgRootEl.style.display = "block";

    if (config.bgKind === "video" && config.bgVideoId) {
      unmountThemeCanvas();
      if (bgCanvasEl) bgCanvasEl.style.display = "none";
      const blob = await getMediaBlob(config.bgVideoId).catch(() => null);
      if (!blob) {
        config.bgKind = "theme";
      } else {
        stopBgVideo();
        bgVideoUrl = URL.createObjectURL(blob);
        bgVideoEl = el("video", { id: "nexus-bg-video", autoplay: "", loop: "", muted: "", playsinline: "" });
        bgVideoEl.muted = true;
        bgVideoEl.src = bgVideoUrl;
        bgRootEl.prepend(bgVideoEl);
        bgVideoEl.play().catch(() => {});
        syncCssVars();
        updateSeamPosition();
        return;
      }
    }

    stopBgVideo();
    if (bgCanvasEl) bgCanvasEl.style.display = "block";
    const spec = await resolveThemeSpec(config.themeId);
    if (!spec || !window.NexusThemeEngine) return;

    activeThemeSpec = spec;
    syncCssVars();
    unmountThemeCanvas();

    const ctx = bgCanvasEl.getContext("2d", { alpha: false });
    canvasHandle = window.NexusThemeEngine.mount(bgCanvasEl, ctx, spec, {
      speed: config.speed,
      dim: 0
    });
    updateSeamPosition();
    setTimeout(updateSeamPosition, 600);
    setTimeout(updateSeamPosition, 1600);
    setTimeout(updateSeamPosition, 3200);
  }

  // Lightweight sidebar seam update (no continuous MutationObserver!)
  function updateSeamPosition() {
    if (!seamEl) return;
    if (!config.enabled || !config.showSeam) {
      seamEl.classList.remove("visible");
      return;
    }
    const side = document.querySelector(SITE.sidebarSel);
    if (!side) {
      seamEl.classList.remove("visible");
      return;
    }
    const r = side.getBoundingClientRect();
    if (r.width >= 150 && r.height >= 200 && r.right > 80 && r.right < window.innerWidth * 0.45) {
      seamEl.style.left = `${Math.round(r.right)}px`;
      seamEl.classList.add("visible");
    } else {
      seamEl.classList.remove("visible");
    }
  }

  // =========================================================================
  // BULLETPROOF INTRO VIDEO PLAYER (Zero Phantom Audio on Skip)
  // =========================================================================
  function killIntroImmediately() {
    introSessionToken++;
    if (activeIntroVideo) {
      try {
        activeIntroVideo.pause();
        activeIntroVideo.muted = true;
        activeIntroVideo.volume = 0;
        activeIntroVideo.removeAttribute("src");
        activeIntroVideo.load();
      } catch {}
      activeIntroVideo.remove();
      activeIntroVideo = null;
    }
    if (activeIntroUrl) {
      try { URL.revokeObjectURL(activeIntroUrl); } catch {}
      activeIntroUrl = null;
    }
    if (activeIntroHost) {
      activeIntroHost.remove();
      activeIntroHost = null;
    }
    if (canvasHandle && !document.hidden) canvasHandle.resume();
  }

  async function playLocalIntroVideo(onComplete) {
    killIntroImmediately();
    const myToken = ++introSessionToken;
    const list = await listMediaMeta("intro").catch(() => []);
    if (myToken !== introSessionToken) return;
    if (!list.length) {
      if (typeof onComplete === "function") onComplete();
      return;
    }
    const chosen = list[Math.floor(Math.random() * list.length)];
    const blob = await getMediaBlob(chosen.id).catch(() => null);
    if (myToken !== introSessionToken) return;
    if (!blob) {
      if (typeof onComplete === "function") onComplete();
      return;
    }

    if (canvasHandle) canvasHandle.pause();

    const host = el("div", { id: "nexus-intro-host" });
    host.style.cssText = "position:fixed;inset:0;z-index:2147483646;";
    const sr = host.attachShadow({ mode: "open" });

    const style = el("style", {
      text: `
        .wrap{position:fixed;inset:0;background:#02040a;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;}
        video{width:100%;height:100%;object-fit:cover;}
        .bar{position:fixed;bottom:24px;right:24px;display:flex;gap:10px;align-items:center;z-index:2;}
        button{background:rgba(8,12,22,.78);color:#e2f8ff;border:1px solid rgba(0,229,255,.45);border-radius:999px;padding:8px 16px;font-size:13px;cursor:pointer;backdrop-filter:blur(6px);}
        button:hover{background:rgba(0,229,255,.18);}
      `
    });

    const video = el("video", { playsinline: "" });
    const blobUrl = URL.createObjectURL(blob);
    activeIntroUrl = blobUrl;
    activeIntroVideo = video;
    activeIntroHost = host;

    video.volume = Math.max(0, Math.min(1, (config.introVol || 55) / 100));
    video.muted = video.volume === 0;
    video.src = blobUrl;

    // Permanent play guard: if this token was cancelled, silence and destroy immediately
    video.addEventListener("play", () => {
      if (myToken !== introSessionToken) {
        try { video.pause(); video.muted = true; video.volume = 0; video.removeAttribute("src"); video.load(); video.remove(); } catch {}
      }
    });

    const skip = () => {
      killIntroImmediately();
      if (typeof onComplete === "function") onComplete();
    };

    video.addEventListener("ended", skip, { once: true });
    video.addEventListener("error", skip, { once: true });

    const btnMute = el("button", {
      text: video.muted ? "Tắt tiếng" : "Bật tiếng",
      onClick: () => {
        video.muted = !video.muted;
        btnMute.textContent = video.muted ? "Tắt tiếng" : "Bật tiếng";
      }
    });
    const btnSkip = el("button", { text: "Vào thẳng →", onClick: skip });

    const wrap = el("div", { class: "wrap" }, [
      video,
      el("div", { class: "bar" }, [btnMute, btnSkip])
    ]);
    sr.appendChild(style);
    sr.appendChild(wrap);
    document.documentElement.appendChild(host);

    const onEsc = (e) => {
      if (e.key === "Escape") {
        window.removeEventListener("keydown", onEsc);
        skip();
      }
    };
    window.addEventListener("keydown", onEsc);

    try {
      await video.play();
      if (myToken !== introSessionToken) killIntroImmediately();
    } catch {
      if (myToken === introSessionToken) {
        video.muted = true;
        btnMute.textContent = "Tắt tiếng";
        video.play().catch(skip);
      }
    }
  }

  // =========================================================================
  // 3 LAZY-LOADED WELCOME / BOOT MODES (Clean / E.V. DODC / J.A.R.V.I.S.)
  // =========================================================================
  function destroyWelcomeOverlay() {
    clearWelcomeTimers();
    if (activeWelcomeHost) {
      activeWelcomeHost.remove();
      activeWelcomeHost = null;
    }
  }

  function getGreetingByHour() {
    const h = new Date().getHours();
    if (h < 12) return "Chào buổi sáng";
    if (h < 18) return "Chào buổi chiều";
    return "Chào buổi tối";
  }

  function generateDynamicEvMetrics() {
    const hex = () => Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, "0");
    return {
      sessionHash: `NX-${hex()}-${Math.floor(10 + Math.random() * 89)}`,
      latencyMs: Math.max(12, Math.round(performance.now())),
      dnaMatch: (98.41 + Math.random() * 1.55).toFixed(2) + "%",
      dnaSeq: `ARACHNID-616 // ${hex()}`,
      bpm: Math.floor(64 + Math.random() * 21)
    };
  }

  function runWelcomeOverlay(modeOverride) {
    destroyWelcomeOverlay();
    const mode = modeOverride || config.mode || "clean";
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--nx-accent").trim() || "#00e5ff";

    const host = el("div", { id: "nexus-welcome-host" });
    host.style.cssText = "position:fixed;inset:0;z-index:2147483645;pointer-events:auto;";
    const sr = host.attachShadow({ mode: "open" });
    activeWelcomeHost = host;

    const fadeOutAndDestroy = (delayMs) => {
      welcomeTimers.push(setTimeout(() => {
        const root = sr.querySelector(".nx-stage");
        if (root) root.classList.add("out");
        welcomeTimers.push(setTimeout(destroyWelcomeOverlay, 320));
      }, delayMs));
    };

    // --- MODE 1: CLEAN (Minimal 0.95s OLED Greeting + Light Sweep) ---
    if (mode === "clean") {
      const style = el("style", {
        text: `
          .nx-stage{position:fixed;inset:0;background:rgba(4,7,14,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;color:#eef7ff;opacity:1;transition:opacity .3s ease;}
          .nx-stage.out{opacity:0;pointer-events:none;}
          .title{font-size:24px;font-weight:600;letter-spacing:.4px;opacity:0;transform:translateY(8px);animation:up .45s ease forwards;}
          .sub{margin-top:6px;font-size:12px;letter-spacing:2.4px;text-transform:uppercase;color:${accent};opacity:.85;}
          .sweep{margin-top:18px;width:180px;height:1.5px;background:rgba(255,255,255,.12);overflow:hidden;border-radius:2px;}
          .sweep i{display:block;width:65%;height:100%;background:linear-gradient(90deg,transparent,${accent},transparent);animation:run .85s ease forwards;}
          @keyframes up{to{opacity:1;transform:translateY(0);}}
          @keyframes run{from{transform:translateX(-110%);}to{transform:translateX(190%);}}
        `
      });
      const op = (config.operatorName || "").trim();
      const greet = op && op !== "OPERATOR" ? `${getGreetingByHour()}, ${op}` : getGreetingByHour();
      const stage = el("div", { class: "nx-stage", onClick: destroyWelcomeOverlay }, [
        el("div", { class: "title", text: greet }),
        el("div", { class: "sub", text: `N.E.X.U.S. // ${SITE.name}` }),
        el("div", { class: "sweep" }, [el("i")])
      ]);
      sr.appendChild(style);
      sr.appendChild(stage);
      document.documentElement.appendChild(host);
      fadeOutAndDestroy(950);
      return;
    }

    // --- MODE 2: E.V. (DODC Brand New Day 3-Phase Dynamic Biometric Scan) ---
    if (mode === "ev") {
      const m = generateDynamicEvMetrics();
      const style = el("style", {
        text: `
          .nx-stage{position:fixed;inset:0;background:rgba(3,6,12,.90);display:flex;align-items:center;justify-content:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#e6f6ff;opacity:1;transition:opacity .3s ease;}
          .nx-stage.out{opacity:0;pointer-events:none;}
          .card{width:min(440px,90vw);padding:22px 24px;border-radius:18px;background:rgba(8,14,26,.82);border:1px solid rgba(0,229,255,.38);box-shadow:0 18px 50px rgba(0,0,0,.6);}
          .top{display:flex;justify-content:space-between;font-size:11px;letter-spacing:1.6px;color:${accent};margin-bottom:14px;}
          .body{display:flex;gap:18px;align-items:center;}
          .scan-box{position:relative;width:96px;height:126px;flex:none;border-radius:12px;border:1px solid rgba(0,229,255,.28);background:rgba(0,229,255,.04);overflow:hidden;display:flex;align-items:center;justify-content:center;}
          .laser{position:absolute;left:0;right:0;height:2px;background:${accent};box-shadow:0 0 12px ${accent};animation:beam 1.5s linear infinite;}
          .metrics{flex:1;display:flex;flex-direction:column;gap:10px;}
          .row{padding:7px 10px;border-radius:8px;background:rgba(255,255,255,.03);border-left:2px solid rgba(255,255,255,.15);transition:border-color .2s,background .2s;}
          .row.ok{border-left-color:#00ff88;background:rgba(0,255,136,.06);}
          .k{font-size:10px;letter-spacing:1.4px;color:rgba(226,248,255,.6);}
          .v{font-size:12px;font-weight:600;margin-top:2px;color:#fff;}
          .foot{margin-top:14px;display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:1.5px;}
          .status{color:${accent};font-weight:700;}
          .status.done{color:#00ff88;}
          .skip{background:none;border:none;color:rgba(255,255,255,.5);font-size:11px;cursor:pointer;}
          @keyframes beam{0%{top:4%;}50%{top:92%;}100%{top:4%;}}
        `
      });

      const silhouette = svgEl("svg", { viewBox: "0 0 80 110", width: "68", height: "94" }, [
        svgEl("circle", { cx: "40", cy: "22", r: "11", fill: "none", stroke: accent, "stroke-width": "1.5" }),
        svgEl("path", { d: "M22 44 C22 36, 58 36, 58 44 L54 78 L46 78 L46 102 L34 102 L34 78 L26 78 Z", fill: "none", stroke: accent, "stroke-width": "1.5", "stroke-dasharray": "3 2" }),
        svgEl("path", { d: "M28 52 L52 52 M31 62 L49 62 M40 34 L40 76", stroke: "rgba(0,229,255,0.45)", "stroke-width": "1" })
      ]);

      const r1v = el("div", { class: "v", text: `${SITE.name} · ${m.sessionHash} (${m.latencyMs}ms)` });
      const r2v = el("div", { class: "v", text: "SCANNING STRAND..." });
      const r3v = el("div", { class: "v", text: "CHECKING SYNAPSE..." });
      const r1 = el("div", { class: "row ok" }, [el("div", { class: "k", text: "01 // NODE & SESSION" }), r1v]);
      const r2 = el("div", { class: "row" }, [el("div", { class: "k", text: "02 // BIOMETRIC & DNA" }), r2v]);
      const r3 = el("div", { class: "row" }, [el("div", { class: "k", text: "03 // NEURAL INTEGRITY" }), r3v]);
      const statusEl = el("div", { class: "status", text: "DODC PROTOCOL ACTIVE..." });

      const card = el("div", { class: "card" }, [
        el("div", { class: "top" }, [
          el("span", { text: "E.V. // BIOMETRIC GATE" }),
          el("span", { text: m.sessionHash })
        ]),
        el("div", { class: "body" }, [
          el("div", { class: "scan-box" }, [silhouette, el("div", { class: "laser" })]),
          el("div", { class: "metrics" }, [r1, r2, r3])
        ]),
        el("div", { class: "foot" }, [
          statusEl,
          el("button", { class: "skip", text: "Bỏ qua [Esc]", onClick: destroyWelcomeOverlay })
        ])
      ]);

      sr.appendChild(style);
      sr.appendChild(el("div", { class: "nx-stage" }, [card]));
      document.documentElement.appendChild(host);

      welcomeTimers.push(setTimeout(() => {
        r2v.textContent = `${m.dnaMatch} · ${m.dnaSeq}`;
        r2.classList.add("ok");
      }, 520));
      welcomeTimers.push(setTimeout(() => {
        r3v.textContent = `${m.bpm} BPM · MIND-SYNC CLEAR`;
        r3.classList.add("ok");
        statusEl.textContent = "CLEARANCE GRANTED";
        statusEl.classList.add("done");
      }, 1150));
      fadeOutAndDestroy(1750);
      return;
    }

    // --- MODE 3: J.A.R.V.I.S. (Iron Man Arc Reactor SVG Boot) ---
    const style = el("style", {
      text: `
        .nx-stage{position:fixed;inset:0;background:rgba(3,7,14,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#dff6ff;opacity:1;transition:opacity .3s ease;}
        .nx-stage.out{opacity:0;pointer-events:none;}
        .ring1{transform-origin:60px 60px;animation:spin 2.8s linear infinite;}
        .ring2{transform-origin:60px 60px;animation:spinR 2.0s linear infinite;}
        .label{margin-top:14px;font-size:15px;letter-spacing:3.2px;color:#38bdf8;font-weight:700;}
        .sub{margin-top:6px;font-size:11px;letter-spacing:1.8px;color:#f59e0b;}
        @keyframes spin{to{transform:rotate(360deg);}}
        @keyframes spinR{to{transform:rotate(-360deg);}}
      `
    });
    const reactor = svgEl("svg", { viewBox: "0 0 120 120", width: "92", height: "92" }, [
      svgEl("circle", { cx: "60", cy: "60", r: "48", fill: "none", stroke: "#38bdf8", "stroke-width": "2", "stroke-dasharray": "18 8", class: "ring1" }),
      svgEl("circle", { cx: "60", cy: "60", r: "34", fill: "none", stroke: "#f59e0b", "stroke-width": "1.6", "stroke-dasharray": "10 6", class: "ring2" }),
      svgEl("circle", { cx: "60", cy: "60", r: "14", fill: "rgba(56,189,248,0.22)", stroke: "#7dd3fc", "stroke-width": "2" })
    ]);
    const aiLabel = (config.assistantName || "J.A.R.V.I.S.").trim();
    const stage = el("div", { class: "nx-stage", onClick: destroyWelcomeOverlay }, [
      reactor,
      el("div", { class: "label", text: `${aiLabel} ONLINE` }),
      el("div", { class: "sub", text: `${SITE.name} // SYSTEMS NOMINAL` })
    ]);
    sr.appendChild(style);
    sr.appendChild(stage);
    document.documentElement.appendChild(host);
    fadeOutAndDestroy(1250);
  }

  // Optional mini corner button (only mounted if user enables showCornerBtn)
  function syncCornerButton() {
    if (!config.enabled || !config.showCornerBtn) {
      if (cornerBtnHost) { cornerBtnHost.remove(); cornerBtnHost = null; }
      return;
    }
    if (cornerBtnHost && cornerBtnHost.isConnected) return;
    const host = el("div", { id: "nexus-corner-host" });
    host.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483640;";
    const sr = host.attachShadow({ mode: "open" });
    const btn = el("button", {
      text: config.mode === "ev" ? "E.V." : (config.mode === "jarvis" ? "J.A.R.V.I.S." : "N.E.X.U.S."),
      onClick: () => runWelcomeOverlay(config.mode)
    });
    btn.style.cssText = "background:rgba(8,14,24,.78);color:#e2f8ff;border:1px solid rgba(0,229,255,.45);border-radius:999px;padding:6px 12px;font:600 11px/1 system-ui,sans-serif;letter-spacing:1.2px;cursor:pointer;";
    sr.appendChild(btn);
    document.body.appendChild(host);
    cornerBtnHost = host;
  }

  // =========================================================================
  // LIFECYCLE & MESSAGE HANDLERS
  // =========================================================================
  async function boot() {
    const stored = await chrome.storage.local.get(STORAGE_KEYS.config);
    config = Object.assign({}, DEFAULT_CONFIG, stored[STORAGE_KEYS.config] || {});
    if (!config.v101Migrated && config.glassOpacity === 42 && config.oledDim === 40) {
      config.glassOpacity = 16;
      config.oledDim = 14;
      config.blurPx = 6;
      config.v101Migrated = true;
      chrome.storage.local.set({ [STORAGE_KEYS.config]: config }).catch(() => {});
    }
    syncCssVars();

    const onReady = async () => {
      await applyBackground();
      syncCornerButton();
      if (config.enabled && config.showWelcome) {
        if (config.mode === "ev" && config.autoIntro) {
          playLocalIntroVideo(() => runWelcomeOverlay("ev"));
        } else {
          runWelcomeOverlay(config.mode);
        }
      }
      setTimeout(updateSeamPosition, 600);
    };

    if (document.body) onReady();
    else document.addEventListener("DOMContentLoaded", onReady, { once: true });
  }

  // React instantly to Popup or Web Hub changes
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes[STORAGE_KEYS.config]) {
      const prevTheme = config.themeId;
      const prevKind = config.bgKind;
      const prevEnabled = config.enabled;
      config = Object.assign({}, DEFAULT_CONFIG, changes[STORAGE_KEYS.config].newValue || {});
      syncCssVars();
      syncCornerButton();
      if (canvasHandle) {
        canvasHandle.setSpeed(config.speed);
        canvasHandle.setDim(config.oledDim);
      }
      if (prevTheme !== config.themeId || prevKind !== config.bgKind || prevEnabled !== config.enabled) {
        applyBackground();
      } else {
        updateSeamPosition();
      }
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg.type !== "string") return false;
    if (msg.type === "NEXUS_REPLAY_WELCOME") {
      runWelcomeOverlay(msg.mode || config.mode);
      sendResponse({ ok: true });
      return false;
    }
    if (msg.type === "NEXUS_PLAY_INTRO") {
      playLocalIntroVideo(() => runWelcomeOverlay(config.mode));
      sendResponse({ ok: true });
      return false;
    }
    if (msg.type === "NEXUS_STOP_INTRO") {
      killIntroImmediately();
      sendResponse({ ok: true });
      return false;
    }
    return false;
  });

  // Update sidebar seam cleanly on resize or sidebar toggle click (0 polling!)
  window.addEventListener("resize", () => setTimeout(updateSeamPosition, 160), { passive: true });
  window.addEventListener("click", (e) => {
    if (e.clientX < 340 && e.clientY < 100) setTimeout(updateSeamPosition, 340);
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (canvasHandle) canvasHandle.pause();
      if (bgVideoEl) { try { bgVideoEl.pause(); } catch {} }
    } else if (config.enabled) {
      if (canvasHandle) canvasHandle.resume();
      if (bgVideoEl) { try { bgVideoEl.play().catch(() => {}); } catch {} }
    }
  });

  // Export clean hooks for automated test verification
  window.__NEXUS_TEST_API__ = {
    generateDynamicEvMetrics,
    killIntroImmediately,
    getIntroToken: () => introSessionToken,
    openMediaDB,
    saveMediaFile,
    listMediaMeta,
    deleteMediaById
  };

  boot();
})();
