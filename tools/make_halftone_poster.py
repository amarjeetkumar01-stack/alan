"""Static fallback for the halftone portrait: coloured dots on transparent (no grid), one per theme, same maths as the shader."""
import sys, numpy as np
from PIL import Image
src, out_dir = sys.argv[1], sys.argv[2]
bar = (0.3625, 0.4637, 0.1288, 0.0325)
T = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255
N, PX = 72, 14                      # 72 cells across, 14 px per cell -> 1008 px
S = N * PX
def sample(u, v):
    x = np.clip((u * 511).astype(int), 0, 511); y = np.clip((v * 511).astype(int), 0, 511)
    return T[y, x, 0], T[y, x, 1]
cy, cx = np.mgrid[0:N, 0:N]
u = (cx + .5) / N; v = (cy + .5) / N
acc_t = np.zeros((N, N)); acc_m = np.zeros((N, N))
for du in (-.25, .25):
    for dv in (-.25, .25):
        t, m = sample(u + du / N, v + dv / N); acc_t += t; acc_m += m
t, m = acc_t / 4, acc_m / 4
sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
mm = sm(.3, .7, m); fade = sm(.04, .34, v)
inbar = (u > bar[0]) & (u < bar[0] + bar[2]) & (v > bar[1]) & (v < bar[1] + bar[3]) & (mm > .5)
yy, xx = np.mgrid[0:PX, 0:PX]; d = np.hypot((xx + .5) / PX - .5, (yy + .5) / PX - .5)
COL = {"dark": ((236, 234, 228), (91, 124, 255)), "light": ((11, 11, 10), (47, 79, 224))}
for name, inv in (("dark", 0), ("light", 1)):
    tn = t if not inv else 1 - t
    rmax = .48 if not inv else .43
    r = (.105 + (rmax - .105) * tn ** .85) * mm * fade
    rb = np.where(inbar, .45 * fade, 0)
    r = np.where(inbar, 0, r)
    img = np.zeros((S, S), np.float32); blue = np.zeros((S, S), bool)
    for j in range(N):
        for i in range(N):
            rr = max(r[j, i], rb[j, i])
            if rr < .09: continue
            img[j*PX:(j+1)*PX, i*PX:(i+1)*PX] = np.clip((rr - d) * PX + .5, 0, 1)
            if rb[j, i] > 0: blue[j*PX:(j+1)*PX, i*PX:(i+1)*PX] = True
    fg, sig = COL[name]
    rgb = np.where(blue[..., None], np.array(sig, np.uint8), np.array(fg, np.uint8)).astype(np.uint8)
    a = (img * 255).astype(np.uint8)
    Image.fromarray(np.dstack([rgb, a]), "RGBA").save(f"{out_dir}/pfp-halftone-{name}.webp", quality=90, alpha_quality=90, method=6)
    print(name, "ok")
