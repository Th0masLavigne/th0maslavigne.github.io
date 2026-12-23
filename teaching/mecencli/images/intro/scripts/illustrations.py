"""Realistic illustrations of the MECENCLI course: rendered image + vector labels (French and English).

    python3 illustrations.py            rewrites the SVG files listed in FIGS (needs numpy and pillow)
    python3 illustrations.py aorte …    only the figures whose name contains one of the words

The images without labels are in scripts/rendus/*.jpeg (extension .jpeg on purpose: Quarto publishes *.jpg, and
these files are only sources). They come from scripts/blender/ (3D scenes, Blender/Cycles through the `bpy` module)
and from procedural Python code; none is a photograph or a clinical image. Bones, kidneys and skeleton:
BodyParts3D 4.0, © The Database Center for Life Science, CC BY 4.0 (see ../README.md).
To change a label, edit the text here and run the script: the image itself does not change."""
import base64, io, json, math, os, sys
from PIL import Image
WANTED, sys.argv = sys.argv[1:], sys.argv[:1]        # schemas.py reads its output folder in sys.argv
from schemas import (svg, text, line, arrow, save, path_d, smooth_d, INK, MUTED, POS, NEG, GREEN, MATH)

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, "rendus")
T = lambda lang, fr, en: fr if lang == "fr" else en
HALO = 'paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"'


def size(name):
    with Image.open(os.path.join(R, name + ".jpeg")) as im:
        return im.size


def image(name, x, y, w, h=None, crop="xMidYMid meet", extra=""):
    """The render, embedded in the SVG (an SVG shown by <img> cannot load another file)."""
    iw, ih = size(name)
    h = h or w * ih / iw
    with open(os.path.join(R, name + ".jpeg"), "rb") as f:
        data = base64.b64encode(f.read()).decode()
    return f'<image x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" preserveAspectRatio="{crop}" {extra} href="data:image/jpeg;base64,{data}"/>'


def clip(i, shape):
    return f'<defs><clipPath id="{i}">{shape}</clipPath></defs>'


def leader(x1, y1, x2, y2, color=INK, w=1.4, dot=True):
    return (line(x1, y1, x2, y2, "#ffffff", w + 2.2, 'stroke-opacity=".75"') + line(x1, y1, x2, y2, color, w) +
            (f'<circle cx="{x2:.1f}" cy="{y2:.1f}" r="3" fill="{color}" stroke="#ffffff" stroke-width="1"/>' if dot else ""))


def dbl(x1, y1, x2, y2, color, w=3, head=11):
    xm, ym = (x1 + x2) / 2, (y1 + y2) / 2
    return arrow(xm, ym, x1, y1, color, w, head) + arrow(xm, ym, x2, y2, color, w, head)


def halo(x, y, s, size=15, fill=INK, anchor="start", weight="700", **k):
    return text(x, y, s, size, fill, anchor, weight, extra=HALO, **k)


# --------------------------------------------------------------------------- aorta and aneurysm
def aorte(lang):
    W, H, w, h = 600, 440, 294, 384
    b = [clip("a1", f'<rect x="2" y="8" width="{w}" height="{h}" rx="10"/>'), clip("a2", f'<rect x="{W - w - 2}" y="8" width="{w}" height="{h}" rx="10"/>')]
    k = h / 1080                                     # px of the figure per px of the render (900 x 1080, sides cropped)
    X = lambda x0, u: x0 + w / 2 + (u - 450) * k
    b.append(image("aorte-normale", 2, 8, w, h, "xMidYMid slice", 'clip-path="url(#a1)"'))
    b.append(image("aorte-anevrisme", W - w - 2, 8, w, h, "xMidYMid slice", 'clip-path="url(#a2)"'))
    for x0, u1, u2, v in ((2, 417, 501, 560), (W - w - 2, 368, 606, 575)):
        y = 8 + v * k
        b.append(dbl(X(x0, u1) + 2, y, X(x0, u2) - 2, y, "#ffffff", 2.4, 8))
        b.append(text((X(x0, u1) + X(x0, u2)) / 2, y - 8, "D", 20, "#ffffff", "middle", italic=True, math=True))
    b.append(leader(238, 50, X(2, 590), 8 + 352 * k, MUTED, 1.2))
    b.append(halo(294, 34, T(lang, "artères rénales", "renal arteries"), 13, "#5d6884", "end", "600"))
    b.append(text(2 + w / 2, 424, T(lang, "aorte normale, D ≈ 2 cm", "normal aorta, D ≈ 2 cm"), 17, INK, "middle", "600"))
    b.append(text(W - 2 - w / 2, 424, T(lang, "anévrisme, D &gt; 3 cm", "aneurysm, D &gt; 3 cm"), 17, INK, "middle", "600"))
    return svg(W, H, "".join(b), T(lang, "Aorte abdominale normale et anévrisme de l'aorte abdominale", "Normal abdominal aorta and abdominal aortic aneurysm"))


# --------------------------------------------------------------------------- long bone broken in bending
def fracture(lang):
    W, H = 640, 400
    P = json.load(open(os.path.join(R, "fracture-os.json")))
    iw, ih = size("fracture-os"); x0, y0, w = 0, 34, 640; h = w * ih / iw
    p = lambda k: (x0 + P[k][0] * w, y0 + (1 - P[k][1]) * h)
    b = [image("fracture-os", x0, y0, w)]
    fx, fy = p("f")
    b.append(arrow(fx, 18, fx, fy - 2, GREEN, 4, 15) + halo(fx + 14, 40, "F", 24, GREEN, "start", "normal", italic=True, math=True))
    for k in ("a", "b"):
        x, y = p(k)
        b.append(arrow(x, y + 52, x, y + 5, GREEN, 3.2, 12) + halo(x + 12, y + 42, "F/2", 18, GREEN, "start", "normal", italic=True, math=True))
    bx, by = p("bas")
    b.append(halo(fx - 96, 118, "compression", 17, NEG, "middle"))
    b.append(halo(fx - 96, by + 24, T(lang, "traction", "tension"), 17, POS, "middle"))
    cx, cy, r = 330, 312, 82
    b.append(line(bx - 9, by + 2, cx - r * .86, cy - r * .5, MUTED, 1.3) + line(bx + 9, by + 2, cx + r * .86, cy - r * .5, MUTED, 1.3))
    b.append(f'<circle cx="{bx:.1f}" cy="{by - 14:.1f}" r="19" fill="none" stroke="{INK}" stroke-width="1.6"/>')
    b.append(clip("z", f'<circle cx="{cx}" cy="{cy}" r="{r}"/>') + f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#ffffff"/>')
    b.append(image("fracture-zoom", cx - r * 1.24, cy - r * 1.14, 2.5 * r, None, "xMidYMid meet", 'clip-path="url(#z)"'))
    b.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{INK}" stroke-width="2.4"/>')
    b.append(leader(cx + r + 26, 366, cx + 4, cy + 52, INK, 1.4))
    for i, s in enumerate(T(lang, ("la fissure démarre", "côté tendu"), ("the crack starts", "on the tension side"))):
        b.append(text(cx + r + 32, 364 + 19 * i, s, 16, INK, "start", italic=True))
    return svg(W, H, "".join(b), T(lang, "Fracture d'un os long en flexion : la fissure part du côté tendu", "Fracture of a long bone in bending: the crack starts on the tension side"))


# --------------------------------------------------------------------------- mesh of an aneurysm
def simulation(lang):
    W, H = 640, 380
    F = json.load(open(os.path.join(R, "simulation.json")))["fl"]
    iw, ih = size("simulation"); w = 566; h = w * ih / iw; y0 = (H - h) / 2 + 4
    p = lambda q: (2 + q[0] * w, y0 + (1 - q[1]) * h)
    b = [image("simulation", 2, y0, w)]
    for i, q in enumerate(F):
        (xa, ya), (xb, yb) = p(q[0]), p(q[1])
        k = .30 if i == 2 else .24
        b.append(arrow(xa, ya + k * (yb - ya), xb, ya + .80 * (yb - ya), "#ffffff", 2.6, 10) + arrow(xa, ya - k * (yb - ya), xb, ya - .80 * (yb - ya), "#ffffff", 2.6, 10))
    xa, ya = p(F[2][0])
    b.append(text(xa, ya + 8, "p", 28, "#ffffff", "middle", italic=True, math=True))
    stops = ((0, "#2b6cb0"), (.25, "#7fb8dc"), (.5, "#f4efc4"), (.75, "#f19a55"), (1, "#c5221f"))
    b.append('<defs><linearGradient id="cb" x1="0" y1="1" x2="0" y2="0">' + "".join(f'<stop offset="{a}" stop-color="{c}"/>' for a, c in stops) + "</linearGradient></defs>")
    b.append(f'<rect x="588" y="82" width="18" height="226" fill="url(#cb)" stroke="{INK}" stroke-width="1"/>')
    b.append(text(597, 66, 'σ<tspan font-size="13" dy="5">θθ</tspan>', 21, INK, "middle", italic=True, math=True))
    b.append(text(612, 96, "+", 18, INK) + text(612, 308, "−", 18, INK))
    return svg(W, H, "".join(b), "Maillage par éléments finis de la paroi d'un anévrisme, coloré selon la contrainte circonférentielle")


# --------------------------------------------------------------------------- upper end of the femur
def femur(lang):
    W, H = 700, 570
    L = json.load(open(os.path.join(R, "femur-lignes.json")))      # principal directions of the plane computation, in fractions of the image
    iw, ih = size("femur"); h = 560; w = h * iw / ih; x0, y0 = 8, 14
    p = lambda q: (x0 + q[0] * w, y0 + (1 - q[1]) * h)
    b = [image("femur", x0, y0, w)]
    for key, col in (("compression", NEG), ("traction", POS)):
        for l in L[key]:
            d = smooth_d([p(q) for q in l])
            b.append(f'<path d="{d}" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-opacity=".55" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{col}" stroke-width="3.6" stroke-linecap="round"/>')
    tx, ty = p(L["tete"])
    b.append(arrow(tx, 10, tx, ty - 3, GREEN, 4.5, 16) + text(tx + 16, 30, T(lang, "poids du corps", "body weight"), 22, GREEN))
    q = p(L["traction"][1][3]); b.append(leader(418, 178, *q, POS, 1.8) + text(424, 185, T(lang, "travées de traction", "tensile trabeculae"), 22, POS, weight="700"))
    b.append(text(424, 300, T(lang, "le col : une console", "the neck: a cantilever"), 20, INK) + text(424, 324, "(Culmann)", 20, INK))
    q = p(L["compression"][-1][-2]); b.append(leader(418, 452, *q, NEG, 1.8) + text(424, 459, T(lang, "travées de compression", "compressive trabeculae"), 22, NEG, weight="700"))
    b.append(arrow(30, 548, 66, 548, INK, 1.8, 9) + arrow(30, 548, 30, 512, INK, 1.8, 9) + text(72, 553, "x", 18, INK, italic=True, math=True) + text(26, 506, "y", 18, INK, italic=True, math=True))
    return svg(W, H, "".join(b), T(lang, "Extrémité supérieure du fémur en coupe : les travées de l'os spongieux suivent deux familles de courbes qui se croisent à angle droit",
                                   "Upper end of the femur, section: the trabeculae of cancellous bone follow two families of curves crossing at right angles"))


# --------------------------------------------------------------------------- the body
def corps(lang):
    W, H = 480, 650
    P = json.load(open(os.path.join(R, "corps.json")))
    iw, ih = size("corps"); h = 640; w = h * iw / ih; x0, y0 = (W - w) / 2, 5
    b = [image("corps", x0, y0, w)]
    for key, side, y, fr, en, col in (("cerveau", 0, 34, "cerveau", "brain", POS), ("dents", 0, 84, "dents", "teeth", NEG), ("os1", 0, 178, "os", "bone", NEG),
                                      ("foie", 0, 236, "foie", "liver", POS), ("muscle", 0, 410, "muscle", "muscle", POS), ("tendon", 0, 484, "tendon", "tendon", POS),
                                      ("vaisseaux", 1, 186, "vaisseaux", "vessels", POS), ("peau", 1, 300, "peau", "skin", POS), ("os2", 1, 540, "os", "bone", NEG)):
        x, yy = x0 + P[key][0] * w, y0 + (1 - P[key][1]) * h
        b.append(leader(104 if side == 0 else 376, y - 6, x, yy, col, 1.6) + text(98 if side == 0 else 382, y, T(lang, fr, en), 19, col, "end" if side == 0 else "start", "700"))
    return svg(W, H, "".join(b), T(lang, "Le corps humain : tissus raides en bleu, tissus mous en rouge", "The human body: stiff tissues in blue, soft tissues in red"))


# --------------------------------------------------------------------------- microscopy-like images
def collagene(name):
    return lambda lang: svg(500, 500, clip("c", '<rect width="500" height="500" rx="16"/>') + image(name, 0, 0, 500, 500, "xMidYMid slice", 'clip-path="url(#c)"'), "Fibres de collagène, image de synthèse")


def remodelage(lang):
    W, H, w, h = 680, 350, 300, 232
    b = [clip("r1", f'<rect x="8" y="52" width="{w}" height="{h}" rx="14"/>'), clip("r2", f'<rect x="{W - w - 8}" y="52" width="{w}" height="{h}" rx="14"/>')]
    b.append(image("remodelage-repos", 8, 52, w, h, "xMidYMid slice", 'clip-path="url(#r1)"') + image("remodelage-charge", W - w - 8, 52, w, h, "xMidYMid slice", 'clip-path="url(#r2)"'))
    b.append(arrow(316, 168, 364, 168, INK, 4, 15))
    c = W - 8 - w / 2
    b.append(dbl(W - w - 8, 306, W - 8, 306, GREEN, 3.2, 12))
    b.append(text(8 + w / 2, 36, T(lang, "au repos", "at rest"), 17, INK, "middle", "700"))
    b.append(text(c, 36, T(lang, "sous charge, des semaines plus tard", "under load, weeks later"), 17, INK, "middle", "700"))
    b.append(text(c, 336, T(lang, "les cellules alignent les fibres avec l'effort", "the cells align the fibres with the load"), 14.5, GREEN, "middle", italic=True))
    return svg(W, H, "".join(b), T(lang, "Remodelage du collagène sous charge", "Collagen remodelling under load"))


def ingenierie(lang):
    W, H = 420, 290
    b = [image("ingenierie", 0, 44, 420)]
    b.append(arrow(62, 28, 14, 28, GREEN, 3.4, 13) + arrow(358, 28, 406, 28, GREEN, 3.4, 13))
    b.append(text(210, 34, T(lang, "étirement cyclique", "cyclic stretch"), 18, GREEN, "middle", "700"))
    return svg(W, H, "".join(b), T(lang, "Ingénierie tissulaire : des cellules sur un support fibreux, étirées en bioréacteur", "Tissue engineering: cells on a fibrous scaffold, stretched in a bioreactor"))


def os_pores(lang):
    W, H, dy = 700, 480, -56
    b = [image("os-pores", 0, dy, W, 560, "xMidYMid slice")]
    b.append(text(170, 424, T(lang, "adulte jeune", "young adult"), 20, "#ffffff", "middle", "700") + text(530, 424, T(lang, "âgé", "elderly"), 20, "#ffffff", "middle", "700"))
    b.append(text(350, 460, T(lang, "les pores de la corticale s'agrandissent et se multiplient avec l'âge", "cortical pores grow and multiply with age"), 16, "#c9d2e6", "middle", italic=True))
    b.append(line(24, 40, 74, 40, "#ffffff", 4) + text(49, 30, "5 mm", 15, "#ffffff", "middle"))
    return svg(W, H, "".join(b), T(lang, "Porosité de l'os cortical : adulte jeune et personne âgée", "Porosity of cortical bone: young adult and elderly person"))


def poumon(lang):
    W, H = 640, 470
    b = [image("poumon", 0, 0, W)]
    b.append(leader(214, 34, 262, 160, INK, 1.6) + leader(394, 34, 334, 172, INK, 1.6))
    b.append(text(206, 26, T(lang, "bronche", "bronchus"), 18, INK, "middle", "700") + text(404, 26, T(lang, "vaisseau", "vessel"), 18, INK, "middle", "700"))
    b.append(line(36, 448, 136, 448, INK, 4) + text(86, 440, "1 cm", 15, INK, "middle"))
    b.append(text(612, 452, T(lang, "trous visibles → bords", "visible holes → boundaries"), 16, NEG, "end", "700", italic=True))
    return svg(W, H, "".join(b), T(lang, "Coupe de poumon : bronches et vaisseaux sont des bords", "Lung section: bronchi and vessels are boundaries"))


def faisceaux(lang):
    W, H = 700, 305
    C = json.load(open(os.path.join(R, "coeur-faisceaux.json")))
    b = [clip("f", f'<rect width="{W}" height="{H}" rx="12"/>') + image("coeur-faisceaux", 0, 0, W, H, "xMidYMid slice", 'clip-path="url(#f)"')]
    d = smooth_d([(x * W, y * H) for x, y in C["faisceau"]], True)
    b.append(f'<path d="{d}" fill="none" stroke="#ffffff" stroke-width="6" stroke-opacity=".8"/><path d="{d}" fill="none" stroke="{INK}" stroke-width="3"/>')
    x, y = C["centre"][0] * W, C["centre"][1] * H
    s = T(lang, "un faisceau", "a bundle"); tw = 9.4 * len(s) + 14
    b.append(f'<rect x="{x - tw / 2:.1f}" y="{y - 17:.1f}" width="{tw:.0f}" height="26" rx="6" fill="#ffffff" fill-opacity=".92"/>' + text(x, y + 2, s, 17, INK, "middle", "700"))
    b.append(f'<rect x="{W - 172}" y="{H - 38}" width="164" height="30" rx="6" fill="#ffffff" fill-opacity=".92"/>' + line(W - 162, H - 23, W - 162 + 92.1, H - 23, INK, 4) + text(W - 63, H - 17, "100 µm", 15, INK, "start", "600"))
    return svg(W, H, "".join(b), T(lang, "Coupe transversale du myocarde : cellules regroupées en faisceaux", "Cross-section of the myocardium: cells grouped in bundles"))


def cardiomyocytes(lang):
    W, H = 560, 620
    b = [clip("m", f'<rect width="{W}" height="{H}" rx="12"/>') + image("coeur-cardiomyocytes", 0, 0, W, H, "xMidYMid slice", 'clip-path="url(#m)"')]
    k = W / 1400
    s = T(lang, "disque intercalaire", "intercalated disc"); tw = 8.1 * len(s) + 16
    b.append(leader(300, 300, 690 * k, 838 * k, INK, 2.2) + f'<rect x="{300 - 20}" y="276" width="{tw:.0f}" height="28" rx="6" fill="#ffffff" fill-opacity=".93"/>' + text(287, 296, s, 17, INK, "start", "700"))
    s = T(lang, "cellules : Ø 10–20 µm, longueur ≈ 100 µm", "cells: Ø 10–20 µm, length ≈ 100 µm"); tw = 7.7 * len(s) + 18
    b.append(f'<rect x="8" y="{H - 40}" width="{tw:.0f}" height="30" rx="6" fill="#ffffff" fill-opacity=".93"/>' + text(16, H - 19, s, 16, INK, "start", "600"))
    return svg(W, H, "".join(b), T(lang, "Cardiomyocytes striés reliés par des disques intercalaires", "Striated cardiomyocytes joined by intercalated discs"))


FIGS = {"aorte-anevrisme": aorte, "fracture-flexion": fracture, "simulation-maillage": simulation, "../femur-travees": femur, "corps-tissus": corps,
        "collagene-repos": collagene("collagene-repos"), "collagene-faisceaux": collagene("collagene-faisceaux"), "remodelage": remodelage,
        "ingenierie-tissulaire": ingenierie, "os-pores": os_pores, "poumon-coupe": poumon, "coeur-faisceaux": faisceaux, "coeur-cardiomyocytes": cardiomyocytes}
NO_TEXT = ("simulation-maillage", "collagene-repos", "collagene-faisceaux")

if __name__ == "__main__":
    for name, f in FIGS.items():
        if WANTED and not any(a in name for a in WANTED):
            continue
        save(name, f("fr"), None if name in NO_TEXT else f("en"))
        print(name)
