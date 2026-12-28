"""Dessins des couvertures du polycopié : figures/couverture-<nom>-avant.pdf et -arriere.pdf, sans texte,
sur une page A4 et 5 mm autour (fond perdu). Le texte, et le dessin des paires 0 et 1, sont dans annexes/couvertures.tex.

    python outils/couvertures.py [nom]        (numpy, scipy, matplotlib, pillow)

fibres         : fibres ondulées au repos (quatrième), puis recrutées une à une (première) ; leur limite trace une courbe en J
artere         : la paroi sous pression (première), puis coupée, ouverte de 100° (quatrième) ; même aire de matière
femur          : l'image de synthèse du chapitre 7 (première) et les directions principales calculées dans la même coupe (quatrième)
"""
import sys
from pathlib import Path
import numpy as np, matplotlib
matplotlib.use("pdf")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection

FIGURES = Path(__file__).resolve().parent.parent / "figures"
RENDUS = Path(__file__).resolve().parents[2] / "images" / "intro" / "scripts" / "rendus"
ENCRE, ACCENT, GRIS, MAT = "#161616", "#B5391F", "#6A6A6A", "#F1F1F1"
L, H, FP, PT = 210, 297, 5, 72 / 25.4                       # page en mm ; épaisseurs de trait données en mm


def page():
    fig = plt.figure(figsize=((L + 2 * FP) / 25.4, (H + 2 * FP) / 25.4)); ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(-FP, L + FP); ax.set_ylim(-FP, H + FP); ax.axis("off")
    return fig, ax


def ecrire(fig, nom):
    fig.savefig(FIGURES / f"couverture-{nom}.pdf", transparent=True, metadata={"CreationDate": None}); plt.close(fig)
    print("->", f"figures/couverture-{nom}.pdf")


def fibres():
    n, bas, haut = 34, 10., 184.
    y0 = np.linspace(bas, haut, n); rng = np.random.default_rng(4)
    ph = np.cumsum(rng.normal(0, .30, n)); long_ = 21 * (1 + .05 * np.cumsum(rng.normal(0, .25, n)))
    c = 2.7; xr = 12 + 176 * np.log(1 + (y0 - bas) / (haut - bas) * (np.exp(c) - 1)) / c   # où chaque fibre devient tendue : une courbe en J
    for nom, dx in (("avant", 0.), ("arriere", -L)):
        fig, ax = page(); x = np.arange(-FP, L + FP + .01, .25); xx = x + dx
        for y, p, l, t in zip(y0, ph, long_, xr):
            s = np.clip((t - xx) / 150, 0, 1); A = 2.05 * np.sqrt(s * (2 - s))       # l'ondulation s'efface à l'approche de xr
            z = y + A * np.sin(2 * np.pi * xx / l + p)
            on = xx <= t
            ax.plot(x[on], z[on], color=ENCRE, lw=.36 * PT, solid_capstyle="butt")
            if (~on).any():
                ax.plot(np.r_[t - dx, x[~on]], np.r_[y, z[~on]], color=ACCENT, lw=.95 * PT, solid_capstyle="butt")
        ecrire(fig, f"fibres-{nom}")


def artere():
    n, ang = 13, 100.
    # sous pression : lames tendues, paroi mince
    fig, ax = page(); cx, cy, ri, re = 105., 158., 78., 97.
    t = np.linspace(0, 2 * np.pi, 721)
    ax.fill(np.r_[cx + re * np.cos(t), cx + ri * np.cos(t[::-1])], np.r_[cy + re * np.sin(t), cy + ri * np.sin(t[::-1])], color=MAT, lw=0)
    for k, r in enumerate(np.sqrt(np.linspace(ri**2, re**2, n))):
        ax.plot(cx + r * np.cos(t), cy + r * np.sin(t), color=ENCRE, lw=(.6 if k in (0, n - 1) else .25) * PT)
    for a in np.arange(0, 2 * np.pi, 2 * np.pi / 36):
        ax.annotate("", (cx + (ri - .8) * np.cos(a), cy + (ri - .8) * np.sin(a)), (cx + (ri - 9.5) * np.cos(a), cy + (ri - 9.5) * np.sin(a)),
                    arrowprops=dict(arrowstyle="-|>,head_width=.13,head_length=.3", color=ACCENT, lw=.45 * PT, mutation_scale=12, shrinkA=0, shrinkB=0))
    ecrire(fig, "artere-avant")
    # coupée : elle s'ouvre, se raccourcit, s'épaissit (même aire) ; les lames ondulent
    fig, ax = page(); cx, cy = 100., 104.; part = (360 - ang) / 360
    ri2 = 56.; re2 = np.sqrt(ri2**2 + (re**2 - ri**2) / part)
    a0 = np.radians(18 + ang / 2); a = np.linspace(a0, a0 + 2 * np.pi * part, 2400)
    ax.fill(np.r_[cx + re2 * np.cos(a), cx + ri2 * np.cos(a[::-1])], np.r_[cy + re2 * np.sin(a), cy + ri2 * np.sin(a[::-1])], color=MAT, lw=0)
    rng = np.random.default_rng(2)
    for k, r in enumerate(np.sqrt(np.linspace(ri2**2, re2**2, n))):
        A = 0 if k in (0, n - 1) else .55
        q = r + A * np.sin(r * a / 1.15 + rng.uniform(0, 6)) * np.clip((a - a[0]) * r / 4, 0, 1) * np.clip((a[-1] - a) * r / 4, 0, 1)
        ax.plot(cx + q * np.cos(a), cy + q * np.sin(a), color=ENCRE, lw=(.6 if A == 0 else .25) * PT)
    for b in (a[0], a[-1]):
        ax.plot(cx + np.array([ri2, re2]) * np.cos(b), cy + np.array([ri2, re2]) * np.sin(b), color=ENCRE, lw=.6 * PT, solid_capstyle="round")
    b = np.linspace(a[0] - .05, a[-1] - 2 * np.pi + .05, 80); rm = (ri2 + re2) / 2
    ax.plot(cx + rm * np.cos(b), cy + rm * np.sin(b), color=ACCENT, lw=.55 * PT)
    for i, j in ((0, 4), (-1, -5)):
        ax.annotate("", (cx + rm * np.cos(b[i]), cy + rm * np.sin(b[i])), (cx + rm * np.cos(b[j]), cy + rm * np.sin(b[j])),
                    arrowprops=dict(arrowstyle="-|>,head_width=.17,head_length=.4", color=ACCENT, lw=.55 * PT, mutation_scale=14, shrinkA=0, shrinkB=0))
    ecrire(fig, "artere-arriere")


def femur():
    from PIL import Image
    from scipy.ndimage import binary_fill_holes, binary_opening, label, distance_transform_edt, gaussian_filter, map_coordinates
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import spsolve
    im = Image.open(RENDUS / "femur.jpeg").convert("RGB"); W, Hi = im.size
    ech = 196 / W; ox, bas = 12., 1240                # mm par pixel, bord gauche, ligne de l'image posée au bas de la page
    g = np.asarray(im).astype(float); os_ = binary_fill_holes(binary_opening(g.min(2) < 236, iterations=2))
    blanc = np.clip(gaussian_filter(os_.astype(float), 1.2) * 2.2, 0, 1)[..., None]     # le fond du rendu, tout à fait blanc
    fig, ax = page()
    sous = bas + 24                                   # le fond perdu, sous la page
    ax.imshow((g * blanc + 255 * (1 - blanc)).round().astype("u1")[:sous], extent=(ox, ox + W * ech, (bas - sous) * ech, bas * ech), interpolation="none")
    ax.set_xlim(-FP, L + FP); ax.set_ylim(-FP, H + FP)
    ecrire(fig, "femur-avant")
    # la coupe : le contour de l'image, sans le petit trochanter, qui est derrière le plan
    m = os_.copy()
    from matplotlib.path import Path as Trace
    yy, xx = np.mgrid[0:Hi, 0:W]; pts = np.c_[xx.ravel(), yy.ravel()]
    m &= ~Trace([(300, 600), (345, 640), (392, 740), (447, 850), (461, 1035), (448, 1306), (300, 1306)]).contains_points(pts).reshape(Hi, W)
    lab, k = label(m); m = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1
    m[1240:] = m[1240]                                # la diaphyse continue sous le bas de la page
    # déformation plane, éléments Q4 ; os cortical en périphérie, spongieux au centre, canal médullaire presque sans raideur
    q = 6; M = m[:Hi // q * q, :W // q * q].reshape(Hi // q, q, W // q, q).mean((1, 3))[::-1] > .5; ny, nx = M.shape
    mm = 100 / 725 * q                                # environ 100 mm d'os sur 725 pixels
    d = distance_transform_edt(np.pad(M, ((40, 0), (0, 0)), mode="edge"))[40:] * mm; Yc = (np.arange(ny)[:, None] + .5) * q; Yc = np.broadcast_to(Yc, M.shape)
    ep = np.interp(Yc, [40, 330, 560, 900, 1130], [6.2, 5.6, 2.8, 1.2, .9])
    Xc = np.broadcast_to((np.arange(nx) + .5) * q, M.shape); cort = np.clip((ep - d) / .8 + .5, 0, 1)
    canal = M & (cort < .5) & (Yc < 415 - 120 * ((Xc - 620) / 95)**2)               # le canal médullaire, en voûte comme sur l'image
    E = np.where(M, .4 + 17 * cort, 0); E[canal] = .005
    el = np.argwhere(M); nn = np.zeros((ny + 1, nx + 1), bool)
    for a, b in ((0, 0), (0, 1), (1, 1), (1, 0)): nn[el[:, 0] + a, el[:, 1] + b] = True
    nid = -np.ones(nn.shape, int); N = nn.sum(); nid[nn] = np.arange(N)
    nu, c = .3, 1 / np.sqrt(3); C = np.array([[1 - nu, nu, 0], [nu, 1 - nu, 0], [0, 0, .5 - nu]]) / ((1 + nu) * (1 - 2 * nu)); Ke = np.zeros((8, 8))

    def B(x, y):
        dN = np.array([[-(1 - y), 1 - y, 1 + y, -(1 + y)], [-(1 - x), -(1 + x), 1 + x, 1 - x]]) / 2
        b = np.zeros((3, 8)); b[0, ::2] = dN[0]; b[1, 1::2] = dN[1]; b[2, ::2] = dN[1]; b[2, 1::2] = dN[0]; return b
    for x in (-c, c):
        for y in (-c, c): Ke += B(x, y).T @ C @ B(x, y) / 4
    en = np.stack([nid[el[:, 0], el[:, 1]], nid[el[:, 0], el[:, 1] + 1], nid[el[:, 0] + 1, el[:, 1] + 1], nid[el[:, 0] + 1, el[:, 1]]], 1)
    ed = np.stack([2 * en, 2 * en + 1], 2).reshape(len(el), 8)
    K = coo_matrix(((E[M][:, None, None] * Ke).ravel(), (np.repeat(ed, 8, 1).ravel(), np.tile(ed, (1, 8)).ravel())), (2 * N, 2 * N)).tocsc()
    iy, ix = np.nonzero(nn); xn, yn = ix * q, Hi // q * q - iy * q; nb = np.bincount(en.ravel(), minlength=N); bord = nb < 4
    # appui de la hanche sur la tête (16° de la verticale), traction des abducteurs sur le grand trochanter, diaphyse encastrée
    f = np.zeros(2 * N); tx, ty = 332, 352; ph = np.degrees(np.arctan2(xn - tx, ty - yn)); ray = np.hypot(xn - tx, yn - ty)
    t = bord & (abs(ph + 14) < 34) & (ray > 150); w = np.cos(np.radians((ph[t] + 14) * 90 / 36)); w /= w.sum()
    a1, a2 = np.radians(16), np.radians(28); f[2 * np.nonzero(t)[0]] += w * np.sin(a1) * 2300; f[2 * np.nonzero(t)[0] + 1] -= w * np.cos(a1) * 2300
    g_ = np.nonzero(bord & (xn > 760) & (yn < 520))[0]; f[2 * g_] -= np.sin(a2) * 1250 / len(g_); f[2 * g_ + 1] += np.cos(a2) * 1250 / len(g_)
    base = iy == iy.min(); libre = np.setdiff1d(np.arange(2 * N), np.r_[2 * np.nonzero(base)[0], 2 * np.nonzero(base)[0] + 1])
    U = np.zeros(2 * N); U[libre] = spsolve(K[libre][:, libre], f[libre])
    sig = E[M][:, None] * ((U[ed] @ B(0, 0).T) @ C); S = np.zeros((3, ny, nx)); S[:, M] = sig.T
    th = .5 * np.arctan2(2 * S[2], S[0] - S[1]); fl = lambda a, s=2.2: gaussian_filter(np.where(M, a, 0), s)
    c2, s2 = fl(np.cos(2 * th)), fl(np.sin(2 * th))     # direction de la plus grande contrainte principale, lissée
    vide = gaussian_filter(np.kron(canal[::-1], np.ones((q, q))).astype(float), 9); vide = np.pad(vide, ((0, Hi - vide.shape[0]), (0, W - vide.shape[1])), mode="edge") > .5
    dist = distance_transform_edt(np.pad(m & ~vide, ((0, 60), (0, 0)), mode="edge"))[:Hi]    # en pixels de l'image, depuis le contour et depuis le canal
    lire = lambda ch, X, Y: map_coordinates(ch, [[(Hi // q * q - Y) / q - .5], [X / q - .5]], order=1, mode="nearest")[0]

    def suivre(p, comp, occ, sep):
        bouts = []
        for sens in (1, -1):
            x, y = p; d0 = None; P = [(x, y)]
            for _ in range(900):
                a = .5 * np.arctan2(lire(s2, x, y), lire(c2, x, y)) + (np.pi / 2 if comp else 0); v = np.array([np.cos(a), -np.sin(a)])
                if d0 is None: v = v * sens
                elif v @ d0 < 0: v = -v
                d0 = v; x, y = x + 2 * v[0], y + 2 * v[1]
                if not (0 <= x < W and 0 <= y < sous) or dist[int(y), int(x)] < 5: break
                o = occ[int(y) // 4, int(x) // 4]
                if o is not None and min((x - u)**2 + (y - z)**2 for u, z in o) < (.55 * sep)**2: break
                P.append((x, y))
            bouts.append(P)
        return np.array(bouts[1][::-1] + bouts[0][1:])

    fig, ax = page(); px = lambda P: (ox + P[:, 0] * ech, (bas - P[:, 1]) * ech)
    # des lignes régulièrement espacées dans chacune des deux familles (Jobard et Lefer) : une nouvelle part à côté d'une ancienne
    for comp, coul, ep_, sep, graine in ((True, ENCRE, .36, 15, (330, 300)), (False, ACCENT, .32, 15, (600, 640))):
        occ = np.full((Hi // 4 + 1, W // 4 + 1), None, object); lignes = []

        def ajoute(P):
            lignes.append(P); R = int(np.ceil(sep / 4)) + 1
            for u, z in P[::2]:
                for i in range(max(0, int(z) // 4 - R), min(occ.shape[0], int(z) // 4 + R + 1)):
                    for j in range(max(0, int(u) // 4 - R), min(occ.shape[1], int(u) // 4 + R + 1)):
                        if occ[i, j] is None: occ[i, j] = []
                        occ[i, j].append((u, z))
        ajoute(suivre(graine, comp, occ, sep)); i = 0
        while i < len(lignes):
            P = lignes[i]; i += 1
            if len(P) < 4: continue
            n_ = np.gradient(P, axis=0); n_ = np.stack([-n_[:, 1], n_[:, 0]], 1); n_ /= np.linalg.norm(n_, axis=1)[:, None] + 1e-9
            for k_ in range(2, len(P) - 2, 4):
                for s in (1, -1):
                    p = P[k_] + s * sep * n_[k_]
                    if not (0 <= p[0] < W and 0 <= p[1] < sous) or dist[int(p[1]), int(p[0])] < 6: continue
                    o = occ[int(p[1]) // 4, int(p[0]) // 4]
                    if o is not None and min((p[0] - u)**2 + (p[1] - z)**2 for u, z in o) < (.96 * sep)**2: continue
                    Q = suivre(p, comp, occ, sep)
                    if len(Q) > 14: ajoute(Q)
        ax.add_collection(LineCollection([np.c_[px(P)] for P in lignes if len(P) > 14], colors=coul, linewidths=ep_ * PT, capstyle="round"))
        print("  femur :", "compression" if comp else "traction", len(lignes), "lignes")
    ax.contour(ox + (np.arange(W) + .5) * ech, (bas - np.arange(Hi) - .5) * ech, gaussian_filter(m.astype(float), 2.5), [.5], colors=ENCRE, linewidths=.6 * PT)
    ax.contour(ox + (np.arange(W) + .5) * ech, (bas - np.arange(Hi) - .5) * ech, gaussian_filter((vide & m).astype(float), 2.5), [.5], colors=ENCRE, linewidths=.35 * PT)
    ax.set_xlim(-FP, L + FP); ax.set_ylim(-FP, H + FP)
    ecrire(fig, "femur-arriere")


if __name__ == "__main__":
    for nom in sys.argv[1:] or ("fibres", "artere", "femur"):
        globals()[nom]()
