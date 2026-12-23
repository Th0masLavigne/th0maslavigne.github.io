/* =====================================================================
   Widget "courbe-tissu" — pull a soft tissue sample, watch the J-curve
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="courbe-tissu"}
       :::
       ::: {.meca widget="courbe-tissu" materiau="polymere"}
       :::
   Drag the right edge of the sample (imposed displacement). The force
   arrow, the microstructure and the point on the curve follow:
     tissu     crimped collagen fibres straighten one after the other
     polymere  network of coiled chains between cross-links (dots); each
               chain keeps its contour length, so it uncoils as its two
               cross-links move apart and becomes straight (red) at the
               end of the test.
   Qualitative only: the axes carry no numbers (just λ = 1 at the origin).
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  MW.register("courbe-tissu", function (root, opts, U) {
    let mat = U.attr(root, "materiau", "tissu") === "polymere" ? "poly" : "tissu";
    const F = U.frame(root, MW.T("Essai de traction sur un tissu mou"), MW.T("↔ Tirez le bord droit de l'échantillon"));
    const W = 640, Hh = 300;
    const svg = F.svg(W, Hh);
    F.draw.style.maxWidth = "680px"; F.draw.style.flexBasis = "100%";
    F.body.removeChild(F.panel);

    /* ---------- constitutive curves (shape only), x = normalised stretch ∈ [0,1] ---------- */
    const curves = {
      tissu: function (x) { const xt = 0.45, a = 1 / 63; return x < xt ? a * (Math.exp(6 * x) - 1) : a * (Math.exp(6 * xt) - 1) + a * 6 * Math.exp(6 * xt) * (x - xt); },
      poly: function (x) { return 0.55 * Math.tanh(3.2 * x) / Math.tanh(3.2) + 0.45 * Math.pow(x, 4); }
    };

    /* ---------- sample ---------- */
    const wallX = 40, y0 = 95, h = 90, L0 = 125;
    const LMAX = { tissu: 1.5, poly: 2.2 };                    // stretch λ from 1 to LMAX (elastomers stretch more)
    const Lmax = function () { return LMAX[mat]; };
    U.s("rect", { x: wallX - 22, y: y0 - 30, width: 22, height: h + 60, class: "wall" }, svg);
    const sample = U.s("rect", { x: wallX, y: y0, height: h, class: "body", rx: 3 }, svg);
    const gF = U.s("g", {}, svg);
    const fibers = [];
    for (let k = 0; k < 5; k++) {
      const p = U.s("path", { class: "fiber" }, gF);
      fibers.push({ el: p, y: y0 + 12 + k * (h - 24) / 4, xs: 0.12 + 0.075 * k, phase: k * 1.3 });
    }
    /* elastomer: cross-links on a jittered lattice (fractions of the sample), chains between neighbours */
    const clip = U.s("clipPath", { id: "mwcrb-" + Math.random().toString(36).slice(2) }, U.defs(svg));
    const clipR = U.s("rect", {}, clip);
    const gP = U.s("g", { "clip-path": "url(#" + clip.id + ")" }, svg);
    const rnd = (function () { let a = 7; return function () { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
    const US = [0.05, 0.28, 0.51, 0.74, 0.95], VS = [0.2, 0.5, 0.8];
    const nodes = [];
    US.forEach(function (u, i) { VS.forEach(function (v, j) {
      nodes.push({ u: u + (i % 4 ? (rnd() - 0.5) * 0.07 : 0), v: v + (rnd() - 0.5) * 0.12 });
    }); });
    const nid = function (i, j) { return i * VS.length + j; };
    const links = [];
    for (let i = 0; i < US.length; i++) for (let j = 0; j < VS.length; j++) {
      if (i + 1 < US.length) links.push([nid(i, j), nid(i + 1, j)]);
      if (j + 1 < VS.length) links.push([nid(i, j), nid(i, j + 1)]);
      if (i + 1 < US.length && j + 1 < VS.length && (i + j) % 2 === 0) links.push([nid(i, j), nid(i + 1, j + 1)]);
    }
    const nodeXY = function (nd, lam) {            // affine map of the cross-links (incompressible-looking)
      const Lc = L0 * lam, hc = h / Math.sqrt(lam), yc = y0 + (h - hc) / 2;
      return [wallX + nd.u * Lc, yc + nd.v * hc];
    };
    const chains = links.map(function (lk) {
      const a = nodes[lk[0]], b = nodes[lk[1]];
      const pa = nodeXY(a, 1), pb = nodeXY(b, 1), r0 = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
      const w = [];                                 // fixed wiggle: normal and tangential offsets
      for (let m = 1; m < 8; m++) w.push([(rnd() * 2 - 1), (rnd() - 0.5) * 1.2]);
      const el = U.s("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, gP);
      // contour length: horizontal chains are straight at the end of the test
      return { a: a, b: b, w: w, el: el, ell: r0 * 1.9 };
    });
    const dots = nodes.map(function () { const c = U.s("circle", { r: 3.2 }, gP); c.style.fill = "var(--mw-ink)"; return c; });
    function chainPts(c, A, lam) {
      const pa = nodeXY(c.a, lam), pb = nodeXY(c.b, lam);
      const dx = pb[0] - pa[0], dy = pb[1] - pa[1], r = Math.hypot(dx, dy), tx = dx / r, ty = dy / r;
      const pts = [pa];
      c.w.forEach(function (o, m) {
        const s = (m + 1) / (c.w.length + 1), env = Math.sin(Math.PI * s);   // ends stay on the cross-links
        pts.push([pa[0] + s * dx + A * env * (o[0] * -ty + o[1] * tx), pa[1] + s * dy + A * env * (o[0] * tx + o[1] * ty)]);
      });
      pts.push(pb);
      return pts;
    }
    const plen = function (pts) { let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return L; };
    function smooth(pts) {                         // Catmull-Rom → cubic Bézier
      let d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
      for (let k = 0; k < pts.length - 1; k++) {
        const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
        d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " +
             (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
      }
      return d;
    }
    const uArrow = U.arrow(svg, "thin", "var(--mw-u)");
    const fArrow = U.arrow(svg, "", "var(--mw-T)");
    const fLab = U.svgText(svg, 0, 0, "F", { vec: true, color: "var(--mw-T)" });
    const handle = U.handle(svg, "var(--mw-u)");
    U.svgText(svg, wallX + L0 / 2, y0 + h + 22, MW.T("L₀ au repos"), { cls: "ui" });
    const l0Tick = U.s("line", { x1: wallX + L0, x2: wallX + L0, y1: y0 + h + 2, y2: y0 + h + 14, class: "ref" }, svg);

    /* ---------- curve panel ---------- */
    const px0 = 400, py0 = 250, pw = 210, ph = 190;
    U.arrow(svg, "", "var(--mw-ink)").set(px0, py0, px0 + pw + 12, py0, { head: 8 });
    U.arrow(svg, "", "var(--mw-ink)").set(px0, py0, px0, py0 - ph - 12, { head: 8 });
    U.svgText(svg, px0 + pw + 14, py0 + 16, "λ", {});
    U.svgText(svg, px0, py0 + 14, "1", { cls: "small" });
    const yLab = U.svgText(svg, px0 - 2, py0 - ph - 24, "F/S_0", { cls: "small" });
    const curve = U.s("path", { fill: "none", "stroke-width": 2.5 }, svg); curve.style.stroke = "var(--mw-ink)";
    const zone1 = U.s("rect", { y: py0 - ph, height: ph, opacity: .12 }, svg); zone1.style.fill = "var(--mw-neg)";
    const zone2 = U.s("rect", { y: py0 - ph, height: ph, opacity: .10 }, svg); zone2.style.fill = "var(--mw-pos)";
    const z1Lab = U.svgText(svg, 0, py0 - ph + 10, "", { cls: "ui" });
    const z2Lab = U.svgText(svg, 0, py0 - ph + 10, "", { cls: "ui" });
    const dot = U.s("circle", { r: 7, "stroke-width": 2 }, svg); dot.style.fill = "var(--mw-u)"; dot.style.stroke = "var(--mw-bg)";
    const status = F.status(F.foot);

    function drawCurve() {
      const f = curves[mat];
      let d = "";
      for (let k = 0; k <= 80; k++) { const x = k / 80; d += (k ? "L" : "M") + (px0 + x * pw) + "," + (py0 - f(x) * ph * 0.92); }
      curve.setAttribute("d", d);
      if (mat === "tissu") {
        zone1.setAttribute("x", px0); zone1.setAttribute("width", 0.45 * pw);
        zone2.setAttribute("x", px0 + 0.45 * pw); zone2.setAttribute("width", 0.55 * pw);
        // the two names do not fit side by side: one at the top of its zone, the other under the curve
        z1Lab.style.textAnchor = "start"; U.setSvgText(z1Lab, MW.T("pied de courbe")); U.moveSvgText(z1Lab, px0 + 7, py0 - ph + 12);
        U.setSvgText(z2Lab, MW.T("zone « linéaire »")); U.moveSvgText(z2Lab, px0 + 0.735 * pw, py0 - 13);
      } else {
        zone1.setAttribute("x", px0 + 0.3 * pw); zone1.setAttribute("width", 0.4 * pw);
        zone2.setAttribute("x", px0 + 0.7 * pw); zone2.setAttribute("width", 0.3 * pw);
        z1Lab.style.textAnchor = ""; U.setSvgText(z1Lab, MW.T("plateau")); U.moveSvgText(z1Lab, px0 + 0.5 * pw, py0 - ph + 10);
        U.setSvgText(z2Lab, MW.T("rigidification")); U.moveSvgText(z2Lab, px0 + 0.85 * pw, py0 - ph + 10);
      }
      fibers.forEach(function (fb) { fb.el.style.display = mat === "tissu" ? "" : "none"; });
      gP.style.display = mat === "poly" ? "" : "none";
    }

    let x = 0;   // normalised stretch
    function render() {
      const lam = 1 + x * (Lmax() - 1);
      const Lc = L0 * lam;
      const hc = h / Math.sqrt(lam);                    // incompressible-looking thinning
      const yc = y0 + (h - hc) / 2;
      sample.setAttribute("width", Lc); sample.setAttribute("y", yc); sample.setAttribute("height", hc);
      const xr = wallX + Lc;
      handle.at(xr, y0 + h / 2);
      uArrow.set(wallX + L0, y0 + h + 8, xr, y0 + h + 8, { head: 7 }).show(x > 0.04);
      const fval = curves[mat](x);
      const fl = Math.min(12 + fval * 100, 385 - xr);
      fArrow.set(xr + 4, y0 + h / 2, xr + 4 + fl, y0 + h / 2);
      fArrow.show(fval > 0.005);
      U.moveSvgText(fLab, xr + fl - 6, y0 + h / 2 - 16);
      fLab.style.display = fval > 0.03 ? "" : "none"; if (fLab._vec) fLab._vec.style.display = fLab.style.display;
      dot.setAttribute("cx", px0 + x * pw); dot.setAttribute("cy", py0 - fval * ph * 0.92);
      if (mat === "tissu") {
        let straight = 0;
        fibers.forEach(function (fb) {
          const yy = yc + (fb.y - y0) * hc / h;
          const amp = 9 * Math.pow(Math.max(0, 1 - x / fb.xs), 0.9);
          if (amp < 0.3) straight++;
          let d = "";
          const nW = 7;
          for (let m = 0; m <= 70; m++) {
            const s = m / 70;
            d += (m ? "L" : "M") + (wallX + 4 + s * (Lc - 8)) + "," + (yy + amp * Math.sin(s * nW * 2 * Math.PI + fb.phase));
          }
          fb.el.setAttribute("d", d);
          fb.el.style.stroke = amp < 0.3 ? "var(--mw-pos)" : "var(--mw-muted)";
          fb.el.style.strokeWidth = amp < 0.3 ? 2.6 : 1.8;
        });
        if (x < 0.06) status.innerHTML = MW.T("Au repos, les fibres de collagène sont <b>ondulées</b>. Tirez sur le bord droit (déplacement imposé ") + U.fm("\\vec{u}") + ").";
        else if (straight === 0) status.innerHTML = MW.T("<b>Pied de courbe</b> : on déplie les fibres sans les étirer → l'effort reste très faible (la matrice seule résiste).");
        else if (straight < fibers.length) status.innerHTML = MW.T("<b>Recrutement</b> : ") + straight + MW.T(" fibre") + (straight > 1 ? "s" : "") + MW.T(" sur ") + fibers.length + MW.T(" sont tendues (en rouge) → la raideur augmente progressivement.");
        else status.innerHTML = MW.T("<b>Toutes les fibres sont tendues</b> : la réponse devient quasi linéaire. Plus loin, les fibres commencent à rompre.");
      } else {
        clipR.setAttribute("x", wallX); clipR.setAttribute("y", yc); clipR.setAttribute("width", Lc); clipR.setAttribute("height", hc);
        let taut = 0;
        chains.forEach(function (c) {
          // amplitude such that the chain keeps its contour length (bisection)
          let lo = 0, hi = 40;
          if (plen(chainPts(c, 0, lam)) >= c.ell) hi = 0;
          for (let it = 0; it < 22 && hi > 0; it++) { const mid = (lo + hi) / 2; if (plen(chainPts(c, mid, lam)) > c.ell) hi = mid; else lo = mid; }
          const A = Math.min(hi, 0.42 * h / Math.sqrt(lam) / 3);
          c.el.setAttribute("d", smooth(chainPts(c, A, lam)));
          const tight = A < 1.2;
          if (tight) taut++;
          c.el.style.stroke = tight ? "var(--mw-pos)" : "var(--mw-shear)";
          c.el.style.strokeWidth = tight ? 2.6 : 1.7;
        });
        nodes.forEach(function (nd, k) { const q = nodeXY(nd, lam); dots[k].setAttribute("cx", q[0]); dots[k].setAttribute("cy", q[1]); });
        if (x < 0.06) status.innerHTML = MW.T("Un élastomère : des chaînes de polymère <b>pelotonnées</b>, reliées entre elles par des points de réticulation (●). Tirez sur le bord droit.");
        else if (x < 0.3) status.innerHTML = MW.T("Les points de réticulation s'écartent, les chaînes commencent à se dérouler. Elles tendent à revenir en pelote (agitation thermique) : réponse initiale assez raide.");
        else if (x < 0.7) status.innerHTML = MW.T("<b>Plateau</b> : les chaînes continuent de se dérouler et de s'orienter selon la traction ; l'effort augmente peu.");
        else status.innerHTML = MW.T("<b>Rigidification</b> : les chaînes orientées selon la traction sont presque tendues entre deux points de réticulation") + (taut ? MW.T(" (en rouge)") : "") + MW.T(" ; il faut maintenant étirer les chaînes elles-mêmes → l'effort remonte vite.");
      }
    }
    U.drag(handle.g, svg, function (p) {
      x = Math.max(0, Math.min(1, (p.x - wallX - L0) / (L0 * (Lmax() - 1))));
      render();
    });
    const b = F.buttons(F.foot, [
      { label: MW.T("Tissu conjonctif (peau, tendon)"), click: function (e) { mat = "tissu"; setActive(e); drawCurve(); render(); } },
      { label: MW.T("Élastomère (polymère)"), click: function (e) { mat = "poly"; setActive(e); drawCurve(); render(); } },
      { label: MW.T("▶ Animer l'essai"), click: function () { const a = x; U.tween(U.reduceMotion() ? 1 : 3500, function (k) { x = k; render(); }); } }
    ]);
    function setActive(e) { Array.prototype.forEach.call(b.children, function (c, k) { if (k < 2) c.classList.toggle("active", c === e); }); }
    setActive(b.children[mat === "tissu" ? 0 : 1]);
    F.foot.insertBefore(status, b.nextSibling);
    drawCurve(); render();
    handle.ring();
  });
})();
