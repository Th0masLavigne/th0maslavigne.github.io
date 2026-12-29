#!/usr/bin/env python3
"""Film of the gel microtissue on pillars, made with PyVista from fenicsoft results.

Story: the gel is held by twelve pillars, its cells contract and pull on it; the two sides are then cut off, the strip left
on four pillars narrows and the cells turn along it (the camera comes closer). Colour: tension of the cells. Dark spindles:
orientation of some cells of the upper layer, the same ones before and after the cut, drawn larger than
in reality for visualisation only (CELL: 58 um long here): say it in the legend. The view is qualitative on purpose: the colour limits are percentiles of the field, no value and no time is shown,
and the displacements are magnified (--mag).

Data: a case of the demo `demos/applications/mostert2026_constraints` of fenicsoft, i.e. a folder that holds
`outputs_pillars_biaxial/results/pillars_biaxial.xdmf|h5` (stage A) and
`outputs_pillars_uniaxial_release/results/pillars_uniaxial_release.xdmf|h5` (stage B).

Install:  pip install pyvista h5py imageio-ffmpeg     (Linux machine without a screen: start with "xvfb-run -a python ...")

Films of the site (the first command reads the results once and keeps a light extract, 50 MB instead of 17 GB):
    python microtissue_pillars.py --results <...>/outputs_sweep/pillars/fmax_080kPa --cache gel.npz
    python microtissue_pillars.py --cache gel.npz --theme dark --out microtissue_pillars-dark
For a talk:
    python microtissue_pillars.py --cache gel.npz --size 1920x1080 --background "#ffffff" --out talk
    python microtissue_pillars.py --cache gel.npz --size 1920x1080 --look cells --speed 0.7 --out talk_cells
    python microtissue_pillars.py --cache gel.npz --size 2400x1350 --still held cut strip --out figure    # pictures only
    python microtissue_pillars.py --cache gel.npz --still held --background none --out figure             # transparent PNG
First slide of the carousel of the site:
    python microtissue_pillars.py --cache gel.npz --still cut --background none --size 1600x1000 --zoom 0.88 --shift 0 0.17 --out slide    # then saved in .webp
"""

import argparse
import os
import re
import shutil
import subprocess
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

# ---- look ------------------------------------------------------------------------------------------------------------
FIELD = ["#2a5ca3", "#3f86c4", "#7fc0e0", "#cfe8e4", "#f9d48a", "#ee8a4a", "#c33a2c", "#8c1526"]  # low -> high tension
THEMES = {"light": {"background": "#ffffff", "pillar": "#8b97ad"}, "dark": {"background": "#182036", "pillar": "#a9b6d0"}}
LIGHTS = [((1, -1.2, 2.2), 0.78), ((-1.5, 0.4, 1.0), 0.38), ((0.2, 1.6, 0.6), 0.28)]  # direction, intensity
# camera: azimuth and elevation (deg), distance (um); opening (deg), amplitude of the slow swing (deg)
WIDE, CLOSE = (-62.0, 36.0, 1800.0), (-74.0, 52.0, 1540.0)  # whole gel, then close to the strip once it is cut
OPENING, SWING = 30.0, 11.0
CELL = {"length": 58.0, "width": 0.2, "spacing": 33.0, "layer": 16.0, "edge": 24.0}  # um: spindles drawn on the surface
CENTRE = (437.5, 437.5, -30.0)  # um, centre of the gel
CORE = (250.0, 625.0)  # um, strip kept after the cut (x)
TOP = 50.0  # um, upper face of the gel
# seconds at speed 1: rest, activation, remodelling, pause | cut | release, remodelling, pause
TIMING = {"rest": 0.7, "activation": 2.6, "remodelling": 3.4, "hold": 0.5, "cut": 1.5, "release": 2.0, "strip": 5.2, "end": 1.2}


# ---- data ------------------------------------------------------------------------------------------------------------
def extract(case: Path) -> dict:
	"""Read the steps used by the film in the XDMF/HDF5 results (SI units, reference configuration)."""
	import h5py

	out, rng, known = {}, np.random.default_rng(3), None
	for stage, name in (("A", "pillars_biaxial"), ("B", "pillars_uniaxial_release")):
		stem = case / f"outputs_{name}" / "results" / name
		blocks = re.split(r"<Time Value=", stem.with_suffix(".xdmf").read_text())[1:]
		t = np.array([float(b.split('"')[1]) for b in blocks])
		fields = [
			dict(re.findall(r'Attribute Name="([^"]+)".*?VisualisationVector/(\d+)<', b, re.S)) for b in blocks
		]
		fast = np.arange(0, np.searchsorted(t, 16.0), 2)  # activation or release: every second step
		slow = np.searchsorted(t, np.r_[np.geomspace(20, 3600, 8), np.linspace(5400, t[-1], 16)])
		steps = np.unique(np.r_[fast, slow.clip(0, len(t) - 1)]).astype(int)
		with h5py.File(stem.with_suffix(".h5"), "r") as f:
			v = f["VisualisationVector"]
			x, c = f["Mesh/0/mesh/geometry"][:], f["Mesh/0/mesh/topology"][:].astype(np.int64)
			gel = v[fields[0]["gel_indicator"]][:, 0] > 0.5
			g, e = np.where(gel)[0], x[c]
			vol = np.abs(np.einsum("ij,ij->i", np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), e[:, 3] - e[:, 0])) / 6
			key = np.round(e.mean(1) * 1e10).astype(np.int64)  # position of the elements, 0.1 nm
			key = [tuple(q) for q in key]
			if known is None:  # stage A: a sample of the cells
				sub = np.sort(rng.choice(g, min(9000, len(g)), replace=False, p=vol[g] / vol[g].sum()))
				known, same = {key[i]: j for j, i in enumerate(sub)}, np.arange(len(sub))
			else:  # stage B: the cells of this sample that are in the strip (the mesh of the strip is cut in the first one)
				sub = np.array([i for i in g if key[i] in known])
				same = np.array([known[key[i]] for i in sub])
			w = sum(np.bincount(c[g, k], vol[g], len(x)) for k in range(4))
			u, te, fib, tc = [], [], [], []
			for i in steps:
				a = v[fields[i]["tension_see"]][:, 0]
				u.append(v[fields[i]["displacement_si"]][:].astype("f4"))
				te.append((sum(np.bincount(c[g, k], vol[g] * a[g], len(x)) for k in range(4)) / np.maximum(w, 1e-30)).astype("f4"))
				fib.append(v[fields[i]["fibre_current"]][:][sub].astype("f2"))
				tc.append(a[sub].astype("f4"))
		new = {"t": t[steps], "X": x, "C": c.astype("i4"), "gel": gel, "sub": sub, "same": same}
		new.update(u=np.array(u), te=np.array(te), f=np.array(fib), ts=np.array(tc))
		out.update({f"{stage}_{k}": q for k, q in new.items()})
		print(f"stage {stage}: {len(steps)} steps out of {len(t)}, {len(x)} nodes, {gel.sum()} elements of gel")
	return out


class Stage:
	"""Surfaces and fields of one stage, interpolated between the stored steps (lengths in um)."""

	def __init__(self, data: dict, k: str) -> None:
		self.t, self.C, self.is_gel = data[f"{k}_t"], data[f"{k}_C"].astype(np.int64), data[f"{k}_gel"]
		self.X, self.u, self.te = data[f"{k}_X"] * 1e6, data[f"{k}_u"] * 1e6, data[f"{k}_te"]
		self.f, self.ts, self.cells = data[f"{k}_f"].astype("f4"), data[f"{k}_ts"], self.C[data[f"{k}_sub"]]
		self.gel, self.pillars = self.surface(self.is_gel), self.surface(~self.is_gel)
		self.same = data[f"{k}_same"]  # index of each cell in the sample of stage A
		self.last = len(self.t) - 1
		# clock of the slow phase: the cells turn at a steady pace on the screen
		turn = [np.degrees(np.arccos(np.clip(np.abs((a * b).sum(1)), 0, 1))).mean() for a, b in zip(self.f[:-1], self.f[1:])]
		self.turned = np.r_[0, np.cumsum(turn)]

	def slow(self, x0: float, q: float) -> float:
		"""Position in the steps when a share q of the rotation left after step x0 is done."""
		w = np.interp(x0, np.arange(len(self.turned)), self.turned)
		return float(np.interp(w + q * (self.turned[-1] - w), self.turned, np.arange(len(self.turned))))

	def surface(self, mask: np.ndarray):
		import pyvista as pv

		c = self.C[mask]
		grid = pv.UnstructuredGrid(np.c_[np.full(len(c), 4), c].ravel(), np.full(len(c), 10, "u1"), self.X)
		grid["id"] = np.arange(len(self.X))
		return grid.extract_surface(algorithm="dataset_surface")

	def at(self, x: float):
		"""Displacement, nodal tension, orientation and tension of the cells at position x in the stored steps."""
		i = min(int(x), self.last - 1)
		a = x - i
		f0, f1 = self.f[i], self.f[i + 1]
		f = (1 - a) * f0 + a * np.where((f0 * f1).sum(1, keepdims=True) < 0, -f1, f1)  # a fibre has no sign
		f /= np.linalg.norm(f, axis=1, keepdims=True) + 1e-9
		return tuple((1 - a) * q[i] + a * q[i + 1] for q in (self.u, self.te)) + (f, (1 - a) * self.ts[i] + a * self.ts[i + 1])


# ---- drawing ---------------------------------------------------------------------------------------------------------
def smooth(mesh, v: np.ndarray, n: int = 3) -> np.ndarray:
	"""A few averages over the neighbours on the surface: removes the noise from one element to the next."""
	f = mesh.triangulate().faces.reshape(-1, 4)[:, 1:]
	i, j = np.r_[f[:, 0], f[:, 1], f[:, 2], f[:, 1], f[:, 2], f[:, 0]], np.r_[f[:, 1], f[:, 2], f[:, 0], f[:, 0], f[:, 1], f[:, 2]]
	d = np.maximum(np.bincount(i, minlength=len(v)), 1)
	for _ in range(n):
		v = 0.5 * v + 0.5 * np.bincount(i, v[j], len(v)) / d
	return v


def spindles(centres: np.ndarray, axes: np.ndarray, sides: np.ndarray, ups: np.ndarray, length, width: float, values):
	"""One spindle-shaped cell per centre."""
	import pyvista as pv

	s, r = np.linspace(0, 1, 13), 10
	b = np.linspace(0, 2 * np.pi, r, endpoint=False)
	rad = 0.5 * np.sin(np.pi * s) ** 1.3
	p = np.stack([np.repeat(s - 0.5, r), np.outer(rad, np.cos(b)).ravel(), np.outer(rad, np.sin(b)).ravel()], 1)
	q = [[4, i * r + j, i * r + (j + 1) % r, (i + 1) * r + (j + 1) % r, (i + 1) * r + j] for i in range(12) for j in range(r)]
	n, m, length = len(centres), len(p), np.broadcast_to(np.asarray(length, float), len(centres))[:, None, None]
	pts = centres[:, None] + length * (p[None, :, :1] * axes[:, None] + width * p[None, :, 1:2] * sides[:, None])
	pts = pts + p[None, :, 2:] * ups[:, None]
	faces = np.tile(np.array(q), (n, 1))
	faces[:, 1:] += np.repeat(np.arange(n) * m, len(q))[:, None]
	mesh = pv.PolyData(pts.reshape(-1, 3).astype("f4"), faces=faces.ravel())
	mesh["v"] = np.repeat(values, m).astype("f4")
	return mesh


class Film:
	def __init__(self, data: dict, o: argparse.Namespace) -> None:
		from matplotlib.colors import LinearSegmentedColormap

		self.o, self.A, self.B = o, Stage(data, "A"), Stage(data, "B")
		self.cmap = LinearSegmentedColormap.from_list("tension", FIELD)
		self.clim = (0.05 * self.level(99), self.level(99))
		x = self.A.X[self.A.C].mean(1)[:, 0]
		self.sides = [
			(d, self.A.surface(m & self.A.is_gel), self.A.surface(m & ~self.A.is_gel))
			for d, m in ((-1, x < CORE[0]), (1, x > CORE[1]))
		]
		self.shown = self.choose()
		self.steps = self.timeline()

	def level(self, q: float) -> float:
		return float(np.percentile(self.A.te[-1][self.A.gel["id"]], q))

	def choose(self) -> np.ndarray:
		"""Cells drawn on the surface: upper layer of the gel, spread out, the same ones in both stages."""
		c = self.A.X[self.A.cells].mean(1)
		ends = np.c_[self.A.X.min(0), self.A.X.max(0)][:2]
		edge = np.minimum.reduce([abs(c[:, 0] - x) for x in (*ends[0], *CORE)] + [abs(c[:, 1] - y) for y in ends[1]])
		order = np.random.default_rng(1).permutation(np.where((c[:, 2] > TOP - CELL["layer"]) & (edge > CELL["edge"]))[0])
		kept = []
		for i in order:
			if all(np.hypot(*(c[i, :2] - c[j, :2])) > CELL["spacing"] for j in kept):
				kept.append(i)
		return np.array(kept)

	def timeline(self) -> list:
		"""(stage, position in its steps, progress of the cut or None, closeness of the camera 0-1) for each picture."""
		smooth_step = lambda q: q * q * (3 - 2 * q)  # noqa: E731
		o, a, b = [], self.A, self.B
		na, nb = (int(np.searchsorted(s.t, 16.0)) for s in (a, b))
		for st, x0, x1, name in (
			("A", 0, 0, "rest"), ("A", 0, na, "activation"), ("A", na, a.last, "remodelling"), ("A", a.last, a.last, "hold"),
			("B", 0, 0, "cut"), ("B", 0, nb, "release"), ("B", nb, b.last, "strip"), ("B", b.last, b.last, "end"),
		):  # fmt: skip
			n = max(1, round(TIMING[name] / self.o.speed * self.o.fps))
			for q in np.arange(n) / n:
				x = (a if st == "A" else b).slow(x0, q) if name in ("remodelling", "strip") else x0 + (x1 - x0) * q
				o.append((st, x, q if name == "cut" else None, {"release": smooth_step(q), "strip": 1.0, "end": 1.0}.get(name, 0.0)))
		return o

	def draw(self, st: str, x: float, cut, near: float = 0.0, swing: float = 0.0) -> np.ndarray:
		import pyvista as pv

		o, s, theme = self.o, self.A if st == "A" else self.B, THEMES[self.o.theme]
		p = pv.Plotter(off_screen=True, window_size=o.size, lighting="none")
		p.set_background("white" if o.background == "none" else o.background or theme["background"])
		for pos, k in LIGHTS:
			p.add_light(pv.Light(position=tuple(2000 * np.array(pos)), focal_point=CENTRE, intensity=k, light_type="scene light"))
		kw = dict(smooth_shading=True, split_sharp_edges=True, feature_angle=40, show_scalar_bar=False)

		def moved(mesh, stage, u):
			m = mesh.copy()
			m.points = (stage.X + o.mag * u)[m["id"]]
			return m

		def gel(mesh, stage, u, te, opacity=1.0):
			m = moved(mesh, stage, u)
			if o.look == "cells":
				p.add_mesh(m, color="#9fc6e6", opacity=0.28 * opacity, specular=0.3, **kw)
				return
			m["v"] = smooth(m, te[m["id"]])
			p.add_mesh(m, scalars="v", cmap=self.cmap, clim=self.clim, specular=0.12, ambient=0.3, diffuse=0.8, opacity=opacity, **kw)

		def pillars(mesh, stage, u, opacity=1.0):
			p.add_mesh(moved(mesh, stage, u), color=theme["pillar"], specular=0.25, ambient=0.12, opacity=opacity, **kw)

		u, te, f, ts = s.at(x)
		gel(s.gel, s, u, te)
		pillars(s.pillars, s, u)
		centres = (s.X + o.mag * u)[s.cells].mean(1)
		rng, up = np.random.default_rng(1), np.array([0, 0, 1.0])
		if o.look == "cells":  # cells in the volume of a transparent gel, coloured by their tension
			k = rng.permutation(len(centres))[: 2600 if st == "A" else 1500]
			side = np.cross(f[k], up)
			side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9
			mesh = spindles(centres[k], f[k], side, 34 * 0.26 * np.cross(f[k], side), 34, 0.26, ts[k])
			p.add_mesh(mesh, scalars="v", cmap=self.cmap, clim=self.clim, show_scalar_bar=False, smooth_shading=True, specular=0.2, ambient=0.2)
		def marks(stage, k, u, f, opacity=1.0):  # cells laid on the surface
			flat = np.linalg.norm(f[k, :2], axis=1)
			k, flat = k[flat > 0.3], flat[flat > 0.3]
			axis = np.c_[f[k, :2] / flat[:, None], np.zeros(len(k))]
			c = (stage.X + o.mag * u)[stage.cells[k]].mean(1) + up * (TOP - stage.X[stage.cells[k]].mean(1)[:, 2] + 2.5)[:, None]
			mesh = spindles(c, axis, np.cross(up, axis), np.tile(5.0 * up, (len(k), 1)), CELL["length"] * flat, CELL["width"], np.zeros(len(k)))
			p.add_mesh(mesh, color="#0d1c47", opacity=opacity, ambient=0.55, diffuse=0.5, specular=0.25, smooth_shading=True)

		if o.look == "field":
			marks(s, np.where(np.isin(s.same, self.shown))[0], u, f)
		if cut is not None and cut < 1:  # the two sides leave
			e = cut * cut * (3 - 2 * cut)
			u_a, te_a, f_a, _ = self.A.at(self.A.last)
			x_a = self.A.X[self.A.cells[self.shown]].mean(1)[:, 0]
			for d, side_gel, side_pillars in self.sides:
				v = u_a + np.array([d * 190 * e / o.mag, 0, 0])
				gel(side_gel, self.A, v, te_a, 1 - e)
				pillars(side_pillars, self.A, v, 1 - e)
				if o.look == "field":
					marks(self.A, self.shown[x_a < CORE[0] if d < 0 else x_a > CORE[1]], v, f_a, 1 - e)
			p.enable_depth_peeling(6)
		azimuth, elevation, distance = ((1 - near) * np.array(WIDE) + near * np.array(CLOSE)) * [1, 1, 1 / o.zoom]
		a, e, c = np.radians(azimuth + swing), np.radians(elevation), np.array(CENTRE)
		right = np.array([-np.sin(a), np.cos(a), 0])
		above = np.array([-np.sin(e) * np.cos(a), -np.sin(e) * np.sin(a), np.cos(e)])
		seen = 2 * distance * np.tan(np.radians(OPENING / 2))  # height of the view, um
		c = c - 14 * (1 - near) * right - seen * (o.shift[0] * right + o.shift[1] * above)
		p.camera.focal_point = tuple(c)
		p.camera.position = tuple(c + distance * np.array([np.cos(e) * np.cos(a), np.cos(e) * np.sin(a), np.sin(e)]))
		p.camera.up, p.camera.view_angle = (0, 0, 1), OPENING
		p.enable_anti_aliasing("ssaa")
		img = p.screenshot(return_img=True, transparent_background=o.background == "none")
		p.close()
		return img

	def picture(self, i: int) -> np.ndarray:
		"""Picture i of the film; the camera swings slowly and comes back to its first position."""
		return self.draw(*self.steps[i], SWING * np.sin(2 * np.pi * i / len(self.steps)))


FILM = None


def _start(cache: str, o: argparse.Namespace) -> None:
	global FILM
	FILM = Film(dict(np.load(cache)), o)


def _picture(i: int) -> np.ndarray:
	return FILM.picture(i)


# ---- command line ----------------------------------------------------------------------------------------------------
def main() -> None:
	a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
	a.add_argument("--results", type=Path, help="folder of the case (read once, then use --cache alone)")
	a.add_argument("--cache", default="microtissue_pillars.npz", help="light extract of the results (.npz)")
	a.add_argument("--out", default="microtissue_pillars", help="name of the files, without extension")
	a.add_argument("--theme", choices=THEMES, default="light")
	a.add_argument("--background", help='colour of the background, or "none" (transparent, pictures only)')
	a.add_argument("--look", choices=["field", "cells"], default="field", help="field: tension on the gel; cells: cells in a transparent gel")
	a.add_argument("--size", default="1280x720", type=lambda s: tuple(int(q) for q in s.split("x")))
	a.add_argument("--fps", type=int, default=24)
	a.add_argument("--speed", type=float, default=1.0, help="0.5 = twice as slow")
	a.add_argument("--mag", type=float, default=2.0, help="magnification of the displacements")
	a.add_argument("--zoom", type=float, default=1.0)
	a.add_argument("--shift", type=float, nargs=2, default=(0.0, 0.0), help="moves the subject right and up (share of the height)")
	a.add_argument("--quality", type=int, default=24, help="x264 crf: lower = better and heavier (18 for a talk)")
	a.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) // 2))
	a.add_argument("--still", nargs="+", choices=["start", "held", "cut", "strip"], help="only these pictures, no film")
	o = a.parse_args()
	if o.results:
		np.savez_compressed(o.cache, **extract(o.results))
	if not Path(o.cache).exists():
		a.error(f"{o.cache} not found: give the results once with --results")
	from PIL import Image

	ext = ".png" if o.background == "none" or o.still else ".jpg"
	if o.still:
		_start(o.cache, o)
		moments = {"start": ("A", 0, None), "held": ("A", FILM.A.last, None), "cut": ("B", 0, 0.45), "strip": ("B", FILM.B.last, None, 1.0)}
		for name in o.still:
			Image.fromarray(FILM.draw(*moments[name])).save(f"{o.out}_{name}{ext}")
			print(f"{o.out}_{name}{ext}")
		return
	if o.background == "none":
		a.error("a film has no transparent background: choose a colour, or --still")
	_start(o.cache, o)
	n = len(FILM.steps)
	with ProcessPoolExecutor(o.jobs, initializer=_start, initargs=(o.cache, o)) as pool:
		pictures = list(pool.map(_picture, range(n), chunksize=4))
	fade = max(1, round(0.6 * o.fps))  # the end melts into the first picture: the film loops without a jump
	for j in range(fade):
		w = (j + 1) / (fade + 1)
		pictures[n - fade + j] = ((1 - w) * pictures[n - fade + j].astype(float) + w * pictures[0]).astype("uint8")
	first_cut = next(i for i, s in enumerate(FILM.steps) if s[2] is not None)
	Image.fromarray(pictures[first_cut - max(1, o.fps // 4)]).save(f"{o.out}.jpg", quality=88)  # still picture (poster)
	ffmpeg = shutil.which("ffmpeg")
	if not ffmpeg:
		import imageio_ffmpeg

		ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
	cmd = [ffmpeg, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "{}x{}".format(*o.size), "-r", str(o.fps), "-i", "-"]
	cmd += ["-c:v", "libx264", "-preset", "slow", "-crf", str(o.quality), "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", f"{o.out}.mp4"]
	run = subprocess.Popen(cmd, stdin=subprocess.PIPE)
	for img in pictures:
		run.stdin.write(img.tobytes())
	run.stdin.close()
	if run.wait():
		raise SystemExit("ffmpeg failed")
	print(f"{o.out}.mp4: {n / o.fps:.1f} s, {Path(o.out + '.mp4').stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
	main()
