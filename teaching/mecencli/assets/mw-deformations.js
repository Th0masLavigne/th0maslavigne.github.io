/* =====================================================================
   Widget "deformations-2d" — deform a square by pulling its corners
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="deformations-2d"}
       :::
   Options:
       epsilon="oui"   also shows ε (small strains) and compares it with
                       e = ½(C − 1) (warns when the rotation is not small)
       boutons="non"   hides the preset buttons

   Drag the tip of the green arrow (segment initially along E_x) or of
   the pink arrow (segment initially along E_y); drag the inside of the
   shape to translate it; drag the round arrow to rotate it.
   The matrices F, C (and ε) light up with SYMBOLS only:
   "1" / "0" when a term equals the undeformed value, F_xx, C_xy… otherwise.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  MW.register("deformations-2d", function (root, opts, U) {
    const withEps = U.yes(U.attr(root, "epsilon", "non"));
    const F = U.frame(root, MW.T("Déformez le carré : tirez sur les flèches"),
      MW.T("↔ extrémités des flèches · intérieur = translation · ⟳ = rotation"));

    /* ---------- state: x = t + F·X  (X in units of the side L) ---------- */
    let Fm = [[1, 0], [0, 1]];
    let t = [0, 0];
    let focus = null;
    const TOL = 0.035;

    /* ---------- drawing ---------- */
    const W = 440, Hh = 380, Ax = 125, Ay = 265, L = 115;
    const svg = F.svg(W, Hh);
    const toS = function (p) { return [Ax + p[0] * L, Ay - p[1] * L]; };
    const fromS = function (q) { return [(q[0] - Ax) / L, (Ay - q[1]) / L]; };
    // axes
    U.arrow(svg, "", "var(--mw-ink)").set(30, 350, 78, 350, { head: 8 });
    U.arrow(svg, "", "var(--mw-ink)").set(30, 350, 30, 302, { head: 8 });
    U.svgText(svg, 88, 350, "E_x", { vec: true, anchor: "start", cls: "small" });
    U.svgText(svg, 30, 292, "E_y", { vec: true, cls: "small" });
    // reference square
    const ref = U.s("polygon", { class: "ref", points: [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (p) { const q = toS(p); return q.join(","); }).join(" ") }, svg);
    const refLab = [["A", 0, 0, -12, 14], ["B", 1, 0, 10, 14], ["D", 1, 1, 10, -8], ["C", 0, 1, -12, -8]].map(function (r) {
      const q = toS([r[1], r[2]]);
      return U.svgText(svg, q[0] + r[3], q[1] + r[4], r[0], { cls: "small", color: "var(--mw-muted)" });
    });
    const body = U.s("polygon", { class: "body" }, svg);
    body.style.cursor = "move";
    const gU = U.s("g", {}, svg);
    const uArr = [U.arrow(gU, "thin", "var(--mw-u)"), U.arrow(gU, "thin", "var(--mw-u)"), U.arrow(gU, "thin", "var(--mw-u)"), U.arrow(gU, "thin", "var(--mw-u)")];
    const uLab = U.svgText(gU, 0, 0, "u", { vec: true, color: "var(--mw-u)", cls: "small" });
    const arc = U.s("path", { fill: "none", "stroke-width": 2 }, svg); arc.style.stroke = "var(--mw-shear)";
    const arcLab = U.svgText(svg, 0, 0, "", { cls: "small", color: "var(--mw-shear)" });
    const vA = U.arrow(svg, "", "var(--mw-a)"), vB = U.arrow(svg, "", "var(--mw-b)");
    const labA = U.svgText(svg, 0, 0, "a", { vec: true, color: "var(--mw-a)" });
    const labB = U.svgText(svg, 0, 0, "b", { vec: true, color: "var(--mw-b)" });
    const hA = U.handle(svg, "var(--mw-a)"), hB = U.handle(svg, "var(--mw-b)");
    // rotation handle
    const rot = U.s("g", { class: "handle" }, svg);
    U.s("circle", { r: 16, class: "hit" }, rot);
    const rotPath = U.s("path", { d: "M -9 -3 A 10 10 0 1 1 -3 9", fill: "none", "stroke-width": 2.4 }, rot);
    rotPath.style.stroke = "var(--mw-hl)";
    const rotHead = U.s("path", { d: "M -3 9 l 6 -1 l -4 -5 z" }, rot); rotHead.style.fill = "var(--mw-hl)";

    function cur(X) { return [t[0] + Fm[0][0] * X[0] + Fm[0][1] * X[1], t[1] + Fm[1][0] * X[0] + Fm[1][1] * X[1]]; }
    function snapF() {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const id = i === j ? 1 : 0;
        if (Math.abs(Fm[i][j] - id) < TOL) Fm[i][j] = id;
      }
      if (Math.hypot(t[0], t[1]) < 0.04) t = [0, 0];
    }
    // dragging the two material vectors
    U.drag(hA.g, svg, function (p) {
      const q = fromS([p.x, p.y]);
      Fm[0][0] = q[0] - t[0]; Fm[1][0] = q[1] - t[1];
      limit(); snapF(); render();
    }, function () { focus = null; });
    U.drag(hB.g, svg, function (p) {
      const q = fromS([p.x, p.y]);
      Fm[0][1] = q[0] - t[0]; Fm[1][1] = q[1] - t[1];
      limit(); snapF(); render();
    }, function () { focus = null; });
    function limit() {   // keep the shape on screen and det F > 0
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Fm[i][j] = Math.max(-1.6, Math.min(1.9, Fm[i][j]));
      const J = Fm[0][0] * Fm[1][1] - Fm[0][1] * Fm[1][0];
      if (J < 0.15) { const k = Math.sqrt(0.15 / Math.max(J, 1e-3)); if (J > 0) { Fm[0][0] *= k; Fm[1][1] *= k; } else { Fm[0][0] = Math.abs(Fm[0][0]) + 0.2; Fm[1][1] = Math.abs(Fm[1][1]) + 0.2; } }
    }
    // translation
    let grab = null;
    U.drag(body, svg, function (p) {
      const q = fromS([p.x, p.y]);
      t = [Math.max(-0.8, Math.min(1.2, grab.t[0] + q[0] - grab.q[0])), Math.max(-0.7, Math.min(0.6, grab.t[1] + q[1] - grab.q[1]))];
      snapF(); render();
    }, function (p) { grab = { q: fromS([p.x, p.y]), t: t.slice() }; });
    // rotation about the centre of the shape
    let rgrab = null;
    U.drag(rot, svg, function (p) {
      const g = rgrab.g, a = Math.atan2(-(p.y - g[1]), p.x - g[0]);
      const d = a - rgrab.a; rgrab.a = a;
      const c = Math.cos(d), s = Math.sin(d);
      const R = [[c, -s], [s, c]];
      Fm = mul(R, Fm);
      const gp = fromS(g);
      const tg = [t[0] - gp[0], t[1] - gp[1]];
      t = [gp[0] + c * tg[0] - s * tg[1], gp[1] + s * tg[0] + c * tg[1]];
      render();
    }, function () { const gp = cur([0.5, 0.5]); rgrab = { g: toS(gp), a: 0 }; rgrab.a = Math.atan2(-(rotPos[1] - rgrab.g[1]), rotPos[0] - rgrab.g[0]); });
    let rotPos = [0, 0];

    function mul(A, B) { return [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]]; }
    function tr(A) { return [[A[0][0], A[1][0]], [A[0][1], A[1][1]]]; }

    /* ---------- panel ---------- */
    const rowA = U.h("div", { class: "mw-row" });
    const MF = U.matrix(2, 2, { label: "\\tens{F}" });
    const MC = U.matrix(2, 2, { label: "\\tens{C}" });
    rowA.appendChild(MF.el); rowA.appendChild(MC.el);
    F.panel.appendChild(rowA);
    const Jline = U.h("div", { class: "mw-row" });
    F.panel.appendChild(Jline);
    let ME = null, MEps = null, rowB = null;
    if (withEps) {
      rowB = U.h("div", { class: "mw-row" });
      ME = U.matrix(2, 2, { label: "\\tens{e}", small: true });
      MEps = U.matrix(2, 2, { label: "\\tens{ε}", small: true });
      rowB.appendChild(ME.el); rowB.appendChild(MEps.el);
      F.panel.appendChild(rowB);
    }
    const status = F.status();
    const nF = [["F_xx", "F_xy"], ["F_yx", "F_yy"]], nC = [["C_xx", "C_xy"], ["C_xy", "C_yy"]];
    MC.cells.forEach(function (row, i) {
      row.forEach(function (c, j) {
        c.classList.add("clickable");
        c.addEventListener("pointerenter", function () { focus = [i, j]; render(); });
        c.addEventListener("click", function () { focus = [i, j]; render(); });
        c.addEventListener("pointerleave", function () { focus = null; render(); });
      });
    });

    /* ---------- presets ---------- */
    let anim = null;
    function goTo(F2, t2) {
      if (anim) anim.cancel();
      const F1 = Fm.map(function (r) { return r.slice(); }), t1 = t.slice();
      // rotations are interpolated as rotations (polar angle), the rest linearly
      anim = U.tween(U.reduceMotion() ? 1 : 900, function (k) {
        if (F2.rot !== undefined) {
          const a = F2.rot * k, c = Math.cos(a), s = Math.sin(a);
          Fm = [[c, -s], [s, c]];
          t = [t1[0] + (t2[0] - t1[0]) * k, t1[1] + (t2[1] - t1[1]) * k];
        } else {
          for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Fm[i][j] = F1[i][j] + (F2[i][j] - F1[i][j]) * k;
          t = [t1[0] + (t2[0] - t1[0]) * k, t1[1] + (t2[1] - t1[1]) * k];
        }
        render();
      }, function () { snapF(); render(); });
    }
    if (U.attr(root, "boutons", "oui") !== "non") {
      F.buttons(F.foot, [
        { label: MW.T("Translation"), click: function () { goTo([[1, 0], [0, 1]], [0.55, 0.3]); } },
        { label: MW.T("Rotation"), click: function () {
          const a = 0.5, c = Math.cos(a), s = Math.sin(a);
          // rotate about the centre of the square
          goTo({ rot: a }, [0.5 - (c * 0.5 - s * 0.5), 0.5 - (s * 0.5 + c * 0.5)]);
        } },
        { label: MW.T("Étirement selon x"), click: function () { goTo([[1.5, 0], [0, 0.85]], [0, 0]); } },
        { label: MW.T("Compression selon y"), click: function () { goTo([[1.08, 0], [0, 0.6]], [0, 0]); } },
        { label: MW.T("Glissement"), click: function () { goTo([[1, 0.55], [0, 1]], [0, 0]); } },
        { label: MW.T("↺ Repos"), click: function () { goTo([[1, 0], [0, 1]], [0, 0]); } }
      ]);
    }

    /* ---------- render ---------- */
    function isId(v, i, j, tol) { return Math.abs(v - (i === j ? 1 : 0)) < (tol || TOL); }
    function render() {
      const a = cur([0, 0]), b = cur([1, 0]), d = cur([1, 1]), c = cur([0, 1]);
      const S = [a, b, d, c].map(toS);
      body.setAttribute("points", S.map(function (q) { return q.join(","); }).join(" "));
      vA.set(S[0][0], S[0][1], S[1][0], S[1][1]);
      vB.set(S[0][0], S[0][1], S[3][0], S[3][1]);
      hA.at(S[1][0], S[1][1]); hB.at(S[3][0], S[3][1]);
      U.moveSvgText(labA, (S[0][0] + S[1][0]) / 2 + 4, (S[0][1] + S[1][1]) / 2 + 16);
      U.moveSvgText(labB, (S[0][0] + S[3][0]) / 2 - 16, (S[0][1] + S[3][1]) / 2);
      // displacement arrows u = x − X at the corners
      const R0 = [[0, 0], [1, 0], [1, 1], [0, 1]].map(toS);
      let umax = 0;
      for (let k = 0; k < 4; k++) {
        uArr[k].set(R0[k][0], R0[k][1], S[k][0], S[k][1], { head: 7 });
        umax = Math.max(umax, Math.hypot(S[k][0] - R0[k][0], S[k][1] - R0[k][1]));
      }
      const kk = 2;
      U.moveSvgText(uLab, (R0[kk][0] + S[kk][0]) / 2 + 10, (R0[kk][1] + S[kk][1]) / 2 - 10);
      uLab.style.display = Math.hypot(S[kk][0] - R0[kk][0], S[kk][1] - R0[kk][1]) > 25 ? "" : "none";
      if (uLab._vec) uLab._vec.style.display = uLab.style.display;
      // rotation handle above-right of the shape
      const g = toS(cur([0.5, 0.5]));
      const top = S.reduce(function (m, q) { return q[1] < m[1] ? q : m; }, S[0]);
      rotPos = [Math.min(W - 20, Math.max(g[0] + 70, top[0] + 30)), Math.max(20, top[1] - 22)];
      rot.setAttribute("transform", "translate(" + rotPos[0] + "," + rotPos[1] + ")");

      // ---- matrices
      const C = mul(tr(Fm), Fm);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const f = Fm[i][j], cc = C[i][j];
        const fid = isId(f, i, j), cid = isId(cc, i, j);
        MF.set(i, j, { html: fid ? (i === j ? "1" : "0") : U.fm(nF[i][j]), state: fid ? (i === j ? "one" : "zero") : "on" });
        MC.set(i, j, { html: cid ? (i === j ? "1" : "0") : U.fm(nC[i][j]), state: cid ? (i === j ? "one" : "zero") : (i === j ? (cc > 1 ? "pos" : "neg") : "shear"),
          badge: cid ? "" : (i === j ? (cc > 1 ? "> 1" : "< 1") : "") });
        MC.cell(i, j).classList.toggle("focus", !!(focus && focus[0] === i && focus[1] === j));
      }
      const J = Fm[0][0] * Fm[1][1] - Fm[0][1] * Fm[1][0];
      const Jtxt = Math.abs(J - 1) < 0.04 ? MW.T("= 1 : l'aire est conservée") : (J > 1 ? MW.T("&gt; 1 : l'aire augmente") : MW.T("&lt; 1 : l'aire diminue"));
      Jline.innerHTML = U.fm("J = det \\tens{F} = \\sqrt{det \\tens{C}}") + " &nbsp;" + Jtxt;

      let warn = "";
      if (withEps) {
        const E = [[(C[0][0] - 1) / 2, C[0][1] / 2], [C[1][0] / 2, (C[1][1] - 1) / 2]];
        const Ep = [[Fm[0][0] - 1, (Fm[0][1] + Fm[1][0]) / 2], [(Fm[0][1] + Fm[1][0]) / 2, Fm[1][1] - 1]];
        let mismatch = false;
        const nE = [["e_xx", "e_xy"], ["e_xy", "e_yy"]], nEp = [["ε_xx", "ε_xy"], ["ε_xy", "ε_yy"]];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          const z1 = Math.abs(E[i][j]) < TOL / 1.5, z2 = Math.abs(Ep[i][j]) < TOL / 1.5;
          ME.set(i, j, { html: z1 ? "0" : U.fm(nE[i][j]), state: z1 ? "zero" : (i === j ? (E[i][j] > 0 ? "pos" : "neg") : "shear") });
          MEps.set(i, j, { html: z2 ? "0" : U.fm(nEp[i][j]), state: z2 ? "zero" : (i === j ? (Ep[i][j] > 0 ? "pos" : "neg") : "shear") });
          if (z1 !== z2 || Math.abs(E[i][j] - Ep[i][j]) > 0.08) mismatch = true;
        }
        if (mismatch) warn = MW.T("<br><span class='mw-pill warn'>attention</span> ") + U.fm("\\tens{ε}") + MW.T(" et ") + U.fm("\\tens{e}") +
          MW.T(" ne coïncident plus : la transformation (ou la rotation) n'est <b>pas petite</b>, ") + U.fm("\\tens{ε}") + MW.T(" n'est plus valable.");
      }

      // ---- geometric meaning of the focused term of C
      arc.style.display = "none"; arcLab.style.display = "none";
      vA.g.classList.remove("glow"); vB.g.classList.remove("glow");
      if (focus) {
        if (focus[0] === focus[1]) {
          (focus[0] === 0 ? vA : vB).g.classList.add("glow");
          const nm = focus[0] === 0 ? "x" : "y";
          status.innerHTML = U.fm("C_" + nm + nm + " = λ_" + nm + "^2 = (ℓ_" + nm + "/L_" + nm + ")^2") + MW.T(" : dilatation (au carré) du segment initialement selon ") +
            U.fm("\\vec{E}_" + nm) + MW.T(" (flèche ") + (nm === "x" ? MW.T("verte") : MW.T("rose")) + "). " + U.fm("C_" + nm + nm) + MW.T(" = 1 : longueur inchangée.");
        } else {
          const p0 = S[0], u1 = [S[1][0] - p0[0], S[1][1] - p0[1]], u2 = [S[3][0] - p0[0], S[3][1] - p0[1]];
          const a1 = Math.atan2(u1[1], u1[0]), a2 = Math.atan2(u2[1], u2[0]), r = 30;
          let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
          const q1 = [p0[0] + r * Math.cos(a1), p0[1] + r * Math.sin(a1)], q2 = [p0[0] + r * Math.cos(a2), p0[1] + r * Math.sin(a2)];
          arc.setAttribute("d", "M" + q1.join(",") + " A" + r + "," + r + " 0 0," + (da > 0 ? 1 : 0) + " " + q2.join(","));
          arc.style.display = "";
          const am = a1 + da / 2;
          U.setSvgText(arcLab, "π/2 − γ"); arcLab.style.display = "";
          U.moveSvgText(arcLab, p0[0] + (r + 26) * Math.cos(am), p0[1] + (r + 16) * Math.sin(am));
          status.innerHTML = U.fm("C_xy") + MW.T(" mesure le <b>glissement</b> : l'angle entre les deux flèches, droit au départ, vaut ") + U.fm("π/2 − γ") +
            MW.T(" avec ") + U.fm("sin γ = C_xy / \\sqrt{C_xx C_yy}") + ". " + U.fm("C_xy = 0") + MW.T(" : l'angle reste droit.");
        }
        return;
      }
      const Fid = [0, 1].every(function (i) { return [0, 1].every(function (j) { return isId(Fm[i][j], i, j); }); });
      const Cid = [0, 1].every(function (i) { return [0, 1].every(function (j) { return isId(C[i][j], i, j); }); });
      const moved = Math.hypot(t[0], t[1]) > 0.04;
      let msg;
      if (Fid && !moved) msg = MW.T("Configuration de référence : ") + U.fm("\\tens{F} = \\tens{C} = \\tens{1}") + MW.T(". Tirez sur une flèche.");
      else if (Fid) msg = MW.T("<b>Translation</b> : les points se déplacent (") + U.fm("\\vec{u} ≠ 0") + MW.T(") mais ") + U.fm("\\tens{F} = \\tens{1}") + MW.T(" → aucune déformation.");
      else if (Cid) msg = MW.T("<b>Rotation de corps rigide</b> : ") + U.fm("\\tens{F} ≠ \\tens{1}") + MW.T(" (F contient la rotation) mais ") + U.fm("\\tens{C} = \\tens{1}") + MW.T(" → aucune déformation.");
      else {
        const parts = [];
        if (!isId(C[0][0], 0, 0)) parts.push(C[0][0] > 1 ? MW.T("allongement selon x") : MW.T("raccourcissement selon x"));
        if (!isId(C[1][1], 1, 1)) parts.push(C[1][1] > 1 ? MW.T("allongement selon y") : MW.T("raccourcissement selon y"));
        if (!isId(C[0][1], 0, 1)) parts.push(MW.T("glissement entre x et y"));
        msg = MW.T("<b>Déformation</b> : ") + parts.join(", ") + MW.T(". Cliquez un terme de ") + U.fm("\\tens{C}") + MW.T(" pour le voir sur le dessin.");
      }
      status.innerHTML = msg + warn;
    }
    render();
    hA.ring();
  });
})();
