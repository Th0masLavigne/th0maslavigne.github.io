#!/bin/bash
# Compile le polycopié et le range dans teaching/mecencli/pdf/ :
#   mecencli-cours-complet.pdf   le document des étudiants, celui du site
#   mecencli-cours-prof.pdf      les mêmes pages, avec le numéro des diapositives et la trame des quatre séances
# À utiliser sur son ordinateur, pour relire. La publication du site ne compile que le premier
# (publier.sh, qui lance « compiler.sh etudiant ») : la version du professeur n'est jamais mise en ligne.
# Il faut LuaLaTeX (TeX Live complet : polices TeX Gyre Pagella et Source Sans Pro) et Python 3.
set -e
cd "$(dirname "$0")/.."
python3 outils/diapos.py                       # numéros des diapositives, lus dans les diaporamas
python3 outils/coherence.py                    # le texte suit-il les diaporamas ?

compile() {                                    # compile <source> <nom du PDF>
  if ! latexmk -lualatex -file-line-error -interaction=nonstopmode -halt-on-error -silent "$1.tex"; then
    echo; echo "Erreur LaTeX (détails dans $1.log) :"
    grep -m1 -A5 -E '^(\./)?[^ :]+\.(tex|sty):[0-9]+:' "$1.log" || tail -20 "$1.log"
    exit 1
  fi
  mkdir -p ../pdf && cp "$1.pdf" "../pdf/$2.pdf"
  echo "-> teaching/mecencli/pdf/$2.pdf"
}
compile poly mecencli-cours-complet
[ "${1:-}" = etudiant ] || compile prof mecencli-cours-prof
