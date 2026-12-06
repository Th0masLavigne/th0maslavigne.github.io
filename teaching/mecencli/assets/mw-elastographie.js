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
    nodule: { E: 5, echo: 0.96, label: function () { return T("Nodule dur", "Stiff nodule"); } },
    kyste: { E: 0.2, echo: 0.07, label: function () { return T("Lésion molle", "Soft lesion"); } },
    homogene: { E: 1, echo: 1, label: function () { return T("Tissu homogène", "Homogeneous tissue"); } }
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

  /* ---------- the ultrasound image: speckle (deterministic) ---------- */
  const PW = 300, PH = 200, PX = PW / LX;                  // pixels of the image, px/mm
  let speckle = null;
  function rng(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function makeSpeckle() {
    if (speckle) return speckle;
    const r = rng(12345), re = new Float32Array(PW * PH), im = new Float32Array(PW * PH);
    for (let k = 0; k < PW * PH; k++) {
      const a = Math.sqrt(-2 * Math.log(r() + 1e-12)), b = 2 * Math.PI * r();
      re[k] = a * Math.cos(b); im[k] = a * Math.sin(b);
    }
    function blur(A, rx, ry) {                             // separable box blur (lateral rx, axial ry)
      const B = new Float32Array(A.length);
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        let s = 0, c = 0; for (let d = -rx; d <= rx; d++) { const xx = x + d; if (xx >= 0 && xx < PW) { s += A[y * PW + xx]; c++; } } B[y * PW + x] = s / c;
      }
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        let s = 0, c = 0; for (let d = -ry; d <= ry; d++) { const yy = y + d; if (yy >= 0 && yy < PH) { s += B[yy * PW + x]; c++; } } A[y * PW + x] = s / c;
      }
    }
    blur(re, 2, 1); blur(im, 2, 1);
    const S = new Float32Array(PW * PH);
    for (let k = 0; k < PW * PH; k++) {
      const y = Math.floor(k / PW) / PX, x = (k % PW) / PX;
      let v = Math.log(1 + 6 * Math.sqrt(re[k] * re[k] + im[k] * im[k])) / Math.log(7);       // log compression
      if (y < 1.2) v = 0.95;                                                                 // skin line
      const fas = 27 + 1.2 * Math.sin(x / 7);                                                // a fascia
      if (Math.abs(y - fas) < 0.5) v = Math.min(1, v + 0.45);
      S[k] = Math.max(0, Math.min(1, v * (1 - 0.25 * y / LY)));
    }
    return (speckle = S);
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

  MW.register("elastographie", function (root, opts, U) {
    const F = U.frame(root, T("Élastographie de compression : la sonde palpe", "Strain elastography: the probe palpates"),
      T("Enfoncez la sonde (glissez sur l'image ou curseur) · ▶ pour palper", "Press the probe (drag on the image or slider) · ▶ to palpate"));
    root.classList.add("mw-wide");
    const SC = 2, CW = PW * SC, CH = PH * SC, VIS = 2.5;           // canvas scale, displacement shown × VIS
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
      const M = solve(key), S = makeSpeckle(), c = CASES[key], d = img.data;
      // B mode and strain, in the deformed configuration (displacement × VIS for the eye)
      const ed = eimg.data;
      for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
        const x = (px + 0.5) / PX, y = (py + 0.5) / PX;
        let y0 = y; for (let it = 0; it < 3; it++) y0 = y - VIS * delta * interp(M.u, x, Math.max(0, y0));   // point of origin
        const k = (py * PW + px) * 4;
        if (y0 < 0) { d[k] = d[k + 1] = d[k + 2] = 0; d[k + 3] = 255; ed[k] = ed[k + 1] = ed[k + 2] = 0; ed[k + 3] = 255; continue; }
        const sy = Math.min(PH - 1, Math.max(0, Math.round(y0 * PX - 0.5)));
        let v = S[sy * PW + px];
        if (key !== "homogene" && inLesion(x, y0)) v *= c.echo;
        if (key === "kyste" && Math.abs(x - LES.x) < LES.r * 0.9 && y0 > LES.y + LES.r) v = Math.min(1, v * 1.35);   // posterior enhancement
        const g = Math.round(255 * v);
        d[k] = d[k + 1] = d[k + 2] = g; d[k + 3] = 255;
        const r = delta > 0.02 ? interp(M.e, x, y0) / M.eRef : 1, col = ecol(r), a = 0.72;
        ed[k] = Math.round(a * col[0] + (1 - a) * g); ed[k + 1] = Math.round(a * col[1] + (1 - a) * g); ed[k + 2] = Math.round(a * col[2] + (1 - a) * g); ed[k + 3] = 255;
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
      // probe
      ctx.fillStyle = "#c9cfdb"; ctx.strokeStyle = "#3b4664"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(PROBE[0] * s, yb - 46, (PROBE[1] - PROBE[0]) * s, 46); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#3b4664"; ctx.fillRect(PROBE[0] * s, yb - 8, (PROBE[1] - PROBE[0]) * s, 8);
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
