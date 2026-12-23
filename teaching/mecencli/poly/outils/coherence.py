"""Le polycopié suit-il les diaporamas ? Lancé par compiler.sh ; prévient sans arrêter la compilation.

Pour chaque séance, les renvois des chapitres (\\ecran, \\ecranmuet, 2e argument de pasapas) doivent être dans
l'ordre des diapositives et les citer toutes, sauf les pages « Objectifs » et « Plan ».
"""
import re
from pathlib import Path

poly = Path(__file__).resolve().parent.parent
slides = poly.parent.parent / "mecencli-slides"
numero = {(int(n), cle): int(k) for n, cle, k in
          re.findall(r"dia@(\d)@(.*?)\\endcsname\{(\d+)\}", (poly / "diapos.tex").read_text(encoding="utf-8"))}
plans = {(n, cle) for n in range(1, 5) for titre, cle in
         re.findall(r'^## (\w+)[^\n]*data-menu-title="([^"]*)"', (slides / f"seance-{n}.qmd").read_text(encoding="utf-8"), re.M)
         if titre in ("Plan", "Objectifs")}
renvoi = re.compile(r"\\seance\{(\d)\}|\\ecran(?:muet)?\{(\d)\}\{([^}]*)\}|\\begin\{pasapas\}\{.*\}\{([^}]*)\}")

cites, seance, alertes = {n: [] for n in range(1, 5)}, 0, []
for f in sorted((poly / "chapitres").glob("*.tex")):
    for m in renvoi.finditer(re.sub(r"(?<!\\)%.*", "", f.read_text(encoding="utf-8"))):
        if m[1]:
            seance = int(m[1])
        elif m[2] or m[4]:
            n, cle = (int(m[2]), m[3]) if m[2] else (seance, m[4])
            k = numero.get((n, cle))
            if k is None:
                alertes.append(f"{f.name} : la diapositive « {cle} » de la séance {n} n'existe pas")
            else:
                if cites[n] and k < cites[n][-1]:
                    alertes.append(f"{f.name} : séance {n}, la diapositive {k} « {cle} » vient après la {cites[n][-1]}")
                cites[n].append(k)
for (n, cle), k in numero.items():
    if (n, cle) not in plans and k not in cites[n]:
        alertes.append(f"séance {n} : la diapositive {k} « {cle} » n'a pas sa place dans le polycopié")
for a in alertes:
    print("ATTENTION,", a)
if not alertes:
    print("Polycopié et diaporamas : même ordre, toutes les diapositives y sont.")
