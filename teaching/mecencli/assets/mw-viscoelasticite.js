/* =====================================================================
   Widget "viscoelasticite" — creep, relaxation and hysteresis of the
   three classical rheological models
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="viscoelasticite"}
       :::
       ::: {.meca widget="viscoelasticite" modele="zener" essai="cycles"}
       :::
   Models (springs E, dashpots η, time constant τ):
     kelvin   spring ∥ dashpot (Kelvin–Voigt)
     maxwell  spring — dashpot in series (Maxwell)
     zener    spring E∞ ∥ (spring E1 — dashpot η)  (standard linear solid)
   Tests:
     fluage      creep: step of stress σ0 → ε(t)
     relaxation  step of strain ε0 → σ(t)
     cycles      ε = ε0 sin ωt, steady state → loop σ(ε); slider = rate ωτ
   Symbols only (no numbers), like the other figures of the chapters.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW, T = MW.T;

  // parameters of the drawing (dimensionless): E = 1, τ = 1
  const MODELS = {
    kelvin: { label: function () { return T("Kelvin–Voigt (ressort ∥ amortisseur)", "Kelvin–Voigt (spring ∥ dashpot)"); }, short: "Kelvin–Voigt" },
    maxwell: { label: function () { return T("Maxwell (en série)", "Maxwell (in series)"); }, short: "Maxwell" },
    zener: { label: function () { return T("Zener (solide standard)", "Zener (standard solid)"); }, short: "Zener" }
  };
  const Einf = 0.5, E1 = 1;        // Zener: long-term spring E∞, arm spring E1, τ = η / E1 = 1

  function creep(m, t) {           // ε(t) / σ0, E = 1, τ = 1
    if (m === "kelvin") return 1 - Math.exp(-t);
    if (m === "maxwell") return 1 + t;
    const tc = (Einf + E1) / (Einf * E1);
    return 1 / Einf - E1 / (Einf * (Einf + E1)) * Math.exp(-t / tc);
  }
  function relax(m, t) {           // σ(t) / ε0
    if (m === "kelvin") return 1;  // + an infinite peak at t = 0 (drawn apart)
    if (m === "maxwell") return Math.exp(-t);
    return Einf + E1 * Math.exp(-t);
  }
  function modulus(m, w) {         // complex modulus E* = E' + i E''
    if (m === "kelvin") return [1, w];
    if (m === "maxwell") { const d = 1 + w * w; return [w * w / d, w / d]; }
    const d = 1 + w * w; return [Einf + E1 * w * w / d, E1 * w / d];
  }

  MW.register("viscoelasticite", function (root, opts, U) {
    const F = U.frame(root, T("Viscoélasticité : fluage, relaxation, hystérésis", "Viscoelasticity: creep, relaxation, hysteresis"),
      T("Choisissez un modèle et un essai · ▶ pour animer", "Choose a model and a test · ▶ to animate"));
    root.classList.add("mw-wide");
    const W = 470, H = 300;
    const svg = F.svg(W, H);
    const gSch = U.s("g", {}, svg), gPlot = U.s("g", {}, svg), gIn = U.s("g", {}, svg);
    const status = F.status(F.foot);
    const law = U.h("div", { class: "mw-lines" });
    F.panel.appendChild(law);
    const sliderBox = U.h("div", { class: "mw-row", style: "width:100%; flex-wrap:nowrap" });
    const slider = U.h("input", { type: "range", min: -2, max: 2, step: 0.05, value: 0, class: "mw-slider", style: "flex:1 1 auto; min-width:0", "aria-label": T("vitesse de chargement", "loading rate") });
    const sLab = U.h("span", { class: "pg-rowlab" });
    sliderBox.appendChild(U.h("span", { class: "pg-rowlab", text: T("lent", "slow") })); sliderBox.appendChild(slider);
    sliderBox.appendChild(U.h("span", { class: "pg-rowlab", text: T("rapide", "fast") }));
    F.panel.appendChild(sliderBox); F.panel.appendChild(sLab);
    let model = MODELS[U.attr(root, "modele", "")] ? U.attr(root, "modele", "") : "zener";
    let test = ["fluage", "relaxation", "cycles"].indexOf(U.attr(root, "essai", "")) >= 0 ? U.attr(root, "essai", "") : "fluage";
    let anim = null;

    /* ---------- rheological schematic ---------- */
    function spring(g, x, y1, y2, label) {
      const n = 6, a = 7, L = y2 - y1, h0 = 0.18 * L;
      let d = "M" + x + "," + y1 + " L" + x + "," + (y1 + h0);
      for (let i = 0; i < n; i++) d += " L" + (x + (i % 2 ? -a : a)) + "," + (y1 + h0 + (L - 2 * h0) * (i + 0.5) / n);
      d += " L" + x + "," + (y2 - h0) + " L" + x + "," + y2;
      const p = U.s("path", { d: d, fill: "none", "stroke-width": 1.8 }, g); p.style.stroke = "var(--mw-ink)";
      U.svgText(g, x + 15, (y1 + y2) / 2, label, { cls: "small", anchor: "start" });
    }
    function dashpot(g, x, y1, y2, label) {
      const m = (y1 + y2) / 2, w = 9;
      const p = U.s("path", { d: "M" + x + "," + y1 + " L" + x + "," + (m - 4) + " M" + (x - w + 3) + "," + (m - 4) + " L" + (x + w - 3) + "," + (m - 4) +
        " M" + (x - w) + "," + (m - 12) + " L" + (x - w) + "," + (m + 8) + " L" + (x + w) + "," + (m + 8) + " L" + (x + w) + "," + (m - 12) +
        " M" + x + "," + (m + 8) + " L" + x + "," + y2, fill: "none", "stroke-width": 1.8 }, g);
      p.style.stroke = "var(--mw-shear)";
      U.svgText(g, x + 15, m, label, { cls: "small", anchor: "start", color: "var(--mw-shear)" });
    }
    function bar(g, x1, x2, y) { const l = U.s("line", { x1: x1, y1: y, x2: x2, y2: y, "stroke-width": 2.4 }, g); l.style.stroke = "var(--mw-ink)"; }
    // ext: extension of the model (px, follows the strain); aScale, aSign: length and sense of the load arrow (follows the stress)
    function drawSchematic(ext, aScale, aSign) {
      ext = ext || 0; aScale = aScale == null ? 1 : aScale; aSign = aSign || 1;
      gSch.innerHTML = "";
      const top = 34, bot = 196 + ext, cx = 64;
      U.s("rect", { x: cx - 42, y: top - 12, width: 84, height: 10, class: "wall" }, gSch);
      if (model === "kelvin") {
        bar(gSch, cx - 22, cx + 22, top + 8); bar(gSch, cx - 22, cx + 22, bot - 8);
        line(cx, top - 2, cx, top + 8); spring(gSch, cx - 22, top + 8, bot - 8, "E"); dashpot(gSch, cx + 22, top + 8, bot - 8, "η");
        line(cx, bot - 8, cx, bot + 4);
      } else if (model === "maxwell") {
        spring(gSch, cx, top - 2, (top + bot) / 2, "E"); dashpot(gSch, cx, (top + bot) / 2, bot + 4, "η");
      } else {
        bar(gSch, cx - 24, cx + 24, top + 6); bar(gSch, cx - 24, cx + 24, bot - 6);
        line(cx, top - 2, cx, top + 6);
        spring(gSch, cx - 24, top + 6, bot - 6, "E_{∞}");
        spring(gSch, cx + 24, top + 6, (top + bot) / 2, "E_1"); dashpot(gSch, cx + 24, (top + bot) / 2, bot - 6, "η");
        line(cx, bot - 6, cx, bot + 4);
      }
      // load arrow
      const La = Math.max(0, 30 * Math.min(1.4, Math.abs(aScale)));
      if (La > 3) { const ar = U.arrow(gSch, "", "var(--mw-T)"); if (aSign > 0) ar.set(cx, bot + 4, cx, bot + 4 + La, { head: 9 }); else ar.set(cx, bot + 4 + La, cx, bot + 4, { head: 9 }); }
      U.svgText(gSch, cx + 14, bot + 24, test === "fluage" ? "σ_0" : (test === "relaxation" ? "ε_0" : "ε(t)"), { color: "var(--mw-T)", anchor: "start" });
    }
    function line(x1, y1, x2, y2) { const l = U.s("line", { x1: x1, y1: y1, x2: x2, y2: y2, "stroke-width": 1.8 }, gSch); l.style.stroke = "var(--mw-ink)"; }

    /* ---------- plot ---------- */
    const P0 = { x: 175, y: 30, w: 275, h: 220 };
    function axes(xl, yl, input) {
      gPlot.innerHTML = "";
      const ax = U.s("path", { d: "M" + P0.x + "," + P0.y + " L" + P0.x + "," + (P0.y + P0.h) + " L" + (P0.x + P0.w) + "," + (P0.y + P0.h), class: "axis" }, gPlot);
      void ax;
      U.svgText(gPlot, P0.x + P0.w, P0.y + P0.h + 16, xl, { anchor: "end" });
      U.svgText(gPlot, P0.x - 8, P0.y + 4, yl, { anchor: "end" });
      if (input) {   // small strip: the imposed input (step)
        const y = P0.y + P0.h + 28;
        const p = U.s("path", { d: "M" + P0.x + "," + (y + 8) + " L" + (P0.x + 12) + "," + (y + 8) + " L" + (P0.x + 12) + "," + y + " L" + (P0.x + P0.w) + "," + y, fill: "none", "stroke-width": 1.6 }, gPlot);
        p.style.stroke = "var(--mw-T)";
        U.svgText(gPlot, P0.x - 8, y + 4, input, { anchor: "end", color: "var(--mw-T)", cls: "small" });
      }
    }
    function curve(pts, color, dash) {
      const p = U.s("path", { d: "M" + pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" L"), fill: "none", "stroke-width": 2.6, "stroke-linejoin": "round" }, gPlot);
      p.style.stroke = color; if (dash) p.setAttribute("stroke-dasharray", "5 4");
      return p;
    }
    function render() {
      if (anim) { anim.cancel(); anim = null; }
      drawSchematic();
      gIn.innerHTML = "";
      sliderBox.style.display = test === "cycles" ? "" : "none"; sLab.style.display = sliderBox.style.display;
      const dot = U.s("circle", { r: 5, "stroke-width": 2 }, gIn); dot.style.fill = "var(--mw-bg)"; dot.style.stroke = "var(--mw-hl)";
      let pts = [], fill = null, mainPath = null;
      if (test === "fluage" || test === "relaxation") {
        const f = test === "fluage" ? creep : relax, tmax = 6;
        const ymax = test === "fluage" ? (model === "maxwell" ? 1 + tmax : (model === "kelvin" ? 1.15 : 1 / Einf * 1.1)) : (model === "kelvin" ? 1.6 : (model === "zener" ? (Einf + E1) * 1.1 : 1.1));
        axes("t", test === "fluage" ? "ε" : "σ", test === "fluage" ? "σ" : "ε");
        const X = function (t) { return P0.x + 12 + (P0.w - 14) * t / tmax; }, Y = function (v) { return P0.y + P0.h - P0.h * v / ymax; };
        pts.push([P0.x, Y(0)], [X(0), Y(0)]);
        if (test === "relaxation" && model === "kelvin") {
          // infinite peak at t = 0 (the dashpot cannot be strained instantly)
          const pk = U.arrow(gPlot, "", "var(--mw-pos)"); pk.set(X(0), Y(1), X(0), P0.y + 4, { head: 8 });
          U.svgText(gPlot, X(0) + 8, P0.y + 10, T("pic infini", "infinite peak"), { cls: "ui", anchor: "start" });
        }
        for (let i = 0; i <= 120; i++) { const t = tmax * i / 120; pts.push([X(t), Y(f(model, t))]); }
        // asymptotes / instantaneous values
        if (test === "fluage" && model !== "maxwell") curve([[X(0), Y(model === "kelvin" ? 1 : 1 / Einf)], [X(tmax), Y(model === "kelvin" ? 1 : 1 / Einf)]], "var(--mw-muted)", true);
        if (test === "relaxation" && model === "zener") curve([[X(0), Y(Einf)], [X(tmax), Y(Einf)]], "var(--mw-muted)", true);
        mainPath = curve(pts, "var(--mw-pos)");
      } else {
        const w = Math.pow(10, parseFloat(slider.value)), Es = modulus(model, w), A = Math.hypot(Es[0], Es[1]), d = Math.atan2(Es[1], Es[0]);
        const smax = { kelvin: Math.hypot(1, 100), maxwell: 1, zener: Einf + E1 }[model];
        axes("ε", "σ", null);
        const cx = P0.x + P0.w / 2, cy = P0.y + P0.h / 2;
        // centred axes for the loop
        const l1 = U.s("line", { x1: P0.x, y1: cy, x2: P0.x + P0.w, y2: cy, "stroke-width": 1, opacity: 0.4 }, gPlot); l1.style.stroke = "var(--mw-ink)";
        const l2 = U.s("line", { x1: cx, y1: P0.y, x2: cx, y2: P0.y + P0.h, "stroke-width": 1, opacity: 0.4 }, gPlot); l2.style.stroke = "var(--mw-ink)";
        const sx = P0.w * 0.42, sy = P0.h * 0.45 / (model === "kelvin" ? Math.min(smax, Math.max(A, 1.2)) : smax);
        for (let i = 0; i <= 160; i++) { const th = 2 * Math.PI * i / 160; pts.push([cx + sx * Math.sin(th), cy - sy * A * Math.sin(th + d)]); }
        fill = U.s("path", { d: "M" + pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" L") + " Z", opacity: 0.18 }, gPlot);
        fill.style.fill = "var(--mw-shear)";
        mainPath = curve(pts, "var(--mw-pos)");
        // elastic reference (no dissipation): straight line of slope E'
        curve([[cx - sx, cy + sy * Es[0]], [cx + sx, cy - sy * Es[0]]], "var(--mw-muted)", true);
        sLab.innerHTML = T("vitesse de chargement ", "loading rate ") + U.fm("ω τ") + (w < 0.3 ? T(" : lente", ": slow") : (w > 3 ? T(" : rapide", ": fast") : T(" : de l'ordre de 1/τ", ": of order 1/τ")));
      }
      // animation: the curve is drawn as time goes on, and the rheological model deforms with it
      // (fluage: it lengthens under a constant load; relaxation: fixed length, the load decreases;
      //  cycles: it lengthens and shortens, the load follows with a lag)
      const pathOf = function (list) { return "M" + list.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" L"); };
      const fullD = mainPath.getAttribute("d");
      const cxL = P0.x + P0.w / 2, cyL = P0.y + P0.h / 2, sxL = P0.w * 0.42, syL = P0.h * 0.45;
      const go = function () {
        if (anim) anim.cancel();
        const n = pts.length;
        if (fill) fill.style.display = "none";
        anim = U.tween(test === "cycles" ? 4200 : 3400, function (k) {
          const i = Math.max(1, Math.min(n - 1, Math.floor(k * (n - 1)))), q = pts[i];
          mainPath.setAttribute("d", pathOf(pts.slice(0, i + 1)));
          dot.setAttribute("cx", q[0]); dot.setAttribute("cy", q[1]);
          const v = (P0.y + P0.h - q[1]) / P0.h;                       // plotted value, 0 … 1
          if (test === "fluage") drawSchematic(46 * Math.min(1.2, v), 1, 1);
          else if (test === "relaxation") drawSchematic(i > 1 ? 30 : 0, v, 1);
          else { const e = (q[0] - cxL) / sxL, sg = (cyL - q[1]) / syL; drawSchematic(22 * e, Math.abs(sg), sg >= 0 ? 1 : -1); }
        }, function () { mainPath.setAttribute("d", fullD); if (fill) fill.style.display = ""; }, true);
      };
      dot.setAttribute("cx", pts[0][0]); dot.setAttribute("cy", pts[0][1]);
      playBtn.onclick = go;
      explain();
      Array.prototype.forEach.call(rowM.children, function (b) { b.classList.toggle("active", b.dataset.k === model); });
      Array.prototype.forEach.call(rowT.children, function (b) { b.classList.toggle("active", b.dataset.k === test); });
    }
    function explain() {
      const lw = {
        kelvin: U.fm("σ = E ε + η ε̇"), maxwell: U.fm("ε̇ = \\frac{σ̇}{E} + \\frac{σ}{η}"), zener: U.fm("σ + τ σ̇ = E_{∞} ε + (E_{∞} + E_1) τ ε̇")
      }[model];
      law.innerHTML = "<div><b>" + MODELS[model].label() + "</b></div><div>" + lw + "</div><div class='mw-hint'>" + U.fm("τ = η / E") + T(" : temps caractéristique", ": characteristic time") + "</div>";
      let t = "";
      if (test === "fluage") t = {
        kelvin: T("<b>Fluage</b> sous contrainte constante : la déformation n'est pas instantanée (l'amortisseur freine), elle tend vers σ<sub>0</sub>/E en quelques τ. Au déchargement, elle revient : le matériau est un solide.", "<b>Creep</b> under constant stress: the strain is not instantaneous (the dashpot slows it down), it tends to σ<sub>0</sub>/E within a few τ. On unloading it comes back: the material is a solid."),
        maxwell: T("<b>Fluage</b> : saut élastique σ<sub>0</sub>/E, puis la déformation croît <b>sans limite</b> : le matériau s'écoule comme un fluide.", "<b>Creep</b>: elastic jump σ<sub>0</sub>/E, then the strain grows <b>without limit</b>: the material flows like a fluid."),
        zener: T("<b>Fluage</b> : saut instantané (les deux ressorts), puis la déformation continue de croître et se stabilise (ressort E<sub>∞</sub> seul). Un disque intervertébral chargé toute la journée se tasse ainsi : on est un peu plus petit le soir.", "<b>Creep</b>: instantaneous jump (both springs), then the strain keeps growing and levels off (spring E<sub>∞</sub> alone). An intervertebral disc loaded all day settles this way: we are slightly shorter in the evening.")
      }[model];
      else if (test === "relaxation") t = {
        kelvin: T("<b>Relaxation</b> : imposer une déformation instantanée demanderait une force infinie (l'amortisseur) ; ensuite la contrainte reste E ε<sub>0</sub> : pas de relaxation.", "<b>Relaxation</b>: imposing an instantaneous strain would require an infinite force (the dashpot); afterwards the stress stays E ε<sub>0</sub>: no relaxation."),
        maxwell: T("<b>Relaxation</b> : la contrainte décroît jusqu'à zéro (en quelques τ) : à déformation fixée, le matériau finit par ne plus résister.", "<b>Relaxation</b>: the stress decreases to zero (within a few τ): at fixed strain, the material eventually stops resisting."),
        zener: T("<b>Relaxation</b> : à déformation fixée, la contrainte diminue puis se stabilise à E<sub>∞</sub> ε<sub>0</sub>. C'est ce qu'exploite l'expansion cutanée : on étire la peau, on attend que la tension baisse, on recommence.", "<b>Relaxation</b>: at fixed strain, the stress decreases then levels off at E<sub>∞</sub> ε<sub>0</sub>. Skin expansion exploits this: the skin is stretched, one waits for the tension to drop, and starts again.")
      }[model];
      else t = T("<b>Cycles</b> : la courbe σ(ε) est une boucle (<b>hystérésis</b>) ; son aire est l'énergie dissipée à chaque cycle. Le pointillé est la réponse élastique de même raideur. ", "<b>Cycles</b>: the curve σ(ε) is a loop (<b>hysteresis</b>); its area is the energy dissipated at each cycle. The dashed line is the elastic response with the same stiffness. ") +
        (model === "zener" ? T("Déplacez le curseur : lentement, le tissu est souple et dissipe peu ; très vite aussi il dissipe peu, mais il paraît plus <b>raide</b> ; la dissipation est maximale pour une vitesse de l'ordre de 1/τ.", "Move the slider: slowly, the tissue is soft and dissipates little; very fast it also dissipates little, but it looks <b>stiffer</b>; dissipation is maximal for a rate of order 1/τ.")
          : model === "kelvin" ? T("Plus on va vite, plus l'amortisseur résiste : la boucle s'élargit et se redresse.", "The faster, the more the dashpot resists: the loop widens and steepens.")
          : T("Lentement, le modèle de Maxwell s'écoule presque sans résister ; vite, il se comporte comme son ressort.", "Slowly, the Maxwell model flows almost without resisting; fast, it behaves like its spring."));
      status.innerHTML = t;
    }
    const rowM = F.buttons(F.foot, Object.keys(MODELS).map(function (k) { return { label: MODELS[k].short, title: MODELS[k].label(), click: function () { model = k; render(); } }; }));
    Array.prototype.forEach.call(rowM.children, function (b, i) { b.dataset.k = Object.keys(MODELS)[i]; });
    const TESTS = [["fluage", T("Fluage", "Creep")], ["relaxation", T("Relaxation", "Relaxation")], ["cycles", T("Cycles (hystérésis)", "Cycles (hysteresis)")]];
    const rowT = F.buttons(F.foot, TESTS.map(function (k) { return { label: k[1], click: function () { test = k[0]; render(); } }; }));
    Array.prototype.forEach.call(rowT.children, function (b, i) { b.dataset.k = TESTS[i][0]; });
    const playRow = F.buttons(F.foot, [{ label: T("▶ Animer", "▶ Animate"), click: function () {} }]);
    const playBtn = playRow.firstChild;
    slider.addEventListener("input", render);
    F.foot.insertBefore(status, F.foot.firstChild);
    render();
  });
})();
