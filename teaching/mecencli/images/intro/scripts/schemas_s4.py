"""Drawings for séance 4 (behaviour, remodelling) — pure Python, no dependency.

Writes
  - course figures (FR + EN), in teaching/mecencli/images/:
      femur-travees(.svg | -en.svg)   trabeculae of the proximal femur (Wolff, Culmann)
  - slide-only figures (FR), in teaching/mecencli-slides/resources/images/:
      hooke-traction.svg, sym-iso.svg, sym-isotrans.svg, sym-ortho.svg, sym-aniso.svg,
      visco-fluage.svg, visco-relaxation.svg, visco-hysteresis.svg
      (+ visco-hysteresis-en.svg for the English decks: the only one with words)
Run:  python3 schemas_s4.py   (from any folder)
"""
import math, os
HERE = os.path.dirname(os.path.abspath(__file__))
COURSE = os.path.normpath(os.path.join(HERE, "..", ".."))
SLIDES = os.path.normpath(os.path.join(HERE, "..", "..", "..", "..", "mecencli-slides", "resources", "images"))

INK, MUTED, RED, BLUE, GREEN, ORANGE = "#031C59", "#8a94ad", "#D66547", "#008BD2", "#0F8B6E", "#E07B00"
TISSUE, BONE, FIBRE = "#f2c4c4", "#f3ead7", "#b5564f"
MATH = "font-family=\"'STIX Two Math', 'Cambria Math', 'Times New Roman', serif\" font-style=\"italic\""
SANS = "font-family=\"'Source Sans 3', 'Source Sans Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif\""

def f(x): return f"{x:.1f}".rstrip("0").rstrip(".")
def arrow(x1, y1, x2, y2, col=INK, w=3, head=12):
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L
    bx, by = x2 - head * ux, y2 - head * uy; px, py = -uy * head * .45, ux * head * .45
    return (f'<path d="M{f(x1)},{f(y1)} L{f(bx)},{f(by)}" stroke="{col}" stroke-width="{w}" fill="none" stroke-linecap="round"/>'
            f'<path d="M{f(x2)},{f(y2)} L{f(bx+px)},{f(by+py)} L{f(bx-px)},{f(by-py)} Z" fill="{col}"/>')
def text(x, y, s, col=INK, size=18, anchor="middle", math_=False, weight=None):
    w = f' font-weight="{weight}"' if weight else ""
    return f'<text x="{f(x)}" y="{f(y)}" fill="{col}" font-size="{size}" text-anchor="{anchor}"{w} {MATH if math_ else SANS}>{s}</text>'
def sub(s, size=12): return f"<tspan font-size='{size}' dy='4'>{s}</tspan><tspan dy='-4'> </tspan>"
def axes(x, y, lx="x", ly="y", n=40, col=INK):
    return (arrow(x, y, x + n, y, col, 2, 9) + arrow(x, y, x, y - n, col, 2, 9) +
            text(x + n + 8, y + 6, lx, col, 20, "start", True) + text(x, y - n - 8, ly, col, 20, "middle", True))
def svg(w, h, body, label):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{label}">'
            + body + "</svg>\n")
def save(folder, name, content):
    os.makedirs(folder, exist_ok=True)
    open(os.path.join(folder, name), "w", encoding="utf-8").write(content)

# ---------------------------------------------------------------- femur
def femur(lang):
    T = {"fr": ("travées de compression", "travées de traction", "poids du corps", "le col : une console (Culmann)",
                "Extrémité supérieure du fémur : les travées de l'os spongieux suivent deux familles de courbes qui se croisent à angle droit"),
         "en": ("compressive trabeculae", "tensile trabeculae", "body weight", "the neck: a cantilever (Culmann)",
                "Upper end of the femur: the trabeculae of cancellous bone follow two families of curves crossing at right angles")}[lang]
    hc, hr = (150, 150), 75                      # femoral head
    def onhead(deg, r=hr):
        a = math.radians(deg); return hc[0] + r * math.cos(a), hc[1] + r * math.sin(a)
    p1, p2 = onhead(72), onhead(-40)
    outline = ("M375,560 L378,300 C385,220 395,150 385,95 C378,70 345,62 325,88 C300,118 258,122 "
               f"{f(p2[0])},{f(p2[1])} A{hr},{hr} 0 1 0 {f(p1[0])},{f(p1[1])} "
               "C210,236 262,270 282,318 C290,340 287,365 286,392 C268,404 264,430 286,444 L286,560 Z")
    s = [f'<path d="{outline}" fill="{BONE}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>']
    s.append(f'<path d="M305,560 L305,470 C305,450 315,440 330,436 M355,560 L355,470 C355,450 345,440 330,436" fill="none" stroke="{INK}" stroke-width="1.6" opacity=".5"/>')
    clip = f'<clipPath id="fem-{lang}"><path d="{outline}"/></clipPath>'
    tr = []
    # compression group: from the top of the head, down through the neck, to the medial cortex
    for i, deg in enumerate((-140, -115, -90, -65, -40)):
        x0, y0 = onhead(deg, hr - 4); x1, y1 = 290, 330 + 22 * i
        cx, cy = 222 + 8 * i, 190 + 6 * i
        tr.append(f'<path d="M{f(x0)},{f(y0)} Q{f(cx)},{f(cy)} {f(x1)},{f(y1)}" fill="none" stroke="{BLUE}" stroke-width="3" stroke-linecap="round"/>')
    # tension group: arches from the lateral cortex, over the neck, into the lower head
    for i in range(5):
        x0, y0 = 380, 220 + 26 * i
        x1, y1 = onhead(150 - 14 * i, hr - 6)
        cx, cy = 290 - 4 * i, 20 + 34 * i
        tr.append(f'<path d="M{f(x0)},{f(y0)} Q{f(cx)},{f(cy)} {f(x1)},{f(y1)}" fill="none" stroke="{RED}" stroke-width="3" stroke-linecap="round"/>')
    s.append(clip + f'<g clip-path="url(#fem-{lang})">' + "".join(tr) + "</g>")
    s.append(f'<path d="{outline}" fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>')
    # body weight on the head
    s.append(arrow(hc[0], 4, hc[0], hc[1] - hr - 4, GREEN, 4, 14))
    s.append(text(hc[0] + 14, 28, T[2], GREEN, 22, "start"))
    s.append(text(420, 420, T[0], BLUE, 22, "start", weight=700))
    s.append(arrow(418, 414, 292, 370, BLUE, 1.6, 8))
    s.append(text(420, 160, T[1], RED, 22, "start", weight=700))
    s.append(arrow(418, 154, 360, 160, RED, 1.6, 8))
    s.append(text(420, 290, T[3], INK, 20, "start"))
    s.append(axes(40, 540))
    return svg(700, 570, "".join(s), T[4])

# ---------------------------------------------------------------- HGO: unrolled wall (not used: the course has fibres-artere.svg)
def hgo(lang):
    T = {"fr": ("paroi déroulée", "famille 1 : Ī", "famille 2 : Ī", "matrice d'élastine (c", ")",
                "Paroi artérielle déroulée : deux familles de fibres de collagène à plus ou moins β de la direction circonférentielle"),
         "en": ("unrolled wall", "family 1: Ī", "family 2: Ī", "elastin matrix (c", ")",
                "Unrolled arterial wall: two families of collagen fibres at plus or minus beta from the circumferential direction")}[lang]
    X0, X1, Y0, Y1 = 90, 520, 40, 250
    beta = math.radians(40)
    s = [f'<rect x="{X0}" y="{Y0}" width="{X1-X0}" height="{Y1-Y0}" fill="#fbe9e7" stroke="{INK}" stroke-width="2.5"/>']
    clip = f'<clipPath id="hgo-{lang}"><rect x="{X0}" y="{Y0}" width="{X1-X0}" height="{Y1-Y0}"/></clipPath>'
    lines = []
    dz, dt = math.sin(beta), -math.cos(beta)          # direction of family 1 on the drawing (z right, θ up)
    for k in range(-12, 16):
        x = X0 + 40 * k
        lines.append(f'<path d="M{f(x)},{Y1} L{f(x + dz * 600)},{f(Y1 + dt * 600)}" stroke="{RED}" stroke-width="2.6"/>')
        lines.append(f'<path d="M{f(x)},{Y1} L{f(x - dz * 600)},{f(Y1 + dt * 600)}" stroke="{BLUE}" stroke-width="2.6"/>')
    s.append(clip + f'<g clip-path="url(#hgo-{lang})" opacity=".9">' + "".join(lines) + "</g>")
    s.append(f'<rect x="{X0}" y="{Y0}" width="{X1-X0}" height="{Y1-Y0}" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    # angle β between e_θ (vertical) and family 1, at a crossing point
    px, py = X0 + 40 * 6, Y1 - 0.0
    px, py = 290, 170
    s.append(f'<path d="M{px},{py} L{px},{py-95}" stroke="{INK}" stroke-width="2" stroke-dasharray="6 5"/>')
    r = 62
    s.append(f'<path d="M{px},{py-r} A{r},{r} 0 0 1 {f(px + r*math.sin(beta))},{f(py - r*math.cos(beta))}" fill="none" stroke="{INK}" stroke-width="2.4"/>')
    s.append(f'<circle cx="{px}" cy="{py}" r="5" fill="{INK}"/>')
    s.append(f'<rect x="{px+6}" y="{py-98}" width="30" height="26" fill="#fbe9e7" opacity=".9"/>' + text(px + 21, py - 77, "β", INK, 28, "middle", True))
    # legend
    s.append(text(X1 + 18, 84, T[1] + sub("4", 15), RED, 23, "start", weight=700))
    s.append(text(X1 + 18, 122, T[2] + sub("6", 15), BLUE, 23, "start", weight=700))
    s.append(text(X1 + 18, 170, T[3] + sub("1", 14) + T[4], MUTED, 19, "start"))
    s.append(text((X0 + X1) / 2, Y0 - 12, T[0], INK, 21))
    # axes: z along the vessel, θ circumferential
    s.append(axes(36, 290, "z", "θ"))
    return svg(790, 300, "".join(s), T[5])

# ---------------------------------------------------------------- slide figures
def hooke():
    s = []
    s.append(f'<rect x="210" y="90" width="140" height="140" fill="none" stroke="{MUTED}" stroke-width="2" stroke-dasharray="7 6"/>')
    s.append(f'<rect x="186" y="102" width="188" height="116" fill="#eef1f7" stroke="{INK}" stroke-width="3"/>')
    for y in (130, 160, 190):
        s.append(arrow(378, y, 440, y, RED, 3.5, 13) + arrow(182, y, 120, y, RED, 3.5, 13))
    s.append(text(456, 166, "σ", RED, 26, "start", True))
    s.append(text(280, 66, "ε" + sub("xx", 15) + " = σ / E", INK, 24, "middle", True))
    s.append(text(280, 262, "ε" + sub("yy", 15) + " = − ν σ / E", INK, 24, "middle", True))
    s.append(arrow(300, 84, 300, 100, MUTED, 1.5, 7) + arrow(300, 238, 300, 220, MUTED, 1.5, 7))
    s.append(axes(40, 300))
    return svg(520, 320, "".join(s), "Traction simple : le carré s'allonge selon x (module E) et s'amincit selon y (coefficient de Poisson ν)")

def tile(body, label):
    return svg(200, 130, f'<rect x="6" y="6" width="188" height="118" rx="8" fill="#fbe9e7" stroke="{INK}" stroke-width="2"/>' + body, label)
def sym_iso():
    import random
    rnd = random.Random(3); s = ""
    for _ in range(34):
        x, y, a = rnd.uniform(22, 178), rnd.uniform(20, 110), rnd.uniform(0, math.pi)
        s += f'<path d="M{f(x-9*math.cos(a))},{f(y-9*math.sin(a))} L{f(x+9*math.cos(a))},{f(y+9*math.sin(a))}" stroke="{FIBRE}" stroke-width="2.4" stroke-linecap="round"/>'
    return tile(s, "Isotrope : aucune direction privilégiée")
def sym_isotrans():
    s = "".join(f'<path d="M18,{y} L182,{y}" stroke="{FIBRE}" stroke-width="3" stroke-linecap="round"/>' for y in range(22, 116, 13))
    return tile(s, "Isotrope transverse : une famille de fibres parallèles")
def sym_ortho():
    s = "".join(f'<path d="M18,{y} L182,{y}" stroke="{FIBRE}" stroke-width="3" stroke-linecap="round"/>' for y in range(24, 116, 18))
    s += "".join(f'<path d="M{x},18 L{x},112" stroke="{BLUE}" stroke-width="3" stroke-linecap="round"/>' for x in range(28, 180, 22))
    return tile(s, "Orthotrope : deux familles de fibres perpendiculaires")
def sym_aniso():
    s = f'<clipPath id="ani"><rect x="8" y="8" width="184" height="114" rx="7"/></clipPath><g clip-path="url(#ani)">'
    for k in range(-8, 14):
        x = 20 * k
        s += f'<path d="M{x},124 L{f(x+180*math.cos(math.radians(25)))},{f(124-180*math.sin(math.radians(25)))}" stroke="{FIBRE}" stroke-width="2.6"/>'
        s += f'<path d="M{x},124 L{f(x+180*math.cos(math.radians(80)))},{f(124-180*math.sin(math.radians(80)))}" stroke="{BLUE}" stroke-width="2.6"/>'
    return tile(s + "</g>", "Anisotrope : deux familles obliques, aucune symétrie")

def mini_axes(lx, ly):
    return (arrow(40, 160, 285, 160, INK, 2, 9) + arrow(40, 160, 40, 18, INK, 2, 9) +
            text(286, 182, lx, INK, 18, "end", True) + text(28, 26, ly, INK, 18, "end", True))
def two_panels(top_lab, top_col, top_path, bot_lab, bot_col, bot_path, label):
    """Input (top) and response (bottom) against time, sharing the time axis."""
    s = arrow(40, 80, 285, 80, INK, 1.6, 8) + arrow(40, 80, 40, 14, INK, 2, 9) + text(30, 26, top_lab, top_col, 18, "end", True)
    s += arrow(40, 172, 285, 172, INK, 2, 9) + arrow(40, 172, 40, 100, INK, 2, 9) + text(30, 112, bot_lab, bot_col, 18, "end", True)
    s += text(286, 192, "t", INK, 18, "end", True) + f'<path d="M70,14 L70,176" stroke="{MUTED}" stroke-width="1" stroke-dasharray="3 4"/>'
    s += f'<path d="{top_path}" fill="none" stroke="{top_col}" stroke-width="3.2" stroke-linejoin="round"/>'
    s += f'<path d="{bot_path}" fill="none" stroke="{bot_col}" stroke-width="3.5" stroke-linejoin="round"/>'
    return svg(300, 200, s, label)
def visco_fluage():
    top = "M40,78 L70,78 L70,36 L280,36"
    bot = "M40,170 L70,170 L70,148 " + " ".join(f"L{f(70+u)},{f(148 - 40*(1-math.exp(-u/55)))}" for u in range(0, 211, 6))
    return two_panels("σ", GREEN, top, "ε", RED, bot, "Fluage : contrainte constante (en haut), la déformation continue d'augmenter (en bas)")
def visco_relax():
    top = "M40,78 L70,78 L70,36 L280,36"
    bot = "M40,170 L70,170 L70,106 " + " ".join(f"L{f(70+u)},{f(152 - 46*math.exp(-u/45))}" for u in range(0, 211, 6))
    return two_panels("ε", ORANGE, top, "σ", RED, bot, "Relaxation : déformation constante (en haut), la contrainte diminue (en bas)")
def visco_hyst(lang="fr"):
    s = mini_axes("ε", "σ")
    def loop(k, h, col):
        up = " ".join(f"L{f(40+u)},{f(160 - k*u - h*math.sin(math.pi*u/220))}" for u in range(0, 221, 5))
        dn = " ".join(f"L{f(40+u)},{f(160 - k*u + h*math.sin(math.pi*u/220))}" for u in range(220, -1, -5))
        return f'<path d="M40,160 {up} {dn} Z" fill="{col}" fill-opacity=".12" stroke="{col}" stroke-width="3" stroke-linejoin="round"/>'
    s += loop(0.36, 16, BLUE) + loop(0.58, 20, RED)
    fast, slow = ("rapide", "lent") if lang == "fr" else ("fast", "slow")
    s += text(214, 34, fast, RED, 17, "end") + text(292, 132, slow, BLUE, 17, "end")
    return svg(300, 190, s, "Hystérésis : la charge et la décharge forment une boucle, plus raide si l'on va plus vite" if lang == "fr"
               else "Hysteresis: loading and unloading form a loop, stiffer when going faster")

if __name__ == "__main__":
    # femur-travees.svg is now a realistic image: see illustrations.py (femur() above is the former line drawing)
    for name, fn in (("hooke-traction.svg", hooke), ("sym-iso.svg", sym_iso), ("sym-isotrans.svg", sym_isotrans),
                     ("sym-ortho.svg", sym_ortho), ("sym-aniso.svg", sym_aniso), ("visco-fluage.svg", visco_fluage),
                     ("visco-relaxation.svg", visco_relax), ("visco-hysteresis.svg", visco_hyst)):
        save(SLIDES, name, fn())
    save(SLIDES, "visco-hysteresis-en.svg", visco_hyst("en"))
    print("ok")
