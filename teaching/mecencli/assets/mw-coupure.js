/* =====================================================================
   Widget "coupure" — animated introduction of the stress vector
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="coupure"}
       :::
   Options:
       auto="non"   do not play the animation automatically when the
                    figure first becomes visible

   Story (one step per click on ▸, or played automatically once):
     0. a loaded body (a "potato") with external forces
     1. cut by a thought plane: part II moves away
     2. internal forces spread over the cut surface
     3. magnifying glass on a small facet dS
     4. its unit normal n (outwards from part I)
     5. the force dF through dS  →  T = dF / dS
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;
  let uid = 0;

  const STEPS = [
    { name: MW.T("Objet chargé"), g: { cut: 0, sep: 0, inner: 0, zoom: 0, nrm: 0, force: 0 },
      text: function (U) { return MW.T("Un objet (organe, échantillon de tissu…) soumis à des <b>efforts extérieurs</b> ") + U.fm("\\vec{F}_1") + ", " + U.fm("\\vec{F}_2") + "…"; } },
    { name: MW.T("Coupure"), g: { cut: 1, sep: 1, inner: 0, zoom: 0, nrm: 0, force: 0 },
      text: function () { return MW.T("On le <b>coupe par la pensée</b> en deux parties. Pour que la partie I reste en équilibre, la partie II doit agir sur elle à travers la coupure."); } },
    { name: MW.T("Efforts intérieurs"), g: { cut: 1, sep: 1, inner: 1, zoom: 0, nrm: 0, force: 0 },
      text: function () { return MW.T("Ces actions sont <b>réparties sur toute la surface de coupure</b> : ce sont les efforts intérieurs."); } },
    { name: MW.T("Zoom"), g: { cut: 1, sep: 1, inner: 0.35, zoom: 1, nrm: 0, force: 0 },
      text: function (U) { return MW.T("Zoomons sur une <b>petite facette</b> de la coupure, de surface ") + U.fm("dS") + "."; } },
    { name: MW.T("Normale"), g: { cut: 1, sep: 1, inner: 0.35, zoom: 1, nrm: 1, force: 0 },
      text: function (U) { return MW.T("La facette est repérée par sa <b style='color:var(--mw-n)'>normale</b> ") + U.fm("\\vec{n}") +
        MW.T(" : perpendiculaire à la facette, <b>unitaire</b> (") + U.fm("‖\\vec{n}‖ = 1") + MW.T("), orientée vers l'extérieur de la partie I."); } },
    { name: MW.T("Vecteur contrainte"), g: { cut: 1, sep: 1, inner: 0.35, zoom: 1, nrm: 1, force: 1 },
      text: function (U) { return MW.T("La matière de l'autre côté exerce sur la facette une petite force <b style='color:var(--mw-T)'>") + U.fm("d\\vec{F}") + "</b>. " +
        MW.T("Le <b>vecteur contrainte</b> est cette force par unité de surface : <b>") + U.fm("\\vec{T} = d\\vec{F} / dS") + "</b>."; } }
  ];

  MW.register("coupure", function (root, opts, U) {
    const id = "mwcut" + (uid++);
    const F = U.frame(root, MW.T("Coupons (par la pensée) un objet chargé"), MW.T("◂ ▸ pour avancer pas à pas"));
    F.body.removeChild(F.panel);
    F.draw.style.maxWidth = "680px"; F.draw.style.flexBasis = "100%";
    const W = 640, Hh = 360;
    const svg = F.svg(W, Hh);
    const defs = U.defs(svg);

    /* ---------- the potato: a smooth closed curve r(θ) ---------- */
    const cx = 205, cy = 185, a = 138, b = 102;
    function P(t) {
      return [cx + a * (1 + 0.10 * Math.sin(2 * t) + 0.06 * Math.cos(3 * t)) * Math.cos(t),
              cy + b * (1 + 0.08 * Math.cos(2 * t + 0.5) + 0.05 * Math.sin(3 * t)) * Math.sin(t)];
    }
    const N = 160, pts = [];
    for (let k = 0; k < N; k++) pts.push(P(2 * Math.PI * k / N));
    const potato = "M" + pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" L") + " Z";
    // cut x = xc: find the top and bottom points of the chord
    const xc = 222;
    const ys = [];
    for (let k = 0; k < N; k++) {
      const p1 = pts[k], p2 = pts[(k + 1) % N];
      if ((p1[0] - xc) * (p2[0] - xc) <= 0 && p1[0] !== p2[0]) {
        const s = (xc - p1[0]) / (p2[0] - p1[0]);
        ys.push(p1[1] + s * (p2[1] - p1[1]));
      }
    }
    const yT = Math.min.apply(null, ys), yB = Math.max.apply(null, ys);
    const ey = (yT + yB) / 2, ry = (yB - yT) / 2, rx = 0.17 * ry;

    const c1 = U.s("clipPath", { id: id + "-I" }, defs);
    U.s("rect", { x: 0, y: 0, width: xc, height: Hh }, c1);
    const c2 = U.s("clipPath", { id: id + "-II" }, defs);
    U.s("rect", { x: xc, y: 0, width: W, height: Hh }, c2);

    /* ---------- part II (moves away) ---------- */
    const gII = U.s("g", {}, svg);
    const bodyII = U.s("path", { d: potato, class: "body", "clip-path": "url(#" + id + "-II)" }, gII);
    const F2 = U.arrow(gII, "", "var(--mw-ink)"), F3 = U.arrow(gII, "", "var(--mw-ink)");
    const pR = P(0.05), pBR = P(1.25);
    F2.set(pR[0] + 2, pR[1], pR[0] + 58, pR[1] - 6);
    F3.set(pBR[0], pBR[1] + 2, pBR[0] + 22, pBR[1] + 46);
    U.svgText(gII, pR[0] + 66, pR[1] - 22, "F_2", { vec: true });
    U.svgText(gII, pBR[0] + 40, pBR[1] + 50, "F_3", { vec: true });
    const labII = U.svgText(gII, xc + 85, cy + 10, "II", { cls: "ui" });

    /* ---------- part I ---------- */
    const gI = U.s("g", {}, svg);
    U.s("path", { d: potato, class: "body", "clip-path": "url(#" + id + "-I)" }, gI);
    const outlineFull = U.s("path", { d: potato, fill: "none", "stroke-width": 2 }, svg);   // shown before the cut
    outlineFull.style.stroke = "var(--mw-ink)";
    const face = U.s("ellipse", { cx: xc, cy: ey, rx: rx, ry: ry, "stroke-width": 2 }, gI);
    face.style.fill = "color-mix(in srgb, var(--mw-n) 16%, var(--mw-bg))"; face.style.stroke = "var(--mw-ink)";
    const pL = P(Math.PI + 0.05), pTL = P(-2.2);
    const F1 = U.arrow(gI, "", "var(--mw-ink)"); F1.set(pL[0] - 2, pL[1], pL[0] - 58, pL[1] + 4);
    const F4 = U.arrow(gI, "", "var(--mw-ink)"); F4.set(pTL[0], pTL[1] - 2, pTL[0] - 26, pTL[1] - 46);
    U.svgText(gI, pL[0] - 66, pL[1] - 16, "F_1", { vec: true });
    U.svgText(gI, pTL[0] - 40, pTL[1] - 50, "F_4", { vec: true });
    const labI = U.svgText(gI, cx - 70, cy + 10, "I", { cls: "ui" });
    labI.style.fontSize = "15px"; labII.style.fontSize = "15px";

    // cutting plane (dashed line through the body)
    const cutLine = U.s("line", { x1: xc, y1: yT - 40, x2: xc, y2: yB + 40, class: "ref", "stroke-width": 2 }, svg);
    cutLine.style.stroke = "var(--mw-n)";
    const cutLab = U.svgText(svg, xc + 6, yT - 48, "coupure", { cls: "ui", anchor: "start" });

    // distributed internal forces on the cut face of part I
    const gInner = U.s("g", {}, svg);
    const innerArrows = [];
    for (let k = 0; k < 7; k++) {
      const s = (k + 0.5) / 7, y = yT + 14 + s * (2 * ry - 28);
      const ang = -0.55 + 0.95 * s, L = 24 + 8 * Math.sin(3 * s);
      const ar = U.arrow(gInner, "", "var(--mw-T)");
      ar.set(xc + 2, y, xc + 2 + L * Math.cos(ang), y + L * Math.sin(ang), { head: 7 });
      innerArrows.push(ar);
    }
    // the small facet dS on the cut face
    const ps = [xc + 1, yT + 0.3 * 2 * ry];
    const patch = U.s("path", { "stroke-width": 1.5 }, svg);
    const sk = [0.38, 0.22];   // apparent direction "across" the oblique face
    const quad = function (c, s1, s2) {
      return "M" + (c[0] - s1 * sk[0] - 0) + "," + (c[1] - s1 * sk[1] - s2) + " L" + (c[0] + s1 * sk[0]) + "," + (c[1] + s1 * sk[1] - s2) +
             " L" + (c[0] + s1 * sk[0]) + "," + (c[1] + s1 * sk[1] + s2) + " L" + (c[0] - s1 * sk[0]) + "," + (c[1] - s1 * sk[1] + s2) + " Z";
    };
    patch.setAttribute("d", quad(ps, 14, 8));
    patch.style.fill = "var(--mw-n)"; patch.style.stroke = "var(--mw-ink)";

    /* ---------- magnifying glass ---------- */
    const Q = [520, 168], R = 100;
    const link1 = U.s("line", { "stroke-width": 1.2 }, svg), link2 = U.s("line", { "stroke-width": 1.2 }, svg);
    [link1, link2].forEach(function (l) { l.style.stroke = "var(--mw-muted)"; });
    const gLens = U.s("g", {}, svg);
    const clipL = U.s("clipPath", { id: id + "-L" }, defs);
    U.s("circle", { cx: 0, cy: 0, r: R }, clipL);
    const lensBg = U.s("circle", { cx: 0, cy: 0, r: R }, gLens); lensBg.style.fill = "var(--mw-bg)";
    const gIn = U.s("g", { "clip-path": "url(#" + id + "-L)" }, gLens);
    // inside the lens: matter of part I (left), oblique cut face, facet dS
    U.s("rect", { x: -R, y: -R, width: R - 30, height: 2 * R, class: "body" }, gIn).style.stroke = "none";
    const faceL = U.s("path", { d: "M -30,-130 L 30,-95 L 30,130 L -30,95 Z", "stroke-width": 1.5 }, gIn);
    faceL.style.fill = "color-mix(in srgb, var(--mw-n) 16%, var(--mw-bg))"; faceL.style.stroke = "var(--mw-ink)";
    const c0 = [0, 8];
    const dS = U.s("path", { "stroke-width": 1.5 }, gIn);
    // facet dS drawn with the same skew as the oblique face
    const uu = [30 / Math.hypot(30, 17.5), 17.5 / Math.hypot(30, 17.5)];
    const qd = function (c, s1, s2) {
      const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (e) { return [c[0] + e[0] * s1 * uu[0], c[1] + e[0] * s1 * uu[1] + e[1] * s2]; });
      return "M" + p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" L") + " Z";
    };
    dS.setAttribute("d", qd(c0, 24, 26));
    dS.style.fill = "color-mix(in srgb, var(--mw-n) 70%, var(--mw-bg))"; dS.style.stroke = "var(--mw-ink)";
    const dSLab = U.svgText(gIn, c0[0] - 30, c0[1] + 44, "dS", {});
    const nA = U.arrow(gIn, "", "var(--mw-n)");
    const nLab = U.svgText(gIn, 0, 0, "n", { vec: true, color: "var(--mw-n)" });
    const nNorm = U.svgText(gIn, 0, 0, "‖n‖ = 1", { cls: "small", color: "var(--mw-n)" });
    const fA = U.arrow(gIn, "", "var(--mw-T)");

    U.svgText(gIn, -68, -50, "I", { cls: "ui" }).style.fontSize = "15px";
    const lensRing = U.s("circle", { cx: 0, cy: 0, r: R, fill: "none", "stroke-width": 2.5 }, gLens);
    lensRing.style.stroke = "var(--mw-ink)";
    // label of dF on top of the lens (not clipped by it)
    const fLabD = U.svgText(gLens, 0, 0, "d", { color: "var(--mw-T)", anchor: "end" });
    const fLab = U.svgText(gLens, 0, 0, "F", { vec: true, color: "var(--mw-T)", anchor: "start" });

    /* ---------- state & drawing ---------- */
    let cur = Object.assign({}, STEPS[0].g);
    function draw(g) {
      // before the cut: whole outline; after: two parts
      outlineFull.style.opacity = 1 - g.cut;
      cutLine.style.opacity = g.cut * (1 - 0.6 * g.zoom); cutLab.style.opacity = g.cut * (1 - g.zoom);
      face.style.opacity = g.sep;
      gII.setAttribute("transform", "translate(" + (48 * g.sep) + "," + (-6 * g.sep) + ")");
      gII.style.opacity = 1 - 0.55 * g.sep;
      bodyII.style.strokeDasharray = g.sep > 0.5 ? "6 4" : "";
      labI.style.opacity = g.sep; labII.style.opacity = g.sep;
      gInner.style.opacity = g.inner;
      patch.style.opacity = g.zoom > 0.01 ? 1 : 0;
      // lens grows from the facet to its place
      const z = g.zoom, s = 0.08 + 0.92 * z;
      const lx = ps[0] + (Q[0] - ps[0]) * z, ly = ps[1] + (Q[1] - ps[1]) * z;
      gLens.setAttribute("transform", "translate(" + lx + "," + ly + ") scale(" + s + ")");
      gLens.style.opacity = z > 0.01 ? Math.min(1, z * 3) : 0;
      const t1 = [lx - R * s * Math.cos(0.75), ly - R * s * Math.sin(0.75)], t2 = [lx - R * s * Math.cos(0.75), ly + R * s * Math.sin(0.75)];
      [[link1, t1], [link2, t2]].forEach(function (o) {
        o[0].setAttribute("x1", ps[0]); o[0].setAttribute("y1", ps[1]); o[0].setAttribute("x2", o[1][0]); o[0].setAttribute("y2", o[1][1]);
        o[0].style.opacity = z;
      });
      // normal and force inside the lens
      const nL = 70 * g.nrm;
      nA.set(c0[0], c0[1], c0[0] + nL, c0[1] - 6 * g.nrm).show(g.nrm > 0.02);
      U.moveSvgText(nLab, c0[0] + nL + 12, c0[1] - 16); nLab.style.opacity = g.nrm; if (nLab._vec) nLab._vec.style.opacity = g.nrm;
      U.moveSvgText(nNorm, c0[0] + 52, c0[1] + 14); nNorm.style.opacity = g.nrm;
      const fx = 52 * g.force, fy = -50 * g.force;
      fA.set(c0[0], c0[1], c0[0] + fx, c0[1] + fy).show(g.force > 0.02);
      U.moveSvgText(fLabD, c0[0] + fx + 15, c0[1] + fy + 2);
      U.moveSvgText(fLab, c0[0] + fx + 16, c0[1] + fy + 2);
      [fLabD, fLab, fLab._vec].forEach(function (e) { if (e) e.style.opacity = g.force; });
    }

    /* ---------- controls ---------- */
    const bar = U.h("div", { class: "mw-steps" });
    STEPS.forEach(function (s) { bar.appendChild(U.h("span", { html: s.name })); });
    F.foot.appendChild(bar);
    const status = F.status(F.foot);
    let k = 0, anim = null, timer = null;
    function go(to, ms) {
      to = Math.max(0, Math.min(STEPS.length - 1, to));
      const from = Object.assign({}, cur), tgt = STEPS[to].g;
      if (anim) anim.cancel();
      anim = U.tween(U.reduceMotion() ? 1 : (ms || 1100), function (t) {
        for (const p in tgt) cur[p] = from[p] + (tgt[p] - from[p]) * t;
        draw(cur);
      });
      k = to;
      Array.prototype.forEach.call(bar.children, function (s, i) { s.classList.toggle("on", i === k); });
      status.innerHTML = STEPS[k].text(U);
      prev.el.disabled = k === 0; next.el.disabled = k === STEPS.length - 1;
    }
    function stopAuto() { if (timer) { clearTimeout(timer); timer = null; play.el.classList.remove("active"); } }
    function autoplay() {
      stopAuto();
      play.el.classList.add("active");
      if (k === STEPS.length - 1) go(0, 600);
      const step = function () {
        if (k >= STEPS.length - 1) { stopAuto(); return; }
        go(k + 1);
        timer = setTimeout(step, k === 2 ? 2600 : 2300);
      };
      timer = setTimeout(step, 900);
    }
    const prev = { label: MW.T("◂ Précédent"), click: function () { stopAuto(); go(k - 1); } };
    const next = { label: MW.T("Suivant ▸"), click: function () { stopAuto(); go(k + 1); } };
    const play = { label: MW.T("▶ Animer"), click: function () { if (timer) stopAuto(); else autoplay(); } };
    F.buttons(F.foot, [prev, next, play, { label: "↺", title: MW.T("Recommencer"), click: function () { stopAuto(); go(0, 500); } }]);
    draw(cur); go(0, 1);

    // play once automatically the first time the figure is seen
    if (U.attr(root, "auto", "oui") !== "non" && !U.reduceMotion() && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); if (k === 0) autoplay(); }
      }, { threshold: 0.6 });
      io.observe(svg);
    }
  });
})();
