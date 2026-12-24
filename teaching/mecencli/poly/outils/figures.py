"""Prépare les figures du site pour le polycopié : figures/site/*

    python outils/figures.py

Les images réalistes du chapitre 1 restent en couleur ; les textes et les flèches prennent les couleurs du polycopié.
Les figures qui portent du texte existent aussi en anglais (figures/en/site/, à partir des fichiers « -en » du site).
À relancer si l'une de ces figures change sur le site. Il faut rsvg-convert (librsvg), gs (ghostscript) et Pillow.
"""
from pathlib import Path
import base64, io, re, subprocess, tempfile
from PIL import Image

ICI = Path(__file__).resolve().parent.parent
SRC, DST = ICI.parent / "images", ICI / "figures" / "site"
NOIR, GRIS, ACCENT, RAIDE = "#161616", "#6A6A6A", "#B5391F", "#1F6E9C"
NAVY, BLEU, VERT, ROUGE = "#031C59", "#008BD2", "#0F8B6E", "#D66547"          # les couleurs du site
GRIS_DU_SITE = {"#8A94AD": GRIS, "#5D6884": GRIS, "#DFE4EE": "#CFCFCF", "#C9D2E6": "#CFCFCF"}
DPI = 110


def gris(im):
    return im.convert("L")


def convertir(nom, en="", dossier=SRC / "intro", image=lambda im: im.convert("RGB"), couleurs={}):
    s = (dossier / f"{nom}{en}.svg").read_text()
    def raster(m):
        im = image(Image.open(io.BytesIO(base64.b64decode(re.sub(r"\s", "", m[1])))))
        b = io.BytesIO(); im.save(b, "JPEG", quality=92); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
    s = re.sub(r"data:image/jpeg;base64,([A-Za-z0-9+/=\s]+)", raster, s)
    for a, b in (GRIS_DU_SITE | couleurs).items(): s = re.sub(a, b, s, flags=re.I)
    s = s.replace("Inter, 'Helvetica Neue'", "'Source Sans 3', 'Source Sans Pro', Inter, 'Helvetica Neue'")
    pdf = DST / f"{nom}.pdf"
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / "a.svg").write_text(s)
        subprocess.run(["rsvg-convert", "-f", "pdf", "-o", f"{d}/a.pdf", f"{d}/a.svg"], check=True)
        subprocess.run(["gs", "-q", "-dNOPAUSE", "-dBATCH", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6", "-dAutoRotatePages=/None", f"-sOutputFile={pdf}",
                        "-dColorImageDownsampleType=/Bicubic", f"-dColorImageResolution={DPI}", "-dColorImageDownsampleThreshold=1.0",
                        "-dGrayImageDownsampleType=/Bicubic", f"-dGrayImageResolution={DPI}", "-dGrayImageDownsampleThreshold=1.0", f"{d}/a.pdf"], check=True)


for en in ("", "-en"):                                        # les figures anglaises : figures/en/site/
    DST = ICI / "figures" / ("en/site" if en else "site"); DST.mkdir(parents=True, exist_ok=True)
    # chapitre 1 : en couleur
    convertir("corps-tissus", en, couleurs={NAVY: NOIR, BLEU: RAIDE, ROUGE: ACCENT})
    for f in ("aorte-anevrisme", "fracture-flexion", "remodelage", "poumon-coupe", "os-pores", "coeur-faisceaux", "coeur-cardiomyocytes"):
        convertir(f, en, couleurs={NAVY: NOIR, VERT: ACCENT, ROUGE: ACCENT, BLEU: RAIDE})
    # chapitre 7 : en gris
    convertir("femur-travees", en, dossier=SRC, image=gris, couleurs={NAVY: NOIR, BLEU: NOIR, VERT: ACCENT, ROUGE: ACCENT})
DST = ICI / "figures" / "site"                                # sans texte : les mêmes dans les deux langues
convertir("collagene-repos"); convertir("simulation-maillage", couleurs={NAVY: NOIR})
im = Image.open(SRC / "intro" / "coeur-paroi.jpg").convert("RGB"); im.thumbnail((900, 900)); im.save(DST / "coeur-paroi.jpg", quality=90)
print("figures écrites dans", DST.parent)
