/* =====================================================================
   Widget "etapes" — step-by-step stories (growth, residual stresses)
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="etapes" scenario="precontrainte"}
       :::
       ::: {.meca widget="etapes" scenario="croissance"}
       :::
   Buttons ◂ ▸ move between the steps; transitions are animated.
   To add a scenario: add an entry to SCENARIOS (steps[] with a title,
   a text and the target geometry), and a draw function.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  /* ------------------------------------------------------------------ */
  const SCENARIOS = {
    /* Residual stresses by fibre deposition (springs) */
    precontrainte: {
      title: MW.T("Remodelage : d'où viennent les contraintes résiduelles ?"),
      steps: [
        { name: MW.T("Repos"), g: { plate: 180, F: 0, s2: 0, cut: 0 },
          text: MW.T("Le tissu (ressort gris) est au repos : longueur ") + "L<sub>0</sub>" + MW.T(", aucune force.") },
        { name: MW.T("Chargement"), g: { plate: 270, F: 1, s2: 0, cut: 0 },
          text: MW.T("On applique une force : le tissu s'allonge, il est en <b style='color:var(--mw-pos)'>tension</b>.") },
        { name: MW.T("Dépôt de fibres"), g: { plate: 270, F: 1, s2: 1, cut: 0 },
          text: MW.T("Sous charge, les cellules déposent de <b>nouvelles fibres</b> (ressort bleu), <b>au repos</b> à cette longueur-là.") },
        { name: MW.T("Déchargement"), g: { plate: 225, F: 0, s2: 1, cut: 0 },
          text: MW.T("On retire la force : le tissu ne revient pas à ") + "L<sub>0</sub>" + MW.T(". L'ancien ressort reste <b style='color:var(--mw-pos)'>tendu</b>, le nouveau est <b style='color:var(--mw-neg)'>comprimé</b> : des efforts internes qui s'équilibrent entre eux = <b>contraintes résiduelles</b> (précontraintes).") },
        { name: MW.T("On coupe"), g: { plate: 180, F: 0, s2: 1, cut: 1 },
          text: MW.T("Si l'on coupe une partie (ici les nouvelles fibres), l'équilibre interne est rompu et le tissu change de forme : c'est ainsi qu'on <b>révèle</b> les contraintes résiduelles (ex. : artère coupée qui s'ouvre).") }
      ]
    },
    /* Volumetric growth of one of two glued tissues between walls.
       g: wA, wB, hB = geometry; ghost = free-growth outline (F_g); inc = overlap
       marks; stress = compression shown; gauge = stress gauge of B; s0 = target
       σ0 shown; t = time of the growth law (B keeps growing until σ = σ0). */
    croissance: {
      title: MW.T("Croissance : F = F<sub>e</sub> · F<sub>g</sub>"),
      steps: [
        { name: MW.T("Départ"), g: { wA: 150, wB: 150, ghost: 0, inc: 0, hB: 110, stress: 0, gauge: 0, s0: 0, t: 0 },
          text: MW.T("Deux tissus collés, A (sans croissance) et B (qui va croître), entre deux parois rigides. Aucune contrainte.") },
        { name: MW.T("Croissance libre F<sub>g</sub>"), g: { wA: 150, wB: 150, ghost: 1, inc: 1, hB: 110, stress: 0, gauge: 0, s0: 0, t: 0 },
          text: MW.T("Étape fictive <b>F<sub>g</sub></b> : B grossit comme s'il était seul (pointillés). Il chevauche A et la paroi (en rouge) : cet état est <b>incompatible</b>. ") +
                MW.T("F<sub>g</sub> seule ne crée aucune contrainte.") },
        { name: MW.T("Retour compatible F<sub>e</sub>"), g: { wA: 120, wB: 180, ghost: 0.35, inc: 0, hB: 135, stress: 1, gauge: 1, s0: 0, t: 0 },
          text: MW.T("Étape élastique <b>F<sub>e</sub></b> : on « recolle » B pour respecter les parois et le collage avec A. B est comprimé et comprime A : ") +
                MW.T("<b style='color:var(--mw-neg)'>contraintes de confinement</b> (jauge) : ce sont les parois qui empêchent B de s'étendre. Pour une croissance <b>donnée</b>, cette étape donne les contraintes : c'est un problème d'équilibre, sans notion de temps.") },
        { name: MW.T("Loi de croissance (au cours du temps)"), g: { wA: 120, wB: 180, ghost: 0, inc: 0, hB: 135, stress: 1, gauge: 1, s0: 1, t: 1 }, dur: 5000, linear: true,
          text: MW.T("La loi de croissance dit <b>comment F<sub>g</sub> évolue dans le temps</b>, par exemple ġ = A (σ − σ<sub>0</sub>). ") +
                MW.T("B continue de croître tant que σ ≠ σ<sub>0</sub> (flèches vertes) ; en grossissant, il est plus comprimé, ce qui freine sa croissance. ") +
                MW.T("Elle s'arrête quand σ = σ<sub>0</sub> : <b>homéostasie</b>. À chaque instant, l'étape F<sub>e</sub> donne σ.") }
      ]
    }
  };

  /* ------------------------------------------------------------------ */
  function spring(x1, x2, y, coils, amp) {
    const lead = 10, L = x2 - x1 - 2 * lead;
    let d = "M" + x1 + "," + y + " L" + (x1 + lead) + "," + y;
    const n = coils * 2;
    for (let k = 1; k <= n; k++) d += " L" + (x1 + lead + (k - 0.5) * L / n) + "," + (y + (k % 2 ? -amp : amp));
    d += " L" + (x2 - lead) + "," + y + " L" + x2 + "," + y;
    return d;
  }

  MW.register("etapes", function (root, opts, U) {
    const key = U.attr(root, "scenario", "precontrainte");
    const sc = SCENARIOS[key];
    if (!sc) throw new Error(MW.T("scenario inconnu : ") + key);
    const F = U.frame(root, sc.title, MW.T("◂ ▸ pour avancer"));
    F.body.removeChild(F.panel);
    F.draw.style.maxWidth = "620px"; F.draw.style.flexBasis = "100%";
    const svg = key === "croissance" ? F.svg(600, 250) : F.svg(560, 240);
    const bar = U.h("div", { class: "mw-steps" });
    sc.steps.forEach(function (s) { bar.appendChild(U.h("span", { html: s.name })); });
    F.foot.appendChild(bar);
    const status = F.status(F.foot);
    status.style.marginTop = ".5rem";

    let draw;
    if (key === "precontrainte") {
      const wall = 40, y1 = 95, y2 = 155;
      U.s("rect", { x: wall - 20, y: 40, width: 20, height: 170, class: "wall" }, svg);
      const s1 = U.s("path", { fill: "none", "stroke-width": 2.4 }, svg);
      const s2 = U.s("path", { fill: "none", "stroke-width": 2.4 }, svg);
      const plate = U.s("rect", { y: 50, width: 10, height: 150, rx: 2 }, svg); plate.style.fill = "var(--mw-ink)";
      const fA = U.arrow(svg, "", "var(--mw-T)");
      const fL = U.svgText(svg, 0, 0, "F", { vec: true, color: "var(--mw-T)" });
      const ref = U.s("line", { y1: 30, y2: 220, class: "ref" }, svg);
      const refL = U.svgText(svg, 0, 225, "L_0", { cls: "small", color: "var(--mw-muted)" });
      const cutMark = U.svgText(svg, 0, 0, "✂", { cls: "small" });
      const t1 = U.svgText(svg, 0, 0, "", { cls: "ui" }), t2 = U.svgText(svg, 0, 0, "", { cls: "ui" });
      draw = function (g) {
        const xp = wall + g.plate;
        plate.setAttribute("x", xp);
        ref.setAttribute("x1", wall + 180); ref.setAttribute("x2", wall + 180);
        U.moveSvgText(refL, wall + 180, 232);
        // spring 1: rest length 180
        s1.setAttribute("d", spring(wall, xp, y1, 9, 12));
        const e1 = g.plate - 180;
        s1.style.stroke = Math.abs(e1) < 2 ? "var(--mw-muted)" : (e1 > 0 ? "var(--mw-pos)" : "var(--mw-neg)");
        U.setSvgText(t1, Math.abs(e1) < 2 ? MW.T("au repos") : (e1 > 0 ? MW.T("tendu") : MW.T("comprimé"))); U.moveSvgText(t1, wall + g.plate / 2, y1 - 22);
        t1.style.fill = s1.style.stroke;
        // spring 2: rest length 270, visible when deposited; cut → broken
        s2.style.opacity = g.s2;
        const e2 = g.plate - 270;
        if (g.cut > 0.5) {
          s2.setAttribute("d", spring(wall, wall + 100, y2, 4, 12) + " " + spring(xp - 100, xp, y2, 4, 12));
          s2.style.stroke = "var(--mw-muted)";
          cutMark.style.display = ""; U.moveSvgText(cutMark, wall + (g.plate) / 2, y2);
          U.setSvgText(t2, MW.T("coupé"));
        } else {
          s2.setAttribute("d", spring(wall, xp, y2, 9, 12));
          s2.style.stroke = Math.abs(e2) < 2 ? "var(--mw-neg)" : (e2 > 0 ? "var(--mw-pos)" : "var(--mw-neg)");
          cutMark.style.display = "none";
          U.setSvgText(t2, Math.abs(e2) < 2 ? MW.T("nouvelles fibres, au repos") : (e2 > 0 ? MW.T("tendu") : MW.T("comprimé")));
        }
        U.moveSvgText(t2, wall + g.plate / 2, y2 + 26); t2.style.fill = s2.style.stroke; t2.style.opacity = g.s2;
        fA.set(xp + 12, 125, xp + 12 + 70 * g.F, 125).show(g.F > 0.05);
        U.moveSvgText(fL, xp + 30 + 70 * g.F, 108); fL.style.opacity = g.F; if (fL._vec) fL._vec.style.opacity = g.F;
      };
    } else {
      const wl = 60, wr = 360, yb = 200;
      U.s("rect", { x: wl - 20, y: 50, width: 20, height: 170, class: "wall" }, svg);
      U.s("rect", { x: wr, y: 50, width: 20, height: 170, class: "wall" }, svg);
      const A = U.s("rect", { class: "body" }, svg);
      const B = U.s("rect", { class: "body" }, svg);
      const ghost = U.s("rect", { fill: "none", "stroke-width": 2, "stroke-dasharray": "6 4" }, svg); ghost.style.stroke = "var(--mw-T)";
      const ovA = U.s("rect", {}, svg), ovW = U.s("rect", {}, svg);         // overlaps = incompatibility
      [ovA, ovW].forEach(function (r) { r.style.fill = "color-mix(in srgb, var(--mw-pos) 45%, transparent)"; });
      const incL = U.svgText(svg, 0, 0, MW.T("incompatible"), { cls: "ui", color: "var(--mw-pos)" });
      const la = U.svgText(svg, 0, 0, "A", {}), lb = U.svgText(svg, 0, 0, "B", {});
      const arrs = [U.arrow(svg, "", "var(--mw-neg)"), U.arrow(svg, "", "var(--mw-neg)"), U.arrow(svg, "", "var(--mw-neg)"), U.arrow(svg, "", "var(--mw-neg)")];
      const grow = [U.arrow(svg, "", "var(--mw-T)"), U.arrow(svg, "", "var(--mw-T)"), U.arrow(svg, "", "var(--mw-T)")];
      const gdot = U.svgText(svg, 0, 0, "ġ", { color: "var(--mw-T)" });
      U.svgText(svg, 130, 24, "F = F_e · F_g", {});
      // stress gauge of B (compression downwards), target σ0, time bar
      const gx = 445, gy0 = 70, gk = 140;
      const gauge = U.s("g", {}, svg);
      U.svgText(gauge, gx + 10, 40, MW.T("contrainte dans B"), { cls: "ui" });
      U.s("line", { x1: gx - 18, x2: gx + 38, y1: gy0, y2: gy0, "stroke-width": 1.5 }, gauge).style.stroke = "var(--mw-ink)";
      U.svgText(gauge, gx - 22, gy0, "0", { cls: "small", anchor: "end" });
      U.arrow(gauge, "", "var(--mw-muted)").set(gx + 52, gy0 + 8, gx + 52, gy0 + 40, { head: 7 });
      U.svgText(gauge, gx + 60, gy0 + 24, MW.T("compression"), { cls: "small", anchor: "start" });
      const sbar = U.s("rect", { x: gx, y: gy0, width: 20 }, gauge); sbar.style.fill = "var(--mw-neg)";
      const sigL = U.svgText(gauge, gx - 8, 0, "σ", { anchor: "end", color: "var(--mw-neg)" });
      const s0g = U.s("g", {}, gauge);
      const s0line = U.s("line", { x1: gx - 3, x2: gx + 34, "stroke-width": 2, "stroke-dasharray": "5 3" }, s0g); s0line.style.stroke = "var(--mw-T)";
      const s0L = U.svgText(s0g, gx + 40, 0, "σ_0", { anchor: "start", color: "var(--mw-T)" });
      const gap = U.arrow(s0g, "thin", "var(--mw-T)");
      const gapL = U.svgText(s0g, gx + 40, 0, "σ − σ_0", { cls: "small", anchor: "start", color: "var(--mw-T)" });
      const tbar = U.s("g", {}, svg);
      U.s("rect", { x: 420, y: 226, width: 150, height: 7, rx: 3, opacity: 0.25 }, tbar).style.fill = "var(--mw-muted)";
      const tfill = U.s("rect", { x: 420, y: 226, height: 7, rx: 3 }, tbar); tfill.style.fill = "var(--mw-T)";
      U.svgText(tbar, 495, 246, MW.T("temps"), { cls: "small" });
      draw = function (g) {
        // the target σ0 appears first, then time runs: growth slows down as σ → σ0
        const s0e = Math.min(1, 5 * g.s0), te = Math.max(0, (g.t - 0.2) / 0.8);
        const tt = (1 - Math.exp(-2.5 * te)) / (1 - Math.exp(-2.5));
        const wA = g.wA - 26 * tt, wB = g.wB + 26 * tt, hB = g.hB + 20 * tt;
        const xA = wl, xB = wl + wA;
        A.setAttribute("x", xA); A.setAttribute("y", yb - 110); A.setAttribute("width", wA); A.setAttribute("height", 110);
        B.setAttribute("x", xB); B.setAttribute("y", yb - hB); B.setAttribute("width", wB); B.setAttribute("height", hB);
        B.style.fill = "color-mix(in srgb, var(--mw-T) 22%, transparent)";
        const comp = "color-mix(in srgb, var(--mw-neg) " + Math.round(25 * g.stress) + "%, transparent)";
        A.style.fill = g.stress > 0.02 ? comp : "";
        B.style.stroke = g.stress > 0.5 ? "var(--mw-neg)" : ""; A.style.stroke = g.stress > 0.5 ? "var(--mw-neg)" : "";
        // free growth of B alone (about its centre): overlaps A and the right wall
        const gxl = wl + 150 + 75 - 100;
        ghost.setAttribute("x", gxl); ghost.setAttribute("y", yb - 150); ghost.setAttribute("width", 200); ghost.setAttribute("height", 150);
        ghost.style.opacity = g.ghost;
        ovA.setAttribute("x", gxl); ovA.setAttribute("y", yb - 110); ovA.setAttribute("width", wl + 150 - gxl); ovA.setAttribute("height", 110);
        ovW.setAttribute("x", wr); ovW.setAttribute("y", yb - 150); ovW.setAttribute("width", gxl + 200 - wr); ovW.setAttribute("height", 150);
        ovA.style.opacity = ovW.style.opacity = g.inc;
        U.moveSvgText(incL, gxl + 100, yb - 160); incL.style.opacity = g.inc;
        U.moveSvgText(la, xA + wA / 2, yb - 55); U.moveSvgText(lb, xB + wB / 2, yb - 55);
        // compression: each tissue is pushed towards its inside (by the walls and by the other tissue)
        arrs[0].set(xA + 12, yb - 30, xA + 32, yb - 30);
        arrs[1].set(xB - 12, yb - 80, xB - 32, yb - 80);
        arrs[2].set(xB + 12, yb - 30, xB + 32, yb - 30);
        arrs[3].set(wr - 12, yb - 80, wr - 32, yb - 80);
        arrs.forEach(function (a) { a.show(g.stress > 0.5); });
        // gauge: |σ| grows with the growth of B and tends to σ0
        gauge.style.opacity = g.gauge;
        const sig = g.stress * (0.45 + 0.42 * tt), y = gy0 + sig * gk, y0t = gy0 + 0.87 * gk;
        sbar.setAttribute("height", Math.max(0, y - gy0));
        U.moveSvgText(sigL, gx - 8, Math.max(y, gy0 + 12));
        s0g.style.opacity = s0e;
        s0line.setAttribute("y1", y0t); s0line.setAttribute("y2", y0t);
        U.moveSvgText(s0L, gx + 40, y0t);
        gap.set(gx + 28, y, gx + 28, y0t, { head: 6 }).show(y0t - y > 8 && s0e > 0.5);
        U.moveSvgText(gapL, gx + 40, (y + y0t) / 2 - 2); gapL.style.display = y0t - y > 22 ? "" : "none";
        // growth rate ġ ∝ σ − σ0 (only once the law is shown)
        const rate = s0e * (1 - tt), cx = xB + wB / 2, top = yb - hB;
        [-50, 0, 50].forEach(function (dx, k) { grow[k].set(cx + dx, top + 6, cx + dx, top + 6 - 34 * rate, { head: 9 }).show(34 * rate > 6); });
        U.moveSvgText(gdot, cx + 68, top - 14 * rate); gdot.style.display = 34 * rate > 6 ? "" : "none";
        tbar.style.opacity = s0e; tfill.setAttribute("width", 150 * te);
      };
    }

    let k = 0, cur = Object.assign({}, sc.steps[0].g), anim = null;
    function go(to) {
      to = Math.max(0, Math.min(sc.steps.length - 1, to));
      const from = Object.assign({}, cur), tgt = sc.steps[to].g;
      if (anim) anim.cancel();
      const fwd = to > k && sc.steps[to].dur;            // slow, linear "time" animation when moving forward
      anim = U.tween(U.reduceMotion() ? 1 : (fwd ? sc.steps[to].dur : 900), function (t) {
        for (const p in tgt) cur[p] = from[p] + (tgt[p] - from[p]) * t;
        draw(cur);
      }, null, !!(fwd && sc.steps[to].linear));
      k = to;
      Array.prototype.forEach.call(bar.children, function (s, i) { s.classList.toggle("on", i === k); });
      status.innerHTML = sc.steps[k].text;
      prev.el.disabled = k === 0; next.el.disabled = k === sc.steps.length - 1;
    }
    const prev = { label: MW.T("◂ Précédent"), click: function () { go(k - 1); } };
    const next = { label: MW.T("Suivant ▸"), click: function () { go(k + 1); } };
    F.buttons(F.foot, [prev, next, { label: "↺", title: MW.T("Recommencer"), click: function () { go(0); } }]);
    draw(cur); go(0);
  });
})();
