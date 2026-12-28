# Polycopié du cours MECENCLI

Le support papier du cours, en LaTeX : les sept chapitres du site avec tous les calculs intermédiaires, les questions, les six TD
et leurs corrigés. Il se lit seul : ni séances, ni renvois aux diapositives, ni consignes de cours dans le texte des étudiants.
Il a son **propre texte** : une correction faite dans les pages `.qmd` du site n'y passe pas toute seule.

Des PDF en sortent, refaits par la publication du site à chaque `push` qui les concerne :

| PDF | Pour | Où |
|---|---|---|
| `mecencli-cours-complet.pdf` | les étudiants | sur le site |
| `mecencli-en-cours-complet.pdf` | les étudiants, en anglais (textes dans `en/`) | sur le site |
| `mecencli-cours-prof.pdf` | l'enseignant.e | branche [`poly-prof`](https://github.com/Th0masLavigne/th0maslavigne.github.io/tree/poly-prof) du dépôt : [télécharger](https://github.com/Th0masLavigne/th0maslavigne.github.io/raw/poly-prof/mecencli-cours-prof.pdf) |
| `mecencli-td….pdf`, `mecencli-en-td….pdf` | les étudiants : les TD en feuilles, avec ou sans corrigé, un par un ou les six | sur le site |
| `mecencli-en-cours-prof.pdf` | l'enseignant.e, en anglais | même branche : [télécharger](https://github.com/Th0masLavigne/th0maslavigne.github.io/raw/poly-prof/mecencli-en-cours-prof.pdf) |
| `mecencli-impression-A4-couverture.pdf`, `mecencli-impression-A4-interieur.pdf`, les mêmes en `B5` ; `mecencli-en-…`, `mecencli-prof-…` et `mecencli-en-prof-…` pour l'anglais et la version enseignant.e | faire relier le cours | même branche `poly-prof` |

La version enseignant.e a les mêmes pages que celle des étudiants, avec le numéro des diapositives dans la marge et, à la fin, la trame
des quatre séances : ce qui s'écrit au tableau, ce qui est à l'écran, à quelle page. Rien sur le site n'y mène, mais le dépôt est public :
qui le parcourt peut la trouver.

Les feuilles de TD (`td.tex`, `td-en.tex`) reprennent les textes de `td/` : une page d'énoncé, puis une page de corrigé, soit une feuille
recto verso. Elles remplacent l'impression des pages du site, qui, elles, restent interactives.

## Modifier le texte

1. Changer le texte dans `chapitres/` (ou `td/`, `annexes/`), et la même ligne dans `en/chapitres/`… pour l'anglais.
2. Pousser. La publication du site compile les PDF, met ceux des étudiants en ligne et range ceux de l'enseignant.e dans la branche `poly-prof`.

Les fichiers français et anglais ont les mêmes noms et les mêmes numéros de ligne. `compiler.sh` prévient si l'un des deux a un calcul,
une question ou une formule de plus que l'autre.

La publication ne recompile que si `poly/` ou un diaporama français a changé (une dizaine de minutes de plus, contre quelques secondes
sinon). En cas d'erreur LaTeX, le site est publié avec le PDF précédent, et la publication se termine en échec : l'onglet
« Actions » de GitHub donne le fichier et la ligne.

Pour relire avant de pousser, avec TeX Live ou MacTeX complet :

```bash
teaching/mecencli/poly/outils/compiler.sh       # huit minutes environ, écrit tous les PDF dans teaching/mecencli/pdf/
teaching/mecencli/poly/outils/compiler.sh fr    # un seul : fr, en, prof, prof-en, td (feuilles de TD) ou impression (couverture avec tranche, intérieur)
```

Ces PDF ne sont pas versionnés : ceux du site sont toujours refaits à partir des sources.

| Fichier | Contenu |
|---------|---------|
| `poly.tex` | document maître ; `poly-en.tex` : la version anglaise ; `prof.tex`, `prof-en.tex` : la version enseignant.e |
| `poly.sty` | mise en page, couleurs, notations (`\vect`, `\tens`, `\trans`…), blocs |
| `chapitres/1-introduction.tex` … `7-croissance-remodelage.tex` | les sept chapitres |
| `td/enonces.tex`, `td/corriges.tex` | les six TD |
| `td.tex`, `td-en.tex` | les mêmes, en feuilles ; `outils/feuille.tex` en tire un PDF par bouton du site |
| `annexes/` | couverture et « Comment lire ce document », outils mathématiques, glossaire, quatrième de couverture ; `couvertures.tex` : les autres couvertures |
| `figures/couverture-*.pdf` | leurs dessins, sans texte, écrits par `outils/couvertures.py` |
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

**Filets.** Un sous le titre d'un chapitre, un sous la première ligne d'un tableau, et pas d'autre : `\toprule` et `\bottomrule` ne
laissent que leur blanc. Un « pas à pas » est compris entre deux petits carrés noirs, les blancs font le reste.

**Couverture.** `\couverture`, dans `poly.sty`, choisit la première et la quatrième ensemble : 0 le corps coupé, 1 les cercles et les ellipses,
2 les fibres, 3 l'artère, 4 le fémur. La 1 est retenue ; les autres restent disponibles.

**Lignes.** `poly.sty` empêche les coupures dans une formule, les signes (=, +, :…) en début de ligne, « = » en fin de ligne et les mots
seuls en fin de paragraphe. Entre un nombre et son unité, écrire un espace insécable : `12~mm`.

**Pages.** Un titre n'est jamais seul en bas de page : `\partie` et `\subsection` gardent de la place sous eux (`\partie[52mm]{…}` pour la
régler). Une figure et les étapes à côté d'elle ne se coupent pas : pour éviter un grand blanc avant un pas à pas, mettre les dernières
étapes sous la figure, dans un second `\begin{etapes}[beginpenalty=0,start=3]`.

**Faire relier.** `couverture.tex` pose la quatrième, la tranche et la première côte à côte (3 mm de fond perdu, traits de coupe et de
pli, formats rognés écrits dans le PDF) ; `impression.tex` donne les pages intérieures, avec une page de titre et une page de notes à la
place de la couverture. En A4, les pages ont donc les mêmes numéros que le PDF en ligne.
Le B5 (176 × 250 mm) n'est pas une réduction de l'A4, où le texte tomberait à 8,8 pt : `impression.tex` y est recomposé (`\versionBcinq`)
pour un texte de 10 pt une fois imprimé, sur 92 pages au lieu de 80 (96 au lieu de 84 pour la version enseignant.e). Les numéros de page y sont
différents ; les renvois, la table des matières et la trame des séances suivent. Les formules centrées trop larges sont réduites
d'elles-mêmes, `\saut` passe à la ligne avant une formule longue et `\bcinq{en B5}{en A4}` règle le reste.
`outils/reduire.tex` met les pages au format et les décale vers l'extérieur, parce que la colle cache une partie de la marge intérieure :
25 mm dedans et 17 mm dehors en A4, 18 et 12 mm en B5. Dans la version enseignant.e, le décalage est plus petit et les numéros des diapositives
sont dans la marge extérieure. La tranche est calculée d'après le nombre de pages (0,1 mm par feuille, `\epaisseurfeuille`) ;
celle que donne l'imprimeur s'écrit `outils/compiler.sh impression 5,2`. Son texte disparaît sous 3,5 mm.

**Impression en livret.** Chaque chapitre commence sur une page de droite (`\droite`), les TD, les corrigés et les annexes aussi. Il finit
par des lignes et des pages de notes (`\notes`), en nombre voulu pour que le suivant tombe à droite. Le document finit par quatre à sept
pages de notes (`\notesfin`) : juste ce qu'il faut pour que le total, quatrième de couverture comprise, soit un multiple de quatre.
