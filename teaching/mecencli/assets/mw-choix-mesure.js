/* =====================================================================
   Widget "choix-mesure" — one stretch, four strain measures
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="choix-mesure"}
       :::
   Options:
       mesure="green|biot|hencky|almansi"   measure shown first (default: green)

   A small square is stretched (slider) and rotated (slider). The arrows
   of the chosen measure are drawn on the configuration it is written in:
   reference (Green-Lagrange, Biot, ln U), current (Almansi, ln V).
   The four curves "measure versus stretch" are compared beside it.
   Qualitative only: no numbers, except λ = 1 at rest.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW, T = MW.T;

  MW.register("choix-mesure", function (root, opts, U) {
    const F = U.frame(root, T("Un étirement, quatre mesures", "One stretch, four measures"),
      T("Choisissez une mesure, puis étirez et tournez le tissu", "Choose a measure, then stretch and rotate the tissue"));

    /* ---------- the four measures ---------- */
    const l = "<i>ℓ</i>", L = "<i>L</i>", la = "<i>λ</i>";
    const REF = T("référence", "reference"), CUR = T("actuelle", "current");
    const M = {
      green: { name: "Green-Lagrange", f: function (x) { return (x * x - 1) / 2; }, ref: true, cur: false,
        def: U.fm("\\frac{" + l + "^2 − " + L + "^2}{2 " + L + "^2} = ½(" + la + "^2 − 1)"),
        conf: "<b>" + REF + "</b> : " + U.fm("\\tens{e} = ½(\\tens{C} − \\tens{1})"),
        use: T("lois des tissus mous, éléments finis, suivi de marqueurs", "laws of soft tissues, finite elements, marker tracking"),
        note: T("se calcule directement avec ", "computed directly from ") + U.fm("\\tens{F}") + T(", sans racine ni logarithme", ", no square root, no logarithm") },
      biot: { name: "Biot", f: function (x) { return x - 1; }, ref: true, cur: false,
        def: U.fm("\\frac{" + l + " − " + L + "}{" + L + "} = " + la + " − 1"),
        conf: "<b>" + REF + "</b> : " + U.fm("\\tens{e}_B = \\tens{U} − \\tens{1}"),
        use: T("machine de traction, « strain » de l'échocardiographie", "tensile testing machine, “strain” in echocardiography"),
        note: T("c'est l'allongement relatif, le plus parlant", "it is the relative elongation, the easiest to picture") },
      hencky: { name: "Hencky", f: Math.log, ref: true, cur: true,
        def: U.fm("ln \\frac{" + l + "}{" + L + "} = ln " + la),
        conf: "<b>" + REF + "</b> : " + U.fm("ln \\tens{U}") + T(", ou ", ", or ") + "<b>" + CUR + "</b> : " + U.fm("ln \\tens{V}"),
        use: T("très grandes déformations, métaux, Doppler tissulaire", "very large strains, metals, tissue Doppler"),
        note: T("les étapes s'additionnent ; doubler ou diviser par deux donne la même valeur, au signe près", "successive steps add up; doubling or halving gives the same value, with opposite signs") },
      almansi: { name: "Almansi", f: function (x) { return (1 - 1 / (x * x)) / 2; }, ref: false, cur: true,
        def: U.fm("\\frac{" + l + "^2 − " + L + "^2}{2 " + l + "^2} = ½(1 − 1/" + la + "^2)"),
        conf: "<b>" + CUR + "</b> : " + U.fm("\\tens{e}_A = ½(\\tens{1} − \\tens{V}^{−2})"),
        use: T("cartes tracées sur la forme déformée, image du tissu déformé", "maps drawn on the deformed shape, image of the deformed tissue"),
        note: T("ses directions sont celles que l'on voit sur le tissu déformé", "its directions are those seen on the deformed tissue") }
    };
    let sel = M[U.attr(root, "mesure", "green")] ? U.attr(root, "mesure", "green") : "green";
    let s = 0.58, rot = 25;                               // λ = 2^s, rotation in degrees

    /* ---------- the two configurations ---------- */
    const svg = F.svg(420, 300), K = 46, R0 = [100, 165], C0 = [308, 165];
    function config(c, title) {
      const g = U.s("g", {}, svg);
      const lab = U.svgText(g, c[0], 14, "", { cls: "ui" }); lab.textContent = title;
      const body = U.s("polygon", { class: "body" }, g);
      const ell = U.s("path", { fill: "none", "stroke-width": 1.4, opacity: .55 }, g); ell.style.stroke = "var(--mw-ink)";
      const axes = U.s("path", { class: "ref" }, g);
      const arrows = [0, 1, 2, 3].map(function () { return U.arrow(g, ""); });
      const zero = U.s("circle", { cx: c[0], cy: c[1], r: 4 }, g); zero.style.fill = "var(--mw-ink)";
      return { g: g, c: c, body: body, ell: ell, axes: axes, arrows: arrows, zero: zero };
    }
    const ref = config(R0, T("configuration de référence", "reference configuration"));
    const cur = config(C0, T("configuration actuelle", "current configuration"));
    const lE = [U.svgText(ref.g, 0, 0, "E_I", { vec: true, cls: "small" }), U.svgText(ref.g, 0, 0, "E_II", { vec: true, cls: "small" })];
    const phi = U.arrow(svg, "", "var(--mw-muted)").set(162, 70, 232, 70, { head: 9 });
    phi.g.setAttribute("opacity", .9);
    U.svgText(svg, 197, 53, "ϕ", { vec: true });
    const turn = U.s("path", { fill: "none", "stroke-width": 2 }, cur.g); turn.style.stroke = "var(--mw-hl)";

    function drawConfig(q, l1, l2, a, on, v) {
      const co = Math.cos(a), si = Math.sin(a);
      const P = function (x, y) { return [q.c[0] + K * (co * x - si * y), q.c[1] - K * (si * x + co * y)]; };
      const str = function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); };
      q.body.setAttribute("points", [[-l1, -l2], [l1, -l2], [l1, l2], [-l1, l2]].map(function (p) { return str(P(p[0], p[1])); }).join(" "));
      let d = "";
      for (let k = 0; k <= 48; k++) { const t = k / 48 * 2 * Math.PI; d += (k ? "L" : "M") + str(P(l1 * Math.cos(t), l2 * Math.sin(t))); }
      q.ell.setAttribute("d", d + "Z");
      const ax = l1 + .4, ay = l2 + .4;
      q.axes.setAttribute("d", "M" + str(P(-ax, 0)) + "L" + str(P(ax, 0)) + "M" + str(P(0, -ay)) + "L" + str(P(0, ay)));
      // arrows of the measure: outwards (lengthening), inwards (shortening); length grows with the value
      const small = Math.abs(v[0]) < .012 && Math.abs(v[1]) < .012;
      q.zero.style.display = on && small ? "" : "none";
      [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]].forEach(function (u, k) {
        const w = v[u[2]], n = .22 + 1.25 * Math.pow(Math.abs(w) / 1.5, .62), ar = q.arrows[k];
        if (!on || Math.abs(w) < .012) { ar.hide(); return; }
        const i = P(u[0] * .1, u[1] * .1), o = P(u[0] * (.1 + n), u[1] * (.1 + n));
        ar.color(w > 0 ? "var(--mw-pos)" : "var(--mw-neg)");
        if (w > 0) ar.set(i[0], i[1], o[0], o[1], { head: 10 }); else ar.set(o[0], o[1], i[0], i[1], { head: 10 });
      });
      q.g.setAttribute("opacity", on ? 1 : .38);
      return P;
    }

    /* ---------- the four curves ---------- */
    const plot = U.s("svg", { viewBox: "0 0 420 300", role: "img" }, F.panel); U.defs(plot);
    const X = function (x) { return 40 + (x - .5) * 172; }, Y = function (y) { return 158 - y * 86; };
    const rest = U.s("line", { x1: X(1), x2: X(1), y1: 26, y2: 292, class: "ref" }, plot); rest.style.strokeWidth = 1.2;
    U.arrow(plot, "", "var(--mw-ink)").set(X(.5) - 8, Y(0), X(2) + 24, Y(0), { head: 8 });
    U.svgText(plot, X(2) + 30, Y(0) + 17, "λ");
    U.svgText(plot, X(1) + 6, Y(0) + 15, "1", { cls: "small", anchor: "start" });
    U.svgText(plot, X(1), 14, "", { cls: "ui" }).textContent = T("déformation", "strain");
    const now = U.s("line", { "stroke-width": 1.4 }, plot); now.style.stroke = "var(--mw-u)";
    Object.keys(M).forEach(function (k) {
      const m = M[k];
      let d = "";
      for (let i = 0; i <= 60; i++) { const x = .5 + 1.5 * i / 60; d += (i ? "L" : "M") + X(x).toFixed(1) + "," + Y(m.f(x)).toFixed(1); }
      m.line = U.s("path", { d: d, fill: "none" }, plot);
      m.lab = U.svgText(plot, X(2) + 12, Y(m.f(2)), "", { cls: "ui", anchor: "start" }); m.lab.textContent = m.name;
      m.dot = U.s("circle", { "stroke-width": 1.6 }, plot); m.dot.style.stroke = "var(--mw-bg)";
    });

    /* ---------- controls ---------- */
    const rows = F.buttons(F.foot, Object.keys(M).map(function (k) { return { label: M[k].name, click: function () { sel = k; render(); } }; }));
    const sliders = U.h("div", { class: "mw-row cx-sliders" });
    function slider(txt, min, max, step, val, on) {
      const e = U.h("input", { type: "range", class: "mw-slider", min: min, max: max, step: step, value: val, "aria-label": txt });
      e.addEventListener("input", function () { on(+e.value); render(); });
      sliders.appendChild(U.h("label", { class: "mw-switch" }, [txt, e]));
      return e;
    }
    // the value 0 (rest) attracts the slider: λ = 1 and no rotation are easy to reach
    slider(T("étirement", "stretch"), -1, 1, .01, s, function (v) { s = Math.abs(v) < .035 ? 0 : v; });
    slider(T("rotation", "rotation"), -40, 40, 1, rot, function (v) { rot = Math.abs(v) < 2.5 ? 0 : v; });
    F.foot.appendChild(sliders);
    const status = F.status(F.foot);
    const info = U.h("dl", { class: "ms-info" });
    const card = [T("Définition", "Definition"), T("Configuration", "Configuration"), T("On la rencontre", "Where it is used"), T("À savoir", "Good to know")]
      .map(function (t) { const dd = U.h("dd"); info.appendChild(U.h("div", {}, [U.h("dt", { text: t }), dd])); return dd; });
    F.foot.appendChild(info);

    /* ---------- render ---------- */
    let shown = null;
    function render() {
      const m = M[sel], x = Math.pow(2, s), y = 1 / Math.sqrt(x), a = rot * Math.PI / 180;   // y: the tissue keeps its volume
      const v = [m.f(x), m.f(y)];
      const P = drawConfig(ref, 1, 1, 0, m.ref, v), Q = drawConfig(cur, x, y, a, m.cur, v);
      const e1 = P(1.72, 0), e2 = P(0, 1.72);
      U.moveSvgText(lE[0], e1[0], e1[1]); U.moveSvgText(lE[1], e2[0], e2[1]);
      if (rot) {                                          // angle between the horizontal and the rotated direction
        const r = K * (x + .3);
        turn.setAttribute("d", "M" + (C0[0] + r) + "," + C0[1] + " A" + r + "," + r + " 0 0," + (rot > 0 ? 0 : 1) + " " + (C0[0] + r * Math.cos(a)).toFixed(1) + "," + (C0[1] - r * Math.sin(a)).toFixed(1));
      } else turn.setAttribute("d", "");
      now.setAttribute("x1", X(x)); now.setAttribute("x2", X(x)); now.setAttribute("y1", Y(M.green.f(x))); now.setAttribute("y2", Y(M.almansi.f(x)));
      Object.keys(M).forEach(function (k, i) {
        const c = M[k], on = k === sel;
        c.line.style.stroke = on ? "var(--mw-ink)" : "var(--mw-muted)"; c.line.setAttribute("stroke-width", on ? 3.4 : 1.5);
        c.lab.style.fontWeight = on ? 700 : 400; c.lab.style.fill = on ? "var(--mw-ink)" : "var(--mw-muted)";
        c.dot.setAttribute("cx", X(x)); c.dot.setAttribute("cy", Y(c.f(x))); c.dot.setAttribute("r", on ? 6.5 : 3.6);
        c.dot.style.fill = on ? "var(--mw-u)" : "var(--mw-muted)";
        rows.children[i].classList.toggle("active", on);
        rows.children[i].setAttribute("aria-pressed", on);
      });
      plot.appendChild(m.line); plot.appendChild(m.dot);  // the chosen one on top
      if (shown !== sel) { card[0].innerHTML = m.def; card[1].innerHTML = m.conf; card[2].innerHTML = m.use; card[3].innerHTML = m.note; shown = sel; }

      let msg;
      if (!s) msg = rot ? T("<b>Rotation seule</b> : les quatre mesures restent nulles. Aucune ne confond rotation et déformation.", "<b>Rotation only</b>: the four measures stay at zero. None of them mistakes a rotation for a strain.")
        : T("Au repos, les quatre mesures sont nulles. Étirez ou tournez le tissu.", "At rest, the four measures are zero. Stretch or rotate the tissue.");
      else {
        msg = Math.abs(s) < .09 ? T("<b>Petite déformation</b> : les quatre mesures se confondent, le choix ne compte pas. ", "<b>Small strain</b>: the four measures coincide, the choice does not matter. ")
          : s > 0 ? T("<b>Étirement</b> : Green-Lagrange donne la plus grande valeur, Almansi la plus petite. ", "<b>Lengthening</b>: Green-Lagrange gives the largest value, Almansi the smallest. ")
          : T("<b>Raccourcissement</b> : c'est l'inverse, Almansi donne la plus grande valeur absolue. ", "<b>Shortening</b>: the other way round, Almansi gives the largest absolute value. ");
        if (rot) msg += sel === "hencky" ? T("Mêmes valeurs dans les deux configurations, selon des directions tournées.", "Same values in both configurations, along rotated directions.")
          : m.ref ? T("Le tissu a tourné, les flèches non : elles sont tracées sur le tissu au repos.", "The tissue has rotated, the arrows have not: they are drawn on the tissue at rest.")
          : T("Les flèches ont tourné avec le tissu : elles sont tracées sur le tissu déformé.", "The arrows have rotated with the tissue: they are drawn on the deformed tissue.");
      }
      status.innerHTML = msg;
    }
    render();
  });
})();
