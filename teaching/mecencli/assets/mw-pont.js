/* =====================================================================
   Widget "pont-metal-tissu" — the same tensile test on a metal and a tissue
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="pont-metal-tissu"}
       :::
   One slider stretches both samples. The orange line is the tangent
   (stiffness at that point): it falls for the metal, rises for the tissue.
   « Relâcher » unloads: the metal keeps a permanent strain, the tissue
   comes back along a lower path (hysteresis loop).
   Qualitative only: no numbers, each curve has its own strain scale.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW, T = MW.T;

  MW.register("pont-metal-tissu", function (root, opts, U) {
    const F = U.frame(root, T("Même essai, deux matériaux", "Same test, two materials"),
      T("↔ Tirez, puis relâchez", "↔ Pull, then release"));
    F.body.removeChild(F.panel);
    F.draw.style.maxWidth = "none"; F.draw.style.flexBasis = "100%";
    const svg = F.svg(720, 330), PW = 250, PH = 200, Y0 = 275;

    /* ---------- curves, x and y in [0, 1] ---------- */
    const XE = 0.16, E = 0.62 / XE;                       // metal: end of elasticity, slope
    const metal = function (x) {
      if (x <= XE) return E * x;
      const t = (x - XE) / (0.72 - XE);                   // hardening, maximum at 0.72, then necking
      return x < 0.72 ? 0.62 + 0.30 * (1 - Math.pow(1 - t, 2.6)) : 0.92 - 1.5 * Math.pow(x - 0.72, 2);
    };
    const XT = 0.45, A = 1 / 63;                          // same J-curve as the widget "courbe-tissu"
    const tissue = function (x) {
      const e = Math.exp(6 * XT);
      return 0.92 * (x < XT ? A * (Math.exp(6 * x) - 1) : A * (e - 1) + A * 6 * e * (x - XT));
    };

    /* ---------- one plot ---------- */
    function plot(px, title, f, zones) {
      const X = function (x) { return px + x * PW; }, Y = function (y) { return Y0 - y * PH; };
      U.svgText(svg, px + PW / 2, 20, "", { cls: "pont-titre" }).textContent = title;
      zones.forEach(function (z) {
        const r = U.s("rect", { x: X(z[0]), y: Y(1.02), width: (z[1] - z[0]) * PW, height: 1.02 * PH, opacity: .1 }, svg);
        r.style.fill = z[3];
        U.svgText(svg, X((z[0] + z[1]) / 2), Y(1.08), z[2], { cls: "ui" });
      });
      U.arrow(svg, "", "var(--mw-ink)").set(px, Y0, px + PW + 16, Y0, { head: 8 });
      U.arrow(svg, "", "var(--mw-ink)").set(px, Y0, px, Y(1.12), { head: 8 });
      U.svgText(svg, px + PW + 14, Y0 + 18, "ε"); U.svgText(svg, px - 16, Y(1.08), "σ");
      const line = function (cls, color, w) { const p = U.s("path", { fill: "none", "stroke-width": w, class: cls }, svg); p.style.stroke = color; return p; };
      const path = function (g, a, b) { let d = ""; for (let k = 0; k <= 90; k++) { const x = a + (b - a) * k / 90; d += (k ? "L" : "M") + X(x).toFixed(1) + "," + Y(g(x)).toFixed(1); } return d; };
      const loop = U.s("path", { opacity: .18 }, svg); loop.style.fill = "var(--mw-T)";
      line("", "var(--mw-muted)", 1.6).setAttribute("d", path(f, 0, 1));
      const done = line("", "var(--mw-ink)", 3.4), back = line("", "var(--mw-T)", 3.4), tan = line("", "var(--mw-u)", 3);
      const dot = U.s("circle", { r: 7, "stroke-width": 2 }, svg); dot.style.fill = "var(--mw-u)"; dot.style.stroke = "var(--mw-bg)";
      const res = U.svgText(svg, 0, 0, "", { cls: "ui", color: "var(--mw-T)" });
      return {
        draw: function (xm, x, g, x0) {                   // xm: maximum reached, x: now, g: unloading path or null, x0: start of the shaded area
          const h = g || f, y = h(x), s = (h(x + 1e-3) - h(x - 1e-3)) / 2e-3;
          done.setAttribute("d", path(f, 0, xm));
          back.setAttribute("d", g ? path(g, xm, x) : ""); 
          loop.setAttribute("d", g && x < xm && x0 !== null ? path(f, x0, xm) + path(g, xm, x).replace("M", "L") + "Z" : "");
          const L = 46, dx = PW, dy = s * PH, n = Math.hypot(dx, dy), ux = dx / n * L, uy = dy / n * L;
          tan.setAttribute("d", g ? "" : "M" + (X(x) - ux) + "," + (Y(y) + uy) + " L" + (X(x) + ux) + "," + (Y(y) - uy));
          dot.setAttribute("cx", X(x)); dot.setAttribute("cy", Y(y));
        },
        note: function (x, s) { res.textContent = s; U.moveSvgText(res, X(x), Y0 + 18); }
      };
    }
    const m = plot(50, T("Métal", "Metal"), metal,
      [[0, XE, "", "var(--mw-neg)"], [XE, 1, T("plasticité", "plasticity"), "var(--mw-shear)"]]);
    const t = plot(420, T("Tendon, peau, artère", "Tendon, skin, artery"), tissue,
      [[0, XT, T("pied de courbe", "toe region"), "var(--mw-neg)"], [XT, 1, T("zone « linéaire »", "“linear” region"), "var(--mw-pos)"]]);

    /* ---------- state ---------- */
    let x = 0.3, u = 0, run = null;                       // u: fraction released (0 → 1)
    const lab = U.h("label", { class: "mw-switch" }, [T("allongement", "stretch")]);
    const sl = U.h("input", { type: "range", class: "mw-slider", min: 0.03, max: 0.95, step: 0.01, value: x });
    sl.addEventListener("input", function () { if (run) run.cancel(); x = +sl.value; u = 0; render(); });
    lab.appendChild(sl); F.foot.appendChild(lab);
    lab.style.justifyContent = "center";
    const btn = F.buttons(F.foot, [
      { label: T("▶ Tirer", "▶ Pull"), click: function () { if (run) run.cancel(); u = 0; run = U.tween(2600, function (k) { x = 0.03 + 0.77 * k; sl.value = x; render(); }); } },
      { label: T("Relâcher", "Release"), click: function () { if (run) run.cancel(); run = U.tween(1500, function (k) { u = k; render(); }); } }
    ]);
    const status = F.status(F.foot);

    function render() {
      const xr = Math.max(0, x - metal(x) / E);           // permanent strain of the metal
      const gm = function (z) { return E * (z - xr); };
      const gt = function (z) { const q = Math.max(0, z / x); return tissue(z) * Math.pow(q, 0.7); };
      if (!u) {
        m.draw(x, x, null); t.draw(x, x, null); m.note(0, ""); t.note(0, "");
        status.innerHTML = x <= XE ? T("Métal : domaine élastique, pente constante <b>E</b>. Tissu : les fibres se déplient, la pente est presque nulle.",
            "Metal: elastic range, constant slope <b>E</b>. Tissue: the fibres uncrimp, the slope is almost zero.")
          : x < XT ? T("Métal : il plastifie, la pente <b>chute</b>. Tissu : la pente <b>augmente</b> à mesure que les fibres se tendent.",
            "Metal: it yields, the slope <b>drops</b>. Tissue: the slope <b>rises</b> as the fibres tighten.")
          : T("La pente du métal <b>s'est effondrée</b>, celle du tissu <b>s'est redressée</b>. Un seul module E ne décrit pas le tissu.",
            "The slope of the metal has <b>collapsed</b>, that of the tissue has <b>risen</b>. A single modulus E does not describe the tissue.");
      } else {
        m.draw(x, x - u * (x - xr), gm, u > .98 && xr > 0.005 ? 0 : null); t.draw(x, x * (1 - u), gt, x * (1 - u));
        if (u > .98) m.note(Math.max(xr, .18), xr > 0.005 ? T("déformation permanente", "permanent strain") : T("retour à zéro", "back to zero"));
        if (u > .98) t.note(.2, T("retour à zéro", "back to zero"));
        status.innerHTML = xr > 0.005
          ? T("Le métal revient avec la pente E et garde une <b>déformation permanente</b>. Le tissu revient, mais par un autre chemin : les aires colorées sont les énergies <b>dissipées</b>.",
              "The metal returns with slope E and keeps a <b>permanent strain</b>. The tissue returns, but along another path: the shaded areas are the <b>dissipated</b> energies.")
          : T("Le métal revient par le même chemin : il était resté élastique. Le tissu revient par un autre chemin (<b>hystérésis</b>).",
              "The metal returns along the same path: it had stayed elastic. The tissue returns along another path (<b>hysteresis</b>).");
      }
    }
    // printed version (assets/parcours.js): pulled far, then released
    root.addEventListener("mw:pdf", function () { x = 0.8; u = 1; sl.value = x; render(); });
    render();
  });
})();
