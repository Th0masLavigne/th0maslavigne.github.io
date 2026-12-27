/* =====================================================================
   Widgets "pg-…" — NUMERICAL LAB ("Labo numérique"): the objects of the course, with NUMBERS
   ---------------------------------------------------------------------
   This file is the only place of the course where figures show numbers:
   the student TYPES values in the matrices and sees the response.
   Every matrix starts "at rest" (σ = 0, F = 1, ε = 0): nothing happens
   until a value is typed or a preset button is clicked.

   Usage (page labo.qmd):
       ::: {.meca widget="pg-contraintes"}
       :::      σ (2D) → stress vectors on the faces, facet, principal
                stresses, Mohr circle, von Mises
       ::: {.meca widget="pg-transformation"}
       :::      F (or ∇u) → deformed square, C, J, λ, e versus ε; the
                exact measure e can be replaced by Biot, Hencky, Almansi
       ::: {.meca widget="pg-hooke"}
       :::      linear isotropic elasticity (E, ν), plane stress:
                impose σ (forces) or ε (displacements) → the other one,
                ε_zz, volume change, energy, deformed sample
   Options (all optional; lists separated by ";" or spaces, decimal
   separator "," or "."):
       pg-contraintes     sigma="10 ; 0 ; 5"       σ_xx ; σ_xy ; σ_yy
                          theta="30"               facet angle (degrees)
                          unite="kPa"
       pg-transformation  F="1,1 ; 0 ; 0 ; 1"      F_xx ; F_xy ; F_yx ; F_yy
                          mesure="green|biot|hencky|henckyV|almansi"
                                                   exact measure shown first
       pg-hooke           E="100" nu="0,3"  unite="kPa"
                          mode="sigma|epsilon"     what is imposed
                          sigma="…" / epsilon="…"  (xx ; xy ; yy)

   Typing in a cell: comma or dot; "−", "1e-3" accepted. ↑ / ↓ change
   the value by one step (Shift: ×10). Enter or leaving the cell rewrites
   the number neatly. Hover (or tap) a computed value: the status line
   shows the calculation with the numbers.
   Buttons « Envoyer … » pass σ or ε from one playground to another on the
   same page (root._pgReceive below).
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  /* =================== numbers =================== */
  const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function plain(v) {                          // number → "1234.5", never "1e-7"
    let s = String(v);
    if (/e/i.test(s)) s = v.toFixed(14).replace(/0+$/, "").replace(/\.$/, "");
    return s;
  }
  function group(intPart) {                    // 12345 → 12 345 (narrow no-break space)
    return intPart.length < 5 ? intPart : intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
  /* display: 4 significant digits, decimal comma (French pages) or point (English pages), × 10ⁿ for big/small */
  function fmt(x, sig) {
    if (x === null || x === undefined || !isFinite(x)) return "—";
    sig = sig || 4;
    const a = Math.abs(x);
    if (a < 1e-12) return "0";
    let out;
    if (a >= 1e6 || a < 1e-4) {
      let e = Math.floor(Math.log10(a));
      let m = Number((x / Math.pow(10, e)).toPrecision(Math.min(sig, 3)));
      if (Math.abs(m) >= 10) { m /= 10; e += 1; }
      out = plain(m).replace(".", MW.DEC) + " × 10" + String(e).split("").map(function (c) { return SUP[c]; }).join("");
    } else {
      const s = plain(Number(x.toPrecision(sig)));
      const neg = s[0] === "-", body = neg ? s.slice(1) : s, parts = body.split(".");
      out = (neg ? "-" : "") + group(parts[0]) + (parts[1] ? MW.DEC + parts[1] : "");
    }
    return out.replace(/^-/, "−");
  }
  /* inside a formula: negative numbers in parentheses */
  const fp = function (x) { return x < 0 && fmt(x) !== "0" ? "(" + fmt(x) + ")" : fmt(x); };
  /* value written back into an input cell (re-readable by parse) */
  function fmtIn(v) {
    if (!isFinite(v)) return "";
    if (v === 0) return "0";
    const a = Math.abs(v);
    const s = (a >= 1e7 || a < 1e-4) ? v.toExponential().replace(/\.?0+e/, "e").replace("e+", "e") : plain(Number(v.toPrecision(6)));
    return s.replace(".", MW.DEC).replace(/^-/, "−");
  }
  function parse(str) {
    const s = String(str).trim().replace(/[\s  ]/g, "").replace(/[−–]/g, "-").replace(",", ".");
    if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  const nice = function (v) { return Number(v.toPrecision(12)); };
  function parseList(str, n) {                 // option "10 ; 0 ; 5" → [10, 0, 5]
    if (!str) return null;
    const v = String(str).split(/[;\s]+/).filter(Boolean).map(parse);
    return v.length === n && v.every(isFinite) ? v : null;
  }
  /* standalone Latin letters (E, J, x…) in italics, like the indexed ones */
  const itl = function (t) { return String(t).replace(/(^|[^A-Za-z_<\/&])([A-Za-z])(?![A-Za-z_;])/g, "$1<i>$2</i>"); };
  const fm = function (U, t) { return U.fm(itl(t)); };
  const deg = function (rad) { return rad * 180 / Math.PI; };
  const rad = function (d) { return d * Math.PI / 180; };
  const ENERGY = { Pa: "J/m³", kPa: "kJ/m³", MPa: "MJ/m³", GPa: "GJ/m³" };
  const TO_UNIT = { Pa: 1e3, kPa: 1, MPa: 1e-3, GPa: 1e-6 };   // kPa → unit

  /* colour of a stress / strain coefficient (same code as the rest of the course) */
  function stateTensor(i, j, v, eps) {
    if (Math.abs(v) <= (eps || 1e-12)) return "zero";
    return i === j ? (v > 0 ? "pos" : "neg") : "shear";
  }

  /* =================== editable inputs =================== */
  /* bind an <input>: typing, ↑/↓, Enter, blur. get() → current value,
     commit(v) → store + update the figure, box = element that turns red */
  function bindInput(inp, box, step, get, commit, onFocus) {
    inp.addEventListener("focus", function () { try { inp.select(); } catch (e) { /* ignore */ } if (onFocus) onFocus(); });
    inp.addEventListener("input", function () {
      const v = parse(inp.value);
      box.classList.toggle("pg-bad", isNaN(v));
      if (!isNaN(v)) commit(v);
    });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const cur = parse(inp.value), base = isNaN(cur) ? get() : cur;
        const st = (typeof step === "function" ? step() : step) * (e.shiftKey ? 10 : 1);
        const v = nice(base + (e.key === "ArrowUp" ? st : -st));
        inp.value = fmtIn(v); box.classList.remove("pg-bad");
        commit(v);
      } else if (e.key === "Enter") inp.blur();
    });
    inp.addEventListener("blur", function () { inp.value = fmtIn(get()); box.classList.remove("pg-bad"); });
  }
  function makeInput(U, aria, title) {
    return U.h("input", { class: "pg-in", type: "text", inputmode: "decimal", autocomplete: "off",
      spellcheck: "false", "aria-label": aria, title: title || "" });
  }

  /* n×n matrix of inputs.  o = {label, unit, vals, step, sym, names, aria,
     stateOf(i, j, v), onChange(i, j), onFocus(i, j)} */
  function editMatrix(U, n, o) {
    const wrap = U.h("span", { class: "mw-eq" });
    const lab = U.h("span", { class: "mw-matlabel" });
    const eq = U.h("span", { class: "mw-op", text: "=" });
    wrap.appendChild(lab); wrap.appendChild(eq);
    const grid = U.h("span", { class: "mw-mat pg-edit" });
    grid.style.gridTemplateColumns = "repeat(" + n + ", auto)";
    wrap.appendChild(grid);
    const unit = U.h("span", { class: "pg-unit" });
    wrap.appendChild(unit);
    const api = { el: wrap, vals: o.vals.map(function (r) { return r.slice(); }), cells: [], inputs: [], step: o.step };
    const paint = function (i, j) { api.cells[i][j].setAttribute("data-state", o.stateOf(i, j, api.vals[i][j])); };
    for (let i = 0; i < n; i++) {
      api.cells.push([]); api.inputs.push([]);
      for (let j = 0; j < n; j++) {
        const c = U.h("span", { class: "mw-cell" });
        const inp = makeInput(U, o.aria[i][j], MW.T("↑ ↓ : faire varier · Maj + ↑ ↓ : ×10"));
        inp.value = fmtIn(api.vals[i][j]);
        c.appendChild(inp); grid.appendChild(c);
        api.cells[i].push(c); api.inputs[i].push(inp);
        bindInput(inp, c, function () { return api.step; }, function () { return api.vals[i][j]; }, function (v) {
          api.vals[i][j] = v; paint(i, j);
          if (o.sym && i !== j) { api.vals[j][i] = v; api.inputs[j][i].value = fmtIn(v); paint(j, i); }
          o.onChange(i, j);
        }, function () { if (o.onFocus) o.onFocus(i, j); });
        paint(i, j);
      }
    }
    api.set = function (vals) {
      vals.forEach(function (r, i) { r.forEach(function (v, j) { api.vals[i][j] = v; api.inputs[i][j].value = fmtIn(v); paint(i, j); }); });
    };
    api.repaint = function () { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) paint(i, j); };
    api.setLabel = function (label, unitTxt) { lab.innerHTML = fm(U, label); unit.innerHTML = unitTxt || ""; unit.style.display = unitTxt ? "" : "none"; };
    api.setLabel(o.label, o.unit);
    return api;
  }

  /* one labelled scalar input: "E = [100] kPa" */
  function numField(U, o) {
    const wrap = U.h("label", { class: "pg-field" });
    wrap.appendChild(U.h("span", { html: fm(U, o.label) + " =" }));
    const inp = makeInput(U, o.aria, MW.T("↑ ↓ : faire varier · Maj + ↑ ↓ : ×10"));
    wrap.appendChild(inp);
    if (o.unit) wrap.appendChild(U.h("span", { class: "pg-unit", html: o.unit }));
    const api = { el: wrap, input: inp, v: o.value };
    const show = function (v) { return fmtIn(o.digits === undefined ? v : Number(v.toFixed(o.digits))); };
    inp.value = show(o.value);
    bindInput(inp, wrap, o.step, function () { return api.v; }, function (v) { api.v = v; o.onChange(v); }, o.onFocus);
    inp.addEventListener("blur", function () { inp.value = show(api.v); });
    api.set = function (v) { api.v = v; inp.value = show(v); };
    return api;
  }

  /* read-only matrix of numbers */
  function outMatrix(U, n, label) {
    const M = U.matrix(n, n, { label: label, small: true });
    M.el.classList.add("pg-out");
    M.show = function (A, stateOf) {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M.set(i, j, { html: fmt(A[i][j]), state: stateOf(i, j, A[i][j]), quiet: true });
    };
    return M;
  }

  /* status line with a resting message and temporary explanations */
  function statusLine(F) {
    const el = F.status();
    let base = "", hold = false;
    return {
      el: el,
      base: function (html) { base = html; if (!hold) el.innerHTML = html; },
      show: function (html) { hold = true; el.innerHTML = html; },
      clear: function () { hold = false; el.innerHTML = base; }
    };
  }
  /* hover / tap on an element → explanation in the status line */
  function explainOn(el, st, fn) {
    el.classList.add("clickable");
    el.addEventListener("pointerenter", function () { st.show(fn()); });
    el.addEventListener("click", function () { st.show(fn()); });
    el.addEventListener("pointerleave", function () { st.clear(); });
  }
  function section(U, parent, title) {
    const box = U.h("div", { class: "pg-sec" });
    if (title) box.appendChild(U.h("div", { class: "pg-sec-title", html: title }));
    parent.appendChild(box);
    return box;
  }
  function labelRow(U, row, txt) { row.insertBefore(U.h("span", { class: "pg-rowlab", html: txt }), row.firstChild); return row; }

  /* send data to another playground of the page (first one found) */
  function sendTo(name, data, toast) {
    const t = document.querySelector('div.meca[data-widget="' + name + '"]');
    if (!t || !t._pgReceive) { if (toast) toast(MW.T("Pas de figure « ") + name + MW.T(" » sur cette page.")); return; }
    t._pgReceive(data);
    t.scrollIntoView({ behavior: MW.U.reduceMotion() ? "auto" : "smooth", block: "start" });
  }
  const hasTarget = function (name) { return !!document.querySelector('div.meca[data-widget="' + name + '"]'); };

  /* principal values of a symmetric 2×2 matrix [[a, b], [b, d]] */
  function principal(a, b, d) {
    const c = (a + d) / 2, R = Math.hypot((a - d) / 2, b);
    return { c: c, R: R, I: c + R, II: c - R, ang: 0.5 * Math.atan2(2 * b, a - d) };   // ang: direction of I
  }

  /* =====================================================================
     1. pg-contraintes — σ typed in → what happens on the faces / facets
     ===================================================================== */
  MW.register("pg-contraintes", function (root, opts, U) {
    const unit = U.attr(root, "unite", "kPa");
    const init = parseList(U.attr(root, "sigma", ""), 3) || [0, 0, 0];
    const F = U.frame(root, MW.T("Labo numérique · le tenseur des contraintes en chiffres"),
      MW.T("Tapez des valeurs (en ") + unit + MW.T(") · ↑ ↓ pour les faire varier"));
    F.body.style.alignItems = "flex-start";
    const s = { xx: init[0], xy: init[1], yy: init[2] };
    let theta = parse(U.attr(root, "theta", "30")); if (!isFinite(theta)) theta = 30;   // degrees
    const isZ = function (v, m) { return Math.abs(v) <= 1e-9 * Math.max(m || 0, 1e-300); };

    /* ---------- drawing ---------- */
    const W = 420, Hh = 380, cx = 205, cy = 178, h = 70, AL = 60, ALT = 105, R = 54;
    const svg = F.svg(W, Hh);
    U.arrow(svg, "", "var(--mw-ink)").set(30, 360, 74, 360, { head: 8 });
    U.arrow(svg, "", "var(--mw-ink)").set(30, 360, 30, 316, { head: 8 });
    U.svgText(svg, 82, 360, "x", { anchor: "start" });
    U.svgText(svg, 30, 305, "y");
    U.s("rect", { x: cx - h, y: cy - h, width: 2 * h, height: 2 * h, class: "body", rx: 2 }, svg);
    const gPrin = U.s("g", {}, svg), gFaces = U.s("g", {}, svg), gFacet = U.s("g", {}, svg);
    const scaleNote = U.svgText(svg, W - 8, 360, "", { cls: "ui", anchor: "end" });
    const faces = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(function (n) {
      return { n: n, na: U.arrow(gFaces, "", "var(--mw-pos)"), ta: U.arrow(gFaces, "", "var(--mw-shear)") };
    });
    // principal directions
    const pI = U.s("line", { class: "ref" }, gPrin), pII = U.s("line", { class: "ref" }, gPrin);
    pI.style.stroke = "var(--mw-T)"; pII.style.stroke = "var(--mw-T)";
    const pILab = U.svgText(gPrin, 0, 0, "E_I", { vec: true, cls: "small", color: "var(--mw-T)" });
    const pIILab = U.svgText(gPrin, 0, 0, "E_II", { vec: true, cls: "small", color: "var(--mw-T)" });
    // facet
    const cut = U.s("line", { class: "axis" }, gFacet); cut.style.stroke = "var(--mw-n)"; cut.style.strokeWidth = 2.2;
    const hatch = U.s("path", { fill: "none" }, gFacet); hatch.style.stroke = "var(--mw-n)"; hatch.style.opacity = 0.5;
    const fN = U.arrow(gFacet, "thin", "var(--mw-pos)"), fTau = U.arrow(gFacet, "thin", "var(--mw-shear)");
    const fT = U.arrow(gFacet, "", "var(--mw-T)"), fn = U.arrow(gFacet, "", "var(--mw-n)");
    const fnLab = U.svgText(gFacet, 0, 0, "n", { vec: true, color: "var(--mw-n)" });
    const fTLab = U.svgText(gFacet, 0, 0, "T", { vec: true, color: "var(--mw-T)" });
    const nHandle = U.handle(gFacet, "var(--mw-n)");
    U.drag(nHandle.g, svg, function (p) {
      let d = Math.round(deg(Math.atan2(-(p.y - cy), p.x - cx)));
      if (d < 0) d += 360;
      setTheta(d);
    });

    // Mohr circle (under the drawing)
    const mbox = U.h("div", { class: "pg-mohr" });
    F.draw.appendChild(mbox);
    const msvg = U.s("svg", { viewBox: "0 0 380 215", role: "img" }, mbox);
    const oy = 108;
    const mo = {
      hax: U.arrow(msvg, "", "var(--mw-ink)").set(8, oy, 372, oy, { head: 8 }),
      vax: U.arrow(msvg, "", "var(--mw-ink)"),
      circle: U.s("circle", { fill: "none", "stroke-width": 2 }, msvg),
      diam: U.s("line", { "stroke-width": 1.2, "stroke-dasharray": "4 3" }, msvg),
      rad: U.s("line", { "stroke-width": 1.4 }, msvg)
    };
    mo.circle.style.stroke = "var(--mw-ink)"; mo.diam.style.stroke = "var(--mw-muted)"; mo.rad.style.stroke = "var(--mw-n)";
    U.svgText(msvg, 372, oy - 10, "σ_n", { cls: "small", anchor: "end" });
    mo.tau = U.svgText(msvg, 0, 10, "τ", { cls: "small", anchor: "end" });
    mo.zero = U.svgText(msvg, 0, oy + 13, "0", { cls: "small" });
    mo.ptX = U.s("circle", { r: 4, "stroke-width": 1.6, fill: "none" }, msvg);
    mo.ptY = U.s("circle", { r: 4, "stroke-width": 1.6, fill: "none" }, msvg);
    mo.ptX.style.stroke = "var(--mw-ink)"; mo.ptY.style.stroke = "var(--mw-ink)";
    mo.labX = U.svgText(msvg, 0, 0, "x", { cls: "small" });
    mo.labY = U.svgText(msvg, 0, 0, "y", { cls: "small" });
    mo.mI = U.s("circle", { r: 3.5 }, msvg); mo.mII = U.s("circle", { r: 3.5 }, msvg);
    mo.mI.style.fill = "var(--mw-T)"; mo.mII.style.fill = "var(--mw-T)";
    mo.lI = U.svgText(msvg, 0, 0, "σ_I", { cls: "small", color: "var(--mw-T)" });
    mo.lII = U.svgText(msvg, 0, 0, "σ_II", { cls: "small", color: "var(--mw-T)" });
    mo.pt = U.s("circle", { r: 6, "stroke-width": 2 }, msvg); mo.pt.style.fill = "var(--mw-n)"; mo.pt.style.stroke = "var(--mw-bg)";
    mbox.appendChild(U.h("div", { class: "mw-hint", style: "text-align:center", html:
      MW.T("Cercle de Mohr : chaque facette donne un point (σ<sub>n</sub>, τ) ; les faces ") + fm(U, "x") + MW.T(" et ") + fm(U, "y") + MW.T(" sont aux deux bouts d'un diamètre. Quand la facette tourne de θ, le point tourne de 2θ, en sens inverse.") }));

    /* ---------- panel ---------- */
    const names = [["σ_xx", "σ_xy"], ["σ_yx", "σ_yy"]];
    const st = statusLine(F);
    F.panel.removeChild(st.el);               // re-attached at the end of the panel
    const Ms = editMatrix(U, 2, {
      label: "\\tens{σ}", unit: unit, vals: [[s.xx, s.xy], [s.xy, s.yy]], step: 1, sym: true,
      aria: names, stateOf: function (i, j, v) { return stateTensor(i, j, v); },
      onChange: function () { s.xx = Ms.vals[0][0]; s.xy = Ms.vals[0][1]; s.yy = Ms.vals[1][1]; render(); },
      onFocus: function (i, j) {
        st.show(i === j
          ? fm(U, names[i][j]) + MW.T(" : contrainte <b>normale</b> sur la face de normale ") + fm(U, "\\vec{e}_" + "xy"[i]) + MW.T(" — positive = traction, négative = compression.")
          : fm(U, "σ_xy = σ_yx") + MW.T(" : <b>cisaillement</b> ; les deux cases sont liées (") + fm(U, "\\tens{σ}") + MW.T(" est symétrique)."));
      }
    });
    Ms.inputs.forEach(function (r) { r.forEach(function (inp) { inp.addEventListener("blur", function () { st.clear(); }); }); });
    F.panel.appendChild(Ms.el);
    F.panel.appendChild(U.h("div", { class: "mw-legend", html:
      MW.T("<span style='--c:var(--mw-pos)'>traction (&gt; 0)</span><span style='--c:var(--mw-neg)'>compression (&lt; 0)</span><span style='--c:var(--mw-shear)'>cisaillement</span>") }));

    // facet
    const secF = section(U, F.panel, MW.T("Une facette de normale ") + fm(U, "\\vec{n}"));
    const thField = numField(U, { label: "θ", unit: "°", value: theta, step: 5, digits: 1, aria: MW.T("angle de la normale (degrés)"),
      onChange: function (v) { theta = v; slider.value = String(((v % 360) + 360) % 360); render(); } });
    const slider = U.h("input", { type: "range", min: "0", max: "360", step: "1", class: "mw-slider", "aria-label": MW.T("angle de la normale") });
    slider.value = String(theta);
    slider.addEventListener("input", function () { setTheta(Number(slider.value)); });
    const rowTh = U.h("div", { class: "mw-row" }); rowTh.appendChild(thField.el); rowTh.appendChild(slider);
    secF.appendChild(rowTh);
    const Nv = U.column(2), Tv = U.column(2);
    [Nv, Tv].forEach(function (V) { V.cells.forEach(function (r) { r[0].style.minWidth = "3.8em"; }); });
    Nv.cells.forEach(function (r) { r[0].style.color = "var(--mw-n)"; });
    Tv.cells.forEach(function (r) { r[0].style.color = "var(--mw-T)"; });
    const prod = U.h("div", { class: "mw-eq" });
    prod.appendChild(U.h("span", { class: "mw-matlabel", html: fm(U, "\\vec{n}") + " =" })); prod.appendChild(Nv.el);
    prod.appendChild(U.h("span", { class: "mw-op", html: "&nbsp;→&nbsp;" }));
    prod.appendChild(U.h("span", { class: "mw-matlabel", html: fm(U, "\\vec{T} = \\tens{σ}·\\vec{n}") + " =" })); prod.appendChild(Tv.el);
    secF.appendChild(prod);
    const lineSn = U.h("span", { class: "pg-val" }), lineTau = U.h("span", { class: "pg-val" });
    const rowNT = U.h("div", { class: "mw-row" }); rowNT.appendChild(lineSn); rowNT.appendChild(lineTau);
    secF.appendChild(rowNT);

    // principal stresses + scalars
    const secP = section(U, F.panel, MW.T("Contraintes principales"));
    const lineP = U.h("div", { class: "mw-row" }), lineAng = U.h("div", { class: "mw-row" });
    const vI = U.h("span", { class: "pg-val" }), vII = U.h("span", { class: "pg-val" }), vAng = U.h("span", { class: "pg-val" });
    lineP.appendChild(vI); lineP.appendChild(vII); lineAng.appendChild(vAng);
    secP.appendChild(lineP); secP.appendChild(lineAng);
    const rowAlign = F.buttons(secP, [
      { label: fm(U, "\\vec{n}") + " → " + fm(U, "\\vec{E}_I"), title: MW.T("Placer la facette sur la 1re direction principale"), click: function () { alignTo(0); } },
      { label: fm(U, "\\vec{n}") + " → " + fm(U, "\\vec{E}_II"), title: MW.T("Placer la facette sur la 2e direction principale"), click: function () { alignTo(90); } }
    ]);
    const secS = section(U, F.panel, MW.T("Une seule valeur ?"));
    const lineS = U.h("div", { class: "mw-row" });
    const vVM = U.h("span", { class: "pg-val" }), vTm = U.h("span", { class: "pg-val" }), vTr = U.h("span", { class: "pg-val" });
    lineS.appendChild(vVM); lineS.appendChild(vTm); lineS.appendChild(vTr);
    secS.appendChild(lineS);
    secS.appendChild(U.h("div", { class: "mw-hint", style: "text-align:center", html: MW.T("contraintes planes : ") + fm(U, "σ_zz = σ_xz = σ_yz = 0") + MW.T(", donc ") + fm(U, "σ_III = 0") }));
    F.panel.appendChild(st.el);
    const toast = F.toast();

    /* ---------- explanations (hover / tap) ---------- */
    const nvec = function () { return [Math.cos(rad(theta)), Math.sin(rad(theta))]; };
    explainOn(Tv.cell(0, 0), st, function () { const n = nvec(), T = trac(n);
      return fm(U, "T_x = σ_xx n_x + σ_xy n_y") + " = " + fp(s.xx) + " × " + fp(n[0]) + " + " + fp(s.xy) + " × " + fp(n[1]) + " = <b>" + fmt(T[0]) + "</b> " + unit; });
    explainOn(Tv.cell(1, 0), st, function () { const n = nvec(), T = trac(n);
      return fm(U, "T_y = σ_yx n_x + σ_yy n_y") + " = " + fp(s.xy) + " × " + fp(n[0]) + " + " + fp(s.yy) + " × " + fp(n[1]) + " = <b>" + fmt(T[1]) + "</b> " + unit; });
    [0, 1].forEach(function (i) { explainOn(Nv.cell(i, 0), st, function () {
      return fm(U, "\\vec{n} = (cos θ, sin θ)") + MW.T(" avec θ = ") + fmt(theta) + MW.T("° : vecteur <b>unitaire</b> normal à la facette."); }); });
    explainOn(lineSn, st, function () { const n = nvec(), T = trac(n);
      return fm(U, "σ_n = \\vec{n}·\\vec{T} = n_x T_x + n_y T_y") + " = " + fp(n[0]) + " × " + fp(T[0]) + " + " + fp(n[1]) + " × " + fp(T[1]) + " = <b>" + fmt(T[0] * n[0] + T[1] * n[1]) + "</b> " + unit + MW.T(" (partie normale)"); });
    explainOn(lineTau, st, function () { const n = nvec(), T = trac(n), t = [-n[1], n[0]];
      return fm(U, "τ = \\vec{t}·\\vec{T}") + MW.T(", avec ") + fm(U, "\\vec{t} = (−sin θ, cos θ)") + " = (" + fmt(t[0]) + " ; " + fmt(t[1]) + ") : τ = " + fp(t[0]) + " × " + fp(T[0]) + " + " + fp(t[1]) + " × " + fp(T[1]) + " = <b>" + fmt(t[0] * T[0] + t[1] * T[1]) + "</b> " + unit + MW.T(" (cisaillement)"); });
    const prinTxt = function () { const P = principal(s.xx, s.xy, s.yy);
      return fm(U, "σ_{I, II} = \\frac{σ_xx + σ_yy}{2} ± \\sqrt{(\\frac{σ_xx − σ_yy}{2})^2 + σ_xy^2}") + " = " + fmt(P.c) + " ± " + fmt(P.R) + " " + unit; };
    explainOn(vI, st, prinTxt); explainOn(vII, st, prinTxt);
    explainOn(vAng, st, function () {
      return MW.T("Direction de ") + fm(U, "\\vec{E}_I") + " : " + fm(U, "tan 2θ_I = \\frac{2σ_xy}{σ_xx − σ_yy}") + " = " + fm(U, "\\frac{" + fmt(2 * s.xy) + "}{" + fmt(s.xx - s.yy) + "}") + ". " + fm(U, "\\vec{E}_II") + MW.T(" lui est perpendiculaire."); });
    explainOn(vVM, st, function () { const P = principal(s.xx, s.xy, s.yy);
      return fm(U, "σ_VM = \\sqrt{½[(σ_I − σ_II)^2 + (σ_II − σ_III)^2 + (σ_III − σ_I)^2]}") + " = " +
        fm(U, "\\sqrt{½[" + fp(P.I - P.II) + "^2 + " + fp(P.II) + "^2 + " + fp(-P.I) + "^2]}") + " = <b>" + fmt(vonMises(P)) + "</b> " + unit; });
    explainOn(vTm, st, function () { const P = principal(s.xx, s.xy, s.yy);
      return MW.T("Plus grand cisaillement sur les facettes du plan = rayon du cercle de Mohr : ") + fm(U, "\\frac{σ_I − σ_II}{2}") + " = " + fmt(P.R) + " " + unit; });
    explainOn(vTr, st, function () { return fm(U, "tr \\tens{σ} = σ_xx + σ_yy + σ_zz") + " = " + fp(s.xx) + " + " + fp(s.yy) + " + 0 = " + fmt(s.xx + s.yy) + " " + unit + MW.T(" (ne dépend pas du repère : ") + fm(U, "= σ_I + σ_II") + ")"; });

    /* ---------- computations ---------- */
    function trac(n) { return [s.xx * n[0] + s.xy * n[1], s.xy * n[0] + s.yy * n[1]]; }
    function vonMises(P) { return Math.sqrt(0.5 * (Math.pow(P.I - P.II, 2) + P.II * P.II + P.I * P.I)); }
    function setTheta(d) { theta = d; thField.set(d); slider.value = String(((d % 360) + 360) % 360); render(); }
    function alignTo(offset) {
      const P = principal(s.xx, s.xy, s.yy);
      if (P.R <= 1e-9 * Math.max(Math.abs(P.c), 1e-300)) { toast(MW.T("Ici toutes les directions sont principales : n'importe quelle facette convient.")); return; }
      let d = deg(P.ang) + offset;                 // exact angle (shown rounded)
      d = ((d % 180) + 180) % 180;
      setTheta(d);
    }

    /* ---------- render ---------- */
    function render() {
      const P = principal(s.xx, s.xy, s.yy);
      const m = Math.max(Math.abs(P.I), Math.abs(P.II));
      const allZero = m === 0;
      const kN = allZero ? 0 : AL / m, kT = allZero ? 0 : ALT / m;
      // stress vectors on the four faces
      faces.forEach(function (f) {
        const T = trac(f.n), sn = T[0] * f.n[0] + T[1] * f.n[1];
        const tv = [T[0] - sn * f.n[0], T[1] - sn * f.n[1]], tl = Math.hypot(tv[0], tv[1]);
        if (isZ(sn, m)) f.na.hide();
        else {
          const L = Math.abs(sn) * kN, p0 = [f.n[0] * (h + 4), f.n[1] * (h + 4)], p1 = [p0[0] + f.n[0] * L, p0[1] + f.n[1] * L];
          const a = sn > 0 ? [p0, p1] : [p1, p0];
          f.na.color(sn > 0 ? "var(--mw-pos)" : "var(--mw-neg)").set(cx + a[0][0], cy - a[0][1], cx + a[1][0], cy - a[1][1], { head: 9 });
        }
        if (isZ(tl, m)) f.ta.hide();
        else {
          const L = tl * kT, u = [tv[0] / tl, tv[1] / tl], q = [f.n[0] * (h + 11), f.n[1] * (h + 11)];
          f.ta.set(cx + q[0] - u[0] * L / 2, cy - (q[1] - u[1] * L / 2), cx + q[0] + u[0] * L / 2, cy - (q[1] + u[1] * L / 2), { head: 9 });
        }
      });
      U.setSvgText(scaleNote, allZero ? "" : MW.T("longueur des flèches ∝ valeur"));

      // facet
      const n = nvec(), t = [-n[1], n[0]], T = trac(n);
      const sn = T[0] * n[0] + T[1] * n[1], tau = T[0] * t[0] + T[1] * t[1];
      const snD = isZ(sn, m) ? 0 : sn, tauD = isZ(tau, m) ? 0 : tau;
      const Lc = h * 1.3;
      cut.setAttribute("x1", cx - t[0] * Lc); cut.setAttribute("y1", cy + t[1] * Lc);
      cut.setAttribute("x2", cx + t[0] * Lc); cut.setAttribute("y2", cy - t[1] * Lc);
      let d = "";
      for (let k = -5; k <= 5; k++) {
        const px = cx + t[0] * k * 14, py = cy - t[1] * k * 14;
        d += "M" + px.toFixed(1) + "," + py.toFixed(1) + " l" + (-n[0] * 8 + t[0] * 5).toFixed(1) + "," + (n[1] * 8 - t[1] * 5).toFixed(1);
      }
      hatch.setAttribute("d", d);
      fn.set(cx, cy, cx + n[0] * R, cy - n[1] * R, { head: 9 });
      nHandle.at(cx + n[0] * R, cy - n[1] * R);
      let pn = [cx + n[0] * (R + 17), cy - n[1] * (R + 17)];
      fT.set(cx, cy, cx + T[0] * kN, cy - T[1] * kN, { head: 10 });
      if (snD === 0) fN.hide(); else fN.color(snD > 0 ? "var(--mw-pos)" : "var(--mw-neg)").set(cx, cy, cx + n[0] * snD * kN, cy - n[1] * snD * kN, { head: 8 });
      if (tauD === 0) fTau.hide(); else fTau.set(cx + n[0] * snD * kN, cy - n[1] * snD * kN, cx + T[0] * kN, cy - T[1] * kN, { head: 8 });
      const Tm = Math.hypot(T[0], T[1]) * kN;
      fTLab.style.display = Tm > 12 ? "" : "none"; if (fTLab._vec) fTLab._vec.style.display = fTLab.style.display;
      if (Tm > 12) {
        const r = U.spreadLabels(pn, [cx + T[0] * kN * (1 + 16 / Tm), cy - T[1] * kN * (1 + 16 / Tm) - 3], [n[0], -n[1]], 26);
        pn = r[0]; U.moveSvgText(fTLab, r[1][0], r[1][1]);
      }
      U.moveSvgText(fnLab, pn[0], pn[1]);

      // principal directions
      const showP = !allZero && P.R > 1e-9 * m;
      gPrin.style.display = showP ? "" : "none";
      [[pI, pILab, P.ang], [pII, pIILab, P.ang + Math.PI / 2]].forEach(function (o) {
        const a = o[2], c = Math.cos(a), sn2 = Math.sin(a), L = h * 1.45;
        o[0].setAttribute("x1", cx - c * L); o[0].setAttribute("y1", cy + sn2 * L);
        o[0].setAttribute("x2", cx + c * L); o[0].setAttribute("y2", cy - sn2 * L);
        // along x or y, the label would sit on the load arrow: beside it
        const off = Math.min(Math.abs(c), Math.abs(sn2)) < 0.08 ? 15 : 0;
        U.moveSvgText(o[1], cx + c * (L + 13) - Math.abs(sn2) * off, cy - sn2 * (L + 13) - Math.abs(c) * off);
      });

      // panel values
      Nv.set(0, 0, { html: fmt(n[0]), state: "plain", quiet: true }); Nv.set(1, 0, { html: fmt(n[1]), state: "plain", quiet: true });
      Tv.set(0, 0, { html: fmt(isZ(T[0], m) ? 0 : T[0]), state: "plain", quiet: true }); Tv.set(1, 0, { html: fmt(isZ(T[1], m) ? 0 : T[1]), state: "plain", quiet: true });
      lineSn.innerHTML = "<span style='color:" + (snD > 0 ? "var(--mw-pos)" : snD < 0 ? "var(--mw-neg)" : "inherit") + "'>" + fm(U, "σ_n") + " = " + fmt(snD) + "</span>";
      lineTau.innerHTML = "<span style='color:var(--mw-shear)'>" + fm(U, "τ") + " = " + fmt(tauD) + "</span> <span class='pg-unit'>" + unit + "</span>";
      vI.innerHTML = fm(U, "σ_I") + " = " + fmt(allZero ? 0 : P.I);
      vII.innerHTML = fm(U, "σ_II") + " = " + fmt(allZero ? 0 : P.II) + " <span class='pg-unit'>" + unit + "</span>";
      let a = deg(P.ang); if (a < 0) a += 180;
      vAng.innerHTML = showP ? fm(U, "\\vec{E}_I") + MW.T(" à ", " at ") + fmt(Math.round(a * 10) / 10) + MW.T("° de ") + fm(U, "\\vec{e}_x") : MW.T("toutes les directions sont principales");
      Array.prototype.forEach.call(rowAlign.children, function (b) { b.disabled = !showP; });
      vVM.innerHTML = fm(U, "σ_VM") + " = " + fmt(vonMises(P));
      vTm.innerHTML = fm(U, "τ_max") + " = " + fmt(P.R);
      vTr.innerHTML = fm(U, "tr \\tens{σ}") + " = " + fmt(s.xx + s.yy) + " <span class='pg-unit'>" + unit + "</span>";

      // Mohr
      const lo = Math.min(0, P.II), hi = Math.max(0, P.I), span = hi - lo;
      msvg.style.opacity = allZero ? 0.35 : 1;
      if (!allZero) {
        const sc = Math.min(320 / span, P.R > 0 ? 84 / P.R : Infinity);
        const X = function (v) { return 30 + (320 - span * sc) / 2 + (v - lo) * sc; };
        const zx = X(0);
        mo.vax.set(zx, 205, zx, 6, { head: 8 });
        U.moveSvgText(mo.tau, zx - 9, 9); U.moveSvgText(mo.zero, zx - 7, oy - 9);
        mo.circle.setAttribute("cx", X(P.c)); mo.circle.setAttribute("cy", oy); mo.circle.setAttribute("r", Math.max(P.R * sc, 0.01));
        const px = [X(s.xx), oy - s.xy * sc], py = [X(s.yy), oy + s.xy * sc];
        mo.ptX.setAttribute("cx", px[0]); mo.ptX.setAttribute("cy", px[1]);
        mo.ptY.setAttribute("cx", py[0]); mo.ptY.setAttribute("cy", py[1]);
        mo.diam.setAttribute("x1", px[0]); mo.diam.setAttribute("y1", px[1]); mo.diam.setAttribute("x2", py[0]); mo.diam.setAttribute("y2", py[1]);
        // "x" / "y" next to the face points, radially outside the circle
        [[mo.labX, px], [mo.labY, py]].forEach(function (o) {
          const dx = o[1][0] - X(P.c), dy = o[1][1] - oy, L = Math.hypot(dx, dy) || 1;
          const lx = o[1][0] + dx / L * 13, ly = o[1][1] + dy / L * 13;
          U.moveSvgText(o[0], lx, ly);
          if (P.R > 1e-9 * m && Math.abs(lx - zx + 7) < 13 && Math.abs(ly - oy + 9) < 13) U.moveSvgText(mo.zero, zx - 7, oy - 21);   // clear of the « 0 »
        });
        const pf = [X(snD), oy - tauD * sc];
        mo.pt.setAttribute("cx", pf[0]); mo.pt.setAttribute("cy", pf[1]);
        mo.rad.setAttribute("x1", X(P.c)); mo.rad.setAttribute("y1", oy); mo.rad.setAttribute("x2", pf[0]); mo.rad.setAttribute("y2", pf[1]);
        mo.mI.setAttribute("cx", X(P.I)); mo.mI.setAttribute("cy", oy);
        mo.mII.setAttribute("cx", X(P.II)); mo.mII.setAttribute("cy", oy);
        // value labels under the axis, outside the circle when there is room
        U.setSvgText(mo.lI, "σ_I = " + fmt(P.I)); U.setSvgText(mo.lII, "σ_II = " + fmt(P.II));
        const xI = X(P.I), xII = X(P.II), tight = (xI - xII) < 150;
        mo.lI.setAttribute("text-anchor", xI < 290 ? "start" : "end");
        U.moveSvgText(mo.lI, xI < 290 ? xI + 5 : xI - 5, oy + (tight && xI >= 290 ? -11 : 15));
        mo.lII.setAttribute("text-anchor", xII > 90 ? "end" : "start");
        U.moveSvgText(mo.lII, xII > 90 ? xII - 5 : xII + 5, oy + (tight && xII <= 90 ? -11 : 15));
        const showFaces = P.R > 1e-9 * m;
        [mo.ptX, mo.ptY, mo.labX, mo.labY, mo.diam].forEach(function (e) { e.style.display = showFaces ? "" : "none"; });
      }
      [mo.circle, mo.pt, mo.rad, mo.mI, mo.mII, mo.lI, mo.lII, mo.ptX, mo.ptY, mo.labX, mo.labY, mo.diam].forEach(function (e) { if (allZero) e.style.display = "none"; else if (e !== mo.ptX && e !== mo.ptY && e !== mo.labX && e !== mo.labY && e !== mo.diam) e.style.display = ""; });

      // status
      const iso = !allZero && P.R <= 1e-9 * m;
      let msg;
      if (allZero) msg = MW.T("Pour l'instant ") + fm(U, "\\tens{σ} = 0") + MW.T(" : aucune contrainte. Tapez une valeur dans la matrice, ou choisissez un état ci-dessous.");
      else if (iso) msg = (P.c > 0 ? MW.T("Tension") : MW.T("Pression")) + MW.T(" <b>isotrope dans le plan</b> : toutes les directions sont principales, il n'y a <b>aucun cisaillement</b> quelle que soit la facette (le cercle de Mohr est réduit à un point).");
      else if (tauD === 0) msg = MW.T("<b style='color:var(--mw-T)'>Facette principale</b> : ") + fm(U, "\\vec{T}") + MW.T(" est parallèle à ") + fm(U, "\\vec{n}") + MW.T(", τ = 0. Le point est sur l'axe du cercle de Mohr.");
      else if (snD === 0) msg = MW.T("Sur cette facette ") + fm(U, "\\vec{T}") + MW.T(" est <b>purement tangent</b> : du cisaillement seul (σ<sub>n</sub> = 0).");
      else msg = MW.T("Faites tourner la facette (θ, curseur ou point jaune) : σ<sub>n</sub> et τ changent, alors que ") + fm(U, "\\tens{σ}") + MW.T(" ne change pas. Survolez une valeur pour voir le calcul.");
      st.base(msg);
    }

    /* ---------- presets & links ---------- */
    const PRESETS = [
      [MW.T("Repos"), [0, 0, 0]], [MW.T("Traction x"), [10, 0, 0]], [MW.T("Compression x"), [-10, 0, 0]], [MW.T("Biaxial"), [10, 0, 5]],
      [MW.T("Équibiaxial"), [10, 0, 10]], [MW.T("Pression"), [-10, 0, -10]], [MW.T("Cisaillement pur"), [0, 10, 0]], [MW.T("Quelconque"), [8, 4, -2]]
    ];
    function setSigma(v) { s.xx = v[0]; s.xy = v[1]; s.yy = v[2]; Ms.set([[s.xx, s.xy], [s.xy, s.yy]]); render(); }
    labelRow(U, F.buttons(F.foot, PRESETS.map(function (p) { return { label: p[0], click: function () { setSigma(p[1]); } }; })), MW.T("États :"));
    if (hasTarget("pg-hooke")) {
      F.buttons(F.foot, [{ label: MW.T("Envoyer ce ") + fm(U, "\\tens{σ}") + MW.T(" vers la loi de comportement ↓"), title: MW.T("Calculer la déformation produite par ce σ"),
        click: function () { sendTo("pg-hooke", { sigma: [s.xx, s.xy, s.yy] }, toast); } }]);
    }
    root._pgReceive = function (d) {
      if (d.sigma) { setSigma(d.sigma); toast(MW.T("σ reçu de la loi de comportement : tournez la facette, cherchez les directions principales.")); }
    };
    render();
  });

  /* =====================================================================
     2. pg-transformation — F typed in → deformed square, C, J, e, ε
     ===================================================================== */
  MW.register("pg-transformation", function (root, opts, U) {
    const init = parseList(U.attr(root, "F", U.attr(root, "f", "")), 4) || [1, 0, 0, 1];
    const F = U.frame(root, MW.T("Labo numérique · la transformation en chiffres"),
      MW.T("Tapez les termes de ") + fm(U, "\\tens{F}") + MW.T(" (ou de ") + fm(U, "∇\\vec{u}") + MW.T(") · ↑ ↓ pour les faire varier"));
    F.body.style.alignItems = "flex-start";
    let Fm = [[init[0], init[1]], [init[2], init[3]]];
    let input = "F";                          // what the student types: "F" or "grad" (∇u = F − 1)
    const isI = function (A) { return Math.abs(A[0][0] - 1) < 1e-12 && Math.abs(A[1][1] - 1) < 1e-12 && Math.abs(A[0][1]) < 1e-12 && Math.abs(A[1][0]) < 1e-12; };
    const z = function (v) { return Math.abs(v) < 1e-10 ? 0 : v; };

    /* ---------- drawing ---------- */
    const W = 440, Hh = 380;
    const svg = F.svg(W, Hh);
    U.arrow(svg, "", "var(--mw-ink)").set(22, 362, 62, 362, { head: 8 });
    U.arrow(svg, "", "var(--mw-ink)").set(22, 362, 22, 322, { head: 8 });
    U.svgText(svg, 70, 362, "E_x", { vec: true, anchor: "start", cls: "small" });
    U.svgText(svg, 22, 311, "E_y", { vec: true, cls: "small" });
    const scaleNote = U.svgText(svg, W - 6, 362, "", { cls: "ui", anchor: "end" });
    const gRef = U.s("g", {}, svg), gDef = U.s("g", {}, svg), gVec = U.s("g", {}, svg);
    const refSq = U.s("polygon", { class: "ref" }, gRef);
    const refCirc = U.s("path", { class: "ref", opacity: 0.6 }, gRef);
    const body = U.s("polygon", { class: "body" }, gDef);
    const GRID = [0.25, 0.5, 0.75];
    const gridEls = GRID.concat(GRID).map(function () { const l = U.s("line", { "stroke-width": 1 }, gDef); l.style.stroke = "var(--mw-ink)"; l.style.opacity = 0.3; return l; });
    const ell = U.s("path", { fill: "none", "stroke-width": 1.8 }, gDef); ell.style.stroke = "var(--mw-u)";
    const arc = U.s("path", { fill: "none", "stroke-width": 1.8 }, gVec); arc.style.stroke = "var(--mw-shear)";
    const arcLab = U.svgText(gVec, 0, 0, "", { cls: "small", color: "var(--mw-shear)" });
    const vA = U.arrow(gVec, "", "var(--mw-a)"), vB = U.arrow(gVec, "", "var(--mw-b)");
    const labA = U.svgText(gVec, 0, 0, "a", { vec: true, color: "var(--mw-a)" });
    const labB = U.svgText(gVec, 0, 0, "b", { vec: true, color: "var(--mw-b)" });
    const dotA = U.s("circle", { r: 3.5 }, gVec); dotA.style.fill = "var(--mw-ink)";

    /* ---------- panel ---------- */
    const st = statusLine(F);
    F.panel.removeChild(st.el);               // re-attached at the end of the panel
    const rowIn = F.buttons(F.panel, [
      { label: MW.T("Je tape ") + fm(U, "\\tens{F}"), click: function () { setInput("F"); } },
      { label: MW.T("Je tape ") + fm(U, "∇\\vec{u} = \\tens{F} − \\tens{1}"), click: function () { setInput("grad"); } }
    ]);
    const namesF = [["F_xx", "F_xy"], ["F_yx", "F_yy"]];
    const Me = editMatrix(U, 2, {
      label: "\\tens{F}", vals: Fm, step: 0.05, sym: false, aria: namesF,
      stateOf: function (i, j, v) {
        const id = input === "F" ? (i === j ? 1 : 0) : 0;
        return Math.abs(v - id) < 1e-12 ? (input === "F" && i === j ? "one" : "zero") : "on";
      },
      onChange: function () {
        Fm = Me.vals.map(function (r, i) { return r.map(function (v, j) { return input === "F" ? v : v + (i === j ? 1 : 0); }); });
        render();
      },
      onFocus: function (i, j) {
        const col = j === 0 ? "\\vec{a} = \\tens{F}·\\vec{E}_x" : "\\vec{b} = \\tens{F}·\\vec{E}_y";
        st.show((input === "F" ? fm(U, namesF[i][j]) : fm(U, "∂u_" + "xy"[i] + "/∂" + "XY"[j])) + MW.T(" : la ") + (j === 0 ? MW.T("1<sup>re</sup>") : MW.T("2<sup>e</sup>")) +
          MW.T(" colonne de ") + fm(U, "\\tens{F}") + MW.T(" donne ") + fm(U, col) + " (" + (j === 0 ? MW.T("côté horizontal") : MW.T("côté vertical")) + MW.T(" du carré, en ") + (j === 0 ? MW.T("vert") : MW.T("rose")) + ").");
      }
    });
    Me.inputs.forEach(function (r) { r.forEach(function (inp) { inp.addEventListener("blur", function () { st.clear(); }); }); });
    F.panel.appendChild(Me.el);
    const lineJ = U.h("div", { class: "mw-row" });
    const vJ = U.h("span", { class: "pg-val" }), pillJ = U.h("span", { class: "mw-pill" });
    lineJ.appendChild(vJ); lineJ.appendChild(pillJ);
    F.panel.appendChild(lineJ);

    const secC = section(U, F.panel, MW.T("Dilatations : ") + fm(U, "\\tens{C} = <sup>t</sup>\\tens{F} \\tens{F}"));
    const MC = outMatrix(U, 2, "\\tens{C}");
    secC.appendChild(MC.el);
    const lineL = U.h("div", { class: "mw-row" }), lineL2 = U.h("div", { class: "mw-row" });
    const vLx = U.h("span", { class: "pg-val" }), vLy = U.h("span", { class: "pg-val" }), vTh = U.h("span", { class: "pg-val" }), vLp = U.h("span", { class: "pg-val" });
    lineL.appendChild(vLx); lineL.appendChild(vLy); lineL.appendChild(vTh); lineL2.appendChild(vLp);
    secC.appendChild(lineL); secC.appendChild(lineL2);

    const secE = section(U, F.panel, MW.T("Déformations : exactes et linéarisées"));
    /* the exact measure compared with ε. s: symbol, lab: definition, f: function of a principal stretch,
       cur: written in the current configuration (directions of V) instead of the reference one (U) */
    const MEAS = {
      green: { btn: "Green-Lagrange", s: "\\tens{e}", lab: "\\tens{e} = ½(\\tens{C} − \\tens{1})", f: function (x) { return (x * x - 1) / 2; }, ft: function (x) { return "½(" + x + "^2 − 1)"; } },
      biot: { btn: "Biot", s: "\\tens{e}_B", ix: "B", lab: "\\tens{e}_B = \\tens{U} − \\tens{1}", f: function (x) { return x - 1; }, ft: function (x) { return x + " − 1"; } },
      hencky: { btn: "Hencky " + fm(U, "ln \\tens{U}"), s: "\\tens{e}_H", ix: "H", lab: "\\tens{e}_H = ln \\tens{U}", f: Math.log, ft: function (x) { return "ln " + x; } },
      henckyV: { btn: "Hencky " + fm(U, "ln \\tens{V}"), cur: true, s: "\\tens{e}_H", ix: "H", lab: "\\tens{e}_H = ln \\tens{V}", f: Math.log, ft: function (x) { return "ln " + x; } },
      almansi: { btn: "Almansi", cur: true, s: "\\tens{e}_A", ix: "A", lab: "\\tens{e}_A = ½(\\tens{1} − \\tens{V}^{−2})", f: function (x) { return (1 - 1 / (x * x)) / 2; }, ft: function (x) { return "½(1 − 1/" + x + "^2)"; } }
    };
    let meas = MEAS[U.attr(root, "mesure", "green")] ? U.attr(root, "mesure", "green") : "green";
    const rowM = F.buttons(secE, Object.keys(MEAS).map(function (key) { return { label: MEAS[key].btn, click: function () { meas = key; showMeasure(); render(); } }; }));
    rowM.classList.add("pg-mesures");
    const confE = U.h("div", { class: "pg-unit" });
    secE.appendChild(confE);
    const rowE = U.h("div", { class: "mw-row" });
    const ME = outMatrix(U, 2, "\\tens{e} = ½(\\tens{C} − \\tens{1})"), MEps = outMatrix(U, 2, "\\tens{ε}");
    rowE.appendChild(ME.el); rowE.appendChild(MEps.el);
    secE.appendChild(rowE);
    const lineSmall = U.h("div", { class: "mw-row" });
    const vG = U.h("span", { class: "pg-val" }), pillS = U.h("span", { class: "mw-pill" });
    lineSmall.appendChild(vG); lineSmall.appendChild(pillS);
    secE.appendChild(lineSmall);
    F.panel.appendChild(st.el);
    const toast = F.toast();

    /* ---------- explanations ---------- */
    const C = function () { return [[Fm[0][0] * Fm[0][0] + Fm[1][0] * Fm[1][0], Fm[0][0] * Fm[0][1] + Fm[1][0] * Fm[1][1]],
                                     [Fm[0][0] * Fm[0][1] + Fm[1][0] * Fm[1][1], Fm[0][1] * Fm[0][1] + Fm[1][1] * Fm[1][1]]]; };
    const Jf = function () { return Fm[0][0] * Fm[1][1] - Fm[0][1] * Fm[1][0]; };
    const Gr = function () { return [[Fm[0][0] - 1, Fm[0][1]], [Fm[1][0], Fm[1][1] - 1]]; };
    const EPS = function () { const g = Gr(); return [[g[0][0], (g[0][1] + g[1][0]) / 2], [(g[0][1] + g[1][0]) / 2, g[1][1]]]; };
    // U² = C = ᵗF·F (reference directions), V² = F·ᵗF (current directions): same principal values λ², rotated directions
    const princ = function () {
      const m = MEAS[meas], c = C();
      const P = m.cur ? principal(Fm[0][0] * Fm[0][0] + Fm[0][1] * Fm[0][1], Fm[0][0] * Fm[1][0] + Fm[0][1] * Fm[1][1], Fm[1][0] * Fm[1][0] + Fm[1][1] * Fm[1][1]) : principal(c[0][0], c[0][1], c[1][1]);
      return { I: Math.sqrt(Math.max(P.I, 0)), II: Math.sqrt(Math.max(P.II, 0)), ang: P.ang };
    };
    const Eg = function () {
      const c = C(), m = MEAS[meas];
      if (meas === "green") return [[(c[0][0] - 1) / 2, c[0][1] / 2], [c[0][1] / 2, (c[1][1] - 1) / 2]];
      const P = princ(), a = m.f(P.I), b = m.f(P.II), co = Math.cos(P.ang), si = Math.sin(P.ang);
      if (Math.abs(a - b) < 1e-12) return [[a, 0], [0, a]];           // no preferred direction (rest, rotation, swelling)
      return [[a * co * co + b * si * si, (a - b) * co * si], [(a - b) * co * si, a * si * si + b * co * co]];
    };
    function showMeasure() {
      const m = MEAS[meas];
      ME.el.querySelector(".mw-matlabel").innerHTML = fm(U, m.lab);
      Object.keys(MEAS).forEach(function (key, q) { rowM.children[q].classList.toggle("active", key === meas); rowM.children[q].setAttribute("aria-pressed", key === meas); });
      confE.innerHTML = m.cur ? MW.T("configuration <b>actuelle</b> : directions du tissu déformé", "<b>current</b> configuration: directions of the deformed tissue")
        : MW.T("configuration de <b>référence</b> : directions du tissu au repos", "<b>reference</b> configuration: directions of the tissue at rest");
    }
    const k = "xy";
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      explainOn(MC.cell(i, j), st, function () {
        const c = C();
        return fm(U, "C_" + k[i] + k[j] + " = F_x" + k[i] + " F_x" + k[j] + " + F_y" + k[i] + " F_y" + k[j]) + " = " +
          fp(Fm[0][i]) + " × " + fp(Fm[0][j]) + " + " + fp(Fm[1][i]) + " × " + fp(Fm[1][j]) + " = <b>" + fmt(z(c[i][j])) + "</b>" +
          (i === j ? " = " + fm(U, "λ_" + k[i] + "^2") + MW.T(" : carré de l'étirement du côté ") + (i ? MW.T("vertical") : MW.T("horizontal")) + "." : MW.T(" : produit scalaire ") + fm(U, "\\vec{a}·\\vec{b}") + MW.T(" (glissement)."));
      });
      explainOn(ME.cell(i, j), st, function () {
        const c = C(), m = MEAS[meas];
        if (meas !== "green") {
          const P = princ(), one = function (n, v) { return fm(U, m.ft("λ_" + n)) + " = " + fmt(z(m.f(v))); };
          return MW.T("Dans les directions principales : ", "In the principal directions: ") + one("I", P.I) + MW.T(" et ", " and ") + one("II", P.II) +
            MW.T(". Écrit selon x et y : ", ". Written along x and y: ") + U.fm("e_{" + m.ix + "," + k[i] + k[j] + "}") + " = <b>" + fmt(z(Eg()[i][j])) + "</b>.";
        }
        return fm(U, "e_" + k[i] + k[j] + " = ½(C_" + k[i] + k[j] + (i === j ? " − 1" : "") + ")") + " = ½(" + fmt(c[i][j]) + (i === j ? " − 1" : "") + ") = <b>" + fmt(z(Eg()[i][j])) + MW.T("</b> (exact, ne voit pas les rotations)");
      });
      explainOn(MEps.cell(i, j), st, function () {
        const g = Gr();
        return i === j
          ? fm(U, "ε_" + k[i] + k[i] + " = ∂u_" + k[i] + "/∂" + "XY"[i] + " = F_" + k[i] + k[i] + " − 1") + " = " + fmt(Fm[i][i]) + " − 1 = <b>" + fmt(z(g[i][i])) + "</b>"
          : fm(U, "ε_xy = ½(∂u_x/∂Y + ∂u_y/∂X) = ½(F_xy + F_yx)") + " = ½(" + fmt(Fm[0][1]) + " + " + fp(Fm[1][0]) + ") = <b>" + fmt(z(EPS()[0][1])) + "</b>";
      });
    }
    explainOn(vJ, st, function () {
      return fm(U, "J = det \\tens{F} = F_xx F_yy − F_xy F_yx") + " = " + fp(Fm[0][0]) + " × " + fp(Fm[1][1]) + " − " + fp(Fm[0][1]) + " × " + fp(Fm[1][0]) + " = <b>" + fmt(z(Jf())) + MW.T("</b> : aire déformée / aire initiale.");
    });
    const lamTxt = function (i) { return function () { const c = C(); return fm(U, "λ_" + k[i] + " = \\sqrt{C_" + k[i] + k[i] + "}") + " = " + fm(U, "\\sqrt{" + fmt(c[i][i]) + "}") + " = <b>" + fmt(Math.sqrt(c[i][i])) + MW.T("</b> : longueur finale / longueur initiale du côté ") + (i ? MW.T("vertical (rose).") : MW.T("horizontal (vert).")); }; };
    explainOn(vLx, st, lamTxt(0)); explainOn(vLy, st, lamTxt(1));
    explainOn(vTh, st, function () { const c = C();
      return MW.T("Glissement : ") + fm(U, "sin γ = \\frac{C_xy}{\\sqrt{C_xx C_yy}}") + " = " + fm(U, "\\frac{" + fmt(z(c[0][1])) + "}{" + fmt(Math.sqrt(c[0][0] * c[1][1])) + "}") + MW.T(" ; l'angle droit devient ") + fm(U, "90° − γ") + MW.T(" (arc violet)."); });
    explainOn(vLp, st, function () {
      return MW.T("Dilatations principales : étirements maximal et minimal, selon les axes de l'<b style='color:var(--mw-u)'>ellipse</b> (image du cercle). ") + fm(U, "λ_I λ_II = J") + ".";
    });
    explainOn(vG, st, function () {
      return MW.T("Hypothèse des petites transformations : ") + fm(U, "‖∇\\vec{u}‖ ≪ 1") + MW.T(". On regarde le plus grand terme de ") + fm(U, "∇\\vec{u} = \\tens{F} − \\tens{1}") + MW.T(" ; on parle de « petit » en dessous de 0,1 (voire 0,01).");
    });

    /* ---------- view: fit reference + deformed shapes ---------- */
    let view = { s: 150, ox: 0, oy: 0 };
    function fit() {
      const pts = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const all = pts.concat(pts.map(mapF));
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      all.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      const AX0 = 60, AX1 = W - 28, AY0 = 26, AY1 = Hh - 58, aw = AX1 - AX0, ah = AY1 - AY0;
      const sc = Math.min(150, aw / Math.max(x1 - x0, 1e-6), ah / Math.max(y1 - y0, 1e-6));
      view = { s: sc, ox: AX0 + (aw - (x1 - x0) * sc) / 2 - x0 * sc, oy: AY0 + (ah - (y1 - y0) * sc) / 2 + y1 * sc };
    }
    const mapF = function (p) { return [Fm[0][0] * p[0] + Fm[0][1] * p[1], Fm[1][0] * p[0] + Fm[1][1] * p[1]]; };
    const S = function (p) { return [view.ox + p[0] * view.s, view.oy - p[1] * view.s]; };
    const pts = function (list) { return list.map(function (p) { return S(p).map(function (v) { return v.toFixed(1); }).join(","); }).join(" "); };
    const circlePts = function (map) {
      let d = "";
      for (let q = 0; q <= 48; q++) {
        const a = q / 48 * 2 * Math.PI, p = [0.5 + 0.32 * Math.cos(a), 0.5 + 0.32 * Math.sin(a)];
        const r = S(map ? mapF(p) : p);
        d += (q ? " L" : "M") + r[0].toFixed(1) + "," + r[1].toFixed(1);
      }
      return d;
    };

    /* ---------- render ---------- */
    function render() {
      fit();
      const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
      refSq.setAttribute("points", pts(sq));
      refCirc.setAttribute("d", circlePts(false) + " Z");
      body.setAttribute("points", pts(sq.map(mapF)));
      const J = z(Jf());
      body.style.fill = J <= 0 ? "color-mix(in srgb, var(--mw-pos) 30%, transparent)" : "";
      GRID.forEach(function (g, q) {
        const a1 = S(mapF([g, 0])), a2 = S(mapF([g, 1])), b1 = S(mapF([0, g])), b2 = S(mapF([1, g]));
        const l1 = gridEls[q], l2 = gridEls[q + GRID.length];
        l1.setAttribute("x1", a1[0]); l1.setAttribute("y1", a1[1]); l1.setAttribute("x2", a2[0]); l1.setAttribute("y2", a2[1]);
        l2.setAttribute("x1", b1[0]); l2.setAttribute("y1", b1[1]); l2.setAttribute("x2", b2[0]); l2.setAttribute("y2", b2[1]);
      });
      ell.setAttribute("d", circlePts(true) + " Z");
      const O = S([0, 0]), a = [Fm[0][0], Fm[1][0]], b = [Fm[0][1], Fm[1][1]];
      const A2 = S(a), B2 = S(b);
      dotA.setAttribute("cx", O[0]); dotA.setAttribute("cy", O[1]);
      vA.set(O[0], O[1], A2[0], A2[1], { head: 11 }); vB.set(O[0], O[1], B2[0], B2[1], { head: 11 });
      const la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
      const place = function (lab, v, l, P) { lab.style.display = l * view.s > 14 ? "" : "none"; if (lab._vec) lab._vec.style.display = lab.style.display; if (l > 0) U.moveSvgText(lab, P[0] + v[0] / l * 15, P[1] - v[1] / l * 15); };
      place(labA, a, la, A2); place(labB, b, lb, B2);
      // angle between a and b
      if (la * view.s > 20 && lb * view.s > 20) {
        const a0 = Math.atan2(a[1], a[0]), phi = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
        let d = "", r = 24;
        for (let q = 0; q <= 20; q++) { const t = a0 + phi * q / 20; d += (q ? " L" : "M") + (O[0] + r * Math.cos(t)).toFixed(1) + "," + (O[1] - r * Math.sin(t)).toFixed(1); }
        arc.setAttribute("d", d); arc.style.display = "";
        const tm = a0 + phi / 2;
        U.setSvgText(arcLab, fmt(Math.round(Math.abs(deg(phi)) * 10) / 10) + "°");
        U.moveSvgText(arcLab, O[0] + 44 * Math.cos(tm), O[1] - 44 * Math.sin(tm));
        arcLab.style.display = "";
      } else { arc.style.display = "none"; arcLab.style.display = "none"; }
      U.setSvgText(scaleNote, view.s < 149 ? MW.T("vue réduite pour tout montrer") : "");

      // panel
      const c = C(), e = Eg(), ep = EPS(), g = Gr();
      vJ.innerHTML = fm(U, "J = det \\tens{F}") + " = " + fmt(J);
      pillJ.className = "mw-pill " + (J <= 0 ? "warn" : "ok");
      pillJ.textContent = J <= 0 ? MW.T("impossible : matière retournée ou écrasée") : (Math.abs(J - 1) < 1e-6 ? MW.T("aire conservée") : (J > 1 ? MW.T("l'aire augmente") : MW.T("l'aire diminue")));
      MC.show(c.map(function (r) { return r.map(z); }), function (i, j, v) { return i === j ? (Math.abs(v - 1) < 1e-10 ? "one" : (v > 1 ? "pos" : "neg")) : stateTensor(i, j, v, 1e-10); });
      ME.show(e.map(function (r) { return r.map(z); }), function (i, j, v) { return stateTensor(i, j, v, 1e-10); });
      MEps.show(ep.map(function (r) { return r.map(z); }), function (i, j, v) { return stateTensor(i, j, v, 1e-10); });
      vLx.innerHTML = fm(U, "λ_x") + " = " + fmt(Math.sqrt(c[0][0]));
      vLy.innerHTML = fm(U, "λ_y") + " = " + fmt(Math.sqrt(c[1][1]));
      const sinT = c[0][0] * c[1][1] > 0 ? z(c[0][1]) / Math.sqrt(c[0][0] * c[1][1]) : 0;
      vTh.innerHTML = fm(U, "γ") + " = " + fmt(Math.round(deg(Math.asin(Math.max(-1, Math.min(1, sinT)))) * 10) / 10) + "°";
      const P = principal(c[0][0], c[0][1], c[1][1]);
      vLp.innerHTML = fm(U, "λ_I") + " = " + fmt(Math.sqrt(Math.max(P.I, 0))) + " &nbsp; " + fm(U, "λ_II") + " = " + fmt(Math.sqrt(Math.max(P.II, 0)));
      const gmax = Math.max(Math.abs(g[0][0]), Math.abs(g[0][1]), Math.abs(g[1][0]), Math.abs(g[1][1]));
      vG.innerHTML = MW.T("plus grand terme de ") + fm(U, "∇\\vec{u}") + " : " + fmt(z(gmax));
      pillS.className = "mw-pill " + (gmax <= 0.1 ? "ok" : "warn");
      pillS.textContent = gmax === 0 ? MW.T("rien ne bouge") : (gmax <= 0.01 ? MW.T("très petit : ε ≈ e") : (gmax <= 0.1 ? MW.T("petit : ε ≈ e") : MW.T("pas petit : ε ≠ e")));

      // status
      const es = MEAS[meas].s;                             // symbol of the exact measure on display
      const rot = !isI(Fm) && Math.abs(c[0][0] - 1) < 1e-9 && Math.abs(c[1][1] - 1) < 1e-9 && Math.abs(c[0][1]) < 1e-9 && J > 0;
      const epsMax = Math.max(Math.abs(ep[0][0]), Math.abs(ep[0][1]), Math.abs(ep[1][1]));
      let msg;
      if (isI(Fm)) msg = fm(U, "\\tens{F} = \\tens{1}") + MW.T(" : rien ne bouge, ") + fm(U, "\\tens{C} = \\tens{1}") + ", " + fm(U, es + " = \\tens{ε} = 0") + MW.T(". Changez un terme, ou choisissez une transformation ci-dessous.");
      else if (J <= 0) msg = MW.T("<b style='color:var(--mw-pos)'>J ≤ 0</b> : le carré serait retourné (ou écrasé). C'est physiquement impossible : ") + fm(U, "det \\tens{F}") + MW.T(" doit rester positif.");
      else if (rot) msg = MW.T("<b>Rotation pure</b> : longueurs et angles conservés, ") + fm(U, "\\tens{C} = \\tens{1}") + MW.T(" et ") + fm(U, es + " = 0") + MW.T(" (exact)… ") +
        (epsMax > 1e-10 ? MW.T("mais ") + fm(U, "\\tens{ε} ≠ 0") + MW.T(" : la version linéarisée « voit » une déformation qui n'existe pas. Essayez 10° puis 45°.") : MW.T("et ") + fm(U, "\\tens{ε} = 0") + ".");
      else if (gmax > 0.1) msg = MW.T("Grandes transformations : ") + fm(U, "\\tens{ε}") + MW.T(" s'écarte de ") + fm(U, es) + MW.T(". Seuls ") + fm(U, "\\tens{C}") + MW.T(" et ") + fm(U, es) + MW.T(" sont fiables ici.");
      else msg = MW.T("Les colonnes de ") + fm(U, "\\tens{F}") + MW.T(" sont les côtés ") + fm(U, "\\vec{a}") + MW.T(" et ") + fm(U, "\\vec{b}") + MW.T(" du carré déformé. Survolez un terme de ") + fm(U, "\\tens{C}") + ", " + fm(U, es) + MW.T(" ou ") + fm(U, "\\tens{ε}") + MW.T(" pour voir le calcul.");
      st.base(msg);
    }

    function setInput(mode) {
      input = mode;
      Me.setLabel(mode === "F" ? "\\tens{F}" : "∇\\vec{u}");
      Me.set(Fm.map(function (r, i) { return r.map(function (v, j) { return mode === "F" ? v : nice(v - (i === j ? 1 : 0)); }); }));
      Array.prototype.forEach.call(rowIn.children, function (b, q) { b.classList.toggle("active", (q === 0) === (mode === "F")); });
    }
    function setF(A) { Fm = A.map(function (r) { return r.slice(); }); setInput(input); render(); }
    const c10 = Math.cos(rad(10)), s10 = Math.sin(rad(10)), c45 = Math.SQRT1_2;
    const PRESETS = [
      [MW.T("Repos"), [[1, 0], [0, 1]]], [MW.T("Allongement 10 %"), [[1.1, 0], [0, 1]]], [MW.T("Allongement 50 %"), [[1.5, 0], [0, 1]]],
      [MW.T("Sans changement d'aire"), [[1.25, 0], [0, 0.8]]], [MW.T("Glissement"), [[1, 0.3], [0, 1]]],
      [MW.T("Rotation 10°"), [[c10, -s10], [s10, c10]]], [MW.T("Rotation 45°"), [[c45, -c45], [c45, c45]]]
    ];
    labelRow(U, F.buttons(F.foot, PRESETS.map(function (p) { return { label: p[0], click: function () { setF(p[1]); } }; })), MW.T("Transformations :"));
    if (hasTarget("pg-hooke")) {
      F.buttons(F.foot, [{ label: MW.T("Envoyer ce ") + fm(U, "\\tens{ε}") + MW.T(" vers la loi de comportement ↓"), title: MW.T("Calculer les contraintes que la loi de Hooke associe à ce ε"),
        click: function () {
          const ep = EPS(), g = Gr();
          const gmax = Math.max(Math.abs(g[0][0]), Math.abs(g[0][1]), Math.abs(g[1][0]), Math.abs(g[1][1]));
          sendTo("pg-hooke", { epsilon: [z(ep[0][0]), z(ep[0][1]), z(ep[1][1])], large: gmax > 0.1, rotation: Math.abs(C()[0][0] - 1) < 1e-9 && Math.abs(C()[1][1] - 1) < 1e-9 && Math.abs(C()[0][1]) < 1e-9 && !isI(Fm) }, toast);
        } }]);
    }
    setInput("F");
    showMeasure();
    render();
  });

  /* =====================================================================
     3. pg-hooke — isotropic linear elasticity, plane stress
     ===================================================================== */
  MW.register("pg-hooke", function (root, opts, U) {
    const unit = U.attr(root, "unite", "kPa");
    const eUnit = ENERGY[unit] || unit;
    let E = parse(U.attr(root, "E", U.attr(root, "e", "100"))); if (!isFinite(E)) E = 100;
    let nu = parse(U.attr(root, "nu", "0.3")); if (!isFinite(nu)) nu = 0.3;
    let mode = U.attr(root, "mode", "sigma") === "epsilon" ? "epsilon" : "sigma";
    const s0 = parseList(U.attr(root, "sigma", ""), 3) || [0, 0, 0];
    const e0 = parseList(U.attr(root, "epsilon", ""), 3) || [0, 0, 0];
    let sig = { xx: s0[0], xy: s0[1], yy: s0[2] }, eps = { xx: e0[0], xy: e0[1], yy: e0[2] };
    let amp = 1, warnF = null;               // warnF: ε received from the F playground (large / rotation)
    const F = U.frame(root, MW.T("Labo numérique · loi de comportement élastique (Hooke, isotrope)"),
      MW.T("Réglez ") + fm(U, "E") + ", " + fm(U, "ν") + MW.T(", puis tapez ") + fm(U, "\\tens{σ}") + MW.T(" ou ") + fm(U, "\\tens{ε}") + MW.T(" · ↑ ↓ pour faire varier"));
    F.body.style.alignItems = "flex-start";

    /* ---------- drawing ---------- */
    const W = 440, Hh = 340, cx = 220, cy = 158, h = 82;
    const svg = F.svg(W, Hh);
    U.arrow(svg, "", "var(--mw-ink)").set(22, 322, 62, 322, { head: 8 });
    U.arrow(svg, "", "var(--mw-ink)").set(22, 322, 22, 282, { head: 8 });
    U.svgText(svg, 70, 322, "x", { anchor: "start" });
    U.svgText(svg, 22, 271, "y");
    const ampNote = U.svgText(svg, W - 6, 322, "", { cls: "ui", anchor: "end" });
    const ampNote2 = U.svgText(svg, W - 6, 307, "", { cls: "ui", anchor: "end" });
    U.s("rect", { x: cx - h, y: cy - h, width: 2 * h, height: 2 * h, class: "ref" }, svg);
    const body = U.s("polygon", { class: "body" }, svg);
    const gridEls = [-0.5, 0, 0.5, -0.5, 0, 0.5].map(function () { const l = U.s("line", { "stroke-width": 1 }, svg); l.style.stroke = "var(--mw-ink)"; l.style.opacity = 0.3; return l; });
    const centre = U.s("circle", { cx: cx, cy: cy, r: 3 }, svg); centre.style.fill = "var(--mw-ink)";
    const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const uArr = CORNERS.map(function () { const a = U.arrow(svg, "", "var(--mw-u)"); a.line.style.strokeWidth = 2.2; return a; });
    const FACES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const tArr = FACES.map(function () { return U.arrow(svg, "", "var(--mw-T)"); });
    const legend = U.h("div", { class: "mw-legend" });
    F.draw.appendChild(legend);

    /* ---------- panel ---------- */
    const st = statusLine(F);
    F.panel.removeChild(st.el);
    const secM = section(U, F.panel, MW.T("Matériau"));
    const rowM = U.h("div", { class: "mw-row" });
    const fE = numField(U, { label: "E", unit: unit, value: E, step: 10, aria: MW.T("module d'Young"),
      onChange: function (v) { E = v; render(); },
      onFocus: function () { st.show(MW.T("Module d'Young ") + fm(U, "E") + MW.T(" : la raideur en traction. Plus il est grand, moins le matériau se déforme pour une même contrainte.")); } });
    const fNu = numField(U, { label: "ν", value: nu, step: 0.05, aria: MW.T("coefficient de Poisson"),
      onChange: function (v) { nu = v; render(); },
      onFocus: function () { st.show(MW.T("Coefficient de Poisson ") + fm(U, "ν") + MW.T(" : de combien l'échantillon s'amincit quand on le tire (entre −1 et 0,5 ; 0,5 = incompressible).")); } });
    [fE, fNu].forEach(function (f) { f.input.addEventListener("blur", function () { st.clear(); }); });
    rowM.appendChild(fE.el); rowM.appendChild(fNu.el);
    secM.appendChild(rowM);
    const vG = U.h("span", { class: "pg-val" });
    const rowG = U.h("div", { class: "mw-row" }); rowG.appendChild(vG); secM.appendChild(rowG);

    const secL = section(U, F.panel, "");
    const rowMode = F.buttons(secL, [
      { label: MW.T("J'impose ") + fm(U, "\\tens{σ}") + MW.T(" (forces)"), click: function () { setMode("sigma"); } },
      { label: MW.T("J'impose ") + fm(U, "\\tens{ε}") + MW.T(" (déplacements)"), click: function () { setMode("epsilon"); } }
    ]);
    const rowEq = U.h("div", { class: "mw-row" });
    const names = { sigma: [["σ_xx", "σ_xy"], ["σ_yx", "σ_yy"]], epsilon: [["ε_xx", "ε_xy"], ["ε_yx", "ε_yy"]] };
    const Min = editMatrix(U, 2, {
      label: "\\tens{σ}", unit: unit, vals: [[0, 0], [0, 0]], step: 1, sym: true, aria: names.sigma,
      stateOf: function (i, j, v) { return stateTensor(i, j, v); },
      onChange: function () {
        const v = Min.vals, o = mode === "sigma" ? sig : eps;
        o.xx = v[0][0]; o.xy = v[0][1]; o.yy = v[1][1];
        warnF = null; render();
      },
      onFocus: function (i, j) {
        st.show(mode === "sigma"
          ? (i === j ? fm(U, names.sigma[i][j]) + MW.T(" imposée : on tire (> 0) ou on pousse (< 0) sur les faces de normale ") + fm(U, "±\\vec{e}_" + k[i]) + "." : fm(U, "σ_xy") + MW.T(" imposée : on cisaille les faces (les deux cases sont liées)."))
          : (i === j ? fm(U, names.epsilon[i][j]) + MW.T(" imposée : allongement relatif selon ") + fm(U, k[i]) + MW.T(" (0,01 = 1 %).") : fm(U, "ε_xy") + MW.T(" imposée : demi-glissement (") + fm(U, "2ε_xy") + MW.T(" = variation de l'angle droit, en radians).")));
      }
    });
    const k = "xy";
    Min.inputs.forEach(function (r) { r.forEach(function (inp) { inp.addEventListener("blur", function () { st.clear(); }); }); });
    const Mout = outMatrix(U, 2, "\\tens{ε}");
    rowEq.appendChild(Min.el); rowEq.appendChild(U.h("span", { class: "mw-op", html: "⇒" })); rowEq.appendChild(Mout.el);
    secL.appendChild(rowEq);
    const lawLine = U.h("div", { class: "mw-lines", style: "font-size:.9rem" });
    secL.appendChild(lawLine);

    const secZ = section(U, F.panel, MW.T("Et dans l'épaisseur ?"));
    secZ.appendChild(U.h("div", { class: "mw-hint", style: "text-align:center", html: MW.T("Échantillon mince, chargé dans son plan : contraintes planes ") + fm(U, "σ_zz = σ_xz = σ_yz = 0") }));
    const rowZ = U.h("div", { class: "mw-row" });
    const vZ = U.h("span", { class: "pg-val" }), vV = U.h("span", { class: "pg-val" }), vW = U.h("span", { class: "pg-val" });
    rowZ.appendChild(vZ); rowZ.appendChild(vV); rowZ.appendChild(vW);
    secZ.appendChild(rowZ);
    F.panel.appendChild(st.el);
    const toast = F.toast();

    /* ---------- law (plane stress) ---------- */
    const valid = function () { return E > 0 && nu > -1 && nu <= 0.5; };
    function solve() {
      if (!valid()) return null;
      let S, Ee;
      if (mode === "sigma") {
        S = { xx: sig.xx, xy: sig.xy, yy: sig.yy };
        Ee = { xx: (S.xx - nu * S.yy) / E, yy: (S.yy - nu * S.xx) / E, xy: (1 + nu) * S.xy / E };
      } else {
        Ee = { xx: eps.xx, xy: eps.xy, yy: eps.yy };
        const f = E / (1 - nu * nu);
        S = { xx: f * (Ee.xx + nu * Ee.yy), yy: f * (Ee.yy + nu * Ee.xx), xy: E / (1 + nu) * Ee.xy };
      }
      // remove round-off noise (e.g. σ_yy = 0 exactly for ε_yy = −ν ε_xx)
      const ms = Math.max(Math.abs(S.xx), Math.abs(S.yy), Math.abs(S.xy)), me = Math.max(Math.abs(Ee.xx), Math.abs(Ee.yy), Math.abs(Ee.xy));
      ["xx", "xy", "yy"].forEach(function (q) { if (Math.abs(S[q]) < 1e-9 * ms) S[q] = 0; if (Math.abs(Ee[q]) < 1e-9 * me) Ee[q] = 0; });
      const zz = -nu / E * (S.xx + S.yy);
      let tr = Ee.xx + Ee.yy + zz; if (Math.abs(tr) < 1e-9 * me) tr = 0;
      return { S: S, Ee: Ee, zz: Math.abs(zz) < 1e-9 * me ? 0 : zz, tr: tr, psi: 0.5 * (S.xx * Ee.xx + S.yy * Ee.yy + 2 * S.xy * Ee.xy), ms: ms, me: me };
    }

    /* ---------- explanations ---------- */
    const G = function () { return E / (2 * (1 + nu)); };
    explainOn(vG, st, function () { return fm(U, "G = μ = \\frac{E}{2(1 + ν)}") + " = " + fm(U, "\\frac{" + fmt(E) + "}{2 × (1 + " + fp(nu) + ")}") + " = " + fmt(G()) + " " + unit + MW.T(" : module de cisaillement (calculé, pas un paramètre de plus)."); });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      explainOn(Mout.cell(i, j), st, function () {
        const r = solve(); if (!r) return MW.T("Paramètres invalides.");
        if (mode === "sigma") {
          if (i === j) {
            const a = k[i], b = k[1 - i];
            return fm(U, "ε_" + a + a + " = \\frac{σ_" + a + a + " − ν σ_" + b + b + "}{E}") + " = " + fm(U, "\\frac{" + fmt(sig[a + a]) + " − " + fp(nu) + " × " + fp(sig[b + b]) + "}{" + fmt(E) + "}") + " = <b>" + fmt(r.Ee[a + a]) + "</b>" +
              (sig[b + b] !== 0 && nu !== 0 ? MW.T(" : la traction selon ") + fm(U, b) + MW.T(" raccourcit aussi selon ") + fm(U, a) + MW.T(" (effet Poisson).") : "");
          }
          return fm(U, "ε_xy = \\frac{1 + ν}{E} σ_xy = \\frac{σ_xy}{2G}") + " = " + fm(U, "\\frac{" + fmt(sig.xy) + "}{2 × " + fmt(G()) + "}") + " = <b>" + fmt(r.Ee.xy) + "</b>";
        }
        if (i === j) {
          const a = k[i], b = k[1 - i];
          return fm(U, "σ_" + a + a + " = \\frac{E}{1 − ν^2}(ε_" + a + a + " + ν ε_" + b + b + ")") + " = " + fm(U, "\\frac{" + fmt(E) + "}{1 − " + fp(nu) + "^2}") + " × (" + fmt(eps[a + a]) + " + " + fp(nu) + " × " + fp(eps[b + b]) + ") = <b>" + fmt(r.S[a + a]) + "</b> " + unit;
        }
        return fm(U, "σ_xy = \\frac{E}{1 + ν} ε_xy = 2G ε_xy") + " = 2 × " + fmt(G()) + " × " + fp(eps.xy) + " = <b>" + fmt(r.S.xy) + "</b> " + unit;
      });
    }
    explainOn(vZ, st, function () { const r = solve(); if (!r) return "";
      return fm(U, "ε_zz = −\\frac{ν}{E}(σ_xx + σ_yy)") + " = " + fm(U, "−\\frac{" + fmt(nu) + "}{" + fmt(E) + "}") + " × (" + fmt(r.S.xx) + " + " + fp(r.S.yy) + ") = <b>" + fmt(r.zz) + MW.T("</b> : l'épaisseur ") + (r.zz < 0 ? MW.T("diminue") : r.zz > 0 ? MW.T("augmente") : MW.T("ne change pas")) + "."; });
    explainOn(vV, st, function () { const r = solve(); if (!r) return "";
      return MW.T("Variation relative de volume : ") + fm(U, "tr \\tens{ε} = ε_xx + ε_yy + ε_zz") + " = " + fmt(r.Ee.xx) + " + " + fp(r.Ee.yy) + " + " + fp(r.zz) + " = <b>" + fmt(r.tr) + "</b>" + (nu === 0.5 ? MW.T(" (ν = 0,5 : incompressible)") : "") + "."; });
    explainOn(vW, st, function () { const r = solve(); if (!r) return "";
      return MW.T("Énergie élastique stockée par unité de volume (l'équivalent de ") + fm(U, "½ k x^2") + MW.T(" pour le ressort) : ") + fm(U, "ψ = ½ \\tens{σ} : \\tens{ε} = ½(σ_xx ε_xx + σ_yy ε_yy + 2σ_xy ε_xy)") + " = <b>" + fmt(r.psi) + "</b> " + eUnit + "."; });

    /* ---------- render ---------- */
    function render() {
      const r = solve();
      fE.el.classList.toggle("pg-bad", !(E > 0)); fNu.el.classList.toggle("pg-bad", !(nu > -1 && nu <= 0.5));
      vG.innerHTML = fm(U, "G") + " = " + (valid() ? fmt(G()) : "—") + " <span class='pg-unit'>" + unit + "</span>";
      if (!r) {
        Mout.show([[NaN, NaN], [NaN, NaN]], function () { return "zero"; });
        vZ.innerHTML = vV.innerHTML = vW.innerHTML = "";
        body.setAttribute("points", ""); uArr.concat(tArr).forEach(function (a) { a.hide(); });
        st.base(MW.T("<b style='color:var(--mw-pos)'>Paramètres impossibles</b> : il faut ") + fm(U, "E > 0") + MW.T(" et ") + fm(U, "−1 < ν ≤ 0,5") + MW.T(" (sinon le matériau fournirait de l'énergie au lieu d'en stocker)."));
        return;
      }
      const out = mode === "sigma" ? r.Ee : r.S;
      Mout.show([[out.xx, out.xy], [out.xy, out.yy]], function (i, j, v) { return stateTensor(i, j, v); });
      vZ.innerHTML = fm(U, "ε_zz") + " = " + fmt(r.zz);
      vV.innerHTML = fm(U, "tr \\tens{ε}") + " = " + fmt(r.tr);
      vW.innerHTML = fm(U, "ψ") + " = " + fmt(r.psi) + " <span class='pg-unit'>" + eUnit + "</span>";

      // deformed sample (centre fixed, no rotation): x = X + k ε X
      const me = r.me, ms = r.ms;
      let kd = amp;
      if (me * amp > 0.45) kd = 0.45 / me;
      const map = function (X) { return [X[0] + kd * (r.Ee.xx * X[0] + r.Ee.xy * X[1]), X[1] + kd * (r.Ee.xy * X[0] + r.Ee.yy * X[1])]; };
      const S = function (X) { const p = map(X); return [cx + h * p[0], cy - h * p[1]]; };
      body.setAttribute("points", CORNERS.map(function (c) { return S(c).map(function (v) { return v.toFixed(1); }).join(","); }).join(" "));
      [-0.5, 0, 0.5].forEach(function (g, q) {
        const a1 = S([g, -1]), a2 = S([g, 1]), b1 = S([-1, g]), b2 = S([1, g]);
        const l1 = gridEls[q], l2 = gridEls[q + 3];
        l1.setAttribute("x1", a1[0]); l1.setAttribute("y1", a1[1]); l1.setAttribute("x2", a2[0]); l1.setAttribute("y2", a2[1]);
        l2.setAttribute("x1", b1[0]); l2.setAttribute("y1", b1[1]); l2.setAttribute("x2", b2[0]); l2.setAttribute("y2", b2[1]);
      });
      CORNERS.forEach(function (c, q) {
        const p0 = [cx + h * c[0], cy - h * c[1]], p1 = S(c);
        if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 4) uArr[q].set(p0[0], p0[1], p1[0], p1[1], { head: 8 }); else uArr[q].hide();
        uArr[q].line.classList.toggle("thin", mode === "sigma");
      });
      const P = principal(r.S.xx, r.S.xy, r.S.yy), mT = Math.max(Math.abs(P.I), Math.abs(P.II));
      FACES.forEach(function (n, q) {
        const T = [r.S.xx * n[0] + r.S.xy * n[1], r.S.xy * n[0] + r.S.yy * n[1]];
        const tl = Math.hypot(T[0], T[1]);
        if (mT === 0 || tl < 1e-9 * mT) { tArr[q].hide(); return; }
        const L = 52 * tl / mT, u = [T[0] / tl, T[1] / tl], m = S(n);
        const p0 = [m[0] + n[0] * 5, m[1] - n[1] * 5];
        const push = T[0] * n[0] + T[1] * n[1] < -1e-9 * mT;
        if (push) tArr[q].set(p0[0] - u[0] * L, p0[1] + u[1] * L, p0[0], p0[1], { head: 9 });
        else tArr[q].set(p0[0], p0[1], p0[0] + u[0] * L, p0[1] - u[1] * L, { head: 9 });
        tArr[q].line.classList.toggle("thin", mode === "epsilon");
      });
      U.setSvgText(ampNote, amp === 1 ? MW.T("déplacements à l'échelle réelle") : MW.T("déplacements × ") + fmt(amp));
      U.setSvgText(ampNote2, kd < amp ? MW.T("(limité à × ") + fmt(Number(kd.toPrecision(2))) + MW.T(" pour rester lisible)") : "");
      legend.innerHTML = mode === "sigma"
        ? MW.T("<span style='--c:var(--mw-T)'>forces imposées ") + fm(U, "\\vec{T} = \\tens{σ}·\\vec{n}") + MW.T("</span><span style='--c:var(--mw-u)'>déplacements obtenus ") + fm(U, "\\vec{u}") + "</span>"
        : MW.T("<span style='--c:var(--mw-u)'>déplacements imposés ") + fm(U, "\\vec{u}") + MW.T("</span><span style='--c:var(--mw-T)'>efforts nécessaires ") + fm(U, "\\vec{T} = \\tens{σ}·\\vec{n}") + "</span>";
      lawLine.innerHTML = mode === "sigma"
        ? "<div>" + fm(U, "\\tens{ε} = \\frac{1 + ν}{E} \\tens{σ} − \\frac{ν}{E} (tr \\tens{σ}) \\tens{1}") + "</div>"
        : "<div>" + fm(U, "σ_xx = \\frac{E}{1 − ν^2}(ε_xx + ν ε_yy)") + " &nbsp; " + fm(U, "σ_xy = 2G ε_xy") + "</div>";

      // status
      const ex = r.Ee, sg = r.S, msgs = [];
      if (me === 0 && ms === 0) msgs.push(MW.T("Rien n'est imposé : pas de contrainte, pas de déformation. Tapez une valeur dans la matrice ") + (mode === "sigma" ? fm(U, "\\tens{σ}") : fm(U, "\\tens{ε}")) + MW.T(", ou choisissez un chargement ci-dessous."));
      else {
        if (warnF) msgs.push(MW.T("<b style='color:var(--mw-pos)'>Attention</b> : ce ") + fm(U, "\\tens{ε}") + MW.T(" vient d'une transformation ") + (warnF.rotation ? MW.T("qui est une <b>rotation pure</b> : rien n'est déformé, et pourtant la loi de Hooke « voit » des contraintes. Elles sont fausses : en grandes rotations il faut une loi écrite avec ") + fm(U, "\\tens{C}") + MW.T(" ou ") + fm(U, "\\tens{e}") + MW.T(" (chapitre 6).") : MW.T("qui n'est <b>pas petite</b> : ") + fm(U, "\\tens{ε}") + MW.T(" n'est plus une bonne mesure, ces contraintes sont approximatives.")));
        else if (me > 0.1) msgs.push(MW.T("<b style='color:var(--mw-pos)'>|ε| > 0,1</b> : on sort des petites déformations, la loi de Hooke linéaire devient une approximation grossière (chapitre 6)."));
        const uni = sg.xy === 0 && ((sg.xx !== 0 && sg.yy === 0) || (sg.yy !== 0 && sg.xx === 0));
        if (mode === "epsilon" && ex.xx !== 0 && ex.yy === 0 && ex.xy === 0 && nu !== 0)
          msgs.push(MW.T("On allonge selon ") + fm(U, "x") + MW.T(" <b>sans laisser l'échantillon s'amincir</b> selon ") + fm(U, "y") + MW.T(" : il faut alors tirer aussi selon ") + fm(U, "y") + " (" + fm(U, "σ_yy = ν σ_xx") + " ≠ 0).");
        else if (uni && mode === "sigma") msgs.push("<b>" + ((sg.xx || sg.yy) > 0 ? MW.T("Traction") : MW.T("Compression")) + MW.T(" uniaxiale</b> : la direction chargée ") + ((sg.xx || sg.yy) > 0 ? MW.T("s'allonge") : MW.T("raccourcit")) + MW.T(", les deux autres font l'inverse (effet Poisson) : ") + fm(U, sg.xx ? "ε_yy = ε_zz = −ν ε_xx" : "ε_xx = ε_zz = −ν ε_yy") + ".");
        else if (uni) msgs.push(MW.T("Avec ") + fm(U, sg.xx ? "ε_yy = −ν ε_xx" : "ε_xx = −ν ε_yy") + MW.T(", le côté non chargé est libre : on retrouve la <b>traction uniaxiale</b> (") + fm(U, sg.xx ? "σ_yy = 0" : "σ_xx = 0") + ").");
        else if (sg.xx === 0 && sg.yy === 0 && sg.xy !== 0) msgs.push(MW.T("<b>Cisaillement</b> : les angles changent, pas les longueurs des côtés ni le volume (") + fm(U, "tr \\tens{ε} = 0") + MW.T("). Il ne fait intervenir que ") + fm(U, "G") + ".");
        else if (sg.xy === 0 && sg.xx === sg.yy) msgs.push("<b>" + (sg.xx > 0 ? MW.T("Équibiaxial") : MW.T("Pression dans le plan")) + MW.T("</b> : le carré reste un carré ; l'épaisseur ") + (sg.xx > 0 ? MW.T("diminue") : MW.T("augmente")) + " (" + fm(U, "ε_zz") + ").");
        if (nu === 0.5) msgs.push(MW.T("ν = 0,5 : ") + fm(U, "tr \\tens{ε} = 0") + MW.T(", le volume ne change pas (matériau incompressible, comme beaucoup de tissus mous)."));
        if (amp * me * h < 1.5) msgs.push(MW.T("La déformation est trop petite pour être vue à l'échelle réelle : <b>amplifiez les déplacements</b> (boutons « × 10 », « × 100 »…)."));
        if (msgs.length === 0 || (msgs.length === 1 && warnF === null && me <= 0.1 && msgs[0].indexOf(MW.T("amplifiez")) >= 0)) msgs.push(MW.T("Survolez un terme de la matrice calculée, ") + fm(U, "ε_zz") + ", " + fm(U, "tr \\tens{ε}") + MW.T(" ou ") + fm(U, "ψ") + MW.T(" pour voir le calcul avec vos nombres."));
      }
      st.base(msgs.join("<br>"));
    }

    /* ---------- mode, presets, links ---------- */
    const LOADS = {
      sigma: [[MW.T("Repos"), [0, 0, 0]], [MW.T("Traction x"), [10, 0, 0]], [MW.T("Compression x"), [-10, 0, 0]], [MW.T("Équibiaxial"), [10, 0, 10]],
              [MW.T("Cisaillement"), [0, 5, 0]], [MW.T("Pression"), [-10, 0, -10]]],
      epsilon: [[MW.T("Repos"), [0, 0, 0]], [MW.T("Allongement x, côtés bloqués"), [0.05, 0, 0]], [MW.T("Allongement x, côtés libres"), "uni"],
                [MW.T("Glissement"), [0, 0.05, 0]], [MW.T("Dilatation"), [0.05, 0, 0.05]]]
    };
    const rowLoad = U.h("div"); F.foot.appendChild(rowLoad);
    function buildLoads() {
      rowLoad.innerHTML = "";
      labelRow(U, F.buttons(rowLoad, LOADS[mode].map(function (p) {
        return { label: p[0], click: function () { setVals(p[1] === "uni" ? [0.05, 0, nice(-nu * 0.05)] : p[1]); } };
      })), MW.T("Chargement :"));
    }
    function setVals(v) {
      const o = mode === "sigma" ? sig : eps;
      o.xx = v[0]; o.xy = v[1]; o.yy = v[2]; warnF = null;
      Min.set([[o.xx, o.xy], [o.xy, o.yy]]); render();
    }
    function setMode(m) {
      // keep the current state: the computed tensor becomes the imposed one
      const r = solve();
      if (r) { sig = { xx: r.S.xx, xy: r.S.xy, yy: r.S.yy }; eps = { xx: r.Ee.xx, xy: r.Ee.xy, yy: r.Ee.yy }; }
      mode = m;
      const o = mode === "sigma" ? sig : eps;
      Min.setLabel(mode === "sigma" ? "\\tens{σ}" : "\\tens{ε}", mode === "sigma" ? unit : "");
      Min.inputs.forEach(function (row, i) { row.forEach(function (inp, j) { inp.setAttribute("aria-label", names[mode][i][j]); }); });
      Min.set([[nice(o.xx), nice(o.xy)], [nice(o.xy), nice(o.yy)]]);
      Mout.el.querySelector(".mw-matlabel").innerHTML = fm(U, mode === "sigma" ? "\\tens{ε}" : "\\tens{σ}");
      outUnit.innerHTML = mode === "sigma" ? "" : unit;
      Min.step = mode === "sigma" ? 1 : 0.01;   // ↑ / ↓ step
      Array.prototype.forEach.call(rowMode.children, function (b, q) { b.classList.toggle("active", (q === 0) === (mode === "sigma")); });
      buildLoads();
      render();
    }
    const outUnit = U.h("span", { class: "pg-unit" }); Mout.el.appendChild(outUnit);
    const MATS = [[MW.T("Tissu mou ≈ 10 kPa"), 10], [MW.T("Cartilage ≈ 1 MPa"), 1e3], [MW.T("Tendon ≈ 1 GPa"), 1e6], [MW.T("Os cortical ≈ 20 GPa"), 2e7]];
    labelRow(U, F.buttons(F.foot, MATS.map(function (p) {
      return { label: p[0], title: MW.T("ordre de grandeur"), click: function () { E = p[1] * (TO_UNIT[unit] || 1); fE.set(E); render(); } };
    }).concat([{ label: "ν = 0,5 (incompressible)", click: function () { nu = 0.5; fNu.set(nu); render(); } }])), MW.T("Matériau (ordres de grandeur) :"));
    const AMPS = [1, 10, 100, 1000];
    const rowAmp = labelRow(U, F.buttons(F.foot, AMPS.map(function (a) {
      return { label: a === 1 ? MW.T("× 1 (réel)") : "× " + fmt(a), click: function () { amp = a; Array.prototype.forEach.call(rowAmp.querySelectorAll(".mw-btn"), function (b, q) { b.classList.toggle("active", AMPS[q] === amp); }); render(); } };
    })), MW.T("Affichage des déplacements :"));
    rowAmp.querySelector(".mw-btn").classList.add("active");
    if (hasTarget("pg-contraintes")) {
      F.buttons(F.foot, [{ label: MW.T("Analyser ce ") + fm(U, "\\tens{σ}") + MW.T(" (facettes, Mohr) ↑"), title: MW.T("Envoyer σ vers la figure des contraintes"),
        click: function () { const r = solve(); if (r) sendTo("pg-contraintes", { sigma: [nice(r.S.xx), nice(r.S.xy), nice(r.S.yy)] }, toast); } }]);
    }
    root._pgReceive = function (d) {
      if (d.sigma) { if (mode !== "sigma") setMode("sigma"); setVals(d.sigma); toast(fm(U, "\\tens{σ}") + MW.T(" reçu : voici la déformation qu'il produit dans ce matériau.")); }
      if (d.epsilon) {
        if (mode !== "epsilon") setMode("epsilon");
        setVals(d.epsilon);
        warnF = d.large || d.rotation ? { rotation: !!d.rotation } : null;
        render();
        toast(fm(U, "\\tens{ε}") + MW.T(" reçu de la transformation : voici les contraintes que la loi de Hooke lui associe."));
      }
    };
    setMode(mode);
  });
})();
