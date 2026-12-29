#!/usr/bin/env python3
"""Versions of the pictures for the dark mode of the site.

A logo or a drawing on a white background glares on the dark page. This script makes, next to each
picture listed below, a second file `<name>-dark.png` with a transparent background. In the pages:
    ![](resources/images/logos/cnrs.png){data-dark="resources/images/logos/cnrs-dark.png"}
(the switch is in resources/style_css_files/site-scripts.html, part 10).

    python3 tools/dark_pictures.py          (needs pillow, numpy, scipy)

Ways, according to the picture:
    cut    the white around the objects becomes transparent, nothing else changes (photos, 3D views)
    draw   the same, and the black lines and texts become light; the colours of the data do not change
    logo   white becomes transparent and the dark colours are lightened
    black  for a black background: it becomes transparent
    night  for an illustration: light and dark are exchanged, the colours are kept, the parts in `keep` do not change

The slides of the carousel (SLIDES) have a dark background in both modes, given by the site (--stm-figure in styles.css):
one file is enough, `<name>-cut.webp`, named directly in `image:` of carousel.yml.
Do not put here a figure under a "no derivatives" licence (CC BY-ND, CC BY-NC-ND).
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
IMG = "resources/images/"
LOGOS = ["lms-logo", "x", "I2M_logo", "ub_logo", "FNR_LOGO_BIG", "university-of-luxembourg-logo",
         "Logo_couleur_RVB_EN", "LOGOS_ENS-PARIS-SACLAY", "LOGO_HOCHE"]
# file: (way, options)   keep = parts left as they are, (left, top, right, bottom) in fractions of the picture;
#                       colour_from = saturation above which a colour is data and is left as it is;
#                       frame = (left, top, right, bottom) of the part used, its width and its top in the slide (1600 x 1000)
PICTURES = {
    **{IMG + f"logos/{n}.png": ("logo", {}) for n in LOGOS},
    **{IMG + f"logos/{n}.png": ("cut", {}) for n in ("cnrs_logo", "ibhgc", "LOGO_BME")},
    IMG + "carousel/course_figures.png": ("draw", {"colour_from": .3}),
    IMG + "courses/mecencli_cover_en.png": ("draw", {}),
    IMG + "courses/mecencli_cover_fr.png": ("draw", {}),
    IMG + "carousel/porous_flow_crop.png": ("cut", {}),
    IMG + "misc/mesh.png": ("cut", {}),
    IMG + "misc/breast_scheme.png": ("draw", {}),
    IMG + "misc/indent.png": ("draw", {"keep": [(.02, 0, .262, 1)], "colour_from": .9}),
    IMG + "projects/pantograph_auger2020.png": ("draw", {"keep": [(0, .065, .345, 1), (.385, .12, .88, .8), (.885, .172, .935, .81)]}),
    IMG + "misc/fenics_logo.png": ("cut", {}),
    "posts/2026/2026-06-18-FEniCS2026/fenics2026.png": ("cut", {}),
    "posts/2025/2025-20-11-HPC/fenics2.png": ("cut", {}),
    "posts/2025/2025-08-01-MOOC/mooc.png": ("logo", {}),
}
SLIDES = {
    IMG + "carousel/course_mecencli.jpg": ("draw", {"colour_from": .3, "keep": [(.697, .19, .912, .41)]}),
    IMG + "carousel/porous_flow.jpg": ("cut", {"level": .9, "holes": True}),
    IMG + "carousel/dvc_inverse_fe.jpg": ("black", {}),
    IMG + "carousel/soft_matter_methods.jpg": ("night", {
        "keep": [[(37, 271), (323, 169), (611, 271), (611, 709), (329, 853), (37, 709)],                      # cube
                 [(666, 270), (949, 187), (949, 838), (666, 838)], [(1300, 174), (1863, 174), (1863, 839), (1300, 839)],
                 [(606, 496), (646, 496), (646, 482), (690, 513), (646, 544), (646, 529), (606, 529)],         # arrows
                 [(1236, 496), (1281, 496), (1281, 482), (1323, 513), (1281, 544), (1281, 529), (1236, 529)],
                 [(946, 494), (968, 494), (968, 460), (1021, 513), (968, 568), (968, 532), (946, 532)],
                 [(922, 376), (978, 376), (978, 432), (922, 432)], [(922, 600), (978, 600), (978, 656), (922, 656)]],
        "size": 1900, "frame": ((.008, .16, .992, .835), .72, .07)}),
}


def load(path):
    im = Image.open(path).convert("RGBA")
    page = Image.new("RGBA", im.size, "white")
    page.alpha_composite(im)
    return np.asarray(page.convert("RGB"), float) / 255


def white_to_alpha(rgb):
    """colour + transparency that give back `rgb` on a white page"""
    alpha = 1 - rgb.min(axis=2)
    colour = np.where(alpha[..., None] > 1e-3, (rgb - 1 + alpha[..., None]) / np.maximum(alpha[..., None], 1e-3), 1)
    return colour.clip(0, 1), alpha


def lighten(colour, floor):
    """dark colours become light, the hue is kept; greys and blacks become near white"""
    light = colour @ np.array([.299, .587, .114])
    sat = colour.max(axis=2) - colour.min(axis=2)
    floor = floor - .32 * sat                                          # bright reds, blues… are already visible
    target = np.where(light < floor, floor + (floor - light) * (.35 + .35 * (1 - sat)), light)
    t = ((target - light) / np.maximum(1 - light, 1e-3)).clip(0, 1)[..., None]
    return colour + (1 - colour) * t


def outside(rgb, level=.93, holes=False):
    """white that touches the border of the picture (holes: the white inside the objects too)"""
    white = rgb.min(axis=2) > level
    if holes:
        return white
    label, _ = nd.label(white)
    edge = np.unique(np.concatenate([label[0], label[-1], label[:, 0], label[:, -1]]))
    return np.isin(label, edge[edge > 0])


def black(rgb):
    """black background: transparent; its edge is unmixed, the inside of the objects does not change"""
    top = rgb.max(axis=2)
    label, _ = nd.label(top < .13)
    size = np.bincount(label.ravel())
    ground = (size > rgb.shape[0] * rgb.shape[1] * .002)[label] & (label > 0)
    label, _ = nd.label(~ground)                                           # specks of noise
    ground |= (np.bincount(label.ravel()) < top.size * .0006)[label]
    near = nd.binary_dilation(ground, iterations=3)
    alpha = np.where(ground, 0, np.where(near, (top / .55).clip(0, 1), 1))
    return np.dstack([(rgb / np.maximum(alpha, .15)[..., None]).clip(0, 1), alpha])


def night(rgb, keep, size):
    """lightness reversed (black text becomes white), hue kept; what was the pale background becomes transparent"""
    high, low = rgb.max(axis=2), rgb.min(axis=2)
    light, page = (high + low) / 2, nd.gaussian_filter(nd.maximum_filter((high + low) / 2, 41), 25)
    ink = (1 - (light / page).clip(0, 1))[..., None]                       # 0 on the page, 1 for black
    sat = ((high - low) / np.maximum(high, 1e-3) * (high > .38))[..., None]
    full = rgb / np.maximum(high, 1e-3)[..., None]                         # the hue at full strength
    colour = 1 - (1 - full) * (.25 + .75 * (sat > .35))
    alpha = np.maximum(((ink[..., 0] - .035) / .5), (sat[..., 0] > .35) * 1.).clip(0, 1)
    colour = np.where(sat > .35, rgb, colour)
    mask = Image.new("L", rgb.shape[1::-1], 0)
    for shape in keep:
        ImageDraw.Draw(mask).polygon([(x * mask.width / size, y * mask.width / size) for x, y in shape], fill=255)
    m = nd.gaussian_filter(np.asarray(mask, float) / 255, .7)
    return np.dstack([np.where(m[..., None] > .5, rgb, colour), np.maximum(alpha * (m < .5), m)])


def convert(rgb, way, keep=(), colour_from=.12, level=.93, holes=False, size=None):
    if way == "black":
        return black(rgb)
    if way == "night":
        return night(rgb, keep, size)
    h, w, _ = rgb.shape
    colour, alpha = white_to_alpha(rgb)
    if way == "logo":
        return np.dstack([lighten(colour, .62), alpha])
    out = outside(rgb, level, holes)
    soft = nd.binary_dilation(out, iterations=2)                       # edge of the objects: no white halo
    cut = np.dstack([np.where(soft[..., None], colour, rgb), np.where(soft, alpha, 1)])
    if way == "cut":
        return cut
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    data = nd.binary_dilation(nd.binary_opening((sat > colour_from) & (rgb.max(axis=2) > .5), iterations=max(1, w // 450)), iterations=max(1, w // 450))      # coloured areas: untouched
    res = np.dstack([lighten(colour, .62), alpha])
    res[data] = cut[data]
    for x0, y0, x1, y1 in keep:
        box = np.s_[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
        res[box] = cut[box]
    return res


def slide(im, part, width, top):
    """a part of the picture put in the upper half of a slide: the text comes below"""
    w, h = im.size
    im = im.crop((round(part[0] * w), round(part[1] * h), round(part[2] * w), round(part[3] * h)))
    im = im.resize((round(1600 * width), round(im.height * 1600 * width / im.width)), Image.LANCZOS)
    page = Image.new("RGBA", (1600, 1000), (0, 0, 0, 0))
    page.paste(im, ((1600 - im.width) // 2, round(1000 * top)))
    return page


if __name__ == "__main__":
    for name, (way, options) in {**PICTURES, **SLIDES}.items():
        path, options = ROOT / name, dict(options)
        frame = options.pop("frame", None)
        res = convert(load(path), way, **options)
        im = Image.fromarray((res * 255).round().astype("uint8"), "RGBA")
        if frame:
            im = slide(im, *frame)
        elif im.width > 1400:
            im = im.resize((1400, round(im.height * 1400 / im.width)), Image.LANCZOS)
        if name in SLIDES:
            target = path.with_name(path.stem + "-cut.webp")
            im.save(target, quality=88, method=6)
        else:
            target = path.with_name(path.stem + "-dark.png")
            im.save(target, optimize=True)
        print(f"{target.relative_to(ROOT)}  {target.stat().st_size // 1024} KB")
