"""Cartographies de contrainte du polycopié (solutions analytiques, élasticité linéaire).

    python outils/cartes.py      ->  figures/carte-*.pdf (français) et figures/en/carte-*.pdf (anglais)

artère  : tube épais sous pression (Lamé), p = 16 kPa, r_i = 12 mm, h = 2 mm (TD 4)
trou    : plaque infinie percée, traction 20 MPa selon x (Kirsch), a = 2 mm (TD 6)
flexion : poutre sur deux appuis, force au milieu (théorie des poutres)
console : poutre encastrée à droite, force au bout (théorie des poutres), directions principales
appui   : contact linéique d'un relief arrondi (Hertz, formules de McEwen)

Traction : du blanc au rouge sombre, lignes de niveau pleines. Compression : du blanc au noir, lignes tiretées.
Imprimée en noir et blanc, une carte se lit donc encore (niveaux de gris, type de ligne et mots).
"""
from pathlib import Path
import numpy as np, matplotlib
matplotlib.use("pdf")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap, TwoSlopeNorm, Normalize
from matplotlib import font_manager as fm
import subprocess

FIGURES = Path(__file__).resolve().parent.parent / "figures"
SORTIE, ANGLAIS = FIGURES, False


def tr(fr, en):
    return en if ANGLAIS else fr


for f in ("SourceSansPro-Regular.otf", "SourceSansPro-Semibold.otf", "SourceSansPro-RegularIt.otf"):
    p = subprocess.run(["kpsewhich", f], capture_output=True, text=True).stdout.strip()
    if p: fm.fontManager.addfont(p)
plt.rcParams.update({"font.family": ["Source Sans Pro", "sans-serif"], "font.size": 8, "axes.linewidth": .6,
                     "mathtext.fontset": "dejavusans", "axes.unicode_minus": True, "pdf.fonttype": 3})
ENCRE, ACCENT, GRIS = "#161616", "#B5391F", "#6A6A6A"
ROUGES, NOIRS = ["#FFFFFF", "#F4D9D1", "#DE9583", "#BE4E35", "#7E1F0D"], ["#1E1E1E", "#6B6B6B", "#A8A8A8", "#DADADA", "#FFFFFF"]
DIV = LinearSegmentedColormap.from_list("div", NOIRS + ROUGES[1:])       # compression en noir, traction en rouge
POS, NEG = LinearSegmentedColormap.from_list("pos", ROUGES), LinearSegmentedColormap.from_list("neg", NOIRS)
MM = 1 / 25.4
FL = dict(arrowstyle="-|>", color=ACCENT, lw=1.4, mutation_scale=9)


def barre(fig, im, ax, ticks, unite, **k):
    cb = fig.colorbar(im, ax=ax, orientation="horizontal", fraction=.055, pad=.04, aspect=20, shrink=.84, ticks=ticks, **k)
    cb.outline.set_linewidth(.5); cb.ax.tick_params(width=.5, length=2, labelsize=7.5, colors=ENCRE)
    cb.ax.set_xticks(ticks, [f"{t:g}".replace(".", tr(",", ".")).replace("-", "\u2212") for t in ticks])
    cb.set_label(unite, fontsize=7.5, color=ENCRE, labelpad=1)
    return cb


def artere():
    p, a, h = 16., 12., 2.; b = a + h
    A = p * a**2 / (b**2 - a**2); B = A * b**2
    th = np.linspace(0, 2 * np.pi, 361); r = np.linspace(a, b, 25)
    R, T = np.meshgrid(r, th); X, Y = R * np.cos(T), R * np.sin(T)
    srr, stt = A - B / R**2, A + B / R**2
    sxx = srr * np.cos(T)**2 + stt * np.sin(T)**2
    fig, axs = plt.subplots(1, 3, figsize=(166 * MM, 55 * MM))
    cas = ((stt, r"$\sigma_{\theta\theta}$  " + tr("circonférentielle (kPa)", "circumferential (kPa)"), POS, Normalize(80, 108), [80, 90, 100], (80, 108)),
           (srr, r"$\sigma_{rr}$  " + tr("radiale (kPa)", "radial (kPa)"), NEG, Normalize(-16, 0), [-16, -8, 0], (-16, 0)),
           (sxx, r"$\sigma_{xx}$  " + tr("selon $x$ (kPa)", "along $x$ (kPa)"), DIV, TwoSlopeNorm(0, -40, 108), [-16, 0, 50, 100], (-16, 108)))
    for ax, (s, t, cm, n, tk, lim) in zip(axs, cas):
        im = ax.pcolormesh(X, Y, s, cmap=cm, norm=n, shading="gouraud", rasterized=True)
        for q in (a, b): ax.plot(q * np.cos(th), q * np.sin(th), color=ENCRE, lw=.8)
        for q in np.arange(0, 2 * np.pi, np.pi / 6):
            ax.annotate("", (a * .985 * np.cos(q), a * .985 * np.sin(q)), (a * .76 * np.cos(q), a * .76 * np.sin(q)),
                        arrowprops=dict(arrowstyle="-|>", color=ENCRE, lw=.7, mutation_scale=5))
        ax.text(0, 0, "p = 16 kPa", ha="center", va="center", color=ENCRE, fontsize=8)
        ax.set_aspect("equal"); ax.axis("off"); ax.set_title(t, fontsize=9, color=ENCRE, pad=3)
        cb = barre(fig, im, ax, tk, ""); cb.ax.set_xlim(*lim)
    fig.subplots_adjust(.01, .1, .99, .91, .06); fig.savefig(SORTIE / "carte-artere.pdf", dpi=300); plt.close(fig)


def trou():
    s, a = 20., 2.
    x = np.linspace(-9, 9, 721); y = np.linspace(-6.5, 6.5, 521); X, Y = np.meshgrid(x, y)
    R = np.hypot(X, Y); T = np.arctan2(Y, X); m = R < a; Rr = np.where(m, a, R)
    q, c2, s2 = (a / Rr)**2, np.cos(2 * T), np.sin(2 * T)
    srr = s / 2 * (1 - q) + s / 2 * (1 - 4 * q + 3 * q**2) * c2
    stt = s / 2 * (1 + q) - s / 2 * (1 + 3 * q**2) * c2
    srt = -s / 2 * (1 + 2 * q - 3 * q**2) * s2
    c, n = np.cos(T), np.sin(T)
    sxx = srr * c**2 + stt * n**2 - 2 * srt * c * n
    syy = srr * n**2 + stt * c**2 + 2 * srt * c * n
    sxy = (srr - stt) * c * n + srt * (c**2 - n**2)
    print("trou : sigma_xx entre %.1f et %.1f MPa" % (sxx[~m].min(), sxx[~m].max()))
    fig, (ax, ay) = plt.subplots(1, 2, figsize=(166 * MM, 68 * MM), width_ratios=[1.75, 1])
    im = ax.pcolormesh(X, Y, np.ma.masked_where(m, sxx), cmap=POS, norm=Normalize(0, 60), shading="auto", rasterized=True)
    th = np.linspace(0, 2 * np.pi, 200); ax.fill(a * np.cos(th), a * np.sin(th), "w", ec=ENCRE, lw=.9)
    pas = 32
    for i in range(pas // 2, len(y), pas):
        for j in range(pas // 2, len(x), pas):
            if R[i, j] < a * 1.12: continue
            if abs(X[i, j] - 1.9) < 1.9 and abs(Y[i, j] - 2.5) < .45: continue       # place de l'étiquette
            M = np.array([[sxx[i, j], sxy[i, j]], [sxy[i, j], syy[i, j]]]); v, V = np.linalg.eigh(M); k = V[:, 1]
            ax.plot([X[i, j] - .22 * k[0], X[i, j] + .22 * k[0]], [Y[i, j] - .22 * k[1], Y[i, j] + .22 * k[1]], color=ENCRE, lw=.6, solid_capstyle="round")
    ax.plot([-9, 9, 9, -9, -9], [-6.5, -6.5, 6.5, 6.5, -6.5], color=ENCRE, lw=.8)
    for yy in np.linspace(-5.6, 5.6, 7):
        for sg in (-1, 1): ax.annotate("", (sg * 10.8, yy), (sg * 9.15, yy), arrowprops=dict(arrowstyle="-|>", color=ACCENT, lw=1, mutation_scale=7))
    ax.plot([0, 0], [a, 6.5], color=ENCRE, lw=.8, ls=(0, (4, 3))); ax.plot(0, a, "o", ms=3.5, color=ENCRE, zorder=5); ax.text(.45, a + .5, "60 MPa", fontsize=8, va="center", color=ENCRE, bbox=dict(fc="w", ec="none", pad=1))
    ax.set_xlim(-11, 11); ax.set_ylim(-6.9, 6.9); ax.set_aspect("equal"); ax.axis("off")
    ax.set_title(tr(r"$\sigma_{xx}$ et direction de $\sigma_I$ (traits)", r"$\sigma_{xx}$ and direction of $\sigma_I$ (dashes)"), fontsize=9, color=ENCRE, pad=3); barre(fig, im, ax, [0, 20, 40, 60], "MPa")
    r = np.linspace(a, 5 * a, 200); q = (a / r)**2; stt90 = s / 2 * (1 + q) + s / 2 * (1 + 3 * q**2)
    ay.plot(r / a, stt90 / s, color=ACCENT, lw=1.6); ay.axhline(1, color=GRIS, lw=.7, ls=(0, (4, 3)))
    ay.plot([1, 2], [3, 24.375 / 20], "o", color=ENCRE, ms=4, clip_on=False, zorder=5); ay.text(1.18, 3, tr("3 au bord du trou", "3 at the edge of the hole"), va="center", fontsize=8, color=ENCRE); ay.text(2.12, 1.36, tr("1,22 à un rayon du bord", "1.22 one radius away"), fontsize=8, color=ENCRE)
    ay.set_xlabel(tr("distance au centre  r / a", "distance to the centre  r / a"), color=ENCRE, fontsize=8); ay.set_title(r"$\sigma_{\theta\theta}/\sigma_\infty$ " + tr("le long du tireté", "along the dashed line"), fontsize=9, color=ENCRE, pad=3)
    ay.set_xlim(1, 5); ay.set_ylim(0, 3.2); ay.set_xticks([1, 2, 3, 4, 5]); ay.set_yticks([0, 1, 2, 3]); ay.tick_params(colors=ENCRE, labelsize=7.5, width=.5, length=2)
    for k in ("top", "right"): ay.spines[k].set_visible(False)
    fig.subplots_adjust(.01, .17, .985, .92, .1); fig.savefig(SORTIE / "carte-trou.pdf", dpi=300); plt.close(fig)


def flexion():
    L, H, P = 60., 10., 1.
    x = np.linspace(0, L, 601); y = np.linspace(-H / 2, H / 2, 101); X, Y = np.meshgrid(x, y)
    M = P / 2 * np.minimum(X, L - X); s = -M * Y; s /= np.abs(s).max()
    fl = -2.6 * np.where(X < L / 2, (3 * X * L**2 - 4 * X**3) / L**3, (3 * (L - X) * L**2 - 4 * (L - X)**3) / L**3)
    fig, ax = plt.subplots(figsize=(120 * MM, 52 * MM))
    im = ax.pcolormesh(X, Y + fl, s, cmap=DIV, norm=TwoSlopeNorm(0, -1, 1), shading="gouraud", rasterized=True)
    ax.contour(X, Y + fl, s, levels=[.25, .5, .75], colors=ENCRE, linewidths=.5)
    ax.contour(X, Y + fl, s, levels=[-.75, -.5, -.25], colors=ENCRE, linewidths=.5, linestyles=[(0, (3, 2))])
    for k in (0, -1): ax.plot(X[k], (Y + fl)[k], color=ENCRE, lw=.9); ax.plot(X[:, k], (Y + fl)[:, k], color=ENCRE, lw=.9)
    ax.plot(X[50], fl[50], color=ENCRE, lw=.7); ax.text(1.0, .75, tr("fibre neutre", "neutral axis"), fontsize=7.5, color=ENCRE, style="italic")
    ax.annotate("", (L / 2, H / 2 - 2.7), (L / 2, H / 2 + 4.8), arrowprops=FL); ax.text(L / 2 + 1, H / 2 + 2.6, "F", color=ACCENT, fontsize=10, style="italic")
    for q in (0, L): ax.fill([q, q - 1.7, q + 1.7], [-H / 2, -H / 2 - 3, -H / 2 - 3], fc="w", ec=ENCRE, lw=.8)
    e = dict(fc="w", ec="none", pad=1)
    ax.text(L / 2, H / 2 - 4.4, tr("comprimé", "compressed"), ha="center", va="center", fontsize=8, color=ENCRE, bbox=e); ax.text(L / 2, -H / 2 - .8, tr("tendu", "stretched"), ha="center", va="center", fontsize=8, color=ENCRE, bbox=e)
    ax.set_xlim(-4, L + 4); ax.set_ylim(-H / 2 - 3.6, H / 2 + 5); ax.set_aspect("equal"); ax.axis("off")
    barre(fig, im, ax, [-1, -.5, 0, .5, 1], r"$\sigma_{xx}$ / " + tr("valeur maximale", "maximum value")); fig.subplots_adjust(.01, .2, .99, .99)
    fig.savefig(SORTIE / "carte-flexion.pdf", dpi=300); plt.close(fig)


def console():
    L, H, P = 46., 16., 1.; I = H**3 / 12
    n = P * L * (H / 2) / I                                        # charge vers le bas en x = 0, encastrement en x = L
    fig, ax = plt.subplots(figsize=(112 * MM, 60 * MM))
    for xx in np.arange(2.2, L - .5, 3.0):
        for yy in np.arange(-H / 2 + 1.3, H / 2, 1.92):
            a = P * xx * yy / I; b = P / (2 * I) * ((H / 2)**2 - yy**2)
            v, V = np.linalg.eigh([[a, b], [b, 0.]])
            for val, k in zip(v, V.T):
                l = 1.25 * min(1, .35 + 1.0 * abs(val) / n) if abs(val) / n > .012 else 0
                if l: ax.plot([xx - l * k[0], xx + l * k[0]], [yy - l * k[1], yy + l * k[1]], color=ACCENT if val > 0 else ENCRE, lw=1.6 if val > 0 else .8, solid_capstyle="round")
    ax.plot([0, L, L, 0, 0], [-H / 2, -H / 2, H / 2, H / 2, -H / 2], color=ENCRE, lw=.9)
    ax.fill_between([L, L + 3], -H / 2 - 2, H / 2 + 2, fc="none", ec=GRIS, hatch="////", lw=0); ax.plot([L, L], [-H / 2 - 2, H / 2 + 2], color=ENCRE, lw=1.4)
    ax.annotate("", (0, H / 2 + .2), (0, H / 2 + 7), arrowprops=FL); ax.text(1, H / 2 + 4, "F", color=ACCENT, fontsize=10, style="italic")
    ax.text(L / 2, H / 2 + 1.1, tr("haut : traction (traits épais)", "top: tension (thick lines)"), ha="center", fontsize=8, color=ACCENT); ax.text(L / 2, -H / 2 - 3.0, tr("bas : compression (traits fins)", "bottom: compression (thin lines)"), ha="center", fontsize=8, color=ENCRE)
    ax.set_xlim(-2, L + 4); ax.set_ylim(-H / 2 - 3.6, H / 2 + 7.4); ax.set_aspect("equal"); ax.axis("off")
    fig.subplots_adjust(.01, .01, .99, .99); fig.savefig(SORTIE / "carte-console.pdf", dpi=300); plt.close(fig)


def appui():
    a = 1.; x = np.linspace(-3, 3, 481); z = np.linspace(1e-4, 3.4, 281); X, Z = np.meshgrid(x, z)
    k = a**2 - X**2 + Z**2; w = np.sqrt(k**2 + 4 * X**2 * Z**2)
    m = np.sqrt(np.maximum(0, .5 * (w + k))); n = np.sqrt(np.maximum(0, .5 * (w - k))) * np.sign(X)
    d = m**2 + n**2
    sx = -(m * (1 + (Z**2 + n**2) / d) - 2 * Z); sz = -m * (1 - (Z**2 + n**2) / d); t = n * (m**2 - Z**2) / d
    tm = np.sqrt(((sx - sz) / 2)**2 + t**2)
    fig, axs = plt.subplots(1, 2, figsize=(166 * MM, 58 * MM))
    cas = ((sz, NEG, Normalize(-1, 0), [-1, -.5, 0], r"$\sigma_{yy}/p_0$  (compression)", [-.8, -.6, -.4, -.2], "%.1f"),
           (tm, POS, Normalize(0, .3), [0, .1, .2, .3], r"$\tau_{max}/p_0$  " + tr("(cisaillement maximal)", "(maximum shear stress)"), [.1, .15, .2, .25], "%.2f"))
    for ax, (s, cm, no, tk, ti, niv, _) in zip(axs, cas):
        im = ax.pcolormesh(X, -Z, s, cmap=cm, norm=no, shading="gouraud", rasterized=True)
        ax.contour(X, -Z, s, levels=niv, colors=ENCRE, linewidths=.5, linestyles=[(0, (3, 2))] if ax is axs[0] else "solid")
        Rr = 4.2; q = np.linspace(-2.0, 2.0, 100); ax.fill_between(q, Rr - np.sqrt(Rr**2 - q**2) - .02, 1.15, fc="#DEDEDE", ec=ENCRE, lw=.7)
        ax.annotate("", (0, .42), (0, 1.75), arrowprops=FL)
        ax.plot([-3, 3], [0, 0], color=ENCRE, lw=.8); ax.plot([-3, -3, 3, 3], [0, -3.4, -3.4, 0], color=ENCRE, lw=.8)
        ax.set_aspect("equal"); ax.axis("off"); ax.set_xlim(-3.1, 5.2); ax.set_ylim(-3.5, 1.9); ax.set_title(ti, fontsize=9, color=ENCRE, pad=2)
        barre(fig, im, ax, tk, "")
    f = dict(arrowstyle="-", color=ENCRE, lw=.6, shrinkA=0, shrinkB=2)
    axs[0].annotate(tr("maximale\nen surface", "largest at\nthe surface"), (0, -.02), (3.25, -.85), va="center", fontsize=8, color=ENCRE, arrowprops=f); axs[0].plot(0, 0, "o", ms=3.5, color="w", mec=ENCRE, mew=.8, zorder=5)
    axs[1].annotate(tr("maximal sous\nla surface", "largest below\nthe surface"), (0, -.786), (3.25, -1.7), va="center", fontsize=8, color=ENCRE, arrowprops=f); axs[1].plot(0, -.786, "o", ms=3.5, color="w", mec=ENCRE, mew=.8, zorder=5)
    fig.subplots_adjust(.01, .09, .99, .93, .05); fig.savefig(SORTIE / "carte-appui.pdf", dpi=300); plt.close(fig)


if __name__ == "__main__":
    for ANGLAIS, SORTIE in ((False, FIGURES), (True, FIGURES / "en")):
        SORTIE.mkdir(exist_ok=True)
        artere(); trou(); flexion(); console(); appui()
        print("cartes écrites dans", SORTIE)
