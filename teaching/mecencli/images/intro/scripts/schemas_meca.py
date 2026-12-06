"""Mechanics schematics of the MECENCLI course (equilibrium, kinematics, fibres, residual stresses).
Every figure is drawn from scratch; labels exist in French and English.
Output: images/<name>.svg (French) and images/<name>-en.svg (English), one folder above images/intro.
Usage:  python3 schemas_meca.py            (needs numpy, imports the helpers of schemas.py)

  laplace-equilibre    ch. 2 and TD 4: free-body diagram of half a tube (Laplace's law)
  equilibre-local      ch. 2: forces along x on a small block dx × dy (local equilibrium)
  artere-gonflement    ch. 3: inflation of an artery, R → r, dR → dr, L → ℓ
  fibres-artere        ch. 6: two helical families of collagen fibres at ±β (HGO model)
  angle-ouverture      ch. 7: closed ring with residual stresses, cut ring, opening angle α
  td2-marqueurs        TD 2: three skin markers, reference and current positions
"""
import math, os, sys
from schemas import (svg, text, line, arrow, save, INK, MUTED, GRID, POS, NEG, SHEAR, GREEN, TISSUE, TISSUE_D,
                     MATH)

# chapter-level figures go to images/ (parent of images/intro)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_UP = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(HERE))
T = lambda lang, fr, en: fr if lang == "fr" else en
ORANGE = "#E07B00"


def var(base, sub=None, size=18, sup=None):
    """Italic math symbol with an optional subscript (tspans, works in browsers and rsvg)."""
    s = base
    if sub:
        s += f'<tspan font-size="{size * 0.68:.0f}" dy="{size * 0.28:.1f}" font-style="normal">{sub}</tspan><tspan dy="{-size * 0.28:.1f}"></tspan>'
    return s


def vlab(x, y, base, sub, size=18, color=INK, anchor="start"):
    """Vector label: italic symbol (+ upright subscript) with an arrow above the symbol (course notation)."""
    ss = round(size * 0.68)
    wb, ws = 0.5 * size, (0.5 * ss * len(sub) if sub else 0)
    x0 = x if anchor == "start" else x - (wb + ws)
    xa0, xa1, ya = x0 + 0.12 * size, x0 + wb + 0.08 * size, y - 0.72 * size
    h = max(3.0, 0.2 * size)
    return (text(x, y, var(base, sub, size), size, color, anchor, italic=True, math=True) +
            f'<path d="M{xa0:.1f},{ya:.1f} L{xa1:.1f},{ya:.1f} M{xa1 - h:.1f},{ya - 0.7 * h:.1f} L{xa1:.1f},{ya:.1f} L{xa1 - h:.1f},{ya + 0.7 * h:.1f}" '
            f'fill="none" stroke="{color}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>')


def dvar(v):
    """Differential with an upright d: d + italic variable (inside an italic text)."""
    return f'<tspan font-style="normal">d</tspan>{v}'


def mtext(x, y, s, size=18, fill=INK, anchor="middle", weight="normal"):
    return text(x, y, s, size, fill, anchor, weight, italic=True, math=True)


def arc(cx, cy, r, a0, a1, color=INK, w=1.6, extra=""):
    """Arc of centre (cx, cy), from angle a0 to a1 (degrees, counter-clockwise, y up)."""
    p0 = (cx + r * math.cos(math.radians(a0)), cy - r * math.sin(math.radians(a0)))
    p1 = (cx + r * math.cos(math.radians(a1)), cy - r * math.sin(math.radians(a1)))
    large = 1 if abs(a1 - a0) > 180 else 0
    sweep = 0 if a1 > a0 else 1
    return (f'<path d="M{p0[0]:.1f},{p0[1]:.1f} A{r:.1f},{r:.1f} 0 {large} {sweep} {p1[0]:.1f},{p1[1]:.1f}" '
            f'fill="none" stroke="{color}" stroke-width="{w}" {extra}/>')


def polar(cx, cy, r, a):
    return cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a))


def axes_xy(x0, y0, L=40, labels=("x", "y"), z=False):
    b = arrow(x0, y0, x0 + L, y0, INK, 1.8, 9) + arrow(x0, y0, x0, y0 - L, INK, 1.8, 9)
    b += mtext(x0 + L + 9, y0 + 6, labels[0], 16, INK, "start") + mtext(x0, y0 - L - 8, labels[1], 16)
    if z:
        b += f'<circle cx="{x0}" cy="{y0}" r="7" fill="#ffffff" stroke="{INK}" stroke-width="1.6"/><circle cx="{x0}" cy="{y0}" r="2.4" fill="{INK}"/>'
        b += mtext(x0 - 12, y0 + 18, "z", 16, INK, "end")
    return b


def dim(x1, y1, x2, y2, label, color=INK, off=(0, 0), size=17, ticks=True):
    """Dimension line with arrows at both ends and a label at the middle (+ offset)."""
    b = arrow((x1 + x2) / 2, (y1 + y2) / 2, x1, y1, color, 1.3, 8) + arrow((x1 + x2) / 2, (y1 + y2) / 2, x2, y2, color, 1.3, 8)
    if ticks:
        a = math.atan2(y2 - y1, x2 - x1)
        nx, ny = -math.sin(a) * 6, math.cos(a) * 6
        b += line(x1 - nx, y1 - ny, x1 + nx, y1 + ny, color, 1.3) + line(x2 - nx, y2 - ny, x2 + nx, y2 + ny, color, 1.3)
    b += mtext((x1 + x2) / 2 + off[0], (y1 + y2) / 2 + off[1], label, size, color)
    return b


def annulus_d(cx, cy, r0, r1):
    """Full annulus as two circles (fill-rule evenodd): no seam line."""
    c = lambda r: (f"M{cx + r:.1f},{cy:.1f} A{r:.1f},{r:.1f} 0 1 0 {cx - r:.1f},{cy:.1f} "
                   f"A{r:.1f},{r:.1f} 0 1 0 {cx + r:.1f},{cy:.1f} Z")
    return c(r1) + " " + c(r0)


def ring_path(cx, cy, r0, r1, a0=0.0, a1=180.0, n=90):
    """Closed path of an annular sector (angles in degrees, counter-clockwise, y up)."""
    pts = [polar(cx, cy, r1, a0 + (a1 - a0) * k / n) for k in range(n + 1)]
    pts += [polar(cx, cy, r0, a1 - (a1 - a0) * k / n) for k in range(n + 1)]
    return "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + " Z"


# ---------------------------------------------------------------------------
# 1. Laplace's law: the upper half of a thin tube, isolated
# ---------------------------------------------------------------------------
def laplace(lang):
    W, H = 640, 470
    O = (320, 292)
    a, b_ = 160, 202                       # inner and outer radius (h exaggerated)
    rm = (a + b_) / 2
    b = []
    # cutting plane
    b.append(line(70, O[1], 570, O[1], MUTED, 1.2, 'stroke-dasharray="7 5"'))
    b.append(text(574, O[1] + 4, T(lang, "coupure", "cut"), 13, MUTED, "start"))
    # isolated upper half
    b.append(f'<path d="{ring_path(O[0], O[1], a, b_)}" fill="{TISSUE}" stroke="{INK}" stroke-width="2.2"/>')
    # cut faces (thicker), where the lower half pulls
    for s in (-1, 1):
        b.append(line(O[0] + s * a, O[1], O[0] + s * b_, O[1], POS, 4))
    # pressure on the inner wall: radial arrows
    for k in range(1, 9):
        ang = 20 * k
        p0 = polar(O[0], O[1], a - 52, ang)
        p1 = polar(O[0], O[1], a - 3, ang)
        b.append(arrow(p0[0], p0[1], p1[0], p1[1], GREEN, 2.4, 10))
    b.append(mtext(O[0], O[1] - 62, "p", 24, GREEN))
    # internal forces of the lower half on the two cut faces: downwards
    for s in (-1, 1):
        xm = O[0] + s * rm
        b.append(arrow(xm, O[1] + 6, xm, O[1] + 74, POS, 3.2, 13))
        b.append(mtext(xm + s * 10, O[1] + 100,
                       var("σ", "θθ", 19) + ' <tspan font-style="italic">h L</tspan>', 19, POS, "middle"))
    # 2 r_i along the cut
    b.append(dim(O[0] - a, O[1] + 28, O[0] + a, O[1] + 28, '<tspan font-style="normal">2</tspan>' + var("r", "i", 17), INK, (0, 22)))
    # r_i: inner radius at 130°
    pa = polar(O[0], O[1], a, 130)
    b.append(line(O[0], O[1], pa[0], pa[1], INK, 1.4))
    b.append(f'<circle cx="{O[0]}" cy="{O[1]}" r="3.5" fill="{INK}"/>')
    pl = polar(O[0], O[1], a * 0.55, 136)
    b.append(mtext(pl[0] - 4, pl[1], var("r", "i", 19), 19, INK, "end"))
    # h: across the wall at 170°
    p0, p1 = polar(O[0], O[1], a, 170), polar(O[0], O[1], b_, 170)
    b.append(arrow((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, p0[0], p0[1], INK, 1.2, 7) +
             arrow((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, p1[0], p1[1], INK, 1.2, 7))
    ph = polar(O[0], O[1], b_ + 16, 172)
    b.append(mtext(ph[0], ph[1] + 4, "h", 19, INK, "end"))
    # local polar basis at θ = 50°, mid-wall
    th = 50
    P = polar(O[0], O[1], rm, th)
    b.append(line(O[0], O[1], P[0], P[1], NEG, 1.2, 'stroke-dasharray="4 4"'))
    b.append(arc(O[0], O[1], 46, 0, th, NEG, 1.6))
    b.append(line(O[0], O[1], O[0] + 60, O[1], NEG, 1.2))
    pt = polar(O[0], O[1], 58, th / 2)
    b.append(mtext(pt[0] + 4, pt[1] + 6, "θ", 18, NEG, "start"))
    er = (math.cos(math.radians(th)), -math.sin(math.radians(th)))
    et = (-math.sin(math.radians(th)), -math.cos(math.radians(th)))
    b.append(f'<circle cx="{P[0]:.1f}" cy="{P[1]:.1f}" r="4" fill="{NEG}"/>')
    b.append(arrow(P[0], P[1], P[0] + 40 * er[0], P[1] + 40 * er[1], NEG, 2, 9))
    b.append(arrow(P[0], P[1], P[0] + 40 * et[0], P[1] + 40 * et[1], NEG, 2, 9))
    b.append(vlab(P[0] + 52 * er[0] + 2, P[1] + 52 * er[1] + 2, "e", "r", 19, NEG, "start"))
    b.append(vlab(P[0] + 52 * et[0] - 2, P[1] + 52 * et[1], "e", "θ", 19, NEG, "end"))
    # axes (z out of the drawing: the tube axis, length L)
    b.append(axes_xy(46, 444, 38, z=True))
    b.append(text(112, 450, T(lang, "axe du tube selon z, longueur L", "tube axis along z, length L"), 13, MUTED, "start", italic=True))
    b.append(text(O[0], 40, T(lang, "moitié supérieure isolée", "isolated upper half"), 15, INK, "middle", "700"))
    return svg(W, H, "".join(b), T(lang,
        "Loi de Laplace : la moitié supérieure d'un tube de rayon intérieur r_i et d'épaisseur h, isolée ; la pression p pousse la paroi interne, la moitié inférieure retient les deux coupes avec la force σθθ h L chacune",
        "Laplace's law: the upper half of a tube of inner radius r_i and thickness h, isolated; the pressure p pushes the inner wall, the lower half holds the two cut faces with the force σθθ h L each"))


# ---------------------------------------------------------------------------
# 2. Local equilibrium: forces along x on a small block
# ---------------------------------------------------------------------------
def local_eq(lang):
    W, H = 600, 430
    x0, x1, y0, y1 = 200, 400, 120, 290           # block (SVG coords)
    ym, xm = (y0 + y1) / 2, (x0 + x1) / 2
    b = []
    b.append(f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="#eef1f7" stroke="{INK}" stroke-width="2.4"/>')
    # σxx on the faces ±x (normal stresses), slightly larger on the right
    b.append(arrow(x0 - 6, ym, x0 - 86, ym, POS, 3, 13))
    b.append(arrow(x1 + 6, ym, x1 + 104, ym, POS, 3, 13))
    b.append(mtext(x0 - 46, ym - 16, var("σ", "xx", 19) + "(x)", 19, POS))
    b.append(mtext(x1 + 58, ym - 16, var("σ", "xx", 19) + "(x + " + dvar("x") + ")", 19, POS))
    # σxy on the faces ±y (shear along x)
    b.append(arrow(xm - 50, y0 - 12, xm + 62, y0 - 12, SHEAR, 3, 13))
    b.append(arrow(xm + 50, y1 + 12, xm - 50, y1 + 12, SHEAR, 3, 13))
    b.append(mtext(xm, y0 - 30, var("σ", "xy", 19) + "(y + " + dvar("y") + ")", 19, SHEAR))
    b.append(mtext(xm, y1 + 44, var("σ", "xy", 19) + "(y)", 19, SHEAR))
    # body force
    b.append(arrow(xm - 26, ym + 4, xm + 34, ym + 4, GREEN, 3, 12))
    b.append(mtext(xm, ym - 12, var("f", "x", 19), 19, GREEN))
    # dimensions
    b.append(dim(x0, y1 + 70, x1, y1 + 70, dvar("x"), INK, (0, 22)))
    b.append(dim(x0 - 120, y0, x0 - 120, y1, "", INK, (0, 0)))
    b.append(mtext(x0 - 132, ym + 46, dvar("y"), 18, INK, "end"))
    b.append(axes_xy(46, 404, 38))
    b.append(text(W - 16, 410, T(lang, "seules les forces selon x sont dessinées", "only the forces along x are drawn"),
                  13, MUTED, "end", italic=True))
    return svg(W, H - 58, '<g transform="translate(0,-58)">' + "".join(b) + "</g>", T(lang,
        "Équilibre local : forces selon x sur un petit pavé dx × dy — contraintes normales σxx(x) et σxx(x + dx) sur les faces ±x, cisaillements σxy(y) et σxy(y + dy) sur les faces ±y, force de volume fx",
        "Local equilibrium: forces along x on a small block dx × dy — normal stresses σxx(x) and σxx(x + dx) on the faces ±x, shear stresses σxy(y) and σxy(y + dy) on the faces ±y, body force fx"))


# ---------------------------------------------------------------------------
# 3. Inflation of an artery: R → r, dR → dr, L → ℓ
# ---------------------------------------------------------------------------
def inflation(lang):
    W, H = 700, 450
    lz = 1.2
    A, B, a = 60.0, 100.0, 90.0                   # reference inner / outer radius, current inner radius
    cur = lambda R: math.sqrt(a * a + (R * R - A * A) / lz)   # incompressible: J = 1
    R0, dR = 80.0, 8.0
    C1, C2 = (150, 190), (500, 190)
    b = []
    for C, ri, ro, rr0, rr1, lab, ttl in ((C1, A, B, R0 - dR / 2, R0 + dR / 2, "R", T(lang, "au repos (référence)", "at rest (reference)")),
                                          (C2, a, cur(B), cur(R0 - dR / 2), cur(R0 + dR / 2), "r", T(lang, "sous pression (actuelle)", "under pressure (current)"))):
        b.append(f'<path d="{annulus_d(C[0], C[1], ri, ro)}" fill="{TISSUE}" fill-rule="evenodd" stroke="{INK}" stroke-width="2"/>')
        b.append(f'<path d="{annulus_d(C[0], C[1], rr0, rr1)}" fill="{TISSUE_D}" fill-rule="evenodd" stroke="none"/>')
        rm = (rr0 + rr1) / 2
        pe = polar(C[0], C[1], rm, 35)
        b.append(line(C[0], C[1], pe[0], pe[1], INK, 1.4) + f'<circle cx="{C[0]}" cy="{C[1]}" r="3.5" fill="{INK}"/>')
        pl = polar(C[0], C[1], rm * 0.5, 47)
        b.append(mtext(pl[0], pl[1], lab, 20, INK, "end"))
        # thickness of the thin ring, at 200°
        q0, q1 = polar(C[0], C[1], rr0, 200), polar(C[0], C[1], rr1, 200)
        dq = polar(C[0], C[1], ro + 22, 200)
        b.append(line(q1[0], q1[1], dq[0], dq[1], INK, 1, 'stroke-dasharray="3 3"'))
        b.append(mtext(dq[0] - 4, dq[1] + 6, dvar(lab), 18, INK, "end"))
        b.append(text(C[0], 40, ttl, 15, INK, "middle", "700"))
    # pressure in the current lumen
    for k in range(8):
        ang = 22.5 + 45 * k
        p0, p1 = polar(C2[0], C2[1], a - 40, ang), polar(C2[0], C2[1], a - 3, ang)
        b.append(arrow(p0[0], p0[1], p1[0], p1[1], GREEN, 2.2, 9))
    b.append(mtext(C2[0], C2[1] + 50, "p", 22, GREEN))
    b.append(arrow(268, 190, 352, 190, INK, 2.4, 12))
    # side view: length L → ℓ
    yv = 382
    for x, Lp, lab in ((80, 140, "L"), (420, 140 * lz, "ℓ")):
        hh = 22 if lab == "L" else 26
        b.append(f'<rect x="{x}" y="{yv - hh}" width="{Lp:.1f}" height="{2 * hh}" rx="5" fill="{TISSUE}" stroke="{INK}" stroke-width="1.6"/>')
        b.append(dim(x, yv + hh + 16, x + Lp, yv + hh + 16, lab, INK, (0, 22)))
    b.append(arrow(268, yv, 352, yv, INK, 2, 10))
    b.append(text(310, yv - 14, T(lang, "étirement axial", "axial stretch"), 13, MUTED, "middle", italic=True))
    return svg(W, H, "".join(b), T(lang,
        "Artère qui se gonfle : un anneau de rayon R et d'épaisseur dR passe au rayon r et à l'épaisseur dr ; un segment de longueur L passe à ℓ",
        "Inflating artery: a ring of radius R and thickness dR moves to radius r and thickness dr; a segment of length L becomes ℓ"))


# ---------------------------------------------------------------------------
# 4. Two helical families of collagen fibres (HGO)
# ---------------------------------------------------------------------------
def fibres(lang):
    W, H = 700, 380
    beta = 40.0
    tb = math.tan(math.radians(beta))
    b = ['<defs><clipPath id="tubeface"><path d="M60,90 L320,90 L320,290 L60,290 A34,100 0 0 1 60,90 Z"/></clipPath>'
         '<clipPath id="patch"><rect x="420" y="70" width="230" height="230"/></clipPath></defs>']
    # tube, axis z horizontal: body + ends
    x0, x1, yt, yb = 60, 320, 90, 290
    b.append(f'<path d="M{x0},{yt} L{x1},{yt} L{x1},{yb} L{x0},{yb} A34,{(yb - yt) / 2} 0 0 1 {x0},{yt} Z" fill="{TISSUE}" stroke="none"/>')
    # fibres on the visible face: lines tilted by ±β from the circumferential (vertical) direction
    g = ['<g clip-path="url(#tubeface)">']
    for k in range(-7, 12):
        xs = x0 + k * 34
        g.append(line(xs, yb, xs + (yb - yt) * tb, yt, POS, 1.8, 'opacity="0.9"'))
        g.append(line(xs, yt, xs + (yb - yt) * tb, yb, NEG, 1.8, 'opacity="0.9"'))
    g.append('</g>')
    b += g
    b.append(line(x0, yt, x1, yt, INK, 2) + line(x0, yb, x1, yb, INK, 2))
    b.append(f'<path d="M{x0},{yt} A34,{(yb - yt) / 2} 0 0 0 {x0},{yb}" fill="none" stroke="{INK}" stroke-width="2"/>')
    b.append(f'<ellipse cx="{x1}" cy="{(yt + yb) / 2}" rx="34" ry="{(yb - yt) / 2}" fill="{TISSUE}" stroke="{INK}" stroke-width="2"/>')
    b.append(f'<ellipse cx="{x1}" cy="{(yt + yb) / 2}" rx="24" ry="{(yb - yt) / 2 - 24}" fill="#ffffff" stroke="{INK}" stroke-width="1.5"/>')
    b.append(arrow(40, 330, 340, 330, INK, 1.6, 10))
    b.append(text(190, 354, T(lang, "axe du vaisseau", "vessel axis"), 13, INK, "middle"))
    b.append(text(190, 52, T(lang, "paroi : deux familles en hélice", "wall: two helical families"), 15, INK, "middle", "700"))
    # unrolled patch
    px0, py0, s = 420, 70, 230
    b.append(f'<rect x="{px0}" y="{py0}" width="{s}" height="{s}" fill="{TISSUE}" stroke="{INK}" stroke-width="2"/>')
    g = ['<g clip-path="url(#patch)">']
    for k in range(-8, 10):
        xs = px0 + k * 32
        g.append(line(xs, py0 + s, xs + s * tb, py0, POS, 1.6, 'opacity="0.55"'))
        g.append(line(xs, py0, xs + s * tb, py0 + s, NEG, 1.6, 'opacity="0.55"'))
    g.append('</g>')
    b += g
    b.append(text(px0 + s / 2, 52, T(lang, "paroi « déroulée »", "« unrolled » wall"), 15, INK, "middle", "700"))
    # vectors at the centre
    Cx, Cy, L = px0 + s / 2, py0 + s / 2 + 40, 92
    b.append(f'<circle cx="{Cx}" cy="{Cy}" r="4" fill="{INK}"/>')
    b.append(arrow(Cx, Cy, Cx, Cy - L - 12, INK, 2, 10) + vlab(Cx - 6, Cy - L - 18, "e", "θ", 19, INK, "end"))
    b.append(arrow(Cx, Cy, Cx + 70, Cy, INK, 2, 10) + vlab(Cx + 76, Cy + 6, "e", "z", 19, INK, "start"))
    sa, ca = math.sin(math.radians(beta)), math.cos(math.radians(beta))
    b.append(arrow(Cx, Cy, Cx + L * sa, Cy - L * ca, POS, 3, 12))
    b.append(arrow(Cx, Cy, Cx - L * sa, Cy - L * ca, NEG, 3, 12))
    b.append(vlab(Cx + L * sa + 6, Cy - L * ca - 4, "a", "0", 20, POS, "start"))
    b.append(vlab(Cx - L * sa - 6, Cy - L * ca - 4, "g", "0", 20, NEG, "end"))
    b.append(arc(Cx, Cy, 50, 90 - beta, 90, POS, 2) + arc(Cx, Cy, 50, 90, 90 + beta, NEG, 2))
    pb1, pb2 = polar(Cx, Cy, 64, 90 - beta / 2), polar(Cx, Cy, 64, 90 + beta / 2)
    b.append(mtext(pb1[0] + 2, pb1[1] + 6, "β", 18, POS, "start") + mtext(pb2[0] - 2, pb2[1] + 6, "β", 18, NEG, "end"))
    b.append(text(px0 + s / 2, 330, T(lang, "β : angle avec la direction circonférentielle",
                                       "β: angle with the circumferential direction"), 13, MUTED, "middle", italic=True))
    return svg(W, H, "".join(b), T(lang,
        "Paroi artérielle : deux familles de fibres de collagène en hélice, de directions a0 et g0, à ±β de la direction circonférentielle eθ",
        "Arterial wall: two helical families of collagen fibres, along a0 and g0, at ±β from the circumferential direction eθ"))


# ---------------------------------------------------------------------------
# 5. Opening angle of an artery
# ---------------------------------------------------------------------------
def opening(lang):
    W, H = 680, 380
    C1, ri, ro = (150, 190), 50.0, 82.0
    alpha = 120.0
    phi = math.radians(360 - alpha)
    rm = (ri + ro) / 2 * 2 * math.pi / phi            # same mid-line length once opened
    hw = (ro - ri) / 2
    C2 = (490, 170)
    b = [f'<defs><radialGradient id="rres" gradientUnits="userSpaceOnUse" cx="{C1[0]}" cy="{C1[1]}" r="{ro}">'
         f'<stop offset="{ri / ro:.3f}" stop-color="{NEG}"/><stop offset="{(ri + ro) / 2 / ro:.3f}" stop-color="#ffffff"/>'
         f'<stop offset="1" stop-color="{POS}"/></radialGradient></defs>']
    # closed ring, residual stress colours
    b.append(f'<path d="{annulus_d(C1[0], C1[1], ri, ro)}" fill="url(#rres)" fill-rule="evenodd" stroke="{INK}" stroke-width="2"/>')
    b.append(line(C1[0], C1[1] - ri + 4, C1[0], C1[1] - ro - 14, "#D99A00", 3, 'stroke-dasharray="6 4"'))
    b.append(text(C1[0] + 8, C1[1] - ro - 16, T(lang, "coupe", "cut"), 13, "#D99A00", "start", "700"))
    b.append(text(C1[0], 40, T(lang, "anneau fermé, sans charge", "closed ring, no load"), 15, INK, "middle", "700"))
    b.append(text(C1[0], C1[1] + ro + 30, T(lang, "paroi interne comprimée", "inner wall in compression"), 13, NEG, "middle", "700"))
    b.append(text(C1[0], C1[1] + ro + 50, T(lang, "paroi externe tendue", "outer wall in tension"), 13, POS, "middle", "700"))
    b.append(arrow(268, 190, 340, 190, INK, 2.4, 12))
    # open sector: gap of angle α centred on the top
    a0, a1 = 90 + alpha / 2, 90 - alpha / 2 + 360
    b.append(f'<path d="{ring_path(C2[0], C2[1], rm - hw, rm + hw, a0, a1, 160)}" fill="{TISSUE}" stroke="{INK}" stroke-width="2"/>')
    for ang in (90 - alpha / 2, 90 + alpha / 2):
        pe = polar(C2[0], C2[1], rm + hw + 10, ang)
        b.append(line(C2[0], C2[1], pe[0], pe[1], "#D99A00", 1.6, 'stroke-dasharray="6 4"'))
    b.append(f'<circle cx="{C2[0]}" cy="{C2[1]}" r="3.5" fill="{INK}"/>')
    b.append(arc(C2[0], C2[1], 38, 90 - alpha / 2, 90 + alpha / 2, "#D99A00", 2.4))
    b.append(mtext(C2[0], C2[1] - 48, "α", 22, "#D99A00"))
    b.append(text(C2[0], 40, T(lang, "coupé : il s'ouvre", "cut: it opens"), 15, INK, "middle", "700"))
    b.append(text(C2[0], C2[1] + rm + hw + 36, T(lang, "presque libre de contraintes", "almost stress-free"), 13, MUTED, "middle", italic=True))
    return svg(W, H, "".join(b), T(lang,
        "Angle d'ouverture : un anneau d'artère fermé et sans charge a sa paroi interne comprimée et sa paroi externe tendue ; coupé radialement, il s'ouvre en un secteur ; α est l'angle du secteur manquant, mesuré au centre de l'arc",
        "Opening angle: a closed, unloaded arterial ring has its inner wall in compression and its outer wall in tension; cut radially, it opens into a sector; α is the angle of the missing sector, measured at the centre of the arc"))


# ---------------------------------------------------------------------------
# 6. TD 2: three markers on the skin
# ---------------------------------------------------------------------------
def markers(lang):
    W, H = 580, 480
    k, ox, oy = 30, 70, 420
    X = lambda u: ox + (u + 1) * k              # axes drawn at u = −1 and v = −1: markers off the axes
    Y = lambda v: oy - (v + 1) * k
    b = []
    for u in range(-1, 15):
        b.append(line(X(u), Y(-1), X(u), Y(12), GRID, 1))
    for v in range(-1, 13):
        b.append(line(X(-1), Y(v), X(14), Y(v), GRID, 1))
    b.append(arrow(X(-1), Y(-1), X(14.6), Y(-1), INK, 1.8, 10) + arrow(X(-1), Y(-1), X(-1), Y(12.6), INK, 1.8, 10))
    for u in (0, 5, 10):
        b.append(line(X(u), Y(-1) - 4, X(u), Y(-1) + 4, INK, 1.4) + text(X(u), Y(-1) + 20, str(u), 13, INK, "middle"))
    for v in (0, 5, 10):
        b.append(line(X(-1) - 4, Y(v), X(-1) + 4, Y(v), INK, 1.4) + text(X(-1) - 8, Y(v) + 5, str(v), 13, INK, "end"))
    b.append(text(X(14.6), Y(-1) + 22, "x (mm)", 14, INK, "end", italic=True))
    b.append(text(X(-1) + 8, Y(12.6) + 4, "y (mm)", 14, INK, "start", italic=True))
    A, B_, C = (0, 0), (10, 0), (0, 10)
    a, bb, c = (2, 1), (13, 2), (3.5, 10.5)
    for p, q in ((A, B_), (A, C)):
        b.append(line(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), MUTED, 2.4, 'stroke-dasharray="7 5"'))
    for p, q in ((a, bb), (a, c)):
        b.append(line(X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), INK, 2.6))
    # displacement of A
    b.append(arrow(X(A[0]), Y(A[1]), X(a[0]), Y(a[1]), ORANGE, 2.4, 10))
    b.append(vlab(X(0.25), Y(0.8), "u", "A", 18, ORANGE, "start"))
    # angle at a
    ang_b = math.degrees(math.atan2(bb[1] - a[1], bb[0] - a[0]))
    ang_c = math.degrees(math.atan2(c[1] - a[1], c[0] - a[0]))
    b.append(arc(X(a[0]), Y(a[1]), 44, ang_b, ang_c, SHEAR, 2))
    pm = polar(X(a[0]), Y(a[1]), 60, (ang_b + ang_c) / 2)
    b.append(mtext(pm[0], pm[1] + 6, "π/2 − γ", 16, SHEAR, "start"))
    for p, lab, col, dx, dy in ((A, "A", MUTED, -10, 20), (B_, "B", MUTED, 0, 26), (C, "C", MUTED, 12, 6),
                                (a, "a", INK, -10, -8), (bb, "b", INK, 12, -8), (c, "c", INK, 12, -6)):
        b.append(f'<circle cx="{X(p[0]):.1f}" cy="{Y(p[1]):.1f}" r="5.5" fill="{col}"/>')
        b.append(mtext(X(p[0]) + dx, Y(p[1]) + dy, lab, 19, col, "end" if dx < 0 else "start" if dx > 0 else "middle", "700"))
    # legend
    lx, ly = 320, 64
    b.append(f'<rect x="{lx - 12}" y="{ly - 22}" width="{W - lx - 4}" height="62" rx="8" fill="#ffffff" fill-opacity="0.94" stroke="{GRID}"/>')
    b.append(line(lx, ly - 5, lx + 30, ly - 5, MUTED, 2.4, 'stroke-dasharray="7 5"') +
             text(lx + 38, ly, T(lang, "poignet neutre (référence)", "neutral wrist (reference)"), 13, INK))
    b.append(line(lx, ly + 21, lx + 30, ly + 21, INK, 2.6) +
             text(lx + 38, ly + 26, T(lang, "poignet fléchi (actuelle)", "flexed wrist (current)"), 13, INK))
    return svg(W, H, "".join(b), T(lang,
        "TD 2 : trois marqueurs sur la peau, A, B, C au repos et a, b, c poignet fléchi ; l'angle droit en A devient π/2 − γ",
        "Problem set 2: three skin markers, A, B, C at rest and a, b, c with the wrist flexed; the right angle at A becomes π/2 − γ"))


def save_up(name, fr, en):
    for suffix, content in (("", fr), ("-en", en)):
        with open(os.path.join(OUT_UP, f"{name}{suffix}.svg"), "w", encoding="utf-8") as f:
            f.write(content)


if __name__ == "__main__":
    for name, f in (("laplace-equilibre", laplace), ("equilibre-local", local_eq), ("artere-gonflement", inflation),
                    ("fibres-artere", fibres), ("angle-ouverture", opening), ("td2-marqueurs", markers)):
        save_up(name, f("fr"), f("en"))
