/* =====================================================================
   Widget "contraintes-2d" — pull on the arrows of a square element
   ---------------------------------------------------------------------
   Usage in a .qmd page:
       ::: {.meca widget="contraintes-2d"}
       :::
   Options (attributes of the div):
       facette="oui"   adds the inclined cut (drag its normal n) and the
                       symbolic product T = σ · n
       mohr="oui"      adds the Mohr circle (needs facette="oui")
       etat="traction|compression|biaxial|pression|cisaillement"  initial state
       boutons="non"   hides the preset buttons

   Physics (2D, plane): faces ±x and ±y of a small square. The stress
   vector on the face of outward normal n is T = σ·n. Dragging the tip of
   the arrow on one face sets two components of σ; equilibrium of the
   square (forces and moments) updates the three other faces:
       T(−n) = −T(n)  and  σ_xy = σ_yx.
   Internally the components are numbers (to draw the arrows) but only
   symbols (σ_xx, 0, > 0, < 0) are ever shown.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  MW.register("contraintes-2d", function (root, opts, U) {
    const withFacet = U.yes(U.attr(root, "facette", "non"));
    const withMohr = withFacet && U.yes(U.attr(root, "mohr", "non"));
    const F = U.frame(root,
      withFacet ? MW.T("Vecteur contrainte sur une facette quelconque") : MW.T("Chargez le carré : tirez ou poussez les flèches"),
      withFacet ? MW.T("↔ Tirez les flèches vertes, puis tournez la normale <b style='color:var(--mw-n)'>n</b>")
                : MW.T("↔ Faites glisser l'extrémité des flèches vertes"));

    /* ---------------- state ---------------- */
    const MAXV = 1.25, SNAP = 0.1;
    const s = { xx: 0, yy: 0, xy: 0 };      // σ components (internal numbers, never shown)
    let theta = 1.2;                         // facet normal angle (rad)
    let focus = null;                        // highlighted face or cell
    let facetOn = withFacet;
    let showPrincipal = false;

    /* ---------------- drawing ---------------- */
    const W = 420, Hh = 400, cx = 215, cy = 195, H = 78, K = 52;
    const svg = F.svg(W, Hh);
    // axes
    const ax = U.s("g", {}, svg);
    U.arrow(ax, "", "var(--mw-ink)").set(30, 375, 78, 375, { head: 8 });
    U.arrow(ax, "", "var(--mw-ink)").set(30, 375, 30, 327, { head: 8 });
    U.svgText(ax, 86, 375, "x", { anchor: "start" });
    U.svgText(ax, 30, 316, "y");

    const gSq = U.s("g", {}, svg);
    const square = U.s("rect", { x: cx - H, y: cy - H, width: 2 * H, height: 2 * H, class: "body", rx: 2 }, gSq);
    const gPrin = U.s("g", { class: "principal" }, svg);
    const gFacet = U.s("g", {}, svg);
    const gArrows = U.s("g", {}, svg);

    // faces: outward normal n (physical, y up), centre on the square
    const faces = [
      { id: "+x", n: [1, 0], c: [cx + H, cy], col: 0, sign: 1, name: "+\\vec{e}_x" },
      { id: "-x", n: [-1, 0], c: [cx - H, cy], col: 0, sign: -1, name: "−\\vec{e}_x" },
      { id: "+y", n: [0, 1], c: [cx, cy - H], col: 1, sign: 1, name: "+\\vec{e}_y" },
      { id: "-y", n: [0, -1], c: [cx, cy + H], col: 1, sign: -1, name: "−\\vec{e}_y" }
    ];
    function traction(f) {           // T = σ·n (physical)
      return [s.xx * f.n[0] + s.xy * f.n[1], s.xy * f.n[0] + s.yy * f.n[1]];
    }
    faces.forEach(function (f) {
      // hover zone on the edge
      const half = H;
      const x1 = f.n[0] !== 0 ? f.c[0] : f.c[0] - half, x2 = f.n[0] !== 0 ? f.c[0] : f.c[0] + half;
      const y1 = f.n[1] !== 0 ? f.c[1] : f.c[1] - half, y2 = f.n[1] !== 0 ? f.c[1] : f.c[1] + half;
      f.edge = U.s("line", { x1: x1, y1: y1, x2: x2, y2: y2, class: "face" }, gSq);
      f.edge.addEventListener("pointerenter", function () { setFocus({ face: f }); });
      f.edge.addEventListener("pointerleave", function () { setFocus(null); });
      f.nArrow = U.arrow(gArrows, "", "var(--mw-n)");
      f.cN = U.arrow(gArrows, "thin", "var(--mw-pos)");
      f.cT = U.arrow(gArrows, "thin", "var(--mw-shear)");
      f.arrow = U.arrow(gArrows, "", "var(--mw-T)");
      f.label = U.svgText(gArrows, 0, 0, "T", { vec: true, color: "var(--mw-T)" });
      f.handle = U.handle(gArrows, "var(--mw-T)");
      U.drag(f.handle.g, svg, function (p) {
        if (facetOn) return;
        const T = [(p.x - f.c[0]) / K, -(p.y - f.c[1]) / K];
        if (f.n[0] !== 0) { s.xx = f.sign * T[0]; s.xy = f.sign * T[1]; }
        else { s.xy = f.sign * T[0]; s.yy = f.sign * T[1]; }
        clampSnap();
        render();
      }, function () { if (!facetOn) setFocus({ face: f, drag: true }); }, function () { setFocus(null); });
      f.handle.g.addEventListener("pointerenter", function () { if (!facetOn) setFocus({ face: f }); });
      f.handle.g.addEventListener("pointerleave", function () { if (focus && !focus.drag) setFocus(null); });
    });

    function clampSnap() {
      ["xx", "yy", "xy"].forEach(function (k) {
        let v = Math.max(-MAXV, Math.min(MAXV, s[k]));
        if (Math.abs(v) < SNAP) v = 0;
        s[k] = v;
      });
    }

    /* ---------- facet (cut through the centre, draggable normal) ---------- */
    const R = 62;
    const cutLine = U.s("line", { class: "axis" }, gFacet);
    cutLine.style.stroke = "var(--mw-n)"; cutLine.style.strokeWidth = 2.2;
    const hatch = U.s("path", { fill: "none" }, gFacet);
    hatch.style.stroke = "var(--mw-n)"; hatch.style.opacity = .5;
    const fT = U.arrow(gFacet, "", "var(--mw-T)");
    const fN = U.arrow(gFacet, "thin", "var(--mw-pos)");
    const fTau = U.arrow(gFacet, "thin", "var(--mw-shear)");
    // angle θ of the normal, measured from e_x (n = cos θ e_x + sin θ e_y)
    const thRef = U.s("line", { "stroke-width": 1.2, "stroke-dasharray": "4 3" }, gFacet); thRef.style.stroke = "var(--mw-n)";
    const thArc = U.s("path", { fill: "none", "stroke-width": 1.6 }, gFacet); thArc.style.stroke = "var(--mw-n)";
    const thLab = U.svgText(gFacet, 0, 0, "θ", { color: "var(--mw-n)", cls: "small" });
    const fn = U.arrow(gFacet, "", "var(--mw-n)");
    const fnLab = U.svgText(gFacet, 0, 0, "n", { vec: true, color: "var(--mw-n)" });
    const fTLab = U.svgText(gFacet, 0, 0, "T", { vec: true, color: "var(--mw-T)" });
    const nHandle = U.handle(gFacet, "var(--mw-n)");
    U.drag(nHandle.g, svg, function (p) {
      let th = Math.atan2(-(p.y - cy), p.x - cx);
      // snap to multiples of 45° (special facets)
      const k = Math.round(th / (Math.PI / 4));
      if (Math.abs(th - k * Math.PI / 4) < 0.07) th = k * Math.PI / 4;
      theta = th;
      render();
    });
    // principal directions (dashed)
    const pI = U.s("line", { class: "ref" }, gPrin), pII = U.s("line", { class: "ref" }, gPrin);
    pI.style.stroke = "var(--mw-T)"; pII.style.stroke = "var(--mw-T)";
    const pILab = U.svgText(gPrin, 0, 0, "E_I", { vec: true, cls: "small", color: "var(--mw-T)" });
    const pIILab = U.svgText(gPrin, 0, 0, "E_II", { vec: true, cls: "small", color: "var(--mw-T)" });

    /* ---------------- panel ---------------- */
    // in facet mode the σ matrix is part of the product T = σ · n (no label)
    const M = U.matrix(2, 2, withFacet ? { small: true } : { label: "\\tens{σ}" });
    const names = [["σ_xx", "σ_xy"], ["σ_yx", "σ_yy"]];
    const keys = [["xx", "xy"], ["xy", "yy"]];
    M.cells.forEach(function (row, i) {
      row.forEach(function (c, j) {
        c.classList.add("clickable");
        c.addEventListener("pointerenter", function () { setFocus({ cell: [i, j] }); });
        c.addEventListener("pointerleave", function () { setFocus(null); });
        c.addEventListener("click", function () { explainCell(i, j); });
      });
    });
    // facet product T = σ · n, built once (its cells are updated in renderFacet)
    const prod = U.h("div", { class: "mw-eq" });
    const eqT = U.h("div", { class: "mw-lines" });
    const Nv = U.column(2), Tv = U.column(2);
    const preN = U.h("span", { class: "mw-op" }), preT = U.h("span", { class: "mw-op" });
    Nv.cells.forEach(function (r) { r[0].style.color = "var(--mw-n)"; r[0].style.minWidth = "2.6em"; });
    Tv.cells.forEach(function (r) { r[0].style.background = "transparent"; r[0].style.minWidth = "4.6em"; });
    if (withFacet) {
      prod.appendChild(U.h("span", { class: "mw-matlabel", html: U.fm("\\vec{T}") + " =" }));
      prod.appendChild(M.el);
      prod.appendChild(preN);
      prod.appendChild(Nv.el);
      prod.appendChild(preT);
      prod.appendChild(Tv.el);
      F.panel.appendChild(prod);
    } else F.panel.appendChild(M.el);
    const legend = U.h("div", { class: "mw-legend", html:
      MW.T("<span style='--c:var(--mw-pos)'>traction (&gt; 0)</span><span style='--c:var(--mw-neg)'>compression (&lt; 0)</span><span style='--c:var(--mw-shear)'>cisaillement</span>") });
    F.panel.appendChild(legend);
    if (withFacet) {
      F.panel.appendChild(eqT);
      F.body.style.alignItems = "flex-start";
    }
    const status = F.status();
    const toast = F.toast();

    // Mohr circle
    let mohr = null;
    if (withMohr) {
      const box = U.h("div", { style: "width:100%; max-width:360px; margin: .4rem auto 0" });
      F.draw.appendChild(box);
      const msvg = U.s("svg", { viewBox: "0 0 360 210", role: "img" }, box);
      U.arrow(msvg, "", "var(--mw-ink)").set(10, 105, 350, 105, { head: 8 });
      mohr = { svg: msvg, vaxis: U.arrow(msvg, "", "var(--mw-ink)") };
      U.svgText(msvg, 343, 122, "σ_n", { cls: "small" });
      mohr.tauLab = U.svgText(msvg, 0, 14, "τ", { cls: "small" });
      mohr.zero = U.svgText(msvg, 0, 118, "0", { cls: "small" });
      mohr.circle = U.s("circle", { fill: "none", "stroke-width": 2 }, msvg); mohr.circle.style.stroke = "var(--mw-ink)";
      mohr.radius = U.s("line", { "stroke-width": 1.2, "stroke-dasharray": "4 3" }, msvg); mohr.radius.style.stroke = "var(--mw-muted)";
      mohr.lI = U.svgText(msvg, 0, 120, "σ_I", { cls: "small", color: "var(--mw-T)" });
      mohr.lII = U.svgText(msvg, 0, 120, "σ_II", { cls: "small", color: "var(--mw-T)" });
      mohr.mI = U.s("circle", { r: 3.5 }, msvg); mohr.mI.style.fill = "var(--mw-T)";
      mohr.mII = U.s("circle", { r: 3.5 }, msvg); mohr.mII.style.fill = "var(--mw-T)";
      mohr.pt = U.s("circle", { r: 6.5, "stroke-width": 2 }, msvg); mohr.pt.style.fill = "var(--mw-n)"; mohr.pt.style.stroke = "var(--mw-bg)";
      mohr.cap = U.h("div", { class: "mw-hint", style: "text-align:center", html: MW.T("Cercle de Mohr : chaque position de la facette donne un point (σ<sub>n</sub>, τ). Quand la normale tourne de θ, le point tourne de 2θ, en sens inverse.") });
      box.appendChild(mohr.cap);
    }

    /* ---------------- buttons ---------------- */
    const presets = {
      traction: { label: MW.T("Traction selon x"), v: { xx: 1, yy: 0, xy: 0 } },
      compression: { label: MW.T("Compression selon x"), v: { xx: -1, yy: 0, xy: 0 } },
      biaxial: { label: MW.T("Biaxial"), v: { xx: 0.9, yy: 0.9, xy: 0 } },
      pression: { label: MW.T("Pression p"), v: { xx: -0.8, yy: -0.8, xy: 0 } },
      cisaillement: { label: MW.T("Cisaillement"), v: { xx: 0, yy: 0, xy: 0.8 } },
      general: { label: MW.T("Quelconque"), v: { xx: 0.9, yy: -0.3, xy: 0.45 } }
    };
    let anim = null;
    function goTo(v) {
      if (anim) anim.cancel();
      const a = { xx: s.xx, yy: s.yy, xy: s.xy };
      anim = U.tween(U.reduceMotion() ? 1 : 650, function (t) {
        s.xx = a.xx + (v.xx - a.xx) * t; s.yy = a.yy + (v.yy - a.yy) * t; s.xy = a.xy + (v.xy - a.xy) * t;
        render(t < 1);
      }, function () { s.xx = v.xx; s.yy = v.yy; s.xy = v.xy; render(); });
    }
    if (!(U.attr(root, "boutons", "oui") === "non")) {
      const list = Object.keys(presets).map(function (k) {
        return { label: presets[k].label, click: function () { goTo(presets[k].v); } };
      });
      list.push({ label: MW.T("↺ Zéro"), click: function () { goTo({ xx: 0, yy: 0, xy: 0 }); } });
      F.buttons(F.foot, list);
    }
    if (withFacet) {
      F.buttons(F.foot, [
        { label: MW.T("Directions principales"), title: MW.T("Tourne la facette jusqu'à une direction où τ = 0"), click: function (b) {
          showPrincipal = true;
          const tp = principalAngle();
          let target = tp;
          // choose the closest representative
          while (target - theta > Math.PI / 2) target -= Math.PI;
          while (theta - target > Math.PI / 2) target += Math.PI;
          const a = theta;
          U.tween(U.reduceMotion() ? 1 : 900, function (t) { theta = a + (target - a) * t; render(); });
        } },
        { label: MW.T("▶ Faire tourner la facette"), click: function () {
          const a = theta;
          U.tween(U.reduceMotion() ? 1 : 4000, function (t) { theta = a + Math.PI * t; render(); });
        } }
      ]);
    }

    /* ---------------- symbolic helpers ---------------- */
    function isZ(v) { return Math.abs(v) < 1e-9; }
    function principalAngle() { return 0.5 * Math.atan2(2 * s.xy, s.xx - s.yy); }
    // components of n as symbols
    function nSym() {
      const c = Math.cos(theta), sn = Math.sin(theta);
      const k = Math.round(theta / (Math.PI / 4));
      const snapped = Math.abs(theta - k * Math.PI / 4) < 1e-6;
      if (!snapped) return { general: true, c: c, s: sn, pre: "", comp: ["cos θ", "sin θ"] };
      const r = function (v) { return Math.round(v * Math.SQRT2 * 1e6) / 1e6; };
      const diag = Math.abs(Math.abs(c) - Math.SQRT1_2) < 1e-6;
      if (diag) return { general: false, c: c, s: sn, pre: "\\frac{1}{\\sqrt{2}}", vals: [Math.sign(c), Math.sign(sn)] };
      return { general: false, c: Math.round(c), s: Math.round(sn), pre: "", vals: [Math.round(c), Math.round(sn)] };
    }
    function joinTerms(terms) {
      if (!terms.length) return "0";
      let out = "";
      terms.forEach(function (t, i) {
        const neg = t.neg;
        if (i === 0) out += (neg ? "−" : "") + t.txt;
        else out += (neg ? " − " : " + ") + t.txt;
      });
      return out;
    }
    // T components symbolically
    function tractionSym(N) {
      const sig = [[s.xx, s.xy], [s.xy, s.yy]];
      const rows = [];
      for (let i = 0; i < 2; i++) {
        const terms = [];
        for (let j = 0; j < 2; j++) {
          if (isZ(sig[i][j])) continue;
          if (N.general) terms.push({ neg: false, txt: names[i][j] + " " + N.comp[j] });
          else {
            const f = N.vals[j];
            if (f === 0) continue;
            terms.push({ neg: f < 0, txt: names[i][j] });
          }
        }
        rows.push(joinTerms(terms));
      }
      return rows;
    }
    function coefTxt(v) {               // v ∈ {±1, ±2, ±1/2}
      const a = Math.abs(v), sg = v < 0;
      let t = a === 1 ? "" : (Math.abs(a - 0.5) < 1e-9 ? "½ " : (Math.abs(a - 2) < 1e-9 ? "2 " : a.toFixed(2) + " "));
      return { neg: sg, txt: t };
    }
    // σ_n and τ, grouped by symbol (σ_yy is renamed σ_xx when both are equal)
    function normalShearSym(N) {
      const same = !isZ(s.xx) && Math.abs(s.xx - s.yy) < 1e-6;
      const sy = same ? "σ_xx" : "σ_yy";
      // polynomial coefficients in (c², cs, s²) for each symbol
      const groups = {};
      function add(sym, val, p) { if (isZ(val)) return; groups[sym] = groups[sym] || [0, 0, 0]; for (let k = 0; k < 3; k++) groups[sym][k] += p[k]; }
      const sn = {}, tau = {};
      // σ_n = xx c² + 2xy cs + yy s²
      add.call(null, "σ_xx", s.xx, [1, 0, 0]); add("σ_xy", s.xy, [0, 2, 0]); add(sy, s.yy, [0, 0, 1]);
      Object.assign(sn, groups); for (const k in groups) delete groups[k];
      // τ = (yy − xx) cs + xy (c² − s²)
      add("σ_xx", s.xx, [0, -1, 0]); add("σ_xy", s.xy, [1, 0, -1]); add(sy, s.yy, [0, 1, 0]);
      Object.assign(tau, groups);
      function fmt(g) {
        const terms = [];
        Object.keys(g).forEach(function (sym) {
          const p = g[sym];
          if (N.general) {
            if (isZ(p[0]) && isZ(p[1]) && isZ(p[2])) return;
            if (!isZ(p[0]) && Math.abs(p[0] - p[2]) < 1e-9 && isZ(p[1])) {   // a(c² + s²) = a
              const ct = coefTxt(p[0]); terms.push({ neg: ct.neg, txt: ct.txt + sym }); return;
            }
            const parts = [];
            const trig = ["cos²θ", "sin θ cos θ", "sin²θ"];
            for (let k = 0; k < 3; k++) if (!isZ(p[k])) {
              const ct = coefTxt(p[k]); parts.push({ neg: ct.neg, coef: ct.txt, trig: trig[k] });
            }
            if (parts.length === 1) terms.push({ neg: parts[0].neg, txt: parts[0].coef + sym + " " + parts[0].trig });
            else terms.push({ neg: false, txt: sym + " (" + joinTerms(parts.map(function (q) { return { neg: q.neg, txt: q.coef + q.trig }; })) + ")" });
          } else {
            const v = p[0] * N.c * N.c + p[1] * N.c * N.s + p[2] * N.s * N.s;
            if (Math.abs(v) < 1e-9) return;
            const ct = coefTxt(Math.round(v * 2) / 2);
            terms.push({ neg: ct.neg, txt: ct.txt + sym });
          }
        });
        return joinTerms(terms);
      }
      return { sn: fmt(sn), tau: fmt(tau), same: same };
    }

    /* ---------------- focus / explanations ---------------- */
    function setFocus(f) { focus = f; render(true); }
    function explainCell(i, j) {
      const nm = names[i][j], ax = ["x", "y"];
      const v = s[keys[i][j]];
      let txt;
      if (i === j) txt = "<b>" + U.fm(nm) + MW.T("</b> : contrainte <b>normale</b> sur les facettes de normale ") + U.fm("±\\vec{e}_" + ax[j]) +
        (isZ(v) ? MW.T(" — nulle pour l'instant.") : (v > 0 ? MW.T(" — ici <b style='color:var(--mw-pos)'>traction</b> (&gt; 0).") : MW.T(" — ici <b style='color:var(--mw-neg)'>compression</b> (&lt; 0).")));
      else txt = "<b>" + U.fm(nm) + MW.T("</b> : contrainte <b>tangentielle</b> (cisaillement) selon ") + U.fm("\\vec{e}_" + ax[i]) +
        MW.T(" sur les facettes de normale ") + U.fm("±\\vec{e}_" + ax[j]) + MW.T(". Par équilibre des moments, ") + U.fm("σ_xy = σ_yx") + ".";
      status.innerHTML = txt;
      M.pulse(i, j); if (i !== j) M.pulse(j, i);
    }

    function classify() {
      const z = function (k) { return isZ(s[k]); };
      if (z("xx") && z("yy") && z("xy")) return MW.T("Aucun effort : ") + U.fm("\\tens{σ} = 0") + MW.T(". Tirez sur une flèche verte.");
      if (z("xy")) {
        if (z("yy")) return s.xx > 0 ? MW.T("<b>Traction simple</b> selon x") : MW.T("<b>Compression simple</b> selon x");
        if (z("xx")) return s.yy > 0 ? MW.T("<b>Traction simple</b> selon y") : MW.T("<b>Compression simple</b> selon y");
        if (Math.abs(s.xx - s.yy) < 1e-6) return s.xx > 0 ? MW.T("<b>Traction équibiaxiale</b> : ") + U.fm("σ_xx = σ_yy") : MW.T("<b>Pression</b> (compression égale dans toutes les directions) : ") + U.fm("σ_xx = σ_yy = −p");
        return MW.T("<b>Chargement biaxial</b> : pas de cisaillement sur les faces ±x et ±y");
      }
      if (z("xx") && z("yy")) return MW.T("<b>Cisaillement pur</b> : seuls ") + U.fm("σ_xy = σ_yx") + MW.T(" sont non nuls");
      return MW.T("<b>Chargement combiné</b> : contraintes normales et de cisaillement");
    }

    /* ---------------- render ---------------- */
    let lastXY = 0, lastZero = { xx: true, yy: true, xy: true }, toldSym = false;
    function cellState(k, v) {
      if (isZ(v)) return { html: "0", state: "zero", badge: "" };
      return { state: k === "xy" ? "shear" : (v > 0 ? "pos" : "neg"), badge: U.signBadge(v) };
    }
    function render(quiet) {
      // ---- matrix
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const k = keys[i][j], v = s[k], st = cellState(k, v);
        M.set(i, j, { html: isZ(v) ? "0" : U.fm(names[i][j]), state: st.state, badge: st.badge, quiet: false });
        const c = M.cell(i, j);
        c.classList.toggle("focus", !!(focus && focus.cell && focus.cell[0] === i && focus.cell[1] === j));
        const inCol = focus && focus.face && !facetOn && j === focus.face.col;
        c.classList.toggle("ring", !!inCol);
      }
      // symmetry message
      if (!isZ(s.xy) && lastZero.xy && !toldSym) {
        toldSym = true;
        M.pulse(0, 1); M.pulse(1, 0);
        toast(MW.T("Équilibre des moments : un cisaillement sur les faces ±x impose <b>le même</b> sur les faces ±y → ") + U.fm("σ_xy = σ_yx") + MW.T(" (σ symétrique)."), 6000);
      }
      ["xx", "yy", "xy"].forEach(function (k) { lastZero[k] = isZ(s[k]); });

      // ---- face arrows
      faces.forEach(function (f) {
        const T = traction(f);
        const tx = f.c[0] + T[0] * K, ty = f.c[1] - T[1] * K;
        f.arrow.set(f.c[0], f.c[1], tx, ty);
        f.handle.at(tx, ty);
        const mag = Math.hypot(T[0], T[1]);
        U.moveSvgText(f.label, tx + (T[0] * K) / Math.max(mag * K, 1) * 14 + f.n[0] * 6, ty - (T[1] * K) / Math.max(mag * K, 1) * 14 - f.n[1] * 6);
        f.label.style.display = mag > 0.15 && !facetOn ? "" : "none";
        if (f.label._vec) f.label._vec.style.display = f.label.style.display;
        f.arrow.g.style.opacity = facetOn ? 0.25 : 1;
        f.handle.g.style.display = facetOn ? "none" : "";
        // components when focused
        const showComp = !facetOn && focus && ((focus.face === f) ||
          (focus.cell && (f.col === focus.cell[1])));
        if (showComp) {
          const Tn = T[0] * f.n[0] + T[1] * f.n[1];
          const nx = f.n[0] * Tn, ny = f.n[1] * Tn, tx2 = T[0] - nx, ty2 = T[1] - ny;
          const showN = !focus.cell || focus.cell[0] === focus.cell[1];
          const showT = !focus.cell || focus.cell[0] !== focus.cell[1];
          f.cN.color(Tn >= 0 ? "var(--mw-pos)" : "var(--mw-neg)").set(f.c[0], f.c[1], f.c[0] + nx * K, f.c[1] - ny * K).show(showN && Math.abs(Tn) > 1e-6);
          f.cT.set(f.c[0] + nx * K * 0, f.c[1], f.c[0] + tx2 * K, f.c[1] - ty2 * K).show(showT && Math.hypot(tx2, ty2) > 1e-6);
          f.nArrow.set(f.c[0], f.c[1], f.c[0] + f.n[0] * 26, f.c[1] - f.n[1] * 26, { head: 7 }).show(!!focus.face);
        } else { f.cN.hide(); f.cT.hide(); f.nArrow.hide(); }
        f.arrow.g.classList.toggle("glow", !!showComp);
      });

      // ---- status line
      if (!focus || !focus.cell) {
        if (focus && focus.face && !facetOn) {
          const f = focus.face, ax = f.n[0] !== 0 ? "x" : "y";
          const comp = ax === "x" ? "(" + U.fm("σ_xx") + ", " + U.fm("σ_yx") + ")" : "(" + U.fm("σ_xy") + ", " + U.fm("σ_yy") + ")";
          status.innerHTML = MW.T("Face de normale ") + U.fm("\\vec{n} = " + f.name) + " : " + U.fm("\\vec{T} = \\tens{σ}·\\vec{n}") +
            (f.sign > 0 ? " = " + comp + MW.T(" → c'est la <b>") + (ax === "x" ? MW.T("1<sup>re</sup>") : MW.T("2<sup>e</sup>")) + MW.T(" colonne</b> de σ.")
                        : " = −" + comp + MW.T(" : opposé de la face d'en face (équilibre)."));
        } else if (!facetOn) status.innerHTML = classify();
      }

      // ---- facet
      gFacet.style.display = facetOn ? "" : "none";
      gPrin.style.display = facetOn && showPrincipal ? "" : "none";
      if (facetOn) renderFacet();
    }

    function renderFacet() {
      const c = Math.cos(theta), sn = Math.sin(theta);
      const t = [-sn, c];
      const L = H * 1.25;
      cutLine.setAttribute("x1", cx - t[0] * L); cutLine.setAttribute("y1", cy + t[1] * L);
      cutLine.setAttribute("x2", cx + t[0] * L); cutLine.setAttribute("y2", cy - t[1] * L);
      // small hatching on the removed side
      let d = "";
      for (let k = -4; k <= 4; k++) {
        const px = cx + t[0] * k * 14, py = cy - t[1] * k * 14;
        d += "M" + px + "," + py + " l" + (-c * 8 + t[0] * 5) + "," + (sn * 8 - t[1] * 5);
      }
      hatch.setAttribute("d", d);
      fn.set(cx, cy, cx + c * R, cy - sn * R, { head: 9 });
      {
        const rA = 24, th = Math.atan2(sn, c);   // θ ∈ (−π, π]: always the short arc
        thRef.setAttribute("x1", cx); thRef.setAttribute("y1", cy); thRef.setAttribute("x2", cx + R * 0.9); thRef.setAttribute("y2", cy);
        const sweep = th >= 0 ? 0 : 1;   // counter-clockwise on the screen for θ > 0
        thArc.setAttribute("d", "M" + (cx + rA) + "," + cy + " A" + rA + "," + rA + " 0 0 " + sweep + " " + (cx + rA * c) + "," + (cy - rA * sn));
        U.moveSvgText(thLab, cx + (rA + 11) * Math.cos(th / 2), cy - (rA + 11) * Math.sin(th / 2));
        const show = Math.abs(th) > 0.12 ? "" : "none"; thArc.style.display = show; thLab.style.display = show;
      }
      nHandle.at(cx + c * R, cy - sn * R);
      const T = [s.xx * c + s.xy * sn, s.xy * c + s.yy * sn];
      const Tn = T[0] * c + T[1] * sn, Tt = T[0] * t[0] + T[1] * t[1];
      fT.set(cx, cy, cx + T[0] * K, cy - T[1] * K);
      fN.color(Tn >= 0 ? "var(--mw-pos)" : "var(--mw-neg)").set(cx, cy, cx + c * Tn * K, cy - sn * Tn * K).show(Math.abs(Tn) > 1e-3);
      fTau.set(cx + c * Tn * K, cy - sn * Tn * K, cx + T[0] * K, cy - T[1] * K).show(Math.abs(Tt) > 1e-3);
      const mag = Math.hypot(T[0], T[1]);
      let pn = [cx + c * (R + 16), cy - sn * (R + 16)], pT = [cx + T[0] * K + (mag > 0 ? T[0] / mag * 14 : 0), cy - T[1] * K - (mag > 0 ? T[1] / mag * 14 : 0) - 4];
      if (mag > 0.12) { const r = U.spreadLabels(pn, pT, [c, -sn], 26); pn = r[0]; pT = r[1]; }
      U.moveSvgText(fnLab, pn[0], pn[1]); U.moveSvgText(fTLab, pT[0], pT[1]);
      fTLab.style.display = mag > 0.12 ? "" : "none"; if (fTLab._vec) fTLab._vec.style.display = fTLab.style.display;

      // principal directions
      const tp = principalAngle();
      [[pI, pILab, tp], [pII, pIILab, tp + Math.PI / 2]].forEach(function (o) {
        const a = o[2];
        o[0].setAttribute("x1", cx - Math.cos(a) * H * 1.5); o[0].setAttribute("y1", cy + Math.sin(a) * H * 1.5);
        o[0].setAttribute("x2", cx + Math.cos(a) * H * 1.5); o[0].setAttribute("y2", cy - Math.sin(a) * H * 1.5);
        // along x or y, the label would sit on the load arrow: beside it
        const ca = Math.cos(a), sa = Math.sin(a), off = Math.min(Math.abs(ca), Math.abs(sa)) < 0.08 ? 15 : 0;
        U.moveSvgText(o[1], cx + ca * H * 1.62 - Math.abs(sa) * off, cy - sa * H * 1.62 - Math.abs(ca) * off);
      });

      // symbolic product
      const N = nSym();
      const Tsym = tractionSym(N);
      const nTxt = N.general ? N.comp : N.vals.map(function (v) { return v === 0 ? "0" : (v < 0 ? "−1" : "1"); });
      preN.innerHTML = "·" + (N.pre ? " " + U.fm(N.pre) : "");
      preT.innerHTML = "=" + (N.pre ? " " + U.fm(N.pre) : "");
      for (let i = 0; i < 2; i++) {
        Nv.set(i, 0, { html: U.fm(nTxt[i]), state: "on", quiet: true });
        Tv.set(i, 0, { html: U.fm(Tsym[i]), state: Tsym[i] === "0" ? "zero" : "on", quiet: true });
        Tv.cell(i, 0).style.color = Tsym[i] === "0" ? "" : "var(--mw-T)";
      }

      const ns = normalShearSym(N);
      const nName = N.general ? "\\vec{n} = cos θ \\vec{e}_x + sin θ \\vec{e}_y"
        : (N.pre ? "\\vec{n} = \\frac{1}{\\sqrt{2}}(" + (N.vals[0] < 0 ? "−" : "") + "\\vec{e}_x " + (N.vals[1] < 0 ? "−" : "+") + " \\vec{e}_y)"
                 : "\\vec{n} = " + (N.vals[0] ? (N.vals[0] < 0 ? "−" : "") + "\\vec{e}_x" : (N.vals[1] < 0 ? "−" : "") + "\\vec{e}_y"));
      eqT.innerHTML =
        "<div>" + U.fm(nName) + "</div>" +
        "<div><span style='color:var(--mw-pos)'>" + U.fm("σ_n = \\vec{n}·\\vec{T}") + "</span> = " + U.fm(ns.sn) + "</div>" +
        "<div><span style='color:var(--mw-shear)'>" + U.fm("τ = \\vec{t}·\\vec{T}") + "</span> = " + U.fm(ns.tau) + "</div>" +
        (ns.same ? MW.T("<div class='mw-hint'>(ici ") + U.fm("σ_yy = σ_xx") + ")</div>" : "");

      const allZero = isZ(s.xx) && isZ(s.yy) && isZ(s.xy);
      const iso = Math.abs(s.xx - s.yy) < 1e-6 && isZ(s.xy);
      const tau0 = Math.abs(Tt) < 1e-3;
      if (allZero) status.innerHTML = MW.T("Chargez d'abord le carré (boutons ci-dessous), puis tournez la normale ") + U.fm("\\vec{n}") + ".";
      else if (iso) status.innerHTML = MW.T("Ici ") + U.fm("σ_I = σ_II") + MW.T(" : <b>toutes</b> les directions sont principales, il n'y a jamais de cisaillement.");
      else if (tau0) status.innerHTML = MW.T("<b style='color:var(--mw-T)'>Direction principale !</b> Sur cette facette ") + U.fm("\\vec{T}") + MW.T(" est purement normal (τ = 0).");
      else status.innerHTML = MW.T("En tournant la facette, la part <b style='color:var(--mw-pos)'>normale</b> et la part de <b style='color:var(--mw-shear)'>cisaillement</b> changent, alors que ") + U.fm("\\tens{σ}") + MW.T(" ne change pas.");

      // Mohr
      if (mohr) {
        const cen = (s.xx + s.yy) / 2, Rm = Math.hypot((s.xx - s.yy) / 2, s.xy);
        const sI = cen + Rm, sII = cen - Rm;
        const span = Math.max(Math.abs(sI), Math.abs(sII), Rm, 0.4);
        const sc = 150 / span, ox = 180 - cen * sc * 0.6, oy = 105;
        const X = function (v) { return ox + v * sc * 0.6 * 1.0; };
        const sc2 = sc * 0.6;
        const zx = X(0);
        mohr.vaxis.set(zx, 200, zx, 8, { head: 8 });
        U.moveSvgText(mohr.tauLab, zx + 12, 14);
        mohr.circle.setAttribute("cx", X(cen)); mohr.circle.setAttribute("cy", oy); mohr.circle.setAttribute("r", Math.max(Rm * sc2, 0.01));
        mohr.circle.style.display = allZero ? "none" : "";
        const pxp = X(Tn), pyp = oy - Tt * sc2;
        mohr.pt.setAttribute("cx", pxp); mohr.pt.setAttribute("cy", pyp);
        mohr.radius.setAttribute("x1", X(cen)); mohr.radius.setAttribute("y1", oy); mohr.radius.setAttribute("x2", pxp); mohr.radius.setAttribute("y2", pyp);
        mohr.mI.setAttribute("cx", X(sI)); mohr.mI.setAttribute("cy", oy);
        mohr.mII.setAttribute("cx", X(sII)); mohr.mII.setAttribute("cy", oy);
        const close = Math.abs(sI - sII) * sc2 < 26;
        U.moveSvgText(mohr.lI, X(sI) + (close ? 12 : 0), oy + 16);
        U.moveSvgText(mohr.lII, X(sII) - (close ? 14 : 0), oy + 16);
        // a principal stress close to 0: the « 0 » goes above the axis, clear of its label
        const near0 = !allZero && [X(sI) + (close ? 12 : 0), X(sII) - (close ? 14 : 0)].some(function (x) { return Math.abs(x - zx + 8) < 20; });
        U.moveSvgText(mohr.zero, zx - 9, near0 ? oy - 13 : 118);
        [mohr.lI, mohr.lII, mohr.mI, mohr.mII].forEach(function (e) { e.style.display = allZero ? "none" : ""; });
        mohr.pt.style.stroke = tau0 && !allZero ? "var(--mw-T)" : "var(--mw-bg)";
      }
    }

    /* ---------------- facet switch ---------------- */
    if (withFacet) {
      const sw = U.h("label", { class: "mw-switch" });
      const cb = U.h("input", { type: "checkbox" }); cb.checked = true;
      sw.appendChild(cb); sw.appendChild(document.createTextNode(MW.T(" Afficher la facette inclinée (décocher pour charger le carré)")));
      cb.addEventListener("change", function () { facetOn = cb.checked; render(); });
      F.foot.insertBefore(U.h("div", { class: "mw-row", style: "margin-bottom:.4rem" }, sw), F.foot.firstChild);
    }

    /* ---------------- init ---------------- */
    const init = presets[U.attr(root, "etat", withFacet ? "general" : "")];
    if (init) { s.xx = init.v.xx; s.yy = init.v.yy; s.xy = init.v.xy; lastZero = { xx: isZ(s.xx), yy: isZ(s.yy), xy: isZ(s.xy) }; toldSym = !isZ(s.xy); }
    render();
    if (!withFacet) faces[0].handle.ring();
    else nHandle.ring();
  });
})();
