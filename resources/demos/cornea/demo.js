/* =====================================================================
   "Pressure on the cornea": bulge test, seen in section.
   ---------------------------------------------------------------------
   Three corneas: healthy, after laser surgery, keratoconus. The fields come
   from a simplified finite element model (see the header of data.js); here
   they are interpolated in pressure and the displacements are enlarged.
   Every element .cornea-demo of the page is started when it comes near the
   screen (data.js is loaded at that time). It needs: canvas,
   input[name=eye], input[type=range], .say, and data-src on the element.
   HTML: resources/templates/projects.ejs   Style: resources/demos/sim-demo.css
   ===================================================================== */
function CorneaDemo(root) {
  const $ = s => root.querySelector(s), cv = $('canvas'), say = $('.say'), range = $('input[type=range]'), out = $('.value'), D = window.CORNEA;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, NR = D.nr, NZ = D.nz, N = NR * NZ, SCALE = 2.5, SMAX = 7.2;
  const ints = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), E = {};
  for (const k of ['intact', 'laser', 'cone']) E[k] = { x: ints(D[k].x), f: ints(D[k].f), r: new Float32Array(N), z: new Float32Array(N), s: new Float32Array(N) };
  const MAP = [[38, 70, 140], [70, 140, 190], [150, 205, 200], [250, 225, 150], [245, 150, 80], [205, 55, 50]];
  const colour = v => { const q = Math.max(0, Math.min(.9999, v)) * (MAP.length - 1), i = Math.floor(q), s = q - i; return MAP[i].map((c, k) => Math.round(c + (MAP[i + 1][k] - c) * s)); };
  const MORE = {};                                                    // extra rise of the centre at the highest pressure, against the healthy cornea (%)
  for (const k in E) { const a = 3 * ((D.np - 1) * N + NZ - 1) + 1; MORE[k] = 5 * Math.round(20 * (E[k].f[a] / E.intact.f[a] - 1)); }
  const TEXT = {
    intact: 'Under the pressure of the eye, the lamellae of collagen stretch and the cornea bulges.',
    laser: 'The laser has thinned and flattened the centre to correct the sight. Under the same pressure, it now rises more.',
    cone: 'Keratoconus: the tissue is thinner and softer at the centre, which rises more and takes the shape of a cone.'
  };
  let eye = 'intact', p = 0, held = calm, sweep = 0;
  function at(c, P = p) {                                             // section at the pressure P
    const q = Math.min(D.np - 1.0001, P / D.pmax * (D.np - 1)), i = Math.floor(q), w = q - i;
    for (let k = 0; k < N; k++) { const a = 3 * (i * N + k), b = a + 3 * N, l = j => c.f[a + j] * (1 - w) + c.f[b + j] * w; c.r[k] = c.x[2 * k] / 2000 + SCALE * l(0) / 20000; c.z[k] = c.x[2 * k + 1] / 2000 + SCALE * l(1) / 20000; c.s[k] = l(2) / 2000; }
  }
  function draw() {
    const w = cv.clientWidth; if (!w) return;
    const h = Math.round(w * .56), d = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + 'px'; }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const st = getComputedStyle(root), ink = st.getPropertyValue('--d-label'), u = w / 13.4, X = r => w / 2 + r * u, Y = z => h * .30 - z * u, fs = w < 380 ? 12 : 13;
    g.fillStyle = st.getPropertyValue('--d-back'); g.fillRect(0, 0, w, h);
    const c = E[eye]; at(c);
    const line = (q, j, sg, first) => { for (let i = 0; i < NR; i++) { const k = i * NZ + j; g[first && !i ? 'moveTo' : 'lineTo'](X(sg * q.r[k]), Y(q.z[k])); } };
    const full = (q, j) => { for (let i = NR - 1; i >= 0; i--) { const k = i * NZ + j; g[i === NR - 1 ? 'moveTo' : 'lineTo'](X(-q.r[k]), Y(q.z[k])); } for (let i = 1; i < NR; i++) { const k = i * NZ + j; g.lineTo(X(q.r[k]), Y(q.z[k])); } };
    // fluid under pressure, below the cornea
    const e = NR - 1, bottom = h - fs * 2.9, gr = g.createLinearGradient(0, Y(0), 0, bottom); gr.addColorStop(0, `rgba(96,170,225,${.35 + .4 * p / D.pmax})`); gr.addColorStop(1, 'rgba(96,170,225,.12)');
    g.fillStyle = gr; g.beginPath(); full(c, 0); g.lineTo(X(c.r[e * NZ]), bottom); g.lineTo(X(-c.r[e * NZ]), bottom); g.closePath(); g.fill();
    // arrows of the pressure, normal to the back face
    const L = .25 + 1.0 * p / D.pmax; g.strokeStyle = 'rgba(230,240,255,.85)'; g.lineWidth = 1.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    for (const f of [0, .3, .6, .84]) for (const sg of f ? [-1, 1] : [1]) { const i = Math.round(f * e), k = i * NZ, k2 = Math.min(e, i + 1) * NZ, k1 = Math.max(0, i - 1) * NZ, tx = c.r[k2] - c.r[k1], tz = c.z[k2] - c.z[k1], l = Math.hypot(tx, tz), nx = i ? -tz / l : 0, nz = i ? tx / l : 1, x1 = c.r[k] - nx * .1, z1 = c.z[k] - nz * .1, x0 = x1 - nx * L, z0 = z1 - nz * L, a = .17;
      g.moveTo(X(sg * x0), Y(z0)); g.lineTo(X(sg * x1), Y(z1)); g.moveTo(X(sg * (x1 - nx * a - nz * a)), Y(z1 - nz * a + nx * a)); g.lineTo(X(sg * x1), Y(z1)); g.lineTo(X(sg * (x1 - nx * a + nz * a)), Y(z1 - nz * a - nx * a)); }
    g.stroke();
    // tissue, coloured by the stretch of the lamellae
    for (const sg of [-1, 1]) for (let i = 0; i < e; i++) for (let j = 0; j < NZ - 1; j++) {
      const a = i * NZ + j, b = a + NZ, v = (c.s[a] + c.s[b] + c.s[a + 1] + c.s[b + 1]) / 4 / SMAX, q = colour(v);
      g.fillStyle = g.strokeStyle = `rgb(${q})`; g.lineWidth = .8; g.beginPath(); g.moveTo(X(sg * c.r[a]), Y(c.z[a])); g.lineTo(X(sg * c.r[b]), Y(c.z[b])); g.lineTo(X(sg * c.r[b + 1]), Y(c.z[b + 1])); g.lineTo(X(sg * c.r[a + 1]), Y(c.z[a + 1])); g.closePath(); g.fill(); g.stroke();
    }
    // lamellae: one layer in two runs across the section and is seen as dots
    for (let j = 1; j < NZ - 1; j++) { g.setLineDash(j % 2 ? [] : [1, 4]); g.lineWidth = j % 2 ? .8 : 1.3; g.strokeStyle = j % 2 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.75)'; g.beginPath(); full(c, j); g.stroke(); }
    g.setLineDash([]); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.4; g.beginPath(); full(c, 0); full(c, NZ - 1); g.stroke();
    // the same cornea without pressure, and the rise of its centre
    at(c, 0); g.setLineDash([5, 4]); g.strokeStyle = '#ffd27a'; g.lineWidth = 1.6; g.beginPath(); full(c, NZ - 1); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffd27a'; g.font = `600 ${fs}px ${st.fontFamily}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(12, fs * 1.3); g.lineTo(40, fs * 1.3); g.stroke(); g.setLineDash([]); g.fillText('without pressure', 47, fs * 1.3);
    at(c);
    // holder
    for (const sg of [-1, 1]) { const x = X(sg * (c.r[e * NZ] - .12)), y = Y(c.z[e * NZ + NZ - 1]) - 5, hw = sg * u * 1.0; g.fillStyle = '#8fa0c2'; g.beginPath(); g.roundRect(Math.min(x, x + hw), y, Math.abs(hw), Math.max(18, .95 * u), 4); g.fill(); g.fillStyle = '#6f82aa'; g.fillRect(Math.min(x, x + hw * .35), y + Math.max(18, .95 * u) - 2, Math.abs(hw * .35), bottom - y - Math.max(18, .95 * u) + 2); }
    // colour scale
    g.font = `600 ${fs}px ${st.fontFamily}`; g.textBaseline = 'middle'; const gw = w * .24, gx = w * .5, y = h - fs * 1.2, lg = g.createLinearGradient(gx, 0, gx + gw, 0); MAP.forEach((q, i) => lg.addColorStop(i / (MAP.length - 1), `rgb(${q})`)); g.fillStyle = lg; g.fillRect(gx, y - 5, gw, 10);
    g.fillStyle = ink; g.textAlign = 'right'; g.fillText('Stretch of the collagen:  low', gx - 7, y); g.textAlign = 'left'; g.fillText('high', gx + gw + 7, y);
    const t = TEXT[eye].replace('#', MORE[eye]); if (say.textContent !== t) say.textContent = t;
    out.textContent = Math.round(p) + ' mmHg';
  }
  root.querySelectorAll('input[name=eye]').forEach(i => i.addEventListener('change', () => { if (i.checked) { eye = i.value; draw(); } }));
  for (const e of ['pointerdown', 'keydown', 'input']) range.addEventListener(e, () => { held = true; p = +range.value; draw(); });
  let last = 0, seen = true;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = ts; return; }
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    if (!held) { sweep += dt; p = 20 - 20 * Math.cos(sweep * 1.05); range.value = p; draw(); }                                     // the pressure goes up and down by itself until the slider is touched
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(cv);
  new ResizeObserver(draw).observe(cv);
  if (calm) { p = 30; range.value = 30; } else requestAnimationFrame(frame);
  draw();
  return { set p(v) { held = true; p = v; range.value = v; draw(); } };
}
/* start each figure shortly before it is seen */
document.querySelectorAll('.cornea-demo').forEach(el => {
  const near = new IntersectionObserver(e => {
    if (!e.some(q => q.isIntersecting)) return; near.disconnect();
    const s = document.createElement('script'); s.src = el.dataset.src; s.onload = () => { el.demo = CorneaDemo(el); }; document.head.appendChild(s);
  }, { rootMargin: '500px' });
  near.observe(el);
});
