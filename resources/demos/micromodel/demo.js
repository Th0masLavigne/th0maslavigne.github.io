/* =====================================================================
   "Where can the oil go?": drainage of a water-filled micromodel.
   ---------------------------------------------------------------------
   The grains are those of the chip of the article of G. Sciumè, H. Pi,
   A. Omari and T. Lavigne (2026), see the header of data.js. Two views:
     inject  oil is pushed in at a constant rate: it always takes the widest
             throat of the front, and cuts off pockets of water on its way;
     reach   part of the pores that a given pressure can reach (throats wide
             enough all the way from the inlet), chosen with the slider.
   Every element .micro-demo of the page is started when it comes near the
   screen (data.js is loaded at that time). It needs: canvas.stage,
   canvas.trace, button.press, input[name=view], input[type=range], .say and
   data-src on the element.
   HTML: resources/templates/projects.ejs   Style: resources/demos/sim-demo.css
   ===================================================================== */
function MicroDemo(root, img) {
  const $ = s => root.querySelector(s), cv = $('.stage'), tr = $('.trace'), btn = $('.press'), say = $('.say'), range = $('input[type=range]'), slide = $('.slide');
  const D = window.MICROMODEL, W = D.w, H = D.h, NB = D.bins, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const o = off.getContext('2d', { willReadFrequently: true }); o.drawImage(img, 0, 0);
  const px = o.getImageData(0, 0, W, H).data, N = W * H, A = new Uint8Array(N), B = new Uint8Array(N), C = new Uint8Array(N);
  for (let i = 0; i < N; i++) { A[i] = px[4 * i]; B[i] = px[4 * i + 1]; C[i] = px[4 * i + 2]; }
  const out = o.createImageData(W, H), P = new Uint32Array(out.data.buffer), rgb = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
  const GRAIN = rgb(236, 229, 217), WATER = rgb(94, 190, 232), SHUT = rgb(24, 58, 128), HATCH = rgb(58, 98, 172), OIL = rgb(214, 66, 40);
  const fresh = Array.from({ length: 24 }, (_, k) => { const s = 1 - k / 24; return rgb(214 + 41 * s, 66 + 130 * s, 40 + 90 * s); });          // the oil that has just arrived is lighter
  let view = 'inject', t = 0, rest = 0, sweep = 0, held = false;
  function paint() {
    if (view === 'inject') {
      const b = Math.floor(t);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const a = A[i];
        if (a === 255) P[i] = GRAIN;
        else if (a <= NB && a <= b) { const k = b - a; P[i] = k < 24 && t < NB ? fresh[k] : OIL; }
        else if (a === 251 && C[i] <= b && b > 4) P[i] = (x + y) % 14 < 3 ? HATCH : SHUT;
        else P[i] = WATER;
      }
    } else {
      const b = +range.value;
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) P[i] = A[i] === 255 ? GRAIN : B[i] <= b && B[i] < 255 ? OIL : (x + y) % 14 < 3 ? HATCH : SHUT;
    }
    o.putImageData(out, 0, 0);
  }
  function fit(c, h) { const w = c.clientWidth, d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.height = h + 'px'; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g; }
  function draw() {
    const w = cv.clientWidth; if (!w) return;
    const st = getComputedStyle(root), ink = st.getPropertyValue('--d-label'), fs = w < 380 ? 12 : 13, top = fs * 2, gw = w - 24, gh = gw * H / W, h = Math.round(gh + 2 * top), g = fit(cv, h);
    paint();
    g.fillStyle = st.getPropertyValue('--d-back'); g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(off, 12, top, gw, gh);
    g.font = `600 ${fs}px ${st.fontFamily}`; g.textBaseline = 'middle'; g.fillStyle = ink; g.textAlign = 'center';
    g.fillText('↑  water pushed out', w / 2, top / 2); g.fillText('↑  oil injected  ↑', w / 2, h - top / 2);
    const mm = gw / 5; g.textAlign = 'right'; g.fillText('1 mm', w - 18 - mm, h - top / 2); g.fillRect(w - 12 - mm, h - top / 2 - 1.5, mm, 3);
  }
  function curve() {
    if (view !== 'inject') return;
    const h = 74, g = fit(tr, h), w = tr.clientWidth, st = getComputedStyle(root), ink = getComputedStyle(say).color, X = k => 14 + (w - 28) * k / (NB - 1), Y = v => 50 - 40 * v; if (!w) return;
    g.clearRect(0, 0, w, h); g.strokeStyle = ink; g.globalAlpha = .3; g.lineWidth = 1; g.beginPath(); g.moveTo(14, 54); g.lineTo(w - 14, 54); g.stroke(); g.globalAlpha = 1;
    g.font = `13px ${st.fontFamily}`; g.textBaseline = 'middle'; g.fillStyle = ink; g.textAlign = 'left'; g.fillText('Pressure at the inlet', 14, 65); g.textAlign = 'right'; g.fillText('time →', w - 14, 65);
    const n = Math.min(NB - 1, Math.floor(t)); g.strokeStyle = '#e8743b'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); for (let k = 0; k <= n; k++) g[k ? 'lineTo' : 'moveTo'](X(k), Y(D.pressure[k])); g.stroke();
    g.fillStyle = '#e8743b'; g.beginPath(); g.arc(X(n), Y(D.pressure[n]), 4, 0, 7); g.fill();
  }
  const micron = b => { const p = 1 / 14 + (1 / 2.6 - 1 / 14) * b / 254; return Math.round(2 / p * 5000 / W / 5) * 5; };           // width of the narrowest throat that the oil can enter
  function text() {
    let s;
    if (view === 'inject') s = t < 60 ? 'The oil does not like the glass: it enters the widest throats first.' : t < 170 ? 'It advances by jumps: the pressure rises before a narrow throat, then drops in the pore behind it.' : t < NB ? 'By closing a loop, it cuts off a pocket of water: this water can no longer leave.' : 'The oil has gone through. The hatched water is trapped, the light one could still be pushed out.';
    else s = `At this pressure, the oil passes the throats wider than about ${micron(+range.value)} µm. The hatched zones are out of its reach.`;
    if (say.textContent !== s) say.textContent = s;
  }
  function all() { draw(); curve(); text(); }
  function setView(v) { view = v; slide.hidden = v !== 'reach'; tr.hidden = v === 'reach'; btn.hidden = v === 'reach' || calm; if (v === 'inject') { t = calm ? NB : 0; rest = 0; } else { held = calm; sweep = 0; range.value = calm ? 130 : 0; } all(); }
  root.querySelectorAll('input[name=view]').forEach(i => i.addEventListener('change', () => { if (i.checked) setView(i.value); }));
  btn.addEventListener('click', () => { t = 0; rest = 0; });
  for (const e of ['pointerdown', 'keydown', 'input']) range.addEventListener(e, () => { held = true; all(); });
  let last = 0, seen = true;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = ts; return; }
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    if (view === 'inject') {
      if (t < NB) t = Math.min(NB, t + dt * 17); else if ((rest += dt) > 5) { t = 0; rest = 0; } else return;
      all();
    } else if (!held) { sweep += dt; range.value = 127 - 127 * Math.cos(sweep * .55); all(); }                                       // the slider moves by itself until it is touched
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(cv);
  new ResizeObserver(all).observe(cv);
  setView('inject');
  if (!calm) requestAnimationFrame(frame);
  return { get t() { return t; }, set t(v) { t = v; }, setView };
}
/* start each figure shortly before it is seen */
document.querySelectorAll('.micro-demo').forEach(el => {
  const near = new IntersectionObserver(e => {
    if (!e.some(q => q.isIntersecting)) return; near.disconnect();
    const s = document.createElement('script'); s.src = el.dataset.src;
    s.onload = () => { const i = new Image(); i.onload = () => { el.demo = MicroDemo(el, i); }; i.src = 'data:image/png;base64,' + window.MICROMODEL.png; };
    document.head.appendChild(s);
  }, { rootMargin: '500px' });
  near.observe(el);
});
