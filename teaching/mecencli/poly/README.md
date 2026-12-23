# Polycopié du cours MECENCLI

Le support papier du cours, en LaTeX : ce qui s'écrit au tableau pendant les quatre séances, dans l'ordre et avec les
calculs intermédiaires, les renvois aux diapositives projetées, les questions, les six TD et leurs corrigés.
Il a son **propre texte** : une correction faite dans les pages `.qmd` du site n'y passe pas toute seule.

## Modifier le texte

1. Changer le texte dans `seances/seance1.tex` … `seance4.tex` (ou `td/`, `annexes/`).
2. Pousser. La publication du site compile le polycopié et le met en ligne.

Elle ne le recompile que si `poly/` ou un diaporama français a changé (environ quatre minutes de plus, contre quelques secondes
sinon). En cas d'erreur LaTeX, le site est publié avec le PDF précédent, et la publication se termine en échec : l'onglet
« Actions » de GitHub donne le fichier et la ligne.

Pour relire avant de pousser, avec TeX Live ou MacTeX complet :

```bash
teaching/mecencli/poly/outils/compiler.sh     # environ une minute, écrit teaching/mecencli/pdf/mecencli-cours-complet.pdf
```

Ce PDF n'est pas versionné : celui du site est toujours refait à partir des sources.

| Fichier | Contenu |
|---------|---------|
| `poly.tex` | document maître |
| `poly.sty` | mise en page, couleurs, notations (`\vect`, `\tens`, `\trans`…), blocs |
| `seances/seance1.tex` … `seance4.tex` | les quatre séances |
| `td/enonces.tex`, `td/corriges.tex` | les six TD |
| `annexes/` | couverture et mode d'emploi, outils mathématiques, glossaire |
| `figures/carte-*.pdf` | cartographies, calculées par `outils/cartes.py` |
| `figures/site/` | figures du site mises en gris et converties en PDF par `outils/figures.py` |
| `diapos.tex` | numéros des diapositives, écrit par `outils/diapos.py` (lancé par `compiler.sh`) |
| `outils/publier.sh` | ce que lance la publication (`.github/workflows/publish.yml`) |

## Écrire

```latex
\partie[nouveau]{Titre de la partie}            % section, inscrite dans « Le fil de la séance »
\begin{tableau}{Titre}{3 · Au tableau : T}      % entre deux filets ; 2e argument : la diapositive qui récapitule, ou vide
  \begin{etapes}\item … \end{etapes}            % étapes numérotées du calcul
\end{tableau}
\ecran{1}{1 · Tissus}{texte court}              % renvoi « diapo 4 », au début d'un paragraphe
\begin{essentiel}[Titre] … \end{essentiel}      % résultat à retenir
\begin{attention}[Titre] … \end{attention}
\begin{cas}{l'artère …} … \end{cas}             % cas d'étude
\begin{plusloin}{Titre} … \end{plusloin}        % petits caractères
\question{…}    \reponse{3}{…}                  % réponses groupées en fin de séance
\cadre{formule}                                 % résultat encadré
```

Une diapositive est désignée par son `data-menu-title` : son numéro se met à jour si l'on en ajoute, et la compilation
s'arrête si le titre n'existe plus. « Le fil de la séance » (la page d'ouverture) se construit tout seul.

## Mise en page

Noir, gris et **une seule couleur** (`accent`, dans `poly.sty`), réservée aux schémas : la grandeur que l'on regarde (force,
contrainte, déplacement, courbe étudiée). Le texte et les formules restent noirs. Rien ne doit dépendre de la couleur seule :
une étiquette, un trait plus épais ou un tireté dit la même chose, pour que le document se lise imprimé en noir et blanc.
Dans une cartographie, la compression va du blanc au noir (lignes tiretées), la traction du blanc au rouge (lignes pleines).
