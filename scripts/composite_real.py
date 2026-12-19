# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless", "numpy", "scipy"]
# ///
"""Put REAL meat from a licensed photo into a generated black foam tray (no AI touches the meat).

Usage:
  uv run scripts/composite_real.py BASE_TRAY.jpg REAL_MEAT.jpg OUT.jpg CX CY ZOOM INSET [FILM] [SHRINK]
    CX, CY  centre of the crop in the real photo (0..1)       ZOOM   >1 = closer crop (bigger pieces)
    INSET   px kept clear inside the tray rim (40)             FILM   cling-film glare strength (0.8)
    SHRINK  interior rectangle scale toward its centre (0.90)

How the published curry-cut photos were made (2026-12-19):
  real photo: "Goat Meat 5983.JPG" by Biswarup Ganguly, CC BY-SA 3.0,
              https://commons.wikimedia.org/wiki/File:Goat_Meat_5983.JPG (2400 px wide thumbnail)
  tray:       assets/products/_candidates/m-curry-1_c35.jpg (Z-Image Turbo)
  m-curry-1:  CX 0.30 CY 0.55 ZOOM 1.45 INSET 40 FILM 0.8 SHRINK 0.90
  m-curry-05: CX 0.40 CY 0.75 ZOOM 1.90 INSET 40 FILM 0.8 SHRINK 0.90
  Then save as assets/products/_candidates/<id>_c50.jpg (1200x900) and run gen_photos.py --pick <id>=50.
Images made from a CC BY-SA photo must credit the author and stay CC BY-SA (see README "Photo credits").
Only use source photos whose licence allows commercial use and modification (CC0, CC BY, CC BY-SA, Pexels, Unsplash).
"""
import sys, numpy as np, cv2
from scipy import ndimage as nd
base = cv2.resize(cv2.imread(sys.argv[1]), (1280, 960), interpolation=cv2.INTER_LANCZOS4)
real = cv2.imread(sys.argv[2])
cx, cy, zoom, inset = map(float, sys.argv[4:8]); film = float(sys.argv[8]) if len(sys.argv) > 8 else 0.8
f = base.astype(np.float32); lum = f.mean(-1); sat = f.max(-1) - f.min(-1)
bg = (lum > 150) & (sat < 45); lab, _ = nd.label(bg)
edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
tray = nd.binary_fill_holes(nd.binary_closing(~np.isin(lab, list(edge)), iterations=5))
tray = nd.binary_opening(tray, iterations=15)
inner = nd.binary_erosion(tray, iterations=int(inset)).astype(np.uint8)
cs, _ = cv2.findContours(inner, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); c = max(cs, key=cv2.contourArea)
quad = cv2.boxPoints(cv2.minAreaRect(c))                      # tray interior as a rotated rectangle
quad = quad[np.argsort(np.arctan2(quad[:, 1] - quad[:, 1].mean(), quad[:, 0] - quad[:, 0].mean()))]  # order around
# source rectangle from the real photo (aspect of the quad)
qw = np.linalg.norm(quad[1] - quad[0]); qh = np.linalg.norm(quad[2] - quad[1])
if qw < qh: quad = np.roll(quad, 1, 0); qw, qh = qh, qw
rh, rw = real.shape[:2]; sw = rw / zoom; sh = sw * qh / qw
if sh > rh / zoom: sh = rh / zoom; sw = sh * qw / qh
x0 = np.clip(cx * rw - sw / 2, 0, rw - sw); y0 = np.clip(cy * rh - sh / 2, 0, rh - sh)
src = np.float32([[x0, y0], [x0 + sw, y0], [x0 + sw, y0 + sh], [x0, y0 + sh]])
M = cv2.getPerspectiveTransform(src, quad.astype(np.float32))
warped = cv2.warpPerspective(real, M, (1280, 960), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
shrink = float(sys.argv[9]) if len(sys.argv) > 9 else 0.93
cen = quad.mean(0); q2 = (cen + (quad - cen) * shrink).astype(np.int32)
poly = np.zeros_like(inner); cv2.fillPoly(poly, [q2], 1)
poly = cv2.dilate(cv2.erode(poly, np.ones((61, 61), np.uint8)), np.ones((61, 61), np.uint8))   # round the corners
inner = (inner & poly).astype(np.uint8)
m = cv2.GaussianBlur(inner.astype(np.float32), (0, 0), 7)[..., None]
# inner shadow near the tray wall
dist = nd.distance_transform_edt(inner); shade = 1 - 0.35 * np.exp(-dist / 28)
meat = warped.astype(np.float32) * shade[..., None]
# match brightness to the scene a little (real photo was flash-lit)
meat *= np.clip(f[inner > 0].mean() / max(meat[inner > 0].mean(), 1), 0.85, 1.05) if False else 0.97
# cling film: two broad soft diagonal glare bands + faint fine streaks (synthetic; nothing copied from the AI meat)
yy, xx = np.mgrid[0:960, 0:1280].astype(np.float32); t = (xx * 0.8 + yy * 0.6)
hl = 0.20 * np.exp(-((t - 520) / 70) ** 2) + 0.12 * np.exp(-((t - 900) / 45) ** 2)
rng = np.random.default_rng(7); streak = cv2.GaussianBlur(rng.random((960, 1280)).astype(np.float32), (0, 0), 0.8)
streak = cv2.blur(streak, (1, 41)); streak = np.clip((streak - 0.52) * 6, 0, 1) * 0.10
hl = (hl + streak * np.exp(-dist / 60))[..., None] * film
out = f * (1 - m) + meat * m
out = out + (255 - out) * hl * m                               # screen highlights only over the meat area
cv2.imwrite(sys.argv[3], np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
print(sys.argv[3], "quad", quad.astype(int).tolist())
