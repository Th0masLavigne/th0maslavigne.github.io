/* =====================================================================
   Widget "conditions-limites" — the boundary of a body, zone by zone
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="conditions-limites"}
       :::
   A body with four kinds of boundary:
     1  clamped        u = 0            (imposed displacement)
     2  pressure       T = −p n         (imposed stress vector)
     3  sliding        u·n = 0, T·t = 0 (mixed)
     –  free           T = 0
   Hover (or tap) a zone, or a button: it is highlighted and its condition
   is written below the drawing.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  MW.register("conditions-limites", function (root, opts, U) {
    const F = U.frame(root, MW.T("Conditions aux limites : que se passe-t-il sur chaque bord ?"), MW.T("Survolez une zone du bord"));
    F.body.removeChild(F.panel);
    F.draw.style.maxWidth = "560px"; F.draw.style.flexBasis = "100%";
    const svg = F.svg(520, 330);

    /* ---------- geometry of the body (SVG coordinates) ---------- */
    const A = [150, 272], B = [330, 272];            // bottom: clamped (straight)
    const C = [392, 222], D = [392, 122];            // right: sliding support (straight)
    const E = [322, 62], Fp = [150, 74];             // top: pressure (curved)
    const Qtop = [240, 18];                          // control point of the top curve
    const body = "M" + A + " L" + B +
      " C 370,272 392,250 " + C + " L" + D +
      " C 392,86 360,62 " + E +
      " Q " + Qtop + " " + Fp +
      " C 92,96 70,170 96,226 C 110,258 128,272 " + A + " Z";
    U.s("path", { d: body, class: "body" }, svg);

    /* ---------- supports ---------- */
    U.s("rect", { x: A[0] - 20, y: A[1], width: B[0] - A[0] + 40, height: 16, class: "wall" }, svg);     // clamp
    const wallX = C[0] + 14;
    U.s("rect", { x: wallX, y: D[1] - 18, width: 16, height: C[1] - D[1] + 36, class: "wall" }, svg);   // sliding wall
    const rollers = [D[1] + 18, (C[1] + D[1]) / 2, C[1] - 18].map(function (y) {
      const r = U.s("circle", { cx: C[0] + 7, cy: y, r: 7, "stroke-width": 1.5 }, svg);
      r.style.fill = "var(--mw-bg)"; r.style.stroke = "var(--mw-ink)";
      return r;
    });
    // sliding allowed: small double arrow along the wall
    const slideA = U.arrow(svg, "thin", "var(--mw-shear)").set(wallX + 26, (C[1] + D[1]) / 2 + 14, wallX + 26, D[1] + 4, { head: 7 });
    const slideB = U.arrow(svg, "thin", "var(--mw-shear)").set(wallX + 26, (C[1] + D[1]) / 2 - 14, wallX + 26, C[1] - 4, { head: 7 });

    /* ---------- zones (thick strokes on the boundary, also hover targets) ---------- */
    const zones = {
      "1": { d: "M" + A + " L" + B, color: "var(--mw-u)" },
      "3": { d: "M" + C + " L" + D, color: "var(--mw-shear)" },
      "2": { d: "M" + E + " Q " + Qtop + " " + Fp, color: "var(--mw-T)" },
      "0": { d: "M" + B + " C 370,272 392,250 " + C + " M" + D + " C 392,86 360,62 " + E +
                " M" + Fp + " C 92,96 70,170 96,226 C 110,258 128,272 " + A, color: "var(--mw-muted)" }
    };
    Object.keys(zones).forEach(function (k) {
      const z = zones[k];
      z.line = U.s("path", { d: z.d, fill: "none", "stroke-width": k === "0" ? 2.5 : 5, "stroke-linecap": "round" }, svg);
      z.line.style.stroke = z.color;
      z.hit = U.s("path", { d: z.d, fill: "none", "stroke-width": 22, "stroke-linecap": "round" }, svg);
      z.hit.style.stroke = "transparent"; z.hit.style.cursor = "pointer";
      z.hit.addEventListener("pointerenter", function () { show(k); });
      z.hit.addEventListener("click", function () { show(k); });
    });

    /* ---------- pressure: arrows normal to the top curve, pointing inwards ---------- */
    const qp = function (t) {                        // point and tangent of the quadratic E → Fp
      const x = (1 - t) * (1 - t) * E[0] + 2 * (1 - t) * t * Qtop[0] + t * t * Fp[0];
      const y = (1 - t) * (1 - t) * E[1] + 2 * (1 - t) * t * Qtop[1] + t * t * Fp[1];
      const dx = 2 * (1 - t) * (Qtop[0] - E[0]) + 2 * t * (Fp[0] - Qtop[0]);
      const dy = 2 * (1 - t) * (Qtop[1] - E[1]) + 2 * t * (Fp[1] - Qtop[1]);
      const L = Math.hypot(dx, dy);
      return { p: [x, y], n: [-dy / L, dx / L] };     // outward normal (pointing up, out of the body)
    };
    const press = [];
    for (let k = 0; k < 6; k++) {
      const q = qp(0.1 + 0.8 * k / 5);
      press.push(U.arrow(svg, "", "var(--mw-T)").set(q.p[0] + 36 * q.n[0], q.p[1] + 36 * q.n[1], q.p[0] + 3 * q.n[0], q.p[1] + 3 * q.n[1], { head: 8 }));
    }
    const qn = qp(0.5);                              // between two pressure arrows
    const nArr = U.arrow(svg, "", "var(--mw-n)");   // outward unit normal at one point
    nArr.set(qn.p[0], qn.p[1], qn.p[0] + 30 * qn.n[0], qn.p[1] + 30 * qn.n[1], { head: 7 });
    const nLab = U.svgText(svg, qn.p[0] + 30 * qn.n[0] - 8, qn.p[1] + 30 * qn.n[1] - 4, "n", { vec: true, color: "var(--mw-n)", anchor: "end" });

    /* ---------- labels ---------- */
    const tag = function (x, y, txt, color) {
      const c = U.s("circle", { cx: x, cy: y, r: 12, "stroke-width": 2 }, svg);
      c.style.fill = "var(--mw-bg)"; c.style.stroke = color;
      U.svgText(svg, x, y + 1, txt, { cls: "ui", color: "var(--mw-ink)" }).style.fontSize = "13px";
    };
    tag(A[0] - 36, A[1] + 8, "1", "var(--mw-u)");
    tag(wallX + 52, (C[1] + D[1]) / 2, "3", "var(--mw-shear)");
    tag(Fp[0] - 34, Fp[1] - 16, "2", "var(--mw-T)");
    U.svgText(svg, 52, 160, MW.T("bord", "free"), { cls: "ui", anchor: "middle" });
    U.svgText(svg, 52, 174, MW.T("libre", "edge"), { cls: "ui", anchor: "middle" });
    U.svgText(svg, 236, 180, MW.T("solide"), { cls: "ui" }).style.fontSize = "13px";

    /* ---------- texts ---------- */
    const TXT = {
      "1": function () { return MW.T("<b style='color:var(--mw-u)'>① Encastrement</b> : le bord est collé à un support fixe. ") +
        MW.T("On impose le <b>déplacement</b> dans toutes les directions : ") + U.fm("\\vec{u} = \\vec{0}") + MW.T(". L'effort exercé par le support est une inconnue."); },
      "2": function () { return MW.T("<b style='color:var(--mw-T)'>② Pression d'un fluide</b> : on impose le <b>vecteur contrainte</b> ") +
        U.fm("\\vec{T} = −p \\vec{n}") + MW.T(", perpendiculaire au bord et dirigé vers l'intérieur (") + U.fm("\\vec{n}") + MW.T(" est sortante, d'où le signe −). Le déplacement de ce bord est une inconnue."); },
      "3": function () { return MW.T("<b style='color:var(--mw-shear)'>③ Appui glissant</b> : le bord ne peut pas traverser le mur, ") + U.fm("u_n = \\vec{u}·\\vec{n} = 0") +
        MW.T(" (déplacement imposé selon ") + U.fm("\\vec{n}") + MW.T("), mais il glisse librement le long, sans frottement (effort tangentiel nul, imposé selon ") + U.fm("\\vec{t}") + ")."; },
      "0": function () { return MW.T("<b>Bord libre</b> : rien n'est imposé, aucun contact : ") + U.fm("\\vec{T} = \\tens{σ}·\\vec{n} = \\vec{0}") + "."; }
    };
    const status = F.status(F.foot);
    const row = F.buttons(F.foot, [
      { label: MW.T("① Encastrement"), click: function () { show("1"); } },
      { label: MW.T("② Pression"), click: function () { show("2"); } },
      { label: MW.T("③ Appui glissant"), click: function () { show("3"); } },
      { label: MW.T("Bord libre"), click: function () { show("0"); } }
    ]);
    const order = ["1", "2", "3", "0"];
    function show(k) {
      Object.keys(zones).forEach(function (z) {
        zones[z].line.style.opacity = z === k ? 1 : 0.35;
        zones[z].line.setAttribute("stroke-width", z === k ? (z === "0" ? 4 : 7) : (z === "0" ? 2.5 : 5));
      });
      press.forEach(function (a) { a.g.style.opacity = k === "2" ? 1 : 0.45; });
      nArr.g.style.opacity = k === "2" ? 1 : 0.45; nLab.style.opacity = k === "2" ? 1 : 0.45;
      [slideA, slideB].forEach(function (a) { a.g.style.opacity = k === "3" ? 1 : 0.4; });
      Array.prototype.forEach.call(row.children, function (b, i) { b.classList.toggle("active", order[i] === k); });
      status.innerHTML = TXT[k]();
    }
    function reset() {
      Object.keys(zones).forEach(function (z) { zones[z].line.style.opacity = 1; zones[z].line.setAttribute("stroke-width", z === "0" ? 2.5 : 5); });
      press.forEach(function (a) { a.g.style.opacity = 1; }); nArr.g.style.opacity = 1; nLab.style.opacity = 1;
      [slideA, slideB].forEach(function (a) { a.g.style.opacity = 1; });
      Array.prototype.forEach.call(row.children, function (b) { b.classList.remove("active"); });
      status.innerHTML = MW.T("Pour chaque morceau du bord et <b>chaque direction</b>, on impose <b>soit</b> un déplacement, <b>soit</b> un vecteur contrainte. Survolez une zone.");
    }
    svg.addEventListener("pointerleave", reset);
    reset();
  });
})();
