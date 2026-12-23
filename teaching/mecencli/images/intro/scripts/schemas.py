"""Schematic figures of the MECENCLI course (they replace images that were not under a free licence).
Every figure is drawn from scratch; labels exist in French and English.
Output: <out>/<name>.svg (French) and <out>/<name>-en.svg (English); mohr-construction goes one folder up (images/).
Usage:  python3 schemas.py     (needs numpy and scipy); the realistic images come from illustrations.py"""
import math, os, sys, random
import numpy as np

# default output: the images/intro folder (parent of this scripts/ folder)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(OUT, exist_ok=True)

INK, MUTED, GRID = "#031C59", "#8a94ad", "#dfe4ee"
POS, NEG, SHEAR, YEL, GREEN = "#D66547", "#008BD2", "#8E44AD", "#D99A00", "#0F8B6E"
TISSUE, TISSUE_D, BLOOD = "#f2c4c4", "#c96b6b", "#c9463d"
FONT = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
MATH = "'STIX Two Math', 'Cambria Math', 'Times New Roman', Times, serif"


def svg(w, h, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
            f'font-family="{FONT}" role="img"><title>{title}</title>'
            f'<rect width="{w}" height="{h}" fill="#ffffff"/>{body}</svg>\n')


def text(x, y, s, size=16, fill=INK, anchor="start", weight="normal", italic=False, math=False, extra=""):
    fam = f' font-family="{MATH}"' if math else ""
    st = ' font-style="italic"' if italic else ""
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" '
            f'font-weight="{weight}"{fam}{st} {extra}>{s}</text>')


def line(x1, y1, x2, y2, stroke=INK, w=1.5, extra=""):
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{w}" {extra}/>'


def arrow(x1, y1, x2, y2, color=INK, w=2, head=9):
    a = math.atan2(y2 - y1, x2 - x1)
    hx, hy = x2 - head * math.cos(a), y2 - head * math.sin(a)
    p1 = (hx + head * 0.45 * math.sin(a), hy - head * 0.45 * math.cos(a))
    p2 = (hx - head * 0.45 * math.sin(a), hy + head * 0.45 * math.cos(a))
    return (line(x1, y1, hx, hy, color, w) +
            f'<path d="M{x2:.1f},{y2:.1f} L{p1[0]:.1f},{p1[1]:.1f} L{p2[0]:.1f},{p2[1]:.1f} Z" fill="{color}"/>')


def path_d(pts, close=False):
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    return d + (" Z" if close else "")


def smooth_d(pts, close=False):
    """Catmull-Rom spline through the points, as cubic Bezier segments."""
    P = list(pts)
    n = len(P)
    if close:
        P = [P[-1]] + P + [P[0], P[1]]
    else:
        P = [P[0]] + P + [P[-1]]
    d = f"M{P[1][0]:.1f},{P[1][1]:.1f}"
    rng = range(1, n + (1 if close else 0)) if close else range(1, n)
    for i in rng:
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
    return d + (" Z" if close else "")


def pchip_pts(data, X, Y, log=False, n=200):
    """Smooth monotone interpolation of digitised data (in log space for J curves)."""
    from scipy.interpolate import PchipInterpolator
    xs = np.array([d[0] for d in data], float)
    ys = np.array([d[1] for d in data], float)
    if log:
        f = PchipInterpolator(xs, np.log(ys + 0.03))
        g = lambda t: np.exp(f(t)) - 0.03
    else:
        g = PchipInterpolator(xs, ys)
    t = np.linspace(xs[0], xs[-1], n)
    return [(X(a), Y(max(0.0, float(v)))) for a, v in zip(t, g(t))]


def save(name, fr, en):
    for suffix, content in (("", fr), ("-en", en)):
        if content is None:
            continue
        with open(os.path.join(OUT, f"{name}{suffix}.svg"), "w", encoding="utf-8") as f:
            f.write(content)


# ---------------------------------------------------------------------------
# 1. Stiffness of tissues on a log scale (replaces an anatomical drawing)
# ---------------------------------------------------------------------------
def stiffness(lang):
    L = {"fr": dict(axis="module d'Young E", soft="tissus mous", stiff="tissus raides", eng="matériaux d'ingénieur",
                    items=["cerveau", "foie sain", "muscle au repos", "peau, artère", "cartilage", "tendon",
                           "os spongieux", "os cortical", "émail dentaire"],
                    ref=["caoutchouc", "polyéthylène", "titane", "acier"], note="ordres de grandeur",
                    title="Raideur des tissus : module d'Young sur une échelle logarithmique"),
         "en": dict(axis="Young's modulus E", soft="soft tissues", stiff="stiff tissues", eng="engineering materials",
                    items=["brain", "healthy liver", "resting muscle", "skin, artery", "cartilage", "tendon",
                           "cancellous bone", "cortical bone", "tooth enamel"],
                    ref=["rubber", "polyethylene", "titanium", "steel"], note="orders of magnitude",
                    title="Stiffness of tissues: Young's modulus on a logarithmic scale")}[lang]
    W, H = 640, 760
    top, bot = 40, 720               # 1 TPa at top, 100 Pa at bottom
    lo, hi = 2, 12                    # log10(Pa)
    Y = lambda e: bot - (math.log10(e) - lo) / (hi - lo) * (bot - top)
    ax = 120
    b = []
    # decades
    for k in range(lo, hi + 1):
        y = Y(10 ** k)
        b.append(line(ax - 6, y, ax, y, INK, 1.5))
        b.append(line(ax, y, W - 20, y, GRID, 1))
        lab = {3: "1 kPa", 6: "1 MPa", 9: "1 GPa", 12: "1 TPa"}.get(k)
        if lab:
            b.append(text(ax - 12, y + 5, lab, 15, INK, "end", "600"))
        else:
            b.append(text(ax - 12, y + 4, {2: "100 Pa", 4: "10 kPa", 5: "100 kPa", 7: "10 MPa", 8: "100 MPa",
                                           10: "10 GPa", 11: "100 GPa"}[k], 12, MUTED, "end"))
    b.append(line(ax, top - 10, ax, bot, INK, 2))
    b.append(text(26, (top + bot) / 2, L["axis"], 15, INK, "middle", "600",
                  extra=f'transform="rotate(-90 26 {(top + bot) / 2})"'))
    # tissues: (lo, hi) in Pa
    rng = [(5e2, 5e3), (2e3, 7e3), (1e4, 1e5), (1e5, 1e7), (5e5, 2e7), (5e8, 2e9), (5e7, 1e9), (1e10, 2.5e10), (5e10, 1e11)]
    col = [POS] * 5 + [NEG] * 4
    xs = [150, 178, 150, 178, 206, 178, 150, 178, 150]
    labx = 248
    used = []
    for (e0, e1), c, x, name in zip(rng, col, xs, L["items"]):
        y0, y1 = Y(e1), Y(e0)
        b.append(f'<rect x="{x - 9}" y="{y0:.1f}" width="18" height="{y1 - y0:.1f}" rx="9" fill="{c}" fill-opacity="0.85"/>')
        ym = (y0 + y1) / 2
        yl = ym
        for u in used:
            if abs(yl - u) < 22:
                yl = u - 22
        used.append(yl)
        b.append(line(x + 11, ym, labx - 6, yl - 5, c, 1, 'stroke-dasharray="3 3"'))
        b.append(text(labx, yl, name, 15, INK))
    # reference materials (grey)
    refs = [(1e6, 1e7), (2e8, 1.2e9), (1.1e11, 1.1e11), (2.1e11, 2.1e11)]
    rx = 470
    for (e0, e1), name in zip(refs, L["ref"]):
        y0, y1 = Y(e1), Y(e0)
        if y1 - y0 < 4:
            b.append(f'<circle cx="{rx}" cy="{y0:.1f}" r="6" fill="{MUTED}"/>')
        else:
            b.append(f'<rect x="{rx - 6}" y="{y0:.1f}" width="12" height="{y1 - y0:.1f}" rx="6" fill="{MUTED}"/>')
        b.append(text(rx + 14, (y0 + y1) / 2 + 5, name, 13, MUTED))
    # legend
    lx, lg = 430, Y(5e4)
    b.append(f'<rect x="{lx - 10}" y="{lg - 22}" width="200" height="92" rx="10" fill="#ffffff" stroke="{GRID}"/>')
    b.append(f'<rect x="{lx}" y="{lg - 8}" width="14" height="14" rx="7" fill="{POS}"/>' + text(lx + 22, lg + 4, L["soft"], 14))
    b.append(f'<rect x="{lx}" y="{lg + 16}" width="14" height="14" rx="7" fill="{NEG}"/>' + text(lx + 22, lg + 28, L["stiff"], 14))
    b.append(f'<rect x="{lx}" y="{lg + 40}" width="14" height="14" rx="7" fill="{MUTED}"/>' + text(lx + 22, lg + 52, L["eng"], 13, MUTED))
    b.append(text(W - 20, bot - 8, L["note"], 12, MUTED, "end", italic=True))
    return svg(W, H, "".join(b), L["title"])


# ---------------------------------------------------------------------------
# 2-3. Tensile curves redrawn from published data (skin, tendon)
# ---------------------------------------------------------------------------
def axes(b, x0, y0, x1, y1, xticks, yticks, X, Y, xlab, ylab, fmt=lambda v: f"{v:g}", dec=","):
    for v in yticks:
        y = Y(v)
        b.append(line(x0, y, x1, y, GRID, 1))
        b.append(line(x0 - 5, y, x0, y, INK, 1.5))
        b.append(text(x0 - 9, y + 5, fmt(v).replace(".", dec), 13, INK, "end"))
    for v in xticks:
        x = X(v)
        b.append(line(x, y0, x, y0 + 5, INK, 1.5))
        b.append(text(x, y0 + 22, fmt(v).replace(".", dec), 13, INK, "middle"))
    b.append(arrow(x0, y0, x1 + 14, y0, INK, 2))
    b.append(arrow(x0, y0, x0, y1 - 14, INK, 2))
    b.append(xlab)
    b.append(ylab)


def skin(lang):
    dec = "," if lang == "fr" else "."
    L = {"fr": dict(x="étirement", y="contrainte nominale (MPa)", fail="rupture", toe="très souple…", stiff="… puis de plus en plus raide",
                    title="Peau : contrainte nominale en fonction de l'étirement, courbe en J jusqu'à la rupture"),
         "en": dict(x="stretch", y="nominal stress (MPa)", fail="failure", toe="very compliant…", stiff="… then stiffer and stiffer",
                    title="Skin: nominal stress versus stretch, J-shaped curve up to failure")}[lang]
    W, H = 600, 680
    x0, y0, x1, y1 = 90, 600, 560, 60
    X = lambda l: x0 + (l - 1.0) / (2.2 - 1.0) * (x1 - x0)
    Y = lambda s: y0 - s / 12 * (y0 - y1)
    b = []
    axes(b, x0, y0, x1, y1, [1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2], [0, 2, 4, 6, 8, 10, 12], X, Y,
         text((x0 + x1) / 2, y0 + 52, f'{L["x"]} <tspan font-family="{MATH}" font-style="italic">λ</tspan> = <tspan font-family="{MATH}" font-style="italic">ℓ</tspan>/<tspan font-family="{MATH}" font-style="italic">ℓ</tspan><tspan font-size="11" dy="4">0</tspan>', 16, INK, "middle", "600"),
         text(28, (y0 + y1) / 2, L["y"], 16, INK, "middle", "600", extra=f'transform="rotate(-90 28 {(y0 + y1) / 2})"'),
         fmt=lambda v: f"{v:.1f}" if isinstance(v, float) else f"{v}", dec=dec)
    # data read from Veronda & Westmann (1970), fig. 1 (psi converted to MPa)
    data = [(1.0, 0), (1.2, 0.03), (1.4, 0.12), (1.5, 0.22), (1.6, 0.4), (1.7, 0.7), (1.75, 0.95), (1.8, 1.35), (1.85, 2.0),
            (1.9, 3.2), (1.95, 5.2), (2.0, 8.1), (2.03, 11.7)]
    pts = pchip_pts(data, X, Y, log=True)
    b.append(f'<path d="{path_d(pts)}" fill="none" stroke="{POS}" stroke-width="4" stroke-linecap="round"/>')
    fx, fy = pts[-1]
    b.append(f'<path d="M{fx - 9},{fy - 9} L{fx + 9},{fy + 9} M{fx - 9},{fy + 9} L{fx + 9},{fy - 9}" stroke="{INK}" stroke-width="3"/>')
    b.append(text(fx - 16, fy + 6, L["fail"], 16, INK, "end", "700"))
    b.append(text(X(1.06), Y(1.2), L["toe"], 15, MUTED, italic=True))
    b.append(text(X(1.38), Y(5.6), L["stiff"], 15, MUTED, italic=True))
    return svg(W, H, "".join(b), L["title"])


def tendon(lang):
    dec = "," if lang == "fr" else "."
    L = {"fr": dict(x="déformation (%)", y="contrainte (MPa)", toe="pied de courbe", lin="zone linéaire", dam="endommagement",
                    title="Tendon : contrainte en fonction de la déformation, pied de courbe, zone linéaire, endommagement"),
         "en": dict(x="strain (%)", y="stress (MPa)", toe="toe region", lin="linear region", dam="damage",
                    title="Tendon: stress versus strain, toe region, linear region, damage")}[lang]
    W, H = 760, 480
    x0, y0, x1, y1 = 90, 400, 720, 50
    X = lambda e: x0 + e / 10 * (x1 - x0)
    Y = lambda s: y0 - s / 12 * (y0 - y1)
    b = []
    for (e0, e1, c, lab) in ((0, 3, "#f6efe0", L["toe"]), (3, 5, "#e8f1f9", L["lin"]), (5, 10, "#f8e8e4", L["dam"])):
        b.append(f'<rect x="{X(e0):.1f}" y="{y1:.1f}" width="{X(e1) - X(e0):.1f}" height="{y0 - y1:.1f}" fill="{c}"/>')
        b.append(text((X(e0) + X(e1)) / 2, y1 + 22, lab, 15, INK, "middle", "700"))
    axes(b, x0, y0, x1, y1, list(range(0, 11)), [0, 2, 4, 6, 8, 10, 12], X, Y,
         text((x0 + x1) / 2, y0 + 50, L["x"], 16, INK, "middle", "600"),
         text(28, (y0 + y1) / 2, L["y"], 16, INK, "middle", "600", extra=f'transform="rotate(-90 28 {(y0 + y1) / 2})"'), dec=dec)
    # data read from Abrahams (1967), fig. 1 (psi converted to MPa)
    data = [(0, 0), (1, 0.02), (1.5, 0.08), (2, 0.35), (2.5, 1.0), (3, 3.1), (3.5, 5.3), (4, 7.4), (4.5, 9.3), (5, 10.6),
            (5.5, 11.1), (6, 11.2), (7, 11.2), (7.5, 11.1), (8, 10.9), (9, 10.2), (10, 9.7)]
    pts = pchip_pts(data, X, Y, log=False)
    b.append(f'<path d="{path_d(pts)}" fill="none" stroke="{NEG}" stroke-width="4" stroke-linecap="round"/>')
    return svg(W, H, "".join(b), L["title"])



# ---------------------------------------------------------------------------
# 4. Construction of Mohr's circle (chapter 2), state of exercise 1
# ---------------------------------------------------------------------------
def mohr(lang):
    L = {"fr": dict(X="facette", Y="facette", C="centre", P="contraintes principales",
                    tm="cisaillement maximal", fac="facette tournée de θ", unit="(kPa)",
                    title="Construction du cercle de Mohr : points X et Y, diamètre, centre, contraintes principales, angle double"),
         "en": dict(X="facet", Y="facet", C="centre", P="principal stresses",
                    tm="maximum shear", fac="facet rotated by θ", unit="(kPa)",
                    title="Construction of Mohr's circle: points X and Y, diameter, centre, principal stresses, double angle")}[lang]
    sxx, syy, sxy = 30.0, 10.0, 10.0
    c, d = (sxx + syy) / 2, (sxx - syy) / 2
    R = math.hypot(d, sxy)
    W, H = 640, 580
    ox, oy, k = 70, 300, 12
    X = lambda s: ox + s * k
    Y = lambda t: oy - t * k
    YEL_, BLU_, RED_, GRN_, ORA_ = "#D99A00", NEG, POS, GREEN, "#E07B00"
    b = []
    # axes, ticks
    b.append(arrow(40, oy, 612, oy, INK, 2, 11) + arrow(ox, 540, ox, 34, INK, 2, 11))
    b.append(text(616, oy - 12, f'σ<tspan font-size="13" dy="5">n</tspan>', 22, INK, "end", italic=True, math=True))
    b.append(text(ox + 14, 46, "τ", 22, INK, italic=True, math=True))
    b.append(text(610, oy + 46, L["unit"], 13, MUTED, "end"))
    for v in (10, 20, 30, 40):
        b.append(line(X(v), oy - 5, X(v), oy + 5, INK, 1.5) + text(X(v), oy + 24, str(v), 13, INK, "middle"))
    for v in (-10, 10):
        b.append(line(ox - 5, Y(v), ox + 5, Y(v), INK, 1.5) + text(ox - 10, Y(v) + 5, str(v).replace("-", "−"), 13, INK, "end"))
    b.append(text(ox - 10, oy + 22, "0", 13, INK, "end"))
    cx, cy, r = X(c), oy, R * k
    px, py = X(sxx), Y(sxy)
    qx, qy = X(syy), Y(-sxy)
    # projections of X and Y
    dash = 'stroke-dasharray="5 5"'
    b.append(line(px, py, px, oy, YEL_, 1.4, dash) + line(px, py, ox, py, YEL_, 1.4, dash))
    b.append(line(qx, qy, qx, oy, BLU_, 1.4, dash) + line(qx, qy, ox, qy, BLU_, 1.4, dash))
    # circle, diameter, centre
    b.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    b.append(line(px, py, qx, qy, INK, 2))
    b.append(line(cx, cy, cx, cy - r, ORA_, 1.6, dash))
    # double angle 2θ_I from the σ axis to CX
    a0, a1 = 0.0, math.atan2(sxy, d)
    ar = 54
    b.append(f'<path d="M{cx + ar:.1f},{cy:.1f} A{ar},{ar} 0 0 0 {cx + ar * math.cos(a1):.1f},{cy - ar * math.sin(a1):.1f}" fill="none" stroke="{GRN_}" stroke-width="2.5"/>')
    b.append(text(cx + ar + 8, cy - 14, f'2θ<tspan font-size="12" dy="4">I</tspan>', 18, GRN_, "start", "700", italic=True, math=True))
    # facet rotated by θ = 30°: point rotated by 2θ = 60° the other way
    th = math.radians(30)
    aP = a1 - 2 * th
    Px, Py = cx + r * math.cos(aP), cy - r * math.sin(aP)
    rr = r + 34
    sA = (cx + rr * math.cos(a1 - 0.08), cy - rr * math.sin(a1 - 0.08))
    eA = (cx + rr * math.cos(aP + 0.1), cy - rr * math.sin(aP + 0.1))
    b.append(f'<path d="M{sA[0]:.1f},{sA[1]:.1f} A{rr:.1f},{rr:.1f} 0 0 1 {eA[0]:.1f},{eA[1]:.1f}" fill="none" stroke="{ORA_}" stroke-width="2.4"/>')
    tang = aP + 0.1 - math.pi / 2              # direction of travel (clockwise) at the end of the arc
    b.append(arrow(eA[0] - 10 * math.cos(tang), eA[1] + 10 * math.sin(tang), eA[0], eA[1], ORA_, 2.4, 11))
    am = (a1 + aP) / 2
    b.append(text(cx + (rr + 20) * math.cos(am), cy - (rr + 20) * math.sin(am) + 6, "2θ", 18, ORA_, "start", "700", italic=True, math=True))
    b.append(f'<circle cx="{Px:.1f}" cy="{Py:.1f}" r="6" fill="{ORA_}"/>')
    b.append(text(Px - 12, Py + 28, L["fac"], 14, ORA_, "end", italic=True))
    # points
    b.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="7" fill="{YEL_}"/>' + text(px + 10, py - 10, "X", 20, YEL_, "start", "700"))
    b.append(f'<circle cx="{qx:.1f}" cy="{qy:.1f}" r="7" fill="{BLU_}"/>' + text(qx - 12, qy + 22, "Y", 20, BLU_, "end", "700"))
    b.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="5.5" fill="{INK}"/>' + text(cx - 10, cy - 10, "C", 18, INK, "end", "700"))
    for sv, name in ((c + R, "I"), (c - R, "II")):
        b.append(f'<circle cx="{X(sv):.1f}" cy="{oy}" r="7" fill="{RED_}"/>')
        b.append(text(X(sv) + (8 if name == "I" else -10), oy + (26 if name == "I" else -12), f'σ<tspan font-size="12" dy="4">{name}</tspan>', 19, RED_, "start" if name == "I" else "end", "700", italic=True, math=True))
    b.append(f'<circle cx="{cx:.1f}" cy="{cy - r:.1f}" r="6" fill="{ORA_}"/>')
    b.append(text(cx + 12, cy - r - 10, f'τ<tspan font-size="12" dy="4">max</tspan><tspan dy="-4"> = R</tspan>', 18, ORA_, "start", "700", italic=True, math=True))
    b.append(text((cx + px) / 2 - 16, (cy + py) / 2 - 10, "R", 18, INK, "end", "700", italic=True, math=True))
    # legend
    lx, ly = 372, 486
    sep = " : " if lang == "fr" else ": "
    items = [(YEL_, f'X = (σ<tspan font-size="11" dy="4">xx</tspan><tspan dy="-4">, σ</tspan><tspan font-size="11" dy="4">xy</tspan><tspan dy="-4">){sep}{L["X"]}&#160;θ = 0°</tspan>'),
             (BLU_, f'Y = (σ<tspan font-size="11" dy="4">yy</tspan><tspan dy="-4">, −σ</tspan><tspan font-size="11" dy="4">xy</tspan><tspan dy="-4">){sep}{L["Y"]}&#160;θ = 90°</tspan>'),
             (INK, f'C = (c, 0), c = (σ<tspan font-size="11" dy="4">xx</tspan><tspan dy="-4"> + σ</tspan><tspan font-size="11" dy="4">yy</tspan><tspan dy="-4">)/2</tspan>'),
             (RED_, f'σ<tspan font-size="11" dy="4">I, II</tspan><tspan dy="-4"> = c ± R{sep}{L["P"]}</tspan>')]
    b.append(f'<rect x="{lx - 12}" y="{ly - 20}" width="{W - lx + 4}" height="102" rx="8" fill="#ffffff" fill-opacity="0.92" stroke="{GRID}"/>')
    for i, (col, s) in enumerate(items):
        b.append(f'<circle cx="{lx}" cy="{ly + i * 24 - 5}" r="5" fill="{col}"/>' + text(lx + 12, ly + i * 24, s, 13.5, INK))
    return svg(W, H, "".join(b), L["title"])


# ---------------------------------------------------------------------------
# 5. The three Mohr circles in 3D (chapter 2): a state with tension and compression
# ---------------------------------------------------------------------------
def brace(x0, y0, x1, y1, h, color, w=2.2, flip=False):
    """Curly brace from (x0, y0) to (x1, y1), h = depth; the tip points along the left normal (screen coordinates), or the opposite with flip."""
    L_ = math.hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / L_, (y1 - y0) / L_
    nx, ny = -uy, ux                                   # left normal (screen coordinates)
    if flip:
        nx, ny = -nx, -ny
    P = lambda a, b: f"{x0 + ux * a + nx * b:.1f},{y0 + uy * a + ny * b:.1f}"
    m = L_ / 2
    d = (f"M{P(0, 0)} Q{P(0, h)} {P(h, h)} L{P(m - h, h)} Q{P(m, h)} {P(m, 2 * h)} "
         f"Q{P(m, h)} {P(m + h, h)} L{P(L_ - h, h)} Q{P(L_, h)} {P(L_, 0)}")
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


def mohr3d(lang):
    L = {"fr": dict(zone="toutes les facettes", edge="sur un cercle : les facettes", edge2="contenant une direction principale",
                    comp="compression", trac="traction", shear="cisaillement", unit="(kPa)",
                    title="Les trois cercles de Mohr d'un état avec traction et compression : la zone des couples (contrainte normale, cisaillement) possibles, à l'intérieur du grand cercle et à l'extérieur des deux petits"),
         "en": dict(zone="all the facets", edge="on a circle: the facets", edge2="containing a principal direction",
                    comp="compression", trac="tension", shear="shear", unit="(kPa)",
                    title="The three Mohr circles of a state with tension and compression: the region of possible pairs (normal stress, shear), inside the large circle and outside the two small ones")}[lang]
    s1, s2, s3 = 25.0, -5.0, -20.0
    W, H = 860, 470
    k, oy = 12, 330
    ox = 60 + 20 * k                                   # sigma_n = 0
    X = lambda v: ox + v * k
    ORA_, YEL_ = "#E07B00", "#D99A00"
    rB, rM, rS = (s1 - s3) / 2 * k, (s1 - s2) / 2 * k, (s2 - s3) / 2 * k
    b = []
    zone = (f'M{X(s1):.1f},{oy} A{rB:.1f},{rB:.1f} 0 0 0 {X(s3):.1f},{oy} '
            f'A{rS:.1f},{rS:.1f} 0 0 1 {X(s2):.1f},{oy} A{rM:.1f},{rM:.1f} 0 0 1 {X(s1):.1f},{oy} Z')
    b.append(f'<path d="{zone}" fill="{YEL_}" fill-opacity="0.28" stroke="none"/>')
    # axes
    b.append(arrow(30, oy, 650, oy, INK, 2, 11) + arrow(ox, oy + 22, ox, 34, INK, 2, 11))
    b.append(text(652, oy - 14, 'σ<tspan font-size="13" dy="5">n</tspan>', 22, INK, "end", italic=True, math=True))
    b.append(text(ox - 42, 44, "τ", 22, INK, "end", italic=True, math=True) + text(ox - 10, 44, "≥ 0", 15, MUTED, "end"))
    b.append(text(ox - 6, oy - 8, "0", 13, MUTED, "end"))
    # the three half circles
    for (a, c_) in ((s3, s1), (s2, s1), (s3, s2)):
        r = (c_ - a) / 2 * k
        b.append(f'<path d="M{X(c_):.1f},{oy} A{r:.1f},{r:.1f} 0 0 0 {X(a):.1f},{oy}" fill="none" stroke="{INK}" stroke-width="2.4"/>')
    # principal stresses
    for v, lab in ((s3, "III"), (s2, "II"), (s1, "I")):
        b.append(f'<circle cx="{X(v):.1f}" cy="{oy}" r="5.5" fill="{POS}"/>')
        b.append(text(X(v), oy + 26, f'σ<tspan font-size="13" dy="5">{lab}</tspan>', 19, POS, "middle", italic=True, math=True))
    # tau_max
    cB = X((s1 + s3) / 2)
    b.append(line(cB, oy, cB, oy - rB, ORA_, 1.4, 'stroke-dasharray="5 4"') + f'<circle cx="{cB:.1f}" cy="{oy - rB:.1f}" r="6" fill="{ORA_}"/>')
    b.append(text(cB + 10, oy - rB - 8, 'τ<tspan font-size="12" dy="4">max</tspan><tspan dy="-4"> = ½ (σ</tspan><tspan font-size="12" dy="4">I</tspan><tspan dy="-4"> − σ</tspan><tspan font-size="12" dy="4">III</tspan><tspan dy="-4">)</tspan>',
                  17, ORA_, "start", "700", italic=True, math=True))
    # braces: compression / tension below the axis, shear on the right
    yb = oy + 42
    b.append(brace(X(s3), yb, ox - 6, yb, 9, GREEN) + text((X(s3) + ox - 6) / 2, yb + 44, L["comp"], 17, GREEN, "middle", "700") +
             text((X(s3) + ox - 6) / 2, yb + 64, 'σ<tspan font-size="11" dy="4">n</tspan><tspan dy="-4"> &lt; 0</tspan>', 15, GREEN, "middle", italic=True, math=True))
    b.append(brace(ox + 6, yb, X(s1), yb, 9, GREEN) + text((ox + 6 + X(s1)) / 2, yb + 44, L["trac"], 17, GREEN, "middle", "700") +
             text((ox + 6 + X(s1)) / 2, yb + 64, 'σ<tspan font-size="11" dy="4">n</tspan><tspan dy="-4"> &gt; 0</tspan>', 15, GREEN, "middle", italic=True, math=True))
    xs = X(s1) + 90
    b.append(brace(xs, oy - rB, xs, oy - 4, 9, GREEN, flip=True) + text(xs + 30, oy - rB / 2 + 6, L["shear"], 17, GREEN, "start", "700"))
    # legend
    lx, ly = 560, 420
    b.append(f'<rect x="{lx - 12}" y="{ly - 22}" width="300" height="58" rx="8" fill="#ffffff" fill-opacity="0.94" stroke="{GRID}"/>')
    b.append(f'<rect x="{lx}" y="{ly - 12}" width="16" height="12" fill="{YEL_}" fill-opacity="0.35"/>' + text(lx + 24, ly - 1, L["zone"], 13, INK))
    b.append(line(lx, ly + 16, lx + 16, ly + 16, INK, 2.4) + text(lx + 24, ly + 13, L["edge"], 12, INK) + text(lx + 24, ly + 27, L["edge2"], 12, INK))
    return svg(W, H, "".join(b), L["title"])

if __name__ == "__main__":
    save("echelle-raideur", stiffness("fr"), stiffness("en"))
    save("courbe-peau", skin("fr"), skin("en"))
    save("courbe-tendon", tendon("fr"), tendon("en"))
    # chapter 2 figure, one folder up (images/)
    save(os.path.join("..", "mohr-construction"), mohr("fr"), mohr("en"))
    save(os.path.join("..", "mohr-3d"), mohr3d("fr"), mohr3d("en"))
    print("ok", OUT)
