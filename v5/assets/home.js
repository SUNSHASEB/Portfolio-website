/* V5 landing: moving-work reel, featured carousel, index filter + floating preview */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- 00: reel of moving work: every 4 seconds the next clip slides in from the right ---- */
  const ms = $('.ms');
  if (ms) {
    const track = $('.ms__track', ms), real = $$('.ms__s', track), n = real.length;
    const clone = real[0].cloneNode(true); clone.setAttribute('aria-hidden', 'true'); clone.tabIndex = -1; track.append(clone);
    const slides = [...real, clone], dots = $$('.ms__dots button', ms), num = $('.ms__i', ms);
    let at = 0, timer, seen = false;
    const vid = k => $('video', slides[k]);
    slides.forEach(sl => { const v = $('video', sl); v.addEventListener('error', () => { if (v.dataset.retry) return; v.dataset.retry = 1; setTimeout(() => v.load(), 400); }); });
    const activate = k => {
      slides.forEach((sl, i) => {
        const v = vid(i), on = i === k;
        sl.classList.toggle('is-on', on);
        if (on && seen) { v.preload = 'auto'; v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
      });
      const nx = vid((k + 1) % n); if (nx.preload !== 'auto') nx.preload = 'auto';
      const r = k % n;
      dots.forEach((d, i) => d.setAttribute('aria-current', i === r));
      if (num) num.textContent = String(r + 1).padStart(2, '0');
    };
    const go = (k, instant) => {
      at = k;
      track.style.transition = instant ? 'none' : '';
      track.style.transform = 'translateX(' + (-k * 100) + '%)';
      if (instant) void track.offsetHeight;
      activate(k); run();
    };
    const run = () => {
      clearTimeout(timer); ms.classList.remove('is-run'); void ms.offsetWidth;
      if (still || !seen || document.hidden) return;
      ms.classList.add('is-run');
      timer = setTimeout(() => go(at + 1), 4000);
    };
    track.addEventListener('transitionend', e => { if (e.target === track && at === n) go(0, true); });
    dots.forEach((d, i) => d.addEventListener('click', () => go(i, still)));
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) activate(at); else slides.forEach((_, i) => vid(i).pause()); run(); }, { threshold: .2 }).observe(ms);
    activate(0);
  }

  /* ---- 03: featured carousel ---- */
  const car = $('.car');
  if (car) {
    const figs = $$('figure', car), caps = $$('.car__cap a', car), num = $('.car__i', car);
    let at = 0, timer, seen = false, held = false;
    const vid = f => $('video', f);
    const show = n => {
      at = (n + figs.length) % figs.length;
      figs.forEach((f, k) => { f.classList.toggle('is-on', k === at); const v = vid(f); if (v) { if (k === at && seen) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); } });
      caps.forEach((c, k) => { c.hidden = k !== at; });
      if (num) num.textContent = String(at + 1).padStart(2, '0');
      run();
    };
    const run = () => {
      clearTimeout(timer); car.classList.remove('is-run'); void car.offsetWidth;
      if (still || !seen || held) return;
      car.classList.add('is-run');
      timer = setTimeout(() => show(at + 1), 6000);
    };
    $('.car__prev', car).addEventListener('click', () => show(at - 1));
    $('.car__next', car).addEventListener('click', () => show(at + 1));
    car.addEventListener('pointerenter', () => { held = true; run(); });
    car.addEventListener('pointerleave', () => { held = false; run(); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; show(at); }, { threshold: .3 }).observe(car);
  }

  /* ---- 03: work rows play their clip while hovered ---- */
  $$('.wr').forEach(w => {
    const v = $('video', w); if (!v) return;
    w.addEventListener('pointerenter', () => { v.preload = 'auto'; v.play().catch(() => {}); });
    w.addEventListener('pointerleave', () => v.pause());
  });

  /* ---- 04: filter + floating preview ---- */
  const fl = $$('.ix5__fl button'), rows = $$('.ix5 li');
  // no "All" list: one discipline at a time, starting on Brand systems
  fl.forEach(b => b.addEventListener('click', () => {
    fl.forEach(x => x.setAttribute('aria-pressed', x === b));
    rows.forEach(r => { r.hidden = r.dataset.cat !== b.dataset.f; });
  }));
  const peek = $('.peek');
  if (peek && matchMedia('(hover: hover)').matches) {
    const im = $('img', peek);
    let x = 0, y = 0, tx = 0, ty = 0, live = false;
    const move = () => { x += (tx - x) * .18; y += (ty - y) * .18; peek.style.left = x + 'px'; peek.style.top = y + 'px'; if (live) requestAnimationFrame(move); };
    $$('.ix5 a').forEach(a => {
      a.addEventListener('pointerenter', e => { im.src = a.dataset.img; peek.classList.add('is-on'); if (!live) { x = tx = e.clientX; y = ty = e.clientY; live = true; move(); } });
      a.addEventListener('pointermove', e => { tx = e.clientX + 170; ty = e.clientY; });
      a.addEventListener('pointerleave', () => { peek.classList.remove('is-on'); live = false; });
    });
  }
})();

/* ---- 04: categories as folders: open one at a time; the open folder's tab pins while you read through it. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const folders = [...document.querySelectorAll('.fd__f')];
  const set = (f, open) => {
    f.classList.toggle('is-open', open);
    f.querySelector('.fd__tab').setAttribute('aria-expanded', open);
    f.querySelectorAll('.fd__p').forEach(p => p.tabIndex = open ? 0 : -1);
  };
  folders.forEach(f => {
    f.querySelectorAll('.fd__p').forEach((p, i) => p.style.setProperty('--i', i));
    f.querySelector('.fd__tab').addEventListener('click', () => {
      const open = !f.classList.contains('is-open');
      folders.forEach(o => { if (o !== f && o.classList.contains('is-open')) set(o, false); });
      set(f, open);
      if (open) setTimeout(() => {
        const rail = document.querySelector('.rail'), pad = (rail && parseFloat(getComputedStyle(rail).top)) || 16;
        const y = f.getBoundingClientRect().top + scrollY - pad - 8;
        scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
      }, still ? 0 : 420);
    });
  });
  folders.forEach(f => set(f, f.classList.contains('is-open')));
})();
