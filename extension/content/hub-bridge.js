/* N.E.X.U.S. // Universal - 2-Way GitHub Pages Web Hub Bridge */
(function () {
  "use strict";

  document.documentElement.dataset.nexusExtensionInstalled = "1";

  window.addEventListener("message", async (event) => {
    if (event.source !== window || !event.data || typeof event.data !== "object") return;
    const msg = event.data;

    if (msg.type === "NEXUS_HUB_PING") {
      window.postMessage({ type: "NEXUS_HUB_PONG", version: "1.0.0" }, "*");
      return;
    }

    if (msg.type === "NEXUS_HUB_APPLY_THEME") {
      try {
        const res = await chrome.runtime.sendMessage({
          type: "NEXUS_APPLY_FROM_HUB",
          themeId: msg.themeId,
          spec: msg.spec || null
        });
        window.postMessage({
          type: "NEXUS_HUB_APPLY_RESULT",
          ok: Boolean(res && res.ok),
          themeId: res && res.themeId ? res.themeId : msg.themeId
        }, "*");
      } catch (err) {
        window.postMessage({
          type: "NEXUS_HUB_APPLY_RESULT",
          ok: false,
          error: String(err && err.message ? err.message : err)
        }, "*");
      }
    }
  });
})();
