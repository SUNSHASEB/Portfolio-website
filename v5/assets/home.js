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
  // no "All" button: pick a discipline to filter, pick it again to see everything
  fl.forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    fl.forEach(x => x.setAttribute('aria-pressed', on && x === b));
    rows.forEach(r => { r.hidden = on && r.dataset.cat !== b.dataset.f; });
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
