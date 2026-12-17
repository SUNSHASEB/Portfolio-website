/* V5 shell: rail follows the scroll, words rise out of masks, openers drift. No libraries. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const narrow = matchMedia('(max-width: 900px)');

  /* ---- Rail: the card for the section on screen opens, its dot tracks progress ---- */
  const rail = document.querySelector('.rail');
  const cards = $$('.rc[data-sec]');
  const secs = cards.map(c => document.getElementById(c.dataset.sec));
  let on = -1;
  const setOn = k => {
    if (k === on) return; on = k;
    cards.forEach((c, i) => { c.classList.toggle('is-on', i === k); if (i === k) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    if (narrow.matches && cards[k] && rail) {
      const c = cards[k]; rail.scrollTo({ left: c.offsetLeft - 70, behavior: still ? 'auto' : 'smooth' });
    }
    // tall project rails can run past a short window: keep the open card in view
    else if (cards[k] && rail && rail.scrollHeight > rail.clientHeight + 2) {
      const c = cards[k]; rail.scrollTo({ top: c.offsetTop - rail.clientHeight / 3, behavior: still ? 'auto' : 'smooth' });
    }
  };
  const track = () => {
    const line = innerHeight * .42;
    let k = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) k = i; });
    if (k < 0 && !document.getElementById('top')) k = 0;
    setOn(k);
    const s = secs[k], c = cards[k];
    if (s && c && !narrow.matches) {
      const r = s.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height)));
      c.style.setProperty('--dy', (p * Math.max(0, c.clientHeight - 30)).toFixed(1) + 'px');
    }
  };

  /* ---- Openers: the big title drifts a little slower than the page ---- */
  const titles = $$('.si__t');
  const drift = () => {
    if (still) return;
    titles.forEach(t => {
      const r = t.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      t.style.setProperty('--py', (Math.max(-1, Math.min(1, r.top / innerHeight)) * -40).toFixed(1) + 'px');
    });
  };

  let ticking = false;
  const frame = () => { ticking = false; track(); drift(); };
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  frame();

  /* ---- Word rise: split text into masked words, then stagger by the line each word lands on ---- */
  const split = (el, mode) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), texts = [];
    while (walk.nextNode()) if (walk.currentNode.data.trim()) texts.push(walk.currentNode);
    texts.forEach(t => {
      const frag = document.createDocumentFragment();
      t.data.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (!w.trim()) { frag.append(w); return; }
        const rw = document.createElement('span'); rw.className = 'rw';
        if (mode === 'ch') {
          [...w].forEach(ch => { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; rw.append(c); });
        } else {
          const ri = document.createElement('span'); ri.className = 'ri'; ri.textContent = w; rw.append(ri);
        }
        frag.append(rw);
      });
      t.replaceWith(frag);
    });
    el.classList.add('rise');
  };
  const stagger = el => {
    const ws = $$('.rw', el); let top = null, line = -1, n = 0;
    ws.forEach(w => {
      const y = w.offsetTop;
      if (top === null || Math.abs(y - top) > 4) { top = y; line++; }
      if (el.dataset.rise === 'ch') $$('.ch', w).forEach(c => { c.style.setProperty('--d', (n++ * 28) + 'ms'); });
      else w.firstChild.style.setProperty('--d', (line * 85 + Math.min(n++, 40) * 6) + 'ms');
    });
  };
  if (!still && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      if (e.target.classList.contains('rise')) stagger(e.target);
      requestAnimationFrame(() => e.target.classList.add('is-up'));
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rise]').forEach(el => { split(el, el.dataset.rise); io.observe(el); });
    $$('.pop').forEach(el => io.observe(el));
  } else {
    $$('.pop').forEach(el => el.classList.add('is-up'));
  }

  /* ---- Footer name: letters lift under the pointer ---- */
  $$('.ft5__w').forEach(w => {
    const txt = w.textContent; w.textContent = '';
    [...txt].forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch === ' ' ? ' ' : ch; w.append(s); });
  });
})();
