/* V5 landing: moving-work grid, featured carousel, index filter + floating preview */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- 00: grid of moving work: tiles open one by one, play while on screen, drift with the pointer ---- */
  const mg = $('.mg');
  if (mg) {
    const tiles = $$('.mt', mg), vids = $$('video', mg);
    vids.forEach(v => v.addEventListener('error', () => { if (v.dataset.retry) return; v.dataset.retry = 1; setTimeout(() => { v.load(); v.play().catch(() => {}); }, 400); }));
    if (!still) { mg.classList.add('is-wait'); requestAnimationFrame(() => requestAnimationFrame(() => mg.classList.remove('is-wait'))); }
    new IntersectionObserver(([e]) => {
      vids.forEach(v => { if (e.isIntersecting && !still) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); });
    }, { threshold: .05 }).observe(mg);
    if (!still && matchMedia('(hover: hover)').matches) {
      const depth = tiles.map((_, k) => [7, -5, 9, -8, 6, -6, 10, -4][k % 8]);
      mg.addEventListener('pointermove', e => {
        const r = mg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        tiles.forEach((t, k) => { t.style.setProperty('--mx', (x * depth[k]).toFixed(1) + 'px'); t.style.setProperty('--my', (y * depth[k]).toFixed(1) + 'px'); });
      });
      mg.addEventListener('pointerleave', () => tiles.forEach(t => { t.style.removeProperty('--mx'); t.style.removeProperty('--my'); }));
    }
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
  fl.forEach(b => b.addEventListener('click', () => {
    fl.forEach(x => x.setAttribute('aria-pressed', x === b));
    rows.forEach(r => { r.hidden = !(b.dataset.f === 'All' || r.dataset.cat === b.dataset.f); });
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
