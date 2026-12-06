"""Title images of the MECENCLI lecture slides (round crop on the title slide).
Same colour maps as the course figures: blue = compression, red = tension.
Run:  python3 title_images.py   (writes ../images/titre-seance-*.png)"""
import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / "images"
DIV = LinearSegmentedColormap.from_list("div", ["#0b3c6e", "#3d93cf", "#ececea", "#e3826a", "#8c2512"])
SEQ = LinearSegmentedColormap.from_list("seq", ["#f3eef7", "#b07cc6", "#4b1665"])

def save(fig, name):
    fig.savefig(OUT / name, dpi=100, facecolor="#f9f9f9")
    plt.close(fig)

def frame():
    fig = plt.figure(figsize=(8, 8)); ax = fig.add_axes([0, 0, 1, 1]); ax.set_aspect("equal"); ax.axis("off")
    fig.patch.set_facecolor("#f9f9f9"); return fig, ax

# 1. artery: circumferential stress (Lamé), with pressure arrows
fig, ax = frame()
a, b = 0.5, 1.0
r = np.linspace(a, b, 60); t = np.linspace(0, 2 * np.pi, 361)
R, Tt = np.meshgrid(r, t)
stt = (a**2 / (b**2 - a**2)) * (1 + b**2 / R**2)
ax.pcolormesh(R * np.cos(Tt), R * np.sin(Tt), stt, cmap=DIV, vmin=-stt.max(), vmax=stt.max(), shading="gouraud")
for k in range(16):
    th = 2 * np.pi * (k + 0.5) / 16
    ax.annotate("", xy=(0.48 * np.cos(th), 0.48 * np.sin(th)), xytext=(0.2 * np.cos(th), 0.2 * np.sin(th)),
                arrowprops=dict(arrowstyle="-|>", color="#0F8B6E", lw=3, mutation_scale=22))
for rr in (a, b): ax.add_patch(plt.Circle((0, 0), rr, fill=False, lw=3, color="#031C59"))
ax.set_xlim(-1.15, 1.15); ax.set_ylim(-1.15, 1.15)
save(fig, "titre-seance-1.png")

# 2. deformation: a material grid carried by a smooth transformation, coloured by the local area change J
fig, ax = frame()
X, Y = np.meshgrid(np.linspace(-1, 1, 161), np.linspace(-1, 1, 161))
def phi(X, Y):
    return X + 0.18 * np.sin(np.pi * Y) + 0.12 * X * Y, Y + 0.15 * np.sin(np.pi * X) - 0.1 * X**2
x, y = phi(X, Y)
h = 1e-4
dxdX = (phi(X + h, Y)[0] - phi(X - h, Y)[0]) / (2 * h); dxdY = (phi(X, Y + h)[0] - phi(X, Y - h)[0]) / (2 * h)
dydX = (phi(X + h, Y)[1] - phi(X - h, Y)[1]) / (2 * h); dydY = (phi(X, Y + h)[1] - phi(X, Y - h)[1]) / (2 * h)
J = dxdX * dydY - dxdY * dydX
ax.pcolormesh(x, y, J - 1, cmap=DIV, vmin=-0.6, vmax=0.6, shading="gouraud")
for s in np.linspace(-1, 1, 11):
    g = np.linspace(-1, 1, 200)
    ax.plot(*phi(np.full_like(g, s), g), color="#031C59", lw=1.6, alpha=0.75)
    ax.plot(*phi(g, np.full_like(g, s)), color="#031C59", lw=1.6, alpha=0.75)
ax.set_xlim(-1.35, 1.35); ax.set_ylim(-1.35, 1.35)
save(fig, "titre-seance-2.png")

# 3. plate with a hole under tension (Kirsch): sigma_xx
fig, ax = frame()
a = 0.28
r = np.geomspace(a, 1.6, 120); t = np.linspace(0, 2 * np.pi, 361)
R, Tt = np.meshgrid(r, t)
a2, a4 = a**2 / R**2, a**4 / R**4
srr = 0.5 * (1 - a2) + 0.5 * (1 - 4 * a2 + 3 * a4) * np.cos(2 * Tt)
stt = 0.5 * (1 + a2) - 0.5 * (1 + 3 * a4) * np.cos(2 * Tt)
srt = -0.5 * (1 + 2 * a2 - 3 * a4) * np.sin(2 * Tt)
c, s = np.cos(Tt), np.sin(Tt)
sxx = srr * c * c + stt * s * s - 2 * srt * c * s
ax.pcolormesh(R * c, R * s, sxx, cmap=DIV, vmin=-3, vmax=3, shading="gouraud")
ax.add_patch(plt.Circle((0, 0), a, fill=False, lw=3, color="#031C59"))
ax.set_xlim(-1.1, 1.1); ax.set_ylim(-1.1, 1.1)
save(fig, "titre-seance-3.png")

# 4. remodelling: principal stress trajectories of a beam in bending (Wolff), on the von Mises map
fig, ax = frame()
L, hh = 2.0, 0.9
X, Y = np.meshgrid(np.linspace(0, L, 241), np.linspace(-hh / 2, hh / 2, 121))
M = np.minimum(X, L - X); V = np.where(X < L / 2, 1.0, -1.0); I = hh**3 / 12
sxx = -M * Y / I; sxy = V * (Y**2 - hh**2 / 4) / (2 * I)
vm = np.sqrt(sxx**2 + 3 * sxy**2)
ax.pcolormesh(X - L / 2, Y, vm, cmap=SEQ, shading="gouraud")
ang = 0.5 * np.arctan2(2 * sxy, sxx)
u1, v1 = np.cos(ang), np.sin(ang)
ax.streamplot(np.linspace(0, L, 241) - L / 2, np.linspace(-hh / 2, hh / 2, 121), u1, v1, color="#8c2512", density=1.2, linewidth=2.2, arrowstyle="-")
ax.streamplot(np.linspace(0, L, 241) - L / 2, np.linspace(-hh / 2, hh / 2, 121), -v1, u1, color="#0b3c6e", density=1.2, linewidth=2.2, arrowstyle="-")
# a square window between the left support and mid-span: the map fills the whole round crop
ax.set_xlim(-0.92, -0.02); ax.set_ylim(-hh / 2, hh / 2)
save(fig, "titre-seance-4.png")
print("ok")
