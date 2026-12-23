#!/usr/bin/env python3
"""PDF versions of the course, the problem sets and the slides.

The French course notes are not made here: they are compiled with LaTeX (../poly/) before the render, and
Quarto copies their PDF (../pdf/mecencli-cours-complet.pdf) to the site.
The other PDFs are printed from the rendered pages by Chrome (no LaTeX): formulas, colours and figures
are those of the site. They go to <site>/teaching/mecencli/pdf/, where the « PDF » buttons
(assets/parcours.js) and the « Télécharger en PDF » section of the home page look for them.

Automatic: .github/workflows/publish.yml runs this script after each render, before publishing.
Only the PDFs whose page changed are printed again: the others are copied from the published site
(--reuse), so that the gh-pages branch does not grow by 66 MB at each push. What is compared is in
manifest.json, next to the PDFs. A change in assets/ or in a shared style prints everything again.
By hand, from the root of the repository:

    quarto render
    python3 teaching/mecencli/tools/export_pdf.py              # everything
    python3 teaching/mecencli/tools/export_pdf.py 02 seance-1  # only the names that contain these texts
    python3 teaching/mecencli/tools/export_pdf.py --reuse DIR  # copy the unchanged PDFs from DIR

Needs Chrome, Chromium or Edge (131 or later for the page numbers), found automatically or given
by the CHROME environment variable. The merged files (complete course, all problem sets) also need
`pip install pypdf`; without it, they are skipped.
"""
import functools, hashlib, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
SITE = Path(os.environ.get("SITE_DIR", REPO / "docs"))
OUT = SITE / "teaching" / "mecencli" / "pdf"
CHAPTERS = ["01-introduction", "02-contraintes", "03-deformations", "04-petites-transformations",
            "05-probleme-mecanique", "06-comportement", "07-croissance-remodelage"]
APPENDIX = ["annexe-outils-math", "glossaire"]
TDS = ["td1-contraintes", "td2-deformations", "td3-petites-grandes", "td4-artere",
       "td5-identification", "td6-concentration"]


def find_chrome():
    names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome", "microsoft-edge"]
    paths = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
             "/Applications/Chromium.app/Contents/MacOS/Chromium",
             "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
             r"C:\Program Files\Google\Chrome\Application\chrome.exe"]
    for c in [os.environ.get("CHROME")] + [shutil.which(n) for n in names] + paths:
        if c and Path(c).exists():
            return c
    sys.exit("Chrome not found: install it, or set the CHROME environment variable.")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def jobs():
    """(name of the PDF, page to print)"""
    for lang, prefix in (("", "mecencli-"), ("en/", "mecencli-en-")):
        page = f"teaching/mecencli/{lang}"
        if lang:                                 # French: the course notes of ../poly/
            yield prefix + "accueil", page + "index.html?pdf=cours"
            for p in CHAPTERS + APPENDIX:
                yield prefix + p, page + p + ".html?pdf=cours"
        for t in TDS:
            yield prefix + t, page + f"entrainement/{t}.html?pdf=enonce"
            yield prefix + t + "-corrige", page + f"entrainement/{t}.html?pdf=corrige"
        for n in (1, 2, 3, 4):
            yield f"{prefix}seance-{n}", f"teaching/mecencli-slides/{lang}seance-{n}.html?print-pdf"


def merged():
    """(name of the PDF, its title, the PDFs it holds)"""
    for p, course, sets, sol in (("mecencli-", "Introduction à la mécanique des milieux continus", "TD, énoncés", "TD, corrigés"),
                                 ("mecencli-en-", "Introduction to Continuum Mechanics", "Problem sets", "Problem sets with solutions")):
        if p != "mecencli-":
            yield p + "cours-complet", course, [p + x for x in ["accueil"] + CHAPTERS + APPENDIX]
        yield p + "td-enonces", f"{course} — {sets}", [p + t for t in TDS]
        yield p + "td-corriges", f"{course} — {sol}", [p + t + "-corrige" for t in TDS]


def digest(*parts):
    h = hashlib.sha256()
    for p in parts:
        h.update(p.read_bytes() if isinstance(p, Path) else p.encode())
    return h.hexdigest()


def keys():
    """What each PDF depends on: the content of its page, the scripts, styles and pictures, this script."""
    t = SITE / "teaching"
    files = lambda d: sorted(p for p in d.rglob("*") if p.is_file() and p.name != ".DS_Store")
    course = digest(Path(__file__), *files(t / "mecencli" / "assets"), *files(t / "mecencli" / "images"))
    slides = digest(course, *files(t / "mecencli-slides" / "resources"))
    out = {}
    for name, page in jobs():
        path, mode = page.split("?")
        html = (SITE / path).read_text(encoding="utf-8")
        deck = "mecencli-slides" in path         # the menus and the footer of the site do not matter
        m = re.search(r'<div class="slides">.*' if deck else r"<main.*?</main>", html, re.S)
        out[name] = digest(slides if deck else course, mode, m.group(0) if m else html)
    for name, title, parts in merged():
        out[name] = digest(title, *(out[p] for p in parts))
    return out


def main():
    if not (SITE / "teaching" / "mecencli" / "index.html").exists():
        sys.exit(f"{SITE} holds no rendered site: run « quarto render » first.")
    only, reuse = sys.argv[1:], None
    if "--reuse" in only:
        i = only.index("--reuse")
        reuse = Path(only[i + 1])
        del only[i:i + 2]
    chrome = find_chrome()
    OUT.mkdir(parents=True, exist_ok=True)
    key, kept = keys(), set()
    if reuse and (reuse / "manifest.json").exists():
        old = json.loads((reuse / "manifest.json").read_text())
        for name, k in key.items():
            if old.get(name) == k and (reuse / f"{name}.pdf").exists():
                shutil.copy2(reuse / f"{name}.pdf", OUT)
                kept.add(name)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(SITE)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"

    def print_page(job):
        name, page = job
        target = OUT / f"{name}.pdf"
        for _ in range(8):                           # Chrome sometimes prints an empty page, at once: try again,
            profile = tempfile.mkdtemp()             # with a new profile (with the same one, it fails again)
            cmd = [chrome, "--headless=new", "--disable-gpu", "--no-first-run", "--no-pdf-header-footer", "--hide-scrollbars",
                   "--virtual-time-budget=45000", f"--user-data-dir={profile}", f"--print-to-pdf={target}", url + page]
            if hasattr(os, "geteuid") and os.geteuid() == 0:
                cmd.insert(1, "--no-sandbox")
            target.unlink(missing_ok=True)
            try:
                subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=150)
            except subprocess.TimeoutExpired:
                pass
            shutil.rmtree(profile, ignore_errors=True)
            if target.exists() and target.stat().st_size > 10_000:
                print(f"  {name}.pdf  {target.stat().st_size // 1024} KB", flush=True)
                return None
        target.unlink(missing_ok=True)               # never publish an empty PDF: keep the one that is online
        if reuse and (reuse / f"{name}.pdf").exists():
            shutil.copy2(reuse / f"{name}.pdf", OUT)
        print(f"  {name}.pdf  FAILED", flush=True)
        return name

    todo = [j for j in jobs() if j[0] not in kept and (not only or any(o in j[0] for o in only))]
    missing = {p for name, _, parts in merged() if name not in kept for p in parts}
    todo = [j for j in todo if not j[0].endswith("accueil") or j[0] in missing]
    print(f"{len(todo)} PDFs to print with {chrome}, {len(kept)} unchanged")
    with ThreadPoolExecutor(max_workers=max(2, min(4, os.cpu_count() or 2))) as pool:
        failed = [f for f in pool.map(print_page, todo) if f]
    server.shutdown()

    if not only:
        try:
            from pypdf import PdfReader, PdfWriter
        except ImportError:
            print("pypdf is not installed: no merged files (pip install pypdf)")
        else:
            for name, title, parts in merged():
                if name in kept:
                    continue
                parts = [p for p in parts if (OUT / f"{p}.pdf").exists()]
                w = PdfWriter()
                for p in parts:
                    r = PdfReader(OUT / f"{p}.pdf")
                    name_ = (r.metadata.title if r.metadata else None) or p
                    w.append(r, outline_item=name_.split(" – Thomas")[0], import_outline=False)
                w.add_metadata({"/Title": title, "/Author": "Thomas Lavigne"})
                w.compress_identical_objects()
                w.write(OUT / f"{name}.pdf")
                print(f"  {name}.pdf  {len(w.pages)} pages")
        for p in OUT.glob("*accueil.pdf"):           # only used as the first pages of the complete course
            p.unlink()
        done = {n: k for n, k in key.items() if (OUT / f"{n}.pdf").exists() and n not in failed}
        (OUT / "manifest.json").write_text(json.dumps(done, indent=1))
    if failed:
        sys.exit(f"{len(failed)} PDF(s) failed: {', '.join(failed)}")


if __name__ == "__main__":
    main()
