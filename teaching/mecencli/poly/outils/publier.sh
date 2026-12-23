#!/bin/bash
# Lancé par la publication du site (.github/workflows/publish.yml), avant « quarto render ».
# Range le polycopié à jour dans teaching/mecencli/pdf/ :
#   - rien n'a changé dans poly/ ni dans les diaporamas : le PDF déjà en ligne est repris (quelques secondes) ;
#   - sinon LaTeX est installé et le polycopié compilé (quelques minutes).
# Si la compilation échoue, le PDF déjà en ligne reste en place et le script sort en erreur : le site est
# publié quand même, et la publication se termine en échec pour prévenir.
# Sur son ordinateur, utiliser compiler.sh.
set -uo pipefail
cd "$(dirname "$0")/../../../.." || exit 1
PDF=teaching/mecencli/pdf/mecencli-cours-complet.pdf
CLE=teaching/mecencli/pdf/mecencli-cours-complet.cle      # empreinte des sources du PDF, publiée avec lui

# Ce dont dépend le PDF : les fichiers de poly/ (sauf la notice) et les diaporamas français (numéros des diapositives)
sources=$(git ls-files -s -- teaching/mecencli/poly 'teaching/mecencli-slides/seance-*.qmd' ':(exclude)teaching/mecencli/poly/README.md')
[ "$(wc -l <<<"$sources")" -gt 20 ] || { echo "::error::publier.sh ne trouve pas les sources du polycopié"; exit 1; }
cle=$(sha256sum <<<"$sources" | cut -d' ' -f1)

mkdir -p teaching/mecencli/pdf
if git fetch -q --depth 1 origin gh-pages; then
  git show "FETCH_HEAD:$PDF" >"$PDF" 2>/dev/null || rm -f "$PDF"
  git show "FETCH_HEAD:$CLE" >"$CLE" 2>/dev/null || rm -f "$CLE"
fi
if [ -s "$PDF" ] && [ "$(cat "$CLE" 2>/dev/null)" = "$cle" ]; then
  echo "Polycopié inchangé : le PDF en ligne est repris."
  exit 0
fi

if ! command -v latexmk >/dev/null; then
  echo "Installation de LaTeX…"
  sudo apt-get update -qq &&
  sudo apt-get install -y -qq --no-install-recommends latexmk texlive-luatex texlive-latex-extra texlive-fonts-extra \
    texlive-lang-french texlive-pictures tex-gyre fonts-texgyre fonts-texgyre-math >/dev/null || exit 1
fi

if bash teaching/mecencli/poly/outils/compiler.sh etudiant; then
  echo "$cle" >"$CLE"
else
  # montre l'erreur dans le résumé de la publication, au bon fichier et à la bonne ligne
  sed -nE 's#^(\./)?([^ :]+\.(tex|sty)):([0-9]+): (.*)#::error file=teaching/mecencli/poly/\2,line=\4::Polycopié non compilé : \5#p' teaching/mecencli/poly/poly.log | head -1
  exit 1
fi
