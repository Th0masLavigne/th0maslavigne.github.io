/* =====================================================================
   Widget "essais" — classical tests: boundary conditions, σ and the
   analytical displacement field
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="essais"}
       :::
       ::: {.meca widget="essais" essai="biaxial"}
       :::
   Choose a test (traction, biaxial, cisaillement, flexion). The sample is
   drawn with its boundary conditions: hatched supports (imposed
   displacement), green arrows (imposed force — drag them!) and free
   edges (T = 0).
   When the force changes, the sample takes the shape given by the
   analytical solution (linear isotropic elasticity; Euler–Bernoulli for
   bending). The reference configuration stays behind as a dashed wire
   frame; orange arrows show the displacement u of a few material points
   (small circle = initial position), chosen per test so that arrows
   never overlap.
   Displacements are exaggerated; no number is ever displayed.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;
  const NU = 0.3;            // Poisson's ratio used for the drawing only

  MW.register("essais", function (root, opts, U) {
    const F = U.frame(root, MW.T("Essais classiques : conditions aux limites, contraintes et déplacements"),
      MW.T("↔ Tirez ou poussez les flèches vertes (forces imposées)"));
    const W = 440, Hh = 330;
    const svg = F.svg(W, Hh);
    const gRef = U.s("g", {}, svg);       // reference configuration (wire frame)
    const gMap = U.s("g", {}, svg);       // colour map of a stress component (option)
    const gDef = U.s("g", {}, svg);       // deformed body + grid
    const gU = U.s("g", {}, svg);         // displacement arrows
    const gDeco = U.s("g", {}, svg);      // supports, labels, forces
    const M = U.matrix(2, 2, { label: "\\tens{σ}" });
    const bcBox = U.h("div", { style: "font-size:.9rem; line-height:1.6; width:100%" });
    const uBox = U.h("div", { class: "mw-lines", style: "font-size:.95rem" });
    F.panel.appendChild(bcBox);
    F.panel.appendChild(M.el);
    F.panel.appendChild(uBox);
    // the comment and the legend go under the drawing: in the panel, the long comments (shear, bending)
    // did not fit in the slides and ran over the legend
    const status = F.status(F.draw);
    const legend = U.h("div", { class: "mw-legend", html:
      MW.T("<span style='--c:var(--mw-muted)'>configuration de référence (pointillés)</span><span style='--c:var(--mw-u)'>déplacement ") + U.fm("\\vec{u}") + MW.T(" de quelques points (○ : position initiale)</span>") });
    F.draw.appendChild(legend);
    // colour map: which component is painted on the sample
    let mapField = U.attr(root, "carte", "aucune");
    const mapRow = U.h("div", { class: "mw-map-sel" }, [U.h("span", { class: "pg-rowlab", text: MW.T("Carte de couleur :", "Colour map:") })]);
    const MAPS = [["aucune", MW.T("aucune", "none")], ["sxx", U.fm("σ_xx")], ["syy", U.fm("σ_yy")], ["sxy", U.fm("σ_xy")], ["vm", U.fm("σ_VM")]];
    MAPS.forEach(function (m) {
      const b = U.h("button", { class: "mw-btn cm-fbtn", type: "button", html: m[1] });
      b.dataset.k = m[0];
      b.addEventListener("click", function () { mapField = m[0]; update(); });
      mapRow.appendChild(b);
    });
    const mapBar = U.h("div", { class: "cm-barwrap" }, [U.h("div", { class: "cm-bar" }), U.h("div", { class: "cm-barlab" })]);
    F.panel.appendChild(mapRow);
    F.panel.appendChild(mapBar);

    let test = U.attr(root, "essai", "traction");
    const v = { a: 0.8, b: 0.6 };     // signed magnitudes of the dragged forces

    /* ---------- helpers ---------- */
    const wall = function (x, y, w, h) { return U.s("rect", { x: x, y: y, width: w, height: h, class: "wall" }, gDeco); };
    const roller = function (x, y) {
      const p = U.s("path", { d: "M" + x + "," + y + " l -10,16 l 20,0 z", "stroke-width": 1.5 }, gDeco);
      p.style.fill = "var(--mw-bg)"; p.style.stroke = "var(--mw-ink)";
      wall(x - 16, y + 16, 32, 7);
    };
    const label = function (x, y, txt, anchor) { return U.svgText(gDeco, x, y, txt, { cls: "ui", anchor: anchor || "middle" }); };
    const cell = function (i, j, val, kind, name) {
      if (Math.abs(val) < 1e-9) M.set(i, j, { html: "0", state: "zero", badge: "" });
      else M.set(i, j, { html: U.fm(name), state: kind === "s" ? "shear" : (val > 0 ? "pos" : "neg"), badge: U.signBadge(val) });
    };
    const li = function (where, what, kind) {
      const col = kind === "u" ? "var(--mw-u)" : (kind === "T" ? "var(--mw-T)" : "var(--mw-muted)");
      return "<div><span class='mw-pill' style='color:" + col + "'>" + (kind === "u" ? MW.T("déplacement imposé") : (kind === "T" ? MW.T("force imposée") : MW.T("bord libre"))) + "</span> " + where + " : " + what + "</div>";
    };

    /* ---------- the sample: reference wire frame, deformed shape, u arrows ---------- */
    let geo = null;          // {x, y, w, h, nx, ny, field(x,y) → [dx,dy]}
    function sampleEdge(p, q, n) { const out = []; for (let k = 0; k <= n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); return out; }
    function buildSample(g) {
      geo = g;
      gRef.innerHTML = ""; gDef.innerHTML = ""; gU.innerHTML = "";
      // reference: dashed outline and grid
      U.s("rect", { x: g.x, y: g.y, width: g.w, height: g.h, class: "ref" }, gRef);
      for (let i = 1; i < g.nx; i++) U.s("line", { x1: g.x + g.w * i / g.nx, y1: g.y, x2: g.x + g.w * i / g.nx, y2: g.y + g.h, class: "ref", opacity: 0.5 }, gRef);
      for (let j = 1; j < g.ny; j++) U.s("line", { x1: g.x, y1: g.y + g.h * j / g.ny, x2: g.x + g.w, y2: g.y + g.h * j / g.ny, class: "ref", opacity: 0.5 }, gRef);
      // deformed body and grid (paths updated in renderField)
      g.bodyEl = U.s("path", { class: "body" }, gDef);
      g.lines = [];
      for (let i = 1; i < g.nx; i++) g.lines.push(sampleEdge([g.x + g.w * i / g.nx, g.y], [g.x + g.w * i / g.nx, g.y + g.h], 16));
      for (let j = 1; j < g.ny; j++) g.lines.push(sampleEdge([g.x, g.y + g.h * j / g.ny], [g.x + g.w, g.y + g.h * j / g.ny], 32));
      g.lineEls = g.lines.map(function () { const l = U.s("path", { fill: "none", "stroke-width": 1 }, gDef); l.style.stroke = "var(--mw-ink)"; l.style.opacity = 0.35; return l; });
      const c = [[g.x, g.y], [g.x + g.w, g.y], [g.x + g.w, g.y + g.h], [g.x, g.y + g.h]];
      g.border = [].concat(sampleEdge(c[0], c[1], 32), sampleEdge(c[1], c[2], 16), sampleEdge(c[2], c[3], 32), sampleEdge(c[3], c[0], 16));
      // displacement u of a few material points (marks = fractions of w, h)
      g.nodes = []; g.uEls = [];
      g.marks.forEach(function (m) {
        const p = [g.x + g.w * m[0], g.y + g.h * m[1]];
        g.nodes.push(p);
        const halo = U.arrow(gU, "", "var(--mw-bg)");          // light outline: readable over the grid
        halo.line.style.strokeWidth = 6.5; halo.head.style.stroke = "var(--mw-bg)";
        halo.head.style.strokeWidth = 3.5; halo.head.style.strokeLinejoin = "round";
        const ar = U.arrow(gU, "", "var(--mw-u)");
        ar.line.style.strokeWidth = 2.8;
        const dot = U.s("circle", { cx: p[0], cy: p[1], r: 3.6, "stroke-width": 1.8 }, gU);
        dot.style.fill = "var(--mw-bg)"; dot.style.stroke = "var(--mw-u)";
        g.uEls.push({ halo: halo, ar: ar, dot: dot });
      });
      g.uLab = U.svgText(gU, 0, 0, "u", { vec: true, color: "var(--mw-u)" });
    }
    const mapPt = function (p) { const d = geo.field(p[0], p[1]); return [p[0] + d[0], p[1] + d[1]]; };
    const poly = function (pts, close) { return "M" + pts.map(function (p) { const q = mapPt(p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" L") + (close ? " Z" : ""); };
    /* colour map on a fine grid of the sample (stress given by the test, |σ| ≤ 1) */
    function renderMap() {
      gMap.innerHTML = "";
      Array.prototype.forEach.call(mapRow.querySelectorAll("button"), function (b) { b.classList.toggle("active", b.dataset.k === mapField); });
      mapBar.style.display = mapField === "aucune" ? "none" : "";
      geo.bodyEl.style.fill = mapField === "aucune" ? "" : "none";
      if (mapField === "aucune" || !TESTS[test].stress) return;
      const seq = mapField === "vm", cm = U.cmap(seq ? "seq" : "div");
      mapBar.firstChild.style.background = U.colorbar(seq ? "seq" : "div");
      mapBar.lastChild.innerHTML = seq ? "<span>0</span><span></span><span>max</span>"
        : "<span>− max<small>" + MW.T(" compression", " compression") + "</small></span><span>0</span><span>+ max<small>" + MW.T(" traction", " tension") + "</small></span>";
      const nx = geo.nx * 3, ny = geo.ny * 3;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x0 = geo.x + geo.w * i / nx, x1 = geo.x + geo.w * (i + 1) / nx, y0 = geo.y + geo.h * j / ny, y1 = geo.y + geo.h * (j + 1) / ny;
        const sg = TESTS[test].stress((x0 + x1) / 2, (y0 + y1) / 2);
        const val = mapField === "sxx" ? sg[0] : mapField === "syy" ? sg[1] : mapField === "sxy" ? sg[2]
          : Math.sqrt(sg[0] * sg[0] - sg[0] * sg[1] + sg[1] * sg[1] + 3 * sg[2] * sg[2]);
        const col = cm(seq ? val / 1.2 : val);
        const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(mapPt);
        const e = U.s("path", { d: "M" + q.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" L") + " Z", "stroke-width": 0.6 }, gMap);
        e.style.fill = col; e.style.stroke = col;
      }
    }
    function renderField() {
      renderMap();
      geo.bodyEl.setAttribute("d", poly(geo.border, true));
      geo.lines.forEach(function (l, k) { geo.lineEls[k].setAttribute("d", poly(l, false)); });
      let best = null, bl = 0;
      geo.nodes.forEach(function (p, k) {
        const q = mapPt(p), L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = geo.uEls[k];
        e.halo.set(p[0], p[1], q[0], q[1], { head: 10 }).show(L > 5);
        e.ar.set(p[0], p[1], q[0], q[1], { head: 10 }).show(L > 5);
        if (L > bl) { bl = L; best = [p, q]; }
      });
      // label "u" next to the longest arrow
      const lab = geo.uLab, vis = bl > 5;
      lab.style.display = vis ? "" : "none"; if (lab._vec) lab._vec.style.display = lab.style.display;
      if (vis) {
        const p = best[0], q = best[1];
        let nx = -(q[1] - p[1]) / bl, ny = (q[0] - p[0]) / bl;
        if (ny > 0.1 || (Math.abs(ny) <= 0.1 && nx > 0)) { nx = -nx; ny = -ny; }   // above, or on the left of a vertical arrow
        U.moveSvgText(lab, (p[0] + q[0]) / 2 + 14 * nx, (p[1] + q[1]) / 2 + 14 * ny);
      }
    }

    /* ---------- draggable force attached to a moving point ---------- */
    function force(refPt, dir, key, len, opts) {
      opts = opts || {};
      const ar = U.arrow(gDeco, "", "var(--mw-T)"), hd = U.handle(gDeco, "var(--mw-T)");
      const lab = U.svgText(gDeco, 0, 0, "F", { vec: true, color: "var(--mw-T)" });
      const anchor = function () { const a = opts.fixed ? refPt : mapPt(refPt); return [a[0], a[1] + (opts.offsetY || 0)]; };
      const place = function () {
        const a = anchor(), s = v[key];
        if (opts.push) {                       // always pushes: arrow comes from outside
          const L = 14 + Math.abs(s) * len;
          ar.set(a[0] - dir[0] * L, a[1] - dir[1] * L, a[0], a[1]); hd.at(a[0] - dir[0] * L, a[1] - dir[1] * L);
          U.moveSvgText(lab, a[0] - dir[0] * L / 2 + 16, a[1] - dir[1] * L / 2);
        } else {
          const t = [a[0] + dir[0] * s * len, a[1] + dir[1] * s * len];
          ar.set(a[0], a[1], t[0], t[1]); hd.at(t[0], t[1]);
          U.moveSvgText(lab, t[0] + dir[0] * 16 + (dir[1] ? 14 : 0), t[1] + dir[1] * 16 - (dir[0] ? 12 : 0));
        }
      };
      U.drag(hd.g, svg, function (p) {
        let s = v[key];
        for (let it = 0; it < 3; it++) {      // the anchor moves with the force: small fixed-point loop
          const a = anchor();
          s = opts.push ? (((a[0] - p.x) * dir[0] + (a[1] - p.y) * dir[1]) - 14) / len : ((p.x - a[0]) * dir[0] + (p.y - a[1]) * dir[1]) / len;
          s = Math.max(opts.push ? 0 : -1, Math.min(1, s));
          if (Math.abs(s) < 0.07) s = 0;
          v[key] = opts.push ? -Math.abs(s) : s;
        }
        update();
      });
      return { place: place, handle: hd };
    }

    /* ---------- the tests ---------- */
    let forces = [];
    const TESTS = {
      traction: {
        label: MW.T("Traction / compression"),
        stress: function () { return [v.a, 0, 0]; },
        build: function () {
          // x from the clamped edge, y from the axis; σ = F/S, ε = σ/E (exaggerated)
          const x0 = 82, yc = 170;
          buildSample({ x: x0, y: 135, w: 230, h: 70, nx: 8, ny: 3,
            marks: [[0.5, 0], [1, 0], [0.5, 0.5], [1, 0.5], [0.5, 1], [1, 1]], field: function (x, y) {
            const e = 0.22 * v.a; return [e * (x - x0), -NU * e * (y - yc)];
          } });
          wall(60, 105, 22, 130);
          label(197, 120, MW.T("bord libre")); label(197, 226, MW.T("bord libre"));
          forces = [force([312, 170], [1, 0], "a", 80)];
          forces[0].handle.ring();
        },
        update: function () {
          bcBox.innerHTML = li(MW.T("bord gauche"), U.fm("u_x = 0"), "u") + li(MW.T("bord droit"), U.fm("\\vec{T} = (F/S) \\vec{e}_x"), "T") + li(MW.T("haut et bas"), U.fm("\\vec{T} = \\vec{0}"), "0");
          cell(0, 0, v.a, "n", "σ_xx"); cell(0, 1, 0, "s"); cell(1, 0, 0, "s"); cell(1, 1, 0, "n");
          uBox.innerHTML = "<div>" + U.fm("u_x = \\frac{σ}{E} x") + " &nbsp; " + U.fm("u_y = −ν \\frac{σ}{E} y") + "</div>" +
            "<div class='mw-hint'>" + U.fm("σ = F/S") + MW.T(", x depuis le bord encastré, y depuis l'axe</div>");
          status.innerHTML = v.a === 0 ? MW.T("Pas de force : ") + U.fm("\\tens{σ} = 0") + MW.T(", pas de déplacement.") :
            (v.a > 0 ? MW.T("<b>Traction uniaxiale</b> : l'échantillon s'allonge selon x et s'amincit selon y (effet Poisson). Seul ") + U.fm("σ_xx") + MW.T(" est non nul, partout.")
                     : MW.T("<b>Compression uniaxiale</b> : l'échantillon raccourcit selon x et s'élargit selon y. ") + U.fm("σ_xx < 0") + ".");
        }
      },
      biaxial: {
        label: MW.T("Biaxial"),
        stress: function () { return [v.a, v.b, 0]; },
        build: function () {
          const x0 = 130, yb = 235;
          buildSample({ x: x0, y: 85, w: 150, h: 150, nx: 5, ny: 5,
            marks: [[0, 0], [0.5, 0], [1, 0], [0.5, 0.5], [1, 0.5], [1, 1]], field: function (x, y) {
            const ex = 0.2 * (v.a - NU * v.b), ey = 0.2 * (v.b - NU * v.a);
            return [ex * (x - x0), -ey * (yb - y)];
          } });
          wall(112, 85, 18, 150); wall(130, 235, 150, 18);
          forces = [force([280, 160], [1, 0], "a", 70), force([205, 85], [0, -1], "b", 60)];
          forces[0].handle.ring();
        },
        update: function () {
          bcBox.innerHTML = li(MW.T("bord gauche"), U.fm("u_x = 0"), "u") + li(MW.T("bord bas"), U.fm("u_y = 0"), "u") +
            li(MW.T("bord droit"), U.fm("\\vec{T} = (F_x/S) \\vec{e}_x"), "T") + li(MW.T("bord haut"), U.fm("\\vec{T} = (F_y/S) \\vec{e}_y"), "T");
          cell(0, 0, v.a, "n", "σ_xx"); cell(0, 1, 0, "s"); cell(1, 0, 0, "s"); cell(1, 1, v.b, "n", "σ_yy");
          uBox.innerHTML = "<div>" + U.fm("u_x = \\frac{σ_xx − ν σ_yy}{E} x") + " &nbsp; " + U.fm("u_y = \\frac{σ_yy − ν σ_xx}{E} y") + "</div>";
          const eq = Math.abs(v.a - v.b) < 0.08 && v.a !== 0;
          status.innerHTML = (v.a === 0 && v.b === 0) ? MW.T("Tirez sur les deux flèches.") :
            (eq ? MW.T("<b>Équibiaxial</b> : ") + U.fm("σ_xx = σ_yy") + MW.T(", le carré reste un carré, agrandi (ou réduit) de la même façon dans les deux directions.")
                : MW.T("<b>Biaxial</b> : chaque direction s'allonge sous sa propre contrainte et raccourcit sous l'effet Poisson de l'autre. Pas de cisaillement : les angles restent droits."));
        }
      },
      cisaillement: {
        label: MW.T("Cisaillement"),
        stress: function () { return [0, 0, v.a]; },
        build: function () {
          const yb = 230;
          buildSample({ x: 125, y: 140, w: 160, h: 90, nx: 6, ny: 3,
            marks: [[0.25, 1 / 3], [0.75, 1 / 3], [0.25, 2 / 3], [0.75, 2 / 3]], field: function (x, y) {
            return [0.5 * v.a * (yb - y), 0];
          } });
          wall(95, 230, 220, 18);
          TESTS.cisaillement.plate = U.s("rect", { y: 122, width: 160, height: 18, class: "wall" }, gDeco);
          TESTS.cisaillement.libres = [label(108, 185, MW.T("libre"), "end"), label(300, 185, MW.T("libre"), "start")];
          forces = [force([205, 140], [1, 0], "a", 80, { offsetY: -18 })];
          forces[0].handle.ring();
        },
        update: function () {
          TESTS.cisaillement.plate.setAttribute("x", 125 + 0.5 * v.a * 90);
          const dx = 0.5 * v.a * 45;                              // the labels follow the sides
          U.moveSvgText(TESTS.cisaillement.libres[0], 108 + Math.min(0, dx), 185); U.moveSvgText(TESTS.cisaillement.libres[1], 300 + Math.max(0, dx), 185);
          bcBox.innerHTML = li(MW.T("bord bas"), U.fm("\\vec{u} = \\vec{0}"), "u") + li(MW.T("bord haut (plaque collée)"), U.fm("\\vec{T} = (F/S) \\vec{e}_x") + ", " + U.fm("u_y = 0"), "T") + li(MW.T("côtés"), U.fm("\\vec{T} = \\vec{0}"), "0");
          cell(0, 0, 0, "n"); cell(0, 1, v.a, "s", "σ_xy"); cell(1, 0, v.a, "s", "σ_yx"); cell(1, 1, 0, "n");
          uBox.innerHTML = "<div>" + U.fm("u_x = \\frac{τ}{μ} y") + " &nbsp; " + U.fm("u_y = 0") + "</div>" +
            "<div class='mw-hint'>" + U.fm("τ = F/S") + MW.T(", μ : module de cisaillement, y depuis le bord bas</div>");
          status.innerHTML = v.a === 0 ? MW.T("Tirez sur la plaque du haut.") :
            MW.T("<b>Cisaillement</b> : les lignes verticales s'inclinent, le rectangle devient un parallélogramme (approximation au centre de l'échantillon ; près des bords libres l'état n'est plus homogène).");
        }
      },
      flexion: {
        label: MW.T("Flexion 3 points"),
        // beam theory: σ_xx = −M y / I (linear across the depth), σ_xy parabolic, ratio ~ h/L
        stress: function (x, y) {
          const xs1 = 90, xs2 = 350, L = xs2 - xs1, ym = 167, hh = 17, a = -v.a;
          const m = Math.max(0, Math.min(x - xs1, xs2 - x)) / (L / 2), eta = (ym - y) / hh;
          return [-a * m * eta, 0, a * 0.5 * (eta * eta - 1) * (2 * hh / L) * (x < 220 ? 1 : -1)];
        },
        build: function () {
          // Euler–Bernoulli beam on two supports, load F at mid-span
          const xs1 = 90, xs2 = 350, xc = 220, L = xs2 - xs1, ym = 167;
          const shape = function (s) { return s * (3 * L * L - 4 * s * s) / (L * L * L); };      // = 1 at mid-span
          const slope = function (s) { return (3 * L * L - 12 * s * s) / (L * L * L); };
          buildSample({ x: 80, y: 150, w: 280, h: 34, nx: 14, ny: 2,
            marks: [[75 / 280, 0.5], [0.5, 0.5], [205 / 280, 0.5]], field: function (x, y) {
            const vmax = 34 * (-v.a);                              // downward deflection at mid-span
            const left = x <= xc, s = left ? x - xs1 : xs2 - x;
            const defl = vmax * shape(s), dv = vmax * slope(s) * (left ? 1 : -1);
            return [(ym - y) * dv, defl];                          // sections stay straight and rotate
          } });
          roller(xs1, 184); roller(xs2, 184);
          // reactions of the two supports: F/2 each, upwards (equilibrium of the beam)
          TESTS.flexion.reac = [xs1, xs2].map(function (x) {
            return { x: x, ar: U.arrow(gDeco, "", "var(--mw-T)"), lab: U.svgText(gDeco, x + 12, 236, "F/2", { color: "var(--mw-T)", anchor: "start" }) };
          });
          label(66, 152, MW.T("haut"), "end"); label(66, 183, MW.T("bas"), "end");      // beside the beam, clear of the support
          forces = [force([220, 150], [0, 1], "a", 70, { push: true })];
          forces[0].handle.ring();
        },
        update: function () {
          bcBox.innerHTML = li(MW.T("deux appuis"), U.fm("u_y = 0") + MW.T(" (réaction ") + U.fm("F/2") + MW.T(" chacun)"), "u") + li(MW.T("au milieu, en haut"), U.fm("\\vec{F}") + MW.T(" vers le bas"), "T") + li(MW.T("ailleurs"), U.fm("\\vec{T} = \\vec{0}"), "0");
          const a = -v.a;
          // reaction arrows: length ∝ F/2, hidden without load
          (TESTS.flexion.reac || []).forEach(function (r) {
            const L = Math.abs(v.a) * 35;
            r.ar.set(r.x, 210 + 8 + L, r.x, 210, { head: 8 });
            r.lab.style.display = L < 3 ? "none" : "";
          });
          cell(0, 0, 0, "n"); cell(0, 1, 0, "s"); cell(1, 0, 0, "s"); cell(1, 1, 0, "n");
          M.set(0, 0, { html: a === 0 ? "0" : U.fm("σ_xx(x, y)"), state: a === 0 ? "zero" : "on", badge: a === 0 ? "" : MW.T("varie") });
          uBox.innerHTML = "<div>" + U.fm("u_y = −v(x)") + " &nbsp; " + U.fm("u_x = y v'(x)") + "</div>" +
            "<div>" + U.fm("v(x) = \\frac{F x (3L^2 − 4x^2)}{48 E I}") + " &nbsp;(0 ≤ x ≤ L/2)</div>" +
            MW.T("<div class='mw-hint'>flèche v, I : moment quadratique de la section, y depuis la fibre neutre</div>");
          status.innerHTML = a === 0 ? MW.T("Appuyez sur la flèche du milieu.") :
            MW.T("Le haut est <b style='color:var(--mw-neg)'>comprimé</b>, le bas <b style='color:var(--mw-pos)'>tendu</b> : les sections restent droites mais tournent. ") +
            U.fm("σ_xx") + MW.T(" change de signe dans l'épaisseur : l'état n'est <b>pas homogène</b>, il faut un modèle pour remonter au matériau.");
        }
      }
    };

    /* axes of the drawing (x to the right, y up), bottom-left corner */
    function drawAxes() {
      const g = U.s("g", { class: "ess-axes" }, gDeco), x0 = 22, y0 = Hh - 16, L = 38;
      U.arrow(g, "", "var(--mw-ink)").set(x0, y0, x0 + L, y0, { head: 7 });
      U.arrow(g, "", "var(--mw-ink)").set(x0, y0, x0, y0 - L, { head: 7 });
      U.svgText(g, x0 + L + 7, y0, "x", { anchor: "start" });
      U.svgText(g, x0, y0 - L - 10, "y");
    }
    function update() { TESTS[test].update(); renderField(); forces.forEach(function (f) { f.place(); }); }
    function load(name) {
      test = name;
      gDeco.innerHTML = "";
      v.a = name === "flexion" ? -0.6 : 0.8; v.b = 0.6;
      TESTS[name].build();
      drawAxes();
      update();
      Array.prototype.forEach.call(row.children, function (b) { b.classList.toggle("active", b.dataset.k === name); });
    }
    const row = F.buttons(F.foot, Object.keys(TESTS).map(function (k) { return { label: TESTS[k].label, click: function () { load(k); } }; }));
    Array.prototype.forEach.call(row.children, function (b, i) { b.dataset.k = Object.keys(TESTS)[i]; });
    load(TESTS[test] ? test : "traction");
  });
})();
