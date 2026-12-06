/* =====================================================================
   Widget "composantes-3d" — what does each term of a 3×3 tensor mean?
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="composantes-3d"}              (stress σ)
       :::
       ::: {.meca widget="composantes-3d" tenseur="epsilon"}   (strain ε)
       :::
   Hover / click a term of the matrix → the cube shows the matching face
   and direction. Hover a face of the cube → the matching column lights
   up. "▶ Parcourir" goes through the nine terms one by one.
   Purely symbolic: no numbers are ever displayed.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  MW.register("composantes-3d", function (root, opts, U) {
    const kind = U.attr(root, "tenseur", "sigma") === "epsilon" ? "eps" : "sig";
    const L = kind === "sig" ? "σ" : "ε";
    const F = U.frame(root,
      kind === "sig" ? MW.T("Les 9 termes du tenseur des contraintes") : MW.T("Les 9 termes du tenseur des déformations"),
      MW.T("Survolez un terme de la matrice ou une face du cube"));
    const ax = ["x", "y", "z"];

    /* ---------- projection (x towards the viewer, y right, z up) ---------- */
    const W = 400, Hh = 360, S = 120, ox = 175, oy = 235;
    const ex = [-0.52, 0.36], ey = [1, 0], ez = [0, -1];
    function P(x, y, z) { return [ox + S * (x * ex[0] + y * ey[0] + z * ez[0]), oy + S * (x * ex[1] + y * ey[1] + z * ez[1])]; }
    function pts(list) { return list.map(function (p) { const q = P(p[0], p[1], p[2]); return q[0] + "," + q[1]; }).join(" "); }
    const svg = F.svg(W, Hh);
    // axes from the hidden corner
    const o = P(0, 0, 0);
    const axes = [[1.75, 0, 0], [0, 1.75, 0], [0, 0, 1.55]];
    axes.forEach(function (a, k) {
      const e = P(a[0], a[1], a[2]);
      U.arrow(svg, "", "var(--mw-muted)").set(o[0], o[1], e[0], e[1], { head: 8 });
      U.svgText(svg, e[0] + (k === 0 ? -8 : (k === 1 ? 10 : 0)), e[1] + (k === 0 ? 8 : (k === 2 ? -10 : 0)), ax[k], { cls: "small" });
    });
    // faces +x, +y, +z (visible)
    const faceDef = [
      [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]],
      [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]],
      [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]
    ];
    const faceCentre = [[1, 0.5, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 1]];
    const faces = faceDef.map(function (f, j) {
      const poly = U.s("polygon", { points: pts(f), class: "body" }, svg);
      poly.style.cursor = "pointer";
      poly.style.transition = "fill .3s";
      poly.addEventListener("pointerenter", function () { stop(); showFace(j); });
      poly.addEventListener("pointerleave", function () { clear(); });
      return poly;
    });
    // deformed cube (strain only) and arrows (stress)
    const ghost = U.s("g", {}, svg);
    const arrA = U.arrow(svg, "", "var(--mw-pos)"), arrB = U.arrow(svg, "", "var(--mw-shear)");
    const nArr = U.arrow(svg, "", "var(--mw-n)");
    const labA = U.svgText(svg, 0, 0, "", {}), labB = U.svgText(svg, 0, 0, "", {}), labN = U.svgText(svg, 0, 0, "n", { vec: true, color: "var(--mw-n)" });

    /* ---------- matrix ---------- */
    const M = U.matrix(3, 3, { label: "\\tens{" + L + "}" });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const c = M.cell(i, j);
      M.set(i, j, { html: U.fm(L + "_" + ax[i] + ax[j]), state: i === j ? "pos" : "shear", quiet: true });
      c.classList.add("clickable");
      c.addEventListener("pointerenter", function () { stop(); showCell(i, j); });
      c.addEventListener("click", function () { stop(); showCell(i, j); });
      c.addEventListener("pointerleave", function () { clear(); });
    }
    F.panel.appendChild(M.el);
    const status = F.status();
    let timer = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; play.el.classList.remove("active"); } }
    const play = { label: MW.T("▶ Parcourir les 9 termes"), click: function (b) {
      if (timer) { stop(); clear(); return; }
      let k = 0; b.classList.add("active");
      const step = function () { showCell(Math.floor(k / 3), k % 3); k = (k + 1) % 9; };
      step(); timer = setInterval(step, 2200);
    } };
    F.buttons(F.foot, [play]);

    /* ---------- display ---------- */
    function clear() {
      faces.forEach(function (f) { f.style.fill = ""; });
      [arrA, arrB, nArr].forEach(function (a) { a.hide(); });
      [labA, labB, labN].forEach(function (t) { t.style.display = "none"; if (t._vec) t._vec.style.display = "none"; });
      ghost.innerHTML = "";
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.cell(i, j).classList.remove("focus", "ring", "dim");
      status.innerHTML = kind === "sig"
        ? MW.T("Terme ") + U.fm("σ_ij") + MW.T(" : composante selon ") + U.fm("\\vec{e}_i") + MW.T(" du vecteur contrainte sur la facette de normale ") + U.fm("\\vec{e}_j") + "."
        : MW.T("Diagonale : allongements relatifs. Hors diagonale : glissements (variations d'angle).");
    }
    const OFF = [[-16, 12], [10, -12], [16, -2]];       // label offset for an arrow along x, y, z
    function tipLabel(t, tip, dir, txt, color) { label(t, [tip[0] + OFF[dir][0], tip[1] + OFF[dir][1]], txt, color); t.setAttribute("text-anchor", dir === 0 ? "end" : "start"); }
    function label(t, at, txt, color) {
      U.setSvgText(t, txt); t.style.fill = color; t.style.display = "";
      U.moveSvgText(t, at[0], at[1]);
    }
    function showFace(j) {
      clear();
      faces[j].style.fill = "color-mix(in srgb, var(--mw-n) 28%, transparent)";
      for (let i = 0; i < 3; i++) M.cell(i, j).classList.add("ring");
      const c = faceCentre[j], n = [0, 0, 0]; n[j] = 0.55;
      const a = P(c[0], c[1], c[2]), b = P(c[0] + n[0], c[1] + n[1], c[2] + n[2]);
      nArr.set(a[0], a[1], b[0], b[1]);
      label(labN, [b[0] + 10, b[1] - 8], "n", "var(--mw-n)");
      status.innerHTML = kind === "sig"
        ? MW.T("Facette de normale ") + U.fm("\\vec{e}_" + ax[j]) + " : " + U.fm("\\vec{T} = \\tens{σ}·\\vec{e}_" + ax[j]) + MW.T(" = la <b>colonne ") + ax[j] + "</b> : " +
          U.fm("σ_x" + ax[j]) + ", " + U.fm("σ_y" + ax[j]) + ", " + U.fm("σ_z" + ax[j]) + "."
        : MW.T("Les termes de la colonne ") + ax[j] + MW.T(" concernent le segment initialement selon ") + U.fm("\\vec{e}_" + ax[j]) + ".";
    }
    function showCell(i, j) {
      clear();
      M.cell(i, j).classList.add("focus");
      if (i !== j) M.cell(j, i).classList.add("ring");
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (!((a === i && b === j) || (a === j && b === i))) M.cell(a, b).classList.add("dim");
      if (kind === "sig") showStress(i, j); else showStrain(i, j);
    }
    function showStress(i, j) {
      faces[j].style.fill = "color-mix(in srgb, var(--mw-n) 28%, transparent)";
      const c = faceCentre[j];
      const d = [0, 0, 0]; d[i] = i === j ? 0.6 : 0.42;
      const a = P(c[0], c[1], c[2]), b = P(c[0] + d[0], c[1] + d[1], c[2] + d[2]);
      const col = i === j ? "var(--mw-pos)" : "var(--mw-shear)";
      arrA.color(col).set(a[0], a[1], b[0], b[1]);
      tipLabel(labA, b, i, "σ_" + ax[i] + ax[j], col);
      let txt;
      if (i === j) txt = U.fm("σ_" + ax[i] + ax[i]) + MW.T(" : contrainte <b>normale</b> sur la facette de normale ") + U.fm("\\vec{e}_" + ax[i]) + MW.T(" (&gt; 0 traction, &lt; 0 compression).");
      else {
        faces[i].style.fill = "color-mix(in srgb, var(--mw-shear) 18%, transparent)";
        const c2 = faceCentre[i], d2 = [0, 0, 0]; d2[j] = 0.42;
        const a2 = P(c2[0], c2[1], c2[2]), b2 = P(c2[0] + d2[0], c2[1] + d2[1], c2[2] + d2[2]);
        arrB.color("var(--mw-shear)").set(a2[0], a2[1], b2[0], b2[1]);
        tipLabel(labB, b2, j, "σ_" + ax[j] + ax[i], "var(--mw-shear)");
        txt = U.fm("σ_" + ax[i] + ax[j]) + MW.T(" : <b>cisaillement</b> selon ") + U.fm("\\vec{e}_" + ax[i]) + MW.T(" sur la facette de normale ") + U.fm("\\vec{e}_" + ax[j]) +
          MW.T(". Il va toujours de pair avec ") + U.fm("σ_" + ax[j] + ax[i]) + MW.T(" (même valeur) sur la facette de normale ") + U.fm("\\vec{e}_" + ax[i]) + ".";
      }
      status.innerHTML = txt;
    }
    function showStrain(i, j) {
      // deformed cube = (1 + G)·X, drawn dashed
      const G = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      if (i === j) G[i][i] = 0.35; else { G[i][j] = 0.22; G[j][i] = 0.22; }
      const V = [];
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) {
        const X = [a, b, c];
        V.push([0, 1, 2].map(function (r) { return X[r] + G[r][0] * X[0] + G[r][1] * X[1] + G[r][2] * X[2]; }));
      }
      const idx = function (a, b, c) { return a * 4 + b * 2 + c; };
      const edges = [];
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edges.push([idx(a, b, 0), idx(a, b, 1)]); edges.push([idx(a, 0, b), idx(a, 1, b)]); edges.push([idx(0, a, b), idx(1, a, b)]); }
      const col = i === j ? "var(--mw-pos)" : "var(--mw-shear)";
      edges.forEach(function (e) {
        const p1 = P.apply(null, V[e[0]]), p2 = P.apply(null, V[e[1]]);
        const l = U.s("line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], "stroke-width": 2, "stroke-dasharray": "6 4" }, ghost);
        l.style.stroke = col;
      });
      const D = function (X) { return P.apply(null, [0, 1, 2].map(function (r) { return X[r] + G[r][0] * X[0] + G[r][1] * X[1] + G[r][2] * X[2]; })); };
      if (i === j) {
        // a visible edge along e_i, ending at the front corner (1,1,1)
        const start = [1, 1, 1]; start[i] = 0;
        const p1 = D(start), p2 = D([1, 1, 1]);
        arrA.color(col).set(p1[0], p1[1], p2[0], p2[1]);
        tipLabel(labA, p2, i, "ε_" + ax[i] + ax[i], col);
        status.innerHTML = U.fm("ε_" + ax[i] + ax[i]) + MW.T(" : <b>allongement relatif</b> d'un petit segment initialement selon ") + U.fm("\\vec{e}_" + ax[i]) +
          " — " + U.fm("ε_" + ax[i] + ax[i] + " ≈ ΔL/L") + MW.T(" (&gt; 0 il s'allonge, &lt; 0 il se raccourcit).");
      } else {
        // two edges along e_i and e_j on a visible face, from the corner of that face
        const k = 3 - i - j, base = [0, 0, 0]; base[k] = 1;
        const ei = base.slice(); ei[i] = 1; const ej = base.slice(); ej[j] = 1;
        const p0 = D(base), pi = D(ei), pj = D(ej);
        arrA.color(col).set(p0[0], p0[1], pi[0], pi[1]);
        arrB.color(col).set(p0[0], p0[1], pj[0], pj[1]);
        const a1 = Math.atan2(pi[1] - p0[1], pi[0] - p0[0]), a2 = Math.atan2(pj[1] - p0[1], pj[0] - p0[0]);
        let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const r = 26, q1 = [p0[0] + r * Math.cos(a1), p0[1] + r * Math.sin(a1)], q2 = [p0[0] + r * Math.cos(a2), p0[1] + r * Math.sin(a2)];
        const arc = U.s("path", { d: "M" + q1.join(",") + " A" + r + "," + r + " 0 0," + (da > 0 ? 1 : 0) + " " + q2.join(","), fill: "none", "stroke-width": 2 }, ghost);
        arc.style.stroke = col;
        const am = a1 + da / 2;
        // label outside the angle (opposite to its bisector), where the cube is not drawn
        label(labA, [p0[0] - 34 * Math.cos(am), p0[1] - 34 * Math.sin(am)], "π/2 − γ", col);
        status.innerHTML = U.fm("ε_" + ax[i] + ax[j] + " = ε_" + ax[j] + ax[i]) + MW.T(" : <b>glissement</b>. Deux segments initialement selon ") + U.fm("\\vec{e}_" + ax[i]) + MW.T(" et ") + U.fm("\\vec{e}_" + ax[j]) +
          MW.T(" ne sont plus à angle droit : l'angle vaut ") + U.fm("π/2 − γ") + MW.T(" avec ") + U.fm("γ ≈ 2ε_" + ax[i] + ax[j]) + ".";
      }
    }
    clear();
  });
})();
