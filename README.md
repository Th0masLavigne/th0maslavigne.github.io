# th0maslavigne.github.io — maintenance guide

Personal website built with [Quarto](https://quarto.org). Pushing to `main` publishes it automatically
(GitHub Action `.github/workflows/publish.yml` → branch `gh-pages`).
The Action uses **Quarto 1.8.27** (pinned in the workflow, same as locally): recent versions (1.11.9 in December 2026) load
MathJax 4, which breaks inline formulas across lines and stretches them in justified text.

```bash
quarto preview          # live preview while editing (http://localhost:XXXX)
quarto render           # full build into docs/ (not committed)
```

A bigger change is safer on a branch: nothing goes online before it is merged into `main`.

```bash
git switch -c my-change      # work here, check with quarto preview, commit
git switch main && git merge --no-ff my-change && git push      # online a few minutes later
```

The version before the redesign of December 2026 is the tag `v0.0.1`. To undo a merge that is already online: `git revert -m 1 <merge commit>`
(or `git revert <commit>` for an ordinary commit), then `git push`.

The PDFs of the MECENCLI course are made by the Action too: the course notes and the problem sets with LaTeX
(`teaching/mecencli/poly/README.md`), the slides with Chrome (`teaching/mecencli/tools/export_pdf.py`, see `teaching/mecencli/README.md`).

Most updates only touch **one data file** — no HTML, no CSS:

| Task                               | Edit                                                     |
|------------------------------------|----------------------------------------------------------|
| add a news item                    | new folder `posts/<YEAR>/<YYYY-MM-DD-name>/index.qmd` (copy `posts/_template.qmd`) |
| add a talk                         | `resources/talks/talks.yml`                              |
| add a publication                  | `resources/biblio/bibliography.yml`                      |
| add / edit a project               | `projects/projects.yml`                                  |
| add a software repository          | `software.qmd` (copy a `repo-card` block)                |
| add an award, skill, appointment   | `education.qmd`                                          |
| change the home-page carousel      | `resources/carousel/carousel.yml`                        |
| edit home text, cards, map places  | `index.qmd` (map places: the `labs` / `conferences` lists) |
| teaching, appointments             | `teaching.qmd`, `education.qmd` (copy an `.entry` block)  |
| add a course to *Academia → Course Resources* | `courses.qmd` (copy a `.feature` block) |
| the MECENCLI course (chapters, interactive figures) | `teaching/mecencli/` — see `teaching/mecencli/README.md` |
| menu, footer, site title           | `_quarto.yml`                                            |

Every data file starts with a comment that lists its fields.

## Layout shared by all the pages

A page is a series of full-width blocks, one after the other: `.stm-band` (light blue) and `.stm-wrap` (white). The first band holds
the title (`# Title {.page-title}`) and the introduction (`.page-intro`). Inside the blocks:

| Block | Use |
|-------|-----|
| `.entry` = `.entry-side` + `.entry-main` | date (`.when`), logos or picture on the left, text on the right: positions, education, teaching |
| `.feature` | one item in large, text and picture: fenicsoft, courses |
| `.repo-grid` / `.repo-card` | picture, name, text, buttons: repositories |
| `.topics` / `.topic` | short texts side by side: current work |
| `.btn-row` | buttons, always at the bottom of the text they belong to |

There are no boxes around the texts: the blocks are separated by the change of colour or by a thin line. To add an item, copy the one above it.

---

## News (`news.qmd`)

1. Create `posts/2026/2026-03-14-my-event/` and copy `posts/_template.qmd` into it as `index.qmd`.
2. Put the pictures in the same folder and fill the front matter (`title`, `description`, `date`,
   `categories`, `image`, optional `location`, `end-date`, `gallery`, `banner-fit: contain`).
3. Write the text in Markdown below the front matter.

The news page lists every post automatically. A post dated in the future appears under **Upcoming**
and moves to its year by itself once the date is over (this is computed in the visitor's browser,
so no re-render is needed). The latest news is shown in large at the top. Category buttons are generated from `categories`.
Each post page automatically gets its picture banner, location, gallery and a "← All news" button
(`posts/_metadata.yml` + `posts/_post-layout.lua`).

On the news page, every picture has the same frame (16:10). Photos fill it, logos (`banner-fit: contain`) are shown whole.
On a phone, the news and the talks have a small picture on the left of the text (width: `--stm-thumb` in `styles.css`).
`thumb-position: "50% 30%"` chooses the part of the picture that is kept (left-right, top-bottom).

## Talks (`talks.qmd`)

Add an entry to `resources/talks/talks.yml`:

```yaml
- event: "Conference name"
  date: "2027-05-12"            # future date → shown under "Upcoming" with a countdown
  location: "City, Country"
  category: "Conference"        # Conference | Symposium | Organised  (filter buttons)
  website: "https://…"
  title: "My talk title"
  authors: "T. Lavigne, et al."
  slides: "resources/documents/conferences/my_slides.pdf"   # optional: slides, abstract, code, video, poster
  image: "resources/talks/images/my_talk.jpg"   # first slide or photo; without it, a blue cover with `short:` (short name of the event)
```

Several presentations at the same event → list them under `talks:` (see *Interpore BeneLux 2024*).

## Publications (`publications.qmd`)

Add an entry to `resources/biblio/bibliography.yml` (`id`, `year`, `title`, `authors`, `journal`,
`doi`, `keywords`, `abstract`, `image`, and `image-dark` for a drawing instead of a first page: it is then shown whole). Start a title with `[Preprint]` or `[Submitted]` to show a
red label. The button "First author" keeps the papers whose first author is T. Lavigne. The "Copy BibTeX" button builds its entry from these fields; add `journal-full`, `volume`,
`number` and `pages` once they are known. Useful links:

- `publications.html?search=Skin` → page filtered on "Skin" (used by the project pages)
- `publications.html#pub_skin_2025` → opens that paper directly

## Projects (`projects.qmd`)

Edit `projects/projects.yml`. Each project has an `id`, so `projects.html#skin` links straight to it
(the carousel uses this). `publications: "Skin"` adds a "Related publications" button that lists, under the text,
the papers found by `publications.html?search=Skin`; choose a word that only those papers contain (title, authors, journal, keywords or abstract).
`thumb:` is the small picture of the overview at the top of the page (4:3, without background if possible: the site gives it). `demo: "skin-press"` shows the
interactive figure of the skin (`resources/demos/skin-press/`) in place of the picture; remove the line to
get the picture back. The other animated figures are `gel-contraction` (springs and cells, computed live),
`porous-liquid` (replay of the channel simulation of the article next to an ordinary liquid, fields in `data.js`), `micromodel` (drainage of the
chip of the article) and `cornea` (bulge test, finite element fields in `data.js`).

Every project has the same layout: figure on the left with its controls and its legend below, text on the right, both centred on each other
(small script at the end of `projects.ejs`). On a phone the figure comes first. Nothing to set.
How each animated figure is computed: see `tools/demos/README.md` (in French).

`image:` also accepts a silent video in a loop (`.mp4`, with a still picture in a `.jpg` of the same name; a click pauses it).

## Legends and sources of the pictures

Every picture says where it comes from: `caption:` in `projects.yml`, `caption:` / `gallery-caption:` in the front
matter of a news post, `credit:` in `carousel.yml`, and a `::: {.pic-credit}` block under the pictures of `teaching.qmd`,
`publications.qmd`, `software.qmd` and `courses.qmd`. Logos of the institutions do not need one;
the FEniCS logo has one everywhere: `caption:` in the news posts (also shown on the news page), `credit:` in `talks.yml`.

## Pictures in the dark mode

One rule: a figure never brings its own background colour. It is white on the page in the light mode, and `--stm-figure` in the carousel,
the small pictures of the projects and the animated figures; in the dark mode all of them have the colour of the panels (`#182036`).

A picture on a white background needs a second version, `<name>-dark.png`. Add it to the list of `tools/dark_pictures.py`, run
`python3 tools/dark_pictures.py`, then name it in the page: `{data-dark="…-dark.png"}` after a Markdown picture, `image-dark:` in the YAML
files and in the news posts. A film works the same way: `<video data-dark="….mp4">`, with a still picture of the
same name in `.jpg` (fenicsoft in `software.qmd`). That film is made by
`resources/images/software/microtissue_pillars.py` (PyVista), which also makes films and pictures for talks: see the top of the script. A picture without a second version is simply dimmed. Never put a figure under a "no derivatives" licence
(CC BY-ND, CC BY-NC-ND) in this list: the glioblastoma figures stay as published.

## Home page: latest news and papers

The two lists in the blue band are automatic. News: the two most recent posts, title and month.
Articles: the two most recent of `bibliography.yml`, by `date` (`"2026-12-19"`, acceptance or publication). Without `date`, an article counts
as the oldest of its `year`. Submitted papers, preprints, proceedings and the thesis (label `[…]` of the title) are not listed.
The numbers are at the top of `index.qmd`: `max-items` and `page-size` for the news, `count` for the articles. Keep the same, so that the lists end together.

## Home carousel

Edit `resources/carousel/carousel.yml` (one entry per slide, in display order). All the slides have the same background, navy in
the light mode and the colour of the panels in the dark mode (`--stm-figure` in `styles.css`): a drawing is best without its own
(list `SLIDES` of `tools/dark_pictures.py`, file `…-cut.webp`, with `fit: drawing`), a photo fills the slide. Landscape pictures
≥ 1200 px wide work best; use `fit: contain` for diagrams or square pictures (whole picture on a
blurred background) and `position: "50% 70%"` to choose which part stays visible otherwise.

## Home map

The map is a drawing kept in the site (`resources/images/misc/map_europe.svg`), without any outside service. The places are in the two lists
`labs` and `conferences` of `window.STM_PLACES`, at the end of `index.qmd`: `city` (name on the map; places of the same city are grouped),
`name`, `coords`, `type`. A place outside the drawing is put on its edge with an arrow.

## Home background

`resources/images/backgrounds/background_skin.JPG` is the original (2048 × 2048). The banner shows it whole, in the centre,
extended on both sides by pieces of the same picture. `python3 tools/background/extend.py` writes the three files that the
page loads: `background_skin_wide_1200.webp`, `background_skin_wide_640.webp` and `background_skin_phone.webp`.

## Automatic translation

Many visitors read the site through the page translation of their browser. Names that must stay as they are carry
`translate="no"` and the class `notranslate` (name and title, authors, journals, repositories):
`[Skin_porous_modelling]{.notranslate translate="no"}` in Markdown. Some English words are translated badly and are avoided:
"lay" (use "general-public"), "talks" ("conference talks"), "papers" ("articles"), "appointments" ("positions"), "strain" next to "stress"
in short texts ("deformation"), and first-person sentences with an adjective ("I am open to…"), which can come out in the feminine.
To check a page: `https://th0maslavigne-github-io.translate.goog/?_x_tr_sl=en&_x_tr_tl=fr` (Google; Safari uses the engine of Apple).

Short labels (menu, buttons, headings, filters) have a fixed French text in `resources/style_css_files/labels-fr.html`, one line per
label: `"Home": "Accueil",`. When Safari, Chrome or Firefox translates a page into French, this text is shown in place of the
browser's own translation. A label that is renamed in English must be renamed there too; a label that is not listed is simply
translated by the browser. A badly translated label is fixed by adding a line.

---

## Buttons and icons

All buttons share one style. In Markdown:

```markdown
::: {.btn-row}
[{{< iconify fa6-solid:book >}} Manuscript](resources/documents/phd/file.pdf){.btn .btn-outline-primary .btn-sm}
[{{< iconify ion:logo-github >}} Code](https://github.com/…){.btn .btn-primary .btn-sm}
:::
```

- `.btn-primary` = filled (main action), `.btn-outline-primary` = outlined, `.btn-outline-secondary` = discreet.
- Icons: any name from <https://icon-sets.iconify.design> (`fa6-solid:…`, `ion:…`, `simple-icons:…`).
- External links open in a new tab automatically (`link-external-newwindow` in `_quarto.yml`).
- For an email button with an icon, write the link in HTML
  (`<a href="mailto:…" class="btn btn-primary btn-sm">…</a>`): Quarto's email obfuscation breaks
  icons inside Markdown `mailto:` links.

## Where the code lives

| File | Role |
|------|------|
| `resources/style_css_files/styles.css` | **all** custom styles, by section (colours = variables at the top; dark mode = `body.quarto-dark`) |
| `resources/style_css_files/style_site.scss`, `style_site_dark.scss` | theme colours only (light / dark) |
| `resources/style_css_files/site-scripts.html` | all JavaScript: carousel, map, news/talks timeline, publications search, French labels, dark pictures, scroll animations |
| `resources/templates/*.ejs` | HTML templates turning the YAML files into pages |
| `posts/_metadata.yml`, `posts/_post-layout.lua` | layout shared by every news post |

The component class names (`stm-hero`, `stm-carousel`, `news-*`, `pub-*`, `reveal`…) are the same as on
[softtissuemechanix.github.io](https://softtissuemechanix.github.io), so styles can be copied between
the two sites. Add `.reveal` to any block to make it fade in on scroll.

### Notes for editing templates (`.ejs`)

- Lines must **not** be indented: the template output is read as Markdown, and indented lines become code blocks.
- In Quarto templates the "percent-equals" tag prints raw HTML and the "percent-dash" tag prints
  escaped text (the opposite of plain EJS).
- Blocks wrapped in `<article>` / `<section>` are kept as-is; Markdown inside `<div>` is re-parsed.

## Quarto extensions (already installed in `_extensions/`)

```bash
quarto add mcanouil/quarto-iconify
quarto install extension quarto-ext/fontawesome
quarto install extension schochastics/academicons
```

---

## Licence

Unless otherwise noted, the content of this repository (text, figures, course material, slides, code)
is licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
(full text in `LICENSE`), © Thomas Lavigne.

Exceptions, which keep their own licence or copyright:

- third-party figures, credited in their caption with their licence
  (list in `teaching/mecencli/images/intro/README.md`);
- the anatomical shapes used in some computer-generated images of the course, adapted from
  [BodyParts3D 4.0](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html),
  © The Database Center for Life Science, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
- published articles, posters and conference papers under `resources/`, whose rights may belong
  to the publisher or co-authors;
- Quarto extensions under `_extensions/`, which keep the licence of their authors.
