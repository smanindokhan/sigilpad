document.documentElement.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- the night sky: a handful of pixel stars ----
(function () {
  const sky = document.getElementById('sky'); if (!sky) return;
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const s = document.createElement('i');
    if (i % 7 === 0) s.className = 'p';
    s.style.left = (r() * 100).toFixed(2) + '%'; s.style.top = (r() * 100).toFixed(2) + '%';
    s.style.animationDelay = (r() * 4).toFixed(2) + 's';
    sky.append(s);
  }
})();

// ---- entrances: heading, text, picture, staggered as each part enters ----
(function () {
  const items = [...document.querySelectorAll('[data-rise]')];
  const seen = new Map();
  items.forEach(el => { const p = el.parentElement; const n = seen.get(p) || 0; seen.set(p, n + 1); el.style.setProperty('--d', Math.min(n, 5) * 70 + 'ms'); });
  if (!('IntersectionObserver' in window) || reduced) { items.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  items.forEach(e => io.observe(e));
})();

// ---- the hero video: plays muted and looped, with a pause button and a tap for sound ----
(function () {
  const v = document.getElementById('vid'), pause = document.getElementById('vpause'), snd = document.getElementById('vsound');
  if (!v) return;
  const paint = () => {
    pause.setAttribute('aria-label', v.paused ? 'Play the video' : 'Pause the video');
    pause.innerHTML = v.paused
      ? '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';
    snd.textContent = v.muted ? 'Tap for sound' : 'Sound on';
  };
  if (reduced) v.pause();
  pause.onclick = () => { v.paused ? v.play() : v.pause(); };
  snd.onclick = () => { v.muted = !v.muted; if (!v.muted && v.paused) v.play(); paint(); };
  v.addEventListener('play', paint); v.addEventListener('pause', paint);
  // stop spending a tab's attention on a video nobody can see
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) v.pause(); else if (!reduced && v.dataset.userPaused !== '1') v.play().catch(() => {}); }), { threshold: 0.2 });
  io.observe(v);
  pause.addEventListener('click', () => { v.dataset.userPaused = v.paused ? '1' : '0'; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) v.pause(); });
  // full screen: the whole frame, so the pause and sound buttons stay with it
  const fs = document.getElementById('vfs'), frame = document.querySelector('.vframe');
  const paintFs = () => {
    const on = document.fullscreenElement === frame;
    fs.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
    fs.innerHTML = on
      ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
      : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  };
  const toggleFs = () => {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (frame.requestFullscreen) frame.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone Safari only full-screens the video itself
  };
  fs.onclick = toggleFs;
  v.addEventListener('dblclick', toggleFs);
  document.addEventListener('fullscreenchange', paintFs);
  paint();
})();

// ---- small screens: the menu button opens the page links ----
(function () {
  const nav = document.querySelector('.nav'), btn = document.getElementById('menu'); if (!nav || !btn) return;
  const set = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  btn.onclick = () => set(!nav.classList.contains('open'));
  nav.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
})();

// ---- Vercel Web Analytics custom events: one per button or link, named by what it does ----
(function () {
  const kinds = [
    ['#vpause', 'video_pause'], ['#vsound', 'video_sound'], ['#vfs', 'video_fullscreen'], ['#menu', 'menu_toggle'],
    ['a[href*="/releases/latest"]', 'download'], ['a[href$="sigilpad/issues"]', 'report_problem'],
    ['a[href="https://github.com/smanindokhan/sigilpad"]', 'github'],
    ['a[href*="sticky-notes-alternative"]', 'compare_page'], ['a[href*="install/"], a[href="./"][aria-current]', 'install_guide'],
    ['a[href$="#try"]', 'try_widget'], ['a[href$="#features"]', 'nav_features'], ['a[href$="#faq"]', 'nav_faq'],
  ];
  const where = el => el.closest('header.nav') ? 'nav' : el.closest('.hero') ? 'hero' : el.closest('.cta') ? 'cta' : el.closest('footer') ? 'footer' : el.closest('.guide-head') ? 'page_top' : 'page';
  document.addEventListener('click', e => {
    if (typeof window.va !== 'function') return;
    const el = e.target.closest('a, button'); if (!el) return;
    const hit = kinds.find(([sel]) => el.matches(sel)); if (!hit) return;
    window.va('event', { name: hit[1], data: { location: where(el), page: location.pathname } });
  });
})();
