"""Prépare les figures du site pour le polycopié : figures/site/*

    python outils/figures.py

Les images réalistes passent en gris et les couleurs des SVG sont réduites à noir, gris et une couleur, pour que
le document reste lisible imprimé en noir et blanc. À relancer si l'une de ces figures change sur le site.
Il faut rsvg-convert (librsvg), gs (ghostscript), Pillow et numpy.
"""
from pathlib import Path
import base64, io, re, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw

ICI = Path(__file__).resolve().parent.parent
SRC, DST = ICI.parent / "images", ICI / "figures" / "site"
NOIR, GRIS, ACCENT = "#161616", "#6A6A6A", "#B5391F"
COULEURS = {"#031C59": NOIR, "#008BD2": NOIR, "#0F8B6E": ACCENT, "#D66547": ACCENT, "#8A94AD": GRIS, "#5D6884": GRIS, "#DFE4EE": "#CFCFCF", "#C9D2E6": "#CFCFCF"}
PALETTE = np.array([[0x2b, 0x6c, 0xb0], [0x7f, 0xb8, 0xdc], [0xf4, 0xef, 0xc4], [0xf1, 0x9a, 0x55], [0xc5, 0x22, 0x1f]], float)
DPI = 110


def gris(im):
    return im.convert("L")


def carte_en_gris(im):
    """La carte de l'anévrisme : bleu (faible) -> gris clair, rouge (fort) -> gris très foncé, en gardant les ombres."""
    a = np.asarray(im.convert("RGB"), float); v = a.max(2, keepdims=True).clip(1); n = a / v
    t = np.linspace(0, 1, 65); P = np.stack([np.interp(t, np.linspace(0, 1, 5), PALETTE[:, k]) for k in range(3)], 1); Vp = P.max(1); P = P / Vp[:, None]
    i = ((n[:, :, None, :] - P[None, None]) ** 2).sum(3).argmin(2)
    ombre = (v[..., 0] / Vp[i]).clip(0, 1.05); g = (188 - 150 * t[i]) * ombre
    f = Image.fromarray(a.min(2).astype("uint8")).copy(); h, l = a.shape[:2]     # le fond : le blanc relié aux coins
    for c in ((0, 0), (l - 1, 0), (0, h - 1), (l - 1, h - 1)): ImageDraw.floodfill(f, c, 0, thresh=12)
    w = (np.asarray(f) > 0) * 1.
    return Image.fromarray((w * g + (1 - w) * np.asarray(im.convert("L"), float)).clip(0, 255).astype("uint8"))


def convertir(nom, image=gris, texte=None):
    s = (SRC / f"{nom}.svg").read_text()
    def raster(m):
        im = image(Image.open(io.BytesIO(base64.b64decode(re.sub(r"\s", "", m[1])))))
        b = io.BytesIO(); im.save(b, "JPEG", quality=92); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
    s = re.sub(r"data:image/jpeg;base64,([A-Za-z0-9+/=\s]+)", raster, s)
    if texte: s = texte(s)
    for a, b in COULEURS.items(): s = re.sub(a, b, s, flags=re.I)
    s = s.replace("Inter, 'Helvetica Neue'", "'Source Sans 3', 'Source Sans Pro', Inter, 'Helvetica Neue'")
    pdf = DST / f"{Path(nom).name}.pdf"
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / "a.svg").write_text(s)
        subprocess.run(["rsvg-convert", "-f", "pdf", "-o", f"{d}/a.pdf", f"{d}/a.svg"], check=True)
        subprocess.run(["gs", "-q", "-dNOPAUSE", "-dBATCH", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6", "-dAutoRotatePages=/None", f"-sOutputFile={pdf}",
                        "-dColorImageDownsampleType=/Bicubic", f"-dColorImageResolution={DPI}", "-dColorImageDownsampleThreshold=1.0",
                        "-dGrayImageDownsampleType=/Bicubic", f"-dGrayImageResolution={DPI}", "-dGrayImageDownsampleThreshold=1.0", f"{d}/a.pdf"], check=True)


def raides_et_mous(s):
    """Le squelette : tissus raides en gras, tissus mous en italique (sur le site : bleu et rouge)."""
    s = re.sub(r'(<text [^>]*fill=")#D66547("[^>]*font-weight=")700"', r'\1' + NOIR + r'\g<2>400" font-style="italic"', s)
    return s.replace("#D66547", GRIS)


convertir("intro/corps-tissus", texte=raides_et_mous)
convertir("intro/simulation-maillage", image=carte_en_gris,
          texte=lambda s: s.replace("#2b6cb0", "#BCBCBC").replace("#7fb8dc", "#979797").replace("#f4efc4", "#717171").replace("#f19a55", "#4C4C4C").replace("#c5221f", "#262626"))
for f in ("aorte-anevrisme", "fracture-flexion", "remodelage", "collagene-repos", "poumon-coupe", "os-pores", "coeur-faisceaux", "coeur-cardiomyocytes"):
    convertir(f"intro/{f}")
convertir("femur-travees")
im = Image.open(SRC / "intro" / "coeur-paroi.jpg").convert("L"); im.thumbnail((900, 900)); im.save(DST / "coeur-paroi.jpg", quality=90)
print("figures écrites dans", DST)
