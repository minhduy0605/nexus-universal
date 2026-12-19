/* N.E.X.U.S. // Universal - MV3 Background Service Worker */
"use strict";

const DEFAULT_CONFIG = {
  enabled: true,
  mode: "clean",            // "clean" | "ev" | "jarvis"
  themeId: "FIREFLIES",
  bgKind: "theme",          // "theme" | "video" | "none"
  glassOpacity: 42,         // 0..100
  canvasOpacity: 76,        // 30..95 (readability for Canvas / Code / Artifacts)
  oledDim: 40,              // 0..85
  blurPx: 4,                // 0..16 (low default for GPU efficiency)
  speed: 1.0,               // 0.2..2.5
  showWelcome: true,        // Welcome / Boot animation on tab load
  showSeam: true,           // Sidebar energy seam
  showCornerBtn: false,     // Optional mini floating corner button
  autoIntro: false,         // Auto-play local Intro video in E.V. mode
  introVol: 55,             // 0..100
  operatorName: "OPERATOR",
  assistantName: "J.A.R.V.I.S.",
  hubUrl: "https://minhduy0605.github.io/nexus-universal/"
};

const STORAGE_KEYS = {
  config: "nexus_config_v1",
  remoteCatalog: "nexus_remote_catalog_v1",
  customThemes: "nexus_custom_themes_v1"
};

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(STORAGE_KEYS.config);
  if (!existing[STORAGE_KEYS.config]) {
    await chrome.storage.local.set({ [STORAGE_KEYS.config]: DEFAULT_CONFIG });
  } else {
    const merged = Object.assign({}, DEFAULT_CONFIG, existing[STORAGE_KEYS.config]);
    await chrome.storage.local.set({ [STORAGE_KEYS.config]: merged });
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg.type !== "string") return false;

  if (msg.type === "NEXUS_GET_DEFAULTS") {
    sendResponse({ ok: true, defaults: DEFAULT_CONFIG });
    return false;
  }

  if (msg.type === "NEXUS_SYNC_CATALOG") {
    (async () => {
      try {
        const stored = await chrome.storage.local.get(STORAGE_KEYS.config);
        const cfg = Object.assign({}, DEFAULT_CONFIG, stored[STORAGE_KEYS.config] || {});
        const base = (msg.hubUrl || cfg.hubUrl || DEFAULT_CONFIG.hubUrl).replace(/\/+$/, "") + "/";
        const res = await fetch(base + "catalog.json", { cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (!data || !Array.isArray(data.themes)) throw new Error("Invalid catalog.json");
        await chrome.storage.local.set({
          [STORAGE_KEYS.remoteCatalog]: {
            syncedAt: Date.now(),
            hubUrl: base,
            themes: data.themes
          }
        });
        sendResponse({ ok: true, count: data.themes.length });
      } catch (err) {
        sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    })();
    return true;
  }

  if (msg.type === "NEXUS_FETCH_REMOTE_THEME") {
    (async () => {
      try {
        const url = String(msg.url || "");
        if (!url.startsWith("https://")) throw new Error("HTTPS URL required");
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const spec = await res.json();
        sendResponse({ ok: true, spec });
      } catch (err) {
        sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    })();
    return true;
  }

  if (msg.type === "NEXUS_APPLY_FROM_HUB") {
    (async () => {
      try {
        const stored = await chrome.storage.local.get([STORAGE_KEYS.config, STORAGE_KEYS.customThemes]);
        const cfg = Object.assign({}, DEFAULT_CONFIG, stored[STORAGE_KEYS.config] || {});
        const custom = stored[STORAGE_KEYS.customThemes] || {};
        if (msg.spec && msg.spec.id) {
          custom[msg.spec.id] = msg.spec;
        }
        cfg.enabled = true;
        cfg.bgKind = "theme";
        cfg.themeId = msg.themeId || (msg.spec && msg.spec.id) || cfg.themeId;
        await chrome.storage.local.set({
          [STORAGE_KEYS.config]: cfg,
          [STORAGE_KEYS.customThemes]: custom
        });
        sendResponse({ ok: true, themeId: cfg.themeId });
      } catch (err) {
        sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    })();
    return true;
  }

  return false;
});
