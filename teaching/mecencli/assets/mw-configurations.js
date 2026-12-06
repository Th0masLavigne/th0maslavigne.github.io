/* =====================================================================
   Widget "configurations" — reference and current configurations
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="configurations"}
       :::
   The classical picture of continuum mechanics: the body in its
   reference configuration Ω₀ (points X, basis E) and in its current
   configuration Ω (points x, basis e), linked by x = φ(X).
   A grid of material lines drawn on Ω₀ is carried by φ: it shows where
   and how the matter deforms. The student drags the point X: a small
   square at X becomes a small parallelogram at x, given by F(X).
   Buttons: translation only / translation + rotation / deformation.
   Symbols only (F_xx, 1, 0…), no numbers.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;
  let uid = 0;

  MW.register("configurations", function (root, opts, U) {
    const id = "mwconf" + (uid++);
    const F = U.frame(root, MW.T("Configuration de référence et configuration actuelle"),
      MW.T("↔ Déplacez le point <b>X</b> ; les boutons changent la transformation"));
    F.draw.style.maxWidth = "720px"; F.draw.style.flexBasis = "100%";
    const W = 700, Hh = 360;
    const svg = F.svg(W, Hh);
    const defs = U.defs(svg);

    /* ---------- geometry: unit = 100 px, y upwards ---------- */
    const R0 = [150, 205], C0 = [515, 190], K = 100;
    const toS = function (c, p) { return [c[0] + K * p[0], c[1] - K * p[1]]; };
    function shape(t) {                       // the potato (reference), normalised coordinates
      return [1.08 * (1 + 0.10 * Math.sin(2 * t) + 0.06 * Math.cos(3 * t)) * Math.cos(t),
              0.80 * (1 + 0.08 * Math.cos(2 * t + 0.5) + 0.05 * Math.sin(3 * t)) * Math.sin(t)];
    }
    // transformation: deformation (amount d) then rotation (angle r·α); translation R0 → C0
    let st = { d: 1, r: 1 };
    const ALPHA = 0.38;
    function phi(p) {
      const u = p[0], v = p[1], d = st.d;
      const X = u + d * (0.22 * u + 0.18 * v + 0.12 * u * u);
      const Y = v + d * (-0.10 * v + 0.15 * u * v + 0.10 * u * u);
      const a = st.r * ALPHA, c = Math.cos(a), s = Math.sin(a);
      return [c * X - s * Y, s * X + c * Y];
    }
    function gradPhi(p) {                     // F = ∇φ (dimensionless)
      const u = p[0], v = p[1], d = st.d;
      const J = [[1 + d * (0.22 + 0.24 * u), d * 0.18], [d * (0.15 * v + 0.20 * u), 1 + d * (-0.10 + 0.15 * u)]];
      const a = st.r * ALPHA, c = Math.cos(a), s = Math.sin(a);
      return [[c * J[0][0] - s * J[1][0], c * J[0][1] - s * J[1][1]], [s * J[0][0] + c * J[1][0], s * J[0][1] + c * J[1][1]]];
    }
    const NB = 140, border = [];
    for (let k = 0; k < NB; k++) border.push(shape(2 * Math.PI * k / NB));
    const pathOf = function (pts, c, map) {
      return "M" + pts.map(function (p) { const q = toS(c, map ? map(p) : p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" L") + " Z";
    };
    const lineOf = function (pts, c, map) {
      return "M" + pts.map(function (p) { const q = toS(c, map ? map(p) : p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" L");
    };
    // material lines: u = const and v = const
    const grid = [];
    for (let k = -6; k <= 6; k++) {
      const a = k * 0.2, A = [], B = [];
      for (let m = 0; m <= 40; m++) { const s = -1.3 + 2.6 * m / 40; A.push([a, s]); B.push([s, a]); }
      grid.push(A, B);
    }

    /* ---------- reference configuration ---------- */
    const clipR = U.s("clipPath", { id: id + "-r" }, defs);
    U.s("path", { d: pathOf(border, R0) }, clipR);
    const clipC = U.s("clipPath", { id: id + "-c" }, defs);
    const clipCpath = U.s("path", {}, clipC);

    U.s("path", { d: pathOf(border, R0), class: "body" }, svg);
    const gR = U.s("g", { "clip-path": "url(#" + id + "-r)" }, svg);
    grid.forEach(function (g) {
      const l = U.s("path", { d: lineOf(g, R0), fill: "none", "stroke-width": 1 }, gR);
      l.style.stroke = "var(--mw-muted)"; l.style.opacity = 0.55;
    });
    const bodyC = U.s("path", { class: "body" }, svg);
    const gC = U.s("g", { "clip-path": "url(#" + id + "-c)" }, svg);
    const gridC = grid.map(function () {
      const l = U.s("path", { fill: "none", "stroke-width": 1 }, gC);
      l.style.stroke = "var(--mw-muted)"; l.style.opacity = 0.55;
      return l;
    });
    // labels and bases
    U.svgText(svg, R0[0] - 85, R0[1] - 95, "Ω_0", {});
    U.svgText(svg, R0[0], Hh - 14, MW.T("configuration de référence"), { cls: "ui" });
    const omega = U.svgText(svg, 0, 0, "Ω", {});
    U.svgText(svg, C0[0], Hh - 14, MW.T("configuration actuelle"), { cls: "ui" });
    const basis = function (o, a, b) {
      U.arrow(svg, "", "var(--mw-ink)").set(o[0], o[1], o[0] + 34, o[1], { head: 7 });
      U.arrow(svg, "", "var(--mw-ink)").set(o[0], o[1], o[0], o[1] - 34, { head: 7 });
      U.svgText(svg, o[0] + 44, o[1], a, { vec: true, cls: "small" });
      U.svgText(svg, o[0], o[1] - 44, b, { vec: true, cls: "small" });
    };
    basis([24, Hh - 40], "E_x", "E_y");
    basis([W - 90, Hh - 40], "e_x", "e_y");
    // the map φ (curved arrow)
    const A0 = [R0[0] + 40, R0[1] - 112], Qc = [(R0[0] + C0[0]) / 2, 8], E0 = [C0[0] - 70, C0[1] - 118];
    const phiArc = U.s("path", { d: "M" + A0.join(",") + " Q" + Qc.join(",") + " " + E0.join(","), fill: "none", "stroke-width": 2 }, svg);
    phiArc.style.stroke = "var(--mw-ink)";
    // arrow head along the tangent of the curve at its end (direction E0 − Qc)
    const tl = Math.hypot(E0[0] - Qc[0], E0[1] - Qc[1]), tu = [(E0[0] - Qc[0]) / tl, (E0[1] - Qc[1]) / tl];
    U.arrow(svg, "", "var(--mw-ink)").set(E0[0] - 14 * tu[0], E0[1] - 14 * tu[1], E0[0] + 2 * tu[0], E0[1] + 2 * tu[1], { head: 11 });
    U.svgText(svg, (R0[0] + C0[0]) / 2, 30, "ϕ", { });

    /* ---------- the material point X and its neighbourhood ---------- */
    let P0 = [0.35, 0.18];                 // X in normalised coordinates
    const h = 0.2;                         // size of the small square
    const uArr = U.arrow(svg, "thin", "var(--mw-u)");
    const uLab = U.svgText(svg, 0, 0, "u", { vec: true, color: "var(--mw-u)" });
    const sqR = U.s("path", { "stroke-width": 1.5 }, svg), sqC = U.s("path", { "stroke-width": 1.5 }, svg);
    [sqR, sqC].forEach(function (q) { q.style.fill = "color-mix(in srgb, var(--mw-n) 35%, transparent)"; q.style.stroke = "var(--mw-ink)"; });
    const dXa = U.arrow(svg, "", "var(--mw-a)"), dYa = U.arrow(svg, "", "var(--mw-b)");
    const dxa = U.arrow(svg, "", "var(--mw-a)"), dya = U.arrow(svg, "", "var(--mw-b)");
    const labX = U.svgText(svg, 0, 0, "X", { vec: true }), labx = U.svgText(svg, 0, 0, "x", { vec: true });
    // "d" + vector letter (dX, dx)
    const dLabel = function (letter, color) {
      const d = U.svgText(svg, 0, 0, "d", { cls: "small", color: color, anchor: "end" });
      const v = U.svgText(svg, 0, 0, letter, { cls: "small", vec: true, color: color, anchor: "start" });
      return { move: function (x, y) { U.moveSvgText(d, x, y); U.moveSvgText(v, x + 1, y); } };
    };
    const labdX = dLabel("X", "var(--mw-a)"), labdx = dLabel("x", "var(--mw-a)");
    const ptx = U.s("circle", { r: 4 }, svg); ptx.style.fill = "var(--mw-ink)";
    const hX = U.handle(svg, "var(--mw-ink)");
    U.drag(hX.g, svg, function (p) {
      const q = [(p.x - R0[0]) / K, (R0[1] - p.y) / K];
      // stay inside the reference body (shrunk a little)
      const t = Math.atan2(q[1] / 0.8, q[0] / 1.08), b = shape(t);
      const rr = Math.hypot(q[0], q[1]), rb = Math.hypot(b[0], b[1]) * 0.78;
      P0 = rr > rb ? [q[0] * rb / rr, q[1] * rb / rr] : q;
      render();
    });

    /* ---------- panel: F at X ---------- */
    const panel = U.h("div", { class: "mw-row", style: "width:100%" });
    const MF = U.matrix(2, 2, { label: "\\tens{F}(X)" });
    panel.appendChild(MF.el);
    const eqs = U.h("div", { class: "mw-lines" });
    eqs.innerHTML = "<div>" + U.fm("\\vec{u} = \\vec{x} − \\vec{X}") + "</div><div>" + U.fm("d\\vec{x} = \\tens{F}·d\\vec{X}") + "</div>";
    panel.appendChild(eqs);
    F.panel.appendChild(panel);
    const Jline = U.h("div", { class: "mw-row" }); F.panel.appendChild(Jline);
    const status = F.status();
    const nF = [["F_xx", "F_xy"], ["F_yx", "F_yy"]];

    function render() {
      // current body and its material lines
      const cPath = pathOf(border, C0, phi);
      bodyC.setAttribute("d", cPath); clipCpath.setAttribute("d", cPath);
      grid.forEach(function (g, k) { gridC[k].setAttribute("d", lineOf(g, C0, phi)); });
      const top = border.reduce(function (m, p) { const q = toS(C0, phi(p)); return q[1] < m[1] ? q : m; }, [0, 1e9]);
      const left = border.reduce(function (m, p) { const q = toS(C0, phi(p)); return q[0] < m[0] ? q : m; }, [1e9, 0]);
      U.moveSvgText(omega, left[0] + 10, top[1] + 6);
      // point, small square, material vectors
      const X = toS(R0, P0), x = toS(C0, phi(P0));
      hX.at(X[0], X[1]);
      ptx.setAttribute("cx", x[0]); ptx.setAttribute("cy", x[1]);
      const corners = [[0, 0], [h, 0], [h, h], [0, h]].map(function (c) { return [P0[0] + c[0], P0[1] + c[1]]; });
      sqR.setAttribute("d", "M" + corners.map(function (c) { return toS(R0, c).join(","); }).join(" L") + " Z");
      // image of the square: its edges are carried by φ (fine sampling)
      let d = "";
      for (let e = 0; e < 4; e++) {
        const A = corners[e], B = corners[(e + 1) % 4];
        for (let m = 0; m <= 8; m++) {
          const s = m / 8, q = toS(C0, phi([A[0] + s * (B[0] - A[0]), A[1] + s * (B[1] - A[1])]));
          d += (e === 0 && m === 0 ? "M" : " L") + q[0].toFixed(1) + "," + q[1].toFixed(1);
        }
      }
      sqC.setAttribute("d", d + " Z");
      const Fm = gradPhi(P0);
      const ex = toS(R0, [P0[0] + h, P0[1]]), ey = toS(R0, [P0[0], P0[1] + h]);
      dXa.set(X[0], X[1], ex[0], ex[1], { head: 7 });
      dYa.set(X[0], X[1], ey[0], ey[1], { head: 7 });
      const fx = [x[0] + K * h * Fm[0][0], x[1] - K * h * Fm[1][0]], fy = [x[0] + K * h * Fm[0][1], x[1] - K * h * Fm[1][1]];
      dxa.set(x[0], x[1], fx[0], fx[1], { head: 7 });
      dya.set(x[0], x[1], fy[0], fy[1], { head: 7 });
      U.moveSvgText(labX, X[0] - 10, X[1] + 12); U.moveSvgText(labx, x[0] - 10, x[1] + 12);
      labdX.move(ex[0] + 14, ex[1] + 2); labdx.move(fx[0] + 14, fx[1] + 2);
      // displacement
      uArr.set(X[0], X[1], x[0], x[1], { head: 8 });
      U.moveSvgText(uLab, (X[0] + x[0]) / 2, (X[1] + x[1]) / 2 + 16);
      // F at X: symbols only
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const id0 = Math.abs(Fm[i][j] - (i === j ? 1 : 0)) < 0.02;
        MF.set(i, j, { html: id0 ? (i === j ? "1" : "0") : U.fm(nF[i][j]), state: id0 ? (i === j ? "one" : "zero") : "on" });
      }
      const J = Fm[0][0] * Fm[1][1] - Fm[0][1] * Fm[1][0];
      Jline.innerHTML = U.fm("J = det \\tens{F}") + " " + (Math.abs(J - 1) < 0.03 ? MW.T("= 1 : l'aire du petit carré est conservée") : (J > 1 ? MW.T("&gt; 1 : le petit carré grandit") : MW.T("&lt; 1 : le petit carré rétrécit")));
      if (st.d < 0.01 && st.r < 0.01) status.innerHTML = MW.T("<b>Translation</b> : tout est déplacé de la même façon. ") + U.fm("\\tens{F} = \\tens{1}") + MW.T(" partout : le petit carré reste un carré identique, la grille reste droite.");
      else if (st.d < 0.01) status.innerHTML = MW.T("<b>Translation + rotation</b> : le petit carré tourne mais reste un carré de même taille. ") + U.fm("\\tens{F} ≠ \\tens{1}") + MW.T(" (il contient la rotation), mais il n'y a <b>aucune déformation</b>.");
      else status.innerHTML = MW.T("<b>Déformation</b> : la grille se courbe, et chaque petit carré devient un petit parallélogramme, différent d'un endroit à l'autre. ") +
        U.fm("\\tens{F}(X)") + MW.T(" décrit ce changement <b>local</b> : déplacez ") + U.fm("X") + MW.T(" pour le voir varier.");
    }

    /* ---------- presets ---------- */
    let anim = null;
    function goTo(d, r) {
      if (anim) anim.cancel();
      const a = Object.assign({}, st);
      anim = U.tween(U.reduceMotion() ? 1 : 1100, function (t) {
        st.d = a.d + (d - a.d) * t; st.r = a.r + (r - a.r) * t; render();
      });
    }
    const btns = [
      { label: MW.T("Translation"), click: function (e) { goTo(0, 0); act(e); } },
      { label: MW.T("Translation + rotation"), click: function (e) { goTo(0, 1); act(e); } },
      { label: MW.T("Déformation"), click: function (e) { goTo(1, 1); act(e); } }
    ];
    const row = F.buttons(F.foot, btns);
    function act(e) { Array.prototype.forEach.call(row.children, function (b) { b.classList.toggle("active", b === e); }); }
    act(btns[2].el);
    render();
    hX.ring();
  });
})();
