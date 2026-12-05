// Paste into the DevTools console with the camera open. Sends snaps nonstop until you refresh the page.
// Stop without refreshing: snapStop = true
(() => {
  const NAME = 'Nishant Sharma';
  const raf = () => new Promise(r => requestAnimationFrame(r));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const wait = async (fn, timeout = 5000) => {
    const t0 = performance.now();
    for (;;) {
      const r = fn();
      if (r) return r;
      if (performance.now() - t0 > timeout) throw new Error('Timed out waiting for element');
      await raf();
    }
  };

  const click = el => {
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) {
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    el.click();
  };

  // Keep clicking getEl() (every `every` ms) until done() is true, so a missed click is retried
  const clickUntil = async (getEl, done, timeout = 6000, every = 250) => {
    const t0 = performance.now();
    let last = 0;
    while (!done()) {
      if (performance.now() - t0 > timeout) throw new Error('Timed out');
      if (performance.now() - last > every) {
        const el = getEl();
        if (el) { click(el); last = performance.now(); }
      }
      await raf();
    }
  };

  const MAIN = () => innerWidth * 0.25; // ignore the left chat sidebar
  const byText = txt => {
    let best = null;
    for (const el of document.querySelectorAll('button, [role=button], div, span, a')) {
      if (el.textContent.trim().toLowerCase() !== txt.toLowerCase() || el.offsetParent === null) continue;
      if (el.getBoundingClientRect().left < MAIN()) continue;
      if (!best || best.contains(el)) best = el;
    }
    return best && (best.closest('button, [role=button]') || best);
  };

  const count = txt => [...document.querySelectorAll('*')].filter(el =>
    el.offsetParent !== null && el.textContent.trim() === txt &&
    ![...el.children].some(c => c.textContent.trim() === txt)).length;

  const findCapture = () => {
    const labeled = document.querySelector(
      '[aria-label*="apture" i], [aria-label*="Take" i], [title*="apture" i]'
    );
    if (labeled) return labeled;
    let panel = null;
    for (const el of document.querySelectorAll('div')) {
      const r = el.getBoundingClientRect();
      const ratio = r.width / r.height;
      if (r.left < 200 || r.height < 400 || ratio < 0.45 || ratio > 0.65) continue;
      if (!panel || panel.contains(el)) panel = el;
    }
    if (!panel) return null;
    const r = panel.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - r.height * 0.081);
    return hit && (hit.closest('button, [role=button]') || hit);
  };

  const onList = () => byText('Recents');
  const onPreview = () => byText('Send to');

  // One full snap. Each stage is state-aware, so it also recovers if a previous run stalled midway.
  const once = async () => {
    await clickUntil(() => (onPreview() || onList()) ? null : findCapture(), () => onPreview() || onList());
    await clickUntil(onPreview, onList);
    const before = count(NAME);
    await clickUntil(() => byText(NAME), () => count(NAME) > before, 6000, 400);
    await raf(); await raf();
    await clickUntil(() => byText('Send'), () => !onList());
  };

  window.snapStop = false;
  (async () => {
    let fails = 0;
    while (!window.snapStop) {
      try { await once(); fails = 0; }
      catch (e) {
        console.warn('snap-send retry:', e.message);
        if (++fails >= 5) { console.error('snap-send stopped after 5 failures in a row'); return; }
        await sleep(300);
      }
    }
  })();
})();
