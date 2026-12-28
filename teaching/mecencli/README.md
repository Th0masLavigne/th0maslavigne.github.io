# MECENCLI course — maintenance guide

Interactive course notes on continuum mechanics for the clinical track, in French (`teaching/mecencli/`)
and in English (`teaching/mecencli/en/`), with interactive problem sets (`entrainement/`) and the lecture
slides of the four sessions (`../mecencli-slides/`).
Published with the rest of the site at `https://th0maslavigne.github.io/teaching/mecencli/`.

```bash
quarto preview teaching/mecencli/index.qmd   # live preview of the course only
```

## Files

| File | Role |
|------|------|
| `index.qmd` | course home page: one card per chapter (`.parcours` / `.carte`, pictures in `images/cartes/`), PDF downloads, notations |
| `01-…qmd` → `07-…qmd`, `annexe-…qmd` | one page per chapter |
| `labo.qmd` | « Labo numérique » page (formerly `playground.qmd`, the old URL redirects): the same objects with numbers typed by the student (widgets `pg-*`, numeric colour maps) |
| `entrainement/` | « Je m'entraîne »: `index.qmd` + six problem sets `td1-…` → `td6-…` (QCM, checked numeric answers, solutions, colour maps) |
| `en/` | English version: **same file names** as the French pages (the FR ⇄ EN switch relies on it), `en/_metadata.yml` sets `lang: en` |
| `images/intro/` | published figures of the introduction (from the original deck), with their sources in `README.md`; used by chapter 1 (FR, EN) and session 1 |
| `images/*.svg` | schematics of the chapters and problem sets (Mohr, von Mises, Laplace, local equilibrium, inflating artery, fibres, opening angle, TD 2 markers), FR + `-en`; scripts in `images/intro/scripts/` (`schemas.py`, `von_mises.py`, `schemas_meca.py`), table in `images/intro/README.md` |
| `../mecencli-slides/` | revealjs decks `seance-1.qmd` → `seance-4.qmd` (kept outside this folder so that the html options below do not apply to them), template in `resources/`; English decks with the **same file names** in `../mecencli-slides/en/` |
| `_metadata.yml` | options shared by the course pages (FR and EN): French, typography filter, table of contents, LaTeX macros, **loader of the figures** (it finds the folder of `meca-widgets.css` and loads `assets/*.js` in order, whatever the depth of the page) |
| `assets/mw-i18n.js` | English texts of the figures: `MW.T("texte")` in a widget → looked up here on English pages |
| `assets/mw-td.js` | QCM, numeric answers and toolbar of the problem sets |
| `assets/lang-switch.js` | the FR ⇄ EN toggle (two flag buttons) at the top of the left sidebar; links to the same page in the other language |
| `assets/mobile.js` | phones: a long inline formula wider than its paragraph gets its own horizontal scroll (with the table rules at the end of `meca-widgets.css`), so the page never becomes wider than the screen |
| `assets/parcours.js` | progress bar of the seven chapters under the title, « PDF » buttons, preparation of the page for printing (`?pdf=…`) |
| `assets/meca-visuels.css` | visual layer on top of `meca-widgets.css`: larger drawings, cards, labels, question of the chapter, « what next » box, PDF buttons |
| `assets/meca-print.css` | the pages on paper (PDF export, or « Print » in the browser) |
| `poly/` | the **course notes on paper** (LaTeX, French and English): the seven chapters with every step of the calculations, the problem sets and their solutions; a second version, for the teacher only, adds the numbers of the slides and the outline of the four sessions (see `poly/README.md`) |
| `pdf/` | not in the repository: the course notes and the problem sets compiled from `poly/`, that Quarto copies to the site |
| `tools/export_pdf.py` | makes the PDFs of the slides (see « PDF versions ») |
| `assets/meca-widgets.css` | all the styles of the figures (colours = variables at the top, dark mode included) |
| `assets/mw-core.js` | shared helpers + start-up (load first) |
| `assets/mw-<name>.js` | one file per interactive figure |
| `assets/mw-playground.js` | the three widgets of the numerical lab (`pg-*`) and their shared helpers (editable matrices, number formatting) |

The menus on the left are the two `sidebar` blocks (`mecencli`, `mecencli-en`) in `../../_quarto.yml`.
The scripts are listed in `resources` of `../../_quarto.yml` (`teaching/mecencli/assets/*.js`) because they are
loaded dynamically: Quarto cannot discover them in the pages.

## English version

- Each French page has an English twin with the same file name in `en/`; links between pages are relative, so they
  work unchanged. Add the English file to the `mecencli-en` sidebar.
- Texts of the figures: wrap every displayed French string in `MW.T("…")` and add `"French": "English"` to
  `assets/mw-i18n.js`, or give both directly: `MW.T("texte", "text")` (used in the newer widgets). Missing entries
  are reported in the browser console and shown in French. On English pages the French spacing before `:` is removed
  automatically and numbers use a decimal point (`MW.DEC`).
- Slides: each deck `../mecencli-slides/seance-N.qmd` has an English twin `../mecencli-slides/en/seance-N.qmd`
  (`en/_metadata.yml` sets `lang: en`, so the figures of the decks switch to English too). In the English decks, paths
  are one level deeper (`../resources/…`, `../../mecencli/…`), links go to the English course pages
  (`../../mecencli/en/…`), and pictures with words use their `-en` variant (`qr-*-en.png` point to the English pages,
  `visco-hysteresis-en.svg`, `images/intro/corps-tissus-en.svg`, `ingenierie-tissulaire-en.svg`). A FR | EN switch,
  next to « Retour au cours » at the bottom left of every slide, opens the same slide in the other language: keep
  the two decks slide for slide. The English sidebar links to the English decks.

## PDF versions

**Course notes, in French and in English.** `pdf/mecencli-cours-complet.pdf` and `pdf/mecencli-en-cours-complet.pdf` are written in
LaTeX, in `poly/` (English texts in `poly/en/`, same file names). Edit the `.tex` files and push: the GitHub Action compiles them
(`poly/outils/publier.sh`), only when `poly/` or a French deck changed. If LaTeX fails, the site goes online with the previous PDF and
the run ends in error, with the file and the line. The PDFs are not committed; to read them before pushing, `poly/outils/compiler.sh`.
The teacher's versions (French and English: slide numbers, outline of the sessions) are compiled too, and pushed to the branch
[`poly-prof`](https://github.com/Th0masLavigne/th0maslavigne.github.io/tree/poly-prof), not to the site. The notes have their own text: a correction
made in a page of the site must be made there too, in both languages. The « PDF du cours » / « Course PDF » button of a chapter opens
them at the right chapter (`POLY` in `assets/parcours.js`, named destinations `chapitre-1` … `chapitre-7`, `td-1` …, `maths`,
`glossaire`). The slide numbers are read from the decks at each compilation; `compiler.sh` warns when the notes no longer follow the
decks, or when the English notes no longer follow the French ones.

**Problem sets.** The pages of the site stay interactive; what the « PDF énoncé » and « PDF corrigé » buttons download is a sheet
in the style of the course notes, from the same texts (`poly/td/`, `poly/en/td/`, sheets laid out by `poly/td.tex`): one PDF per
problem set (statement, and statement + solution), and the six together, FR and EN. Compiled with the notes; alone, `poly/outils/compiler.sh td`.
A correction made in a page of `entrainement/` must also be made in `poly/td/`.

**Slides.** `tools/export_pdf.py` prints the rendered decks with Chrome (no LaTeX) into `docs/teaching/mecencli/pdf/`, FR and EN.
The GitHub Action runs it at each publication and only prints again the decks that changed. Locally:

```bash
quarto render                                    # empties docs/, so the PDFs come after it
python3 -m pip install pypdf                     # once, to check the formulas
python3 teaching/mecencli/tools/export_pdf.py    # about a minute; add « seance-1 » for a part
```

Without the PDFs (`quarto preview`), the buttons of the pages open the print window instead: there, the foldable boxes are open and
the tabs one after the other. New problem set → add its name to `\pagetd` (`poly/td.tex`) and to `TD` (`poly/outils/publier.sh`).

## Sequence of the course

- Each chapter opens with `::: {.question-chapitre}` (one question the chapter answers) and ends with `:::: {.suite}`:
  practice, slides of the session, next chapter and why.
- Labels with respect to the December basics course (A. Benoit): `[déjà vu]{.etiquette .vu}`,
  `[en partie vu]{.etiquette .partiel}`, `[nouveau]{.etiquette .neuf}` after a title (`seen before`, `partly seen`, `new`).
- Audience: clinicians. The result, the figure and an example of tissue stay visible; calculations and proofs go in a
  `::: {.callout-note collapse="true"}` box.
- Slides: the first « Plan » slide shows the route of the four sessions (`.parcours-seances`), the others the picture of the
  part that starts (`img.picto-plan`); the last slide announces the next session (`.fin-seance` / `.prochaine`). The notes of
  the slides labelled « déjà vu » give the pages of the December PDF.

## Problem sets (« Je m'entraîne »)

```markdown
::: {.td-outils}
:::                                   ← toolbar: check all, show all answers, start again, score

::: {.qcm}
Question (Markdown, maths allowed)

- [ ] wrong answer
- [x] right answer                    ← one [x]: radio buttons; several: checkboxes

::: {.explication}
Shown after a correct answer or « Voir la réponse ».
:::
:::

$\sigma =$ []{.rep v="57.14" tol="2%" u="MPa"}   ← numeric answer (tol "2%" relative or "0.01" absolute)
```

Solutions: ordinary `::: {.callout-tip collapse="true"}` blocks with `## Solution`.

**Check the numeric answers** after any change to a TD (statement, data or `.rep` value):

```bash
cd teaching/mecencli && python3 tools/check_reps.py
```

It recomputes every `.rep` value from the data of the statement (one formula list per TD, in order)
and checks that FR and EN carry the same values, tolerances and units. Its formulas must be
updated when a statement changes.

## Lecture slides

`../mecencli-slides/_metadata.yml` holds the template variables (same title-slide partial and `styles.css` as the
decks in `~/Documents/presentations`), the MathJax macros and the loader of the figures. Course-specific styles are in
`resources/pages_style/mecencli-slides.css`. Rules kept on every slide:

- **one grid**: the title at the same height on every slide, the content aligned on the title text (`--inset`), two
  columns `{.columns}` with widths 55 % / 40 % (or 52 / 43 for a table), top-aligned; one set of font sizes
  (`--fs-text` body, `--fs-box` boxes and tables, `--fs-source` sources);
- **boxes**: `::: {.fil}` (red, case study « Cas d'étude : l'artère » / remark), `::: {.encart}` (navy, definition), `::: {.warning-box}`,
  `::: {.eval-card}` — same geometry;
- **no repetition around a board**: a slide before a board only asks the question (or shows real images), the board
  gives the answer; no recap slide after a board (it goes to « À retenir »); a figure that replays a board is left to
  the online notes (e.g. `coupure`, `composantes-3d`, `conditions-limites`);
- board slides: `## Title {.tableau background-color="#17352a"}`; inside, `::: {.etapes}` (drawing left, derivation
  right), chalk colours `[…]{.craie-jaune}` (`-bleue`, `-rose`, `-verte`, `-orange`), framed result `[…]{.encadre}`;
  inline SVG drawings with classes `trait`, `trait-j/-b/-r/-v/-o`, `plein-…`, `pointille`, wrapped in
  `<g class="fragment custom trace">` so that they draw themselves step by step;
- **axes on every drawing**: a static group drawn first, bottom-left corner
  (`<path class="axe" …/><path class="axe-f" …/><text class="axe-t">x</text>`), `E_x, E_y` for the reference
  configuration (session 2), `x, y` (and `z` ⊙ out of the plane) elsewhere, local bases (`e_r`, `e_θ`) drawn on the body;
- figure slides: `## Title {.figure}` + `::: {.meca widget="…"}` (captions are hidden in the slides, the drawing is
  capped at 600 px high so that the buttons stay above the footer);
- published figures: `<div class="photos c2|c3">` of `<figure class="photo">` (with `<span class="source">`), image
  cards `<div class="cartes-photo">`, zoom between scales `<div class="zoom">`; files and sources in
  `images/intro/` (see `images/intro/README.md`);
- `::: {.qcm}` works in the slides as on the pages; `::: {.recap}`, `::: {.objectifs-slide}`;
- formulas: the MathJax 2 of reveal.js with its **SVG output** (`menuSettings.renderer` in `_metadata.yml`): the double
  underline of the tensors is drawn by MathJax itself, whatever the browser and its fonts; boxes side by side on a
  slide get the same height (`:has()` rule), photos sit in frames of one size per row and are never cropped.

Title images: `resources/scripts/title_images.py` (matplotlib, same colour maps as the figures).

## Add or edit a chapter

1. Create `teaching/mecencli/08-mon-chapitre.qmd` (copy an existing chapter: front matter + sections).
2. Add it to the `sidebar` list in `_quarto.yml` (the order of the list = order of the menu and of the
   « previous / next » links).
3. Add a card in `index.qmd`, a picture `images/cartes/8.svg` (240 × 130) and a line in `CH` (`assets/parcours.js`).

Useful blocks inside a chapter:

```markdown
::: {.callout-important}
## À retenir
…
:::

::: {.callout-note collapse="true"}
## Question ?
Réponse (dépliable).
:::

::: {.panel-tabset}
### Onglet 1
…
### Onglet 2
…
:::
```

French typography is automatic: write normal spaces before `:` `;` `?` `!` and inside `« »`; the filter
`assets/french-typo.lua` turns them into non-breaking spaces and keeps the punctuation that follows a
formula (`$C_{xy}$…),`) on the same line. The texts of the figures get the same treatment (`mw-core.js`).

Display equations: `assets/display-math.lua` cuts a paragraph around each `$$ … $$`, so that the
line just before an equation (often ending with « : ») is the last line of its own paragraph and is never
stretched by the justified text (Safari did).

LaTeX macros available in every page (defined in `_metadata.yml`):
`\vect{n}` (vector), `\tens{\sigma}` (double underline), `\Id` (identity), `\trans{\tens{F}}` (transpose),
`\grad`, `\dive`, `\tr`.

## Interactive figures

A figure is an empty div with the class `.meca` and a `widget` attribute. Any Markdown written inside the
div is shown as a caption under the figure.

```markdown
::: {.meca widget="contraintes-2d"}
**À essayer.** Tirez la flèche de droite…
:::
```

The figures never display numbers: only symbols (σ_xx, C_xy…), zeros and signs. **Exceptions: the `pg-*`
widgets of the numerical lab**, where the student types numbers in the matrices (see the second table), and
`cartographie` with `nombres="oui"`.

| `widget=` | What the student does | Options |
|-----------|----------------------|---------|
| `coupure` | watches (step by step or auto-played once) a loaded "potato" cut in two, the internal forces, a zoom on a facet dS, its normal n and dF → T = dF/dS | `auto="non"` (no automatic play) |
| `produit-matrice-vecteur` | watches the row × column rule, term by term | `matrice="σ"`, `indices="xyz"` (default `123`), `vecteur="e_x"` (basis vector → extracts a column), `resultat="T"`, `schema="cube"` (3D + basis vector: small cube whose face of normal e_x lights up, the components appear as arrows row by row) |
| `contraintes-2d` | pulls / pushes the arrows on the faces of a square → σ lights up; shear on one face loads the others (σ symmetric) | `facette="oui"` (inclined cut, drag the normal n, symbolic T = σ·n), `mohr="oui"`, `etat="traction\|compression\|biaxial\|pression\|cisaillement\|general"`, `boutons="non"` |
| `composantes-3d` | hovers a term of the 3×3 matrix → face + direction on a cube | `tenseur="epsilon"` (strain instead of stress) |
| `configurations` | reference Ω₀ and current Ω configurations ("potatoes") with material grid; drags the point X: small square → parallelogram given by F(X); buttons translation / rotation / deformation | — |
| `deformations-2d` | drags the corners of a square (and translates / rotates it) → F, C light up; click a term of C to see its meaning | `epsilon="oui"` (compares ε and e, warns for large rotations), `boutons="non"` |
| `choix-mesure` | stretches and rotates a small square, chooses a strain measure (Green-Lagrange, Biot, Hencky, Almansi): its arrows are drawn on the configuration it is written in (reference, current, or both), the four curves strain / stretch are compared, four cards give definition, configuration, context (ch3, slides s2) | `mesure="green\|biot\|hencky\|almansi"` |
| `gradient-symetrique` | steps from ∇u to ε = ½(∇u + ᵗ∇u), the terms move | `indices="xyz"` for 3D |
| `conditions-limites` | hovers the zones of the boundary of a body (clamped, pressure, sliding support, free) → the condition is written below | — |
| `essais` | classical tests with their boundary conditions; drags the imposed forces → σ and the analytical displacement field (deformed sample over the dashed reference; u arrows at a few material points, set per test in `marks`); optional colour map of σ_xx, σ_yy, σ_xy, σ_VM | `essai="traction\|biaxial\|cisaillement\|flexion"` (initial test), `carte="sxx\|syy\|sxy\|vm"` |
| `cartographie` | colour maps of stress and strain fields from exact solutions: pressurised artery (Lamé, plane strain), plate with a hole / screw hole (Kirsch), beam in bending, cantilever (`cas="console"`, femoral neck / Wolff, not in the row of case buttons), rounded body pressing on a soft tissue (Hertz); component buttons (σ_xx… σ_θθ, σ_VM, τ_max, ε…), colour bar, local tensor under the cursor (Cartesian and polar), deformed shape, principal directions; the load is dragged (symbols) or typed (`nombres="oui"`: values, key results such as Laplace vs Lamé, 3σ∞, τ_max = 0.30 p0) | `cas="artere\|plaque-trouee\|flexion\|console\|indentation"`, `encastrement="droite"` (console clamped on the right, free end on the left, as the femoral neck: ch7 and slides s4), `champ="stt"`, `choix="non"`, `nombres="oui"`, `deformee="oui"`, `directions="oui"`, numeric parameters (`p` mmHg, `a`, `h`, `E`, `nu`, `s`, `F`, `L`, `b`, `q`, `c`) |
| `viscoelasticite` | Kelvin–Voigt, Maxwell, Zener: creep, relaxation, cycles (hysteresis loop, rate slider) with the rheological sketch | `modele="kelvin\|maxwell\|zener"`, `essai="fluage\|relaxation\|cycles"` |
| `mesures` | four tests on tissues, animated: tendon traction, biaxial, inflation of an artery, indentation; the experiment and the curve are drawn together, then what is identified on the curve (toe, slope, rupture, model fit); « On impose / On mesure / On en tire / Limites » under it; replays when it comes into view (ch5, slides s3) | `essai="traction\|biaxial\|gonflement\|indentation"` |
| `elastographie` | strain elastography: the probe presses (drag on the image, slider, ▶ palpate); B-mode speckle that follows the tissue and elastogram (strain in colour); stiff nodule (almost invisible in B mode), soft lesion (cyst), homogeneous tissue; strain ratio vs true contrast. Scalar model div(E grad u) = 0 solved once (SOR), qualitative (ch5, slides s3) | `cas="nodule\|kyste\|homogene"` |
| `symetries-materiau` | switches isotropic / transversely isotropic / orthotropic / anisotropic: the 6×6 Hooke matrix (Voigt) fills with typical coefficients (1/E, −ν/E, 1/G… or λ+2μ, λ, μ, C_ij); hover a coefficient for its meaning | `classe="…"`, `forme="souplesse\|rigidite"` |
| `pont-metal-tissu` | one slider stretches a metal and a tissue: tangent (stiffness) on both curves, then « Relâcher »: permanent strain vs hysteresis loop (ch6, slides s4) | — |
| `courbe-tissu` | pulls a sample: collagen fibres uncrimp (J-curve) or, for an elastomer, coiled chains uncoil between cross-links (S-curve); point on the curve | `materiau="polymere"` |
| `etapes` | step-by-step story; `croissance`: F_g (incompatible), F_e (residual stresses), then the growth law run in time until σ = σ0 | `scenario="precontrainte"` or `scenario="croissance"` |

Numerical-lab widgets (`assets/mw-playground.js`, page `labo.qmd`). Every matrix starts at rest
(σ = 0, F = 1, ε = 0). Typing: comma or dot, ↑ / ↓ = one step (Shift: ×10). Hovering a computed value shows the
calculation with the numbers. Lists in options are separated by `;` or spaces (`sigma="10 ; 0 ; 5"`).

| `widget=` | What the student types → sees | Options |
|-----------|-------------------------------|---------|
| `pg-contraintes` | σ (2×2, kPa) → stress vectors on the faces, a facet of angle θ (input, slider or drag) with T = σ·n, σ_n, τ; principal stresses and directions; Mohr circle; von Mises and τ_max (plane stress) | `sigma="xx ; xy ; yy"`, `theta="30"`, `unite="kPa"` |
| `pg-transformation` | F or ∇u (2×2) → deformed square, grid, circle → ellipse, sides a = F·E_x and b = F·E_y with their angle; J, C, λ_x, λ_y, glissement γ, λ_I, λ_II; e = ½(C − 1) versus ε, size of ∇u (small or not); buttons replace e by Biot (U − 1), Hencky (ln U or ln V) or Almansi | `F="xx ; xy ; yx ; yy"`, `mesure="green\|biot\|hencky\|henckyV\|almansi"` |
| `pg-hooke` | E, ν, then σ (forces) **or** ε (displacements), plane stress → the other tensor, ε_zz, tr ε, energy ψ = ½ σ:ε; deformed sample (true scale or ×10…×1000), imposed / required forces and displacements | `E="100"`, `nu="0,3"`, `mode="sigma\|epsilon"`, `sigma="…"`, `epsilon="…"`, `unite="kPa"` |

Buttons « Envoyer … » pass σ (pg-contraintes ↔ pg-hooke) or ε (pg-transformation → pg-hooke) to the first figure
of that kind on the same page; they are hidden when there is none.

### Write a new figure

1. Create `assets/mw-mafigure.js`:

   ```js
   (function () {
     "use strict";
     MW.register("ma-figure", function (root, opts, U) {
       const F = U.frame(root, "Titre", "consigne courte");
       const svg = F.svg(400, 300);                 // drawing (left)
       const M = U.matrix(2, 2, { label: "\\tens{σ}" });
       F.panel.appendChild(M.el);                   // panel (right)
       M.set(0, 0, { html: U.fm("σ_xx"), state: "pos", badge: "> 0" });
       const h = U.handle(svg, "var(--mw-T)").at(200, 150);
       U.drag(h.g, svg, function (p) { h.at(p.x, p.y); /* update M… */ });
     });
   })();
   ```

2. Add `"mw-mafigure.js"` to the list of files of the loader in `_metadata.yml` (and in `../mecencli-slides/_metadata.yml`
   if it is used in the slides). Wrap its displayed texts in `MW.T("…", "English")`.
3. Use it with `::: {.meca widget="ma-figure"}`.

Every element passed to `U.drag` can also be moved with the arrow keys (Shift: larger steps) and gets a
focus outline; `U.tween` skips animations when the system asks for reduced motion. Keep both when writing a figure.

Helpers are documented at the top of `assets/mw-core.js` (`U.fm` writes `σ_xx`, `\vec{T}`, `\tens{σ}`,
`\frac{a}{b}`, `\sqrt{…}` as HTML; `U.svgText` does the same inside a drawing). Cell states for the
matrices: `zero`, `one`, `plain`, `on`, `pos` (traction), `neg` (compression), `shear`.
Colours: `var(--mw-pos)`, `var(--mw-neg)`, `var(--mw-shear)`, `var(--mw-T)`, `var(--mw-n)`, `var(--mw-u)`…
