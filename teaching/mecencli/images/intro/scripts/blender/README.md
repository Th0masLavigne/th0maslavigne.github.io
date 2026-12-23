# Scènes des images réalistes

À n'utiliser que pour changer une **image**. Pour changer une **étiquette** : `../illustrations.py`, sans Blender.

Travailler sur une copie de ce dossier, puis y créer `mesh/` et `out/` :

```bash
python3.13 -m venv bl && bl/bin/pip install bpy numpy scipy scikit-image opencv-python-headless trimesh shapely networkx rtree matplotlib
git clone --depth 1 https://github.com/ashemag/human-atlas     # maillages BodyParts3D 4.0 (CC BY 4.0) ; ou BP3D=chemin
mkdir -p mesh out
```

| Image | Commandes (`bl/bin/python …`) |
|:--|:--|
| aorte | `aorte.py`, `s_aorte.py normale 900 80`, `s_aorte.py anevrisme 900 80` |
| fémur en coupe | `femur_prep.py`, `femur_sec.py` (calcul des contraintes), `femur_trab.py` (travées), `s_femur.py 1000 80`, `femur_lignes.py` |
| os fracturé | `femur_prep.py`, `fract_prep.py`, `s_fract.py os 1600 64`, `s_fract.py zoom 900 96` |
| corps | `s_corps.py 680 40`, `corps_comp.py` |
| anévrisme maillé | `s_simu.py 1300 32` |
| collagène | `s_coll.py repos 1050 28`, `s_coll.py faisceaux 1050 28` |
| remodelage, bioréacteur | `s_cell.py repos 860 28`, `s_cell.py charge 860 28`, `s_cell.py bio 1200 40` |
| poumon | `s_poumon.py 1300 40` |
| myocarde | `histo.py t`, `histo.py l` |
| os cortical | `os2d.py` |

Les deux nombres sont la largeur en pixels et la qualité (échantillons par pixel). Ensuite `export.py` écrit les
images sans étiquettes dans `../rendus/`, et `../illustrations.py` refait les SVG.

Licence des formes anatomiques : voir `../../README.md` (BodyParts3D, crédit obligatoire à côté de la figure).
