/* =====================================================================
   Widget "symetries-materiau" — the 6×6 matrix of linear elasticity
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="symetries-materiau"}
       :::
   Options:
       classe="isotrope|transverse|orthotrope|anisotrope"   initial class
       forme="souplesse|rigidite"                            initial form

   Voigt notation: the 6 independent components of σ and ε are stored in
   vectors (xx, yy, zz, yz, xz, xy; shear strains as 2ε), and Hooke's law
   becomes a symmetric 6×6 matrix:
       souplesse  ε = S · σ   (terms 1/E, −ν/E, 1/G : engineering constants)
       rigidité   σ = C · ε   (terms λ + 2μ, λ, μ … or C_ij)
   Buttons change the material class: the cells of the matrix change
   (symbols only) and a small drawing shows a typical microstructure.
   Hover a cell to read what it means.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;
  const AX = ["xx", "yy", "zz", "yz", "xz", "xy"];

  /* kinds: d = direct (diagonal, normal), p = Poisson / normal coupling,
            g = shear diagonal, c = traction–shear or shear–shear coupling, 0 = zero */
  function compliance(cls) {
    const M = [];
    for (let i = 0; i < 6; i++) { M.push([]); for (let j = 0; j < 6; j++) M[i].push({ k: "0", t: "0" }); }
    const set = function (i, j, t, k) { M[i][j] = { t: t, k: k }; M[j][i] = { t: t, k: k }; };
    if (cls === "isotrope") {
      for (let i = 0; i < 3; i++) set(i, i, "\\frac{1}{E}", "d");
      set(0, 1, "\\frac{−ν}{E}", "p"); set(0, 2, "\\frac{−ν}{E}", "p"); set(1, 2, "\\frac{−ν}{E}", "p");
      for (let i = 3; i < 6; i++) set(i, i, "\\frac{1}{G}", "g");
    } else if (cls === "transverse") {          // fibres along x, plane (y, z) isotropic
      set(0, 0, "\\frac{1}{E_x}", "d"); set(1, 1, "\\frac{1}{E_t}", "d"); set(2, 2, "\\frac{1}{E_t}", "d");
      set(0, 1, "\\frac{−ν_xt}{E_x}", "p"); set(0, 2, "\\frac{−ν_xt}{E_x}", "p"); set(1, 2, "\\frac{−ν_t}{E_t}", "p");
      set(3, 3, "\\frac{1}{G_t}", "g"); set(4, 4, "\\frac{1}{G_xt}", "g"); set(5, 5, "\\frac{1}{G_xt}", "g");
    } else if (cls === "orthotrope") {
      set(0, 0, "\\frac{1}{E_x}", "d"); set(1, 1, "\\frac{1}{E_y}", "d"); set(2, 2, "\\frac{1}{E_z}", "d");
      set(0, 1, "\\frac{−ν_xy}{E_x}", "p"); set(0, 2, "\\frac{−ν_xz}{E_x}", "p"); set(1, 2, "\\frac{−ν_yz}{E_y}", "p");
      set(3, 3, "\\frac{1}{G_yz}", "g"); set(4, 4, "\\frac{1}{G_xz}", "g"); set(5, 5, "\\frac{1}{G_xy}", "g");
    } else {
      for (let i = 0; i < 6; i++) for (let j = i; j < 6; j++) {
        const k = i === j ? (i < 3 ? "d" : "g") : (i < 3 && j < 3 ? "p" : "c");
        set(i, j, "S_" + (i + 1) + (j + 1), k);
      }
    }
    return M;
  }
  function stiffness(cls) {
    const M = [];
    for (let i = 0; i < 6; i++) { M.push([]); for (let j = 0; j < 6; j++) M[i].push({ k: "0", t: "0" }); }
    const set = function (i, j, t, k) { M[i][j] = { t: t, k: k }; M[j][i] = { t: t, k: k }; };
    if (cls === "isotrope") {
      for (let i = 0; i < 3; i++) set(i, i, "λ + 2μ", "d");
      set(0, 1, "λ", "p"); set(0, 2, "λ", "p"); set(1, 2, "λ", "p");
      for (let i = 3; i < 6; i++) set(i, i, "μ", "g");
    } else if (cls === "transverse") {
      set(0, 0, "C_11", "d"); set(1, 1, "C_22", "d"); set(2, 2, "C_22", "d");
      set(0, 1, "C_12", "p"); set(0, 2, "C_12", "p"); set(1, 2, "C_23", "p");
      set(3, 3, "\\frac{C_22 − C_23}{2}", "g"); set(4, 4, "C_55", "g"); set(5, 5, "C_55", "g");
    } else if (cls === "orthotrope") {
      set(0, 0, "C_11", "d"); set(1, 1, "C_22", "d"); set(2, 2, "C_33", "d");
      set(0, 1, "C_12", "p"); set(0, 2, "C_13", "p"); set(1, 2, "C_23", "p");
      set(3, 3, "C_44", "g"); set(4, 4, "C_55", "g"); set(5, 5, "C_66", "g");
    } else {
      for (let i = 0; i < 6; i++) for (let j = i; j < 6; j++) {
        const k = i === j ? (i < 3 ? "d" : "g") : (i < 3 && j < 3 ? "p" : "c");
        set(i, j, "C_" + (i + 1) + (j + 1), k);
      }
    }
    return M;
  }
  const STATE = { d: "pos", p: "neg", g: "shear", c: "c3", "0": "zero" };

  /* standalone letters (E, G, x…) in italics, like the indexed ones */
  const itl = function (t) { return t.replace(/(^|[^A-Za-z_<\/])([A-Za-z])(?![A-Za-z_])/g, "$1<i>$2</i>"); };
  /* "text $math$ text" → text + math */
  function mix(U, str) {
    return str.split("$").map(function (part, k) { return k % 2 ? U.fm(itl(part)) : part; }).join("");
  }

  const CLASSES = {
    isotrope: { label: MW.T("Isotrope"), n: 2,
      what: MW.T("mêmes propriétés dans toutes les directions (matrice extracellulaire peu organisée, gels, beaucoup de polymères)"),
      rel: { souplesse: MW.T("$G = \\frac{E}{2(1 + ν)}$ : seuls $E$ et $ν$ sont indépendants"), rigidite: MW.T("$λ$, $μ$ : coefficients de Lamé ($μ = G$)") } },
    transverse: { label: MW.T("Isotrope transverse"), n: 5,
      what: MW.T("une direction privilégiée (ici les fibres selon $x$ : tendon, ligament, os long), propriétés identiques dans le plan perpendiculaire $(y, z)$"),
      rel: { souplesse: MW.T("plan transverse isotrope : $G_t = \\frac{E_t}{2(1 + ν_t)}$"), rigidite: MW.T("plan transverse isotrope : $C_44 = \\frac{C_22 − C_23}{2}$") } },
    orthotrope: { label: MW.T("Orthotrope"), n: 9,
      what: MW.T("trois directions privilégiées perpendiculaires (fibres dans deux directions, structures en couches, os cortical)"),
      rel: { souplesse: MW.T("symétrie de la matrice : $\\frac{ν_xy}{E_x} = \\frac{ν_yx}{E_y}$"), rigidite: MW.T("9 coefficients $C_ij$ indépendants") } },
    anisotrope: { label: MW.T("Anisotrope"), n: 21,
      what: MW.T("aucune symétrie particulière — ou un matériau orthotrope regardé hors de ses axes (fibres obliques)"),
      rel: { souplesse: MW.T("matrice symétrique : $S_ij = S_ji$, 21 coefficients"), rigidite: MW.T("matrice symétrique : $C_ij = C_ji$, 21 coefficients") } }
  };

  MW.register("symetries-materiau", function (root, opts, U) {
    let cls = CLASSES[U.attr(root, "classe", "")] ? U.attr(root, "classe", "") : "isotrope";
    let form = U.attr(root, "forme", "souplesse") === "rigidite" ? "rigidite" : "souplesse";
    const F = U.frame(root, MW.T("Loi de Hooke : la matrice selon les symétries du matériau"), MW.T("Survolez un coefficient de la matrice"));
    F.draw.style.flexBasis = "170px"; F.draw.style.maxWidth = "200px";
    F.panel.style.flexBasis = "480px";

    /* ---------- drawing: typical microstructure ---------- */
    const svg = F.svg(200, 220);
    const S0 = 30, S1 = 170;
    U.s("rect", { x: S0, y: S0, width: S1 - S0, height: S1 - S0, class: "body" }, svg);
    const clip = U.s("clipPath", { id: "mwmat-" + Math.random().toString(36).slice(2) }, U.defs(svg));
    U.s("rect", { x: S0, y: S0, width: S1 - S0, height: S1 - S0 }, clip);
    const gFib = U.s("g", { "clip-path": "url(#" + clip.id + ")" }, svg);
    U.arrow(svg, "", "var(--mw-ink)").set(10, 205, 50, 205, { head: 7 });
    U.arrow(svg, "", "var(--mw-ink)").set(10, 205, 10, 165, { head: 7 });
    U.svgText(svg, 60, 205, "x", { cls: "small" });
    U.svgText(svg, 10, 155, "y", { cls: "small" });
    const cap = U.svgText(svg, 100, 16, "", { cls: "ui" });
    function fiber(x1, y1, x2, y2, w, col) {
      const l = U.s("line", { x1: x1, y1: y1, x2: x2, y2: y2, "stroke-width": w, "stroke-linecap": "round" }, gFib);
      l.style.stroke = col || "var(--mw-pos)";
      return l;
    }
    function drawMicro() {
      gFib.innerHTML = "";
      if (cls === "isotrope") {                    // short segments, all orientations
        for (let k = 0; k < 46; k++) {
          const x = S0 + 10 + ((k * 37) % 120), y = S0 + 10 + ((k * 53) % 120), a = k * 2.399;
          fiber(x, y, x + 13 * Math.cos(a), y + 13 * Math.sin(a), 2.2, "var(--mw-muted)");
        }
        U.setSvgText(cap, MW.T("aucune direction privilégiée"));
      } else if (cls === "transverse") {           // fibres along x
        for (let k = 0; k < 9; k++) fiber(S0, S0 + 10 + k * 15, S1, S0 + 10 + k * 15, 3);
        U.setSvgText(cap, MW.T("fibres selon x"));
      } else if (cls === "orthotrope") {           // two perpendicular families (different densities)
        for (let k = 0; k < 9; k++) fiber(S0, S0 + 10 + k * 15, S1, S0 + 10 + k * 15, 3);
        for (let k = 0; k < 5; k++) fiber(S0 + 14 + k * 28, S0, S0 + 14 + k * 28, S1, 2, "var(--mw-neg)");
        U.setSvgText(cap, MW.T("deux familles ⊥ de fibres"));
      } else {                                      // oblique fibres
        for (let k = -16; k < 9; k++) fiber(S0 + k * 18, S1, S0 + k * 18 + 280, S1 - 162, 3);
        U.setSvgText(cap, MW.T("fibres obliques"));
      }
    }

    /* ---------- panel: vector = matrix · vector ---------- */
    const eq = U.h("div", { class: "mw-eq", style: "font-size:.9em" });
    const Lv = U.column(6), Rv = U.column(6);
    const M = U.matrix(6, 6, { small: true });
    M.grid.style.gap = ".12rem .15rem";
    M.cells.forEach(function (r) { r.forEach(function (c) { c.style.minWidth = "2.55em"; c.style.minHeight = "2.2em"; c.style.padding = ".1em .15em"; c.classList.add("clickable"); }); });
    [Lv, Rv].forEach(function (v) { v.cells.forEach(function (r) { r[0].style.minWidth = "2.7em"; r[0].style.minHeight = "2.2em"; }); });
    const op1 = U.h("span", { class: "mw-op", text: "=" }), op2 = U.h("span", { class: "mw-op", text: "·" });
    eq.appendChild(Lv.el); eq.appendChild(op1); eq.appendChild(M.el); eq.appendChild(op2); eq.appendChild(Rv.el);
    F.panel.appendChild(eq);
    const info = U.h("div", { class: "mw-lines", style: "font-size:.9rem" });
    F.panel.appendChild(info);
    const legend = U.h("div", { class: "mw-legend" });
    F.panel.appendChild(legend);
    const status = F.status();

    const epsName = function (i) { return i < 3 ? "ε_" + AX[i] : "2ε_" + AX[i]; };
    function render() {
      const Mx = form === "souplesse" ? compliance(cls) : stiffness(cls);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const e = Mx[i][j];
        M.set(i, j, { html: e.t === "0" ? "0" : U.fm(itl(e.t)), state: STATE[e.k] });
        M.cell(i, j)._kind = e.k; M.cell(i, j)._t = e.t;
      }
      for (let i = 0; i < 6; i++) {
        const eps = U.fm(epsName(i)), sig = U.fm("σ_" + AX[i]);
        Lv.set(i, 0, { html: form === "souplesse" ? eps : sig, state: "plain", quiet: true });
        Rv.set(i, 0, { html: form === "souplesse" ? sig : eps, state: "plain", quiet: true });
      }
      const C = CLASSES[cls];
      info.innerHTML = "<div><b>" + C.label + "</b> : <b>" + C.n + MW.T(" paramètres</b> indépendants</div><div>") + mix(U, C.rel[form]) + "</div>";
      legend.innerHTML = form === "souplesse"
        ? MW.T("<span style='--c:var(--mw-pos)'>1/E : allongement</span><span style='--c:var(--mw-neg)'>−ν/E : effet Poisson</span><span style='--c:var(--mw-shear)'>1/G : glissement</span>") +
          (cls === "anisotrope" ? MW.T("<span style='--c:var(--mw-c3)'>couplages traction–cisaillement</span>") : "")
        : MW.T("<span style='--c:var(--mw-pos)'>raideur directe</span><span style='--c:var(--mw-neg)'>couplage entre directions</span><span style='--c:var(--mw-shear)'>cisaillement</span>") +
          (cls === "anisotrope" ? MW.T("<span style='--c:var(--mw-c3)'>couplages traction–cisaillement</span>") : "");
      status.innerHTML = C.label + " : " + mix(U, C.what) + ".";
      drawMicro();
      Array.prototype.forEach.call(rowC.children, function (b) { b.classList.toggle("active", b.dataset.k === cls); });
      Array.prototype.forEach.call(rowF.children, function (b) { b.classList.toggle("active", b.dataset.k === form); });
    }

    /* ---------- meaning of a coefficient ---------- */
    function explain(i, j) {
      const c = M.cell(i, j), k = c._kind, t = c._t;
      const v = t === "0" ? "0" : U.fm(itl(t));
      const sj = U.fm("σ_" + AX[j]), si = U.fm("σ_" + AX[i]);
      const fr = /^\\frac\{(.*)\}\{(.*)\}$/.exec(t);          // \frac{num}{den}
      let txt;
      if (form === "souplesse") {
        if (k === "d") {
          const law = fr && fr[1] === "1" ? "ε_" + AX[i] + " = \\frac{σ_" + AX[i] + "}{" + fr[2] + "}" : "ε_" + AX[i] + " = " + t + " σ_" + AX[i];
          txt = v + MW.T(" : sous ") + sj + MW.T(" seul, la direction tirée s’allonge : ") + U.fm(itl(law)) + (fr ? " (" + U.fm(itl(fr[2])) + MW.T(" : module d’Young dans cette direction).") : ".");
        } else if (k === "p") {
          const nu = fr ? fr[1].replace("−", "") : "";
          txt = v + MW.T(" : sous ") + sj + MW.T(", la direction ") + U.fm(itl(AX[i][0])) + MW.T(" se <b>raccourcit</b> (effet Poisson") + (nu ? MW.T(", coefficient ") + U.fm(nu) : "") + MW.T("). Même terme de l’autre côté de la diagonale : la matrice est symétrique.");
        } else if (k === "g") {
          txt = v + MW.T(" : un cisaillement ") + si + MW.T(" produit un glissement ") + U.fm("2ε_" + AX[i]) + (fr ? " (" + U.fm(itl(fr[2])) + MW.T(" : module de cisaillement).") : ".");
        } else if (k === "c") {
          txt = (i < 3) !== (j < 3)
            ? v + MW.T(" : <b>couplage traction–cisaillement</b> — ") + sj + MW.T(" produit aussi ") + U.fm(epsName(i)) + MW.T(", et ") + si + MW.T(" produit ") + U.fm(epsName(j)) + MW.T(". Tirer fait alors glisser le matériau : c’est le cas quand les fibres sont obliques par rapport aux axes.")
            : v + MW.T(" : <b>couplage entre deux cisaillements</b> — ") + sj + MW.T(" produit aussi le glissement ") + U.fm(epsName(i)) + ".";
        } else {
          txt = "0 : " + sj + MW.T(" ne produit aucune ") + U.fm(epsName(i)) + (i >= 3 || j >= 3 ? MW.T(" — dans les axes du matériau, traction et cisaillement ne sont pas couplés.") : ".");
        }
      } else {
        if (k === "0") txt = MW.T("0 : la déformation ") + U.fm(epsName(j)) + MW.T(" ne crée pas de contrainte ") + si + ".";
        else txt = v + MW.T(" : contrainte ") + si + MW.T(" créée par la déformation ") + U.fm(epsName(j)) + (k === "c" ? MW.T(" — couplage traction–cisaillement.") : ".");
      }
      status.innerHTML = txt;
      M.cells.forEach(function (r, a) { r.forEach(function (cc, b) { cc.classList.toggle("focus", a === i && b === j); cc.classList.toggle("ring", a === j && b === i && i !== j); }); });
    }
    M.cells.forEach(function (r, i) {
      r.forEach(function (c, j) {
        c.addEventListener("pointerenter", function () { explain(i, j); });
        c.addEventListener("click", function () { explain(i, j); });
        c.addEventListener("pointerleave", function () {
          c.classList.remove("focus"); M.cells.forEach(function (rr) { rr.forEach(function (cc) { cc.classList.remove("ring"); }); });
          const C = CLASSES[cls]; status.innerHTML = C.label + " : " + mix(U, C.what) + ".";
        });
      });
    });

    /* ---------- buttons ---------- */
    const rowC = F.buttons(F.foot, Object.keys(CLASSES).map(function (k) { return { label: CLASSES[k].label, click: function () { cls = k; render(); } }; }));
    Array.prototype.forEach.call(rowC.children, function (b, i) { b.dataset.k = Object.keys(CLASSES)[i]; });
    const rowF = F.buttons(F.foot, [
      { label: MW.T("Souplesse : ") + "ε = S·σ", click: function () { form = "souplesse"; render(); } },
      { label: MW.T("Rigidité : ") + "σ = C·ε", click: function () { form = "rigidite"; render(); } }
    ]);
    rowF.children[0].dataset.k = "souplesse"; rowF.children[1].dataset.k = "rigidite";
    render();
  });
})();
