"""Figure of chapter 2: four elementary stress states and their von Mises stress.
Writes ../../von-mises-etats.svg (FR) and ../../von-mises-etats-en.svg (EN). Pure Python."""
import math, os
INK, RED, FILL, MUTED = "#031C59", "#c9463d", "#eef1f7", "#4B5563"
MATH = 'font-family="STIX Two Math, Cambria Math, Times New Roman, serif" font-style="italic"'
SANS = 'font-family="Inter, Helvetica, Arial, sans-serif"'

def arrow(x1, y1, x2, y2, col=RED, w=4, head=14):
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
    bx, by = x2 - head * ux, y2 - head * uy
    px, py = -uy * head * 0.45, ux * head * 0.45
    return (f'<path d="M{x1:.1f},{y1:.1f} L{bx:.1f},{by:.1f}" stroke="{col}" stroke-width="{w}" fill="none" stroke-linecap="round"/>'
            f'<path d="M{x2:.1f},{y2:.1f} L{bx+px:.1f},{by+py:.1f} L{bx-px:.1f},{by-py:.1f} Z" fill="{col}"/>')

def t(x, y, s, size=20, col=INK, font=MATH, anchor="middle", weight="400"):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{col}" {font} font-weight="{weight}" text-anchor="{anchor}">{s}</text>'

def panel(ox, title, kind, line, val, nul=False):
    cx, cy = ox + 130, 120
    s = f'<rect x="{ox+6}" y="6" width="248" height="288" rx="12" fill="white" stroke="{RED if nul else INK}" stroke-opacity=".35" stroke-width="1.5"/>'
    s += t(cx, 32, title, 19, INK, SANS, weight="700")
    # axes
    o = (ox + 30, 196)
    s += arrow(o[0], o[1], o[0] + 40, o[1], INK, 2, 9) + arrow(o[0], o[1], o[0], o[1] - 40, INK, 2, 9)
    s += t(o[0] + 48, o[1] + 6, "x", 16, INK, anchor="start") + t(o[0], o[1] - 46, "y", 16, INK)
    s += f'<rect x="{cx-35}" y="{cy-35}" width="70" height="70" fill="{FILL}" stroke="{INK}" stroke-width="3"/>'
    if kind == "traction":
        s += arrow(cx + 38, cy, cx + 85, cy) + arrow(cx - 38, cy, cx - 85, cy) + t(cx + 72, cy - 12, "σ", 20, RED)
    elif kind == "compression":
        s += arrow(cx + 90, cy, cx + 40, cy) + arrow(cx - 90, cy, cx - 40, cy) + t(cx + 72, cy - 12, "σ", 20, RED)
    elif kind == "shear":
        s += arrow(cx + 46, cy + 28, cx + 46, cy - 28) + arrow(cx - 46, cy - 28, cx - 46, cy + 28)
        s += arrow(cx - 28, cy - 46, cx + 28, cy - 46) + arrow(cx + 28, cy + 46, cx - 28, cy + 46)
        s += t(cx + 64, cy + 6, "τ", 20, RED)
    else:
        s += arrow(cx + 90, cy, cx + 40, cy) + arrow(cx - 90, cy, cx - 40, cy)
        s += arrow(cx, cy - 74, cx, cy - 40) + arrow(cx, cy + 74, cx, cy + 40)
        s += t(cx + 72, cy - 12, "p", 20, RED)
    s += t(cx, 238, line, 18, MUTED)
    s += t(cx, 274, val, 24, RED if nul else INK, weight="700" if nul else "400")
    return s

def figure(lang):
    T = {"fr": ("Traction", "Compression", "Cisaillement", "Pression"),
         "en": ("Tension", "Compression", "Shear", "Pressure")}[lang]
    body = (panel(0, T[0], "traction", "σ<tspan font-size='13' dy='4'>xx</tspan><tspan dy='-4'> = σ</tspan>", "σ<tspan font-size='16' dy='5'>VM</tspan><tspan dy='-5'> = σ</tspan>")
          + panel(260, T[1], "compression", "σ<tspan font-size='13' dy='4'>xx</tspan><tspan dy='-4'> = −σ</tspan>", "σ<tspan font-size='16' dy='5'>VM</tspan><tspan dy='-5'> = σ</tspan>")
          + panel(520, T[2], "shear", "σ<tspan font-size='13' dy='4'>xy</tspan><tspan dy='-4'> = τ</tspan>", "σ<tspan font-size='16' dy='5'>VM</tspan><tspan dy='-5'> = √3 τ</tspan>")
          + panel(780, T[3], "pressure", "σ<tspan font-size='13' dy='4'>xx</tspan><tspan dy='-4'> = σ</tspan><tspan font-size='13' dy='4'>yy</tspan><tspan dy='-4'> = σ</tspan><tspan font-size='13' dy='4'>zz</tspan><tspan dy='-4'> = −p</tspan>", "σ<tspan font-size='16' dy='5'>VM</tspan><tspan dy='-5'> = 0</tspan>", True))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 300" width="1040" height="300">{body}</svg>\n'

here = os.path.dirname(os.path.abspath(__file__))
for lang, name in (("fr", "von-mises-etats.svg"), ("en", "von-mises-etats-en.svg")):
    open(os.path.join(here, "..", "..", name), "w", encoding="utf-8").write(figure(lang))
