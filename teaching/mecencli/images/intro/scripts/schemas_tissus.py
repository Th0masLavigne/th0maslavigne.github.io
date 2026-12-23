"""Schematic figures of the MECENCLI introduction, second part (anatomy, microstructure). See schemas.py."""
import math, random, sys
import numpy as np
from schemas import (svg, text, line, arrow, path_d, smooth_d, save, OUT,
                 INK, MUTED, GRID, POS, NEG, SHEAR, YEL, GREEN, TISSUE, TISSUE_D, BLOOD, MATH)

T = lambda lang, fr, en: fr if lang == "fr" else en


def grad_defs(gid, c_edge, c_mid, vertical=False):
    xy = 'x1="0" y1="0" x2="0" y2="1"' if vertical else 'x1="0" y1="0" x2="1" y2="0"'
    return (f'<linearGradient id="{gid}" {xy}><stop offset="0" stop-color="{c_edge}"/>'
            f'<stop offset="0.45" stop-color="{c_mid}"/><stop offset="1" stop-color="{c_edge}"/></linearGradient>')


# ---------------------------------------------------------------------------
# A. Normal aorta and abdominal aortic aneurysm
# ---------------------------------------------------------------------------
def aorta(lang):
    W, H = 600, 440
    b = ['<defs>' + grad_defs("ga", "#9e2a22", "#e57368") + grad_defs("gb", "#9e2a22", "#e57368") + '</defs>']

    def vessel(cx, bulge):
        r, top, bif = 18, 20, 300
        ys = np.linspace(top, bif - 10, 60)
        def rad(y):
            if not bulge:
                return r
            return r + 42 * math.exp(-((y - 200) / 44) ** 2)
        left = [(cx - rad(y), y) for y in ys]
        right = [(cx + rad(y), y) for y in ys[::-1]]
        # iliac arteries
        il = [(cx - 22, bif + 6), (cx - 36, bif + 34), (cx - 78, 410), (cx - 56, 410), (cx - 14, bif + 38), (cx, bif + 22)]
        ir = [(cx + 14, bif + 38), (cx + 56, 410), (cx + 78, 410), (cx + 36, bif + 34), (cx + 22, bif + 6)]
        pts = left + il + ir + right
        # renal arteries (behind)
        out = []
        for s in (-1, 1):
            out.append(f'<path d="M{cx + s * 10},{112} Q{cx + s * 50},{108} {cx + s * 78},{124} L{cx + s * 76},{136} '
                       f'Q{cx + s * 48},{122} {cx + s * 10},{128} Z" fill="#b8453b"/>')
        out.append(f'<path d="{smooth_d(pts, close=True)}" fill="url(#{"gb" if bulge else "ga"})" stroke="#7d1f19" stroke-width="2"/>')
        # diameter marker
        y = 200
        d = rad(y)
        out.append(arrow(cx, y, cx - d + 3, y, "#ffffff", 2, 8) + arrow(cx, y, cx + d - 3, y, "#ffffff", 2, 8))
        out.append(text(cx, y - 8, "D", 18, "#ffffff", "middle", italic=True, math=True))
        return "".join(out)

    b.append(vessel(150, False))
    b.append(vessel(440, True))
    b.append(text(150, 432, T(lang, "aorte normale, D ≈ 2 cm", "normal aorta, D ≈ 2 cm"), 15, INK, "middle", "600"))
    b.append(text(440, 432, T(lang, "anévrisme, D > 3 cm", "aneurysm, D > 3 cm"), 15, INK, "middle", "600"))
    b.append(text(232, 128, T(lang, "artères rénales", "renal arteries"), 12, MUTED, "start"))
    return svg(W, H, "".join(b), T(lang, "Aorte abdominale normale et anévrisme de l'aorte abdominale",
                                       "Normal abdominal aorta and abdominal aortic aneurysm"))


# ---------------------------------------------------------------------------
# B. Finite element mesh of an aneurysm wall, coloured by the hoop stress
# ---------------------------------------------------------------------------
def cmap(t):
    stops = [(0, (44, 123, 182)), (0.25, (171, 217, 233)), (0.5, (255, 255, 191)), (0.75, (253, 174, 97)), (1, (215, 25, 28))]
    t = min(1, max(0, t))
    for (a, ca), (b_, cb) in zip(stops, stops[1:]):
        if t <= b_:
            u = (t - a) / (b_ - a)
            return "#%02x%02x%02x" % tuple(int(ca[i] + u * (cb[i] - ca[i])) for i in range(3))
    return "#d7191c"


def mesh(lang):
    W, H = 640, 380
    x0, x1, yc = 40, 540, 190
    r0, rmax, h0 = 52, 125, 16
    nx, nt = 44, 3
    rad = lambda x: r0 + (rmax - r0) * math.exp(-((x - 290) / 95) ** 2)
    thk = lambda x: h0 * (r0 / rad(x)) ** 0.6
    sig = lambda x: rad(x) / thk(x)
    smin, smax = sig(x0), sig(290)
    b = []
    xs = np.linspace(x0, x1, nx + 1)
    for side in (-1, 1):
        for i in range(nx):
            for j in range(nt):
                def P(ii, jj):
                    x = xs[ii]
                    r = rad(x) + thk(x) * jj / nt
                    return (x, yc + side * r)
                a, bb, c, d = P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)
                xm = (xs[i] + xs[i + 1]) / 2
                col = cmap((sig(xm) - smin) / (smax - smin) * (0.92 + 0.08 * j / nt))
                for tri in ((a, bb, c), (a, c, d)):
                    b.append(f'<path d="{path_d(tri, True)}" fill="{col}" stroke="#ffffff" stroke-width="0.6" stroke-opacity="0.8"/>')
    # lumen: pressure arrows
    for x in (120, 210, 290, 370, 460):
        r = rad(x)
        for side in (-1, 1):
            b.append(arrow(x, yc + side * (r * 0.35), x, yc + side * (r - 6), "#5b6b8c", 1.6, 7))
    b.append(text(290, yc + 6, "p", 22, "#5b6b8c", "middle", italic=True, math=True))
    # colour bar
    cx, cy0, cy1 = 585, 70, 310
    for k in range(60):
        y = cy1 - (k + 1) * (cy1 - cy0) / 60
        b.append(f'<rect x="{cx}" y="{y:.1f}" width="18" height="{(cy1 - cy0) / 60 + 0.6:.1f}" fill="{cmap(k / 59)}"/>')
    b.append(f'<rect x="{cx}" y="{cy0}" width="18" height="{cy1 - cy0}" fill="none" stroke="{INK}" stroke-width="1"/>')
    b.append(text(cx + 9, cy0 - 14, f'σ<tspan font-size="13" dy="5">θθ</tspan>', 20, INK, "middle", italic=True, math=True))
    b.append(text(cx + 26, cy0 + 12, "+", 18, INK))
    b.append(text(cx + 26, cy1, "−", 18, INK))
    return svg(W, H, "".join(b), T(lang, "Simulation numérique : maillage de la paroi d'un anévrisme, coloré selon la contrainte circonférentielle",
                                       "Numerical simulation: mesh of an aneurysm wall, coloured by the hoop stress"))


# ---------------------------------------------------------------------------
# C. Long bone in bending: the fracture starts on the tension side
# ---------------------------------------------------------------------------
def fracture(lang):
    W, H = 640, 330
    b = ['<defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1">'
         f'<stop offset="0" stop-color="{NEG}"/><stop offset="0.5" stop-color="#ffffff"/><stop offset="1" stop-color="{POS}"/>'
         '</linearGradient><clipPath id="cb"><path id="bone" d="M95,150 C60,105 20,140 40,170 C20,205 65,230 95,190 L545,190 '
         'C575,230 620,205 600,170 C620,140 580,105 545,150 Z"/></clipPath></defs>']
    b.append('<g clip-path="url(#cb)"><rect x="0" y="100" width="640" height="140" fill="#efe6d2"/>'
             '<rect x="95" y="150" width="450" height="40" fill="url(#gs)" fill-opacity="0.9"/></g>')
    b.append(f'<use href="#bone" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    # crack from the bottom, at mid-span
    b.append(f'<path d="M320,190 L314,182 L323,175 L315,167 L321,161" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>')
    # supports and load
    for x in (110, 530):
        b.append(f'<path d="M{x},{196} l-16,26 l32,0 Z" fill="#ffffff" stroke="{INK}" stroke-width="2"/>')
        b.append(f'<rect x="{x - 26}" y="224" width="52" height="8" fill="{MUTED}"/>')
    b.append(arrow(320, 40, 320, 144, "#0F8B6E", 4, 16))
    b.append(text(334, 78, "F", 24, "#0F8B6E", italic=True, math=True))
    b.append(text(200, 140, T(lang, "compression", "compression"), 16, NEG, "middle", "700"))
    b.append(text(200, 214, T(lang, "traction", "tension"), 16, POS, "middle", "700"))
    # reactions of the supports: F/2 each (equilibrium of the bone)
    for x in (110, 530):
        b.append(arrow(x, 286, x, 236, "#0F8B6E", 3, 12))
        b.append(text(x + 12, 272, "F/2", 18, "#0F8B6E", "start", italic=True, math=True))
    b.append(text(330, 312, T(lang, "la fissure démarre côté tendu", "the crack starts on the tension side"), 15, INK, "start", italic=True))
    b.append(line(325, 196, 340, 296, INK, 1, 'stroke-dasharray="3 3"'))
    return svg(W, H, "".join(b), T(lang, "Os long en flexion : la force F au milieu est équilibrée par les réactions F/2 des deux appuis ; compression en haut, traction en bas, la fissure démarre côté tendu",
                                       "Long bone in bending: the force F at mid-span is balanced by the reactions F/2 of the two supports; compression at the top, tension at the bottom, the crack starts on the tension side"))


# ---------------------------------------------------------------------------
# D. Tissue engineering: cells on an aligned scaffold, cyclic stretch
# ---------------------------------------------------------------------------
def scaffold(lang):
    W, H = 420, 290
    rnd = random.Random(3)
    b = []
    b.append(f'<rect x="20" y="70" width="34" height="150" fill="{MUTED}"/><rect x="366" y="70" width="34" height="150" fill="{MUTED}"/>')
    for k in range(13):
        y = 80 + k * 10.5
        wob = [(54 + i * 10, y + 1.5 * math.sin(i * 0.9 + k)) for i in range(32)]
        b.append(f'<path d="{smooth_d(wob)}" fill="none" stroke="#c9b9a6" stroke-width="2.2"/>')
    for k in range(16):
        cx, cy = rnd.uniform(80, 340), rnd.uniform(88, 205)
        b.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rnd.uniform(16, 24):.1f}" ry="5.5" fill="#e8a2a2" stroke="#b05a5a" stroke-width="1"/>'
                 f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="4" ry="2.6" fill="#5b4b9a"/>')
    b.append(arrow(60, 40, 18, 40, GREEN, 3, 11) + arrow(360, 40, 402, 40, GREEN, 3, 11))
    b.append(text(210, 45, T(lang, "étirement cyclique", "cyclic stretch"), 15, GREEN, "middle", "700"))
    wave = [(170 + i * 2, 262 + 8 * math.sin(i / 4)) for i in range(41)]
    b.append(f'<path d="{path_d(wave)}" fill="none" stroke="{GREEN}" stroke-width="2"/>')
    return svg(W, H, "".join(b), T(lang, "Ingénierie tissulaire : des cellules sur un support fibreux, étirées en bioréacteur",
                                       "Tissue engineering: cells on a fibrous scaffold, stretched in a bioreactor"))


# ---------------------------------------------------------------------------
# E. Collagen fibres at rest: wavy, in all directions / crimped bundles
# ---------------------------------------------------------------------------
def wavy(x0, y0, ang, length, amp, wl, phase, n=60):
    ca, sa = math.cos(ang), math.sin(ang)
    pts = []
    for i in range(n + 1):
        s = length * i / n
        w = amp * math.sin(2 * math.pi * s / wl + phase)
        pts.append((x0 + s * ca - w * sa, y0 + s * sa + w * ca))
    return pts


def collagen_rest(lang):
    W = H = 500
    rnd = random.Random(11)
    b = [f'<clipPath id="cc"><rect width="{W}" height="{H}" rx="18"/></clipPath><g clip-path="url(#cc)">'
         f'<rect width="{W}" height="{H}" fill="#2a2730"/>']
    for k in range(46):
        ang = rnd.uniform(0, math.pi)
        cx, cy = rnd.uniform(-50, W + 50), rnd.uniform(-50, H + 50)
        L = 700
        x0, y0 = cx - L / 2 * math.cos(ang), cy - L / 2 * math.sin(ang)
        pts = wavy(x0, y0, ang, L, rnd.uniform(5, 11), rnd.uniform(40, 70), rnd.uniform(0, 6), 56)
        wdt = rnd.uniform(5, 9)
        b.append(f'<path d="{smooth_d(pts)}" fill="none" stroke="#1b1920" stroke-width="{wdt + 3:.1f}" stroke-linecap="round"/>')
        b.append(f'<path d="{smooth_d(pts)}" fill="none" stroke="#e9e4dc" stroke-opacity="{rnd.uniform(0.55, 0.95):.2f}" stroke-width="{wdt:.1f}" stroke-linecap="round"/>')
    b.append('</g>')
    return svg(W, H, "".join(b), T(lang, "Fibres de collagène de la peau au repos : ondulées, dans toutes les directions (schéma)",
                                       "Collagen fibres of skin at rest: wavy, in all directions (schematic)"))


def collagen_bundle(lang):
    W = H = 500
    b = [f'<clipPath id="cd"><rect width="{W}" height="{H}" rx="18"/></clipPath><g clip-path="url(#cd)">'
         f'<rect width="{W}" height="{H}" fill="#2a2730"/>']
    for (cx, cy, ang, n, sp, amp, wl) in ((250, 250, -0.55, 30, 6.5, 7, 46), (130, 420, 0.35, 14, 6, 6, 40), (400, 90, 0.9, 12, 6, 6, 42)):
        for k in range(n):
            off = (k - n / 2) * sp
            x0 = cx - 400 * math.cos(ang) - off * math.sin(ang)
            y0 = cy - 400 * math.sin(ang) + off * math.cos(ang)
            pts = wavy(x0, y0, ang, 800, amp, wl, 0.0, 70)
            b.append(f'<path d="{smooth_d(pts)}" fill="none" stroke="#1b1920" stroke-width="5.5"/>')
            b.append(f'<path d="{smooth_d(pts)}" fill="none" stroke="#e9e4dc" stroke-opacity="{0.6 + 0.35 * ((k * 7) % 5) / 4:.2f}" stroke-width="3.4"/>')
    b.append('</g>')
    return svg(W, H, "".join(b), T(lang, "Faisceaux de fibrilles de collagène ondulées (schéma)",
                                       "Bundles of crimped collagen fibrils (schematic)"))


# ---------------------------------------------------------------------------
# F. Remodelling: cells realign the fibres along the load
# ---------------------------------------------------------------------------
def remodelling(lang):
    W, H = 680, 350
    rnd = random.Random(5)
    b = []
    for (ox, aligned) in ((20, False), (370, True)):
        b.append(f'<clipPath id="cp{ox}"><rect x="{ox}" y="60" width="270" height="220" rx="16"/></clipPath>')
        b.append(f'<rect x="{ox}" y="60" width="270" height="220" rx="16" fill="#fbf7f2" stroke="{GRID}" stroke-width="2"/>')
        b.append(f'<g clip-path="url(#cp{ox})">')
        for k in range(26):
            ang = rnd.uniform(-0.12, 0.12) if aligned else rnd.uniform(0, math.pi)
            cx, cy = ox + rnd.uniform(25, 245), 60 + rnd.uniform(25, 195)
            L = rnd.uniform(70, 120) if aligned else rnd.uniform(50, 90)
            pts = wavy(cx - L / 2 * math.cos(ang), cy - L / 2 * math.sin(ang), ang, L, 1.2 if aligned else 4, 30, rnd.uniform(0, 6), 30)
            b.append(f'<path d="{smooth_d(pts)}" fill="none" stroke="#b9876f" stroke-width="{4 if aligned else 3}" stroke-linecap="round" stroke-opacity="0.85"/>')
        for k in range(4):
            cx, cy = ox + 50 + k * 58 + rnd.uniform(-8, 8), 60 + rnd.uniform(50, 170)
            rx, ry = (24, 8) if aligned else (12, 11)
            b.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx}" ry="{ry}" fill="#e8a2a2" stroke="#b05a5a" stroke-width="1.4"/>'
                     f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx * 0.35:.1f}" ry="{ry * 0.45:.1f}" fill="#5b4b9a"/>')
        b.append('</g>')
    b.append(arrow(300, 170, 362, 170, INK, 3, 12))
    b.append(arrow(372, 300, 334, 300, GREEN, 3, 11) + arrow(636, 300, 674, 300, GREEN, 3, 11))
    b.append(text(155, 40, T(lang, "au repos", "at rest"), 16, INK, "middle", "700"))
    b.append(text(505, 40, T(lang, "sous charge, des semaines plus tard", "under load, weeks later"), 16, INK, "middle", "700"))
    b.append(text(505, 330, T(lang, "les cellules alignent les fibres avec l'effort", "the cells align the fibres with the load"), 13, GREEN, "middle", italic=True))
    return svg(W, H, "".join(b), T(lang, "Remodelage : sous charge, les cellules réorganisent les fibres de collagène (schéma)",
                                       "Remodelling: under load, the cells reorganise the collagen fibres (schematic)"))


# ---------------------------------------------------------------------------
# G. Cortical bone porosity, young and old (redrawn after Zebaze et al., 2010)
# ---------------------------------------------------------------------------
def bone_pores(lang):
    W, H = 700, 560
    rnd = random.Random(2)
    BONE = "#e9e1cf"
    b = [f'<rect width="{W}" height="{H}" fill="#1e2230"/>']

    def section(cx, cy, Ro, Ri, npore, rmin, rmax, inner_trab):
        out = []
        # outer contour (slightly irregular)
        n = 90
        outer = [(cx + Ro[0] * (1 + 0.03 * math.sin(3 * t + 1)) * math.cos(t), cy + Ro[1] * (1 + 0.03 * math.sin(2 * t)) * math.sin(t))
                 for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        inner = [(cx + Ri[0] * (1 + 0.05 * math.sin(4 * t)) * math.cos(t), cy + Ri[1] * (1 + 0.05 * math.cos(3 * t)) * math.sin(t))
                 for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        out.append(f'<path d="{smooth_d(outer, True)} {smooth_d(inner[::-1], True)}" fill="{BONE}" fill-rule="evenodd"/>')
        if inner_trab:
            # trabecularised inner cortex: struts left in the marrow cavity
            for k in range(70):
                t = rnd.uniform(0, 2 * math.pi)
                rr = rnd.uniform(0.82, 1.0)
                x, y = cx + Ri[0] * rr * math.cos(t), cy + Ri[1] * rr * math.sin(t)
                ang = t + rnd.uniform(-1.2, 1.2)
                L = rnd.uniform(10, 26)
                out.append(line(x, y, x + L * math.cos(ang), y + L * math.sin(ang), BONE, rnd.uniform(2, 4), 'stroke-linecap="round"'))
        placed = 0
        tries = 0
        while placed < npore and tries < 5000:
            tries += 1
            t = rnd.uniform(0, 2 * math.pi)
            f = rnd.uniform(0.05, 0.95) ** (0.6 if inner_trab else 1.0)
            Rx = Ri[0] + (Ro[0] - Ri[0]) * f
            Ry = Ri[1] + (Ro[1] - Ri[1]) * f
            x, y = cx + Rx * math.cos(t), cy + Ry * math.sin(t)
            r = rmin + (rmax - rmin) * (1 - f) * rnd.random() if inner_trab else rnd.uniform(rmin, rmax)
            if f * (Ro[0] - Ri[0]) < r + 3 or (1 - f) * (Ro[0] - Ri[0]) < r + 3:
                continue
            out.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{r:.1f}" ry="{r * rnd.uniform(0.6, 1):.1f}" fill="#1e2230" '
                       f'transform="rotate({math.degrees(t) + 90:.0f} {x:.1f} {y:.1f})"/>')
            placed += 1
        return "".join(out)

    b.append(section(180, 270, (150, 160), (72, 82), 45, 1.5, 3.2, False))
    b.append(section(520, 270, (150, 160), (104, 112), 110, 2, 8.5, True))
    b.append(text(180, 470, T(lang, "adulte jeune", "young adult"), 17, "#ffffff", "middle", "700"))
    b.append(text(520, 470, T(lang, "âgé", "elderly"), 17, "#ffffff", "middle", "700"))
    b.append(text(350, 520, T(lang, "les pores de la corticale s'agrandissent et se multiplient avec l'âge",
                              "the pores of the cortex grow larger and more numerous with age"), 14, "#c9cfdd", "middle", italic=True))
    b.append(line(60, 40, 120, 40, "#ffffff", 4) + text(90, 30, "5 mm", 13, "#ffffff", "middle"))
    return svg(W, H, "".join(b), T(lang, "Coupes d'os cortical : les pores s'agrandissent avec l'âge (schéma d'après Zebaze et al., 2010)",
                                       "Cross-sections of cortical bone: the pores enlarge with age (schematic after Zebaze et al., 2010)"))


# ---------------------------------------------------------------------------
# H. Myocardium in cross-section: cells grouped in bundles
# ---------------------------------------------------------------------------
def heart_bundles(lang):
    from scipy.spatial import Voronoi
    W, H = 700, 305
    rnd = np.random.default_rng(4)
    pts = []
    sp = 17
    for j in range(-3, int(H / (sp * 0.87)) + 4):
        for i in range(-2, int(W / sp) + 3):
            pts.append((i * sp + (j % 2) * sp / 2 + rnd.uniform(-4, 4), j * sp * 0.87 + rnd.uniform(-4, 4)))
    pts = np.array(pts)
    centers = np.array([(90, 80), (250, 60), (420, 90), (600, 70), (120, 230), (300, 220), (480, 240), (640, 230), (360, 140)])
    lab = np.argmin(((pts[:, None, :] - centers[None]) ** 2).sum(-1) + rnd.uniform(0, 900, (len(pts), len(centers))), axis=1)
    vor = Voronoi(pts)
    b = [f'<clipPath id="ch"><rect width="{W}" height="{H}" rx="14"/></clipPath><g clip-path="url(#ch)">'
         f'<rect width="{W}" height="{H}" fill="#e7d3d0"/>']
    shades = ["#f1c9c6", "#ecbdb9", "#f4d3cf", "#efc4c0"]
    for k, reg in enumerate(vor.point_region):
        R = vor.regions[reg]
        if not R or -1 in R:
            continue
        poly = vor.vertices[R]
        poly = 0.86 * poly + 0.14 * pts[k]           # shrink: gap = endomysium
        b.append(f'<path d="{path_d(poly.tolist(), True)}" fill="{shades[k % 4]}" stroke="#b77a74" stroke-width="0.8"/>')
    # perimysium between bundles
    for (p, q), rv in zip(vor.ridge_points, vor.ridge_vertices):
        if -1 in rv or lab[p] == lab[q]:
            continue
        v0, v1 = vor.vertices[rv[0]], vor.vertices[rv[1]]
        b.append(line(v0[0], v0[1], v1[0], v1[1], "#7b5f73", 4.5, 'stroke-linecap="round"'))
    # highlight one bundle and one cell
    sel = np.where(lab == 8)[0]
    hull = pts[sel]
    from scipy.spatial import ConvexHull
    hh = ConvexHull(hull)
    poly = hull[hh.vertices]
    c = poly.mean(0)
    poly = c + 1.08 * (poly - c)
    b.append(f'<path d="{smooth_d(poly.tolist(), True)}" fill="none" stroke="{NEG}" stroke-width="4"/>')
    k0 = sel[np.argmin(((pts[sel] - c) ** 2).sum(1))]
    R = vor.regions[vor.point_region[k0]]
    b.append(f'<path d="{path_d(vor.vertices[R].tolist(), True)}" fill="none" stroke="{POS}" stroke-width="3.5"/>')
    b.append('</g>')
    b.append(f'<rect x="{W - 190}" y="{H - 38}" width="176" height="28" rx="6" fill="#ffffff" fill-opacity="0.9"/>')
    b.append(line(W - 178, H - 24, W - 86, H - 24, INK, 4) + text(W - 78, H - 19, "100 µm", 13, INK, "start", "600"))
    top = poly[:, 1].min()
    b.append(f'<rect x="{c[0] - 60:.0f}" y="{top - 34:.0f}" width="120" height="24" rx="6" fill="#ffffff" fill-opacity="0.9"/>')
    b.append(text(int(c[0]), int(top) - 16, T(lang, "un faisceau", "a bundle"), 15, NEG, "middle", "700"))
    return svg(W, H, "".join(b), T(lang, "Myocarde en coupe transversale : des cellules regroupées en faisceaux (schéma)",
                                       "Myocardium in cross-section: cells grouped in bundles (schematic)"))


# ---------------------------------------------------------------------------
# I. Cardiomyocytes in longitudinal view, with intercalated discs
# ---------------------------------------------------------------------------
def cardiomyocytes(lang):
    W, H = 560, 620
    rnd = random.Random(8)
    b = [f'<rect width="{W}" height="{H}" fill="#f6eceb"/>']
    rowh, y = 46, 40
    ids = []
    for r in range(11):
        x = -rnd.uniform(0, 120)
        while x < W:
            L = rnd.uniform(130, 190)
            h = rowh - 8
            cell = f'<rect x="{x + 3:.1f}" y="{y:.1f}" width="{L - 6:.1f}" height="{h}" rx="12" fill="#efc3c1" stroke="#a5524f" stroke-width="1.3"/>'
            b.append(cell)
            for s in np.arange(x + 10, x + L - 8, 6.0):
                b.append(line(s, y + 4, s, y + h - 4, "#a5524f", 1, 'stroke-opacity="0.45"'))
            b.append(f'<ellipse cx="{x + L / 2:.1f}" cy="{y + h / 2:.1f}" rx="13" ry="7" fill="#6a5aa8" fill-opacity="0.85"/>')
            xe = x + L
            if 10 < xe < W - 10:
                ids.append((xe, y, h))
                b.append(f'<path d="M{xe - 3:.1f},{y + 2:.1f} l0,{h / 3:.1f} l6,0 l0,{h / 3:.1f} l-6,0 l0,{h / 3 - 4:.1f}" fill="none" stroke="#5a2a5f" stroke-width="3.2"/>')
            x = xe
        y += rowh + 6
    # labels: one intercalated disc, one cell width
    xe, yy, h = sorted(ids, key=lambda t: abs(t[0] - 330) + abs(t[1] - 250))[0]
    b.append(f'<rect x="300" y="{yy - 52:.1f}" width="250" height="30" rx="8" fill="#ffffff" fill-opacity="0.92"/>')
    b.append(text(310, yy - 31, T(lang, "disque intercalaire", "intercalated disc"), 15, "#5a2a5f", "start", "700"))
    b.append(arrow(330, yy - 22, xe + 1, yy + 6, "#5a2a5f", 2.2, 9))
    b.append(f'<rect x="8" y="{H - 44}" width="340" height="34" rx="8" fill="#ffffff" fill-opacity="0.94"/>')
    b.append(text(18, H - 21, T(lang, "cellules : Ø 10–20 µm, longueur ≈ 100 µm", "cells: Ø 10–20 µm, length ≈ 100 µm"), 14, INK, "start", "600"))
    return svg(W, H, "".join(b), T(lang, "Cardiomyocytes en vue longitudinale, reliés par des disques intercalaires (schéma)",
                                       "Cardiomyocytes in longitudinal view, joined by intercalated discs (schematic)"))


# ---------------------------------------------------------------------------
# J. Lung in cross-section: bronchi and vessels are holes, i.e. boundaries
# ---------------------------------------------------------------------------
def lung(lang):
    W, H = 640, 470
    rnd = random.Random(21)
    b = []
    n = 26
    blob = []
    for k in range(n):
        t = 2 * math.pi * k / n
        r = 1 + 0.08 * math.sin(3 * t + 0.5) + 0.05 * math.sin(5 * t) + rnd.uniform(-0.03, 0.03)
        blob.append((310 + 255 * r * math.cos(t), 230 + 190 * r * math.sin(t) * (0.9 if math.sin(t) < 0 else 1)))
    b.append(f'<clipPath id="cl"><path d="{smooth_d(blob, True)}"/></clipPath>')
    b.append(f'<path d="{smooth_d(blob, True)}" fill="#d98a8a" stroke="#a5524f" stroke-width="3"/>')
    b.append('<g clip-path="url(#cl)">')
    for k in range(900):
        x, y = rnd.uniform(40, 590), rnd.uniform(20, 450)
        b.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rnd.uniform(1.5, 3.5):.1f}" fill="#f3c9c6" fill-opacity="0.55"/>')
    b.append('</g>')
    holes = [(270, 200, 34, "b"), (330, 190, 24, "v"), (215, 255, 16, "b"), (250, 150, 11, "v"), (400, 260, 14, "b"),
             (430, 175, 9, "v"), (160, 180, 8, "v"), (330, 300, 10, "b")]
    for (x, y, r, kind) in holes:
        if kind == "b":
            b.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#f4e6df" stroke="#c49a8a" stroke-width="2"/>'
                     f'<circle cx="{x}" cy="{y}" r="{r * 0.68:.1f}" fill="#ffffff" stroke="#c49a8a" stroke-width="1.5"/>')
        else:
            b.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffffff" stroke="#8e2b26" stroke-width="{2 + r / 10:.1f}"/>')
    b.append(line(270, 166, 250, 70, INK, 1.4) + text(250, 60, T(lang, "bronche", "bronchus"), 15, INK, "middle", "700"))
    b.append(line(345, 172, 390, 70, INK, 1.4) + text(390, 60, T(lang, "vaisseau", "vessel"), 15, INK, "middle", "700"))
    b.append(line(40, 448, 140, 448, INK, 4) + text(90, 440, "1 cm", 13, INK, "middle"))
    b.append(text(600, 450, T(lang, "trous visibles → bords", "visible holes → boundaries"), 14, NEG, "end", "700", italic=True))
    return svg(W, H, "".join(b), T(lang, "Poumon en coupe : bronches et vaisseaux sont des trous visibles, donc des bords (schéma)",
                                       "Lung in cross-section: bronchi and vessels are visible holes, hence boundaries (schematic)"))


# ---------------------------------------------------------------------------
# K. The body: stiff tissues (blue) and soft tissues (red), for the slides
# ---------------------------------------------------------------------------
def body(lang):
    W, H = 480, 650
    dx = 10                                   # the body is drawn around x = 230, shifted by dx
    SKIN, SKIN_D = "#f7ddd2", "#c98a77"
    BONE = NEG
    SOFT, SOFT_D, VESSEL = "#f0a2a0", "#b9534f", "#d0453b"
    P = lambda pts: [(x + dx, y) for x, y in pts]
    torso = P([(230, 136), (285, 141), (314, 158), (302, 205), (287, 262), (283, 320), (295, 372), (277, 398), (230, 405),
               (183, 398), (165, 372), (177, 320), (173, 262), (158, 205), (146, 158), (175, 141)])
    limbs = [((156, 165), (126, 300), 34), ((126, 300), (110, 420), 28), ((304, 165), (334, 300), 34), ((334, 300), (350, 420), 28),
             ((201, 385), (193, 505), 52), ((193, 505), (190, 604), 38), ((259, 385), (267, 505), 52), ((267, 505), (270, 604), 38)]
    b = []
    for layer in (0, 1):                      # 0: outline (skin), 1: fill — only the outer contour remains
        c, extra = (SKIN_D, 6) if layer == 0 else (SKIN, 0)
        st = f'stroke="{c}" stroke-width="{extra}"' if layer == 0 else 'stroke="none"'
        b.append(f'<ellipse cx="{230 + dx}" cy="72" rx="40" ry="48" fill="{c}" {st}/>')
        b.append(f'<rect x="{214 + dx}" y="108" width="32" height="40" fill="{c}" {st}/>')
        b.append(f'<path d="{smooth_d(torso, True)}" fill="{c}" {st}/>')
        for (p, q, w) in limbs:
            b.append(line(p[0] + dx, p[1], q[0] + dx, q[1], c, w + extra, 'stroke-linecap="round"'))
        for (x, y, rx, ry) in ((108, 442, 15, 18), (352, 442, 15, 18), (182, 618, 24, 11), (278, 618, 24, 11)):
            b.append(f'<ellipse cx="{x + dx}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}" {st}/>')
    # soft tissues: brain, muscles, liver, vessels, heart, tendons
    b.append(f'<ellipse cx="{230 + dx}" cy="60" rx="31" ry="27" fill="{SOFT}" stroke="{SOFT_D}" stroke-width="2"/>')
    for k, (x0, y0) in enumerate(((210, 50), (222, 44), (236, 48), (248, 56), (214, 66), (232, 64), (244, 72))):
        b.append(f'<path d="M{x0 + dx},{y0} q4,-6 8,0 t8,0" fill="none" stroke="{SOFT_D}" stroke-width="1.6"/>')
    for x in (199, 261):
        b.append(f'<ellipse cx="{x + dx}" cy="448" rx="19" ry="52" fill="#e07a6a" fill-opacity="0.45"/>')
        b.append(f'<ellipse cx="{x + (-2 if x < 230 else 2) + dx}" cy="560" rx="12" ry="34" fill="#e07a6a" fill-opacity="0.35"/>')
    b.append(f'<path d="M{178 + dx},247 Q{212 + dx},232 {250 + dx},241 Q{248 + dx},264 {224 + dx},274 Q{194 + dx},282 {181 + dx},268 Z" '
             f'fill="#a0443c" fill-opacity="0.88"/>')
    ves = [[(238, 200), (238, 372), (212, 420), (205, 600)], [(238, 372), (262, 420), (276, 600)],
           [(238, 178), (300, 172), (338, 300), (356, 420)], [(234, 178), (160, 172), (122, 300), (104, 420)],
           [(236, 178), (238, 112)], [(226, 178), (224, 112)]]
    for v in ves:
        b.append(f'<path d="{smooth_d(P(v))}" fill="none" stroke="{VESSEL}" stroke-width="3" stroke-linecap="round" stroke-opacity="0.9"/>')
    hx, hy = 250 + dx, 205
    b.append(f'<path d="M{hx},{hy + 16} C{hx - 22},{hy} {hx - 16},{hy - 16} {hx},{hy - 6} C{hx + 16},{hy - 16} {hx + 22},{hy} {hx},{hy + 16} Z" fill="{VESSEL}"/>')
    # skeleton
    sk = 'stroke-linecap="round" stroke-opacity="0.92"'
    b.append(line(230 + dx, 140, 230 + dx, 372, BONE, 6, sk))
    for y in range(150, 370, 12):
        b.append(line(224 + dx, y, 236 + dx, y, BONE, 2, sk))
    for k in range(5):
        y = 172 + k * 17
        for s in (-1, 1):
            b.append(f'<path d="M{230 + dx},{y} Q{230 + s * 64 + dx},{y - 6} {230 + s * 52 + dx},{y + 22}" fill="none" stroke="{BONE}" stroke-width="3" {sk}/>')
    b.append(line(230 + dx, 147, 160 + dx, 153, BONE, 4, sk) + line(230 + dx, 147, 300 + dx, 153, BONE, 4, sk))
    b.append(f'<path d="M{188 + dx},350 Q{230 + dx},338 {272 + dx},350 Q{284 + dx},380 {258 + dx},394 L{202 + dx},394 Q{176 + dx},380 {188 + dx},350 Z" '
             f'fill="{BONE}" fill-opacity="0.25" stroke="{BONE}" stroke-width="3"/>')
    for (p, q, w) in (((152, 168), (127, 298), 6), ((308, 168), (333, 298), 6), ((202, 394), (194, 498), 8), ((258, 394), (266, 498), 8),
                      ((193, 512), (190, 600), 6), ((267, 512), (270, 600), 6)):
        b.append(line(p[0] + dx, p[1], q[0] + dx, q[1], BONE, w, sk))
    for (p, q) in (((127, 302), (110, 420)), ((133, 302), (116, 418)), ((333, 302), (350, 420)), ((327, 302), (344, 418))):
        b.append(line(p[0] + dx, p[1], q[0] + dx, q[1], BONE, 3.2, sk))
    for x in (194, 266):
        b.append(f'<circle cx="{x + dx}" cy="505" r="7" fill="#ffffff" stroke="{BONE}" stroke-width="3"/>')
    for k in range(6):                         # teeth
        b.append(f'<rect x="{215 + k * 5 + dx}" y="96" width="4.2" height="7" rx="1" fill="#ffffff" stroke="{BONE}" stroke-width="1.4"/>')
    # patellar tendons
    for x in (194, 266):
        b.append(line(x + dx, 513, x + dx - (1 if x < 230 else -1), 532, "#f6d3c2", 5, 'stroke-linecap="round"'))
        b.append(line(x + dx, 513, x + dx - (1 if x < 230 else -1), 532, SOFT_D, 1.2))
    # labels: blue = stiff, red = soft
    lab = [(T(lang, "cerveau", "brain"), "L", 44, (205, 54), POS), (T(lang, "dents", "teeth"), "L", 100, (216, 100), NEG),
           (T(lang, "os", "bone"), "L", 232, (139, 232), NEG), (T(lang, "foie", "liver"), "L", 290, (192, 268), POS),
           (T(lang, "muscle", "muscle"), "L", 486, (190, 470), POS), (T(lang, "tendon", "tendon"), "L", 545, (192, 526), POS),
           (T(lang, "vaisseaux", "vessels"), "R", 250, (330, 262), POS), (T(lang, "peau", "skin"), "R", 336, (287, 330), POS),
           (T(lang, "os", "bone"), "R", 572, (271, 572), NEG)]
    for (name, side, y, (px, py), col) in lab:
        px += dx
        if side == "L":
            b.append(line(108, y - 6, px, py, col, 1.4) + f'<circle cx="{px}" cy="{py}" r="3" fill="{col}"/>')
            b.append(text(102, y, name, 18, col, "end", "700"))
        else:
            b.append(line(372, y - 6, px, py, col, 1.4) + f'<circle cx="{px}" cy="{py}" r="3" fill="{col}"/>')
            b.append(text(378, y, name, 18, col, "start", "700"))
    return svg(W, H, "".join(b), T(lang, "Le corps : tissus raides (en bleu) et tissus mous (en rouge)",
                                       "The body: stiff tissues (blue) and soft tissues (red)"))


if __name__ == "__main__":
    if len(sys.argv) < 2:          # these line drawings were replaced by realistic images on 2026-12-23
        sys.exit("Replaced by illustrations.py. To write the former line drawings elsewhere: python3 schemas_tissus.py FOLDER")
    for name, f in (("aorte-anevrisme", aorta), ("fracture-flexion", fracture),
                    ("remodelage", remodelling), ("os-pores", bone_pores), ("coeur-faisceaux", heart_bundles),
                    ("coeur-cardiomyocytes", cardiomyocytes), ("poumon-coupe", lung),
                    ("ingenierie-tissulaire", scaffold), ("corps-tissus", body)):   # the last two: slides (FR and EN decks)
        save(name, f("fr"), f("en"))
    # no visible text: one file
    for name, f in (("simulation-maillage", mesh), ("collagene-repos", collagen_rest), ("collagene-faisceaux", collagen_bundle)):
        save(name, f("fr"), None)
    print("ok")

