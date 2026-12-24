#!/usr/bin/env python3
"""Draw the real view of Mount Diablo from each town, as layered SVG shapes.

The hills come from public elevation data (Terrain Tiles on AWS, built from USGS 3DEP).
For each town we stand a little above the ground, look toward the summit and work out what
is visible. Slopes are lit from the south, sorted into four tones and traced into curves.
Colors are CSS variables, so one drawing works for every season and time of day.

Needs: python3 with numpy, scipy and pillow, and the `potrace` command.
Run:   python3 tools/skyline.py            (all towns)
       python3 tools/skyline.py danville   (one)
"""
import concurrent.futures as cf
import math
import os
import re
import subprocess
import sys
import urllib.request

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter

ZOOM, X0, X1, Y0, Y1 = 13, 1316, 1325, 3160, 3169
TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium"
CACHE = os.environ.get("SKYLINE_CACHE", "/tmp/skyline-tiles")
OUT = os.path.join(os.path.dirname(__file__), "..", "skylines")
WIDTH, HEIGHT, SCALE = 1600, 420, 2  # drawing size, and how much finer we compute it
UNIT = 4  # potrace units per pixel
SUMMIT = (37.8816, -121.9142)
TONES = (0.40, 0.60, 0.79)  # light needed to reach tone 1, 2 and 3

# where: town center. at: where the summit sits across the frame, 0 to 1. fov: degrees.
# eye: row of eye level. tall: how much heights are stretched. bands: metres, far to near.
TOWNS = {
    "danville": dict(where=(37.8216, -121.9999), at=0.655, fov=92, eye=318, tall=2.25, bands=(1e9, 7600, 4300, 2300)),
    "san-ramon": dict(where=(37.7640, -121.9540), at=0.60, fov=84, eye=306, tall=2.4, bands=(1e9, 9500, 5200, 2600)),
    "alamo": dict(where=(37.8497, -122.0330), at=0.47, fov=92, eye=330, tall=1.85, bands=(1e9, 8200, 4600, 2400)),
    "blackhawk": dict(where=(37.8010, -121.9200), at=0.40, fov=86, eye=330, tall=1.7, bands=(1e9, 6000, 3300, 1700)),
    "diablo": dict(where=(37.8345, -121.9600), at=0.45, fov=92, eye=338, tall=1.5, bands=(1e9, 4600, 2700, 1500)),
}
METRES_PER_PX = 156543.03392 * math.cos(math.radians(37.82)) / 2**ZOOM


def tile(xy):
    x, y = xy
    path = f"{CACHE}/{ZOOM}_{x}_{y}.png"
    if not os.path.exists(path):
        with urllib.request.urlopen(f"{TILES}/{ZOOM}/{x}/{y}.png", timeout=30) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    return x, y, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def elevation():
    os.makedirs(CACHE, exist_ok=True)
    grid = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256), np.float32)
    todo = [(x, y) for x in range(X0, X1 + 1) for y in range(Y0, Y1 + 1)]
    with cf.ThreadPoolExecutor(12) as pool:
        for x, y, a in pool.map(tile, todo):
            grid[(y - Y0) * 256:(y - Y0 + 1) * 256, (x - X0) * 256:(x - X0 + 1) * 256] = a
    return grid


def pixel(lat, lon):
    n = 2**ZOOM * 256
    return (lon + 180) / 360 * n - X0 * 256, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n - Y0 * 256


def sample(grid, x, y):
    x = np.clip(x, 0, grid.shape[1] - 1.01)
    y = np.clip(y, 0, grid.shape[0] - 1.01)
    xi, yi = x.astype(np.int32), y.astype(np.int32)
    fx, fy = (x - xi).astype(np.float32), (y - yi).astype(np.float32)
    top = grid[yi, xi] * (1 - fx) + grid[yi, xi + 1] * fx
    low = grid[yi + 1, xi] * (1 - fx) + grid[yi + 1, xi + 1] * fx
    return top * (1 - fy) + low * fy


def lighting(grid, azimuth=205, altitude=30, relief=2.0, smooth=2.2):
    """Brightness of every slope, and how steeply it faces north (where the oaks grow)."""
    gy, gx = np.gradient(gaussian_filter(grid, smooth), METRES_PER_PX)
    n = np.sqrt((gx * relief) ** 2 + (gy * relief) ** 2 + 1)
    a, b = math.radians(azimuth), math.radians(altitude)
    lx, ly, lz = math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)
    light = (-gx * relief * lx - gy * relief * ly + lz) / n
    return light.astype(np.float32), gy.astype(np.float32)


def look(grid, light, town):
    """What each point of the frame shows: sky or land, how far, how bright."""
    w, h = WIDTH * SCALE, HEIGHT * SCALE
    ex, ey = pixel(*town["where"])
    sx, sy = pixel(*SUMMIT)
    toward = math.degrees(math.atan2(sx - ex, ey - sy))
    left = toward - town["at"] * town["fov"]
    angle = np.radians(left + (np.arange(w) + 0.5) / w * town["fov"])
    d = [320.0]
    while d[-1] < 34000:
        d.append(d[-1] + max(4.5, d[-1] * 0.0021))
    d = np.array(d)
    x = ex + np.outer(d / METRES_PER_PX, np.sin(angle))
    y = ey - np.outer(d / METRES_PER_PX, np.cos(angle))
    stand = float(sample(grid, np.array([ex]), np.array([ey]))[0]) + 60
    rise = (sample(grid, x, y) - stand - (d**2 * 0.87 / (2 * 6371000))[:, None]) / d[:, None]
    per_radian = w / math.radians(town["fov"])
    row = town["eye"] * SCALE - rise * per_radian * town["tall"]
    top = np.minimum.accumulate(row, 0)
    rows = np.arange(h) + 0.5
    first = np.empty((h, w), np.int32)
    for c in range(w):
        first[:, c] = np.searchsorted(-top[:, c], -rows)
    sky = first >= len(d)
    i = np.minimum(first, len(d) - 1)
    c = np.arange(w)[None, :]
    return dict(sky=sky, far=d[i], light=sample(light, x[i, c], y[i, c]), x=x, y=y, d=d, row=row, top=top, left=left)


def trace(mask, speck, tolerance):
    h, w = mask.shape
    pbm = b"P4\n%d %d\n" % (w, h) + np.packbits(mask, axis=1).tobytes()
    svg = subprocess.run(
        ["potrace", "-s", "--flat", "-t", str(speck), "-O", str(tolerance), "-a", "1.2", "-u", str(UNIT), "-"],
        input=pbm, capture_output=True, check=True).stdout.decode()
    m = re.search(r'<path d="([^"]*)"', svg)
    return re.sub(r"\s+", " ", m.group(1)).strip() if m else ""


def oaks(view, north, town, rng):
    """Dots for oak trees: visible ground, denser where it faces north."""
    out = {2: [], 3: []}
    w = WIDTH * SCALE
    want = {2: 190, 3: 90}
    edge = {2: (town["bands"][3] * 1.02, town["bands"][2]), 3: (town["bands"][3] * 0.42, town["bands"][3] * 0.97)}
    for band, (near, far) in edge.items():
        rows = np.where((view["d"] > near) & (view["d"] < far))[0]
        tries = 0
        while len(out[band]) < want[band] and tries < 40000:
            tries += 1
            i, c = int(rng.choice(rows)), int(rng.integers(8, w - 8))
            y = view["row"][i, c]
            if y > view["top"][i, c] + 0.6 or not 0 < y < HEIGHT * SCALE - 14:
                continue
            face = float(sample(north, view["x"][i:i + 1, c], view["y"][i:i + 1, c])[0])
            if rng.random() > 0.10 + np.clip(-face * 3.2, 0, 0.9):
                continue
            size = np.clip(15000 / view["d"][i], 2.2, 9) * rng.uniform(0.75, 1.2)
            if any(abs(c - a) < size * 1.7 and abs(y - b) < size for a, b, _ in out[band][-60:]):
                continue
            out[band].append((c, y, size))
    return out


def draw(name, grid, light, north):
    town = TOWNS[name]
    view = look(grid, light, town)
    land = ~view["sky"]
    jobs = []
    bands = town["bands"]
    for i, far in enumerate(bands):
        here = land & (view["far"] < far)
        nearer = land & (view["far"] < bands[i + 1]) if i + 1 < len(bands) else np.zeros_like(here)
        ring = here & ~nearer
        soft = (1.8, 1.8, 2.2, 5.0)[i]
        weight = gaussian_filter(ring.astype(np.float32), soft) + 1e-4
        shade = gaussian_filter(np.where(ring, view["light"], 0).astype(np.float32), soft) / weight
        zone = binary_dilation(ring, iterations=5) & here
        jobs.append((i, 0, here, 300))
        for tone, need in enumerate(TONES, 1):
            jobs.append((i, tone, zone & (shade > need), (70, 80, 110, 700)[i]))
    with cf.ThreadPoolExecutor(4) as pool:
        shapes = list(pool.map(lambda j: trace(j[2], j[3], 0.55), jobs))
    trees = oaks(view, north, town, np.random.default_rng(7))
    k = 1 / (SCALE * UNIT)
    flip = f"translate(0 {HEIGHT}) scale({k:g} {-k:g})"
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" id="skyline-{name}">']
    for i in range(len(bands)):
        parts.append(f'<g class="land land-{i}">')
        for (band, tone, _, _), d in zip(jobs, shapes):
            if band == i and d:
                parts.append(f'<path fill="var(--land-{i}{tone})" transform="{flip}" d="{d}"/>')
        for lo, hi in ((0, 3.4), (3.4, 5.4), (5.4, 99)):
            dots = [(c, y, s) for c, y, s in trees.get(i, []) if lo <= s < hi]
            if dots:
                size = sum(s for *_, s in dots) / len(dots) / SCALE * 1.5
                d = "".join(f"M{c / SCALE:.0f} {y / SCALE - size * 0.3:.1f}h0" for c, y, _ in dots)
                parts.append(f'<path d="{d}" fill="none" stroke="var(--land-{i}0)" stroke-width="{size:.1f}" stroke-linecap="round"/>')
        parts.append("</g>")
    parts.append("</svg>")
    os.makedirs(OUT, exist_ok=True)
    svg = "".join(parts)
    with open(f"{OUT}/{name}.svg", "w") as f:
        f.write(svg + "\n")
    # What the page needs to know about this drawing, ready for TOWNS in the site's data.
    summit = view["top"][-1, int(town["at"] * WIDTH * SCALE)] / SCALE / HEIGHT
    per_degree = WIDTH / town["fov"] * town["tall"]
    print(f"{name}: {len(svg) // 1024} KB")
    print(f"  px: {town['at']:g}, py: {summit:.3f}, view: [{view['left']:.1f}, {town['fov']}, {town['eye']}, {per_degree:.1f}]")


if __name__ == "__main__":
    ground = elevation()
    lit, facing = lighting(ground)
    for town_name in sys.argv[1:] or TOWNS:
        draw(town_name, ground, lit, facing)
