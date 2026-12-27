/* =====================================================================
   "Cells pulling on a gel": qualitative figure of the hydrogel project.
   ---------------------------------------------------------------------
   Simplified model, computed live: a sheet of fibres (springs, softer when
   they are shortened) seen from above, with cells that pull along their axis
   and slowly turn towards the direction in which the gel is stretched.
   Three set-ups: free gel; gel held by twelve pillars; same gel once its two
   sides have been cut off, held by the four pillars of the central strip.
   It is NOT the poromechanical model of the article, so no number is shown.
   Every element .gel-demo of the page is started when it comes near the
   screen. Inside, it needs: canvas, button.press, input[name=hold], .say
   and the two gauges .g-size i, .g-pull i.
   HTML: resources/templates/projects.ejs   Style: resources/demos/sim-demo.css
   ===================================================================== */
function GelModel() {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = 25, h = 10 / (n - 1), N = n * n, X = new Float64Array(2 * N), x = new Float64Array(2 * N), f = new Float64Array(2 * N);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, e = i === 0 || j === 0 || i === n - 1 || j === n - 1 ? .12 : .5;
    X[2 * k] = -5 + i * h + (rnd() - .5) * h * e; X[2 * k + 1] = -5 + j * h + (rnd() - .5) * h * e;
  }
  const S = [];                                                       // fibres: [a, b, rest length, stiffness]
  const link = (a, b, keep) => { if (rnd() < keep) S.push([a, b, Math.hypot(X[2 * a] - X[2 * b], X[2 * a + 1] - X[2 * b + 1]), .5 + rnd()]); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, edge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
    if (i < n - 1) link(k, k + 1, edge ? 1 : .88); if (j < n - 1) link(k, k + n, edge ? 1 : .88);
    if (i < n - 1 && j < n - 1) { link(k, k + n + 1, .7); link(k + 1, k + n, .7); }
  }
  const edge = (a, b) => { const l = []; for (let i = a; i <= b; i++) l.push(i); for (let j = 1; j < n; j++) l.push(j * n + b); for (let i = b - 1; i >= a; i--) l.push((n - 1) * n + i); for (let j = n - 2; j > 0; j--) l.push(j * n + a); return l; };
  const C0 = 7, C1 = 17, inCore = k => k % n >= C0 && k % n <= C1, rimAll = edge(0, n - 1), rimCore = edge(C0, C1);      // central strip, kept after the cut
  const near = (cx, cy, r) => { const l = []; for (let k = 0; k < N; k++) if (Math.hypot(X[2 * k] - cx, X[2 * k + 1] - cy) < r) l.push(k); return l; };
  const pillars = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (i % 3 === 0 || j % 3 === 0) { const X0 = -4.05 + 2.7 * i, Y0 = -4.05 + 2.7 * j; pillars.push({ X0, Y0, x: X0, y: Y0, core: i % 3 !== 0, on: true, fx: 0, fy: 0, nodes: near(X0, Y0, .55) }); }
  const cells = []; for (let t = 0; t < 4000 && cells.length < 62; t++) {
    const cx = (rnd() - .5) * 9.2, cy = (rnd() - .5) * 9.2;
    if (cells.some(c => Math.hypot(c.X - cx, c.Y - cy) < .98) || pillars.some(p => Math.hypot(p.X0 - cx, p.Y0 - cy) < .85)) continue;
    cells.push({ X: cx, Y: cy, x: cx, y: cy, a: rnd() * Math.PI, a0: 0, near: near(cx, cy, .8), wide: near(cx, cy, 2.6), core: Math.abs(cx) < 1.95, s: .85 + rnd() * .3 });
  }
  cells.forEach(c => { c.a0 = c.a; c.all = [c.near, c.wide]; c.cut = [c.near.filter(inCore), c.wide.filter(inCore)]; });
  S.forEach(q => { q.push(inCore(q[0]) && inCore(q[1])); });          // fibre of the strip
  const m = { n, N, X, x, S, rim: rimAll, pillars, cells, pull: 0, active: 1, hold: 'all', cut: false, strain: new Float32Array(S.length) };
  const area = p => { const rim = m.rim; let s = 0; for (let k = 0; k < rim.length; k++) { const a = rim[k], b = rim[(k + 1) % rim.length]; s += p[2 * a] * p[2 * b + 1] - p[2 * b] * p[2 * a + 1]; } return Math.abs(s) / 2; };
  m.reset = () => { x.set(X); m.pull = 0; pillars.forEach(p => { p.x = p.X0; p.y = p.Y0; }); cells.forEach(c => { c.a = c.a0; }); };
  m.setHold = w => { m.hold = w; m.cut = w === 'cut'; m.rim = m.cut ? rimCore : rimAll; pillars.forEach(p => { p.on = w === 'all' || (m.cut && p.core); }); cells.forEach(c => { [c.near, c.wide] = m.cut ? c.cut : c.all; }); };
  m.step = dt => {                                                    // overdamped: velocity = force
    m.pull += (m.active - m.pull) * dt * .02;
    f.fill(0);
    for (let q = 0; q < S.length; q++) { const [a, b, l0, k, core] = S[q]; if (m.cut && !core) continue; const dx = x[2 * b] - x[2 * a], dy = x[2 * b + 1] - x[2 * a + 1], l = Math.hypot(dx, dy) || 1e-9, e = l / l0 - 1; m.strain[q] = e; const t = k * (e > 0 ? e * (1 + 2 * e) : .3 * e - 2.2 * e * e + (e < -.35 ? 4 * (e + .35) : 0)) / l; f[2 * a] += t * dx; f[2 * a + 1] += t * dy; f[2 * b] -= t * dx; f[2 * b + 1] -= t * dy; }
    for (const c of cells) {
      if (m.cut && !c.core) continue;
      let mx = 0, my = 0; for (const k of c.near) { mx += x[2 * k]; my += x[2 * k + 1]; } mx /= c.near.length; my /= c.near.length; c.x = mx; c.y = my;
      const dx = Math.cos(c.a), dy = Math.sin(c.a), T = .38 * m.pull;
      for (const k of c.near) { const s = -T * ((x[2 * k] - mx) * dx + (x[2 * k + 1] - my) * dy); f[2 * k] += s * dx; f[2 * k + 1] += s * dy; }
    }
    for (const p of pillars) { p.fx = p.fy = 0; if (!p.on) { p.x += (p.X0 - p.x) * .05; p.y += (p.Y0 - p.y) * .05; continue; }
      for (const k of p.nodes) { if (m.cut && !inCore(k)) continue; const ux = p.x + X[2 * k] - p.X0 - x[2 * k], uy = p.y + X[2 * k + 1] - p.Y0 - x[2 * k + 1]; f[2 * k] += 1.6 * ux; f[2 * k + 1] += 1.6 * uy; p.fx -= 1.6 * ux; p.fy -= 1.6 * uy; }
      p.x += dt * .12 * (p.fx - 3.4 * (p.x - p.X0)); p.y += dt * .12 * (p.fy - 3.4 * (p.y - p.Y0)); }
    for (let k = 0; k < 2 * N; k++) x[k] += Math.max(-.02, Math.min(.02, dt * f[k]));     // bounded: no blow-up when fibres are crushed
  };
  m.turn = dt => {                                                    // cells turn towards the most stretched direction of their surroundings
    for (const c of cells) {
      if (m.cut && !c.core) continue;
      let a = 0, b = 0, d = 0, e = 0, g = 0, r = 0, s = 0, mx = 0, my = 0, MX = 0, MY = 0; const w = c.wide, z = w.length;
      for (const k of w) { mx += x[2 * k]; my += x[2 * k + 1]; MX += X[2 * k]; MY += X[2 * k + 1]; } mx /= z; my /= z; MX /= z; MY /= z;
      for (const k of w) { const P = X[2 * k] - MX, Q = X[2 * k + 1] - MY, u = x[2 * k] - mx, v = x[2 * k + 1] - my; a += P * P; b += P * Q; d += Q * Q; e += u * P; g += u * Q; r += v * P; s += v * Q; }
      const D = a * d - b * b, F0 = (e * d - g * b) / D, F1 = (g * a - e * b) / D, F2 = (r * d - s * b) / D, F3 = (s * a - r * b) / D;
      const Bx = F0 * F0 + F1 * F1, Bxy = F0 * F2 + F1 * F3, By = F2 * F2 + F3 * F3, dir = .5 * Math.atan2(2 * Bxy, Bx - By), an = Math.hypot(Bx - By, 2 * Bxy) / (Bx + By);
      c.a += dt * m.pull * Math.min(1, an * 9) * Math.sin(2 * (dir - c.a));
    }
  };
  m.size = () => area(x) / area(X);
  m.load = () => pillars.reduce((s, p) => s + (p.on ? Math.hypot(p.fx, p.fy) : 0), 0) / (pillars.filter(p => p.on).length || 1);
  m.align = () => { let c = 0, s = 0, n = 0; cells.forEach(q => { if (m.cut && !q.core) return; n++; c += Math.cos(2 * q.a); s += Math.sin(2 * q.a); }); return [c / n, s / n]; };
  m.setHold('all'); m.reset();
  return m;
}

function GelDemo(root) {
  const $ = s => root.querySelector(s), cv = $('canvas'), btn = $('.press'), say = $('.say'), gs = $('.g-size i'), gp = $('.g-pull i');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, m = GelModel();
  const TEXT = {
    free: 'Nothing holds the gel: the cells pull it together, it shrinks and squeezes its liquid out.',
    all: 'Held by pillars all around, the gel cannot shrink: the cells bend the pillars and tension builds up.',
    cut: 'The two sides are cut off, four pillars remain: the strip narrows, and the cells line up between the pillars.',
    off: 'The cells let go: the gel springs back.'
  };
  const drops = [];
  let last = 0, seen = true, k = 0, size0 = 1, gone = 1;                // gone: 0 → 1 while the cut sides leave the picture
  const text = () => { say.textContent = m.active ? TEXT[m.hold] : TEXT.off; btn.textContent = m.active ? 'Relax the cells' : 'Make the cells pull'; };
  btn.addEventListener('click', () => { m.active = m.active ? 0 : 1; text(); if (calm) settle(); });
  root.querySelectorAll('input[name=hold]').forEach(i => i.addEventListener('change', () => {
    if (!i.checked) return;
    if (!(m.hold === 'all' && i.value === 'cut')) { m.reset(); drops.length = 0; }      // all → cut: the held gel is cut, as in the experiments
    m.active = 1; m.setHold(i.value); gone = m.cut && !calm ? 0 : 1; size0 = m.size(); text(); if (calm) settle();
  }));
  function advance(n) { for (let q = 0; q < n; q++) { m.step(.06); if (++k % 4 === 0) m.turn(.018); } }
  function settle() { advance(6000); draw(0); }

  function draw(dt) {
    const w = cv.clientWidth; if (!w) return;
    const h = Math.round(w * .74), d = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + 'px'; }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const u = h / 11.6, X = v => w / 2 + v * u, Y = v => h / 2 - v * u, x = m.x;
    const st = getComputedStyle(root);
    g.fillStyle = st.getPropertyValue('--d-back'); g.fillRect(0, 0, w, h);
    const outline = p => { g.beginPath(); m.rim.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(p[2 * q]), Y(p[2 * q + 1]))); g.closePath(); };
    // initial outline
    g.setLineDash([5, 5]); g.lineWidth = 1.2; g.strokeStyle = 'rgba(230,237,250,.45)'; g.strokeRect(X(-5), Y(5), 10 * u, 10 * u); if (m.cut) { g.beginPath(); for (const v of [-2.08, 2.08]) { g.moveTo(X(v), Y(5)); g.lineTo(X(v), Y(-5)); } g.stroke(); } g.setLineDash([]);
    gone = Math.min(1, gone + dt / 1.4);
    // liquid leaving the gel
    const s = m.size(), out = Math.max(0, size0 - s); size0 = s;
    if (dt) { let c = Math.min(6, out * 1500 * (.6 + Math.random() * .8)); while (c-- > Math.random()) { const q = m.rim[Math.floor(Math.random() * m.rim.length)], a = Math.atan2(x[2 * q + 1], x[2 * q]) + (Math.random() - .5) * .8; drops.push({ x: x[2 * q], y: x[2 * q + 1], vx: Math.cos(a) * .9, vy: Math.sin(a) * .9, t: 0, r: .05 + Math.random() * .07 }); } }
    for (let i = drops.length - 1; i >= 0; i--) { const o = drops[i]; o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= 1 - .5 * dt; o.vy *= 1 - .5 * dt; if (o.t > 2.4) { drops.splice(i, 1); continue; } g.globalAlpha = .85 * (1 - o.t / 2.4); g.fillStyle = '#7cc4f0'; g.beginPath(); g.arc(X(o.x), Y(o.y), o.r * u, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // gel and fibres, coloured by their stretch
    outline(x); g.fillStyle = 'rgba(244,226,214,.17)'; g.fill();
    g.lineCap = 'round';
    if (m.cut && gone < 1) { g.globalAlpha = 1 - gone; g.strokeStyle = 'rgba(214,208,218,.55)'; g.lineWidth = u * .045; g.beginPath(); for (const [a, b, , , core] of m.S) if (!core && (x[2 * a] < 0) === (x[2 * b] < 0) && Math.abs(x[2 * a] + x[2 * b]) > 3.6) { const s = (x[2 * a] < 0 ? -1 : 1) * gone * 1.6; g.moveTo(X(x[2 * a] + s), Y(x[2 * a + 1])); g.lineTo(X(x[2 * b] + s), Y(x[2 * b + 1])); } g.stroke(); g.globalAlpha = 1; }
    const groups = [[], [], [], [], []]; m.S.forEach((q, i) => { if (m.cut && !q[4]) return; const e = m.strain[i]; groups[e < -.08 ? 0 : e < .02 ? 1 : e < .08 ? 2 : e < .16 ? 3 : 4].push(q); });
    ['rgba(150,180,225,.40)', 'rgba(214,208,218,.55)', 'rgba(246,214,170,.75)', 'rgba(250,170,95,.9)', 'rgba(255,120,60,1)'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = u * (.035 + .012 * i); g.beginPath(); for (const [a, b] of groups[i]) { g.moveTo(X(x[2 * a]), Y(x[2 * a + 1])); g.lineTo(X(x[2 * b]), Y(x[2 * b + 1])); } g.stroke(); });
    // cells
    for (const c of m.cells) {
      if (m.cut && !c.core) continue;
      const L = .62 * c.s * (1 - .10 * m.pull), B = .145 * c.s * (1 + .15 * m.pull);
      g.save(); g.translate(X(c.x), Y(c.y)); g.rotate(-c.a); g.scale(u, u);
      g.beginPath(); g.moveTo(-L, 0); g.bezierCurveTo(-L * .45, -B * .25, -L * .35, -B, 0, -B); g.bezierCurveTo(L * .35, -B, L * .45, -B * .25, L, 0); g.bezierCurveTo(L * .45, B * .25, L * .35, B, 0, B); g.bezierCurveTo(-L * .35, B, -L * .45, B * .25, -L, 0); g.closePath();
      g.fillStyle = '#e0566b'; g.fill(); g.lineWidth = .025; g.strokeStyle = '#7d1c34'; g.stroke();
      g.beginPath(); g.ellipse(0, 0, .15 * c.s, .075 * c.s, 0, 0, 7); g.fillStyle = '#5b1230'; g.fill(); g.restore();
    }
    // pillars, with their initial position
    for (const p of m.pillars) if (p.on) {
      g.lineWidth = 1.3; g.strokeStyle = 'rgba(230,237,250,.7)'; g.beginPath(); g.arc(X(p.X0), Y(p.Y0), .36 * u, 0, 7); g.stroke();
      const r = g.createRadialGradient(X(p.x) - .1 * u, Y(p.y) - .1 * u, 0, X(p.x), Y(p.y), .38 * u); r.addColorStop(0, '#ffffff'); r.addColorStop(1, '#9fb0cf'); g.fillStyle = r; g.beginPath(); g.arc(X(p.x), Y(p.y), .36 * u, 0, 7); g.fill();
    }
    gs.style.transform = `scaleX(${Math.max(0, Math.min(1, (s - .4) / .6))})`; gp.style.transform = `scaleX(${Math.min(1, m.load() * 1.5)})`;
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = ts; return; }
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    advance(Math.round(dt * 600)); draw(dt);
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(cv);
  text();
  if (calm) { settle(); new ResizeObserver(() => draw(0)).observe(cv); } else requestAnimationFrame(frame);
  return m;
}
/* start each figure shortly before it is seen */
document.querySelectorAll('.gel-demo').forEach(el => {
  const near = new IntersectionObserver(e => { if (e.some(q => q.isIntersecting)) { near.disconnect(); el.demo = GelDemo(el); } }, { rootMargin: '200px' });
  near.observe(el);
});
