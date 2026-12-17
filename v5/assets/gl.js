/* V5 WebGL scenes (three.js). Each [data-gl] element gets its own canvas; scenes only render while on screen.
   ascii  : a 3D "S" tube, lit, then redrawn as type characters by a glyph shader
   clay   : white clay shapes that drift, spin and move out of the pointer's way
   tunnel : a wireframe room you travel through as you scroll
   img    : a project image drawn as characters that resolves into the photo on hover */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(devicePixelRatio || 1, 1.75);
const lerp = (a, b, t) => a + (b - a) * t;
const hex = s => new THREE.Color(s);

function canGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/* A strip of glyphs, darkest to brightest, drawn once into a texture */
function glyphAtlas(chars = ' .,:;-=+*x#%@') {
  const w = 48, h = 80, c = document.createElement('canvas');
  c.width = w * chars.length; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.font = '600 64px "Geist Mono", ui-monospace, Menlo, monospace';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  [...chars].forEach((ch, i) => g.fillText(ch, i * w + w / 2, h / 2 + 4));
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  return { tex: t, count: chars.length };
}

/* Shared plumbing: canvas, sizing, pointer, scroll progress, visibility */
function stage(el, { alpha = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  el.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  renderer.setPixelRatio(DPR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const st = { el, canvas, renderer, w: 1, h: 1, px: 0, py: 0, tx: 0, ty: 0, hover: 0, inside: false, vis: false, prog: 0, t: 0 };
  const size = () => {
    const r = el.getBoundingClientRect();
    st.w = Math.max(1, Math.round(r.width)); st.h = Math.max(1, Math.round(r.height));
    renderer.setSize(st.w, st.h, false);
    st.onSize && st.onSize();
  };
  new ResizeObserver(size).observe(el);
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    st.tx = (e.clientX - r.left) / r.width * 2 - 1; st.ty = -((e.clientY - r.top) / r.height * 2 - 1);
    st.inside = true;
  });
  el.addEventListener('pointerleave', () => { st.inside = false; st.tx = 0; st.ty = 0; });
  new IntersectionObserver(([e]) => { st.vis = e.isIntersecting; if (st.vis) wake(); }, { rootMargin: '120px 0px' }).observe(el);
  st.progress = () => {
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
  };
  size();
  return st;
}

const scenes = [];
let running = false, last = 0;
function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  let any = false;
  scenes.forEach(s => {
    if (!s.vis) return; any = true;
    s.t += dt;
    s.px = lerp(s.px, s.tx, .06); s.py = lerp(s.py, s.ty, .06);
    s.hover = lerp(s.hover, s.inside ? 1 : 0, .07);
    s.prog = lerp(s.prog, s.progress(), .12);
    s.tick(dt);
  });
  if (any && !still) requestAnimationFrame(loop); else running = false;
}

/* ---------------- ascii: the S ---------------- */
function sCurve() {
  const r = .78, pts = [];
  for (let i = 0; i <= 60; i++) { const a = THREE.MathUtils.degToRad(lerp(15, 270, i / 60)); pts.push(new THREE.Vector3(Math.cos(a) * r, r + Math.sin(a) * r, 0)); }
  for (let i = 1; i <= 60; i++) { const a = THREE.MathUtils.degToRad(lerp(90, -165, i / 60)); pts.push(new THREE.Vector3(Math.cos(a) * r, -r + Math.sin(a) * r, 0)); }
  pts.forEach((p, i) => { p.z = Math.sin(i / pts.length * Math.PI * 2) * .35; });
  return new THREE.CatmullRomCurve3(pts);
}

function ascii(el) {
  const st = stage(el, { alpha: false });
  const { renderer } = st;
  const bg = hex(el.dataset.bg || '#ff5b1f'), ink = hex(el.dataset.ink || '#2a0c02');
  // the lit 3D scene, rendered small: one pixel per character cell
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 50); cam.position.set(0, 0, 8.4);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .32, metalness: 0 });
  const curve = sCurve();
  const S = new THREE.Group();
  S.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 260, .34, 40, false), mat));
  const cap = new THREE.SphereGeometry(.34, 32, 24);
  [0, 1].forEach(u => { const m = new THREE.Mesh(cap, mat); m.position.copy(curve.getPoint(u)); S.add(m); });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, .06, 16, 160), mat);
  ring.rotation.x = Math.PI / 2.4;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.22, 24, 16), mat);
  scene.add(S, ring, dot);
  const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(-3, 4, 5);
  const rim = new THREE.DirectionalLight(0xffffff, 1.6); rim.position.set(4, -2, -3);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, .4));
  const rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  // the glyph pass
  const atlas = glyphAtlas();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tScene: { value: rt.texture }, tGlyph: { value: atlas.tex }, uGrid: { value: new THREE.Vector2(1, 1) }, uCount: { value: atlas.count }, uBg: { value: bg }, uInk: { value: ink }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tScene, tGlyph; uniform vec2 uGrid; uniform float uCount, uT; uniform vec3 uBg, uInk; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 cell = floor(vUv * uGrid), local = fract(vUv * uGrid);
        float l = dot(texture2D(tScene, (cell + .5) / uGrid).rgb, vec3(.299, .587, .114));
        l = pow(clamp(l * 1.15, 0., 1.), .7);
        float sh = step(.985, hash(cell + floor(uT * 6.))) * step(.08, l) * .25;   // a few cells shimmer
        float gi = floor(clamp(l + sh, 0., .999) * uCount);
        float a = texture2D(tGlyph, vec2((gi + local.x) / uCount, local.y)).r;
        gl_FragColor = vec4(mix(uBg, uInk, a * .92), 1.);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false
  }));
  const post = new THREE.Scene(); post.add(quad);
  const ortho = new THREE.Camera();
  st.onSize = () => {
    const cw = st.w < 600 ? 6 : 8, ch = cw * 1.65;
    const cols = Math.ceil(st.w / cw), rows = Math.ceil(st.h / ch);
    rt.setSize(cols, rows); quad.material.uniforms.uGrid.value.set(cols, rows);
    cam.aspect = st.w / st.h;
    const tn = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    cam.position.z = Math.max(1.7 / tn, 2.2 / (tn * cam.aspect));
    cam.updateProjectionMatrix();
  };
  st.onSize();
  let spin = 0;
  st.tick = dt => {
    spin += dt * (.35 + st.hover * .5);
    S.rotation.y = spin + st.px * 1.1 + st.prog * 2.4;
    S.rotation.x = -st.py * .6 + Math.sin(st.t * .5) * .12;
    S.rotation.z = Math.sin(st.t * .3) * .08;
    ring.rotation.z = st.t * .2; ring.rotation.y = st.px * .4;
    dot.position.set(Math.cos(st.t * .8) * 2.25, Math.sin(st.t * .8) * .55, Math.sin(st.t * .8) * 1.4);
    quad.material.uniforms.uT.value = st.t;
    renderer.setRenderTarget(rt); renderer.render(scene, cam);
    renderer.setRenderTarget(null); renderer.render(post, ortho);
  };
  return st;
}

/* ---------------- clay: soft white shapes ---------------- */
function clay(el) {
  const st = stage(el);
  const { renderer } = st;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 60); cam.position.set(0, 0, 14);
  scene.add(new THREE.HemisphereLight(0xffffff, hex(el.dataset.bounce || '#5a22e6'), 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 6, 8); scene.add(key);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xf4efe8, roughness: .5, clearcoat: .35, clearcoatRoughness: .4 });
  const helix = new THREE.Curve(); helix.getPoint = (t, v = new THREE.Vector3()) => v.set(Math.cos(t * Math.PI * 9) * .42, t * 2.6 - 1.3, Math.sin(t * Math.PI * 9) * .42);
  const zig = new THREE.CatmullRomCurve3([...Array(9)].map((_, i) => new THREE.Vector3((i % 2 ? .4 : -.4), i * .32 - 1.28, 0)));
  const geos = [
    new THREE.TorusGeometry(.8, .3, 40, 96, Math.PI),
    new THREE.CapsuleGeometry(.36, 1.5, 12, 32),
    new THREE.TubeGeometry(helix, 400, .1, 16, false),
    new THREE.TorusGeometry(.62, .24, 40, 96),
    new THREE.SphereGeometry(.55, 48, 32),
    new THREE.TorusKnotGeometry(.5, .17, 220, 28, 2, 3),
    new THREE.TubeGeometry(zig, 200, .14, 16, false),
    new THREE.CylinderGeometry(.5, .5, .32, 48),
    new THREE.TorusGeometry(.5, .2, 32, 80, Math.PI * 1.5),
    new THREE.CapsuleGeometry(.26, .9, 10, 24),
    new THREE.IcosahedronGeometry(.5, 0)
  ];
  // spread round the edges, leaving the middle for the headline
  const spots = [[-1.02, .72], [-.62, .9], [-.18, .84], [.3, .88], [.78, .8], [1.05, .3], [.9, -.62], [.42, -.86], [-.2, -.9], [-.72, -.78], [-1.06, -.2]];
  const things = geos.map((g, i) => {
    const m = new THREE.Mesh(g, mat); scene.add(m);
    return { m, sx: spots[i][0], sy: spots[i][1], ph: i * 1.7, sp: .4 + (i % 4) * .12, rx: Math.random() * 6, ry: Math.random() * 6, push: new THREE.Vector2(), s: .9 + (i % 3) * .14 };
  });
  let halfW = 1, halfH = 1;
  st.onSize = () => {
    cam.aspect = st.w / st.h; cam.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z; halfW = halfH * cam.aspect;
    const k = Math.min(1.25, Math.max(.62, halfW / 7.5));
    things.forEach(o => o.m.scale.setScalar(o.s * k * 1.25));
  };
  st.onSize();
  const v = new THREE.Vector2();
  st.tick = dt => {
    things.forEach(o => {
      const bx = o.sx * halfW * .86, by = o.sy * halfH * .8;
      // push away from the pointer
      v.set(bx - st.px * halfW, by - st.py * halfH);
      const d = v.length(), f = st.hover * Math.max(0, 1 - d / (halfH * .7));
      v.normalize().multiplyScalar(f * halfH * .35);
      o.push.lerp(v, .08);
      o.m.position.set(bx + o.push.x + st.px * .3, by + o.push.y + Math.sin(st.t * o.sp + o.ph) * .22, Math.sin(st.t * .4 + o.ph) * .6);
      o.m.rotation.set(o.rx + st.t * o.sp * .5 + st.prog * 3, o.ry + st.t * o.sp * .35 + st.px * .5, st.prog * 1.5);
    });
    renderer.render(scene, cam);
  };
  return st;
}

/* ---------------- tunnel: a wireframe room ---------------- */
function tunnel(el) {
  const st = stage(el);
  const { renderer } = st;
  const col = hex(el.dataset.line || '#f6f1ea'), fog = hex(el.dataset.bg || '#2b3cff');
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(fog, 4, 34);
  const cam = new THREE.PerspectiveCamera(62, 1, .1, 80);
  const W = 4.2, H = 2.6, STEP = 2, N = 22, pts = [];
  const seg = (a, b) => pts.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  for (let i = 0; i < N; i++) {
    const z = -i * STEP;
    seg([-W, -H, z], [W, -H, z]); seg([W, -H, z], [W, H, z]); seg([W, H, z], [-W, H, z]); seg([-W, H, z], [-W, -H, z]);
    seg([-W, -H, z], [-W, -H, z - STEP]); seg([W, -H, z], [W, -H, z - STEP]); seg([W, H, z], [W, H, z - STEP]); seg([-W, H, z], [-W, H, z - STEP]);
    for (let k = 1; k < 6; k++) { const x = -W + k * W / 3; seg([x, -H, z], [x, -H, z - STEP]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .8 }));
  scene.add(lines);
  // project stills hanging in the room like prints, drifting towards you as you scroll
  const srcs = (el.dataset.imgs || '').split('|').filter(Boolean);
  const NP = Math.max(7, srcs.length), paneG = new THREE.PlaneGeometry(1, 1), panes = [], loader = new THREE.TextureLoader();
  for (let i = 0; i < NP; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .12, side: THREE.DoubleSide });
    const m = new THREE.Mesh(paneG, mat);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(paneG), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 }));
    m.add(e); m.scale.set(1.5, 1, 1);
    if (srcs[i]) loader.load(srcs[i], t => {
      t.colorSpace = THREE.SRGBColorSpace;
      const ar = Math.min(1.8, Math.max(.7, t.image.width / t.image.height));
      m.scale.set(1.25 * ar, 1.25, 1);
      mat.map = t; mat.color.set(0xffffff); mat.opacity = 1; mat.needsUpdate = true; wake();
    });
    m.userData.base = [(i % 2 ? 1 : -1) * (1.5 + (i % 3) * .55), (i % 3 - 1) * .8, -3 - i * 3.2];
    m.position.set(...m.userData.base); scene.add(m); panes.push(m);
  }
  const depth = NP * 3.2;
  st.onSize = () => { cam.aspect = st.w / st.h; cam.updateProjectionMatrix(); };
  st.onSize();
  st.tick = () => {
    const travel = (st.prog * 14 + st.t * .6) % STEP;
    cam.position.set(st.px * .8, st.py * .5, 2 - travel);
    cam.lookAt(st.px * 1.5, st.py * .8, -20);
    panes.forEach((p, i) => {
      const [bx, by, bz] = p.userData.base;
      p.rotation.y = (i % 2 ? -1 : 1) * .45 + Math.sin(st.t * .5 + i) * .12;
      p.position.y = by + Math.sin(st.t * .7 + i) * .12;
      // wrap round so the room never runs out of pictures
      p.position.z = ((bz + st.prog * 18 + st.t * .5) % depth + depth) % depth - depth + 1.5;
      p.position.x = bx;
    });
    renderer.render(scene, cam);
  };
  return st;
}

/* ---------------- img: a photo drawn in characters ---------------- */
function img(el) {
  const st = stage(el, { alpha: false });
  const { renderer } = st;
  const atlas = glyphAtlas(' .:-=+*#%@');
  const tex = new THREE.TextureLoader().load(el.dataset.src, t => { t.colorSpace = THREE.SRGBColorSpace; ar = t.image.width / t.image.height; st.onSize(); wake(); });
  let ar = 1.6;
  const u = { tImg: { value: tex }, tGlyph: { value: atlas.tex }, uGrid: { value: new THREE.Vector2(1, 1) }, uCount: { value: atlas.count }, uMix: { value: 0 }, uIn: { value: 0 }, uCover: { value: new THREE.Vector2(1, 1) }, uBg: { value: hex(el.dataset.bg || '#0e0e0d') }, uT: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tImg, tGlyph; uniform vec2 uGrid, uCover; uniform float uCount, uMix, uIn, uT; uniform vec3 uBg; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = (vUv - .5) * uCover + .5;
        vec2 cell = floor(vUv * uGrid), local = fract(vUv * uGrid);
        vec2 cuv = ((cell + .5) / uGrid - .5) * uCover + .5;
        vec3 c = texture2D(tImg, cuv).rgb;
        float l = dot(c, vec3(.299, .587, .114));
        float r = hash(cell + floor(uT * 10.));
        float gate = step(r, uIn);                        // cells switch on at random while it comes into view
        float gi = floor(clamp(mix(r, l, uIn), 0., .999) * uCount);
        float a = texture2D(tGlyph, vec2((gi + local.x) / uCount, local.y)).r * gate;
        vec3 ascii = mix(uBg, c * 1.25 + .05, a);
        vec3 photo = texture2D(tImg, uv).rgb;
        gl_FragColor = vec4(mix(ascii, photo, smoothstep(0., 1., uMix)), 1.);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false
  }));
  const scene = new THREE.Scene(); scene.add(quad);
  const cam = new THREE.Camera();
  st.onSize = () => {
    const cw = st.w < 600 ? 6 : 8, ch = cw * 1.65;
    u.uGrid.value.set(Math.ceil(st.w / cw), Math.ceil(st.h / ch));
    const box = st.w / st.h;
    u.uCover.value.set(box > ar ? 1 : box / ar, box > ar ? ar / box : 1);
  };
  st.onSize();
  let seen = 0;
  st.tick = dt => {
    seen = still ? 1 : Math.min(1, seen + dt * .7);
    u.uIn.value = seen; u.uT.value = st.t;
    u.uMix.value = still ? 0 : lerp(u.uMix.value, st.inside ? 1 : 0, .07);
    renderer.render(scene, cam);
  };
  return st;
}

const KINDS = { ascii, clay, tunnel, img };
if (canGL()) {
  document.querySelectorAll('[data-gl]').forEach(el => {
    const make = KINDS[el.dataset.gl]; if (!make) return;
    try { const s = make(el); scenes.push(s); el.classList.add('gl-on'); } catch (e) { console.warn('gl', e); }
  });
  if (still) scenes.forEach(s => { s.vis = true; s.prog = s.progress(); s.tick(0); s.vis = false; });
  else wake();
}
