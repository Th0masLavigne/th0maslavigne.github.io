#!/bin/bash
# Compile le polycopié et le range là où le site le prend :
#   teaching/mecencli/pdf/mecencli-cours-complet.pdf
# À utiliser sur son ordinateur, pour relire. La publication du site compile de son côté (publier.sh).
# Il faut LuaLaTeX (TeX Live complet : polices TeX Gyre Pagella et Source Sans Pro) et Python 3.
set -e
cd "$(dirname "$0")/.."
python3 outils/diapos.py                       # numéros des diapositives, lus dans les diaporamas
if ! latexmk -lualatex -file-line-error -interaction=nonstopmode -halt-on-error -silent poly.tex; then
  echo; echo "Erreur LaTeX (détails dans poly.log) :"
  grep -m1 -A5 -E '^(\./)?[^ :]+\.(tex|sty):[0-9]+:' poly.log || tail -20 poly.log
  exit 1
fi
mkdir -p ../pdf && cp poly.pdf ../pdf/mecencli-cours-complet.pdf
echo "-> teaching/mecencli/pdf/mecencli-cours-complet.pdf"
