/**
 * Runs before anything else in the bundle (first import in main.tsx).
 * Guarantees the app can never fail silently into a blank white page:
 * any startup error or empty mount is surfaced as a readable diagnostic.
 */
(function installBootGuard() {
  const rootId = 'root';

  const render = (title: string, detail: string) => {
    const el = document.getElementById(rootId) ?? document.body;
    el.innerHTML =
      `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#edf1ee;font-family:ui-sans-serif,system-ui,sans-serif;padding:24px">` +
      `<div style="max-width:420px;width:100%;background:#fbfcfb;border:1px solid #dbe4de;border-radius:16px;padding:24px;box-shadow:0 10px 30px rgba(12,42,32,.12)">` +
      `<p style="margin:0;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#178a5b">EstatePulse</p>` +
      `<h1 style="margin:6px 0 8px;font-size:18px;color:#10201a">${title}</h1>` +
      `<p style="margin:0 0 16px;font-size:13px;line-height:1.55;color:#64748b;white-space:pre-wrap;word-break:break-word">${detail}</p>` +
      `<button id="ep-recover" style="border:0;border-radius:10px;background:#12382c;color:#e2f1e9;font-weight:700;font-size:13px;padding:10px 16px;cursor:pointer">Reset data &amp; reload</button>` +
      `</div></div>`;
    const btn = document.getElementById('ep-recover');
    if (btn) {
      btn.onclick = () => {
        try {
          localStorage.clear();
        } catch {
          /* ignore */
        }
        window.location.reload();
      };
    }
  };

  let shown = false;
  const fail = (err: unknown) => {
    if (shown) return;
    shown = true;
    const detail =
      err instanceof Error ? `${err.name}: ${err.message}\n\n${(err.stack ?? '').slice(0, 400)}` : String(err);
    render('The app failed to start', detail || 'Unknown error.');
  };

  window.addEventListener('error', (e) => {
    // Ignore resource-load failures (images/fonts) — only handle script/runtime errors.
    const target = e.target as unknown;
    if (target && target !== window) return;
    fail(e.error ?? e.message);
  }, true);

  window.addEventListener('unhandledrejection', (e) => fail(e.reason));

  // Watchdog: if React never mounts within a few seconds, surface it.
  window.setTimeout(() => {
    const el = document.getElementById(rootId);
    if (!shown && (!el || el.childElementCount === 0)) {
      fail(new Error('The interface did not mount. Check the browser console for module errors.'));
    }
  }, 4000);
})();

export {};
