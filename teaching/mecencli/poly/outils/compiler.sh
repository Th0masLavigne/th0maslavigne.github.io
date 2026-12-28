#!/bin/bash
# Compile le polycopié et le range dans teaching/mecencli/pdf/ :
#   mecencli-cours-complet.pdf      le document des étudiants, celui du site
#   mecencli-en-cours-complet.pdf   sa version anglaise, celle des pages anglaises du site
#   mecencli-cours-prof.pdf         les mêmes pages, avec le numéro des diapositives et, à la fin, la trame des séances
#   mecencli-en-cours-prof.pdf      la même chose en anglais
#   mecencli-td….pdf, mecencli-en-td….pdf    les TD en feuilles, pour le site : td1-contraintes (l'énoncé), td1-contraintes-corrige
#                                   (l'énoncé et son corrigé)…, et les six ensemble : td-enonces, td-corriges
#   mecencli-impression-A4-couverture.pdf, mecencli-impression-A4-interieur.pdf, les mêmes en B5, en anglais (mecencli-en-…)
#                                   et pour le professeur (mecencli-prof-impression-…, mecencli-en-prof-impression-…) :
#                                   de quoi faire relier le cours : la couverture d'un seul tenant, avec sa tranche, et l'intérieur
# À utiliser sur son ordinateur, pour relire :
#   compiler.sh           tout
#   compiler.sh fr        un seul : fr, en, prof, prof-en, td (les feuilles de TD, dans les deux langues) ou
#                         impression (couverture et intérieur, en A4 et en B5, étudiants et professeur, dans les deux langues)
#   compiler.sh impression 5,2    la même chose, avec une tranche de 5,2 mm au lieu de l'épaisseur calculée
# publier.sh lance « compiler.sh site » (cours et TD du site) et « compiler.sh profs » (les deux du professeur, et l'impression).
# Il faut LuaLaTeX (TeX Live complet : polices TeX Gyre Pagella et Source Sans Pro) et Python 3.
set -e
cd "$(dirname "$0")/.."
case "${1:-tout}" in tout|site|profs|fr|en|prof|prof-en|td|impression) ;; *) echo "compiler.sh [fr | en | prof | prof-en | td | impression [tranche en mm]]"; exit 2 ;; esac
tranche=$(tr , . <<<"${2:-}")
[[ "$tranche" =~ ^[0-9.]*$ ]] || { echo "La tranche s'écrit en millimètres : compiler.sh impression 5,2"; exit 2; }
python3 outils/diapos.py                       # numéros des diapositives, lus dans les diaporamas
python3 outils/coherence.py                    # le texte suit-il les diaporamas ? l'anglais suit-il le français ?

compile() {                                    # compile <source> [nom du PDF] [commandes à lire avant : toujours refait] [nom de travail]
  local nom=${4:-$1}
  if ! latexmk -lualatex -file-line-error -interaction=nonstopmode -halt-on-error -silent -jobname="$nom" ${3:+-g -usepretex="$3"} "$1.tex"; then
    echo; echo "Erreur LaTeX (détails dans $nom.log) :"
    grep -m1 -A5 -E '^(\./)?[^ :]+\.(tex|sty):[0-9]+:' "$nom.log" || tail -20 "$nom.log"
    echo "$nom.log" >erreur.txt                  # lu par publier.sh
    exit 1
  fi
  [ -n "${2:-}" ] || return 0
  mkdir -p ../pdf && cp "$nom.pdf" "../pdf/$2.pdf"
  echo "-> teaching/mecencli/pdf/$2.pdf"
}

feuille() {                                    # feuille <source> <nom du PDF> <titre> <pages> <liens>
  local dir=""; [ "$1" = td-en ] && dir=en/
  if ! pdflatex -interaction=nonstopmode -halt-on-error -jobname=feuille \
      "\\def\\source{$1}\\def\\dossier{$dir}\\def\\titre{MECENCLI, $3}\\def\\pages{$4}\\def\\liens{$5}\\input{outils/feuille}" >/dev/null; then
    echo "Erreur LaTeX (détails dans feuille.log)"; echo feuille.log >erreur.txt; exit 1
  fi
  mkdir -p ../pdf && mv feuille.pdf "../pdf/$2.pdf"
}

feuilles() {                                   # feuilles <td ou td-en> <polycopié dont viennent les numéros de chapitre>
  local pre=mecencli- td="TD" tds="TD" corr=", corrigé" corrs=", corrigés" n=0 k=1 debut="" nom="" enonces="" liens="" liensc="" quoi page suite fin
  if [ "$1" = td-en ]; then pre=mecencli-en- td="Exercise" tds="Exercises" corr=", with solution" corrs=", with solutions"; fi
  [ -f "$2.aux" ] || compile "$2"
  compile "$1" "" '\relax'
  # le fichier .aux dit où chaque feuille commence : « enonce 3 td2-deformations », « corrige 4 td2-deformations »… « fin 13 - »
  while read -r quoi page suite; do
    fin=$((page - 1))
    if [ "$quoi" = corrige ]; then             # l'énoncé est complet
      feuille "$1" "$pre$nom" "$td $n" "$debut-$fin" "1/$nom"
      enonces="$enonces,$debut-$fin" liens="$liens,$k/$nom" k=$((k + page - debut))
    else                                       # le corrigé précédent est complet, un autre énoncé commence
      [ -z "$nom" ] || feuille "$1" "$pre$nom-corrige" "$td $n$corr" "$debut-$fin" "1/$nom"
      [ "$quoi" = fin ] && break
      n=$((n + 1)) debut=$page nom=$suite liensc="$liensc,$page/$suite"
    fi
  done < <(sed -n 's/^\\feuille{\(.*\)}$/\1/p' "$1.aux")
  feuille "$1" "${pre}td-enonces" "$tds 1–$n" "${enonces#,}" "${liens#,}"
  feuille "$1" "${pre}td-corriges" "$tds 1–$n$corrs" "-" "${liensc#,}"
  echo "-> teaching/mecencli/pdf/${pre}td*.pdf ($((2 * n + 2)) fichiers)"
}
rm -f erreur.txt
case "${1:-tout}" in tout|site|fr) compile poly mecencli-cours-complet ;; esac
case "${1:-tout}" in tout|site|en) compile poly-en mecencli-en-cours-complet ;; esac
case "${1:-tout}" in tout|site|td) feuilles td poly; feuilles td-en poly-en ;; esac
case "${1:-tout}" in tout|profs|prof) compile prof mecencli-cours-prof ;; esac
case "${1:-tout}" in tout|profs|prof-en) compile prof-en mecencli-en-cours-prof ;; esac
impression() {                                 # impression <-en ou rien> <-prof ou rien> <préfixe des PDF> <titre>
  local f nom def avant=""
  [ -z "$tranche" ] || avant="\\def\\tranche{$tranche}"
  for f in A4 B5; do
    nom="impression$2-$f$1" def="\\def\\formatpapier{$f}"
    [ -z "$2" ] || def="$def\\def\\versionprof{}"
    [ $f = A4 ] || def="$def\\def\\versionBcinq{}"
    compile "impression$1" "" "$def" "$nom"
    # les pages, décalées vers l'extérieur pour la reliure ; en B5, mises au format
    if ! pdflatex -interaction=nonstopmode -halt-on-error -jobname="reduire-$nom" "$def\\def\\source{$nom}\\def\\titre{$4}\\input{outils/reduire}" >/dev/null; then
      echo "Erreur LaTeX (détails dans reduire-$nom.log)"; echo "reduire-$nom.log" >erreur.txt; exit 1
    fi
    mkdir -p ../pdf && mv "reduire-$nom.pdf" "../pdf/$3impression-$f-interieur.pdf"
    echo "-> teaching/mecencli/pdf/$3impression-$f-interieur.pdf"
    compile "couverture$1" "$3impression-$f-couverture" "$def\\def\\interieur{$nom}$avant" "couverture-$nom"
  done
}
case "${1:-tout}" in tout|profs|impression)    # quatre à la fois : huit intérieurs et huit couvertures
  impression "" "" mecencli- "Introduction à la mécanique des milieux continus" & a=$!
  impression -en "" mecencli-en- "Introduction to Continuum Mechanics" & b=$!
  impression "" -prof mecencli-prof- "Introduction à la mécanique des milieux continus, version enseignant.e" & c=$!
  impression -en -prof mecencli-en-prof- "Introduction to Continuum Mechanics, teacher's version" & d=$!
  rate=0; for p in $a $b $c $d; do wait $p || rate=1; done; [ $rate = 0 ] || exit 1 ;;
esac
