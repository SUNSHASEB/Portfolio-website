/* V5 landing: name that thickens under the pointer, featured carousel, index filter + floating preview */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- 00: the name fills the frame; letters near the pointer get heavier ---- */
  const name = $('.hero__name');
  if (name) {
    const lines = $$('.hl', name);
    const chars = [];
    lines.forEach((l, li) => {
      const txt = l.textContent; l.textContent = '';
      const m = document.createElement('span'); m.className = 'hm'; l.append(m);
      [...txt].forEach((ch, k) => { const s = document.createElement('span'); s.className = 'hc'; s.textContent = ch; s.style.setProperty('--d', (li * 140 + k * 45) + 'ms'); m.append(s); chars.push(s); });
    });
    const fit = () => {
      name.style.fontSize = '100px';
      const wide = Math.max(...lines.map(l => { const c = l.querySelectorAll('.hc'); return c[c.length - 1].getBoundingClientRect().right - c[0].getBoundingClientRect().left; }));
      const box = name.clientWidth;
      name.style.fontSize = Math.min(box / wide * 100 * .97, innerHeight * .36) + 'px';
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    addEventListener('resize', fit); fit();
    if (!still) {
      name.classList.add('is-wait');
      requestAnimationFrame(() => requestAnimationFrame(() => name.classList.remove('is-wait')));
      setTimeout(() => chars.forEach(c => c.style.removeProperty('--d')), 2200);
      let mx = -1e4, my = -1e4, auto = true, t0 = performance.now();
      const hero = name.closest('.hero');
      hero.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; auto = false; });
      hero.addEventListener('pointerleave', () => { auto = true; });
      const ws = chars.map(() => 300);
      const tick = now => {
        const r = name.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) {
          const fs = parseFloat(name.style.fontSize) || 100;
          chars.forEach((c, i) => {
            const b = c.getBoundingClientRect();
            let target;
            if (auto) { // a slow wave runs through the letters on its own
              target = 300 + 450 * Math.max(0, Math.sin((now - t0) / 900 - i * .45)) ** 3;
            } else {
              const d = Math.hypot(b.left + b.width / 2 - mx, b.top + b.height / 2 - my) / fs;
              target = 200 + 700 * Math.exp(-d * d * 1.6);
            }
            ws[i] += (target - ws[i]) * .14;
            c.style.setProperty('--w', ws[i].toFixed(0));
          });
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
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
