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

// ---- the working widget ----
(function () {
  const body = document.getElementById('w-body'), tagsEl = document.getElementById('w-tags'), titleEl = document.getElementById('w-title'), stat = document.getElementById('w-stat');
  if (!body) return;
  const notes = [
    { title: 'Sunday dump', tags: ['ideas'], html: '<div>This note works. Type here.</div><div data-cb="0">Tick this one</div><div data-cb="1">Add a tag above</div><div data-cb="0">Call mum back</div>' },
    { title: 'Groceries', tags: ['home'], html: '<div data-cb="0">oat milk</div><div data-cb="1">eggs</div><div data-cb="0">basil</div>' },
  ];
  let cur = 0;
  const hue = t => Math.abs([...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 360;
  const count = () => {
    const txt = body.innerText.trim();
    stat.textContent = (txt ? txt.split(/\s+/).length : 0) + ' words, ' + txt.length + ' characters';
  };
  function renderTags() {
    tagsEl.replaceChildren();
    for (const t of notes[cur].tags) {
      const s = document.createElement('span');
      s.className = 'tg'; s.textContent = '#' + t;
      s.style.cssText = `background:hsl(${hue(t)} 55% 55% / .22);border-color:hsl(${hue(t)} 55% 55% / .55)`;
      tagsEl.append(s);
    }
    const inp = document.createElement('input');
    inp.placeholder = '+ tag'; inp.maxLength = 20; inp.setAttribute('aria-label', 'Add a tag');
    inp.onkeydown = e => {
      if (e.key !== 'Enter' || !inp.value.trim()) return;
      const t = inp.value.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-');
      if (!notes[cur].tags.includes(t)) notes[cur].tags.push(t);
      renderTags(); tagsEl.querySelector('input').focus();
    };
    tagsEl.append(inp);
  }
  function show(i) {
    notes[cur].html = body.innerHTML;
    cur = i;
    document.querySelectorAll('.w-tab').forEach((t, k) => t.classList.toggle('on', k === i));
    titleEl.textContent = notes[i].title; body.innerHTML = notes[i].html; renderTags(); count();
  }
  document.querySelectorAll('.w-tab').forEach((t, k) => t.onclick = () => show(k));
  body.addEventListener('input', count);
  body.addEventListener('click', e => {
    const d = e.target.closest('div[data-cb]');
    if (d && e.offsetX < 24 && e.target === d) { d.dataset.cb = d.dataset.cb === '1' ? '0' : '1'; count(); }
  });
  body.innerHTML = notes[0].html; renderTags(); count();
})();
