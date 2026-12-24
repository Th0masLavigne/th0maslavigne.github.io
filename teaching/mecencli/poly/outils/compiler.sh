#!/bin/bash
# Compile le polycopié et le range dans teaching/mecencli/pdf/ :
#   mecencli-cours-complet.pdf      le document des étudiants, celui du site
#   mecencli-en-cours-complet.pdf   sa version anglaise, celle des pages anglaises du site
#   mecencli-cours-prof.pdf         les mêmes pages, avec le numéro des diapositives et, à la fin, la trame des séances
#   mecencli-en-cours-prof.pdf      la même chose en anglais
# À utiliser sur son ordinateur, pour relire :
#   compiler.sh           les quatre
#   compiler.sh fr        un seul : fr, en, prof ou prof-en
# publier.sh lance « compiler.sh site » (les deux du site) et « compiler.sh profs » (les deux du professeur).
# Il faut LuaLaTeX (TeX Live complet : polices TeX Gyre Pagella et Source Sans Pro) et Python 3.
set -e
cd "$(dirname "$0")/.."
case "${1:-tout}" in tout|site|profs|fr|en|prof|prof-en) ;; *) echo "compiler.sh [fr | en | prof | prof-en]"; exit 2 ;; esac
python3 outils/diapos.py                       # numéros des diapositives, lus dans les diaporamas
python3 outils/coherence.py                    # le texte suit-il les diaporamas ? l'anglais suit-il le français ?

compile() {                                    # compile <source> <nom du PDF>
  if ! latexmk -lualatex -file-line-error -interaction=nonstopmode -halt-on-error -silent "$1.tex"; then
    echo; echo "Erreur LaTeX (détails dans $1.log) :"
    grep -m1 -A5 -E '^(\./)?[^ :]+\.(tex|sty):[0-9]+:' "$1.log" || tail -20 "$1.log"
    echo "$1.log" >erreur.txt                    # lu par publier.sh
    exit 1
  fi
  mkdir -p ../pdf && cp "$1.pdf" "../pdf/$2.pdf"
  echo "-> teaching/mecencli/pdf/$2.pdf"
}
rm -f erreur.txt
case "${1:-tout}" in tout|site|fr) compile poly mecencli-cours-complet ;; esac
case "${1:-tout}" in tout|site|en) compile poly-en mecencli-en-cours-complet ;; esac
case "${1:-tout}" in tout|profs|prof) compile prof mecencli-cours-prof ;; esac
case "${1:-tout}" in tout|profs|prof-en) compile prof-en mecencli-en-cours-prof ;; esac
