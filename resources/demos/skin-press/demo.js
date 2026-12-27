/* =====================================================================
   "Press on the skin": drawing and controls (the physics is in model.js).
   ---------------------------------------------------------------------
   Two fluids are drawn: the blood in the vessels (red) and the interstitial
   fluid between them (blue dots), which never crosses a vessel. A blue tint shows where the interstitial
   fluid is under pressure: it takes the load and pinches the vessels. The
   dots follow its flow (Darcy), enlarged SEEP times to be visible. The
   arrows are its push on the walls of the vessels (rise of its pressure).
   Qualitative figure: no number is shown. Every element .skin-demo of the
   page is started when it comes near the screen. Inside, it needs:
     canvas.stage  canvas.trace  button.press  input[name=load]  .say
   Colours and layout: demo.css (variables --d-…, light and dark).
   HTML of the block: resources/templates/projects.ejs (field `demo` of
   projects/projects.yml).
   ===================================================================== */
function SkinDemo(root) {
  const $ = s => root.querySelector(s), stage = $('.stage'), trace = $('.trace'), btn = $('.press'), say = $('.say');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = 8, SEEP = 40, PMAX = 5.7, END = 160, m = SkinModel({}), { L, H } = m, a = m.o.a, X0 = L / 2;
  /* flow under the probe when nobody presses, every 10 s (computed by tools/demos/skin-press/check.js): the starting state is
     not quite at equilibrium, so the curve is drawn relative to unpressed skin, which stays on the line "at rest" */
  const CONTROL = [100, 102.3, 103.7, 105, 106.1, 107.1, 108, 108.9, 109.8, 110.7, 111.5, 112.3, 113.1, 113.8, 114.6, 115.3, 116.1];
  const control = t => { const i = Math.min(15, Math.floor(t / 10)); return CONTROL[i] + (CONTROL[i + 1] - CONTROL[i]) * (t / 10 - i); };
  m.rest(false);
  const REST = m.U.slice(), A = REST.slice(), B = REST.slice(), V = REST.slice(), q0 = m.flux(X0, REST), f0 = m.fluid(X0, REST);      // PMAX: highest overpressure of the interstitial fluid, firm press (kPa)

  /* ---- state ---- */
  let mode = 'rest', down = false, p = 0, t = 0, acc = 0, busy = false, run = [], old = null, release = null, target = 31.6, cur = 100;
  const TEXT = {
    rest: 'Blood flows in the vessels. Around them, the tissue is a sponge filled with interstitial fluid.',
    press: 'The fluid takes the load: its pressure rises and it squeezes the vessels shut. The blood stops.',
    hold: 'The fluid slowly seeps away between the vessels. Its push drops a little, but still keeps them closed.',
    back: 'Released: the fluid stops pushing, the vessels reopen and the blood rushes back.',
    end: 'The flow settles back. Try a shorter or a longer press.'
  };
  let said = '';
  const speak = k => { if (said !== k) { said = k; say.textContent = TEXT[k]; } };

  function press() {
    if (down) return;
    down = true; mode = 'press'; btn.classList.add('on');
    if (run.length > 20) old = { run: run, release: release };
    A.set(V); m.U.set(REST); B.set(REST);                 // every press is a new measurement, from the same rest
    p = 0; t = 0; acc = 0; busy = false; release = null; run = [[0, 100, 0]];
    speak('press');
  }
  function letGo() { if (!down) return; down = false; mode = 'back'; release = t; btn.classList.remove('on'); }

  /* ---- time: one solver iteration per frame, SPEED seconds of tissue per second of screen ---- */
  function advance(dt) {
    if (mode === 'rest' || mode === 'end') { acc = Math.min(1, acc + dt * SPEED); return; }
    acc = Math.min(1, acc + dt * SPEED);
    if (!busy && acc >= 1) {
      acc = 0; A.set(B);
      const goal = down ? target : 0; p += Math.max(-target / 2, Math.min(target / 2, goal - p));
      m.begin(1, p, X0); busy = true;
    }
    if (busy) for (let k = 0, t0 = performance.now(); k < 8 && busy; k++) {
      if (m.iterate(3e-3)) {
        busy = false; B.set(m.U); t += 1;
        cur = Math.max(0, 100 * 100 * m.flux(X0, B) / q0 / control(t)); run.push([t, cur, (m.fluid(X0, B) - f0) / PMAX]);
        if (down && t > 12) speak('hold');
        if (!down && p === 0) speak('back');
        if (t >= END) { if (down) letGo(); mode = 'end'; speak('end'); }
      }
      if (performance.now() - t0 > 5) break;
    }
    if (busy) acc = Math.min(acc, .999);
  }

  /* ---- drawing of the skin ---- */
  const css = {};
  const swatch = document.createElement('i'); swatch.hidden = true; root.appendChild(swatch);      // a canvas needs resolved colours
  function colours() { const s = getComputedStyle(root); for (const k of ['bg', 'air', 'label', 'pale', 'rest', 'flush', 'epi', 'vessel', 'cell', 'bone', 'boneink', 'ink', 'muted', 'line', 'band', 'curve', 'fluid', 'tint', 'push']) { swatch.style.color = `var(--d-${k})`; css[k] = getComputedStyle(swatch).color; } css.font = s.fontFamily; css.rgb = ['pale', 'rest', 'flush', 'tint'].map(k => css[k].match(/[\d.]+/g).slice(0, 3).map(Number)); }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const depth = [.42, .85, 1.32, 1.84, 2.42, 3.0, 3.55], width = [.06, .09, .12, .16, .2, .24, .2];
  const yv = (i, x) => H - depth[i] + (.05 + .022 * i) * Math.sin(x * (1.5 - .1 * i) + i * 2.1) + .04 * Math.sin(x * 3.3 + i);
  const vessels = depth.map((_, i) => ({ w: width[i], pts: Array.from({ length: 61 }, (_, k) => { const x = L * k / 60; return [x, yv(i, x)]; }) }));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) {
    const x1 = .5 + k * 3 + rnd() * 1.8, x2 = x1 + .5 + rnd() * .5, y1 = yv(i, x1), y2 = yv(i + 1, x2);
    vessels.push({ w: .05 + .012 * i, pts: Array.from({ length: 11 }, (_, n) => { const s = n / 10, e = s * s * (3 - 2 * s); return [x1 + (x2 - x1) * s, y1 + (y2 - y1) * e]; }) });
  }
  const cells = []; depth.forEach((_, i) => { const n = 13 + 2 * (i % 3); for (let k = 0; k < n; k++) cells.push({ i, x: L * (k + rnd() * .7) / n, o: rnd() - .5, r: .8 + rnd() * .4 }); });
  /* interstitial fluid: dots spread between the vessels, each with its own drift (dx, dy).
     wall(): distance from a point to the wall of the nearest vessel at rest, direction towards it, and that vessel */
  const near = { d: 9, nx: 0, ny: 0, v: null, k: 0 };
  function wall(x, y) {
    near.d = 9;
    for (const v of vessels) {
      const P = v.pts; if (x < P[0][0] - .5 || x > P[P.length - 1][0] + .5) continue;
      for (let k = 1; k < P.length; k++) {
        const ax = P[k - 1][0], ay = P[k - 1][1], ux = P[k][0] - ax, uy = P[k][1] - ay;
        if (Math.abs(ax - x) > .6 || Math.abs(ay - y) > 1) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))), X = ax + t * ux - x, Y = ay + t * uy - y, r = Math.hypot(X, Y), d = r - v.w / 2;
        if (d < near.d) { near.d = d; near.nx = X / (r || 1); near.ny = Y / (r || 1); near.v = v; near.k = k; }
      }
    }
    return near;
  }
  const GAP = .075;                                                   // the dots stay this far from the vessels, mm
  const dots = []; for (let k = 0; k < 9000 && dots.length < 400; k++) {
    const x = rnd() * L, y = .08 + rnd() * (H - .32);
    if (wall(x, y).d < GAP || dots.some(q => Math.hypot(q.x - x, q.y - y) < .2)) continue;
    dots.push({ x, y, r: .75 + rnd() * .5, dx: 0, dy: 0, ph: rnd() * 7 });
  }
  /* arrows: push of the fluid on the vessels, on both sides, away from the branches */
  const pushes = []; depth.forEach((_, i) => {
    if (i === 6) return;
    for (let k = -3; k <= 3; k++) {
      const x = X0 + (k + (i % 2 ? .5 : 0)) * .92, y = yv(i, x), sl = (yv(i, x + .05) - yv(i, x - .05)) / .1, n = Math.hypot(1, sl);
      for (const sg of [-1, 1]) { const nx = -sl / n * sg, ny = sg / n; if (vessels.every((v, q) => q < 7 || v.pts.every(c => Math.hypot(c[0] - x - .2 * nx, c[1] - y - .2 * ny) > .17))) pushes.push({ x, y, nx, ny, i, k }); }
    }
  });
  const IW = stage.clientWidth < 560 ? 72 : 108, IH = stage.clientWidth < 560 ? 34 : 42, img = document.createElement('canvas'); img.width = IW; img.height = IH;
  const ictx = img.getContext('2d'), idata = ictx.createImageData(IW, IH), eb0 = new Float32Array(IW * IH), pl0 = new Float32Array(IW * IH); let still = 0, viewed = 0;
  const ebRest = (x, y) => m.open(x, y, REST);

  function fit(c, h) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.height = h + 'px'; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w]; }

  /* height of the column of text when it stands beside the drawing (0 when it is below): the drawing zooms in to fill the same height */
  let want = 0, wide0 = 0;
  function beside() {
    const s = $('.demo-side'); if (!s) return 0;
    if (s.getBoundingClientRect().left < stage.getBoundingClientRect().left + 50) return want = 0;
    if (wide0 !== root.clientWidth) { wide0 = root.clientWidth; want = 0; }
    return want = Math.max(want, Math.round(s.lastElementChild.getBoundingClientRect().bottom - s.firstElementChild.getBoundingClientRect().top + 36));
  }

  function drawStage(dt) {
    const cw = stage.clientWidth; if (!cw) return;
    const air = cw < 560 ? 74 : 92, base = cw < 560 ? 24 : 32, S = Math.min(cw / 5.4, Math.max(cw / (cw < 560 ? 8 : 9), (beside() - air - base) / H)), span = cw / S, vx = (L - span) / 2, h = Math.round(air + H * S + base);
    const [g] = fit(stage, h), X = x => (x - vx) * S, Y = y => air + (H - y) * S;
    g.fillStyle = css.air; g.fillRect(0, 0, cw, h);
    // tissue: pale where the vessels are pinched, redder where they are open wider than at rest
    const [c0, c1, c2, c3] = css.rgb, D = idata.data, top = .35;       // the image starts 0.35 mm above the skin at rest
    if (viewed !== span) { viewed = span; eb0.fill(0); still = 0; }
    still = acc < 1 || !still ? 1 : 2;                              // nothing moves in the tissue: keep the last picture
    if (still < 2) for (let r = 0, k = 0; r < IH; r++) for (let c = 0; c < IW; c++, k++) {
      const x = vx + span * (c + .5) / IW, y = H + top - (H + top) * (r + .5) / IH;
      if (!eb0[k]) { eb0[k] = ebRest(x, Math.min(H, y)); pl0[k] = m.here(2, REST); }
      let u = m.shift(x, Math.min(H, y), V), xr = x - u.x, yr = y - u.y; u = m.shift(xr, Math.min(H, yr), V); xr = x - u.x; yr = y - u.y;
      const f = Math.pow(m.open(xr, Math.min(H, yr), V) / eb0[k], 5);
      const s = f < 1 ? Math.pow(f, .6) : Math.min(1, (f - 1) / .6), u0 = f < 1 ? c0 : c1, u1 = f < 1 ? c1 : c2;
      const w = .8 * Math.max(0, Math.min(1, (m.here(2, V) - pl0[k]) / PMAX));                        // blue where the interstitial fluid is under pressure
      for (let q = 0; q < 3; q++) { const v = u0[q] + (u1[q] - u0[q]) * s; D[4 * k + q] = v + (c3[q] - v) * w; } D[4 * k + 3] = 255;
    }
    if (still < 2) ictx.putImageData(idata, 0, 0);
    const raw = []; for (let k = 0; k <= 120; k++) { const x = vx + span * k / 120, u = m.at(x, H, V); raw.push([X(x + u.ux), Y(H + u.uy)]); }
    const surf = raw.map((q, k) => { let s = 0, n = 0; for (let j = Math.max(0, k - 3); j <= Math.min(120, k + 3); j++) { s += raw[j][1]; n++; } return [q[0], s / n]; });   // smooths the edges of the elements
    g.save(); g.beginPath(); g.moveTo(-5, h); for (const q of surf) g.lineTo(q[0], q[1]); g.lineTo(cw + 5, h); g.closePath(); g.clip();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, Y(H + top), cw, (H + top) * S);
    g.lineCap = 'round'; g.lineJoin = 'round';
    // interstitial fluid, between the vessels: pushed from high to low pressure
    const over = (x, y) => { m.shift(x, y, V); return m.here(2, V) - m.here(2, REST); }, clock = performance.now() / 1000;
    g.fillStyle = css.fluid; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .8;
    for (const q of dots) {
      if (!calm && dt) {
        if (down) {
          const x = q.x + q.dx, y = q.y + q.dy, e = .15, k = SEEP * SPEED * dt * m.o.kl * 1e9;
          let sx = -k * (over(x + e, y) - over(x - e, y)) / (2 * e), sy = -k * (over(x, Math.min(H - .15, y + e)) - over(x, Math.max(.05, y - e))) / (2 * e);
          const w = wall(x + sx, y + sy);
          if (w.d < GAP) { const c = Math.max(0, sx * w.nx + sy * w.ny); sx -= c * w.nx; sy -= c * w.ny; if (wall(x + sx, y + sy).d < GAP - .01) sx = sy = 0; }      // slides along the vessels
          q.dx += sx; q.dy += sy;
        } else { const k = Math.exp(-dt / 2.5); q.dx *= k; q.dy *= k; }
      }
      const x = q.x + q.dx, y = Math.max(.05, Math.min(H - .15, q.y + q.dy)), w = wall(x, y);
      let gx = 0, gy = 0;                                              // a vessel that narrows leaves room, taken by the fluid beside it
      if (w.d < .3) { const v = w.v, r = v.w / 2 * (1 - Math.pow(m.open(v.pts[w.k][0], v.pts[w.k][1], V) / (v.k0 ? v.k0[w.k] : 1), 1.25)), f = r * (1 - w.d / .3); if (v.k0) { gx = f * w.nx; gy = f * w.ny; } }
      const u = m.shift(x, y, V), j = calm ? 0 : .012; g.beginPath(); g.arc(X(x + gx + u.x + j * Math.sin(clock * 1.7 + q.ph)), Y(y + gy + u.y + j * Math.cos(clock * 1.3 + 2 * q.ph)), .046 * q.r * S, 0, 7); g.fill(); g.stroke();
    }
    // vessels: width from the vascular permeability (Poiseuille: flow as the 4th power of the radius)
    g.strokeStyle = css.vessel;
    for (const v of vessels) {
      let px = 0, py = 0, pw = 0;
      v.pts.forEach(([x, y], k) => {
        if (v.k0 === undefined) v.k0 = v.pts.map(q => ebRest(q[0], q[1]));
        const w = v.w * Math.pow(m.open(x, y, V) / v.k0[k], 1.25), u = m.shift(x, y, V), qx = X(x + u.x), qy = Y(y + u.y);
        if (k) { g.lineWidth = Math.max(.35, (w + pw) / 2 * S * 1.15); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); }
        px = qx; py = qy; pw = w;
      });
    }
    // red cells, carried by the blood flux
    g.fillStyle = css.cell;
    for (const c of cells) {
      const y = yv(c.i, c.x), e0 = ebRest(c.x, y), qr = m.at(c.x, y, REST).qx, u = m.at(c.x, y, V), rr = Math.pow(u.eb / e0, 1.25);
      if (!calm) { c.x += dt * 1.3 * Math.max(-.2, Math.min(2.2, u.qx / qr / Math.max(.3, rr * rr))); if (c.x > L) c.x -= L; if (c.x < 0) c.x += L; }
      const w = width[c.i] * rr, R = Math.min(w * .42, .05 * c.r + .012 * c.i) * S; if (R < .5) continue;
      g.beginPath(); g.ellipse(X(c.x + u.ux), Y(y + u.uy + c.o * w * .45), R * 1.25, R, 0, 0, 7); g.fill();
    }
    // push of the interstitial fluid on the vessels: length = rise of its pressure
    g.lineCap = 'butt'; g.lineJoin = 'miter';
    for (const pass of [0, 1]) for (const q of pushes) {
      const f = over(q.x, q.y) / PMAX; if (f < .1 || (cw < 560 && q.k % 2)) continue;      // phone: fewer and longer arrows
      const v = vessels[q.i], k = Math.round(q.x / L * 60), hw = v.w / 2 * Math.pow(m.open(q.x, q.y, V) / v.k0[k], 1.25), u = m.shift(q.x, q.y, V);
      const x1 = X(q.x + u.x + q.nx * (hw + .02)), y1 = Y(q.y + u.y + q.ny * (hw + .02)), len = Math.min(.34, .1 + .26 * f) * S * (cw < 560 ? 1.3 : 1), ux = -q.nx, uy = q.ny, hd = Math.min(len * .55, .12 * S), x0 = x1 - ux * len, y0 = y1 - uy * len, xh = x1 - ux * hd, yh = y1 - uy * hd, b = hd * .62;
      g.globalAlpha = Math.min(1, (f - .1) * 10);
      g.beginPath(); g.moveTo(x0 - uy * b * .3, y0 + ux * b * .3); g.lineTo(xh - uy * b * .3, yh + ux * b * .3); g.lineTo(xh - uy * b, yh + ux * b); g.lineTo(x1, y1); g.lineTo(xh + uy * b, yh - ux * b); g.lineTo(xh + uy * b * .3, yh - ux * b * .3); g.lineTo(x0 + uy * b * .3, y0 - ux * b * .3); g.closePath();
      if (pass) { g.fillStyle = css.push; g.fill(); } else { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.4; g.stroke(); }
    }
    g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = Math.max(3, .11 * S); g.strokeStyle = css.epi; g.beginPath(); surf.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](q[0], q[1] + g.lineWidth / 2)); g.stroke();
    g.restore();
    // bone
    g.fillStyle = css.bone; g.fillRect(0, h - base, cw, base);
    // probe
    const sk = m.sink(X0, V), py = Y(H + sk), pw = 2 * a * S, px = X(X0) - pw / 2, ph = cw < 560 ? 34 : 46;
    g.strokeStyle = css.label; g.globalAlpha = .55; g.lineWidth = 5; g.beginPath(); g.moveTo(X(X0), py - ph - 8); g.bezierCurveTo(X(X0), py - ph - 34, X(X0) + 30, py - ph - 40, X(X0) + 34, -10); g.stroke(); g.globalAlpha = 1;
    const gr = g.createLinearGradient(px, 0, px + pw, 0); gr.addColorStop(0, '#6f82aa'); gr.addColorStop(.28, '#eef3fb'); gr.addColorStop(.62, '#aebcd8'); gr.addColorStop(1, '#5d7099');
    g.fillStyle = gr; const under = surf.filter(q => q[0] > px && q[0] < px + pw);           // the foot of the probe follows the skin (uniform pressure)
    g.beginPath(); g.moveTo(px, py - ph + 7); g.quadraticCurveTo(px, py - ph, px + 7, py - ph); g.lineTo(px + pw - 7, py - ph); g.quadraticCurveTo(px + pw, py - ph, px + pw, py - ph + 7);
    if (under.length) { g.lineTo(px + pw, under[under.length - 1][1] + 1); for (let k = under.length - 1; k >= 0; k--) g.lineTo(under[k][0], under[k][1] + 1); g.lineTo(px, under[0][1] + 1); }
    g.closePath(); g.fill(); g.beginPath(); g.roundRect(X(X0) - pw * .16, py - ph - 11, pw * .32, 12, [4, 4, 0, 0]); g.fill();
    const ly = under.length ? under[under.length >> 1][1] : py, lg = g.createRadialGradient(X(X0), ly, 0, X(X0), ly, .62 * S); lg.addColorStop(0, 'rgba(255,60,50,.85)'); lg.addColorStop(1, 'rgba(255,60,50,0)'); g.fillStyle = lg; g.beginPath(); g.arc(X(X0), ly, .62 * S, 0, Math.PI); g.fill();
    // labels
    const small = cw < 560; g.font = `600 ${small ? 13 : 14}px ${css.font}`; g.textBaseline = 'middle';
    g.fillStyle = '#0c1c44'; g.textAlign = 'center'; g.fillText('Laser probe', X(X0), py - ph / 2 - 2);
    g.fillStyle = css.label; g.textAlign = 'left'; g.fillText('Skin', 14, air - 34); g.fillStyle = css.boneink; g.fillText('Bone', 14, h - base / 2);
    g.textAlign = 'right'; g.fillText('1 mm', cw - 14, h - base / 2); const tw = g.measureText('1 mm').width; g.fillRect(cw - 24 - tw - S, h - base / 2 - 1, S, 2);
    if (!small) { g.fillStyle = css.label; g.fillText('Blood flow →', cw - 14, cw - 24 - g.measureText('Blood flow →').width > px + pw ? air - 34 : 20); }      // above the probe when there is no room beside it
  }

  /* ---- pressure of the interstitial fluid, then blood flow, against time, without numbers ---- */
  function drawTrace() {
    const top = 74, h = top + 116, [g, w] = fit(trace, h); if (!w) return;
    const l = 17, r = 16, tp = top + 6, b = 24, base = h - b, X = s => l + (w - l - r) * s / END, Y = v => tp + (base - tp) * (1 - v / 195), F = v => top - 24 - (top - 34) * v;
    g.clearRect(0, 0, w, h); g.font = `14px ${css.font}`; g.textBaseline = 'middle';
    const end = release === null ? t : release;
    if (run.length) { g.fillStyle = css.band; g.fillRect(X(0), 6, X(end) - X(0), top - 30); g.fillRect(X(0), tp, X(end) - X(0), base - tp); if (X(end) - X(0) > 66) { g.fillStyle = css.muted; g.textAlign = 'left'; g.fillText('pressed', X(0) + 8, Y(122)); } }
    g.strokeStyle = css.muted; g.lineWidth = 1; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(l, Y(100)); g.lineTo(w - r, Y(100)); g.moveTo(l, F(0)); g.lineTo(w - r, F(0)); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(l, base); g.lineTo(w - r, base); g.stroke();
    g.fillStyle = css.muted; g.textAlign = 'right'; g.fillText('at rest', w - r, Y(100) + 12); g.fillText('at rest', w - r, F(0) - 10); g.fillText('time →', w - r, base + 13); g.textAlign = 'left'; g.fillText('Blood flow under the probe', l, base + 13); g.fillText('Pressure of the interstitial fluid', l, F(0) + 13);
    const line = (d, lw, c, k0, f) => { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); d.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](X(q[0]), f(q[k0]))); g.stroke(); };
    if (old) { g.globalAlpha = .35; line(old.run, 2, css.curve, 1, Y); line(old.run, 2, css.fluid, 2, F); g.globalAlpha = 1; }
    if (!run.length) return;
    line(run, 3, css.curve, 1, Y); line(run, 3, css.fluid, 2, F);
    const q = run[run.length - 1]; g.fillStyle = css.curve; g.beginPath(); g.arc(X(q[0]), Y(q[1]), 5, 0, 7); g.fill(); g.fillStyle = css.fluid; g.beginPath(); g.arc(X(q[0]), F(q[2]), 5, 0, 7); g.fill();
    if (release !== null) {
      let pk = [0, 0]; for (const s of run) if (s[0] > release && s[1] > pk[1]) pk = s;
      if (pk[1] > 105) { g.font = `700 14px ${css.font}`; g.fillStyle = css.ink; const right = X(pk[0]) > w - 90; g.textAlign = right ? 'right' : 'left'; g.fillText('rebound', X(pk[0]) + (right ? -6 : 2), Y(pk[1]) - 12); }
    }
  }

  /* ---- loop ---- */
  let last = 0, seen = true;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = ts; return; }
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    advance(dt);
    for (let k = 0; k < V.length; k++) V[k] = A[k] + (B[k] - A[k]) * acc;
    drawStage(dt); drawTrace();
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(stage);     // the last entry is the current one
  let keyed = false;                                                // pressed from the keyboard
  for (const el of [stage, btn]) {
    el.addEventListener('pointerdown', e => { if (e.button) return; auto = false; el.setPointerCapture(e.pointerId); press(); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, () => { if (!auto) letGo(); });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); auto = false; keyed = true; press(); } });
  btn.addEventListener('keyup', e => { if (keyed && (e.key === ' ' || e.key === 'Enter')) { keyed = false; letGo(); } });
  btn.addEventListener('blur', () => { if (keyed) { keyed = false; letGo(); } });
  root.querySelectorAll('input[name=load]').forEach(i => i.addEventListener('change', () => { if (i.checked) target = +i.value; }));
  colours(); new MutationObserver(colours).observe(document.body, { attributes: true, attributeFilter: ['class'] });     // light / dark button
  speak('rest');
  /* the figure plays one press by itself when it is first seen, to show what to do */
  let auto = !calm;
  if (auto) {
    const eye = new IntersectionObserver(e => {
      if (!e[e.length - 1].isIntersecting) return;
      eye.disconnect(); setTimeout(() => { if (auto) press(); }, 700);
      const w = setInterval(() => { if (!auto) clearInterval(w); else if (down && t >= 26) { letGo(); auto = false; clearInterval(w); } }, 60);
    }, { threshold: .6 });
    eye.observe(stage);
  }
  requestAnimationFrame(frame);
  return { press, letGo, get state() { return { mode, t, p, cur, run }; } };
}
/* start each figure shortly before it is seen */
document.querySelectorAll('.skin-demo').forEach(el => {
  const near = new IntersectionObserver(e => { if (e.some(q => q.isIntersecting)) { near.disconnect(); el.demo = SkinDemo(el); } }, { rootMargin: '500px' });
  near.observe(el);
});
