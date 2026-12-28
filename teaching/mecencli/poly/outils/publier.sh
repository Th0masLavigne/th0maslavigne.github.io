#!/bin/bash
# Lancé par la publication du site (.github/workflows/publish.yml), avant « quarto render ».
#   - le polycopié des étudiants et les feuilles de TD, en français et en anglais, sont rangés dans teaching/mecencli/pdf/ :
#     Quarto les copie sur le site ;
#   - celui du professeur, et de quoi faire relier les deux versions (couverture avec tranche, pages intérieures), en français et en
#     anglais, vont dans la branche « poly-prof » du dépôt, et pas sur le site.
# Si rien n'a changé dans poly/ ni dans les diaporamas, les PDF déjà en ligne sont repris (quelques secondes) ;
# sinon LaTeX est installé et ce qui manque est compilé (quelques minutes).
# Si une compilation échoue, les PDF déjà en ligne restent en place et le script sort en erreur : le site est
# publié quand même, et la publication se termine en échec pour prévenir.
# Sur son ordinateur, utiliser compiler.sh.
set -uo pipefail
cd "$(dirname "$0")/../../../.." || exit 1
PDF=teaching/mecencli/pdf
FR=$PDF/mecencli-cours-complet.pdf
EN=$PDF/mecencli-en-cours-complet.pdf
TD=$(for pre in mecencli- mecencli-en-; do   # les feuilles de TD : énoncés et corrigés, un par un puis les six ensemble
  for t in td1-contraintes td2-deformations td3-petites-grandes td4-artere td5-identification td6-concentration; do
    echo "$PDF/$pre$t.pdf $PDF/$pre$t-corrige.pdf"; done; echo "$PDF/${pre}td-enonces.pdf $PDF/${pre}td-corriges.pdf"; done)
CLE=$PDF/mecencli-cours-complet.cle      # empreinte des sources des PDF du site, publiée avec eux
BRANCHE=poly-prof                        # un seul commit, remplacé à chaque fois : l'historique du dépôt ne grossit pas

# Ce dont dépendent les PDF : les fichiers de poly/ (sauf la notice) et les diaporamas français (numéros des diapositives)
sources=$(git ls-files -s -- teaching/mecencli/poly 'teaching/mecencli-slides/seance-*.qmd' ':(exclude)teaching/mecencli/poly/README.md')
[ "$(wc -l <<<"$sources")" -gt 20 ] || { echo "::error::publier.sh ne trouve pas les sources du polycopié"; exit 1; }
cle=$(sha256sum <<<"$sources" | cut -d' ' -f1)

# qu'est-ce qui est déjà à jour ?
mkdir -p "$PDF"
if git fetch -q --depth 1 origin gh-pages; then
  for f in $FR $EN $TD $CLE; do git show "FETCH_HEAD:$f" >"$f" 2>/dev/null || rm -f "$f"; done
fi
site=non; [ "$(cat "$CLE" 2>/dev/null)" = "$cle" ] && site=oui
for f in $FR $EN $TD; do [ -s "$f" ] || site=non; done
profs=non; git fetch -q --depth 1 origin "$BRANCHE" 2>/dev/null && [ "$(git show FETCH_HEAD:empreinte 2>/dev/null)" = "$cle" ] && profs=oui
[ $site = oui ] && echo "Polycopié des étudiants et TD inchangés : les PDF en ligne sont repris."
[ $profs = oui ] && echo "Polycopié du professeur inchangé."
[ $site = oui ] && [ $profs = oui ] && exit 0

if ! command -v latexmk >/dev/null; then
  echo "Installation de LaTeX…"
  sudo apt-get update -qq &&
  sudo apt-get install -y -qq --no-install-recommends latexmk texlive-luatex texlive-latex-extra texlive-fonts-extra \
    texlive-lang-french texlive-pictures tex-gyre fonts-texgyre fonts-texgyre-math >/dev/null || exit 1
fi

compiler() {                             # en cas d'échec, montre l'erreur dans le résumé de la publication, au bon fichier et à la bonne ligne
  bash teaching/mecencli/poly/outils/compiler.sh "$1" && return
  sed -nE 's#^(\./)?([^ :]+\.(tex|sty)):([0-9]+): (.*)#::error file=teaching/mecencli/poly/\2,line=\4::Polycopié non compilé : \5#p' "teaching/mecencli/poly/$(cat teaching/mecencli/poly/erreur.txt 2>/dev/null || echo poly.log)" | head -1
  exit 1
}

if [ $site = non ]; then
  compiler site
  echo "$cle" >"$CLE"
fi

if [ $profs = non ]; then
  compiler profs
  if [ -z "${GITHUB_ACTIONS:-}" ]; then echo "Hors de GitHub : la branche $BRANCHE n'est pas mise à jour."; exit 0; fi
  depot=https://github.com/${GITHUB_REPOSITORY:-Th0masLavigne/th0maslavigne.github.io}
  notice="# Polycopié du cours MECENCLI, version enseignant.e

Les pages des étudiants, avec le numéro des diapositives dans la marge et, à la fin, la trame des quatre séances.

- [en français]($depot/raw/$BRANCHE/mecencli-cours-prof.pdf)
- [en anglais]($depot/raw/$BRANCHE/mecencli-en-cours-prof.pdf)

## Pour faire imprimer et relier

| | A4 | B5 |
|---|---|---|
| Étudiants, en français | [couverture]($depot/raw/$BRANCHE/mecencli-impression-A4-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-impression-A4-interieur.pdf) | [couverture]($depot/raw/$BRANCHE/mecencli-impression-B5-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-impression-B5-interieur.pdf) |
| Étudiants, en anglais | [couverture]($depot/raw/$BRANCHE/mecencli-en-impression-A4-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-en-impression-A4-interieur.pdf) | [couverture]($depot/raw/$BRANCHE/mecencli-en-impression-B5-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-en-impression-B5-interieur.pdf) |
| Enseignant.e, en français | [couverture]($depot/raw/$BRANCHE/mecencli-prof-impression-A4-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-prof-impression-A4-interieur.pdf) | [couverture]($depot/raw/$BRANCHE/mecencli-prof-impression-B5-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-prof-impression-B5-interieur.pdf) |
| Enseignant.e, en anglais | [couverture]($depot/raw/$BRANCHE/mecencli-en-prof-impression-A4-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-en-prof-impression-A4-interieur.pdf) | [couverture]($depot/raw/$BRANCHE/mecencli-en-prof-impression-B5-couverture.pdf) · [intérieur]($depot/raw/$BRANCHE/mecencli-en-prof-impression-B5-interieur.pdf) |

L'intérieur s'imprime recto verso, à 100 % (« taille réelle », sans ajustement à la page). Ses marges sont plus larges du côté de la reliure. Le B5 (176 x 250 mm) est recomposé, avec un texte
de 10 pt : ses pages n'ont pas les mêmes numéros qu'en A4. La couverture porte la quatrième, la
tranche et la première, avec 3 mm de fond perdu et les traits de coupe et de pli. L'épaisseur de la tranche est calculée pour du papier
de 80 g/m² ; si l'imprimeur en donne une autre : \`teaching/mecencli/poly/outils/compiler.sh impression 5,2\` (en millimètres).

Branche écrite par la publication du site (\`teaching/mecencli/poly/outils/publier.sh\`), à partir de $(git rev-parse --short HEAD). Ne pas la modifier à la main."
  # un commit sans parent, fait dans un index à part : le dossier de travail n'est pas touché
  export GIT_INDEX_FILE; GIT_INDEX_FILE=$(mktemp -u)
  ajoute() { git update-index --add --cacheinfo "100644,$(git hash-object -w --stdin),$1"; }
  ajoutepdf() { local f; for f in "$@"; do ajoute "$f" <"$PDF/$f" || return 1; done; }
  if ajoutepdf mecencli-{,en-}{cours-prof,{,prof-}impression-{A4,B5}-{couverture,interieur}}.pdf &&
     ajoute README.md <<<"$notice" && ajoute empreinte <<<"$cle" &&
     arbre=$(git write-tree) &&
     commit=$(git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
       commit-tree "$arbre" -m "Polycopié, version enseignant.e, d'après $(git rev-parse --short HEAD)") &&
     git push -q -f origin "$commit:refs/heads/$BRANCHE"; then
    echo "Polycopié du professeur : $depot/tree/$BRANCHE"
  else
    echo "::error::Le polycopié du professeur est compilé, mais n'a pas pu être envoyé dans la branche $BRANCHE"
    rm -f "$GIT_INDEX_FILE"; exit 1
  fi
  rm -f "$GIT_INDEX_FILE"
fi
# les PDF du professeur et de l'impression ne vont pas sur le site
rm -f "$PDF"/mecencli-{,en-}{cours-prof,{,prof-}impression-{A4,B5}-{couverture,interieur}}.pdf
