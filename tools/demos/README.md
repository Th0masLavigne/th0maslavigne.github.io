# Les figures animées de la page « Projects »

Calcul, limites et modification de chaque animation.
Ce dossier contient les calculs ; il n'est pas publié sur le site. Ce qui est publié est dans `resources/demos/`.

| Figure | Ce qui est calculé | Où | Résultat publié ? |
|---|---|---|---|
| Peau sous pression | poromécanique à deux compartiments, 2D | en direct, dans le navigateur | non : version 2D réduite du modèle publié, mêmes paramètres |
| Gel et cellules | réseau de ressorts | en direct, dans le navigateur | non : illustration du principe |
| Liquide poreux | champs éléments finis de l'article, plus un écoulement de Stokes | à l'avance | **oui** pour le liquide poreux, non pour le liquide ordinaire |
| Micromodèle | percolation d'invasion | à l'avance | la géométrie oui, le remplissage non |
| Cornée | éléments finis, grandes déformations | à l'avance | non : ordres de grandeur |
| Cerveau | éléments finis 3D, croissance | à l'avance (film) | non : illustration du mécanisme |

Ce sont des illustrations. Deux modèles simplifiés tournent en direct dans
la page, les autres ont été calculés avant et la page les rejoue. Les résultats sont dans les articles.

---

## 1. Fonctionnement commun

- `projects/projects.yml` : la ligne `demo: "skin-press"` remplace l'image du projet par la figure. Enlever la ligne
  suffit pour revenir à l'image.
- `resources/templates/projects.ejs` : le HTML de chaque figure (boutons, légende, phrase de source).
- `resources/demos/<nom>/demo.js` : le dessin et les boutons. `data.js` : les champs calculés à l'avance.
- `resources/demos/sim-demo.css` (peau : `skin-press/demo.css`) : les couleurs, en clair et en sombre.

Le dessin est fait dans un `<canvas>`, sans aucune bibliothèque. Une figure démarre quand elle approche de l'écran,
s'arrête quand elle en sort, et reste fixe si le visiteur a demandé moins d'animations (`prefers-reduced-motion`).
Les champs de `data.js` sont des entiers sur 8 ou 16 bits en base64 ; l'en-tête du fichier donne les unités.

**Changer un texte** : les phrases qui changent pendant l'animation sont en haut de `demo.js` (`TEXT` ou `say3`), les
autres dans `projects.ejs`. **Si une figure reste vide** : ouvrir la console du navigateur, l'erreur y est écrite.

---

## 2. Peau sous pression (`skin-press`)

**Description.** Coupe de peau sur l'os, sous une sonde laser. À l'appui, le liquide interstitiel prend la charge, sa
pression monte et pince les vaisseaux, le sang s'arrête. Au relâchement, les vaisseaux se rouvrent et le débit dépasse un
moment sa valeur de repos.

**Le modèle** (`model.js`). Quatre inconnues par nœud : déplacements `ux`, `uy`, pression interstitielle `pl`, pression
sanguine `pb`.

- Équilibre du tissu, avec la contrainte effective et la pression moyenne `(1 − εb) pl + εb pb`.
- Conservation de la masse de chaque fluide, avec une loi de Darcy pour chacun.
- Ouverture des vaisseaux : `εb = εb0 (1 − 2/π · atan((pl − pb)/K))`. Quand `pl` dépasse `pb`, ils se ferment.
- Perméabilité vasculaire : `kb = kb0 (εb/εb0)^α`. Avec α = 5, fermer un peu les vaisseaux coupe presque le débit.

Coupe de 12 × 4 mm, déformations planes, petites déformations, 32 × 10 éléments Q1, Euler implicite avec un pas de 1 s.
Le système est résolu en direct ; 1 s à l'écran vaut 8 s de tissu.

**Les paramètres** sont ceux de `3D_Phalanx/Finite_Element_Files/main_finger.py`, dans le dépôt
`2-compartment-poromechanical-and-LDF-measurement` : E = 100 kPa, ν = 0,42, kl = 10⁻¹³ m², kb = 10⁻⁹ m², viscosités de
1 Pa·s, α = 5, K = π/2 kPa, εb0 = 0,08, pression sanguine de 4 kPa. Bouton « Firm » : 31,6 kPa, la charge de ce
fichier. « Light » : la moitié.

**Ordres de grandeur, appui ferme.** Pression interstitielle sous la sonde : 2,2 kPa au repos, 7,9 au plus haut, 5,6 au
bout de 26 s. Débit : 0, puis 143 % du repos au relâchement.

**Ce qui est simplifié.** 2D au lieu du doigt en 3D ; la charge monte en 2 s, pas en une vingtaine ; les vaisseaux
dessinés sont un décor (leur largeur vient du calcul, pas leur tracé) ; le mouvement des points bleus est agrandi
40 fois, car le vrai serait invisible. Les points restent entre les vaisseaux et glissent le long de leurs parois ; en
3D, le liquide les contournerait. Les flèches montrent la poussée du liquide sur les parois : leur longueur suit la
hausse de `pl`.

**Modifier.** Les paramètres sont sur les deux premières lignes de `SkinModel`. Ensuite, lancer
`node tools/demos/skin-press/check.js` et recopier `CONTROL` et `PMAX` dans `demo.js`. `CONTROL` est le débit sans appui :
l'état de départ n'est pas tout à fait à l'équilibre, et la courbe est tracée par rapport à cette dérive.

---

## 3. Gel et cellules (`gel-contraction`)

**Description.** Nappe de collagène vue de dessus, avec des cellules qui tirent. Libre, elle rétrécit. Tenue par
douze piliers, elle se tend. Les deux côtés coupés, il reste quatre piliers et les cellules s'alignent entre eux.
C'est le montage de Mostert et al., 2026.

**Le modèle.** 25 × 25 nœuds reliés par des ressorts plus raides en traction qu'en compression (les fibres flambent).
62 cellules tirent chacune sur les nœuds voisins, le long de leur axe, et tournent peu à peu vers la direction la plus
étirée autour d'elles. Les piliers sont des ressorts. Il n'y a pas d'inertie : la vitesse est proportionnelle à la force.

**Limites.** Ce n'est pas le modèle triphasique du projet : ni pression de fluide, ni diffusion, ni
prolifération ; les gouttes qui sortent sont dessinées à partir de la perte de surface. Les réglages ont été choisis à
l'œil, donc aucun chiffre n'est affiché.

**Modifier** (`demo.js`). Force des cellules : `T = .38`. Nombre de cellules : `62`. Vitesse de rotation : `m.turn(.018)`.
Raideur des piliers : `3.4`. Piliers : boucle `pillars`.

---

## 4. Liquide poreux (`porous-liquid`)

**Description.** Le même canal deux fois, au même débit, avec un cul-de-sac vers le haut. Le liquide ordinaire passe
dessous. Le liquide poreux y monte : son squelette s'y compacte et en chasse 12 % du liquide.

**Le modèle.** À droite, les champs de la simulation `Channel/Croix_porous_liquid.py` (porosité, vitesse du liquide,
vitesse du squelette), relevés tous les 1 mm à 27 instants, de 0 à 5 s. À gauche, un écoulement de Stokes dans la même
géométrie, multiplié à chaque instant par le débit moyen du liquide poreux. La page interpole dans le temps et
transporte les particules.

**Différence entre les deux.** Un liquide ordinaire est incompressible : le cul-de-sac est déjà plein, rien ne
peut y entrer. Dans le liquide poreux, le mélange l'est aussi, mais le squelette peut entrer si du liquide sort.

**Limites.** Le calcul a été refait avec des éléments de 1,2 mm (1 mm au plus dans l'article) et dt = 0,01 s.
Les valeurs précises sont dans l'article. L'animation est ralentie 2,6 fois, davantage au tout début.

**Recalculer.** `1_sample_article.py` lit `Output.h5` et écrit `fields.json` ; `2_ordinary_liquid.py` calcule Stokes et
écrit `data.js`. À refaire si la simulation de l'article change.

---

## 5. Micromodèle (`micromodel`)

**Description.** L'huile pousse l'eau dans la puce de l'article. Deuxième vue : les zones que l'huile peut atteindre à
une pression donnée.

**Le modèle.** Les grains viennent de la Fig. 10 de l'article (`grains.png`, zone de 5 × 5 mm). L'eau mouille le verre,
donc l'huile n'entre dans un passage que si sa pression dépasse la pression capillaire, d'autant plus grande que le
passage est étroit (Laplace, p ∝ 1/r). À chaque pas, elle entre dans le passage le plus large de tout le front. L'eau
qui n'est plus reliée à la sortie est piégée.

- La courbe de pression monte avant un passage étroit et retombe dans le pore suivant.
- Le curseur ne garde que les passages assez larges, reliés à l'entrée. Les largeurs sont en µm, à 5 µm près.

**Limites.** Percolation d'invasion, valable quand l'écoulement est très lent et dominé par la
capillarité. Ce n'est pas le modèle de Cahn–Hilliard–Navier–Stokes de l'article : ni viscosité, ni angle de contact, et la
profondeur de la puce est ignorée. Le chemin de l'huile n'a donc pas à être celui de l'expérience.

**Recalculer** (quelques secondes) :
`g++ -O3 -march=native percolation.cpp -o percolation && python3 micromodel.py`.
Autre géométrie : remplacer `grains.png` (grains en blanc, entrée en bas, sortie en haut, largeur = 5 mm).

---

## 6. Cornée (`cornea`)

**Description.** Essai de gonflement, en coupe : cornée saine, opérée au laser, ou atteinte de kératocône. Au plus
fort, le sommet monte d'environ 20 % de plus après laser et 25 % de plus avec un kératocône.

**Le modèle** (`cornea.py`, FEniCSx 0.9). Axisymétrique, grandes déformations, presque incompressible. Matrice
néo-hookéenne (µ = 30 kPa), plus des lamelles qui se raidissent de façon exponentielle dans leur plan (k1 = 95 kPa,
k2 = 60). Rayons de 7,8 et 6,7 mm, 0,54 mm d'épaisseur au centre, bord encastré, pression de 0 à 40 mmHg.

- Laser : 0,11 mm retiré au centre, sous un volet de 0,11 mm qui ne porte presque plus rien (−93 % de raideur).
- Kératocône : centre aminci de 0,17 mm et ramolli de 62 %.

**Limites.** Les paramètres sont des ordres de grandeur, pas des mesures, et **restent à valider**. Le modèle
ignore le gradient des lamelles dans l'épaisseur, leur dispersion, la précontrainte (l'état « sans pression » est la
géométrie de départ) et la viscosité. Les déplacements dessinés sont agrandis 2,5 fois.

**Recalculer** (moins d'une minute) : changer les valeurs, puis `python3 cornea.py`. Les pourcentages du texte suivent
seuls, arrondis à 5 % près.

---

## 7. Cerveau (`resources/images/projects/brain_growth.mp4`)

**Description.** Le cortex grandit plus vite que l'intérieur ; retenu par lui, il se comprime, flambe et se plisse. La
couleur est la contrainte de von Mises, divisée par le module de cisaillement µ de l'intérieur.

**Le modèle** (`2_growth.c`). Maillage de cerveau fœtal du dépôt public BrainGrowth : 175 258 nœuds, 931 732 tétraèdres.
Croissance multiplicative `F = Fe · Fg`, avec `Fg` tangentielle : le cortex grandit dans son plan, pas en épaisseur.
Néo-hookéen compressible (K = 4 µ), cortex de 1,9 mm, 1,5 fois plus raide que l'intérieur. Contact par pénalité entre les
plis et entre les hémisphères. Résolution explicite amortie : elle donne les équilibres successifs, le temps du film
n'a pas de valeur physique.

**Limites.**

- Ce n'est pas un résultat de Kerachni et al., 2024. Le maillage et le mécanisme sont connus, le calcul est fait pour la page.
- La position des plis ne prédit pas celle d'un vrai cerveau : épaisseur et croissance sont les mêmes partout.
- Le film s'arrête à +71 % de croissance du cortex. Au-delà, le contact entre les plis n'est plus fiable.
- Une dilatation uniforme (jusqu'à +21 %) est ajoutée à l'image pour montrer que tout le cerveau grossit. Elle ne
  change pas la contrainte.

**Recalculer** (environ 15 minutes) : `python3 1_prepare.py …/brain_simp.mesh`, puis la compilation et la commande écrites
en tête de `2_growth.c`, puis `python3 3_render.py`. Ensuite `python3 4_dark.py` refait la version du mode sombre
(`brain_growth-dark.mp4`) : seul le fond uni change.

---

## 8. Ajouter une figure

1. Créer `resources/demos/<nom>/demo.js`. Le plus simple à copier est `cornea/demo.js`.
2. Ajouter son bloc HTML dans `projects.ejs`, sur le modèle des autres (`else if (p.demo === '<nom>')`). Ne pas indenter
   les lignes : Quarto les prendrait pour du code.
3. Mettre `demo: "<nom>"` dans `projects.yml`.
4. Écrire sous la figure d'où viennent les données et ce qui est simplifié.

**Outils utilisés** : Python avec numpy, scipy, Pillow ; FEniCSx 0.9 (cornée, liquide poreux), h5py et gmsh (liquide
poreux) ; g++ (micromodèle) ; gcc, pyvista et ffmpeg (cerveau) ; node (peau).
