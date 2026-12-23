/* =====================================================================
   Widget "cartographie" — colour maps of stress and strain fields
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="cartographie"}
       :::
       ::: {.meca widget="cartographie" cas="plaque-trouee" champ="stt" nombres="oui"}
       :::
   Four non-homogeneous situations with an exact (analytical) solution of
   linear isotropic elasticity:
     artere          thick-walled tube under internal pressure (Lamé),
                     long tube held axially (plane strain)
     plaque-trouee   large plate with a circular hole, remote uniaxial
                     tension (Kirsch, plane stress)
     flexion         beam on two supports, load at mid-span
     console         cantilever (clamped on the left, load at the free end):
                     not in the row of case buttons; use cas="console";
                     encastrement="droite" clamps it on the right, the free end
                     on the left (as the femoral neck, head on the left)
                     (Euler–Bernoulli + parabolic shear)
     indentation     rounded body pressed on an elastic half-space
                     (Hertz line contact, plane strain)
   The student picks a component (σ_xx, σ_θθ, σ_VM, ε_xx, tr ε…) and sees
   its map; hovering a point shows the local tensor; options draw the
   deformed shape (exaggerated) and the principal directions.

   Options
     cas="artere|plaque-trouee|flexion|console|indentation"   initial case
     choix="non"        hide the buttons that change the case
     champ="stt"        initial field (keys of FIELDS below)
     nombres="oui"      numeric mode: parameters typed, values displayed
                        (otherwise symbols only, load set by dragging)
     deformee="oui"     start with the deformed shape
     encastrement="droite"   console only: clamped on the right
     directions="oui"   start with the principal directions
     numeric parameters (nombres="oui"), e.g. p="120" a="12" h="2" E="500"
       artere: p (mmHg), a (mm), h (mm), E (kPa), nu
       plaque-trouee: s (MPa), a (mm), E (MPa), nu
       flexion, console: F (N), L (mm), h (mm), b (mm), E (MPa), nu
       indentation: q (kPa, max. pressure p0), c (mm, half-width a), E (kPa), nu
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW;
  const T = MW.T;

  /* ---------- numbers (numeric mode only) ---------- */
  const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function fmt(x, sig) {
    if (x === null || x === undefined || !isFinite(x)) return "—";
    sig = sig || 3;
    const a = Math.abs(x);
    if (a < 1e-12) return "0";
    let out;
    if (a >= 1e5 || a < 1e-3) {
      let e = Math.floor(Math.log10(a)), m = Number((x / Math.pow(10, e)).toPrecision(sig));
      if (Math.abs(m) >= 10) { m /= 10; e += 1; }
      out = String(m).replace(".", MW.DEC) + " × 10" + String(e).split("").map(function (c) { return SUP[c]; }).join("");
    } else out = String(Number(x.toPrecision(sig))).replace(".", MW.DEC);
    return out.replace(/^-/, "−");
  }
  function parse(str) {
    const s = String(str).trim().replace(/[\s  ]/g, "").replace(/[−–]/g, "-").replace(",", ".");
    return /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s) ? parseFloat(s) : NaN;
  }
  const MMHG = 0.133322;     // kPa

  /* ---------- fields ---------- */
  const FIELDS = {
    sxx: { sym: "σ_xx", kind: "div", grp: "s" }, syy: { sym: "σ_yy", kind: "div", grp: "s" }, sxy: { sym: "σ_xy", kind: "div", grp: "s" },
    srr: { sym: "σ_rr", kind: "div", grp: "s" }, stt: { sym: "σ_{θθ}", kind: "div", grp: "s" },
    vm: { sym: "σ_VM", kind: "seq", grp: "s" }, tmax: { sym: "τ_max", kind: "seq", grp: "s" },
    exx: { sym: "ε_xx", kind: "div", grp: "e" }, eyy: { sym: "ε_yy", kind: "div", grp: "e" }, exy: { sym: "ε_xy", kind: "div", grp: "e" },
    err: { sym: "ε_rr", kind: "div", grp: "e" }, ett: { sym: "ε_{θθ}", kind: "div", grp: "e" }, tr: { sym: "tr ε", kind: "div", grp: "e" }
  };
  function rot(t, phi) {        // components of a symmetric 2×2 tensor in the polar basis at angle phi
    const c = Math.cos(phi), s = Math.sin(phi);
    return [t[0] * c * c + t[1] * s * s + 2 * t[2] * c * s, t[0] * s * s + t[1] * c * c - 2 * t[2] * c * s, (t[1] - t[0]) * c * s + t[2] * (c * c - s * s)];
  }
  /* everything at one point: s = [sxx, syy, sxy] */
  function local(M, X, Y, s) {
    const E = M.E, nu = M.nu, ps = M.plane === "stress";
    const szz = ps ? 0 : nu * (s[0] + s[1]);
    let e;
    if (ps) e = [(s[0] - nu * s[1]) / E, (s[1] - nu * s[0]) / E, (1 + nu) * s[2] / E, -nu * (s[0] + s[1]) / E];
    else e = [(1 + nu) / E * ((1 - nu) * s[0] - nu * s[1]), (1 + nu) / E * ((1 - nu) * s[1] - nu * s[0]), (1 + nu) * s[2] / E, 0];
    const c = (s[0] + s[1]) / 2, R = Math.hypot((s[0] - s[1]) / 2, s[2]);
    const p1 = c + R, p2 = c - R, all = [p1, p2, szz];
    const v = { sxx: s[0], syy: s[1], sxy: s[2], szz: szz, exx: e[0], eyy: e[1], exy: e[2], ezz: e[3], tr: e[0] + e[1] + e[3],
      s1: p1, s2: p2, ang: 0.5 * Math.atan2(2 * s[2], s[0] - s[1]),
      vm: Math.sqrt(0.5 * ((s[0] - s[1]) * (s[0] - s[1]) + (s[1] - szz) * (s[1] - szz) + (szz - s[0]) * (szz - s[0])) + 3 * s[2] * s[2]),
      tmax: (Math.max.apply(null, all) - Math.min.apply(null, all)) / 2 };
    if (M.center) {
      const phi = Math.atan2(Y - M.center[1], X - M.center[0]);
      const sp = rot(s, phi), ep = rot([e[0], e[1], e[2]], phi);
      v.srr = sp[0]; v.stt = sp[1]; v.srt = sp[2]; v.err = ep[0]; v.ett = ep[1]; v.ert = ep[2];
    }
    return v;
  }

  /* ---------- meshes ---------- */
  function annulus(r0, r1, nr, nt, graded) {
    const nodes = [], quads = [];
    for (let i = 0; i <= nr; i++) {
      const r = graded ? r0 * Math.pow(r1 / r0, i / nr) : r0 + (r1 - r0) * i / nr;
      for (let j = 0; j < nt; j++) { const t = 2 * Math.PI * j / nt; nodes.push([r * Math.cos(t), r * Math.sin(t)]); }
    }
    for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) {
      const a = i * nt + j, b = i * nt + (j + 1) % nt;
      quads.push([a, b, b + nt, a + nt]);
    }
    const ring = function (i) { const out = []; for (let j = 0; j < nt; j++) out.push(i * nt + j); return out; };
    return { nodes: nodes, quads: quads, outlines: [ring(0), ring(nr)] };
  }
  function rectangle(x0, x1, y0, y1, nx, ny) {
    const nodes = [], quads = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) nodes.push([x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; quads.push([a, a + 1, a + nx + 2, a + nx + 1]); }
    const out = [];
    for (let i = 0; i <= nx; i++) out.push(i);
    for (let j = 1; j <= ny; j++) out.push(j * (nx + 1) + nx);
    for (let i = nx - 1; i >= 0; i--) out.push(ny * (nx + 1) + i);
    for (let j = ny - 1; j >= 1; j--) out.push(j * (nx + 1));
    return { nodes: nodes, quads: quads, outlines: [out] };
  }

  /* ---------- the cases ----------
     make(P) → model M: {nodes, quads, outlines, stress(X,Y) → [σxx, σyy, σxy],
     disp(X,Y) → [ux, uy] | null, inside(X,Y), center | null, plane, E, nu, unit, loads}
     P.sym = true: symbolic geometry, load P.lam ∈ [−1, 1], E = 1          */
  const CASES = {
    artere: {
      label: function () { return T("Artère sous pression", "Pressurised artery"); },
      fields: ["stt", "srr", "sxx", "syy", "sxy", "vm", "ett", "err", "exx", "eyy", "exy", "tr"],
      field: "stt",
      params: [
        { k: "p", sym: "p", unit: "mmHg", def: 120, lab: function () { return T("pression (systolique)", "pressure (systolic)"); } },
        { k: "a", sym: "r_i", unit: "mm", def: 12, lab: function () { return T("rayon interne", "inner radius"); } },
        { k: "h", sym: "h", unit: "mm", def: 2, lab: function () { return T("épaisseur", "thickness"); } },
        { k: "E", sym: "E", unit: "kPa", def: 500, lab: function () { return T("module d'Young", "Young's modulus"); } },
        { k: "nu", sym: "ν", unit: "", def: 0.45, lab: function () { return T("coef. de Poisson", "Poisson's ratio"); } }
      ],
      make: function (P) {
        const a = P.sym ? 0.55 : P.a, b = P.sym ? 1 : P.a + P.h, p = P.sym ? P.lam : P.p * MMHG;
        const E = P.sym ? 1 : P.E, nu = P.sym ? 0.3 : P.nu;
        const A = p * a * a / (b * b - a * a), B = p * a * a * b * b / (b * b - a * a);
        const g = annulus(a, b, P.sym ? 10 : 8, 120, false);
        return Object.assign(g, {
          plane: "strain", E: E, nu: nu, center: [0, 0], unit: "kPa", geo: { a: a, b: b, p: p, A: A },
          stress: function (X, Y) {
            const r2 = X * X + Y * Y, srr = A - B / r2, stt = A + B / r2, c = X * X / r2, s = Y * Y / r2, cs = X * Y / r2;
            return [srr * c + stt * s, srr * s + stt * c, (srr - stt) * cs];
          },
          disp: function (X, Y) {
            const r = Math.hypot(X, Y), ur = (1 + nu) / E * ((1 - 2 * nu) * A * r + B / r);
            return [ur * X / r, ur * Y / r];
          },
          inside: function (X, Y) { const r = Math.hypot(X, Y); return r >= a && r <= b; },
          load: { kind: "pressure", r: a, p: p }
        });
      }
    },
    "plaque-trouee": {
      label: function () { return T("Plaque trouée (vis dans l'os)", "Plate with a hole (screw in bone)"); },
      fields: ["sxx", "syy", "sxy", "stt", "srr", "vm", "exx", "eyy", "exy", "tr"],
      field: "sxx",
      params: [
        { k: "s", sym: "σ_{∞}", unit: "MPa", def: 10, lab: function () { return T("traction lointaine", "remote tension"); } },
        { k: "a", sym: "a", unit: "mm", def: 2, lab: function () { return T("rayon du trou", "hole radius"); } },
        { k: "E", sym: "E", unit: "MPa", def: 17000, lab: function () { return T("module d'Young", "Young's modulus"); } },
        { k: "nu", sym: "ν", unit: "", def: 0.3, lab: function () { return T("coef. de Poisson", "Poisson's ratio"); } }
      ],
      make: function (P) {
        const a = P.sym ? 1 : P.a, s0 = P.sym ? P.lam : P.s, E = P.sym ? 1 : P.E, nu = P.sym ? 0.3 : P.nu;
        const mu = E / (2 * (1 + nu)), kap = (3 - nu) / (1 + nu), R = 4 * a;
        const g = annulus(a, R, 22, 120, true);
        const pol = function (X, Y) { const r = Math.hypot(X, Y); return [r, Math.atan2(Y, X)]; };
        return Object.assign(g, {
          plane: "stress", E: E, nu: nu, center: [0, 0], unit: "MPa", geo: { a: a, R: R, s0: s0 },
          stress: function (X, Y) {
            const q = pol(X, Y), r = q[0], t = q[1], a2 = a * a / (r * r), a4 = a2 * a2, c2 = Math.cos(2 * t), s2 = Math.sin(2 * t);
            const srr = s0 / 2 * (1 - a2) + s0 / 2 * (1 - 4 * a2 + 3 * a4) * c2;
            const stt = s0 / 2 * (1 + a2) - s0 / 2 * (1 + 3 * a4) * c2;
            const srt = -s0 / 2 * (1 + 2 * a2 - 3 * a4) * s2;
            const c = Math.cos(t), s = Math.sin(t);
            return [srr * c * c + stt * s * s - 2 * srt * c * s, srr * s * s + stt * c * c + 2 * srt * c * s, (srr - stt) * c * s + srt * (c * c - s * s)];
          },
          disp: function (X, Y) {
            const q = pol(X, Y), r = q[0], t = q[1], k = s0 / (8 * mu);
            const ur = k * ((kap - 1) * r + 2 * a * a / r + 2 * (r + (kap + 1) * a * a / r - Math.pow(a, 4) / Math.pow(r, 3)) * Math.cos(2 * t));
            const ut = -k * 2 * (r + (kap - 1) * a * a / r + Math.pow(a, 4) / Math.pow(r, 3)) * Math.sin(2 * t);
            const c = Math.cos(t), s = Math.sin(t);
            return [ur * c - ut * s, ur * s + ut * c];
          },
          inside: function (X, Y) { const r = Math.hypot(X, Y); return r >= a && r <= R; },
          load: { kind: "remote", R: R, s: s0 }
        });
      }
    },
    flexion: {
      label: function () { return T("Flexion (os long)", "Bending (long bone)"); },
      fields: ["sxx", "sxy", "vm", "exx", "eyy", "exy"],
      field: "sxx",
      params: [
        { k: "F", sym: "F", unit: "N", def: 1000, lab: function () { return T("force au milieu", "mid-span force"); } },
        { k: "L", sym: "L", unit: "mm", def: 200, lab: function () { return T("portée", "span"); } },
        { k: "h", sym: "h", unit: "mm", def: 20, lab: function () { return T("hauteur", "depth"); } },
        { k: "b", sym: "b", unit: "mm", def: 20, lab: function () { return T("largeur", "width"); } },
        { k: "E", sym: "E", unit: "MPa", def: 17000, lab: function () { return T("module d'Young", "Young's modulus"); } },
        { k: "nu", sym: "ν", unit: "", def: 0.3, lab: function () { return T("coef. de Poisson", "Poisson's ratio"); } }
      ],
      make: function (P) {
        const L = P.sym ? 1 : P.L, h = P.sym ? 0.16 : P.h, b = P.sym ? 1 : P.b, F = P.sym ? -P.lam : P.F;   // symbolic: lam < 0 = push down
        const E = P.sym ? 1 : P.E, nu = P.sym ? 0.3 : P.nu, I = b * h * h * h / 12;
        const g = rectangle(0, L, -h / 2, h / 2, 60, 10);
        const M = function (x) { return F / 2 * Math.min(x, L - x); };             // bending moment (sagging > 0)
        const V = function (x) { return x < L / 2 ? F / 2 : -F / 2; };
        return Object.assign(g, {
          plane: "stress", E: E, nu: nu, center: null, unit: "MPa", geo: { L: L, h: h, b: b, F: F, I: I },
          stress: function (X, Y) { return [-M(X) * Y / I, 0, V(X) * (Y * Y - h * h / 4) / (2 * I)]; },   // σ_xy from equilibrium
          disp: function (X, Y) {
            const left = X <= L / 2, s = left ? X : L - X;
            const w = F * s * (3 * L * L - 4 * s * s) / (48 * E * I), dw = F * (3 * L * L - 12 * s * s) / (48 * E * I) * (left ? 1 : -1);
            return [Y * dw, -w];
          },
          inside: function (X, Y) { return X >= 0 && X <= L && Math.abs(Y) <= h / 2; },
          load: { kind: "bending", L: L, h: h, F: F }
        });
      }
    },
    console: {
      hidden: true,
      label: function () { return T("Console (col du fémur)", "Cantilever (femoral neck)"); },
      fields: ["sxx", "sxy", "vm", "exx", "eyy", "exy"],
      field: "sxx",
      params: [
        { k: "F", sym: "F", unit: "N", def: 500, lab: function () { return T("force au bout", "end force"); } },
        { k: "L", sym: "L", unit: "mm", def: 50, lab: function () { return T("longueur", "length"); } },
        { k: "h", sym: "h", unit: "mm", def: 25, lab: function () { return T("hauteur", "depth"); } },
        { k: "b", sym: "b", unit: "mm", def: 25, lab: function () { return T("largeur", "width"); } },
        { k: "E", sym: "E", unit: "MPa", def: 17000, lab: function () { return T("module d'Young", "Young's modulus"); } },
        { k: "nu", sym: "ν", unit: "", def: 0.3, lab: function () { return T("coef. de Poisson", "Poisson's ratio"); } }
      ],
      /* clamped at x = 0, downward force F at the free end x = L (Euler-Bernoulli):
         M(x) = −F (L − x) (hogging: top in tension), shear stress from equilibrium.
         P.droite: mirror image, clamped at x = L, free end at x = 0: M(x) = −F x,
         σ_xx = F x y / I (top still in tension), σ_xy changes sign. */
      make: function (P) {
        const L = P.sym ? 1 : P.L, h = P.sym ? 0.2 : P.h, b = P.sym ? 1 : P.b, F = P.sym ? -P.lam : P.F;   // symbolic: lam < 0 = push down
        const E = P.sym ? 1 : P.E, nu = P.sym ? 0.3 : P.nu, I = b * h * h * h / 12, R = !!P.droite;
        const g = rectangle(0, L, -h / 2, h / 2, 60, 10);
        return Object.assign(g, {
          plane: "stress", E: E, nu: nu, center: null, unit: "MPa", geo: { L: L, h: h, b: b, F: F, I: I },
          stress: R ? function (X, Y) { return [F * X * Y / I, 0, -F * (Y * Y - h * h / 4) / (2 * I)]; }
                    : function (X, Y) { return [F * (L - X) * Y / I, 0, F * (Y * Y - h * h / 4) / (2 * I)]; },
          disp: function (X, Y) {
            const s = R ? L - X : X;                       // distance from the clamp
            const w = F * s * s * (3 * L - s) / (6 * E * I), dw = F * s * (2 * L - s) / (2 * E * I) * (R ? -1 : 1);
            return [Y * dw, -w];
          },
          inside: function (X, Y) { return X >= 0 && X <= L && Math.abs(Y) <= h / 2; },
          load: { kind: "cantilever", L: L, h: h, F: F, right: R }
        });
      }
    },
    indentation: {
      label: function () { return T("Appui d'un relief arrondi", "Pressing with a rounded body"); },
      fields: ["tmax", "vm", "syy", "sxx", "sxy", "eyy", "exx", "exy"],
      field: "tmax",
      params: [
        { k: "q", sym: "p_0", unit: "kPa", def: 10, lab: function () { return T("pression maximale de contact", "maximum contact pressure"); } },
        { k: "c", sym: "a", unit: "mm", def: 10, lab: function () { return T("demi-largeur du contact", "contact half-width"); } },
        { k: "E", sym: "E", unit: "kPa", def: 50, lab: function () { return T("module d'Young", "Young's modulus"); } },
        { k: "nu", sym: "ν", unit: "", def: 0.45, lab: function () { return T("coef. de Poisson", "Poisson's ratio"); } }
      ],
      /* Hertz line contact (rounded body on an elastic half-space), pressure
         p(x) = p0 √(1 − x²/a²); closed form of Johnson, Contact Mechanics §4.2 */
      make: function (P) {
        const c = P.sym ? 1 : P.c, q = P.sym ? Math.max(0, -P.lam) : P.q, E = P.sym ? 1 : P.E, nu = P.sym ? 0.45 : P.nu;
        const g = rectangle(-4 * c, 4 * c, -3 * c, 0, 96, 36);
        return Object.assign(g, {
          plane: "strain", E: E, nu: nu, center: null, unit: "kPa", geo: { c: c, q: q },
          stress: function (X, Y) {
            const z = Math.max(-Y, 1e-6 * c), A = c * c - X * X + z * z, S = Math.sqrt(A * A + 4 * X * X * z * z);
            const m = Math.sqrt(Math.max(0, 0.5 * (S + A))), n = (X < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 0.5 * (S - A))), d = m * m + n * n;
            if (d < 1e-18 * c * c) return [0, 0, 0];
            const sx = -(q / c) * (m * (1 + (z * z + n * n) / d) - 2 * z), sz = -(q / c) * m * (1 - (z * z + n * n) / d);
            return [sx, sz, (q / c) * n * (m * m - z * z) / d];          // σ_xy = −σ_xz (y = −z)
          },
          disp: null,
          inside: function (X, Y) { return Math.abs(X) <= 4 * c && Y <= 0 && Y >= -3 * c; },
          load: { kind: "strip", c: c, q: q }
        });
      }
    }
  };

  /* ===================================================================== */
  MW.register("cartographie", function (root, opts, U) {
    const numeric = U.yes(U.attr(root, "nombres", "non"));
    let caseKey = CASES[U.attr(root, "cas", "")] ? U.attr(root, "cas", "") : "artere";
    const F = U.frame(root, T("Cartographie des contraintes et des déformations", "Map of stresses and strains"),
      numeric ? T("Tapez les paramètres · survolez la carte", "Type the parameters · hover over the map")
              : T("↔ Tirez la flèche verte (chargement) · survolez la carte", "↔ Pull the green arrow (load) · hover over the map"));
    root.classList.add("mw-wide");
    const W = 460, H = 330;
    const svg = F.svg(W, H);
    const gMap = U.s("g", {}, svg), gRef = U.s("g", {}, svg), gDir = U.s("g", {}, svg), gDeco = U.s("g", {}, svg), gHover = U.s("g", {}, svg);
    svg.style.cursor = "crosshair";
    svg.style.touchAction = "pan-y";

    /* ---------- panel ---------- */
    const fieldBox = U.h("div", { class: "cm-fields" });
    const bar = U.h("div", { class: "cm-bar" }), barLab = U.h("div", { class: "cm-barlab" });
    const barWrap = U.h("div", { class: "cm-barwrap" }, [U.h("div", { class: "cm-bartitle" }), bar, barLab]);
    const Ms = U.matrix(2, 2, { label: "\\tens{σ}", small: true }), Mp = U.matrix(2, 2, { label: "\\tens{σ}", small: true });
    const pointBox = U.h("div", { class: "cm-point" });
    const matRow = U.h("div", { class: "mw-row" }, [U.h("span", { class: "pg-rowlab", html: "(" + U.fm("\\vec{e}_x, \\vec{e}_y") + ")" }), Ms.el]);
    const matRowP = U.h("div", { class: "mw-row" }, [U.h("span", { class: "pg-rowlab", html: "(" + U.fm("\\vec{e}_r, \\vec{e}_{θ}") + ")" }), Mp.el]);
    const paramBox = U.h("div", { class: "cm-params" });
    const keyBox = U.h("div", { class: "mw-lines cm-key" });
    if (numeric) F.panel.appendChild(paramBox);
    F.panel.appendChild(fieldBox);
    F.panel.appendChild(barWrap);
    F.panel.appendChild(pointBox);
    F.panel.appendChild(matRow);
    F.panel.appendChild(matRowP);
    if (numeric) F.panel.appendChild(keyBox);
    const status = F.status(F.foot);

    /* ---------- state ---------- */
    let field = null, lam = 0.8, showDef = U.yes(U.attr(root, "deformee", "non")), showDir = U.yes(U.attr(root, "directions", "non"));
    const clampRight = U.attr(root, "encastrement", "gauche") === "droite";   // console only
    const P = {};
    let M = null, M1 = null, view = null, vals = null, vmax1 = 1, umax1 = 1, hoverPt = null;

    function setCase(key, keepField) {
      caseKey = key;
      const C = CASES[key];
      C.params.forEach(function (p) { const v = parse(U.attr(root, p.k, "")); P[p.k] = isFinite(v) ? v : p.def; });
      if (!keepField || C.fields.indexOf(field) < 0) {
        const f0 = U.attr(root, "champ", "");
        field = keepField === "init" && C.fields.indexOf(f0) >= 0 ? f0 : C.field;
      }
      lam = key === "indentation" || key === "flexion" || key === "console" ? -0.8 : 0.8;
      buildParams(); buildFields(); rebuild();
      caseRow && Array.prototype.forEach.call(caseRow.children, function (b) { b.classList.toggle("active", b.dataset.k === key); });
    }

    /* numeric parameters */
    function buildParams() {
      paramBox.innerHTML = "";
      if (!numeric) return;
      CASES[caseKey].params.forEach(function (p) {
        const inp = U.h("input", { class: "pg-in", type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false", "aria-label": p.lab() });
        inp.value = String(P[p.k]).replace(".", MW.DEC);
        const box = U.h("label", { class: "pg-field cm-param", title: p.lab() }, [U.h("span", { html: U.fm(p.sym) + " =" }), inp, U.h("span", { class: "pg-unit", text: p.unit })]);
        const commit = function () {
          const v = parse(inp.value);
          const ok = isFinite(v) && (p.k === "nu" ? v > -1 && v < 0.5 : (p.k === "p" || p.k === "s" || p.k === "F" ? true : v > 0));
          box.classList.toggle("pg-bad", !ok);
          if (ok && v !== P[p.k]) { P[p.k] = v; rebuild(); }
        };
        inp.addEventListener("input", commit);
        inp.addEventListener("keydown", function (e) {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          const v = parse(inp.value); if (!isFinite(v)) return;
          const step = p.k === "nu" ? 0.01 : Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1)) - (e.shiftKey ? 0 : 1));
          let nv = Number((v + (e.key === "ArrowUp" ? step : -step)).toPrecision(10));
          if (p.k === "nu") nv = Math.max(-0.99, Math.min(0.499, nv));
          inp.value = String(nv).replace(".", MW.DEC); commit();
        });
        paramBox.appendChild(box);
      });
    }

    /* field buttons, grouped (stresses / strains) */
    function buildFields() {
      fieldBox.innerHTML = "";
      [["s", T("Contraintes", "Stresses")], ["e", T("Déformations", "Strains")]].forEach(function (g) {
        const row = U.h("div", { class: "cm-frow" }, [U.h("span", { class: "pg-rowlab", text: g[1] })]);
        CASES[caseKey].fields.forEach(function (k) {
          if (FIELDS[k].grp !== g[0]) return;
          const b = U.h("button", { class: "mw-btn cm-fbtn", type: "button", html: U.fm(FIELDS[k].sym) });
          b.dataset.k = k;
          b.addEventListener("click", function () { field = k; render(); });
          row.appendChild(b);
        });
        fieldBox.appendChild(row);
      });
    }

    /* ---------- model and view ---------- */
    function rebuild() {
      const C = CASES[caseKey];
      const Q = Object.assign({}, P, { sym: !numeric, lam: 1 });
      if (!numeric && (caseKey === "indentation" || caseKey === "flexion" || caseKey === "console")) Q.lam = -1;   // pushing loads
      Q.droite = clampRight;
      M1 = C.make(Q);                                   // reference state (symbolic: unit load)
      // view: fit the reference shape into the drawing, room for loads
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      M1.nodes.forEach(function (n) { x0 = Math.min(x0, n[0]); x1 = Math.max(x1, n[0]); y0 = Math.min(y0, n[1]); y1 = Math.max(y1, n[1]); });
      const pad = { artere: [40, 40, 40, 40], "plaque-trouee": [78, 78, 20, 20], flexion: [30, 30, 95, 75], console: clampRight ? [40, 48, 95, 75] : [48, 40, 95, 75], indentation: [22, 22, 70, 24] }[caseKey];
      const k = Math.min((W - pad[0] - pad[1]) / (x1 - x0), (H - pad[2] - pad[3]) / (y1 - y0));
      const cx = pad[0] + (W - pad[0] - pad[1] - k * (x1 - x0)) / 2, cy = pad[2] + (H - pad[2] - pad[3] - k * (y1 - y0)) / 2;
      view = { k: k, X0: x0, Y1: y1, ox: cx, oy: cy };
      // normalisation (symbolic: values at the unit load)
      if (!numeric) {
        const v1 = M1.nodes.map(function (n) { return local(M1, n[0], n[1], M1.stress(n[0], n[1])); });
        vmax1 = {};
        Object.keys(FIELDS).forEach(function (f) { vmax1[f] = v1.reduce(function (m, v) { return Math.max(m, Math.abs(v[f] || 0)); }, 0) || 1; });
        vmax1.s = v1.reduce(function (m, v) { return Math.max(m, Math.abs(v.s1), Math.abs(v.s2)); }, 0) || 1;
        umax1 = M1.disp ? M1.nodes.reduce(function (m, n) { const d = M1.disp(n[0], n[1]); return Math.max(m, Math.hypot(d[0], d[1])); }, 0) || 1 : 1;
      }
      render();
    }
    const toSvg = function (X, Y) { return [view.ox + view.k * (X - view.X0), view.oy + view.k * (view.Y1 - Y)]; };
    const toModel = function (x, y) { return [view.X0 + (x - view.ox) / view.k, view.Y1 - (y - view.oy) / view.k]; };

    function current() {      // model for the current load
      if (numeric) return CASES[caseKey].make(Object.assign({}, P, { sym: false, droite: clampRight }));
      return CASES[caseKey].make(Object.assign({}, P, { sym: true, lam: lam, droite: clampRight }));
    }
    function amplification(Mc) {     // px per model unit of displacement
      if (!Mc.disp) return 0;
      if (!numeric) return 22 / view.k / umax1;
      const um = Mc.nodes.reduce(function (m, n) { const d = Mc.disp(n[0], n[1]); return Math.max(m, Math.hypot(d[0], d[1])); }, 0);
      if (um * view.k > 6 || um === 0) return 1;
      return Math.pow(10, Math.ceil(Math.log10(14 / (um * view.k))));
    }

    /* ---------- drawing ---------- */
    let polys = [];
    function render() {
      M = current();
      const fd = FIELDS[field], cm = U.cmap(fd.kind);
      vals = M.nodes.map(function (n) { return local(M, n[0], n[1], M.stress(n[0], n[1])); });
      let vmax;
      if (numeric) vmax = vals.reduce(function (m, v) { return Math.max(m, Math.abs(v[field])); }, 0) || 1;
      else vmax = vmax1[field];
      const amp = showDef ? amplification(M) : 0;
      const pos = M.nodes.map(function (n) {
        if (!amp) return toSvg(n[0], n[1]);
        const d = M.disp(n[0], n[1]); return toSvg(n[0] + amp * d[0], n[1] + amp * d[1]);
      });
      // map
      if (polys.length !== M.quads.length) {
        gMap.innerHTML = ""; polys = M.quads.map(function () { return U.s("path", { "stroke-width": 0.7, "stroke-linejoin": "round" }, gMap); });
      }
      M.quads.forEach(function (q, i) {
        const v = (vals[q[0]][field] + vals[q[1]][field] + vals[q[2]][field] + vals[q[3]][field]) / 4;
        const col = cm(v / vmax);
        const el = polys[i];
        el.setAttribute("d", "M" + q.map(function (k) { return pos[k][0].toFixed(1) + "," + pos[k][1].toFixed(1); }).join(" L") + " Z");
        el.style.fill = col; el.style.stroke = col;
      });
      // outlines: deformed (solid) and, if deformed, reference (dashed)
      gRef.innerHTML = "";
      M.outlines.forEach(function (o) {
        const d = "M" + o.map(function (k) { return pos[k][0].toFixed(1) + "," + pos[k][1].toFixed(1); }).join(" L") + " Z";
        const e = U.s("path", { d: d, fill: "none", "stroke-width": 1.6 }, gRef); e.style.stroke = "var(--mw-ink)";
        if (amp) {
          const dr = "M" + o.map(function (k) { const p = toSvg(M.nodes[k][0], M.nodes[k][1]); return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" L") + " Z";
          U.s("path", { d: dr, class: "ref" }, gRef);
        }
      });
      if (caseKey === "indentation") {       // the half-space goes on: open sides, no bottom line
        gRef.innerHTML = "";
        const a = toSvg(-4 * M.geo.c, 0), b = toSvg(4 * M.geo.c, 0), c = toSvg(-4 * M.geo.c, -3 * M.geo.c), d = toSvg(4 * M.geo.c, -3 * M.geo.c);
        const e = U.s("path", { d: "M" + a.join(",") + " L" + b.join(","), fill: "none", "stroke-width": 1.8 }, gRef); e.style.stroke = "var(--mw-ink)";
        [[a, c], [b, d]].forEach(function (s) { U.s("path", { d: "M" + s[0].join(",") + " L" + s[1].join(","), class: "ref" }, gRef); });
        U.svgText(gRef, (c[0] + d[0]) / 2, d[1] + 14, T("le tissu continue (milieu semi-infini)", "the tissue goes on (half-space)"), { cls: "ui" });
      }
      drawDirections(pos);
      drawLoads(M);
      // colour bar
      barWrap.firstChild.innerHTML = U.fm(fd.sym) + (numeric ? (fd.grp === "s" ? " (" + M.unit + ")" : "") : "");
      bar.style.background = U.colorbar(fd.kind);
      if (fd.kind === "seq") barLab.innerHTML = "<span>0</span><span>" + (numeric ? fmt(vmax / 2) : "") + "</span><span>" + (numeric ? fmt(vmax) : T("max", "max")) + "</span>";
      else barLab.innerHTML = "<span>" + (numeric ? fmt(-vmax) : T("− max", "− max")) + "<small>" + (fd.grp === "s" ? T(" compression", " compression") : T(" raccourcissement", " shortening")) + "</small></span><span>0</span><span>" +
        (numeric ? fmt(vmax) : T("+ max", "+ max")) + "<small>" + (fd.grp === "s" ? T(" traction", " tension") : T(" allongement", " lengthening")) + "</small></span>";
      Array.prototype.forEach.call(fieldBox.querySelectorAll(".cm-fbtn"), function (b) { b.classList.toggle("active", b.dataset.k === field); });
      if (defBtn) { defBtn.disabled = !M.disp; defBtn.classList.toggle("active", showDef && !!M.disp); defBtn.innerHTML = defLabel(amp); }
      if (dirBtn) dirBtn.classList.toggle("active", showDir);
      matRowP.style.display = M.center ? "" : "none";
      if (numeric) keyResults();
      explain();
      showPoint(hoverPt);
    }
    function defLabel(amp) {
      if (!showDef || !amp) return T("Déformée", "Deformed shape");
      if (!numeric) return T("Déformée (exagérée)", "Deformed shape (exaggerated)");
      return amp === 1 ? T("Déformée (échelle réelle)", "Deformed shape (true scale)") : T("Déformée × ", "Deformed shape × ") + fmt(amp);
    }

    /* principal stress directions on a coarse sample of the nodes */
    function drawDirections(pos) {
      gDir.innerHTML = "";
      if (!showDir) return;
      let smax = 0; vals.forEach(function (v) { smax = Math.max(smax, Math.abs(v.s1), Math.abs(v.s2)); });
      if (!numeric) smax = vmax1.s * Math.abs(caseKey === "indentation" ? Math.max(0, -lam) : lam) || 1;
      if (smax < 1e-12) return;
      const step = { flexion: [5, 2], console: [5, 2], indentation: [6, 4] }[caseKey];
      const M_ = M;
      M_.nodes.forEach(function (n, i) {
        let ok;
        if (M_.center) {
          const nt = 120, nr = M_.nodes.length / nt - 1, ir = Math.floor(i / nt), it = i % nt;
          ok = caseKey === "artere" ? ir === Math.round(nr / 2) && it % 6 === 0 : ir > 0 && ir < nr - 1 && ir % 3 === 1 && it % (ir < 8 ? 6 : 8) === 0;
        }
        else { const nx = caseKey === "flexion" || caseKey === "console" ? 60 : 96, ix = i % (nx + 1), iy = Math.floor(i / (nx + 1)); ok = ix % step[0] === Math.floor(step[0] / 2) && iy % step[1] === Math.floor(step[1] / 2); }
        if (!ok) return;
        const v = vals[i], p = pos[i];
        [[v.s1, v.ang], [v.s2, v.ang + Math.PI / 2]].forEach(function (pr) {
          const L = 11 * Math.abs(pr[0]) / smax;
          if (L < 1.2) return;
          const dx = L * Math.cos(pr[1]), dy = -L * Math.sin(pr[1]);
          const halo = U.s("line", { x1: p[0] - dx, y1: p[1] - dy, x2: p[0] + dx, y2: p[1] + dy, "stroke-width": 4, "stroke-linecap": "round" }, gDir);
          halo.style.stroke = "var(--mw-bg)"; halo.style.opacity = 0.85;
          const l = U.s("line", { x1: p[0] - dx, y1: p[1] - dy, x2: p[0] + dx, y2: p[1] + dy, "stroke-width": 2, "stroke-linecap": "round" }, gDir);
          l.style.stroke = pr[0] > 0 ? "var(--mw-pos)" : "var(--mw-neg)";
        });
      });
    }

    /* ---------- loads (and drag in symbolic mode) ---------- */
    const handle = U.handle(gHover, "var(--mw-T)");
    handle.g.style.display = numeric ? "none" : "";
    let dragInfo = null;       // {anchor:[x,y], dir:[dx,dy], len, push}
    function arrowsAlong(list, s, len, push) {      // list of {p:[x,y] (svg), d:[dx,dy]} ; s ∈ [−1,1]
      list.forEach(function (it) {
        const L = Math.abs(s) * len;
        if (L < 3) return;
        const sg = s >= 0 ? 1 : -1;
        let a, b;
        if (push) { a = [it.p[0] - it.d[0] * (L + 2), it.p[1] - it.d[1] * (L + 2)]; b = [it.p[0] - it.d[0] * 2, it.p[1] - it.d[1] * 2]; }
        else if (sg > 0) { a = [it.p[0] + it.d[0] * 2, it.p[1] + it.d[1] * 2]; b = [it.p[0] + it.d[0] * (L + 2), it.p[1] + it.d[1] * (L + 2)]; }
        else { a = [it.p[0] + it.d[0] * (L + 2), it.p[1] + it.d[1] * (L + 2)]; b = [it.p[0] + it.d[0] * 2, it.p[1] + it.d[1] * 2]; }
        U.arrow(gDeco, "", "var(--mw-T)").set(a[0], a[1], b[0], b[1], { head: 8 });
      });
    }
    /* axes of the drawing (x to the right, y up), bottom-left corner, on a light patch */
    function drawAxes() {
      const g = U.s("g", { class: "cm-axes" }, gDeco), x0 = 22, y0 = H - 16, L = 38;
      const bg = U.s("rect", { x: x0 - 12, y: y0 - L - 22, width: L + 36, height: L + 30, rx: 6 }, g);
      bg.style.fill = "var(--mw-bg)"; bg.style.opacity = "0.82";
      U.arrow(g, "", "var(--mw-ink)").set(x0, y0, x0 + L, y0, { head: 7 });
      U.arrow(g, "", "var(--mw-ink)").set(x0, y0, x0, y0 - L, { head: 7 });
      U.svgText(g, x0 + L + 7, y0, "x", { anchor: "start" });
      U.svgText(g, x0, y0 - L - 10, "y");
    }
    function drawLoads(Mc) {
      gDeco.innerHTML = "";
      const ld = Mc.load, s = numeric ? Math.sign(ld.p || ld.s || ld.F || ld.q || 0) * 0.75 : (caseKey === "indentation" || caseKey === "flexion" ? lam : lam);
      if (ld.kind === "pressure") {
        const list = [];
        for (let j = 0; j < 12; j++) {
          const t = 2 * Math.PI * (j + 0.5) / 12, p = toSvg(ld.r * Math.cos(t), ld.r * Math.sin(t));
          list.push({ p: p, d: [Math.cos(t), -Math.sin(t)] });
        }
        // pressure pushes the inner wall outwards: arrows inside the lumen, ending on the wall
        const len = Math.min(26, view.k * ld.r * 0.7);
        list.forEach(function (it) {
          const L = Math.abs(s) * len; if (L < 3) return;
          const out = s >= 0;
          const a = out ? [it.p[0] - it.d[0] * (L + 2), it.p[1] - it.d[1] * (L + 2)] : [it.p[0] - it.d[0] * 2, it.p[1] - it.d[1] * 2];
          const b = out ? [it.p[0] - it.d[0] * 2, it.p[1] - it.d[1] * 2] : [it.p[0] - it.d[0] * (L + 2), it.p[1] - it.d[1] * (L + 2)];
          U.arrow(gDeco, "", "var(--mw-T)").set(a[0], a[1], b[0], b[1], { head: 8 });
        });
        const c = toSvg(0, 0);
        U.svgText(gDeco, c[0] - 14, c[1] + 16, "p", { color: "var(--mw-T)" });
        const it = list[1];
        dragInfo = { anchor: [it.p[0] - it.d[0] * 2, it.p[1] - it.d[1] * 2], dir: [-it.d[0], -it.d[1]], len: len, mode: "pressure" };
      } else if (ld.kind === "remote") {
        const list = [], R = ld.R;
        [-0.6, -0.3, 0, 0.3, 0.6].forEach(function (f) {
          const y = f * R, xR = Math.sqrt(R * R - y * y);
          list.push({ p: toSvg(xR, y), d: [1, 0] }); list.push({ p: toSvg(-xR, y), d: [-1, 0] });
        });
        arrowsAlong(list, s, 40, false);
        const pr = toSvg(R, 0);
        U.svgText(gDeco, pr[0] + 30, pr[1] - 64, "σ_{∞}", { color: "var(--mw-T)" });
        U.svgText(gDeco, toSvg(0, 0)[0], toSvg(0, 0)[1], T("trou", "hole"), { cls: "ui" });
        dragInfo = { anchor: [pr[0] + 2, pr[1]], dir: [1, 0], len: 40, mode: "pull" };
      } else if (ld.kind === "bending") {
        const L = ld.L, h = ld.h, top = toSvg(L / 2, h / 2);
        const len = 60, sF = numeric ? -0.75 : lam;           // push down: lam < 0
        if (Math.abs(sF) * len >= 3) U.arrow(gDeco, "", "var(--mw-T)").set(top[0], top[1] - 4 - Math.abs(sF) * len, top[0], top[1] - 4, { head: 9 });
        U.svgText(gDeco, top[0] + 16, top[1] - 4 - Math.abs(sF) * len / 2, "F", { vec: true, color: "var(--mw-T)" });
        [0, L].forEach(function (x) {
          const p = toSvg(x, -h / 2);
          const tri = U.s("path", { d: "M" + p[0] + "," + (p[1] + 2) + " l -9,15 l 18,0 z", "stroke-width": 1.5 }, gDeco);
          tri.style.fill = "var(--mw-bg)"; tri.style.stroke = "var(--mw-ink)";
          U.s("rect", { x: p[0] - 14, y: p[1] + 17, width: 28, height: 6, class: "wall" }, gDeco);
        });
        U.svgText(gDeco, toSvg(L * 0.12, h / 2)[0], toSvg(0, h / 2)[1] - 12, T("haut", "top"), { cls: "ui" });
        U.svgText(gDeco, toSvg(L * 0.12, -h / 2)[0], toSvg(0, -h / 2)[1] + 13, T("bas", "bottom"), { cls: "ui" });
        dragInfo = { anchor: [top[0], top[1] - 4], dir: [0, -1], len: len, mode: "push" };
      } else if (ld.kind === "cantilever") {
        const R = ld.right, L = ld.L, h = ld.h, xf = R ? 0 : L, xc = R ? L : 0;     // free end, clamp
        const top = toSvg(xf, h / 2), c0 = toSvg(xc, h / 2), c1 = toSvg(xc, -h / 2), ax = top[0] + (R ? 6 : -6);
        const len = 60, sF = numeric ? -0.75 : lam;           // push down: lam < 0
        if (Math.abs(sF) * len >= 3) U.arrow(gDeco, "", "var(--mw-T)").set(ax, top[1] - 4 - Math.abs(sF) * len, ax, top[1] - 4, { head: 9 });
        U.svgText(gDeco, R ? ax - 18 : top[0] + 10, top[1] - 4 - Math.abs(sF) * len / 2, "F", { vec: true, color: "var(--mw-T)" });
        U.s("rect", { x: R ? c0[0] : c0[0] - 14, y: c0[1] - 22, width: 14, height: c1[1] - c0[1] + 44, class: "wall" }, gDeco);
        U.svgText(gDeco, c0[0] + (R ? 7 : -7), c1[1] + 36, T("encastrement", "clamped"), { cls: "ui" });
        U.svgText(gDeco, toSvg(L * 0.5, h / 2)[0], c0[1] - 12, T("haut", "top"), { cls: "ui" });
        U.svgText(gDeco, toSvg(L * 0.5, -h / 2)[0], c1[1] + 13, T("bas", "bottom"), { cls: "ui" });
        dragInfo = { anchor: [ax, top[1] - 4], dir: [0, -1], len: len, mode: "push" };
      } else if (ld.kind === "strip") {
        const c = ld.c, list = [];
        const sq = numeric ? 0.75 : Math.max(0, -lam);
        let env = "";
        for (let i = 1; i <= 9; i++) {
          const x = -c + 2 * c * i / 10, f = Math.sqrt(1 - x * x / (c * c));
          arrowsAlong([{ p: toSvg(x, 0), d: [0, 1] }], sq * f, 46, true);
        }
        for (let i = 0; i <= 40; i++) { const x = -c + 2 * c * i / 40, pp = toSvg(x, 0); env += (i ? " L" : "M") + pp[0].toFixed(1) + "," + (pp[1] - 2 - sq * 46 * Math.sqrt(Math.max(0, 1 - x * x / (c * c)))).toFixed(1); }
        if (sq * 46 >= 3) { const l = U.s("path", { d: env, fill: "none", "stroke-width": 1.5 }, gDeco); l.style.stroke = "var(--mw-T)"; }
        const b = toSvg(c, 0);
        U.svgText(gDeco, b[0] + 18, b[1] - 22, "p(x)", { color: "var(--mw-T)" });
        const mid = toSvg(0, 0);
        dragInfo = { anchor: [mid[0], mid[1] - 2], dir: [0, -1], len: 46, mode: "push" };
      }
      drawAxes();
      // handle position
      if (!numeric && dragInfo) {
        const L = Math.abs(lam) * dragInfo.len + 2;
        let hx, hy;
        if (dragInfo.mode === "pull") { const sgn = lam >= 0 ? 1 : 0.15; hx = dragInfo.anchor[0] + dragInfo.dir[0] * (lam >= 0 ? L : 6); hy = dragInfo.anchor[1] + dragInfo.dir[1] * (lam >= 0 ? L : 6); void sgn; }
        else if (dragInfo.mode === "pressure") { hx = dragInfo.anchor[0] + dragInfo.dir[0] * L; hy = dragInfo.anchor[1] + dragInfo.dir[1] * L; }
        else { hx = dragInfo.anchor[0] + dragInfo.dir[0] * L; hy = dragInfo.anchor[1] + dragInfo.dir[1] * L; }
        handle.at(hx, hy);
      }
    }
    U.drag(handle.g, svg, function (p) {
      if (!dragInfo) return;
      const d = dragInfo, proj = (p.x - d.anchor[0]) * d.dir[0] + (p.y - d.anchor[1]) * d.dir[1];
      let s = Math.max(-1, Math.min(1, (proj - 2) / d.len));
      if (d.mode === "pressure" || d.mode === "pull") {
        // pull: dragging towards the inside reverses the load (compression / suction)
        if (d.mode === "pull" && proj < 2) s = Math.max(-1, (proj - 2) / d.len);
      } else s = -Math.max(0, s);           // push only (flexion, indentation)
      if (Math.abs(s) < 0.06) s = 0;
      lam = s; render();
    });
    if (!numeric) handle.ring();

    /* ---------- hover: local tensor ---------- */
    /* polar basis (e_r, e_θ) at a point, with the angle θ measured from e_x: defines the
       components σ_rr, σ_θθ, σ_rθ of the second matrix (artery, plate with a hole) */
    function drawPolar(X, Y, faint) {
      if (!M || !M.center) return;
      const cx = M.center[0], cy = M.center[1], phi = Math.atan2(Y - cy, X - cx);
      const p = toSvg(X, Y), o = toSvg(cx, cy), L = 30, rA = 20;
      const g = U.s("g", { class: "cm-mark cm-polar" }, gHover);
      if (faint) g.setAttribute("opacity", "0.75");
      const ln = function (x1, y1, x2, y2) { const l = U.s("line", { x1: x1, y1: y1, x2: x2, y2: y2, "stroke-width": 1.2, "stroke-dasharray": "4 3" }, g); l.style.stroke = "var(--mw-ink)"; };
      ln(o[0], o[1], p[0], p[1]);                         // radius
      ln(o[0], o[1], o[0] + 46, o[1]);                    // reference direction e_x
      const a1 = [o[0] + rA, o[1]], a2 = [o[0] + rA * Math.cos(phi), o[1] - rA * Math.sin(phi)];
      const arc = U.s("path", { d: "M" + a1[0] + "," + a1[1] + " A" + rA + "," + rA + " 0 " + (phi < 0 || phi > Math.PI ? 1 : 0) + " 0 " + a2[0] + "," + a2[1], fill: "none", "stroke-width": 1.4 }, g);
      arc.style.stroke = "var(--mw-ink)";
      const ph = phi / 2;
      U.svgText(g, o[0] + (rA + 11) * Math.cos(ph), o[1] - (rA + 11) * Math.sin(ph), "θ", { cls: "small" });
      const er = [Math.cos(phi), -Math.sin(phi)], et = [-Math.sin(phi), -Math.cos(phi)];
      U.arrow(g, "", "var(--mw-ink)").set(p[0], p[1], p[0] + L * er[0], p[1] + L * er[1], { head: 7 });
      U.arrow(g, "", "var(--mw-ink)").set(p[0], p[1], p[0] + L * et[0], p[1] + L * et[1], { head: 7 });
      U.svgText(g, p[0] + (L + 11) * er[0], p[1] + (L + 11) * er[1], "e_r", { vec: true });
      U.svgText(g, p[0] + (L + 11) * et[0], p[1] + (L + 11) * et[1], "e_{θ}", { vec: true });
    }
    function defaultPolar() {
      if (!M || !M.center) return;
      const g = M.geo, r = caseKey === "artere" ? (g.a + g.b) / 2 : 1.7 * g.a, t = Math.PI / 4;
      drawPolar(M.center[0] + r * Math.cos(t), M.center[1] + r * Math.sin(t), true);
    }
    function showPoint(pt) {
      gHover.querySelectorAll(".cm-mark").forEach(function (e) { e.remove(); });
      if (!pt || !M || !M.inside(pt[0], pt[1])) {
        defaultPolar();
        pointBox.innerHTML = "<span class='mw-hint'>" + T("Survolez (ou touchez) la carte pour lire l'état de contrainte en un point.", "Hover over (or touch) the map to read the stress state at a point.") + "</span>";
        [Ms, Mp].forEach(function (Mx) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Mx.set(i, j, { html: "·", state: "zero", badge: "" }); });
        return;
      }
      const v = local(M, pt[0], pt[1], M.stress(pt[0], pt[1]));
      const fd = FIELDS[field], val = v[field];
      const ref = numeric ? null : vmax1[field];
      let txt;
      if (numeric) txt = U.fm(fd.sym) + " = <b>" + fmt(val) + "</b> " + (fd.grp === "s" ? M.unit : (Math.abs(val) >= 1e-3 ? "(" + fmt(100 * val, 2) + " %)" : ""));
      else {
        const t = Math.abs(val) / ref;
        const lvl = t < 0.04 ? T("≈ 0", "≈ 0") : (t > 0.75 ? T("proche du maximum", "close to the maximum") : (t > 0.35 ? T("moyen", "medium") : T("faible", "small")));
        txt = U.fm(fd.sym) + (t < 0.04 ? "" : (fd.kind === "seq" ? "" : (val > 0 ? " &gt; 0" : " &lt; 0"))) + " : " + lvl;
      }
      pointBox.innerHTML = T("Au point visé : ", "At this point: ") + txt;
      const put = function (Mx, a, b, c, names) {
        const cells = [[a, c], [c, b]];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          const x = cells[i][j], zero = Math.abs(x) < 1e-9 * (Math.abs(a) + Math.abs(b) + Math.abs(c) + 1e-30) || (!numeric && Math.abs(x) < 0.02 * vmax1.s * Math.max(Math.abs(lam), 1e-9));
          const st = zero ? "zero" : (i === j ? (x > 0 ? "pos" : "neg") : "shear");
          Mx.set(i, j, numeric ? { html: zero ? "0" : fmt(x), state: st, badge: "", quiet: true }
                               : { html: zero ? "0" : U.fm(names[i][j]), state: st, badge: zero ? "" : U.signBadge(x), quiet: true });
        }
      };
      put(Ms, v.sxx, v.syy, v.sxy, [["σ_xx", "σ_xy"], ["σ_xy", "σ_yy"]]);
      if (M.center) put(Mp, v.srr, v.stt, v.srt, [["σ_rr", "σ_{rθ}"], ["σ_{rθ}", "σ_{θθ}"]]);
      // marker + principal cross
      const p = toSvg(pt[0], pt[1]);
      const g = U.s("g", { class: "cm-mark" }, gHover);
      const c = U.s("circle", { cx: p[0], cy: p[1], r: 4.5, "stroke-width": 2 }, g); c.style.fill = "none"; c.style.stroke = "var(--mw-ink)";
      drawPolar(pt[0], pt[1], false);
    }
    svg.addEventListener("pointermove", function (e) {
      if (e.target.closest && e.target.closest(".handle")) return;
      const q = U.svgPoint(svg, e); hoverPt = toModel(q.x, q.y); showPoint(hoverPt);
    });
    svg.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest(".handle")) return;
      const q = U.svgPoint(svg, e); hoverPt = toModel(q.x, q.y); showPoint(hoverPt);
    });

    /* ---------- key results (numeric mode) ---------- */
    function keyResults() {
      const g = M.geo;
      let h = "";
      if (caseKey === "artere") {
        const pk = g.p, stIn = pk * (g.b * g.b + g.a * g.a) / (g.b * g.b - g.a * g.a), lap = pk * g.a / (g.b - g.a);
        h = "<div>" + U.fm("p") + " = " + fmt(P.p) + " mmHg = <b>" + fmt(pk) + " kPa</b></div>" +
          "<div>" + T("Paroi interne (Lamé) : ", "Inner wall (Lamé): ") + U.fm("σ_{θθ}") + " = <b>" + fmt(stIn) + " kPa</b>, " + U.fm("σ_rr") + " = " + fmt(-pk) + " kPa</div>" +
          "<div>" + T("Paroi mince (Laplace) : ", "Thin wall (Laplace): ") + U.fm("σ_{θθ} ≈ \\frac{p r_i}{h}") + " = <b>" + fmt(lap) + " kPa</b> (" + T("écart ", "difference ") + fmt(100 * Math.abs(lap - stIn) / stIn, 2) + " %)</div>";
        const em = vals.reduce(function (m, v) { return Math.max(m, Math.abs(v.ett)); }, 0);
        if (em > 0.1) h += "<div class='cm-warn'>" + T("Déformation circonférentielle ≈ ", "Circumferential strain ≈ ") + fmt(100 * em, 2) + " % : " + T("hors des petites déformations, l'élasticité linéaire n'est qu'une première estimation (chapitres 4 et 6).", "outside small strains, linear elasticity is only a first estimate (chapters 4 and 6).") + "</div>";
      } else if (caseKey === "plaque-trouee") {
        h = "<div>" + T("Loin du trou : ", "Far from the hole: ") + U.fm("σ_xx = σ_{∞}") + " = " + fmt(g.s0) + " MPa</div>" +
          "<div>" + T("Bord du trou, en haut et en bas : ", "Edge of the hole, top and bottom: ") + U.fm("σ_{θθ} = 3σ_{∞}") + " = <b>" + fmt(3 * g.s0) + " MPa</b></div>" +
          "<div>" + T("Bord du trou, à gauche et à droite : ", "Edge of the hole, left and right: ") + U.fm("σ_{θθ} = −σ_{∞}") + " = " + fmt(-g.s0) + " MPa</div>";
      } else if (caseKey === "flexion") {
        const smax = 3 * g.F * g.L / (2 * g.b * g.h * g.h), tm = 3 * g.F / (4 * g.b * g.h), d = g.F * Math.pow(g.L, 3) / (48 * P.E * g.I);
        h = "<div>" + T("Au milieu, en bas : ", "At mid-span, bottom: ") + U.fm("σ_xx = \\frac{3 F L}{2 b h^2}") + " = <b>" + fmt(smax) + " MPa</b> (" + T("traction", "tension") + ")</div>" +
          "<div>" + T("Cisaillement maximal (fibre neutre) : ", "Maximum shear (neutral axis): ") + U.fm("\\frac{3F}{4bh}") + " = " + fmt(tm) + " MPa</div>" +
          "<div>" + T("Flèche au milieu : ", "Mid-span deflection: ") + U.fm("\\frac{F L^3}{48 E I}") + " = " + fmt(d) + " mm</div>";
      } else if (caseKey === "console") {
        const smax = 6 * g.F * g.L / (g.b * g.h * g.h), tm = 3 * g.F / (2 * g.b * g.h), d = g.F * Math.pow(g.L, 3) / (3 * P.E * g.I);
        h = "<div>" + T("À l'encastrement, en haut : ", "At the clamp, top: ") + U.fm("σ_xx = \\frac{6 F L}{b h^2}") + " = <b>" + fmt(smax) + " MPa</b> (" + T("traction", "tension") + ")</div>" +
          "<div>" + T("Cisaillement maximal (fibre neutre) : ", "Maximum shear (neutral axis): ") + U.fm("\\frac{3F}{2bh}") + " = " + fmt(tm) + " MPa</div>" +
          "<div>" + T("Flèche au bout : ", "End deflection: ") + U.fm("\\frac{F L^3}{3 E I}") + " = " + fmt(d) + " mm</div>";
      } else if (caseKey === "indentation") {
        h = "<div>" + T("En surface, au centre du contact : ", "At the surface, centre of the contact: ") + U.fm("σ_yy = −p_0") + " = " + fmt(-g.q) + " kPa</div>" +
          "<div>" + T("Cisaillement maximal : ", "Maximum shear: ") + U.fm("τ_max ≈ 0,30 p_0").replace("0,30", MW.DEC === "." ? "0.30" : "0,30") + " = <b>" + fmt(0.3 * g.q) + " kPa</b>, " + T("sous la surface, à la profondeur ", "below the surface, at a depth ") + U.fm("z ≈ 0,78 a").replace("0,78", MW.DEC === "." ? "0.78" : "0,78") + " = " + fmt(0.78 * g.c) + " mm</div>";
      }
      keyBox.innerHTML = h;
    }

    /* ---------- explanations ---------- */
    function explain() {
      const fd = FIELDS[field];
      const zeroLoad = !numeric && Math.abs(lam) < 1e-9 || (!numeric && caseKey === "indentation" && lam >= 0);
      if (zeroLoad) { status.innerHTML = T("Aucun chargement : toute la carte est neutre (contraintes et déformations nulles). Tirez la flèche verte.", "No load: the whole map is neutral (zero stress and strain). Pull the green arrow."); return; }
      let t = "";
      if (caseKey === "artere") {
        if (field === "stt") t = T("La paroi est <b>tendue dans le sens circonférentiel</b> (σ<sub>θθ</sub> &gt; 0), plus fortement du côté du lumen : ", "The wall is <b>stretched circumferentially</b> (σ<sub>θθ</sub> &gt; 0), more strongly on the lumen side: ") +
          T("c'est la contrainte qui « tient » la pression. Paroi mince : σ<sub>θθ</sub> ≈ p r<sub>i</sub> / h (loi de Laplace) ; si le rayon augmente (anévrisme), la contrainte augmente.", "this is the stress that “holds” the pressure. Thin wall: σ<sub>θθ</sub> ≈ p r<sub>i</sub> / h (Laplace's law); if the radius increases (aneurysm), the stress increases.");
        else if (field === "srr") t = T("Radialement, la paroi est <b>comprimée</b> : σ<sub>rr</sub> = −p sur la paroi interne (le sang pousse), 0 sur la paroi externe (bord libre). Beaucoup plus petit que σ<sub>θθ</sub> quand la paroi est mince.", "Radially, the wall is <b>compressed</b>: σ<sub>rr</sub> = −p on the inner wall (the blood pushes), 0 on the outer wall (free edge). Much smaller than σ<sub>θθ</sub> when the wall is thin.");
        else if (field === "sxx" || field === "syy" || field === "sxy") t = T("L'état de contrainte est le même tout autour du tube… mais ses composantes dans la base fixe (", "The stress state is the same all around the tube… but its components in the fixed basis (") + U.fm("\\vec{e}_x, \\vec{e}_y") +
          T(") changent d'un endroit à l'autre. Dans la base polaire (", ") change from place to place. In the polar basis (") + U.fm("\\vec{e}_r, \\vec{e}_{θ}") + T("), qui suit la paroi, elles ne dépendent que du rayon : survolez la carte et comparez les deux matrices.", "), which follows the wall, they only depend on the radius: hover over the map and compare the two matrices.");
        else if (fd.grp === "e") t = T("La paroi s'étire dans le sens circonférentiel (ε<sub>θθ</sub> &gt; 0) et s'amincit (ε<sub>rr</sub> &lt; 0) : effet Poisson, à volume presque constant si ν ≈ 0,5.", "The wall stretches circumferentially (ε<sub>θθ</sub> &gt; 0) and gets thinner (ε<sub>rr</sub> &lt; 0): Poisson effect, at almost constant volume if ν ≈ 0.5.");
        else t = T("σ<sub>VM</sub> résume l'intensité des contraintes, maximale sur la paroi interne. Elle ne dit pas que la paroi est tendue circonférentiellement : regardez σ<sub>θθ</sub>.", "σ<sub>VM</sub> sums up the stress intensity, maximal on the inner wall. It does not say that the wall is stretched circumferentially: look at σ<sub>θθ</sub>.");
      } else if (caseKey === "plaque-trouee") {
        if (field === "stt" || field === "sxx" || field === "vm") t = T("Loin du trou, la plaque est en traction uniforme. Au bord du trou, en haut et en bas, la contrainte vaut <b>trois fois</b> la contrainte lointaine : c'est une <b>concentration de contraintes</b>. ", "Far from the hole, the plate is in uniform tension. At the edge of the hole, top and bottom, the stress is <b>three times</b> the remote stress: this is a <b>stress concentration</b>. ") +
          T("Un trou de vis, une perforation ou une encoche affaiblit l'os bien plus que la seule perte de matière ne le laisse penser. À gauche et à droite du trou, σ<sub>θθ</sub> = −σ<sub>∞</sub> : de la compression sous une traction !", "A screw hole, a perforation or a notch weakens bone much more than the mere loss of material suggests. Left and right of the hole, σ<sub>θθ</sub> = −σ<sub>∞</sub>: compression under a tensile load!");
        else if (field === "srr") t = T("Au bord du trou, σ<sub>rr</sub> = 0 : le bord est libre (rien ne pousse sur la paroi du trou). Loin du trou, σ<sub>rr</sub> dépend de la direction regardée.", "At the edge of the hole, σ<sub>rr</sub> = 0: the edge is free (nothing pushes on the wall of the hole). Far from the hole, σ<sub>rr</sub> depends on the direction.");
        else if (field === "syy" || field === "sxy") t = T("Sans trou, σ<sub>yy</sub> et σ<sub>xy</sub> seraient nuls partout. Le trou les fait apparaître localement : la perturbation s'éteint à quelques rayons du trou.", "Without a hole, σ<sub>yy</sub> and σ<sub>xy</sub> would be zero everywhere. The hole makes them appear locally: the disturbance dies out a few radii away.");
        else t = T("Les déformations suivent les contraintes (loi de Hooke) : allongement concentré en haut et en bas du trou, effet Poisson dans l'autre direction.", "The strains follow the stresses (Hooke's law): elongation concentrated at the top and bottom of the hole, Poisson effect in the other direction.");
      } else if (caseKey === "flexion") {
        if (field === "sxx" || field === "exx") t = T("Le bas est <b>tendu</b>, le haut <b>comprimé</b> ; entre les deux, la fibre neutre ne s'allonge pas. La contrainte est maximale au milieu, en bas : c'est là que démarre la fracture d'un os long en flexion (côté tendu).", "The bottom is <b>stretched</b>, the top <b>compressed</b>; in between, the neutral axis does not lengthen. The stress is maximal at mid-span, at the bottom: this is where the fracture of a long bone in bending starts (tension side).");
        else if (field === "sxy" || field === "exy") t = T("Le cisaillement est maximal sur la fibre neutre et nul en haut et en bas ; il change de signe de part et d'autre de la charge. Il est bien plus faible que σ<sub>xx</sub> (rapport de l'ordre de h/L).", "The shear stress is maximal on the neutral axis and zero at the top and bottom; it changes sign on either side of the load. It is much smaller than σ<sub>xx</sub> (ratio of order h/L).");
        else if (field === "eyy") t = T("Effet Poisson : là où la poutre s'allonge (en bas), elle s'amincit (ε<sub>yy</sub> &lt; 0), et inversement en haut.", "Poisson effect: where the beam lengthens (bottom), it gets thinner (ε<sub>yy</sub> &lt; 0), and the reverse at the top.");
        else t = T("σ<sub>VM</sub> est maximale en haut et en bas au milieu — mais elle ne distingue pas le haut comprimé du bas tendu : il faut σ<sub>xx</sub> pour cela.", "σ<sub>VM</sub> is maximal at the top and bottom at mid-span — but it does not distinguish the compressed top from the stretched bottom: σ<sub>xx</sub> is needed for that.");
      } else if (caseKey === "console") {
        if (field === "sxx" || field === "exx") t = T("Le haut est <b>tendu</b>, le bas <b>comprimé</b> ; la contrainte est maximale à l'encastrement, où le moment est le plus grand. C'est la situation du col du fémur, en porte-à-faux sous le poids du corps : face supérieure tendue, face inférieure comprimée.", "The top is <b>stretched</b>, the bottom <b>compressed</b>; the stress is maximal at the clamp, where the bending moment is largest. This is the situation of the femoral neck, overhanging under the body weight: upper side in tension, lower side in compression.");
        else if (field === "sxy" || field === "exy") t = T("Le cisaillement est maximal sur la fibre neutre, nul en haut et en bas, et le même tout le long de la console (l'effort tranchant y est constant).", "The shear stress is maximal on the neutral axis, zero at the top and bottom, and the same all along the cantilever (the shear force is constant).");
        else if (field === "eyy") t = T("Effet Poisson : là où la poutre s'allonge (en haut), elle s'amincit (ε<sub>yy</sub> &lt; 0), et inversement en bas.", "Poisson effect: where the beam lengthens (top), it thins (ε<sub>yy</sub> &lt; 0), and conversely at the bottom.");
        else t = T("σ<sub>VM</sub> est maximale à l'encastrement, en haut et en bas — mais elle ne distingue pas le haut tendu du bas comprimé : il faut σ<sub>xx</sub> pour cela.", "σ<sub>VM</sub> is maximal at the clamp, top and bottom — but it does not distinguish the stretched top from the compressed bottom: σ<sub>xx</sub> is needed for that.");
        if (!showDir) t += T(" Affichez les directions principales.", " Show the principal directions.");
        else t += T(" Les directions principales de traction (rouge) et de compression (bleu) se croisent à angle droit, comme les travées de l'os spongieux.", " The principal directions of tension (red) and compression (blue) cross at right angles, like the trabeculae of cancellous bone.");
      } else if (caseKey === "indentation") {
        if (field === "tmax" || field === "vm") t = T("La compression est maximale en surface, mais le <b>cisaillement maximal est atteint sous la surface</b>, à une profondeur d'environ 0,8 fois la demi-largeur du contact ; en surface, il est faible. ", "Compression is maximal at the surface, but the <b>maximum shear is reached below the surface</b>, at a depth of about 0.8 times the contact half-width; at the surface it is small. ") +
          T("C'est une des raisons pour lesquelles les escarres (lésions de pression) peuvent démarrer en profondeur, près de l'os, sous une peau encore intacte.", "This is one of the reasons why pressure ulcers can start deep, near the bone, under a skin that still looks intact.");
        else if (field === "syy" || field === "eyy") t = T("Sous l'appui, le tissu est <b>comprimé</b> verticalement (σ<sub>yy</sub> = −p<sub>0</sub> en surface, au centre) ; la compression s'étale et s'atténue en profondeur.", "Under the load, the tissue is <b>compressed</b> vertically (σ<sub>yy</sub> = −p<sub>0</sub> at the surface, at the centre); the compression spreads and fades with depth.");
        else if (field === "sxy" || field === "exy") t = T("Le cisaillement σ<sub>xy</sub> est nul sur l'axe (symétrie) et change de signe de part et d'autre ; il est maximal sous la surface, sous les bords du contact.", "The shear σ<sub>xy</sub> is zero on the axis (symmetry) and changes sign on either side; it is maximal below the surface, under the edges of the contact.");
        else t = T("Horizontalement aussi, le tissu est comprimé sous l'appui : il est « coincé » par la matière voisine qui l'empêche de s'étaler.", "Horizontally too, the tissue is compressed under the load: it is “trapped” by the neighbouring material that prevents it from spreading.");
      }
      status.innerHTML = t;
    }

    /* ---------- buttons ---------- */
    let caseRow = null, defBtn = null, dirBtn = null;
    const toggles = F.buttons(F.foot, [
      { label: T("Déformée", "Deformed shape"), title: T("Afficher la forme déformée (déplacements exagérés)", "Show the deformed shape (exaggerated displacements)"), click: function () { showDef = !showDef; render(); } },
      { label: T("Directions principales", "Principal directions"), title: T("Directions principales des contraintes : rouge = traction, bleu = compression", "Principal stress directions: red = tension, blue = compression"), click: function () { showDir = !showDir; render(); } }
    ]);
    defBtn = toggles.children[0]; dirBtn = toggles.children[1];
    if (U.attr(root, "choix", "oui") !== "non") {
      const shown = Object.keys(CASES).filter(function (k) { return !CASES[k].hidden || k === caseKey; });
      caseRow = F.buttons(F.foot, shown.map(function (k) { return { label: CASES[k].label(), click: function () { setCase(k, true); } }; }));
      Array.prototype.forEach.call(caseRow.children, function (b, i) { b.dataset.k = shown[i]; });
    }
    F.foot.insertBefore(status, F.foot.firstChild);
    setCase(caseKey, "init");
  });
})();
