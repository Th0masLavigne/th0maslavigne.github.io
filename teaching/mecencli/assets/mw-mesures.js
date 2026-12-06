/* =====================================================================
   Widget "mesures" — measuring the properties of a tissue
   ---------------------------------------------------------------------
   Usage:
       ::: {.meca widget="mesures"}
       :::
       ::: {.meca widget="mesures" essai="gonflement"}
       :::
   Four classical tests, animated: the experiment (left) and the curve
   recorded at the same time (right); at the end, what one identifies on
   the curve.
     traction     uniaxial tension of a tendon: toe, slope E, rupture
     biaxial      planar biaxial test of a membrane: two curves, anisotropy,
                  one anisotropic (HGO-like) law fits both
     gonflement   inflation of an artery: pressure–diameter, compliance
     indentation  spherical indenter: F ∝ δ^{3/2} (Hertz) → E*
   Under the figure: what one imposes / measures / obtains, and the limits.
   The animation starts when the figure comes into view (page or slide);
   ▶ replays it. Reduced motion: the final state is shown at once.
   Colours as in the other figures: orange = imposed displacement,
   green = force / pressure. Numbers are orders of magnitude.
   ===================================================================== */
(function () {
  "use strict";
  const MW = window.MW, T = MW.T;
  var INK = "var(--mw-ink)", MUTED = "var(--mw-muted)", GRID = "var(--mw-grid)", RED = "var(--mw-pos)", BLUE = "var(--mw-neg)",
      GREEN = "var(--mw-T)", ORANGE = "var(--mw-u)", TISSUE = "#f2c4c4", FIBRE = "#b5564f";
  var MATHF = "font-family:var(--mw-font-math);font-style:italic;";
  var DUR = 4.5;          // seconds of loading
  var STEP = 1.0;         // seconds between two identification steps
  var DEC = function (s) { return MW.DEC === "." ? s : String(s).replace(".", ","); };

  /* ---------- small SVG helpers ---------- */
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }
  function arrow(x1, y1, x2, y2, col, w, head) {
    w = w || 4; head = head || 14;
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var bx = x2 - head * ux, by = y2 - head * uy, px = -uy * head * .45, py = ux * head * .45;
    return '<path d="M' + f1(x1) + ',' + f1(y1) + ' L' + f1(bx) + ',' + f1(by) + '" stroke="' + col + '" stroke-width="' + w +
      '" fill="none" stroke-linecap="round"/><path d="M' + f1(x2) + ',' + f1(y2) + ' L' + f1(bx + px) + ',' + f1(by + py) +
      ' L' + f1(bx - px) + ',' + f1(by - py) + ' Z" fill="' + col + '"/>';
  }
  function text(x, y, s, col, size, anchor, math, weight) {
    return '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (anchor || "middle") + '" style="fill:' + (col || INK) +
      ";font-size:" + (size || 22) + "px;stroke:none;" + (weight ? "font-weight:" + weight + ";" : "") + (math ? MATHF : "") + '">' + s + "</text>";
  }
  function sub(s, size) { return "<tspan font-size='" + (size || 15) + "' dy='5'>" + s + "</tspan><tspan dy='-5'> </tspan>"; }
  function axes2(x, y) {      // small x–y axes of a drawing
    return arrow(x, y, x + 46, y, INK, 2.5, 10) + arrow(x, y, x, y - 46, INK, 2.5, 10) +
      text(x + 54, y + 7, "x", INK, 20, "start", true) + text(x, y - 54, "y", INK, 20, "middle", true);
  }
  function hatch(x, y, w, h) {  // a fixed support, hatched
    var s = '<clipPath id="mes-h"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/></clipPath><g clip-path="url(#mes-h)">';
    for (var k = 0; k < w + h; k += 12) s += '<path d="M' + (x + k) + ',' + y + ' L' + (x + k - h) + ',' + (y + h) + '" stroke="' + INK + '" stroke-width="1.2" opacity=".6"/>';
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff"/>' + s +
      '</g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + INK + '" stroke-width="2"/>';
  }

  /* ---------- the plot frame (right panel), viewBox 760 × 460 ---------- */
  function Plot(o) {   // o: xmin, xmax, ymin, ymax, xticks, yticks, xlab, ylab
    var L = 96, R = 730, TP = 30, B = 390;
    this.o = o;
    this.X = function (x) { return L + (x - o.xmin) / (o.xmax - o.xmin) * (R - L); };
    this.Y = function (y) { return B - (y - o.ymin) / (o.ymax - o.ymin) * (B - TP); };
    var s = "", self = this;
    o.xticks.forEach(function (v) {
      s += '<path d="M' + f1(self.X(v)) + ',' + TP + ' L' + f1(self.X(v)) + ',' + B + '" stroke="' + GRID + '"/>' +
        text(self.X(v), B + 26, DEC(v), INK, 19);
    });
    o.yticks.forEach(function (v) {
      s += '<path d="M' + L + ',' + f1(self.Y(v)) + ' L' + R + ',' + f1(self.Y(v)) + '" stroke="' + GRID + '"/>' +
        text(L - 10, self.Y(v) + 6, DEC(v), INK, 19, "end");
    });
    s += arrow(L, B, R + 18, B, INK, 2.2, 11) + arrow(L, B, L, TP - 16, INK, 2.2, 11);
    s += text((L + R) / 2, B + 58, o.xlab, INK, 22) +
      '<text transform="translate(26,' + ((TP + B) / 2) + ') rotate(-90)" text-anchor="middle" style="fill:' + INK + ';font-size:22px;stroke:none">' + o.ylab + '</text>';
    this.frame = s;
  }
  Plot.prototype.path = function (pts, col, w, dash) {
    var self = this, d = pts.map(function (p, i) { return (i ? "L" : "M") + f1(self.X(p[0])) + "," + f1(self.Y(p[1])); }).join(" ");
    return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 4) + '" stroke-linejoin="round" stroke-linecap="round"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  };
  Plot.prototype.dot = function (x, y, col, r) {
    return '<circle cx="' + f1(this.X(x)) + '" cy="' + f1(this.Y(y)) + '" r="' + (r || 7) + '" fill="' + col + '" stroke="#fff" stroke-width="2"/>';
  };
  Plot.prototype.marks = function (pts, col) {
    var self = this;
    return pts.map(function (p) {
      return '<circle cx="' + f1(self.X(p[0])) + '" cy="' + f1(self.Y(p[1])) + '" r="5" fill="#fff" stroke="' + col + '" stroke-width="2.5"/>';
    }).join("");
  };
  function sample(f, a, b, n) { var p = []; for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n; p.push([x, f(x)]); } return p; }
  function noise(i) { return Math.sin(i * 12.9898) * 43758.5453 % 1; }   // deterministic « measurement » scatter

  /* =====================================================================
     1. Uniaxial tension of a tendon: toe, linear part, rupture
     ===================================================================== */
  var tendon = (function () {
    var A = 3.31, Bc = 60, et = 0.03, E = 1200, er = 0.09;
    function sig(e) {                       // MPa
      if (e <= et) return A * (Math.exp(Bc * e) - 1);
      var s0 = A * (Math.exp(Bc * et) - 1);
      if (e <= er) return s0 + E * (e - et);
      var sr = s0 + E * (er - et);
      return Math.max(0, sr * (1 - (e - er) / 0.004));
    }
    var P = new Plot({ xmin: 0, xmax: 10, ymin: 0, ymax: 100, xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 25, 50, 75, 100],
      xlab: T("déformation ε (%)", "strain ε (%)"), ylab: T("contrainte σ = F / S₀ (MPa)", "stress σ = F / S₀ (MPa)") });
    return {
      label: T("Traction uniaxiale", "Uniaxial tension"),
      info: [T("l'allongement ΔL, à vitesse constante", "the elongation ΔL, at constant speed"), T("la force F : σ = F / S₀, ε = ΔL / L₀", "the force F: σ = F / S₀, ε = ΔL / L₀"),
        T("la courbe, le module E, la rupture", "the curve, the modulus E, failure"), T("<em>ex vivo</em>, glissement dans les mors, orientation des fibres", "<em>ex vivo</em>, slipping in the grips, orientation of the fibres")],
      steps: 3,
      exp: function (s) {
        var e = 0.10 * s, vis = 3.2 * Math.min(e, er), broken = e > er + 0.002;
        var x0 = 300, w0 = 120, y0 = 92, L0 = 200, L = L0 * (1 + vis), w = w0 * (1 - 0.45 * vis);
        var out = hatch(x0 - 110, 30, 220, 34);                                  // fixed support
        out += '<rect x="' + (x0 - 80) + '" y="64" width="160" height="30" fill="' + ORANGE + '" opacity=".85" rx="4"/>';   // upper grip
        var yb = y0 + L, gap = broken ? 26 : 0, ym = y0 + L * 0.55;
        // the specimen (one or two pieces)
        function piece(ya, yb2) {
          return '<path d="M' + f1(x0 - w / 2) + ',' + f1(ya) + ' L' + f1(x0 + w / 2) + ',' + f1(ya) + ' L' + f1(x0 + w / 2) + ',' + f1(yb2) +
            ' L' + f1(x0 - w / 2) + ',' + f1(yb2) + ' Z" fill="' + TISSUE + '" stroke="' + INK + '" stroke-width="2.5"/>';
        }
        out += broken ? piece(y0, ym - gap / 2) + piece(ym + gap / 2, yb) : piece(y0, yb);
        // collagen fibres: crimped, then straight (toe region), cut at rupture
        var amp = 7 * Math.max(0, 1 - e / et);
        for (var k = -2; k <= 2; k++) {
          var xf = x0 + k * w / 6, d = "";
          var segs = broken ? [[y0 + 4, ym - gap / 2 - 4], [ym + gap / 2 + 4, yb - 4]] : [[y0 + 4, yb - 4]];
          segs.forEach(function (sg) {
            var n = 24;
            for (var i = 0; i <= n; i++) {
              var yy = sg[0] + (sg[1] - sg[0]) * i / n, xx = xf + amp * Math.sin(i * Math.PI / 2);
              d += (i ? "L" : "M") + f1(xx) + "," + f1(yy) + " ";
            }
          });
          out += '<path d="' + d + '" fill="none" stroke="' + FIBRE + '" stroke-width="2.2"/>';
        }
        out += '<rect x="' + (x0 - 80) + '" y="' + f1(yb) + '" width="160" height="30" fill="' + ORANGE + '" opacity=".85" rx="4"/>';  // lower grip
        out += arrow(x0, yb + 32, x0, yb + 80, ORANGE, 4, 14) + text(x0 + 16, yb + 74, T("ΔL imposé", "imposed ΔL"), ORANGE, 21, "start");
        var F = sig(e) / 100;      // force read by the load cell, on the fixed side
        if (F > 0.01) out += arrow(x0 + 130, 96, x0 + 130, 96 - 12 - 60 * F, GREEN, 4, 14);
        out += text(x0 + 146, 70, T("F mesurée", "measured F"), GREEN, 20, "start");
        out += text(x0 - 92, 86, T("mors", "grips"), ORANGE, 19, "end");
        out += text(x0 + w / 2 + 14, y0 + 40, amp > 0.5 ? T("fibres ondulées", "crimped fibres") : (broken ? T("rupture", "failure") : T("fibres tendues", "straight fibres")), FIBRE, 19, "start");
        return out + axes2(40, 440);
      },
      curve: function (s) {
        var e = 0.10 * s, pts = sample(sig, 0, e, Math.max(2, Math.round(120 * s)));
        var out = P.frame + P.path(pts.map(function (p) { return [100 * p[0], p[1]]; }), RED, 4.5);
        return out + P.dot(100 * e, sig(e), RED);
      },
      ident: function (k) {
        var out = "";
        if (k >= 1) out += '<rect x="' + f1(P.X(0)) + '" y="' + P.Y(100) + '" width="' + f1(P.X(3) - P.X(0)) + '" height="' + f1(P.Y(0) - P.Y(100)) +
          '" fill="' + BLUE + '" opacity=".10"/>' + text(P.X(1.5), P.Y(88), T("pied :", "toe:"), BLUE, 20) + text(P.X(1.5), P.Y(80), T("les fibres", "the fibres"), BLUE, 20) + text(P.X(1.5), P.Y(72), T("se déplient", "straighten"), BLUE, 20);
        if (k >= 2) out += P.path([[2.2, sig(0.03) - 9.6], [9.6, sig(0.03) + 79.2]], INK, 2.5, "8 6") +
          text(P.X(4.7), P.Y(62), T("pente : E ≈ 1,2 GPa", "slope: E ≈ 1.2 GPa"), INK, 22, "middle", false, 700);
        if (k >= 3) out += P.dot(9, sig(0.09), INK, 8) + text(P.X(8.7), P.Y(97), T("rupture : σᵣ ≈ 90 MPa", "failure: σᵣ ≈ 90 MPa"), INK, 21, "end", false, 700);
        return out;
      }
    };
  })();

  /* =====================================================================
     2. Planar biaxial test of a membrane: anisotropy
     ===================================================================== */
  var biaxial = (function () {
    function sx(l) { return 40 * (l - 1) + 20 * (Math.exp(25 * (l - 1) * (l - 1)) - 1); }   // kPa, fibre direction
    function sy(l) { return 40 * (l - 1) + 20 * (Math.exp(6 * (l - 1) * (l - 1)) - 1); }
    var P = new Plot({ xmin: 1, xmax: 1.3, ymin: 0, ymax: 180, xticks: [1, 1.1, 1.2, 1.3], yticks: [0, 60, 120, 180],
      xlab: T("étirement λ", "stretch λ"), ylab: T("contrainte σ (kPa)", "stress σ (kPa)") });
    function data(f, lmax, c) {
      var p = [];
      for (var i = 1; i * 0.02 <= lmax - 1 + 1e-9; i++) { var l = 1 + 0.02 * i; p.push([l, f(l) * (1 + 0.06 * noise(i + c))]); }
      return p;
    }
    return {
      label: T("Biaxial", "Biaxial"),
      info: [T("deux étirements λₓ, λᵧ", "two stretches λₓ, λᵧ"), T("deux forces", "two forces"), T("l'anisotropie des membranes (peau, valves)", "the anisotropy of membranes (skin, valves)"), T("bords non homogènes (crochets)", "non-homogeneous edges (hooks)")],
      steps: 2,
      exp: function (s) {
        var l = 1 + 0.3 * s, vis = 1 + (l - 1) * 1.4, c = 300, h0 = 100, hx = h0 * vis, hy = h0 * vis;
        var out = '<rect x="' + f1(c - hx) + '" y="' + f1(230 - hy) + '" width="' + f1(2 * hx) + '" height="' + f1(2 * hy) +
          '" fill="' + TISSUE + '" stroke="' + INK + '" stroke-width="2.5"/>';
        for (var k = -3; k <= 3; k++) {             // fibres mostly along x
          var y = 230 + k * hy / 4;
          out += '<path d="M' + f1(c - hx + 8) + ',' + f1(y) + ' L' + f1(c + hx - 8) + ',' + f1(y + 6) + '" stroke="' + FIBRE + '" stroke-width="2"/>';
        }
        for (var j = -2; j <= 2; j++) {             // hooks (rakes) and pulling directions
          var yy = 230 + j * hy / 2.6, xx = c + j * hx / 2.6;
          out += '<path d="M' + f1(c + hx) + ',' + f1(yy) + ' L' + f1(c + hx + 26) + ',' + f1(yy) + '" stroke="' + ORANGE + '" stroke-width="2.5"/>' +
            '<path d="M' + f1(c - hx) + ',' + f1(yy) + ' L' + f1(c - hx - 26) + ',' + f1(yy) + '" stroke="' + ORANGE + '" stroke-width="2.5"/>' +
            '<path d="M' + f1(xx) + ',' + f1(230 - hy) + ' L' + f1(xx) + ',' + f1(230 - hy - 26) + '" stroke="' + ORANGE + '" stroke-width="2.5"/>' +
            '<path d="M' + f1(xx) + ',' + f1(230 + hy) + ' L' + f1(xx) + ',' + f1(230 + hy + 26) + '" stroke="' + ORANGE + '" stroke-width="2.5"/>';
        }
        out += arrow(c + hx + 30, 230, c + hx + 80, 230, ORANGE, 4, 14) + arrow(c - hx - 30, 230, c - hx - 80, 230, ORANGE, 4, 14) +
          arrow(c, 230 - hy - 30, c, 230 - hy - 76, ORANGE, 4, 14) + arrow(c, 230 + hy + 30, c, 230 + hy + 76, ORANGE, 4, 14);
        out += text(c + hx + 56, 214, "λₓ", ORANGE, 24, "middle", true) + text(c + 34, 230 - hy - 56, "λᵧ", ORANGE, 24, "start", true);
        out += text(20, 30, T("fibres surtout selon x", "fibres mostly along x"), FIBRE, 19, "start");
        return out + axes2(40, 440);
      },
      curve: function (s) {
        var l = 1 + 0.3 * s, out = P.frame;
        out += P.marks(data(sx, l, 0), RED) + P.marks(data(sy, l, 50), BLUE);
        out += P.dot(l, sx(l), RED) + P.dot(l, sy(l), BLUE);
        out += text(P.X(1.02), P.Y(170), T("selon x", "along x"), RED, 21, "start", false, 700) + text(P.X(1.02), P.Y(150), T("selon y", "along y"), BLUE, 21, "start", false, 700);
        return out;
      },
      ident: function (k) {
        var out = "";
        if (k >= 1) out += P.path(sample(sx, 1, 1.3, 60), RED, 3, "9 6") + P.path(sample(sy, 1, 1.3, 60), BLUE, 3, "9 6") +
          text(P.X(1.02), P.Y(124), T("un modèle anisotrope (HGO) ajuste", "an anisotropic model (HGO) fits"), INK, 20, "start") +
          text(P.X(1.02), P.Y(112), T("les deux courbes avec les mêmes paramètres", "both curves with the same parameters"), INK, 20, "start");
        if (k >= 2) out += text(P.X(1.02), P.Y(88), T("≈ 7 fois plus raide selon les fibres", "≈ 7 times stiffer along the fibres"), INK, 21, "start", false, 700);
        return out;
      }
    };
  })();

  /* =====================================================================
     3. Inflation of an artery: pressure–diameter curve
     ===================================================================== */
  var gonflement = (function () {
    function D(p) { return 20 + 6 * (1 - Math.exp(-p / 5)); }       // mm, p in kPa
    var P = new Plot({ xmin: 19, xmax: 27, ymin: 0, ymax: 20, xticks: [19, 21, 23, 25, 27], yticks: [0, 5, 10, 15, 20],
      xlab: T("diamètre D (mm)", "diameter D (mm)"), ylab: T("pression p (kPa)", "pressure p (kPa)") });
    return {
      label: T("Gonflement", "Inflation"),
      info: [T("la pression p (et l'étirement axial λ<sub>z</sub>)", "the pressure p (and the axial stretch λ<sub>z</sub>)"), T("le diamètre D", "the diameter D"), T("la réponse du vaisseau, sa compliance", "the response of the vessel, its compliance"),
        T("il faut un modèle de paroi pour remonter au matériau", "a wall model is needed to get back to the material")],
      steps: 3,
      exp: function (s) {
        var p = 20 * s, d = D(p), sc = 7.2, ri = d * sc / 2, h = 1.9 * sc * 20 / d;   // wall thins as it inflates
        var cx = 300, cy = 220, ro = ri + h, out = "";
        out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(ro) + '" fill="' + TISSUE + '" stroke="' + INK + '" stroke-width="2.5"/>' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(ri) + '" fill="#fbe9e7" stroke="' + INK + '" stroke-width="2.5"/>';
        var n = 12, len = 10 + 22 * s;
        for (var i = 0; i < n; i++) {
          var a = 2 * Math.PI * i / n + 0.26, c = Math.cos(a), si = Math.sin(a);
          out += arrow(cx + (ri - 6 - len) * c, cy + (ri - 6 - len) * si, cx + (ri - 4) * c, cy + (ri - 4) * si, GREEN, 3, 10);
        }
        out += text(cx, cy + 8, "p", GREEN, 30, "middle", true);
        // measured diameter
        out += arrow(cx, cy + ro + 34, cx - ro, cy + ro + 34, INK, 2.2, 10) + arrow(cx, cy + ro + 34, cx + ro, cy + ro + 34, INK, 2.2, 10) +
          text(cx, cy + ro + 62, "D = " + DEC(d.toFixed(1)) + " mm", INK, 21);
        out += text(cx, 30, T("coupe d'une artère, λ", "cross-section of an artery, λ") + sub("z") + T(" fixé", " fixed"), ORANGE, 20);
        return out + axes2(40, 440);
      },
      curve: function (s) {
        var pts = sample(function (p) { return p; }, 0, 20 * s, Math.max(2, Math.round(80 * s))).map(function (q) { return [D(q[0]), q[0]]; });
        var out = P.frame + '<rect x="' + P.X(19) + '" y="' + f1(P.Y(16)) + '" width="' + (P.X(27) - P.X(19)) + '" height="' + f1(P.Y(10.7) - P.Y(16)) +
          '" fill="' + GREEN + '" opacity=".08"/>' + text(P.X(19.2), P.Y(14.8), T("80–120 mmHg", "80–120 mmHg"), GREEN, 18, "start");
        out += P.path(pts, RED, 4.5);
        var p = 20 * s;
        return out + P.dot(D(p), p, RED);
      },
      ident: function (k) {
        var out = "";
        if (k >= 1) out += text(P.X(23), P.Y(0.8), T("élastine : paroi souple", "elastin: compliant wall"), BLUE, 20, "start", false, 700);
        if (k >= 2) out += text(P.X(24.4), P.Y(18.6), T("collagène recruté :", "collagen recruited:"), RED, 20, "end", false, 700) + text(P.X(24.4), P.Y(17.2), T("la paroi se rigidifie", "the wall stiffens"), RED, 20, "end", false, 700);
        if (k >= 3) {
          var p0 = 13.3, d0 = D(p0), slope = 6 / 5 * Math.exp(-p0 / 5);   // dD/dp
          out += P.path([[d0 - slope * 5, p0 - 5], [d0 + slope * 5, p0 + 5]], INK, 2.5, "8 6") + P.dot(d0, p0, INK, 7) +
            text(P.X(d0) - 14, P.Y(p0) - 18, T("compliance ΔD / Δp", "compliance ΔD / Δp"), INK, 21, "end", false, 700);
        }
        return out;
      }
    };
  })();

  /* =====================================================================
     4. Indentation: Hertz contact
     ===================================================================== */
  var indentation = (function () {
    var Es = 5000, R = 2e-3;     // Pa, m
    function F(dmm) { var d = dmm * 1e-3; return 4 / 3 * Es * Math.sqrt(R) * Math.pow(d, 1.5) * 1e3; }   // mN
    var P = new Plot({ xmin: 0, xmax: 1, ymin: 0, ymax: 10, xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [0, 2.5, 5, 7.5, 10],
      xlab: T("enfoncement δ (mm)", "indentation depth δ (mm)"), ylab: T("force F (mN)", "force F (mN)") });
    function data(dmax) {
      var p = [];
      for (var i = 1; i * 0.05 <= dmax + 1e-9; i++) { var d = 0.05 * i; p.push([d, F(d) * (1 + 0.05 * noise(i + 7))]); }
      return p;
    }
    return {
      label: T("Indentation", "Indentation"),
      info: [T("l'enfoncement δ", "the indentation depth δ"), T("la force F", "the force F"), T("une rigidité locale E*", "a local stiffness E*"), T("un modèle de contact (Hertz : élastique, homogène, petit δ)", "a contact model (Hertz: elastic, homogeneous, small δ)")],
      steps: 2,
      exp: function (s) {
        var vis = 28 * s, Rv = 70, cx = 300, y0 = 230, a = Math.sqrt(Rv * vis), out = "";   // visual: 28 units for 1 mm
        // Hertz: under the sphere the surface follows it; outside, uz(r) = [(2a² − r²) asin(a/r) + a √(r² − a²)] / (π R)
        function inside(r) { return vis - (Rv - Math.sqrt(Math.max(Rv * Rv - r * r, 0))); }
        function outside(r) { return ((2 * a * a - r * r) * Math.asin(a / r) + a * Math.sqrt(r * r - a * a)) / (Math.PI * Rv); }
        var k = a > 0.5 ? inside(a) / outside(a + 1e-6) : 0;
        var d = "M60," + y0 + " ";
        for (var x = 60; x <= 540; x += 3) {
          var r = Math.abs(x - cx), w = a < 0.5 ? 0 : (r < a ? inside(r) : k * outside(r));
          d += "L" + x + "," + f1(y0 + Math.max(w, 0)) + " ";
        }
        d += "L540,420 L60,420 Z";
        out += '<path d="' + d + '" fill="' + TISSUE + '" stroke="' + INK + '" stroke-width="2.5"/>';
        out += '<path d="M60,' + y0 + ' L540,' + y0 + '" stroke="' + MUTED + '" stroke-width="1.5" stroke-dasharray="6 5"/>';
        var cy = y0 + vis - Rv;
        out += '<circle cx="' + cx + '" cy="' + f1(cy) + '" r="' + Rv + '" fill="#e8ecf5" stroke="' + INK + '" stroke-width="2.5"/>';
        out += '<rect x="' + (cx - 10) + '" y="' + f1(cy - Rv - 110) + '" width="20" height="110" fill="' + MUTED + '"/>';
        out += arrow(cx + 110, y0 - 150, cx + 110, y0 - 110 + 30 * s, ORANGE, 4, 14) + text(cx + 124, y0 - 112, T("δ imposé", "imposed δ"), ORANGE, 21, "start");
        if (s > 0.02) out += arrow(cx - 110, y0 - 90 - 50 * s, cx - 110, y0 - 90, GREEN, 4, 14);
        out += text(cx - 124, y0 - 112, T("F mesurée", "measured F"), GREEN, 21, "end");
        out += text(cx, cy + 8, "R", INK, 24, "middle", true);
        return out + axes2(40, 452);
      },
      curve: function (s) {
        var dm = 1.0 * s, out = P.frame + P.marks(data(dm), RED);
        return out + P.dot(dm, F(dm), RED);
      },
      ident: function (k) {
        var out = "";
        if (k >= 1) out += P.path([[0, 0], [1, F(1)]], MUTED, 2.5, "4 6") +
          text(P.X(0.62), P.Y(8.4), T("une droite n'ajuste pas", "a straight line does not fit"), MUTED, 20, "end");
        if (k >= 2) out += P.path(sample(F, 0, 1, 60), RED, 3.5, "9 6") +
          text(P.X(0.06), P.Y(9.2), T("Hertz : F = (4/3) E* √R δ³ᐟ²", "Hertz: F = (4/3) E* √R δ³ᐟ²"), INK, 21, "start", false, 700) +
          text(P.X(0.06), P.Y(8.1), T("⇒ E* ≈ 5 kPa", "⇒ E* ≈ 5 kPa"), INK, 21, "start", false, 700);
        return out;
      }
    };
  })();

  var CAS = { traction: tendon, biaxial: biaxial, gonflement: gonflement, indentation: indentation };
  var ORDER = ["traction", "biaxial", "gonflement", "indentation"];

  /* ---------- the widget ---------- */
  MW.register("mesures", function (root, opts, U) {
    const F = U.frame(root, T("Mesurer les propriétés d'un tissu : l'essai et sa courbe", "Measuring the properties of a tissue: the test and its curve"),
      T("Choisissez un essai · ▶ pour rejouer", "Choose a test · ▶ to replay"));
    root.classList.add("mw-wide");
    const exp = U.s("svg", { viewBox: "0 0 600 470", role: "img", "aria-label": T("L'essai, animé", "The test, animated") }, F.draw);
    const cur = U.s("svg", { viewBox: "0 0 760 470", role: "img", "aria-label": T("La courbe enregistrée pendant l'essai", "The curve recorded during the test") }, F.panel);
    const heads = [T("On impose", "Imposed"), T("On mesure", "Measured"), T("On en tire", "Obtained"), T("Limites", "Limits")];
    const info = U.h("dl", { class: "ms-info" });
    const cells = heads.map(function (hd) {
      const dd = U.h("dd");
      info.appendChild(U.h("div", {}, [U.h("dt", { html: hd }), dd]));
      return dd;
    });
    F.foot.appendChild(info);
    let cas = CAS[U.attr(root, "essai", "traction")] ? U.attr(root, "essai", "traction") : "traction", t0 = 0, raf = 0, running = false;
    const list = ORDER.map(function (k) { return { label: CAS[k].label, k: k, click: function () { cas = k; play(); } }; });
    list.push({ label: "▶ " + T("Rejouer", "Replay"), k: "again", click: function () { play(); } });
    const row = F.buttons(F.foot, list);
    list[list.length - 1].el.classList.add("ms-again");

    function render(time) {
      const c = CAS[cas], s = Math.min(time / DUR, 1), k = time <= DUR ? 0 : Math.min(c.steps, Math.floor((time - DUR) / STEP) + 1);
      exp.innerHTML = c.exp(s);
      cur.innerHTML = c.curve(s) + c.ident(k);
      return time < DUR + c.steps * STEP;
    }
    function play() {
      cancelAnimationFrame(raf);
      const c = CAS[cas];
      list.forEach(function (b) { b.el.classList.toggle("active", b.k === cas); });
      c.info.forEach(function (txt, i) { cells[i].innerHTML = txt; });
      if (U.reduceMotion()) { render(DUR + c.steps * STEP + 1); return; }
      running = true; t0 = performance.now();
      (function loop(now) {
        if (render((now - t0) / 1000)) raf = requestAnimationFrame(loop); else running = false;
      })(t0);
    }
    render(DUR + CAS[cas].steps * STEP + 1);           // a complete picture until it is seen
    CAS[cas].info.forEach(function (txt, i) { cells[i].innerHTML = txt; });
    list.forEach(function (b) { b.el.classList.toggle("active", b.k === cas); });
    // replay each time the figure comes into view (page scrolled, slide shown)
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting && !running) play(); });
      }, { threshold: 0.4 }).observe(root);
    }
    void row;
  });
})();
