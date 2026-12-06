/* =====================================================================
   Widget "gradient-symetrique" — from ∇u to ε = ½(∇u + ᵗ∇u)
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="gradient-symetrique"}            (2D)
       :::
       ::: {.meca widget="gradient-symetrique" indices="xyz"}   (3D)
       :::
   Four steps (buttons): ∇u → transpose → sum → × ½ → names ε_ij.
   The terms of the matrices move from one matrix to the other.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;

  MW.register("gradient-symetrique", function (root, opts, U) {
    const ax = U.attr(root, "indices", "xy").split("");
    const n = ax.length;
    const AX = ax.map(function (a) { return a.toUpperCase(); });
    const F = U.frame(root, MW.T("Du gradient du déplacement au tenseur des petites déformations"), MW.T("Avancez étape par étape"));
    F.body.removeChild(F.draw);
    F.panel.style.background = "transparent";

    const d = function (i, j) { return "\\frac{∂u_" + ax[i] + "}{∂" + AX[j] + "}"; };
    const stepsBar = U.h("div", { class: "mw-steps" });
    const stepNames = ["1. ∇u", MW.T("2. transposée"), "3. somme", "4. × ½", MW.T("5. ε symétrique")];
    stepNames.forEach(function (s) { stepsBar.appendChild(U.h("span", { text: s })); });
    F.panel.appendChild(stepsBar);

    const row1 = U.h("div", { class: "mw-row" });
    const G = U.matrix(n, n, { label: "\\tens{∇u}" });
    const GT = U.matrix(n, n, { label: "^{t} \\tens{∇u}" });
    row1.appendChild(G.el); row1.appendChild(GT.el);
    const row2 = U.h("div", { class: "mw-row" });
    const E = U.matrix(n, n, { label: "\\tens{ε}", prefix: "" });
    const pre = U.h("span", { class: "mw-matlabel", html: U.fm("\\tens{ε} = \\frac{1}{2}(\\tens{∇u} + ^{t} \\tens{∇u})") + " =" });
    E.el.insertBefore(pre, E.el.firstChild);
    // remove default label of E (we use pre instead)
    E.el.removeChild(E.el.children[1]); E.el.removeChild(E.el.children[1]);
    row2.appendChild(E.el);
    F.panel.appendChild(row1); F.panel.appendChild(row2);
    const status = F.status();
    [G, GT, E].forEach(function (Mx) { Mx.cells.forEach(function (r) { r.forEach(function (c) { c.style.minWidth = n === 3 ? "5.2em" : "6.4em"; c.style.minHeight = "3.2em"; }); }); });

    let step = 0, busy = false;
    function setBar() { Array.prototype.forEach.call(stepsBar.children, function (s, k) { s.classList.toggle("on", k === step); }); }

    function show0() {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        G.set(i, j, { html: U.fm(d(i, j)), state: i === j ? "pos" : "shear", quiet: true });
        GT.set(i, j, { html: "", state: "zero", quiet: true });
        E.set(i, j, { html: "", state: "zero", quiet: true });
      }
      GT.el.style.opacity = .35; E.el.style.opacity = .35;
      status.innerHTML = MW.T("Le gradient du déplacement range toutes les dérivées ") + U.fm("∂u_i/∂X_j") +
        MW.T(" : ligne = composante du déplacement, colonne = direction de dérivation. Il <b>n'est pas symétrique</b>.");
    }
    async function next() {
      if (busy) return; busy = true;
      if (step === 0) {                         // transpose
        GT.el.style.opacity = 1;
        status.innerHTML = MW.T("Transposée : on échange lignes et colonnes. La diagonale ne bouge pas ; les termes hors diagonale traversent.");
        const jobs = [];
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          jobs.push(U.fly(F.box, G.cell(i, j), GT.cell(j, i), U.fm(d(i, j)), i === j ? "var(--mw-pos)" : "var(--mw-shear)", 900).then(function () {
            GT.set(j, i, { html: U.fm(d(i, j)), state: i === j ? "pos" : "shear" });
          }));
        }
        await Promise.all(jobs);
      } else if (step === 1) {                  // sum
        E.el.style.opacity = 1;
        status.innerHTML = MW.T("Somme terme à terme : chaque case reçoit un terme de ") + U.fm("\\tens{∇u}") + MW.T(" et un de ") + U.fm("^{t} \\tens{∇u}") + ".";
        const jobs = [];
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          jobs.push(U.fly(F.box, G.cell(i, j), E.cell(i, j), U.fm(d(i, j)), null, 800));
          jobs.push(U.fly(F.box, GT.cell(i, j), E.cell(i, j), U.fm(d(j, i)), null, 800));
        }
        await Promise.all(jobs);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          E.set(i, j, { html: i === j ? U.fm("2 " + d(i, i)) : U.fm(d(i, j) + " + " + d(j, i)), state: i === j ? "pos" : "shear" });
        }
        status.innerHTML = MW.T("Sur la diagonale le terme est compté deux fois ; hors diagonale, deux dérivées « croisées » s'ajoutent.");
      } else if (step === 2) {                  // × ½
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          E.set(i, j, { html: i === j ? U.fm(d(i, i)) : U.fm("\\frac{1}{2}(" + d(i, j) + " + " + d(j, i) + ")"), state: i === j ? "pos" : "shear" });
        }
        status.innerHTML = MW.T("On multiplie par ½ : la diagonale redevient ") + U.fm("∂u_x/∂X") + MW.T("… ; hors diagonale, la <b>moyenne</b> des deux dérivées croisées.");
      } else if (step === 3) {                  // names
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          E.set(i, j, { html: U.fm("ε_" + ax[Math.min(i, j)] + ax[Math.max(i, j)]), state: i === j ? "pos" : "shear" });
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { E.pulse(i, j); E.pulse(j, i); }
        status.innerHTML = U.fm("\\tens{ε}") + MW.T(" est <b>symétrique</b> (") + U.fm("ε_xy = ε_yx") + ") : " + (n === 2 ? "3" : "6") + MW.T(" termes indépendants. ") +
          MW.T("Diagonale : allongements relatifs ; hors diagonale : demi-glissements.");
      }
      step = Math.min(step + 1, 4);
      setBar(); busy = false;
      nextBtn.disabled = step >= 4;
    }
    let nextBtn;
    const b = [
      { label: MW.T("Étape suivante ▸"), click: function () { next(); } },
      { label: MW.T("↺ Recommencer"), click: function () { if (busy) return; step = 0; setBar(); show0(); nextBtn.disabled = false; } }
    ];
    F.buttons(F.foot, b);
    nextBtn = b[0].el;
    show0(); setBar();
  });
})();
