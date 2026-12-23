/* =====================================================================
   "Press on the skin": drawing and controls (the physics is in model.js).
   ---------------------------------------------------------------------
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
  const SPEED = 8, END = 160, m = SkinModel({}), { L, H } = m, a = m.o.a, X0 = L / 2;
  /* flow under the probe when nobody presses, every 10 s (computed with this model): the starting state is
     not quite at equilibrium, so the curve is drawn relative to unpressed skin, which stays on the line "at rest" */
  const CONTROL = [100, 102.7, 104.1, 105.3, 106.5, 107.5, 108.5, 109.4, 110.3, 111.2, 112, 112.9, 113.7, 114.5, 115.3, 116, 116.8];
  const control = t => { const i = Math.min(15, Math.floor(t / 10)); return CONTROL[i] + (CONTROL[i + 1] - CONTROL[i]) * (t / 10 - i); };
  m.rest(false);
  const REST = m.U.slice(), A = REST.slice(), B = REST.slice(), V = REST.slice(), q0 = m.flux(X0, REST);

  /* ---- state ---- */
  let mode = 'rest', down = false, p = 0, t = 0, acc = 0, busy = false, run = [], old = null, release = null, target = 31.6, cur = 100;
  const TEXT = {
    rest: 'Blood flows through the skin.',
    press: 'The pressure pinches the vessels: the blood stops.',
    hold: 'Fluid is slowly squeezed out of the tissue, as from a sponge.',
    back: 'Released: the vessels reopen and the blood rushes back.',
    end: 'The flow settles back. Try a shorter or a longer press.'
  };
  let said = '';
  const speak = k => { if (said !== k) { said = k; say.textContent = TEXT[k]; } };

  function press() {
    if (down) return;
    down = true; mode = 'press'; btn.classList.add('on');
    if (run.length > 20) old = { run: run, release: release };
    A.set(V); m.U.set(REST); B.set(REST);                 // every press is a new measurement, from the same rest
    p = 0; t = 0; acc = 0; busy = false; release = null; run = [[0, 100]];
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
        cur = Math.max(0, 100 * 100 * m.flux(X0, B) / q0 / control(t)); run.push([t, cur]);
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
  function colours() { const s = getComputedStyle(root); for (const k of ['bg', 'air', 'label', 'pale', 'rest', 'flush', 'epi', 'vessel', 'cell', 'bone', 'boneink', 'ink', 'muted', 'line', 'band', 'curve']) { swatch.style.color = `var(--d-${k})`; css[k] = getComputedStyle(swatch).color; } css.font = s.fontFamily; css.rgb = ['pale', 'rest', 'flush'].map(k => css[k].match(/[\d.]+/g).slice(0, 3).map(Number)); }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const depth = [.42, .85, 1.32, 1.84, 2.42, 3.0, 3.55], width = [.06, .09, .12, .16, .2, .24, .2];
  const yv = (i, x) => H - depth[i] + (.05 + .022 * i) * Math.sin(x * (1.5 - .1 * i) + i * 2.1) + .04 * Math.sin(x * 3.3 + i);
  const vessels = depth.map((_, i) => ({ w: width[i], pts: Array.from({ length: 61 }, (_, k) => { const x = L * k / 60; return [x, yv(i, x)]; }) }));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) {
    const x1 = .5 + k * 3 + rnd() * 1.8, x2 = x1 + .5 + rnd() * .5, y1 = yv(i, x1), y2 = yv(i + 1, x2);
    vessels.push({ w: .05 + .012 * i, pts: Array.from({ length: 11 }, (_, n) => { const s = n / 10, e = s * s * (3 - 2 * s); return [x1 + (x2 - x1) * s, y1 + (y2 - y1) * e]; }) });
  }
  const cells = []; depth.forEach((_, i) => { const n = 13 + 2 * (i % 3); for (let k = 0; k < n; k++) cells.push({ i, x: L * (k + rnd() * .7) / n, o: rnd() - .5, r: .8 + rnd() * .4 }); });
  const IW = stage.clientWidth < 560 ? 72 : 108, IH = stage.clientWidth < 560 ? 34 : 42, img = document.createElement('canvas'); img.width = IW; img.height = IH;
  const ictx = img.getContext('2d'), idata = ictx.createImageData(IW, IH), eb0 = new Float32Array(IW * IH); let still = 0, viewed = 0;
  const ebRest = (x, y) => m.open(x, y, REST);

  function fit(c, h) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.height = h + 'px'; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w]; }

  function drawStage(dt) {
    const cw = stage.clientWidth; if (!cw) return;
    const span = cw < 560 ? 8 : 9, vx = (L - span) / 2, S = cw / span, air = cw < 560 ? 74 : 92, base = cw < 560 ? 24 : 32, h = air + H * S + base;
    const [g] = fit(stage, h), X = x => (x - vx) * S, Y = y => air + (H - y) * S;
    g.fillStyle = css.air; g.fillRect(0, 0, cw, h);
    // tissue: pale where the vessels are pinched, redder where they are open wider than at rest
    const [c0, c1, c2] = css.rgb, D = idata.data, top = .35;       // the image starts 0.35 mm above the skin at rest
    if (viewed !== span) { viewed = span; eb0.fill(0); still = 0; }
    still = acc < 1 || !still ? 1 : 2;                              // nothing moves in the tissue: keep the last picture
    if (still < 2) for (let r = 0, k = 0; r < IH; r++) for (let c = 0; c < IW; c++, k++) {
      const x = vx + span * (c + .5) / IW, y = H + top - (H + top) * (r + .5) / IH;
      if (!eb0[k]) eb0[k] = ebRest(x, Math.min(H, y));
      let u = m.shift(x, Math.min(H, y), V), xr = x - u.x, yr = y - u.y; u = m.shift(xr, Math.min(H, yr), V); xr = x - u.x; yr = y - u.y;
      const f = Math.pow(m.open(xr, Math.min(H, yr), V) / eb0[k], 5);
      const s = f < 1 ? Math.pow(f, .6) : Math.min(1, (f - 1) / .6), u0 = f < 1 ? c0 : c1, u1 = f < 1 ? c1 : c2;
      for (let q = 0; q < 3; q++) D[4 * k + q] = u0[q] + (u1[q] - u0[q]) * s; D[4 * k + 3] = 255;
    }
    if (still < 2) ictx.putImageData(idata, 0, 0);
    const raw = []; for (let k = 0; k <= 120; k++) { const x = vx + span * k / 120, u = m.at(x, H, V); raw.push([X(x + u.ux), Y(H + u.uy)]); }
    const surf = raw.map((q, k) => { let s = 0, n = 0; for (let j = Math.max(0, k - 3); j <= Math.min(120, k + 3); j++) { s += raw[j][1]; n++; } return [q[0], s / n]; });   // smooths the edges of the elements
    g.save(); g.beginPath(); g.moveTo(-5, h); for (const q of surf) g.lineTo(q[0], q[1]); g.lineTo(cw + 5, h); g.closePath(); g.clip();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, Y(H + top), cw, (H + top) * S);
    g.lineCap = 'round'; g.lineJoin = 'round';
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
    if (!small) { g.fillStyle = css.label; g.fillText('Blood flow →', cw - 14, air - 34); }
  }

  /* ---- blood flow against time, without numbers ---- */
  function drawTrace() {
    const h = 132, [g, w] = fit(trace, h); if (!w) return;
    const l = 17, r = 16, tp = 6, b = 24, base = h - b, X = s => l + (w - l - r) * s / END, Y = v => tp + (base - tp) * (1 - v / 195);
    g.clearRect(0, 0, w, h); g.font = `14px ${css.font}`; g.textBaseline = 'middle';
    const end = release === null ? t : release;
    if (run.length) { g.fillStyle = css.band; g.fillRect(X(0), tp, X(end) - X(0), base - tp); if (X(end) - X(0) > 66) { g.fillStyle = css.muted; g.textAlign = 'left'; g.fillText('pressed', X(0) + 8, Y(122)); } }
    g.strokeStyle = css.muted; g.lineWidth = 1; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(l, Y(100)); g.lineTo(w - r, Y(100)); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(l, base); g.lineTo(w - r, base); g.stroke();
    g.fillStyle = css.muted; g.textAlign = 'right'; g.fillText('at rest', w - r, Y(100) + 12); g.fillText('time →', w - r, base + 13); g.textAlign = 'left'; g.fillText('Blood flow under the probe', l, base + 13);
    const line = (d, lw) => { g.strokeStyle = css.curve; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); d.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); g.stroke(); };
    if (old) { g.globalAlpha = .35; line(old.run, 2); g.globalAlpha = 1; }
    if (!run.length) return;
    line(run, 3);
    const q = run[run.length - 1]; g.fillStyle = css.curve; g.beginPath(); g.arc(X(q[0]), Y(q[1]), 5, 0, 7); g.fill();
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
