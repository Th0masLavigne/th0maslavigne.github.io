"""Numéros des diapositives, lus dans les diaporamas (mecencli-slides/seance-N.qmd).

Écrit poly/diapos.tex, que la version du professeur utilise pour ses renvois « diapo N ».
À relancer après avoir ajouté, retiré ou déplacé une diapositive :
    python outils/diapos.py
"""
import re
from pathlib import Path

poly = Path(__file__).resolve().parent.parent
slides = poly.parent.parent / "mecencli-slides"
lignes = ["% engendré par outils/diapos.py -- ne pas modifier à la main"]
for n in range(1, 5):
    texte = (slides / f"seance-{n}.qmd").read_text(encoding="utf-8")
    texte = re.sub(r"^```.*?^```", "", texte, flags=re.S | re.M)
    texte = re.sub(r"<!--.*?-->", "", texte, flags=re.S)
    k = 1  # la page de titre porte le numéro 1
    for m in re.finditer(r"^## (.*)$", texte, re.M):
        k += 1
        t = re.search(r'data-menu-title="([^"]*)"', m.group(1))
        cle = t.group(1) if t else re.sub(r"\s*[\[{].*$", "", m.group(1))
        lignes.append(rf"\expandafter\def\csname dia@{n}@{cle}\endcsname{{{k}}}")
(poly / "diapos.tex").write_text("\n".join(lignes) + "\n", encoding="utf-8")
print(f"diapos.tex : {len(lignes) - 1} diapositives")
