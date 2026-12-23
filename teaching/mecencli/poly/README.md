# Polycopié du cours MECENCLI

Le support papier du cours, en LaTeX : les sept chapitres du site avec tous les calculs intermédiaires, les questions, les six TD
et leurs corrigés. Il se lit seul : ni séances, ni renvois aux diapositives, ni consignes de cours dans le texte des étudiants.
Il a son **propre texte** : une correction faite dans les pages `.qmd` du site n'y passe pas toute seule.

Deux versions sortent des mêmes sources, avec les mêmes pages :

| PDF (dans `teaching/mecencli/pdf/`) | Pour | En plus |
|---|---|---|
| `mecencli-cours-complet.pdf` | les étudiants, en ligne | |
| `mecencli-cours-prof.pdf` | le professeur, jamais publié | le numéro des diapositives dans la marge et, au début, la trame des quatre séances : ce qui s'écrit au tableau, ce qui est à l'écran, à quelle page |

## Modifier le texte

1. Changer le texte dans `chapitres/` (ou `td/`, `annexes/`).
2. Pousser. La publication du site compile la version des étudiants et la met en ligne.

Elle ne la recompile que si `poly/` ou un diaporama français a changé (environ quatre minutes de plus, contre quelques secondes
sinon). En cas d'erreur LaTeX, le site est publié avec le PDF précédent, et la publication se termine en échec : l'onglet
« Actions » de GitHub donne le fichier et la ligne.

Pour relire avant de pousser, et pour obtenir la version du professeur, avec TeX Live ou MacTeX complet :

```bash
teaching/mecencli/poly/outils/compiler.sh     # deux minutes environ, écrit les deux PDF dans teaching/mecencli/pdf/
```

Ces PDF ne sont pas versionnés : celui du site est toujours refait à partir des sources.

| Fichier | Contenu |
|---------|---------|
| `poly.tex` | document maître ; `prof.tex` : la version du professeur |
| `poly.sty` | mise en page, couleurs, notations (`\vect`, `\tens`, `\trans`…), blocs |
| `chapitres/1-introduction.tex` … `7-croissance-remodelage.tex` | les sept chapitres |
| `td/enonces.tex`, `td/corriges.tex` | les six TD |
| `annexes/` | couverture et « Comment lire ce document », outils mathématiques, glossaire |
| `figures/carte-*.pdf` | cartographies, calculées par `outils/cartes.py` |
| `figures/site/` | figures du site mises en gris et converties en PDF par `outils/figures.py` |
| `diapos.tex` | numéros des diapositives, écrit par `outils/diapos.py` (lancé par `compiler.sh`) |
| `outils/coherence.py` | vérifie que le texte suit les diaporamas (lancé par `compiler.sh`) |
| `outils/publier.sh` | ce que lance la publication (`.github/workflows/publish.yml`) |

## Écrire

```latex
\chapitre{Titre}{clé}{page-du-site.html}{Question ?}{Objectifs}   % ouvre un chapitre ; \ref{ch:clé} y renvoie
\partie{Titre de la partie}                      % section
\begin{pasapas}{Titre}{3 · Au tableau : T}       % calcul détaillé ; 2e argument : la diapositive qui récapitule, ou vide
  \begin{etapes}\item … \end{etapes}             % étapes numérotées
\end{pasapas}
\ecran{1}{1 · Tissus}{texte court}               % en début de paragraphe : la diapositive de la séance 1 à montrer ici
\begin{essentiel}[Titre] … \end{essentiel}       % résultat à retenir
\begin{attention}[Titre] … \end{attention}
\begin{cas}{l'artère …} … \end{cas}              % cas d'étude
\begin{plusloin}{Titre} … \end{plusloin}         % petits caractères
\question{…}    \reponse{3}{…}                   % réponses groupées en fin de chapitre
\cadre{formule}                                  % résultat encadré
```

Le texte s'adresse à quelqu'un qui lit seul : renvoyer à un chapitre, à une page ou à un « pas à pas », jamais à une séance.
Le nom « Pas à pas » se change en un seul endroit : `\nompasapas`, dans `poly.sty`.

## Garder le polycopié et les diaporamas d'accord

Le polycopié suit les diaporamas dans l'ordre. `\ecran` et le 2e argument de `pasapas` désignent une diapositive par son
`data-menu-title` ; `\seance{n}`, en tête de certains chapitres, dit quelle séance commence. Rien de cela ne se voit dans la version
des étudiants. Les numéros se mettent à jour quand on ajoute une diapositive, la compilation s'arrête si une diapositive citée
n'existe plus, et `compiler.sh` prévient si une diapositive manque dans le polycopié ou n'y est pas à sa place.

## Mise en page

Noir, gris et **une seule couleur** (`accent`, dans `poly.sty`), réservée aux schémas : la grandeur que l'on regarde (force,
contrainte, déplacement, courbe étudiée). Le texte et les formules restent noirs. Rien ne doit dépendre de la couleur seule :
une étiquette, un trait plus épais ou un tireté dit la même chose, pour que le document se lise imprimé en noir et blanc.
Dans une cartographie, la compression va du blanc au noir (lignes tiretées), la traction du blanc au rouge (lignes pleines).
