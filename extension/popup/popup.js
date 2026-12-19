(function () {
  "use strict";
  const statusEl = document.getElementById("status");
  const modeBtns = Array.from(document.querySelectorAll("button[data-mode]"));
  const btnCleanIntro = document.getElementById("btn-clean-intro");
  let currentSite = "";
  let currentTheme = "";
  let cleanIntroOn = true;

  function highlightMode(mode) {
    modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  }

  function renderCleanIntro(val) {
    cleanIntroOn = Boolean(val);
    if (!btnCleanIntro) return;
    btnCleanIntro.classList.toggle("on", cleanIntroOn);
    btnCleanIntro.textContent = cleanIntroOn ? "Đang bật" : "Đang tắt";
  }

  function renderStatus(mode) {
    if (!currentSite) return;
    const modeLabel = mode === "jarvis" ? "J.A.R.V.I.S." : (mode === "clean" ? "Clean" : "E.V.");
    statusEl.textContent = currentSite + " • " + modeLabel + " • " + currentTheme;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || !tab.id) return;

    chrome.tabs.sendMessage(tab.id, { type: "EV_POPUP_STATUS" }, (res) => {
      if (chrome.runtime.lastError || !res || !res.ok) {
        statusEl.textContent = "Hãy mở tab AI (Gemini, Claude, ChatGPT) rồi bấm lại.";
        return;
      }
      currentSite = res.site || "AI";
      currentTheme = res.mode && res.mode.name ? res.mode.name : (res.active ? "Đang bật" : "Chưa bật nền");
      const hm = res.hudMode || "ev";
      highlightMode(hm);
      renderCleanIntro(res.cleanIntro !== undefined ? res.cleanIntro : true);
      renderStatus(hm);
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.mode;
        highlightMode(nextMode);
        chrome.tabs.sendMessage(tab.id, { type: "EV_POPUP_ACTION", action: "set_mode", hudMode: nextMode }, () => {
          renderStatus(nextMode);
        });
      });
    });

    if (btnCleanIntro) {
      btnCleanIntro.addEventListener("click", () => {
        const nextVal = !cleanIntroOn;
        renderCleanIntro(nextVal);
        chrome.tabs.sendMessage(tab.id, { type: "EV_POPUP_ACTION", action: "set_clean_intro", cleanIntro: nextVal }, (res) => {
          if (res && res.ok && res.cleanIntro !== undefined) renderCleanIntro(res.cleanIntro);
        });
      });
    }

    document.querySelectorAll("button[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chrome.tabs.sendMessage(tab.id, { type: "EV_POPUP_ACTION", action: btn.dataset.act }, () => {
          window.close();
        });
      });
    });
  });
})();
