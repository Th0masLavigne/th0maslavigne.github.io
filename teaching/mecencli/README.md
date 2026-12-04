# MECENCLI course — maintenance guide

Interactive course notes (in French) on continuum mechanics for the clinical track.
Published with the rest of the site at `https://th0maslavigne.github.io/teaching/mecencli/`.

```bash
quarto preview teaching/mecencli/index.qmd   # live preview of the course only
```

## Files

| File | Role |
|------|------|
| `index.qmd` | course home page (plan, notations) |
| `01-…qmd` → `07-…qmd`, `annexe-…qmd` | one page per chapter |
| `playground.qmd` | « Playground » page: the same objects with numbers typed by the student (widgets `pg-*`) |
| `_metadata.yml` | options shared by the course pages: French, typography filter, table of contents, LaTeX macros, loading of the figures |
| `assets/meca-widgets.css` | all the styles of the figures (colours = variables at the top, dark mode included) |
| `assets/mw-core.js` | shared helpers + start-up (load first) |
| `assets/mw-<name>.js` | one file per interactive figure |
| `assets/mw-playground.js` | the three numerical playgrounds (`pg-*`) and their shared helpers (editable matrices, number formatting) |

The menu on the left is the `sidebar` block in `../../_quarto.yml`.

## Add or edit a chapter

1. Create `teaching/mecencli/08-mon-chapitre.qmd` (copy an existing chapter: front matter + sections).
2. Add it to the `sidebar` list in `_quarto.yml` (the order of the list = order of the menu and of the
   « previous / next » links).
3. Optionally add a line in the table « Plan du cours » of `index.qmd`.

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

The figures never display numbers: only symbols (σ_xx, C_xy…), zeros and signs. **Exception: the `pg-*`
widgets of the playground page**, where the student types numbers in the matrices (see the second table).

| `widget=` | What the student does | Options |
|-----------|----------------------|---------|
| `coupure` | watches (step by step or auto-played once) a loaded "potato" cut in two, the internal forces, a zoom on a facet dS, its normal n and dF → T = dF/dS | `auto="non"` (no automatic play) |
| `produit-matrice-vecteur` | watches the row × column rule, term by term | `matrice="σ"`, `indices="xyz"` (default `123`), `vecteur="e_x"` (basis vector → extracts a column), `resultat="T"`, `schema="cube"` (3D + basis vector: small cube whose face of normal e_x lights up, the components appear as arrows row by row) |
| `contraintes-2d` | pulls / pushes the arrows on the faces of a square → σ lights up; shear on one face loads the others (σ symmetric) | `facette="oui"` (inclined cut, drag the normal n, symbolic T = σ·n), `mohr="oui"`, `etat="traction\|compression\|biaxial\|pression\|cisaillement\|general"`, `boutons="non"` |
| `composantes-3d` | hovers a term of the 3×3 matrix → face + direction on a cube | `tenseur="epsilon"` (strain instead of stress) |
| `configurations` | reference Ω₀ and current Ω configurations ("potatoes") with material grid; drags the point X: small square → parallelogram given by F(X); buttons translation / rotation / deformation | — |
| `deformations-2d` | drags the corners of a square (and translates / rotates it) → F, C light up; click a term of C to see its meaning | `epsilon="oui"` (compares ε and e, warns for large rotations), `boutons="non"` |
| `gradient-symetrique` | steps from ∇u to ε = ½(∇u + ᵗ∇u), the terms move | `indices="xyz"` for 3D |
| `conditions-limites` | hovers the zones of the boundary of a body (clamped, pressure, sliding support, free) → the condition is written below | — |
| `essais` | classical tests with their boundary conditions; drags the imposed forces → σ and the analytical displacement field (deformed sample over the dashed reference; u arrows at a few material points, set per test in `marks`) | `essai="traction\|biaxial\|cisaillement\|flexion"` (initial test) |
| `symetries-materiau` | switches isotropic / transversely isotropic / orthotropic / anisotropic: the 6×6 Hooke matrix (Voigt) fills with typical coefficients (1/E, −ν/E, 1/G… or λ+2μ, λ, μ, C_ij); hover a coefficient for its meaning | `classe="…"`, `forme="souplesse\|rigidite"` |
| `courbe-tissu` | pulls a sample: collagen fibres uncrimp (J-curve) or, for an elastomer, coiled chains uncoil between cross-links (S-curve); point on the curve | `materiau="polymere"` |
| `etapes` | step-by-step story; `croissance`: F_g (incompatible), F_e (residual stresses), then the growth law run in time until σ = σ0 | `scenario="precontrainte"` or `scenario="croissance"` |

Playground widgets (`assets/mw-playground.js`, page `playground.qmd`). Every matrix starts at rest
(σ = 0, F = 1, ε = 0). Typing: comma or dot, ↑ / ↓ = one step (Shift: ×10). Hovering a computed value shows the
calculation with the numbers. Lists in options are separated by `;` or spaces (`sigma="10 ; 0 ; 5"`).

| `widget=` | What the student types → sees | Options |
|-----------|-------------------------------|---------|
| `pg-contraintes` | σ (2×2, kPa) → stress vectors on the faces, a facet of angle θ (input, slider or drag) with T = σ·n, σ_n, τ; principal stresses and directions; Mohr circle; von Mises and τ_max (plane stress) | `sigma="xx ; xy ; yy"`, `theta="30"`, `unite="kPa"` |
| `pg-transformation` | F or ∇u (2×2) → deformed square, grid, circle → ellipse, sides a = F·E_x and b = F·E_y with their angle; J, C, λ_x, λ_y, glissement θ, λ_I, λ_II; e = ½(C − 1) versus ε, size of ∇u (small or not) | `F="xx ; xy ; yx ; yy"` |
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

2. Add `<script src="assets/mw-mafigure.js"></script>` in `_metadata.yml` (after `mw-core.js`).
3. Use it with `::: {.meca widget="ma-figure"}`.

Helpers are documented at the top of `assets/mw-core.js` (`U.fm` writes `σ_xx`, `\vec{T}`, `\tens{σ}`,
`\frac{a}{b}`, `\sqrt{…}` as HTML; `U.svgText` does the same inside a drawing). Cell states for the
matrices: `zero`, `one`, `plain`, `on`, `pos` (traction), `neg` (compression), `shear`.
Colours: `var(--mw-pos)`, `var(--mw-neg)`, `var(--mw-shear)`, `var(--mw-T)`, `var(--mw-n)`, `var(--mw-u)`…
