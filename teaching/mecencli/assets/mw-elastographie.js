/* =====================================================================
   Widget "elastographie" — strain (compression) elastography
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="elastographie"}
       :::
       ::: {.meca widget="elastographie" cas="kyste"}
       :::
   The ultrasound probe presses the skin by δ (drag the probe, use the
   slider, or ▶ to palpate). Left: the ultrasound image (B mode), whose
   speckle follows the tissue. Right: the elastogram, i.e. the strain
   under the probe, in colour over the image. A stiff nodule, almost
   invisible in B mode, deforms less: it appears in blue.
   Cases (cas=…): nodule (stiff nodule, E × 5, isoechoic), kyste (soft
   lesion, E / 5, anechoic), homogene (no lesion).
   Model (qualitative, but consistent): a scalar elasticity problem for
   the vertical displacement, div(E grad u) = 0 on a 60 mm × 40 mm block,
   u = δ under the probe, u = 0 at the bottom, free elsewhere; solved
   once per case (finite differences, SOR), then scaled by δ (linear).
   The strain ratio (strain around / strain in the lesion) is the
   clinical « strain ratio »: a relative stiffness, the stress is unknown.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW, T = MW.T;

  /* ---------- the mechanical model ---------- */
  const LX = 60, LY = 40, NX = 60, NY = 40, H = LX / NX;          // mm, 1 mm grid
  const PROBE = [15, 45];                                          // probe footprint (mm)
  const LES = { x: 30, y: 17, r: 6 };                              // lesion (mm)
  const CASES = {
    nodule: { E: 5, label: function () { return T("Nodule dur", "Stiff nodule"); } },
    kyste: { E: 0.2, label: function () { return T("Lésion molle", "Soft lesion"); } },
    homogene: { E: 1, label: function () { return T("Tissu homogène", "Homogeneous tissue"); } }
  };
  function inLesion(x, y) { return (x - LES.x) * (x - LES.x) + (y - LES.y) * (y - LES.y) <= LES.r * LES.r; }

  const cache = {};
  function solve(key) {                       // nodal displacement for δ = 1 (downward > 0), and strain
    if (cache[key]) return cache[key];
    const c = CASES[key], n = (NX + 1) * (NY + 1), E = new Float64Array(n), u = new Float64Array(n), fixed = new Uint8Array(n);
    const id = function (i, j) { return j * (NX + 1) + i; };
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const x = i * H, y = j * H, k = id(i, j);
      E[k] = key !== "homogene" && inLesion(x, y) ? c.E : 1;
      if (j === 0 && x >= PROBE[0] && x <= PROBE[1]) { fixed[k] = 1; u[k] = 1; }
      else if (j === NY) { fixed[k] = 1; u[k] = 0; }
      else u[k] = 1 - y / LY;
    }
    const hm = function (a, b) { return 2 * a * b / (a + b); };
    for (let it = 0; it < 2500; it++) {
      let dmax = 0;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
        const k = id(i, j); if (fixed[k]) continue;
        let s = 0, w = 0;
        if (i > 0) { const a = hm(E[k], E[k - 1]); s += a * u[k - 1]; w += a; }
        if (i < NX) { const a = hm(E[k], E[k + 1]); s += a * u[k + 1]; w += a; }
        if (j > 0) { const a = hm(E[k], E[k - NX - 1]); s += a * u[k - NX - 1]; w += a; }
        if (j < NY) { const a = hm(E[k], E[k + NX + 1]); s += a * u[k + NX + 1]; w += a; }
        const nv = u[k] + 1.85 * (s / w - u[k]);
        dmax = Math.max(dmax, Math.abs(nv - u[k])); u[k] = nv;
      }
      if (dmax < 1e-7) break;
    }
    // compressive strain e = −∂u_y/∂y (> 0 when compressed), at the nodes
    const e = new Float64Array(n);
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const k = id(i, j), up = j > 0 ? u[k - NX - 1] : u[k], dn = j < NY ? u[k + NX + 1] : u[k];
      e[k] = (up - dn) / ((j > 0 && j < NY ? 2 : 1) * H);
    }
    // strain ratio: around the lesion, at the same depth, versus inside
    let sIn = 0, nIn = 0, sOut = 0, nOut = 0;
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const x = i * H, y = j * H, k = id(i, j);
      if (inLesion(x, y)) { sIn += e[k]; nIn++; }
      else if (Math.abs(y - LES.y) <= LES.r * 0.7 && Math.abs(x - LES.x) >= LES.r + 2 && Math.abs(x - LES.x) <= LES.r + 7) { sOut += e[k]; nOut++; }
    }
    const eRef = 1 / LY;                                   // mean strain of a homogeneous block
    return (cache[key] = { u: u, e: e, ratio: (sOut / nOut) / (sIn / nIn), eIn: sIn / nIn, eOut: sOut / nOut, eRef: eRef });
  }
  function interp(F, x, y) {                               // bilinear interpolation of a nodal field
    x = Math.max(0, Math.min(LX - 1e-9, x)); y = Math.max(0, Math.min(LY - 1e-9, y));
    const i = Math.floor(x / H), j = Math.floor(y / H), fx = x / H - i, fy = y / H - j, k = j * (NX + 1) + i;
    return F[k] * (1 - fx) * (1 - fy) + F[k + 1] * fx * (1 - fy) + F[k + NX + 1] * (1 - fx) * fy + F[k + NX + 2] * fx * fy;
  }

  /* ---------- the ultrasound image (deterministic): a small B-mode simulator ----------
     scatterers (complex Gaussian noise) weighted by the echogenicity of the layers — skin, fat with its septa,
     fibroglandular tissue, fascia, muscle — then blurred by the point spread function of the probe (finer along
     the beam than across it, widening away from the focus), envelope, log compression (55 dB). */
  const PW = 480, PH = 320, PX = PW / LX;                  // pixels of the image, px/mm
  function rng(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function smoothNoise(seed) {                             // value noise in 2D, values in [−1, 1]
    const N = 64, r = rng(seed), G = new Float32Array(N * N);
    for (let k = 0; k < 50; k++) r();
    for (let k = 0; k < N * N; k++) G[k] = 2 * r() - 1;
    const g = function (i, j) { return G[((j % N + N) % N) * N + ((i % N + N) % N)]; };
    return function (x, y) {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
    };
  }
  const n1 = smoothNoise(11), n2 = smoothNoise(23), n3 = smoothNoise(37), n4 = smoothNoise(59);
  const st = function (a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const line = function (d, w) { return Math.exp(-(d * d) / (w * w)); };
  function edge(x, y) {                                    // signed distance to the outline of the lesion (mm), < 0 inside
    const dx = x - LES.x, dy = y - LES.y, a = Math.atan2(dy, dx);
    return Math.hypot(dx, dy) - LES.r * (1 + 0.025 * Math.sin(2 * a + 0.6) + 0.018 * Math.sin(3 * a + 2) + 0.010 * Math.sin(5 * a));
  }
  function echogenicity(key, x, y) {                       // amplitude of the echoes, and of the specular lines
    const zFat = 8.6 + 1.5 * n1(x / 11, 3.2) + 0.5 * n1(x / 4, 9), zMus = 28 + 1.3 * n2(x / 15, 1.5) + 0.25 * n2(x / 4, 7);
    const wob = 1.3 * n3(x / 5, y / 3.5);
    let e;
    if (y < 1.7) e = 0.62 + 1.9 * line(y - 0.25, 0.28) + 0.8 * line(y - 1.55, 0.22);                    // skin
    else {
      // subcutaneous fat: dark lobules, thin bright septa
      const s1 = Math.abs(n4(x / 7.5 + 0.10 * wob, y / 4.2 + 5)), s2 = Math.abs(n2(x / 9 + 20, (y + 0.35 * x) / 3.8));
      const fat = 0.17 + 0.05 * n1(x / 3, y / 1.5) + 0.75 * Math.exp(-s1 * 26) + 0.45 * Math.exp(-s2 * 30);
      // fibroglandular tissue: brighter, layered, with darker ducts
      const t1 = n3(x / 9 + 3, (y + 0.6 * wob) / 1.25), t2 = n1(x / 5 + 8, (y + wob) / 2.4), t3 = n4(x / 2.6, y / 1.1);
      const gland = Math.max(0.16, 0.56 + 0.26 * t1 + 0.24 * t2 + 0.10 * t3);
      // muscle: dark, with fine oblique bright septa
      const q = y - zMus + 0.055 * (x - 30) + 0.35 * n2(x / 6, y / 4), f1 = Math.pow(Math.max(0, Math.sin(2 * Math.PI * q / 1.55 + 1.6 * n3(x / 12, y / 5))), 6) * (0.35 + 0.65 * st(-0.35, 0.5, n4(x / 6.5, y / 1.6)));
      const mus = 0.13 + 0.42 * f1;
      const a = st(zFat - 0.5, zFat + 0.5, y), b = st(zMus - 0.2, zMus + 0.2, y);
      e = (fat * (1 - a) + gland * a) * (1 - b) + mus * b;
      e += 0.8 * line(y - zFat, 0.22) * (0.45 + 0.55 * n2(x / 4, 2)) + 1.7 * line(y - zMus, 0.24) * (0.75 + 0.25 * n1(x / 3, 4)) + 0.9 * line(y - zMus - 1.1, 0.16);
    }
    if (key === "homogene") return e;
    const d = edge(x, y), inside = 1 - st(-0.22, 0.22, d);
    if (key === "nodule") {                                // isoechoic: same mean level, slightly different texture and a faint outline
      const m = 0.50 + 0.20 * n1(x / 2.2, y / 2.2) + 0.10 * n3(x / 1.1, y / 1.1);
      return e * (1 - 0.8 * inside) + 0.8 * inside * m - 0.10 * line(d, 0.45);
    }
    // cyst: no echo inside but the reverberations under its front wall; thin bright wall, brightest where the beam hits it at 90°
    const cosb = Math.abs(y - LES.y) / Math.max(1e-6, Math.hypot(x - LES.x, y - LES.y));
    const depth = y - (LES.y - Math.sqrt(Math.max(0, LES.r * LES.r - (x - LES.x) * (x - LES.x))));
    const rev = 0.115 * Math.exp(-Math.max(0, depth) / 1.7) + 0.005;
    return e * (1 - inside) + rev * inside + (0.30 + 1.5 * Math.pow(cosb, 5)) * line(d - 0.10, 0.20);
  }
  function transmission(key, x, y) {                       // what the beam has lost or kept on its way down
    let g = 1.06 - 0.36 * st(6, 40, y) + 0.12 * line(y - 17, 9);                                           // residual attenuation, focus
    const c = Math.min(x - PROBE[0], PROBE[1] - x); g *= 0.72 + 0.28 * st(-9, 0.5, c);                      // weaker beyond the probe
    g *= 1 + 0.05 * n2(x / 1.7, 0.3);
    if (key === "kyste" && y > LES.y) {
      const u = (x - LES.x) / LES.r, low = LES.y + LES.r * Math.sqrt(Math.max(0, 1 - u * u)), k = st(low - 0.5, low + 1.2, y);
      g *= 1 + 1.15 * k * (1 - st(0.55, 1.0, Math.abs(u))) * Math.exp(-(y - low) / 30);                     // posterior enhancement
      const out = Math.abs(Math.abs(x - LES.x) - (LES.r + 0.25 + 0.035 * (y - LES.y)));
      g *= 1 - 0.55 * line(out, 0.55) * st(LES.y + 0.5, LES.y + 4, y) * Math.exp(-(y - LES.y) / 22);           // thin edge shadows
    }
    return g;
  }
  const images = {};
  function bmode(key) {                                    // grey levels in [0, 1], tissue at rest
    if (images[key]) return images[key];
    const r = rng(12345), n = PW * PH, re = new Float32Array(n), im = new Float32Array(n), G = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const x = ((k % PW) + 0.5) / PX, y = (Math.floor(k / PW) + 0.5) / PX, e = Math.max(0.003, echogenicity(key, x, y));
      const a = Math.sqrt(-2 * Math.log(r() + 1e-12)), b = 2 * Math.PI * r();
      re[k] = a * Math.cos(b) * e; im[k] = a * Math.sin(b) * e; G[k] = transmission(key, x, y);
    }
    function psf(A) {                                      // separable Gaussian blur, energy normalised
      const B = new Float32Array(n);
      for (let y = 0; y < PH; y++) {
        const s = 1.75 + 0.075 * Math.abs(y / PX - 17), R = Math.ceil(2.6 * s), w = []; let e2 = 0;
        for (let d = -R; d <= R; d++) { const v = Math.exp(-d * d / (2 * s * s)); w.push(v); e2 += v * v; }
        const c = 1 / Math.sqrt(e2);
        for (let x = 0; x < PW; x++) { let q = 0; for (let d = -R; d <= R; d++) { const xx = x + d; if (xx >= 0 && xx < PW) q += A[y * PW + xx] * w[d + R]; } B[y * PW + x] = q * c; }
      }
      const s = 0.95, R = 3, w = []; let e2 = 0;
      for (let d = -R; d <= R; d++) { const v = Math.exp(-d * d / (2 * s * s)); w.push(v); e2 += v * v; }
      const c = 1 / Math.sqrt(e2);
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let q = 0; for (let d = -R; d <= R; d++) { const yy = y + d; if (yy >= 0 && yy < PH) q += B[yy * PW + x] * w[d + R]; } A[y * PW + x] = q * c; }
    }
    psf(re); psf(im);
    const S = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const env = Math.hypot(re[k], im[k]) * G[k], dB = 20 * Math.log10(env / 3.4 + 1e-6);
      const v = Math.max(0, Math.min(1, 1 + dB / 52)); S[k] = 0.02 + 0.98 * Math.pow(v, 1.35);
    }
    return (images[key] = S);
  }

  const maps = {};
  function pixelMaps(key) {                                // displacement (δ = 1) and strain at the pixels, tissue at rest
    if (maps[key]) return maps[key];
    const M = solve(key), u = new Float32Array(PW * PH), e = new Float32Array(PW * PH);
    for (let k = 0; k < PW * PH; k++) { const x = ((k % PW) + 0.5) / PX, y = (Math.floor(k / PW) + 0.5) / PX; u[k] = interp(M.u, x, y); e[k] = interp(M.e, x, y); }
    return (maps[key] = { u: u, e: e });
  }

  /* ---------- colours of the elastogram: blue = little strain (stiff) → red = much strain (soft) ---------- */
  const STOPS = [[0, [30, 70, 160]], [0.5, [60, 175, 200]], [1, [120, 200, 110]], [1.5, [245, 200, 60]], [2, [215, 50, 40]]];
  function ecol(r) {
    r = Math.max(0, Math.min(2, r));
    for (let k = 1; k < STOPS.length; k++) if (r <= STOPS[k][0]) {
      const a = STOPS[k - 1], b = STOPS[k], t = (r - a[0]) / (b[0] - a[0]);
      return [0, 1, 2].map(function (c) { return a[1][c] + t * (b[1][c] - a[1][c]); });
    }
    return STOPS[STOPS.length - 1][1];
  }

  const LUT = new Uint8Array(3 * 401);                    // the same scale, tabulated
  for (let k = 0; k <= 400; k++) { const c = ecol(k / 200); for (let j = 0; j < 3; j++) LUT[3 * k + j] = Math.round(c[j]); }

  MW.register("elastographie", function (root, opts, U) {
    const F = U.frame(root, T("Élastographie de compression : la sonde palpe", "Strain elastography: the probe palpates"),
      T("Enfoncez la sonde (glissez sur l'image ou curseur) · ▶ pour palper", "Press the probe (drag on the image or slider) · ▶ to palpate"));
    root.classList.add("mw-wide");
    const SC = 1.25, CW = PW * SC, CH = PH * SC, VIS = 2.5;        // canvas scale, displacement shown × VIS
    function pane(title) {
      const cv = U.h("canvas", { width: CW, height: CH, class: "el-cv" });
      const fig = U.h("figure", { class: "el-fig" }, [cv, U.h("figcaption", { html: title })]);
      return { fig: fig, cv: cv, ctx: cv.getContext("2d") };
    }
    const B = pane(T("échographie (mode B)", "ultrasound image (B mode)"));
    const Ep = pane(T("élastogramme : la déformation, en couleur", "elastogram: the strain, in colour"));
    const imgs = U.h("div", { class: "el-imgs" }, [B.fig, Ep.fig]);
    F.draw.appendChild(imgs);
    // one off-screen canvas per image: drawing both images through the same off-screen canvas made
    // the B-mode image flicker with the colours of the elastogram in Safari (deferred canvas copies)
    const offB = U.h("canvas", { width: PW, height: PH }), offE = U.h("canvas", { width: PW, height: PH });
    const octxB = offB.getContext("2d"), octxE = offE.getContext("2d");
    const img = octxB.createImageData(PW, PH), eimg = octxE.createImageData(PW, PH);

    // panel: indentation, colour scale, readings
    const slider = U.h("input", { type: "range", min: 0, max: 2, step: 0.02, value: 1.2, class: "mw-slider", "aria-label": T("enfoncement de la sonde δ (mm)", "probe indentation δ (mm)") });
    const dLab = U.h("div", { class: "el-dlab" });
    F.panel.appendChild(U.h("div", { class: "el-slider" }, [dLab, slider]));
    const bar = U.h("div", { class: "el-bar" });
    bar.style.background = "linear-gradient(90deg," + STOPS.map(function (s) { return "rgb(" + s[1].join(",") + ") " + (s[0] * 50) + "%"; }).join(",") + ")";
    F.panel.appendChild(U.h("div", { class: "el-scale" }, [bar, U.h("div", { class: "el-barlab" }, [
      U.h("span", { html: T("peu déformé : <b>raide</b>", "little strain: <b>stiff</b>") }),
      U.h("span", { html: T("très déformé : <b>mou</b>", "large strain: <b>soft</b>") })])]));
    const read = U.h("div", { class: "mw-lines el-read" });
    F.panel.appendChild(read);
    const status = F.status(F.foot);

    let key = CASES[U.attr(root, "cas", "nodule")] ? U.attr(root, "cas", "nodule") : "nodule", delta = 1.2, anim = 0;
    const list = Object.keys(CASES).map(function (k) { return { label: CASES[k].label(), k: k, click: function () { key = k; draw(); } }; });
    list.push({ label: "▶ " + T("Palper", "Palpate"), k: "play", click: function () { palpate(); } });
    F.buttons(F.foot, list);

    function drawImages() {
      const M = solve(key), S = bmode(key), d = img.data;
      // B mode and strain, in the deformed configuration (displacement × VIS for the eye)
      const ed = eimg.data, mp = pixelMaps(key), amp = VIS * delta * PX;
      for (let px = 0; px < PW; px++) for (let py = 0; py < PH; py++) {
        const k = (py * PW + px) * 4;
        let q = py, i = 0, w = 0;                                    // row of origin of the pixel, at rest
        for (let it = 0; it < 3; it++) {
          i = Math.max(0, Math.min(PH - 2, Math.floor(q))); w = Math.max(0, Math.min(1, q - i));
          q = py - amp * (mp.u[i * PW + px] * (1 - w) + mp.u[(i + 1) * PW + px] * w);
        }
        if (q < -0.5) { d[k] = d[k + 1] = d[k + 2] = 0; d[k + 3] = 255; ed[k] = ed[k + 1] = ed[k + 2] = 0; ed[k + 3] = 255; continue; }
        i = Math.max(0, Math.min(PH - 2, Math.floor(q))); w = Math.max(0, Math.min(1, q - i));
        const a0 = i * PW + px, a1 = a0 + PW;
        const g = Math.round(255 * (S[a0] * (1 - w) + S[a1] * w));     // the lesion and its shadows move with the tissue
        d[k] = d[k + 1] = d[k + 2] = g; d[k + 3] = 255;
        const r = delta > 0.02 ? (mp.e[a0] * (1 - w) + mp.e[a1] * w) / M.eRef : 1, c = 3 * Math.max(0, Math.min(400, Math.round(200 * r)));
        ed[k] = 0.72 * LUT[c] + 0.28 * g; ed[k + 1] = 0.72 * LUT[c + 1] + 0.28 * g; ed[k + 2] = 0.72 * LUT[c + 2] + 0.28 * g; ed[k + 3] = 255;
      }
      octxB.putImageData(img, 0, 0); octxE.putImageData(eimg, 0, 0);
      [[B, offB], [Ep, offE]].forEach(function (pi) {
        const ctx = pi[0].ctx;
        ctx.imageSmoothingEnabled = true; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, CW, CH);
        ctx.drawImage(pi[1], 0, 0, CW, CH);
        overlay(ctx);
      });
    }
    function overlay(ctx) {
      const s = PX * SC, yb = VIS * delta * s;                       // probe face (px)
      // probe: housing, then the acoustic lens in contact with the skin
      const x0 = PROBE[0] * s, w = (PROBE[1] - PROBE[0]) * s, gr = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      gr.addColorStop(0, "#8f98ab"); gr.addColorStop(0.12, "#e4e8f0"); gr.addColorStop(0.55, "#cdd3df"); gr.addColorStop(1, "#838ca0");
      ctx.fillStyle = gr; ctx.fillRect(x0 - 5, yb - 80, w + 10, 72);
      ctx.fillStyle = "#2b3247"; ctx.beginPath(); ctx.moveTo(x0 - 5, yb - 9); ctx.lineTo(x0 + w + 5, yb - 9); ctx.lineTo(x0 + w, yb); ctx.lineTo(x0, yb); ctx.fill();
      // imposed displacement (orange, as in the other figures)
      const ax = PROBE[1] * s + 26;
      ctx.strokeStyle = ctx.fillStyle = "#E07B00"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(ax, 6); ctx.lineTo(ax, Math.max(24, yb + 4)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax, Math.max(30, yb + 14)); ctx.lineTo(ax - 8, Math.max(14, yb - 2)); ctx.lineTo(ax + 8, Math.max(14, yb - 2)); ctx.fill();
      ctx.font = "italic 26px 'STIX Two Math', 'Times New Roman', serif"; ctx.fillText("δ", ax + 12, 34);
      // depth scale (mm), as on an ultrasound screen
      ctx.fillStyle = ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2; ctx.font = "20px system-ui, sans-serif";
      for (let z = 0; z <= LY; z += 10) {
        const y = z * s; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(14, y); ctx.stroke();
        if (z > 0 && z < LY) ctx.fillText(z + " mm", 18, y + 7);
      }
    }
    function readings() {
      const M = solve(key), pct = function (v) { return String((100 * v * delta).toFixed(1)).replace(".", MW.DEC) + "\u202F%"; };
      dLab.innerHTML = T("enfoncement ", "indentation ") + U.fm("δ") + " = <b>" + String(delta.toFixed(1)).replace(".", MW.DEC) + " mm</b>";
      let h = "<div>" + T("Déformation moyenne sous la sonde : ", "Mean strain under the probe: ") + pct(M.eRef) + "</div>";
      if (key !== "homogene") {
        h += "<div>" + T("Autour de la lésion : ", "Around the lesion: ") + pct(M.eOut) + " ; " + T("dans la lésion : ", "in the lesion: ") + pct(M.eIn) + "</div>";
        const R = M.ratio;
        h += "<div>" + T("Rapport des déformations : ", "Strain ratio: ") + "<b>" + String(R.toFixed(1)).replace(".", MW.DEC) + "</b> — " +
          (R > 1 ? T("la lésion est <b>plus raide</b> que le tissu voisin", "the lesion is <b>stiffer</b> than the tissue around")
                 : T("la lésion est <b>plus molle</b> que le tissu voisin", "the lesion is <b>softer</b> than the tissue around")) + "</div>";
        const c = CASES[key], k = c.E >= 1 ? c.E : 1 / c.E;
        h += "<div class='el-note'>" + T("Dans ce modèle, la lésion est en réalité " + k + " fois plus " + (c.E > 1 ? "raide" : "molle") +
          " : le rapport des déformations <b>sous-estime</b> le contraste (la lésion partage la charge avec ses voisins).",
          "In this model, the lesion is actually " + k + " times " + (c.E > 1 ? "stiffer" : "softer") +
          ": the strain ratio <b>underestimates</b> the contrast (the lesion shares the load with its neighbours).") + "</div>";
      }
      read.innerHTML = h;
      let t;
      if (key === "nodule") t = T("Dans l'image échographique, le nodule se voit à peine : il renvoie les ultrasons comme le tissu voisin. Mais il se déforme beaucoup moins : il apparaît en <b>bleu</b> sur l'élastogramme. C'est la palpation, en image.",
        "In the ultrasound image, the nodule is hardly visible: it reflects ultrasound like the tissue around. But it deforms much less: it appears in <b>blue</b> in the elastogram. This is palpation, as an image.");
      else if (key === "kyste") t = T("La lésion molle (ici un kyste, noir en mode B) se déforme davantage que le tissu voisin : elle apparaît en <b>rouge</b>.",
        "The soft lesion (here a cyst, black in B mode) deforms more than the tissue around: it appears in <b>red</b>.");
      else t = T("Tissu homogène : la déformation est la plus grande sous la sonde, près de la surface, puis s'étale et diminue en profondeur.",
        "Homogeneous tissue: the strain is largest under the probe, near the surface, then spreads and decreases with depth.");
      status.innerHTML = t + " " + T("On ne connaît pas la contrainte sous la sonde : la compression ne donne qu'une raideur <b>relative</b>. L'onde de cisaillement donne le module lui-même.",
        "The stress under the probe is unknown: compression only gives a <b>relative</b> stiffness. The shear wave gives the modulus itself.");
    }
    function draw() {
      list.forEach(function (b) { if (b.el) b.el.classList.toggle("active", b.k === key); });
      slider.value = delta; drawImages(); readings();
    }
    function setDelta(v) { delta = Math.max(0, Math.min(2, v)); draw(); }
    slider.addEventListener("input", function () { cancelAnimationFrame(anim); setDelta(parseFloat(slider.value)); });
    // drag on the ultrasound image: the probe follows the pointer
    let dragging = false;
    function fromPointer(evt) {
      const r = B.cv.getBoundingClientRect(), y = (evt.clientY - r.top) / r.height * CH;
      setDelta(y / (VIS * PX * SC));
    }
    B.cv.style.touchAction = "none"; B.cv.style.cursor = "ns-resize";
    B.cv.addEventListener("pointerdown", function (e) { dragging = true; cancelAnimationFrame(anim); B.cv.setPointerCapture(e.pointerId); fromPointer(e); });
    B.cv.addEventListener("pointermove", function (e) { if (dragging) fromPointer(e); });
    B.cv.addEventListener("pointerup", function () { dragging = false; });
    function palpate() {
      cancelAnimationFrame(anim);
      if (U.reduceMotion()) { setDelta(1.6); return; }
      const t0 = performance.now(), D = 2400, N = 3;
      (function loop(now) {
        const t = (now - t0) / D;
        setDelta(1 - Math.cos(2 * Math.PI * Math.min(t, N)));
        if (t < N) anim = requestAnimationFrame(loop); else setDelta(1.2);
      })(t0);
    }
    draw();
  });
})();
