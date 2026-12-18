/* V6: theme switch, scroll reveals, films that play in view, the cut-out pile, picture drift, project filter */
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // dark / light switch, remembered
  const tg = document.querySelector('.tg');
  const sync = () => tg && tg.setAttribute('aria-pressed', root.classList.contains('dark') ? 'true' : 'false');
  sync();
  tg && tg.addEventListener('click', () => {
    root.classList.toggle('dark');
    try { localStorage.setItem('v6-dark', root.classList.contains('dark') ? '1' : '0'); } catch (e) {}
    sync();
  });

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-in]').forEach(el => io.observe(el));

  // films play only while on screen
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; const p = v.play(); p && p.catch(() => {}); }
    else v.pause();
  }), { rootMargin: '200px 0px' });
  document.querySelectorAll('video[data-auto]').forEach(v => {
    vio.observe(v);
    v.addEventListener('error', () => { if (!v.dataset.retry) { v.dataset.retry = 1; v.load(); } }, { once: true });
  });

  // the pile: cut-outs land one by one, then the bottom one hops to the top every couple of seconds
  const pile = document.querySelector('.pile');
  if (pile) {
    const items = [...pile.querySelectorAll('img')];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const place = (img, z, s = 1) => {
      const box = pile.clientWidth;
      img.style.setProperty('--x', rnd(-.2, .2) * box + 'px');
      img.style.setProperty('--y', rnd(-.17, .17) * box + 'px');
      img.style.setProperty('--r', rnd(-22, 22) + 'deg');
      img.style.setProperty('--s', s);
      img.style.zIndex = z;
    };
    let top = items.length;
    items.forEach((img, i) => setTimeout(() => place(img, i + 1), still ? 0 : 260 + i * 150));
    const hop = () => {
      const low = items.reduce((a, b) => (+a.style.zIndex < +b.style.zIndex ? a : b));
      low.style.setProperty('--s', 1.12);
      setTimeout(() => place(low, ++top), 140);
    };
    let timer = still ? 0 : setInterval(hop, 2200);
    pile.addEventListener('click', () => { items.forEach((img, i) => setTimeout(() => place(img, ++top), i * 50)); });
    document.addEventListener('visibilitychange', () => {
      if (still) return;
      clearInterval(timer); if (!document.hidden) timer = setInterval(hop, 2200);
    });
    if (!still) pile.addEventListener('pointermove', e => {
      const r = pile.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
      pile.style.transform = `rotateX(${-dy * 8}deg) rotateY(${dx * 10}deg)`;
    });
    pile.addEventListener('pointerleave', () => { pile.style.transform = ''; });
    pile.style.transition = 'transform .8s cubic-bezier(.2,.8,.2,1)';
    pile.parentElement.style.perspective = '1200px';
  }

  // featured pictures drift a little against the scroll
  const drift = [...document.querySelectorAll('.fp__m')];
  if (drift.length && !still) {
    let ticking = false;
    const run = () => {
      ticking = false;
      const vh = innerHeight;
      drift.forEach(m => {
        const r = m.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const t = (r.top + r.height / 2 - vh / 2) / vh;
        m.style.setProperty('--py', (t * -7).toFixed(2) + '%');
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  // all projects: filter by discipline
  const fl = document.querySelector('.fl6');
  if (fl) {
    const arts = [...document.querySelectorAll('.pl')];
    fl.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      fl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      const f = b.dataset.f;
      arts.forEach(a => { a.hidden = !(f === '*' || a.dataset.cat === f); });
      const first = arts.find(a => !a.hidden);
      first && scrollTo({ top: Math.max(0, first.offsetTop - 140), behavior: still ? 'auto' : 'smooth' });
    });
  }
})();
