/* =====================================================================
   "An ordinary liquid and a porous liquid pass under a dead end".
   ---------------------------------------------------------------------
   Same channel, same flow rate, two liquids, side by side:
   - ordinary liquid (left): it passes under the dead end and does not go up;
   - porous liquid (right): its scaffold goes up into the dead end, compacts
     there and squeezes out part of the liquid that it holds.
   Porous liquid: channel case of the article of G. Sciumè, T. Lavigne and
   W. G. Gray (2026). Ordinary liquid: Stokes flow. See the header of data.js.
   The fields are only interpolated in time; the particles and the material
   lines drawn across the dead end follow the velocities. Only the middle of
   the channel is drawn. The graph gives the speed at mid-height of the dead end.
   Every element .porous-demo of the page is started when it comes near the
   screen (data.js is loaded at that time). It needs: canvas, button.press,
   .say and data-src on the element.
   HTML: resources/templates/projects.ejs   Style: resources/demos/sim-demo.css
   ===================================================================== */
function PorousDemo(root) {
  const cv = root.querySelector('canvas'), btn = root.querySelector('.press'), say = root.querySelector('.say'), D = window.POROUS_LIQUID;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), P = bytes(D.por), VL = new Int8Array(bytes(D.liq).buffer), VS = new Int8Array(bytes(D.sca).buffer), VO = new Int8Array(bytes(D.ord).buffer);
  const NA = 101 * 21, NB = 11 * 51, N = NA + NB, T = D.t, END = T[T.length - 1], SLOW = 2.6, por = new Float32Array(N);      // seconds of screen per second of flow
  const MAP = [[12, 28, 84], [26, 74, 150], [44, 132, 196], [122, 196, 226], [214, 240, 236]];                                // compacted → open pores
  const colour = v => { const q = Math.max(0, Math.min(.9999, v)) * 4, i = Math.floor(q), s = q - i; return MAP[i].map((c, k) => c + (MAP[i + 1][k] - c) * s); };
  const LUT = new Uint8Array(768); for (let i = 0; i < 256; i++) LUT.set(colour(i / 255), 3 * i);
  const left = T.map((_, f) => { let a = 0, b = 0; for (let j = 0; j < 51; j++) for (let i = 0; i < 11; i++) { const q = (i % 10 ? 1 : .5) * (j % 50 ? 1 : .5); a += q * (.28 + .085 * P[f * N + NA + j * 11 + i] / 255); b += q; } return a / b; }).map((v, _, l) => v / l[0]);      // liquid left in the dead end
  let f0 = 0, w1 = 0;
  function at(t) { f0 = 0; while (f0 < T.length - 2 && T[f0 + 1] <= t) f0++; w1 = Math.max(0, Math.min(1, (t - T[f0]) / (T[f0 + 1] - T[f0]))); for (let k = 0; k < N; k++) por[k] = P[f0 * N + k] * (1 - w1) + P[(f0 + 1) * N + k] * w1; }
  const inside = (x, y) => x >= 0 && x <= 100 && y >= 0 && (y <= 20 || (x >= 45 && x <= 55 && y <= 70));                     // mm
  function speed(V, x, y) {                                                                                                  // mm/s
    let o, nx, i, j; if (y <= 20) { o = 0; nx = 101; i = Math.min(99, Math.floor(x)); j = Math.min(19, Math.floor(y)); x -= i; y -= j; } else { o = NA; nx = 11; x -= 45; y -= 20; i = Math.min(9, Math.floor(x)); j = Math.min(49, Math.floor(y)); x -= i; y -= j; }
    const r = [0, 0]; for (const [a, b, w] of [[0, 0, (1 - x) * (1 - y)], [1, 0, x * (1 - y)], [0, 1, (1 - x) * y], [1, 1, x * y]]) for (const [f, z] of [[f0, 1 - w1], [f0 + 1, w1]]) for (let c = 0; c < 2; c++) { const q = V[2 * (f * N + o + (j + b) * nx + i + a) + c] / 127; r[c] += w * z * 30 * q * Math.abs(q); }
    return r;
  }
  function ordinary(_, x, y) {                                                                                               // mm/s
    let o, nx, i, j; if (y <= 20) { o = 0; nx = 101; i = Math.min(99, Math.floor(x)); j = Math.min(19, Math.floor(y)); x -= i; y -= j; } else { o = NA; nx = 11; x -= 45; y -= 20; i = Math.min(9, Math.floor(x)); j = Math.min(49, Math.floor(y)); x -= i; y -= j; }
    const r = [0, 0], m = 1.5 * (D.q[f0] * (1 - w1) + D.q[f0 + 1] * w1); for (const [a, b, w] of [[0, 0, (1 - x) * (1 - y)], [1, 0, x * (1 - y)], [0, 1, (1 - x) * y], [1, 1, x * y]]) for (let c = 0; c < 2; c++) { const q = VO[2 * (o + (j + b) * nx + i + a) + c] / 127; r[c] += w * m * q * Math.abs(q); }
    return r;
  }
  const speeds = T.map((_, f) => { const q = VS[2 * (f * N + NA + 25 * 11 + 5) + 1] / 127; return 30 * q * Math.abs(q); });   // scaffold, middle of the dead end
  const LEVELS = [30, 40, 50, 60], X0 = 22, X1 = 78;                                                                           // material lines and part of the channel drawn, mm
  let liq = [], sca = [], ord = [], lp = [], lo = [], t = 0, rest = 0;
  function seed() {
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, put = (n, gap) => { const l = []; for (let k = 0; k < 9000 && l.length < n; k++) { const x = rnd() * 100, y = rnd() * 70; if (inside(x, y) && x > 1 && y > 1 && (y > 21 ? x > 46 && x < 54 && y < 69 : y < 19 || (x > 46 && x < 54)) && !l.some(q => Math.hypot(q.x - x, q.y - y) < gap)) l.push({ x, y, tr: [] }); } return l; };
    sca = put(150, 3.1); liq = put(190, 2.3); ord = put(300, 2.1); t = 0; rest = 0;
    const lines = () => LEVELS.map(y => [45.4, 46.5, 48, 50, 52, 53.5, 54.6].map(x => ({ x, y, tr: [] }))); lp = lines(); lo = lines();
  }
  function move(l, V, dt, f = speed) {
    for (const p of l) {
      const v = f(V, p.x, p.y), a = p.x + v[0] * dt, b = p.y + v[1] * dt;
      p.tr.push(p.x, p.y); if (p.tr.length > 24) p.tr.splice(0, 2);
      if (a > 100) { p.x = .5; p.tr = []; } else if (inside(a, b)) { p.x = a; p.y = b; }
    }
  }
  const imgs = [[101, 21, 0], [11, 51, NA]].map(([w, h, o]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); return { c, g, d: g.createImageData(w, h), w, h, o }; });
  function step(dt) { at(t); move(sca, VS, dt); move(liq, VL, dt); move(ord, VO, dt, ordinary); lp.forEach(l => move(l, VS, dt)); lo.forEach(l => move(l, VO, dt, ordinary)); }
  const say3 = ['Two liquids are pushed with the same flow rate under a dead end.', 'The ordinary liquid passes by and does not go up. The porous liquid goes up too: its scaffold enters the dead end and squeezes liquid out of it.', () => `With the ordinary liquid, the dead end has not changed. With the porous liquid, the scaffold has compacted there: ${Math.round(100 * (1 - left[left.length - 1]))}% of the liquid has been squeezed out.`];
  function draw() {
    const w = cv.clientWidth; if (!w) return; const m = w * .032, pw = (w - 3 * m) / 2, u = pw / (X1 - X0), small = w < 380, fs = small ? 11.5 : 13, top = fs * 2.4, base = top + 70 * u, gh = w * .13, h = Math.round(base + fs * 5.9 + gh), d = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + 'px'; }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const st = getComputedStyle(root), ink = st.getPropertyValue('--d-label'), font = (q, b = 600) => { g.font = `${b} ${q}px ${st.fontFamily}`; };
    g.fillStyle = st.getPropertyValue('--d-back'); g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    for (const m of imgs) { for (let j = 0, k = 0; j < m.h; j++) for (let i = 0; i < m.w; i++, k++) { const q = 3 * Math.round(por[m.o + k]), r = 4 * ((m.h - 1 - j) * m.w + i); m.d.data[r] = LUT[q]; m.d.data[r + 1] = LUT[q + 1]; m.d.data[r + 2] = LUT[q + 2]; m.d.data[r + 3] = 255; } m.g.putImageData(m.d, 0, 0); }
    const go = Math.min(1, Math.sqrt(Math.max(0, speed(VS, 50, 24)[1]) / 1.6));                                              // how fast the scaffold enters, 0 to 1
    for (const porous of [false, true]) {
      const o = porous ? 2 * m + pw : m, X = x => o + (x - X0) * u, Y = y => base - y * u;
      font(fs + 1, 700); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(porous ? 'Porous liquid' : 'Ordinary liquid', o + pw / 2, fs * 1.15); font(fs);
      const shape = () => { g.beginPath(); g.moveTo(X(X0), Y(0)); g.lineTo(X(X1), Y(0)); g.lineTo(X(X1), Y(20)); g.lineTo(X(55), Y(20)); g.lineTo(X(55), Y(70)); g.lineTo(X(45), Y(70)); g.lineTo(X(45), Y(20)); g.lineTo(X(X0), Y(20)); };
      g.save(); shape(); g.closePath(); g.clip();
      if (porous) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(imgs[1].c, X(44.5), Y(70.5), 11 * u, 51 * u); g.drawImage(imgs[0].c, X(-.5), Y(20.5), 101 * u, 21 * u); } else { g.fillStyle = '#3f7fb8'; g.fillRect(o, top, pw, 70 * u); }
      g.lineCap = 'round';
      if (porous) { g.fillStyle = 'rgba(236,122,72,.95)'; g.strokeStyle = '#7a2a10'; g.lineWidth = 1; for (const p of sca) { g.beginPath(); g.arc(X(p.x), Y(p.y), .95 * u, 0, 7); g.fill(); g.stroke(); } }
      const l = porous ? liq : ord; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .4 * u; g.beginPath(); for (const p of l) { for (let i = 0; i < p.tr.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(p.tr[i]), Y(p.tr[i + 1])); if (p.tr.length) g.lineTo(X(p.x), Y(p.y)); } g.stroke();
      g.fillStyle = '#fff'; g.strokeStyle = 'rgba(10,30,80,.7)'; g.lineWidth = .8; for (const p of l) { g.beginPath(); g.arc(X(p.x), Y(p.y), .5 * u, 0, 7); g.fill(); g.stroke(); }
      // lines of matter: where they were (dashed) and where they are
      for (const [i, q] of (porous ? lp : lo).entries()) { g.strokeStyle = 'rgba(255,226,138,.9)'; g.lineWidth = 1.2; g.setLineDash([2.5, 2.5]); g.beginPath(); g.moveTo(X(45), Y(LEVELS[i])); g.lineTo(X(55), Y(LEVELS[i])); g.stroke(); g.setLineDash([]); g.strokeStyle = '#ffe28a'; g.lineWidth = 2.6; g.beginPath(); q.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](X(p.x), Y(p.y))); g.stroke(); }
      g.restore(); shape(); g.strokeStyle = ink; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
      // beside the dead end: what goes in and out
      const side = (sg, c, words, dir) => {
        const x = X(sg < 0 ? 41 : 59), y0 = Y(27), n = (4 + 9 * go) * u, a = 1.7 * u; g.globalAlpha = .35 + .65 * go; g.strokeStyle = c; g.lineWidth = .9 * u; g.lineCap = 'round';
        g.beginPath(); const yb = dir > 0 ? y0 : y0 - n, ye = dir > 0 ? y0 - n : y0; g.moveTo(x, yb); g.lineTo(x, ye); g.moveTo(x - a, ye + dir * a); g.lineTo(x, ye); g.lineTo(x + a, ye + dir * a); g.stroke();
        g.globalAlpha = 1; g.fillStyle = c; g.textAlign = 'center'; words.forEach((q, i) => g.fillText(q, sg < 0 ? (X(X0) + X(45)) / 2 : (X(55) + X(X1)) / 2, Y(47) + (i - 1) * fs * 1.2)); };
      if (porous) { side(-1, '#ffb089', ['scaffold', 'goes in'], 1); side(1, '#ffffff', ['liquid', 'goes out'], -1); }
      else { g.fillStyle = ink; g.textAlign = 'center'; ['nothing', 'goes in'].forEach((q, i) => g.fillText(q, (X(X0) + X(45)) / 2, Y(47) + (i - 1) * fs * 1.2)); }
      g.fillStyle = ink; g.textAlign = 'left'; g.fillText('flow →', X(X0), Y(20) - fs * .85);
    }
    // legend
    let x = m, y = base + fs * 1.5; g.textAlign = 'left'; const dot = (c, r, q) => { g.fillStyle = c; g.beginPath(); g.arc(x + 5, y, r, 0, 7); g.fill(); g.fillStyle = ink; g.fillText(q, x + 13, y); x += 13 + g.measureText(q).width + fs; };
    dot('rgb(236,122,72)', 4.2, 'scaffold'); dot('#fff', 2.8, 'liquid');
    const gx2 = w - m - g.measureText('open').width - 6, gw = Math.min(w * .18, gx2 - x - g.measureText('pores: tight').width - 8), gx = gx2 - gw, lg = g.createLinearGradient(gx, 0, gx2, 0); MAP.forEach((c, i) => lg.addColorStop(i / 4, `rgb(${c})`)); g.fillStyle = lg; g.fillRect(gx, y - 5, gw, 10); g.strokeStyle = 'rgba(230,237,250,.6)'; g.lineWidth = 1; g.strokeRect(gx, y - 5, gw, 10); g.fillStyle = ink; g.fillText('open', gx2 + 6, y); g.textAlign = 'right'; g.fillText('pores: tight', gx - 6, y);
    graph(g, m, base + fs * 3.4, w - 2 * m, gh, fs, ink);
    const k = t < .25 ? 0 : t < 3.6 ? 1 : 2, q = typeof say3[k] === 'function' ? say3[k]() : say3[k]; if (say.textContent !== q) say.textContent = q;
  }
  /* speed at mid-height of the dead end, against time */
  function graph(g, x, y, w, h, fs, ink) {
    const X = q => x + w * q / END, y0 = y + fs * 1.1 + h, Z = v => y0 - h * v / 1.2, now = speeds[f0] * (1 - w1) + speeds[f0 + 1] * w1;
    g.textAlign = 'left'; g.fillStyle = ink; g.fillText('Speed inside the dead end', x, y); g.textAlign = 'right'; g.fillText('time →', x + w, y0 + fs * .85);
    g.strokeStyle = 'rgba(230,237,250,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + fs * .9); g.lineTo(x, y0); g.lineTo(x + w, y0); g.stroke();
    g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = '#ec7a48'; g.beginPath(); g.moveTo(X(0), y0); for (let k = 1; k <= f0; k++) g.lineTo(X(T[k]), Z(speeds[k])); g.lineTo(X(t), Z(now)); g.stroke(); g.strokeStyle = '#8fc4ee'; g.beginPath(); g.moveTo(X(0), y0); g.lineTo(X(t), y0); g.stroke();
    g.fillStyle = '#ec7a48'; g.beginPath(); g.arc(X(t), Z(now), 3.6, 0, 7); g.fill(); g.fillStyle = '#8fc4ee'; g.beginPath(); g.arc(X(t), y0, 3.6, 0, 7); g.fill();
    g.textAlign = 'left'; if (t > 1.9) { g.fillStyle = '#ffb089'; g.fillText('porous liquid', X(2) + 6, Z(1.02)); } if (t > .5) { g.fillStyle = '#8fc4ee'; g.fillText('ordinary liquid', X(0), y0 + fs * .85); }
  }
  let last = 0, seen = true;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = ts; return; }
    const dt = Math.min(.05, (ts - last) / 1000 || 0) / SLOW; last = ts;
    if (t < END) { const s = dt * (t < .5 ? .35 : 1); t = Math.min(END, t + s); step(s); } else if ((rest += dt * SLOW) > 3.5) seed(), at(0);     // the first half second is slowed down further
    draw();
  }
  const still = () => { seed(); while (t < 2.6) { t += .02; step(.02); } draw(); };
  btn.addEventListener('click', () => { seed(); at(0); if (calm) still(); });
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(cv);
  seed(); at(0);
  if (calm) { btn.hidden = true; still(); new ResizeObserver(draw).observe(cv); } else requestAnimationFrame(frame);
  return { get t() { return t; } };
}
/* start each figure shortly before it is seen */
document.querySelectorAll('.porous-demo').forEach(el => {
  const near = new IntersectionObserver(e => {
    if (!e.some(q => q.isIntersecting)) return; near.disconnect();
    const s = document.createElement('script'); s.src = el.dataset.src; s.onload = () => { el.demo = PorousDemo(el); }; document.head.appendChild(s);
  }, { rootMargin: '500px' });
  near.observe(el);
});
