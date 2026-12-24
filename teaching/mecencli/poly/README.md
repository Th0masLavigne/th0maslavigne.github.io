# Polycopié du cours MECENCLI

Le support papier du cours, en LaTeX : les sept chapitres du site avec tous les calculs intermédiaires, les questions, les six TD
et leurs corrigés. Il se lit seul : ni séances, ni renvois aux diapositives, ni consignes de cours dans le texte des étudiants.
Il a son **propre texte** : une correction faite dans les pages `.qmd` du site n'y passe pas toute seule.

Quatre PDF en sortent, refaits par la publication du site à chaque `push` qui les concerne :

| PDF | Pour | Où |
|---|---|---|
| `mecencli-cours-complet.pdf` | les étudiants | sur le site |
| `mecencli-en-cours-complet.pdf` | les étudiants, en anglais (textes dans `en/`) | sur le site |
| `mecencli-cours-prof.pdf` | le professeur | branche [`poly-prof`](https://github.com/Th0masLavigne/th0maslavigne.github.io/tree/poly-prof) du dépôt : [télécharger](https://github.com/Th0masLavigne/th0maslavigne.github.io/raw/poly-prof/mecencli-cours-prof.pdf) |
| `mecencli-en-cours-prof.pdf` | le professeur, en anglais | même branche : [télécharger](https://github.com/Th0masLavigne/th0maslavigne.github.io/raw/poly-prof/mecencli-en-cours-prof.pdf) |

La version du professeur a les mêmes pages que celle des étudiants, avec le numéro des diapositives dans la marge et, à la fin, la trame
des quatre séances : ce qui s'écrit au tableau, ce qui est à l'écran, à quelle page. Rien sur le site n'y mène, mais le dépôt est public :
qui le parcourt peut la trouver.

## Modifier le texte

1. Changer le texte dans `chapitres/` (ou `td/`, `annexes/`), et la même ligne dans `en/chapitres/`… pour l'anglais.
2. Pousser. La publication du site compile les quatre PDF, met ceux des étudiants en ligne et range ceux du professeur dans la branche `poly-prof`.

Les fichiers français et anglais ont les mêmes noms et les mêmes numéros de ligne. `compiler.sh` prévient si l'un des deux a un calcul,
une question ou une formule de plus que l'autre.

La publication ne recompile que si `poly/` ou un diaporama français a changé (environ cinq minutes de plus, contre quelques secondes
sinon). En cas d'erreur LaTeX, le site est publié avec le PDF précédent, et la publication se termine en échec : l'onglet
« Actions » de GitHub donne le fichier et la ligne.

Pour relire avant de pousser, avec TeX Live ou MacTeX complet :

```bash
teaching/mecencli/poly/outils/compiler.sh       # quatre minutes environ, écrit les quatre PDF dans teaching/mecencli/pdf/
teaching/mecencli/poly/outils/compiler.sh fr    # un seul : fr, en, prof ou prof-en
```

Ces PDF ne sont pas versionnés : ceux du site sont toujours refaits à partir des sources.

| Fichier | Contenu |
|---------|---------|
| `poly.tex` | document maître ; `poly-en.tex` : la version anglaise ; `prof.tex`, `prof-en.tex` : celles du professeur |
| `poly.sty` | mise en page, couleurs, notations (`\vect`, `\tens`, `\trans`…), blocs |
| `chapitres/1-introduction.tex` … `7-croissance-remodelage.tex` | les sept chapitres |
| `td/enonces.tex`, `td/corriges.tex` | les six TD |
| `annexes/` | couverture et « Comment lire ce document », outils mathématiques, glossaire, quatrième de couverture |
| `en/` | les textes anglais, avec les mêmes noms de fichiers |
| `figures/carte-*.pdf` | cartographies, calculées par `outils/cartes.py` |
| `figures/site/` | figures du site, converties en PDF par `outils/figures.py` |
| `figures/en/` | les mêmes, avec les textes en anglais |
| `diapos.tex` | numéros des diapositives, écrit par `outils/diapos.py` (lancé par `compiler.sh`) |
| `outils/coherence.py` | vérifie que le texte suit les diaporamas, et l'anglais le français (lancé par `compiler.sh`) |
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
Le nom « Pas à pas » se change en un seul endroit : `\nompasapas`, dans `poly.sty`. Les autres mots fixes de la mise en page
(« Objectifs », « Mes notes »…) y sont aussi, sous la forme `\dire{français}{anglais}`.

## Garder le polycopié et les diaporamas d'accord

Le polycopié suit les diaporamas dans l'ordre. `\ecran` et le 2e argument de `pasapas` désignent une diapositive par son
`data-menu-title` ; `\seance{n}`, en tête de certains chapitres, dit quelle séance commence. Rien de cela ne se voit dans la version
des étudiants. Les numéros se mettent à jour quand on ajoute une diapositive, la compilation s'arrête si une diapositive citée
n'existe plus, et `compiler.sh` prévient si une diapositive manque dans le polycopié ou n'y est pas à sa place.

## Mise en page

Noir, gris et **une seule couleur** (`accent`, dans `poly.sty`), réservée aux schémas, sauf pour les images du chapitre 1, qui gardent
les leurs. La couleur montre la grandeur que l'on regarde (force,
contrainte, déplacement, courbe étudiée). Le texte et les formules restent noirs. Rien ne doit dépendre de la couleur seule :
une étiquette, un trait plus épais ou un tireté dit la même chose, pour que le document se lise imprimé en noir et blanc.
Dans une cartographie, la compression va du blanc au noir (lignes tiretées), la traction du blanc au rouge (lignes pleines).

**Lignes.** `poly.sty` empêche les coupures dans une formule, les signes (=, +, :…) en début de ligne, « = » en fin de ligne et les mots
seuls en fin de paragraphe. Entre un nombre et son unité, écrire un espace insécable : `12~mm`.

**Pages.** Un titre n'est jamais seul en bas de page : `\partie` et `\subsection` gardent de la place sous eux (`\partie[52mm]{…}` pour la
régler). Une figure et les étapes à côté d'elle ne se coupent pas : pour éviter un grand blanc avant un pas à pas, mettre les dernières
étapes sous la figure, dans un second `\begin{etapes}[beginpenalty=0,start=3]`.

**Impression en livret.** Chaque chapitre commence sur une page de droite (`\droite`), les TD, les corrigés et les annexes aussi. Il finit
par des lignes et des pages de notes (`\notes`), en nombre voulu pour que le suivant tombe à droite. Le document finit par quatre à sept
pages de notes (`\notesfin`) : juste ce qu'il faut pour que le total, quatrième de couverture comprise, soit un multiple de quatre.
