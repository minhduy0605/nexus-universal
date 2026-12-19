/* N.E.X.U.S. // Universal v1.0.0 - MV3 Service Worker */
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== "EV_FETCH_TEXT" || typeof msg.url !== "string") return;
  fetch(msg.url)
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error("HTTP " + res.status))))
    .then((text) => sendResponse({ ok: true, text }))
    .catch((err) => sendResponse({ ok: false, error: err && err.message ? err.message : "FETCH_ERR" }));
  return true;
});
