#!/usr/bin/env python3
"""PDF versions of the problem sets and the slides.

The course notes, in French and in English, are not made here: they are compiled with LaTeX (../poly/) before
the render, and Quarto copies their PDFs (../pdf/mecencli-cours-complet.pdf, mecencli-en-…) to the site.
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

MathJax and the web fonts reach Chrome through this script, which downloads each file once and tries
again when the network fails. A page is printed once its formulas are drawn (READY). A PDF where some
are still written in LaTeX is printed again, and never published: the one that is online stays.

Needs Chrome, Chromium or Edge (131 or later for the page numbers), found automatically or given
by the CHROME environment variable. The check of the formulas and the merged files (all problem sets)
also need `pip install pypdf`; without it, they are skipped.
"""
import base64, functools, hashlib, http.server, json, os, re, select, shutil, subprocess, sys, tempfile, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
SITE = Path(os.environ.get("SITE_DIR", REPO / "docs"))
OUT = SITE / "teaching" / "mecencli" / "pdf"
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


# Files of the web (MathJax, fonts, icons): in the pages, https://host/… becomes /_web/host/…, served by web()
WEB = re.compile(rb"https://(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|code\.iconify\.design)/")
AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
web_files, web_locks, web_lock = {}, {}, threading.Lock()


def web(path):
    """The file https://<path> and its type, downloaded once; None after six failures."""
    with web_lock:
        lock = web_locks.setdefault(path, threading.Lock())
    with lock:
        for wait in (0, 1, 2, 4, 8, 16):
            if path in web_files:
                break
            time.sleep(wait)
            try:
                with urllib.request.urlopen(urllib.request.Request("https://" + path, headers={"User-Agent": AGENT}), timeout=20) as f:
                    web_files[path] = WEB.sub(rb"/_web/\1/", f.read()), f.headers.get("Content-Type", "application/octet-stream")
            except OSError as e:
                error = e
        else:
            if path not in web_files:
                print(f"  https://{path}: {error}", flush=True)
        return web_files.get(path)


class Server(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        file = Path(self.translate_path(self.path))
        if self.path.startswith("/_web/"):
            found = web(self.path[6:])
        elif file.suffix in (".html", ".css") and file.is_file():
            found = WEB.sub(rb"/_web/\1/", file.read_bytes()), self.guess_type(str(file))
        else:
            return super().do_GET()
        if not found:
            return self.send_error(502)
        self.send_response(200)
        self.send_header("Content-Type", found[1])
        self.send_header("Content-Length", str(len(found[0])))
        self.end_headers()
        try:
            self.wfile.write(found[0])
        except ConnectionError:                      # Chrome closed the page
            pass

    def log_message(self, *a):
        pass


# Can the page be printed? The slides use MathJax 2 (through reveal.js), the course pages MathJax 3.
# If so, a summary of the figures: it changes as long as one of them is moving.
READY = """(() => {
  const figures = () => "ready " + [...[...document.querySelectorAll(".mw")].map(e => e.innerHTML).join("")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
  const M = window.MathJax;
  if (document.readyState !== "complete" || document.fonts.status !== "loaded" || ![...document.images].every(i => i.complete)) return false;
  window.firstLook = window.firstLook || Date.now();               // the icons too, but not for more than 15 s
  if (Date.now() - firstLook < 15000 && [...document.querySelectorAll("iconify-icon")].some(i => i.status === "loading")) return false;
  if (document.querySelector(".mw") && !(window.MW && MW.printing === false)) return false;   // the figures go to their last step
  if (window.Reveal) {
    const q = M && M.Hub && M.isReady && M.Hub.queue;
    return !!q && !q.pending && !q.running && !q.queue.length && !!document.querySelector(".pdf-page")
      && [...document.querySelectorAll(".slides span.math")].every(e => e.querySelector("script[type^='math/tex']")) && figures();
  }
  if (!document.getElementById("MathJax-script")) return figures();
  if (M && M.startup && M.startup.promise && !window.mathWait) { window.mathWait = 1; M.startup.promise.then(() => { window.mathWait = 2; }); }
  return window.mathWait === 2 && figures();
})()"""


def chrome_pdf(chrome, url, target, timeout=120):
    """Opens the page, waits until it is ready, prints it. Chrome gets its orders through a pipe (DevTools protocol).
    Not --print-to-pdf --virtual-time-budget: its clock runs faster than the network, and MathJax gave up on its files."""
    import fcntl                                      # macOS and Linux only
    end, profile, count, rest = time.time() + timeout, tempfile.mkdtemp(), 0, b""
    high = lambda fd: (fcntl.fcntl(fd, fcntl.F_DUPFD_CLOEXEC, 20), os.close(fd))[0]
    (their_in, our_out), (our_in, their_out) = map(high, os.pipe()), map(high, os.pipe())
    cmd = [chrome, "--headless=new", "--remote-debugging-pipe", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
           f"--user-data-dir={profile}", "about:blank"]
    if os.geteuid() == 0:
        cmd.insert(1, "--no-sandbox")
    process = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=False,
                               preexec_fn=lambda: (os.dup2(their_in, 3), os.dup2(their_out, 4)))
    os.close(their_in), os.close(their_out)

    def ask(method, session=None, **params):
        nonlocal count, rest
        count += 1
        order = {"id": count, "method": method, "params": params, **({"sessionId": session} if session else {})}
        data = json.dumps(order).encode() + b"\0"
        while data:
            data = data[os.write(our_out, data):]
        while True:
            message, found, after = rest.partition(b"\0")
            if found:
                rest = after
                message = json.loads(message)
                if message.get("id") == count:
                    if "error" in message:
                        raise OSError(message["error"].get("message"))
                    return message["result"]
                continue
            if not select.select([our_in], [], [], max(0, end - time.time()))[0]:
                raise TimeoutError(method)
            chunk = os.read(our_in, 1 << 20)
            if not chunk:
                raise OSError("Chrome stopped")
            rest += chunk

    try:
        page = ask("Target.createTarget", url="about:blank")["targetId"]
        tab = ask("Target.attachToTarget", targetId=page, flatten=True)["sessionId"]
        ask("Page.navigate", tab, url=url)
        ready, before, since = 0, None, None
        while ready < 3:                              # three times in a row the same page: the figures have stopped
            if time.time() > end:
                raise TimeoutError("page not ready")
            time.sleep(1)
            now = ask("Runtime.evaluate", tab, expression=READY)["result"].get("value")
            ready, before = ready + 1 if now and now == before else 0, now
            since = now and (since or time.time())
            if since and time.time() - since > 45:    # a figure that never stops
                break
        pdf = ask("Page.printToPDF", tab, printBackground=True, preferCSSPageSize=True)["data"]
        target.write_bytes(base64.b64decode(pdf))
        ask("Browser.close")
    finally:
        os.close(our_out), os.close(our_in)
        try:
            process.wait(10)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
        shutil.rmtree(profile, ignore_errors=True)


RAW = re.compile(r"\\[(\[]|\\(vect|tens|sigma|d?frac|mathrm|text|begin)\b|Math Processing Error|Loading \[MathJax")


def raw_formulas(pdf):
    """Pages where a formula was printed as LaTeX source: MathJax was not loaded, or not finished."""
    try:
        from pypdf import PdfReader
    except ImportError:
        return []
    return [i for i, p in enumerate(PdfReader(pdf).pages, 1) if RAW.search(p.extract_text())]


def jobs():
    """(name of the PDF, page to print)"""
    for lang, prefix in (("", "mecencli-"), ("en/", "mecencli-en-")):
        page = f"teaching/mecencli/{lang}"
        for t in TDS:
            yield prefix + t, page + f"entrainement/{t}.html?pdf=enonce"
            yield prefix + t + "-corrige", page + f"entrainement/{t}.html?pdf=corrige"
        for n in (1, 2, 3, 4):
            yield f"{prefix}seance-{n}", f"teaching/mecencli-slides/{lang}seance-{n}.html?print-pdf"


def merged():
    """(name of the PDF, its title, the PDFs it holds)"""
    for p, course, sets, sol in (("mecencli-", "Introduction à la mécanique des milieux continus", "TD, énoncés", "TD, corrigés"),
                                 ("mecencli-en-", "Introduction to Continuum Mechanics", "Problem sets", "Problem sets with solutions")):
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
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Server, directory=str(SITE)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"

    def print_page(job):
        name, page = job
        target = OUT / f"{name}.pdf"
        for _ in range(3):
            target.unlink(missing_ok=True)
            try:
                chrome_pdf(chrome, url + page, target)
                if target.stat().st_size < 10_000:
                    raise OSError("empty page")
                raw = raw_formulas(target)
            except OSError as e:                     # TimeoutError is one too
                print(f"  {name}.pdf  {e}, printed again", flush=True)
                continue
            if not raw:
                print(f"  {name}.pdf  {target.stat().st_size // 1024} KB", flush=True)
                return None
            print(f"  {name}.pdf  formulas not drawn (pages {raw}), printed again", flush=True)
        target.unlink(missing_ok=True)               # never publish a bad PDF: keep the one that is online
        if reuse and (reuse / f"{name}.pdf").exists():
            shutil.copy2(reuse / f"{name}.pdf", OUT)
        print(f"  {name}.pdf  FAILED", flush=True)
        if os.environ.get("GITHUB_ACTIONS"):         # shown on the page of the run
            print(f"::warning::{name}.pdf was not printed: the site keeps the previous version", flush=True)
        return name

    todo = [j for j in jobs() if j[0] not in kept and (not only or any(o in j[0] for o in only))]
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
        done = {n: k for n, k in key.items() if (OUT / f"{n}.pdf").exists() and n not in failed}
        (OUT / "manifest.json").write_text(json.dumps(done, indent=1))
    if failed:
        sys.exit(f"{len(failed)} PDF(s) failed: {', '.join(failed)}")


if __name__ == "__main__":
    main()
