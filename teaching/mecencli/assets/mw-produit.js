/* =====================================================================
   Widget "produit-matrice-vecteur" — the row × column rule, animated
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="produit-matrice-vecteur"}
       :::
       ::: {.meca widget="produit-matrice-vecteur" matrice="σ" indices="xy" vecteur="e_x" resultat="T"}
       :::
   Options:
       dim       taille, déduite de `indices` (défaut "123" → 3×3)
       indices   "123" (défaut), "xyz", "xy"…
       matrice   lettre de la matrice (défaut "M")
       vecteur   lettre du vecteur (défaut "V") ou un vecteur de base :
                 "e_x", "e_y", "e_z", "e_1"… (composantes 0 et 1)
       resultat  nom du résultat (défaut : rien)
       schema    "cube" (avec un vecteur de base, en 3D) : dessine un petit
                 cube ; la face de normale e_j s'éclaire et les composantes
                 du résultat y apparaissent en flèches, ligne par ligne
   Each term M_ij V_j flies from the matrix to the result; with a basis
   vector, the terms multiplied by 0 vanish and the result is a column.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  MW.register("produit-matrice-vecteur", function (root, opts, U) {
    const idx = U.attr(root, "indices", "123").split("");
    const n = idx.length;
    const Mn = U.attr(root, "matrice", "M");
    const Vraw = U.attr(root, "vecteur", "V");
    const res = U.attr(root, "resultat", "");
    const basis = /^e_?([0-9a-z])$/.exec(Vraw);
    const bIdx = basis ? idx.indexOf(basis[1]) : -1;
    const isBasis = bIdx >= 0;
    const symmetric = Mn === "σ" || Mn === "ε" || Mn === "C";
    const F = U.frame(root, isBasis ? MW.T("Produit d'une matrice par un vecteur de base") : MW.T("Produit d'une matrice par un vecteur : « ligne × colonne »"),
      MW.T("▶ pour animer, ou pas à pas"));
    const withCube = U.attr(root, "schema", "") === "cube" && isBasis && n === 3;
    if (!withCube) F.body.removeChild(F.draw);
    F.panel.style.background = "transparent";
    const cube = withCube ? drawCube(F, U, idx, bIdx, Mn, res) : null;
    if (withCube) {   // leave enough room for the equation on one line
      F.draw.style.flexBasis = "240px"; F.draw.style.maxWidth = "270px";
      F.panel.style.flexBasis = "410px"; F.panel.style.padding = ".6rem .3rem";
    }

    const cols = ["var(--mw-c1)", "var(--mw-c2)", "var(--mw-c3)"];
    const colState = ["c1", "c2", "c3"];
    const mName = function (i, j) { return Mn + "_" + idx[i] + idx[j]; };
    const vName = function (j) { return isBasis ? (j === bIdx ? "1" : "0") : Vraw + "_" + idx[j]; };

    const row = U.h("div", { class: "mw-eq", style: "font-size:1.05em" });
    if (res) row.appendChild(U.h("span", { class: "mw-matlabel", html: U.fm("\\vec{" + res + "}") + " =" }));
    const M = U.matrix(n, n, { small: U.attr(root, "schema", "") === "cube" });
    const V = U.column(n, {});
    const R = U.column(n, {});
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M.set(i, j, { html: U.fm(mName(i, j)), state: "plain", quiet: true });
    for (let j = 0; j < n; j++) V.set(j, 0, { html: U.fm(vName(j)), state: "plain", quiet: true });
    R.cells.forEach(function (r) { r[0].style.minWidth = isBasis ? "4.2em" : "7em"; r[0].style.alignItems = isBasis ? "center" : "flex-start"; });
    row.appendChild(M.el);
    row.appendChild(U.h("span", { class: "mw-op", text: "·" }));
    row.appendChild(V.el);
    row.appendChild(U.h("span", { class: "mw-op", text: "=" }));
    row.appendChild(R.el);
    F.panel.appendChild(row);
    const status = F.status();

    /* ---------- steps ---------- */
    const steps = [];
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) steps.push({ i: i, j: j }); steps.push({ i: i, end: true }); }
    let k = 0, busy = false, playing = false;
    const sums = [];

    function reset() {
      k = 0; playing = false;
      for (let i = 0; i < n; i++) {
        R.set(i, 0, { html: "<span class='mw-sum'></span>", state: "zero", quiet: true });
        sums[i] = R.cell(i, 0).querySelector(".mw-sum");
        for (let j = 0; j < n; j++) M.set(i, j, { state: "plain" });
        M.cells[i].forEach(function (c) { c.classList.remove("dim", "ring"); });
      }
      for (let j = 0; j < n; j++) V.set(j, 0, { state: "plain" });
      if (cube) cube.reset();
      status.innerHTML = MW.T("Chaque ligne du résultat = <b>ligne</b> de la matrice × <b>colonne</b> du vecteur, terme à terme, puis on additionne.");
      if (btnStep) btnStep.disabled = false;
    }

    async function doStep() {
      if (busy || k >= steps.length) return;
      busy = true;
      const st = steps[k++];
      const i = st.i;
      if (st.end) {
        // simplify: drop the zero terms (basis vector) and clean up the row
        const terms = Array.prototype.slice.call(sums[i].querySelectorAll(".mw-term"));
        if (isBasis) {
          terms.forEach(function (t) { if (t.dataset.zero === "1") { t.style.transition = "opacity .5s"; t.style.opacity = ".15"; t.style.textDecoration = "line-through"; } });
          await U.wait(U.reduceMotion() ? 0 : 650);
          const keep = mName(i, bIdx);
          sums[i].innerHTML = "<span class='mw-term new'>" + U.fm(keep) + "</span>";
          sums[i].firstChild.style.color = "";
        }
        M.cells[i].forEach(function (c, j) { M.set(i, j, { state: "plain" }); });
        for (let j = 0; j < n; j++) V.set(j, 0, { state: "plain" });
        R.set(i, 0, { state: isBasis && symmetric ? (i === bIdx ? "pos" : "shear") : "on" });
        if (cube) cube.show(i);
        if (i === n - 1) {
          if (cube) cube.showTotal();
          for (let a = 0; a < n; a++) M.cells[a].forEach(function (c) { c.classList.remove("dim"); });
          status.innerHTML = isBasis
            ? MW.T("Résultat : la <b>colonne ") + idx[bIdx] + MW.T("</b> de la matrice. Multiplier par ") + U.fm("\\vec{e}_" + idx[bIdx]) + MW.T(" « extrait » cette colonne.") +
              (symmetric && res ? MW.T(" Par exemple ") + U.fm("\\vec{" + res + "} = \\tens{" + Mn + "}·\\vec{e}_" + idx[bIdx]) + MW.T(" est le vecteur contrainte sur la facette de normale ") + U.fm("\\vec{e}_" + idx[bIdx]) + "." : "")
            : MW.T("Terminé : chaque composante est une somme de ") + n + MW.T(" produits.");
          if (btnStep) btnStep.disabled = true;
        }
        busy = false;
        return;
      }
      const j = st.j;
      if (j === 0) {
        for (let a = 0; a < n; a++) M.cells[a].forEach(function (c) { c.classList.toggle("dim", a !== i); });
        status.innerHTML = MW.T("Ligne ") + (i + 1) + MW.T(" : on parcourt la ligne ") + idx[i] + MW.T(" de la matrice et la colonne du vecteur.");
      }
      M.set(i, j, { state: colState[j] }); V.set(j, 0, { state: colState[j] });
      const term = U.fm(mName(i, j)) + (isBasis ? " · " : " ") + U.fm(vName(j));
      await U.fly(F.box, M.cell(i, j), R.cell(i, 0), term, cols[j], 750);
      const span = U.h("span", { class: "mw-term new", html: (j > 0 ? " + " : "") + term });
      span.style.color = cols[j];
      if (isBasis && j !== bIdx) span.dataset.zero = "1";
      sums[i].appendChild(span);
      R.set(i, 0, { state: "on" });
      busy = false;
    }

    async function play() {
      if (playing) return;
      if (k >= steps.length) reset();
      playing = true;
      while (playing && k < steps.length) {
        await doStep();
        await U.wait(U.reduceMotion() ? 50 : 250);
      }
      playing = false;
    }
    let btnStep = null;
    const btns = [
      { label: MW.T("▶ Animer"), click: function () { play(); } },
      { label: MW.T("Pas suivant"), click: function () { playing = false; doStep(); } },
      { label: MW.T("↺ Recommencer"), click: function () { playing = false; setTimeout(reset, 60); } }
    ];
    F.buttons(F.foot, btns);
    btnStep = btns[1].el;
    reset();
  });

  /* Small cube for schema="cube": face of normal e_b, components of T = σ·e_b.
     The cube is turned so that e_b points to the right of the screen. */
  function drawCube(F, U, idx, b, Mn, res) {
    const svg = F.svg(360, 300);
    const r = b, d = (b + 1) % 3, u = (b + 2) % 3;          // right, depth, up
    const S = 120, ox = 70, oy = 245;
    const P = function (cr, cd, cu) { return [ox + S * (cr + 0.5 * cd), oy - S * (0.32 * cd + cu)]; };
    const o = P(0, 0, 0);
    [[1.75, 0, 0, r], [0, 1.45, 0, d], [0, 0, 1.55, u]].forEach(function (a) {
      const e = P(a[0], a[1], a[2]);
      U.arrow(svg, "", "var(--mw-muted)").set(o[0], o[1], e[0], e[1], { head: 8 });
      U.svgText(svg, e[0] + 9, e[1] - 6, idx[a[3]], { cls: "small", anchor: "start" });
    });
    const poly = function (list, hl) {
      const pg = U.s("polygon", { points: list.map(function (p) { return P(p[0], p[1], p[2]).join(","); }).join(" "), class: "body" }, svg);
      if (hl) pg.style.fill = "color-mix(in srgb, var(--mw-n) 30%, transparent)";
      return pg;
    };
    poly([[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]);              // front
    poly([[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]);              // top
    poly([[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], true);        // face of normal e_b
    const C = [1, 0.5, 0.55], Cs = P(C[0], C[1], C[2]);
    // the normal n (drawn a little lower on the same face)
    const n0 = P(1, 0.5, 0.18), n1 = P(1.32, 0.5, 0.18);
    U.arrow(svg, "", "var(--mw-n)").set(n0[0], n0[1], n1[0], n1[1], { head: 8 });
    U.svgText(svg, n1[0] + 6, n1[1] + 4, "n", { vec: true, color: "var(--mw-n)", anchor: "start" });
    // components of T (one per row of the product), then T itself
    const L = { r: 0.62, d: 0.5, u: 0.42 };
    const tip = function (axis) {
      const v = [0, 0, 0];
      if (axis === r) v[0] = L.r; else if (axis === d) v[1] = L.d; else v[2] = L.u;
      return P(C[0] + v[0], C[1] + v[1], C[2] + v[2]);
    };
    const off = {}; off[r] = [8, 14]; off[d] = [6, 15]; off[u] = [-8, -10];
    const comps = [0, 1, 2].map(function (i) {
      const t = tip(i), col = i === b ? "var(--mw-pos)" : "var(--mw-shear)";
      const a = U.arrow(svg, "", col).set(Cs[0], Cs[1], t[0], t[1]);
      const l = U.svgText(svg, t[0] + off[i][0], t[1] + off[i][1], Mn + "_" + idx[i] + idx[b], { color: col, anchor: i === u ? "end" : "start" });
      return { a: a, l: l };
    });
    const pt = function (x, y, z) { return P(C[0] + x, C[1] + y, C[2] + z); };
    const T1 = pt(L.r, L.d, L.u);
    // dashed box: T is the sum of its three components
    const guide = U.s("path", { fill: "none", "stroke-width": 1, "stroke-dasharray": "3 3" }, svg);
    guide.style.stroke = "var(--mw-muted)";
    const V = [[L.r, 0, 0], [0, L.d, 0], [0, 0, L.u]];
    const add = function (p, q) { return [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; };
    const seg = function (p, q) { const a = pt(p[0], p[1], p[2]), c = pt(q[0], q[1], q[2]); return "M" + a.join(",") + " L" + c.join(","); };
    const s01 = add(V[0], V[1]), s02 = add(V[0], V[2]), s12 = add(V[1], V[2]), all = add(s01, V[2]);
    guide.setAttribute("d", seg(V[0], s01) + seg(V[1], s01) + seg(V[0], s02) + seg(V[2], s02) + seg(V[1], s12) + seg(V[2], s12) + seg(s01, all) + seg(s02, all) + seg(s12, all));
    const T = U.arrow(svg, "", "var(--mw-T)").set(Cs[0], Cs[1], T1[0], T1[1]);
    const TL = U.svgText(svg, T1[0] + 10, T1[1] - 6, res || "T", { vec: true, color: "var(--mw-T)", anchor: "start" });
    const fade = [guide, TL].concat(comps.map(function (o) { return o.l; }));
    fade.forEach(function (e) { e.style.transition = "opacity .4s"; });
    const api = {
      reset: function () {
        comps.forEach(function (o) { o.a.hide(); o.l.style.opacity = 0; });
        T.hide(); TL.style.opacity = 0; if (TL._vec) TL._vec.style.opacity = 0; guide.style.opacity = 0;
      },
      show: function (i) { comps[i].a.show(); comps[i].l.style.opacity = 1; },
      showTotal: function () { T.show(); TL.style.opacity = 1; if (TL._vec) TL._vec.style.opacity = 1; guide.style.opacity = 1; }
    };
    api.reset();
    return api;
  }
})();
