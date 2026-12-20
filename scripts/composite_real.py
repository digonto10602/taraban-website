# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless", "numpy", "scipy"]
# ///
"""Put REAL meat from a licensed photo into a generated black foam tray (no AI touches the meat).

Usage:
  uv run scripts/composite_real.py BASE_TRAY.jpg REAL_MEAT.jpg OUT.jpg CX CY ZOOM INSET [FILM] [SHRINK] [GRADE] [RIM] [FLIP] [FLOOR]
    CX, CY  centre of the crop in the real photo (0..1)       ZOOM   >1 = closer crop (bigger pieces)
    INSET   px kept clear inside the tray rim (40)             FILM   cling-film glare strength (0.8)
    SHRINK  interior rectangle scale toward its centre (0.90)

How the published curry-cut photos were made (2026-12-19):
  real photo: "Goat Meat 5983.JPG" by Biswarup Ganguly, CC BY-SA 3.0,
              https://commons.wikimedia.org/wiki/File:Goat_Meat_5983.JPG (2400 px wide thumbnail)
  tray:       assets/products/_candidates/m-curry-1_c35.jpg (Z-Image Turbo)
  m-curry-1:  0.30 0.55 1.45 40 0.4 0.95 0.6 0 noflip 14
  m-curry-05: NOISE_SIG=34 NOISE_AMP=50 EDGE=55  0.25 0.88 1.6 40 0.4 0.86 0.6 0 flip 14
  (positional after SHRINK: GRADE (light match), RIM (0 = off), FLIP ('flip' mirrors the photo), FLOOR inset px)
  Then save as assets/products/_candidates/<id>_c50.jpg (1200x900) and run gen_photos.py --pick <id>=50.
Images made from a CC BY-SA photo must credit the author and stay CC BY-SA (see README "Photo credits").
Only use source photos whose licence allows commercial use and modification (CC0, CC BY, CC BY-SA, Pexels, Unsplash).
"""
import os, sys, numpy as np, cv2
from scipy import ndimage as nd
base = cv2.resize(cv2.imread(sys.argv[1]), (1280, 960), interpolation=cv2.INTER_LANCZOS4)
real = cv2.imread(sys.argv[2])
if len(sys.argv) > 12 and sys.argv[12] == 'flip': real = cv2.flip(real, 1)
cx, cy, zoom, inset = map(float, sys.argv[4:8]); film = float(sys.argv[8]) if len(sys.argv) > 8 else 0.8
f = base.astype(np.float32); lum = f.mean(-1); sat = f.max(-1) - f.min(-1)
bg = (lum > 150) & (sat < 45); lab, _ = nd.label(bg)
edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
tray = nd.binary_fill_holes(nd.binary_closing(~np.isin(lab, list(edge)), iterations=5))
tray = nd.binary_opening(tray, iterations=15)
inner = nd.binary_erosion(tray, iterations=int(inset)).astype(np.uint8)
cs, _ = cv2.findContours(inner, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); c = max(cs, key=cv2.contourArea)
hull = cv2.convexHull(c); peri = cv2.arcLength(hull, True)
quad = None
for eps in np.linspace(0.01, 0.12, 45):                      # tray interior as a 4-corner perspective outline
    ap = cv2.approxPolyDP(hull, eps * peri, True)
    if len(ap) == 4: quad = ap.reshape(4, 2).astype(np.float32); break
if quad is None: quad = cv2.boxPoints(cv2.minAreaRect(c))     # fallback: rotated rectangle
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
fake = (((f[..., 2] > 70) & (f[..., 2] > f[..., 1] + 22)) | ((f[..., 2] > 140) & (f[..., 2] > f[..., 1] + 12))) & tray & ~nd.binary_dilation(inner > 0, iterations=4)
fake = nd.binary_dilation(fake, iterations=6).astype(np.uint8)
if fake.any():
    base = cv2.inpaint(base, fake, 9, cv2.INPAINT_TELEA); f = base.astype(np.float32)
inner = nd.binary_erosion(inner, iterations=7)
lab_i, n_i = nd.label(inner)
if n_i > 1: inner = lab_i == (np.bincount(lab_i.ravel())[1:].argmax() + 1)
# organic outline: push the straight polygon edge in/out with smooth noise so the pile looks heaped, not pasted
sd = nd.distance_transform_edt(inner) - nd.distance_transform_edt(~inner.astype(bool))
rng2 = np.random.default_rng(11); nz = cv2.GaussianBlur(rng2.standard_normal(inner.shape).astype(np.float32), (0, 0), float(os.environ.get('NOISE_SIG', 26)))
nz /= np.abs(nz).max() + 1e-6
inner = ((sd + float(os.environ.get('NOISE_AMP', 34)) * nz) > 16)
lab_i, n_i = nd.label(inner)
if n_i > 1: inner = lab_i == (np.bincount(lab_i.ravel())[1:].argmax() + 1)
inner = inner.astype(np.uint8)
m = cv2.GaussianBlur(inner.astype(np.float32), (0, 0), 2.5)[..., None]
EDGE = float(os.environ.get('EDGE', 40))
d_in = nd.distance_transform_edt(inner)
wl = cv2.GaussianBlur(warped.astype(np.float32).mean(-1), (0, 0), 2)
solid = np.clip((wl - 70) / 50, 0, 1)                          # 0 in shadowy gaps between pieces, 1 on meat
near = np.clip(1 - d_in / EDGE, 0, 1)                          # 1 at the border, 0 deeper inside
m = m * (1 - near * (1 - solid))[..., None]
# inner shadow near the tray wall
dist = nd.distance_transform_edt(inner); shade = 1 - 0.35 * np.exp(-dist / 28)
meat = warped.astype(np.float32) * shade[..., None]
# match brightness to the scene a little (real photo was flash-lit)
# light match: pull the flash-lit photo part-way toward the tray scene's tone (Lab mean/std transfer, strength GRADE)
GRADE = float(sys.argv[10]) if len(sys.argv) > 10 else 0.0
if GRADE > 0:
    lab_m = cv2.cvtColor(np.clip(meat, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    ring = (tray & ~nd.binary_erosion(tray, iterations=int(inset))).astype(bool)        # the tray rim around the meat
    lab_b = cv2.cvtColor(base, cv2.COLOR_BGR2LAB).astype(np.float32)
    sel = inner > 0
    mu_m, sd_m = lab_m[sel].mean(0), lab_m[sel].std(0) + 1e-3
    # target: keep the meat's colour, but lower contrast and brightness toward the scene's ambient level
    tgt_mu = mu_m.copy(); tgt_mu[0] = mu_m[0] * 0.92
    tgt_sd = sd_m.copy(); tgt_sd[0] = sd_m[0] * 0.85
    adj = (lab_m - mu_m) / sd_m * tgt_sd + tgt_mu
    a_, b_ = adj[..., 1] - 128, adj[..., 2] - 128                 # hue +9 deg toward red-brown, chroma +12 %
    ang = np.deg2rad(9.0); ca, sa = np.cos(ang), np.sin(ang)
    sat = 1.12 * (adj[..., 0] < 190) + 1.0 * (adj[..., 0] >= 190)  # leave the brightest fat alone (stays cream)
    adj[..., 1] = 128 + (a_ * ca - b_ * sa) * sat
    adj[..., 2] = 128 + (a_ * sa + b_ * ca) * sat
    lab_m = lab_m * (1 - GRADE) + adj * GRADE
    meat = cv2.cvtColor(np.clip(lab_m, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
else:
    meat *= 0.97
# cling film: two broad soft diagonal glare bands + faint fine streaks (synthetic; nothing copied from the AI meat)
yy, xx = np.mgrid[0:960, 0:1280].astype(np.float32); t = (xx * 0.8 + yy * 0.6)
hl = 0.20 * np.exp(-((t - 520) / 70) ** 2) + 0.12 * np.exp(-((t - 900) / 45) ** 2)
rng = np.random.default_rng(7); streak = cv2.GaussianBlur(rng.random((960, 1280)).astype(np.float32), (0, 0), 0.8)
streak = cv2.blur(streak, (1, 41)); streak = np.clip((streak - 0.52) * 6, 0, 1) * 0.10
hl = (hl + streak * np.exp(-dist / 60))[..., None] * film
tc, _ = cv2.findContours(tray.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
th = cv2.convexHull(max(tc, key=cv2.contourArea)); tq = None
for eps in np.linspace(0.01, 0.12, 45):
    ap = cv2.approxPolyDP(th, eps * cv2.arcLength(th, True), True)
    if len(ap) == 4: tq = ap.reshape(4, 2); break
trayq = np.zeros(tray.shape, np.uint8)
if tq is not None:
    cv2.fillPoly(trayq, [tq.astype(np.int32)], 1)
    trayq = cv2.dilate(cv2.erode(trayq, np.ones((81, 81), np.uint8)), np.ones((81, 81), np.uint8))   # rounded corners
else:
    trayq = tray.astype(np.uint8)
floor = nd.binary_erosion(trayq & tray, iterations=int(float(sys.argv[13]) if len(sys.argv) > 13 else 30)) & (inner == 0)    # visible tray floor: make it dark grey foam (kills fake-meat pink)
fl = cv2.GaussianBlur(floor.astype(np.float32), (0, 0), 10)[..., None]
g = cv2.GaussianBlur(f.mean(-1), (0, 0), 1.5)
hp_f = np.clip(g - cv2.GaussianBlur(g, (0, 0), 12), 0, None)                 # fine film streaks only, no soft clouds
tt = (trayq & tray).astype(bool)
wallband = nd.binary_erosion(tt, iterations=8) & ~nd.binary_erosion(tt, iterations=26) & (inner == 0)
wallc = np.percentile(f[wallband], 20, axis=0) if wallband.sum() > 100 else np.array([30, 30, 32], np.float32)
yy3, xx3 = np.mgrid[0:960, 0:1280].astype(np.float32)
grad = 1.25 - 0.5 * np.clip((xx3 / 1280 * 0.6 + yy3 / 960 * 0.4), 0, 1)       # light from top-left
gray = wallc[None, None, :] * grad[..., None] + 0.15 * hp_f[..., None]       # the tray's own dark wall colour + faint streaks
f = f * (1 - fl) + gray * fl
sh = np.zeros_like(inner); sh[30:, 30:] = inner[:-30, :-30]        # inner shifted down-right by 30 px
wall = cv2.GaussianBlur((inner & ~sh.astype(bool)).astype(np.float32) if inner.dtype == bool else ((inner > 0) & (sh == 0)).astype(np.float32), (0, 0), 14)
meat *= (1 - 0.22 * np.clip(wall * 1.6, 0, 1))[..., None]
cs_ = np.zeros_like(inner); cs_[12:, 12:] = inner[:-12, :-12]
contact = cv2.GaussianBlur(((cs_ > 0) & (inner == 0)).astype(np.float32), (0, 0), 6) * nd.binary_erosion(trayq & tray, iterations=30)
f = f * (1 - 0.35 * contact)[..., None]
out = f * (1 - m) + meat * m
out = out + (255 - out) * hl * m
RIM = float(sys.argv[11]) if len(sys.argv) > 11 else 0.0
if RIM > 0:                                                    # redraw a dark rim band just outside the meat
    band = cv2.GaussianBlur(((nd.distance_transform_edt(1 - inner) < RIM) & (inner == 0)).astype(np.float32), (0, 0), 3)
    band *= cv2.GaussianBlur(tray.astype(np.float32), (0, 0), 2)
    rimc = np.array([38, 38, 40], np.float32)                  # foam-tray black (BGR)
    out = out * (1 - band[..., None] * 0.85) + rimc * band[..., None] * 0.85                               # screen highlights only over the meat area
outside = ~nd.binary_dilation(tray, iterations=3)
bgpix = outside & (lum > 150)
yy2, xx2 = np.nonzero(bgpix)
A = np.c_[xx2, yy2, np.ones_like(xx2)].astype(np.float64)
clean = np.zeros_like(out)
for ch in range(3):                                              # fit a smooth plane to the table colour
    coef, *_ = np.linalg.lstsq(A, f[yy2, xx2, ch].astype(np.float64), rcond=None)
    clean[..., ch] = (np.mgrid[0:960, 0:1280][1] * coef[0] + np.mgrid[0:960, 0:1280][0] * coef[1] + coef[2])
grain = cv2.GaussianBlur(np.random.default_rng(3).standard_normal((960, 1280)).astype(np.float32), (0, 0), 0.7)[..., None] * 1.5
sil = np.zeros(tray.shape, np.float32); sil[35:, 25:] = (trayq & tray)[:-35, :-25]
shadow = cv2.GaussianBlur(sil, (0, 0), 30) * 0.33
newbg = (clean + grain) * (1 - shadow)[..., None]
ob = cv2.GaussianBlur(outside.astype(np.float32), (0, 0), 2)[..., None]
out = out * (1 - ob) + newbg * ob
cv2.imwrite(sys.argv[3], np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
print(sys.argv[3], "quad", quad.astype(int).tolist())
