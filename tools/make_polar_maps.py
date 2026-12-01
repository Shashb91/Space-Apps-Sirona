"""Makes the polar maps of the globe (UI/tif/poles): the Moon's two poles seen from above.

The globe's own maps are lat / lon grids: near the poles they stretch and lose detail (the relief
map is 1.9 km per pixel). NASA publishes the polar caps in a polar stereographic projection, much
sharper, and the globe's shader (UI/polar.js) draws them over the poles. One 4096 x 4096 picture
per pole (to 76°, 208 m per pixel), a JPEG whose three channels are:
  - red: the imagery's fine detail, from the LROC WAC polar mosaic (100 m per pixel): how much brighter
    or darker each pixel is than its surroundings (within about 3 km), 2 ** ((red - 128) / 127 * 2),
    so the globe's own brightness stays and only the craters and ridges come out sharper (the mosaic
    itself has deep black shadows baked in, and is much darker than the globe's map);
  - green and blue: the slope of the relief's detail along x and y, from LOLA (LDEM_80N / LDEM_80S,
    80 m per pixel, 80° to the pole), 128 = flat. "Detail" is the relief minus the same smoothed
    to about 1.3 km, which the globe's own relief map already has.
Run it once (it downloads about 750 MB, kept in tools/polar_work) and keep what it writes:
    python tools/make_polar_maps.py
It needs numpy, tifffile and imagecodecs (the project's .venv has them).

Both poles come out in the same layout: seen from above, longitude 0° at the top and longitude
growing clockwise (x = rho sin(lon), y = rho cos(lon), rho = 2 R tan(colatitude / 2)), the top row
first. NASA's north files have y the other way: they are turned over here.
"""
import argparse
import json
import math
import shutil
import sys
import urllib.request
from pathlib import Path

import imagecodecs
import numpy as np
import tifffile

ROOT = Path(__file__).resolve().parent.parent
R = 1737400.0  # m, the Moon's sphere in both products
LOLA = "https://imbrium.mit.edu/DATA/LOLA_GDR/POLAR/JP2/LDEM_80{p}_80M.JP2"
WAC = ("https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/EXTRAS/BROWSE/WAC_GLOBAL/"
       "WAC_GLOBAL_P900{p}0000_100M.TIF")
LOLA_M, LOLA_UNIT = 80.0, 0.5   # m per pixel; metres per count
WAC_M, WAC_HALF_PX = 100.0, 9311  # the mosaic: 18,622 px, the pole at its centre (x = 0 between two pixels)
COLOUR_COLAT = 14.0             # degrees from the pole: to 76° (where the globe's own map is smeared most)
SIZE = 4096
SMOOTH = 8                      # the relief is smoothed over 8 × 8 of its own pixels (about 1.3 km at 160 m)
SLOPE_RANGE = 1.0               # slopes (m per m) from -1 to 1 fill the channel
LOG_RANGE = 2.0                 # the detail goes from 2 ** -2 to 2 ** 2 times
BLUR_PX = 31                    # the surroundings: a smooth blur, 31 pixels wide (3 km); a shadow wider than that flattens out
FLOOR = 0.01                    # (linear) keeps the dark parts from being blown up


def download(url, dest):
    if dest.exists():
        return
    print(f"  downloading {dest.name} ...")
    part = dest.with_name(dest.name + ".part")
    with urllib.request.urlopen(url, timeout=120) as res, open(part, "wb") as f:
        shutil.copyfileobj(res, f, 1 << 20)
    part.replace(dest)


def area_resize(a, n):
    """a (m x m) -> n x n by averaging, with fractional edges (a box filter)."""
    def along_rows(x):
        m = x.shape[0]
        c = np.concatenate([np.zeros((1, x.shape[1]), np.float64), np.cumsum(x, axis=0, dtype=np.float64)])
        e = np.linspace(0, m, n + 1)
        lo = np.minimum(np.floor(e).astype(int), m)
        hi = np.minimum(lo + 1, m)
        v = c[lo] + (e - lo)[:, None] * (c[hi] - c[lo])
        return ((v[1:] - v[:-1]) / (e[1:] - e[:-1])[:, None]).astype(np.float32)
    return along_rows(along_rows(a).T).T


def blur(a, w):
    """Smooth blur: three box blurs of width w (odd), edges repeated."""
    r = w // 2
    for axis in (0, 1):
        for _ in range(3):
            x = np.moveaxis(a, axis, 0)
            padded = np.concatenate([np.repeat(x[:1], r + 1, axis=0), x, np.repeat(x[-1:], r, axis=0)])
            c = np.cumsum(padded, axis=0, dtype=np.float64)
            x = ((c[w:] - c[:-w]) / w).astype(np.float32)
            a = np.moveaxis(x, 0, axis)
    return a


def bilinear(a, rows, cols):
    """a sampled at fractional (rows, cols), pixel centres at whole numbers; outside: the nearest edge."""
    r = np.clip(rows, 0, a.shape[0] - 1.001)
    c = np.clip(cols, 0, a.shape[1] - 1.001)
    r0, c0 = r.astype(int), c.astype(int)
    fr, fc = (r - r0)[..., None] if a.ndim == 3 else r - r0, (c - c0)[..., None] if a.ndim == 3 else c - c0
    top = a[r0, c0] * (1 - fc) + a[r0, c0 + 1] * fc
    bottom = a[r0 + 1, c0] * (1 - fc) + a[r0 + 1, c0 + 1] * fc
    return top * (1 - fr) + bottom * fr


def relief_slopes(work, pole, half_m):
    """The detail slopes (x, y; m per m) of the LOLA relief on the colour picture's grid, and the
    grid's pixel size (m). Pixels the relief doesn't reach (beyond 80°) are 0."""
    name = f"LDEM_80{pole}_80M.JP2"
    download(LOLA.format(p=pole), work / name)
    a = imagecodecs.jpeg2k_decode((work / name).read_bytes()).astype(np.float32) * LOLA_UNIT  # m
    if pole == "N":
        a = a[::-1]
    n = a.shape[0] // 2
    a = a[: 2 * n, : 2 * n].reshape(n, 2, n, 2).mean(axis=(1, 3))  # 160 m
    px = 2 * LOLA_M
    m = n // SMOOTH
    low = area_resize(a[: m * SMOOTH, : m * SMOOTH], m)
    # the picture's pixel centres in the relief's pixels: (x, y) = (col - c) * step, (c - row) * step
    step = 2 * half_m / SIZE
    idx = (np.arange(SIZE, dtype=np.float32) + 0.5) - SIZE / 2          # picture pixels from the centre
    cols = n / 2 - 0.5 + idx * step / px
    rows = n / 2 - 0.5 + idx * step / px                                # row grows downwards, like the file
    detail = np.empty((SIZE, SIZE), np.float32)
    for y0 in range(0, SIZE, 512):                                      # in bands: the arrays are big
        rr = rows[y0:y0 + 512, None] + 0 * cols[None, :]
        cc = 0 * rows[y0:y0 + 512, None] + cols[None, :]
        fine = bilinear(a, rr, cc)
        coarse = bilinear(low, (rr + 0.5) / SMOOTH - 0.5, (cc + 0.5) / SMOOTH - 0.5)
        detail[y0:y0 + 512] = fine - coarse
    gx = np.zeros_like(detail)
    gy = np.zeros_like(detail)
    gx[:, 1:-1] = (detail[:, 2:] - detail[:, :-2]) / (2 * step)
    gy[1:-1] = -(detail[2:] - detail[:-2]) / (2 * step)                 # y is up, the rows go down
    # the relief ends at 80°: zero beyond its circle (and a little inside, where the edge would show)
    r = np.hypot(idx[None, :], idx[:, None]) * step
    inside = r < (n * px / 2) * 0.985
    gx *= inside
    gy *= inside
    return gx, gy


def picture(work, pole, half_m):
    name = f"WAC_GLOBAL_P900{pole}0000_100M.TIF"
    download(WAC.format(p=pole), work / name)
    img = tifffile.memmap(work / name)
    half = round(half_m / WAC_M)
    crop = np.array(img[WAC_HALF_PX - half: WAC_HALF_PX + half, WAC_HALF_PX - half: WAC_HALF_PX + half], np.float32)
    if pole == "N":
        crop = crop[::-1]
    grey = np.clip(area_resize(crop, SIZE), 0, 255)
    lin = (grey / 255) ** 2.2
    low = blur(lin, BLUR_PX)
    detail = np.log2((lin + FLOOR) / (low + FLOOR))
    # The mosaic's four quarters meet on two lines through the pole: a seam, filled from both sides
    mid = SIZE // 2
    k = np.linspace(0, 1, 8)
    for lo, hi in ((mid - 4, mid + 3),):
        band = (1 - k[1:-1]) * 0 + k[1:-1]  # 6 values strictly between the two good lines
        detail[:, lo + 1:hi] = detail[:, lo:lo + 1] * (1 - band) + detail[:, hi:hi + 1] * band
        detail[lo + 1:hi, :] = detail[lo:lo + 1, :] * (1 - band)[:, None] + detail[hi:hi + 1, :] * band[:, None]
    red = np.clip(np.round(128 + 127 * np.clip(detail / LOG_RANGE, -1, 1)), 0, 255)
    gx, gy = relief_slopes(work, pole, half_m)
    enc = lambda s: np.clip(np.round(128 + 127 * np.clip(s / SLOPE_RANGE, -1, 1)), 0, 255)
    return np.ascontiguousarray(np.dstack([red, enc(gx), enc(gy)]).astype(np.uint8))


def base_colour(pole):
    """The globe's own colour near the pole (linear RGB, averaged round 79° to 82°): its map is smeared
    into rays around the poles, so the shader leaves the rays out there and puts this in instead."""
    g = tifffile.imread(ROOT / "UI" / "tif" / "lroc_color_16bit_srgb_4k.tif").astype(np.float64)
    g /= 65535.0 if g.max() > 255 else 255.0
    lin = np.where(g <= 0.04045, g / 12.92, ((g + 0.055) / 1.055) ** 2.4)
    rows_9 = slice(round(8 / 180 * lin.shape[0]), round(11 / 180 * lin.shape[0])) if pole == "N" else         slice(lin.shape[0] - round(11 / 180 * lin.shape[0]), lin.shape[0] - round(8 / 180 * lin.shape[0]))
    return [round(float(v), 4) for v in lin[rows_9].reshape(-1, 3).mean(axis=0)]


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--work", type=Path, default=ROOT / "tools" / "polar_work", help="where NASA's files are kept")
    ap.add_argument("--out", type=Path, default=ROOT / "UI" / "tif" / "poles")
    args = ap.parse_args()
    args.work.mkdir(parents=True, exist_ok=True)
    args.out.mkdir(parents=True, exist_ok=True)
    half_m = math.ceil(2 * R * math.tan(math.radians(COLOUR_COLAT) / 2) / WAC_M) * WAC_M  # from the pole to the edge
    info = {"radiusM": R, "halfM": half_m, "slopeRange": SLOPE_RANGE, "logRange": LOG_RANGE, "size": SIZE}
    for pole, word in (("N", "north"), ("S", "south")):
        print(f"{word} pole")
        rgb = picture(args.work, pole, half_m)
        info[f"{word}Base"] = base_colour(pole)
        data = imagecodecs.jpeg8_encode(rgb, level=93, subsampling="444", colorspace="rgb", outcolorspace="ycbcr")
        (args.out / f"{word}.jpg").write_bytes(data)
    (args.out / "poles.json").write_text(json.dumps(info, indent=2) + "\n")
    for f in sorted(args.out.iterdir()):
        print(f"  {f.name}: {f.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    sys.exit(main())
