"""Alpha-only ASCII poster for the About portrait (reduced motion / low-end). Mirrors the shader's mapping:
box 4:5, fit cover, default crop, 7 px cells (x2), Departure Mono, same ramp sorted by ink coverage."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
dens, font_path, out = sys.argv[1:4]
RAMP = ' .,:;_~^!"\\+*jJ}unIkwOZm%&BWM$@'
chars = list(dict.fromkeys(RAMP))
CW, CH = 14, 26                       # 7 x 13 css px at 2x
font = ImageFont.truetype(font_path, round(CH * .78))
tiles = []
for ch in chars:
    t = Image.new("L", (CW, CH)); d = ImageDraw.Draw(t); d.text((CW / 2, CH / 2), ch, fill=255, font=font, anchor="mm")
    tiles.append(np.asarray(t, np.float32) / 255)
order = np.argsort([t.sum() for t in tiles]); tiles = [tiles[i] for i in order]
D = np.asarray(Image.open(dens).convert("L"), np.float32) / 255
cols = 80; rows = round(cols * CW / CH * 5 / 4 * (CH / CW) * (CW / CH))  # box 4:5 in css px -> rows of 13 px
W, H = cols * 7, cols * 7 * 5 / 4; rows = int(H // 13)
box = (cols * 7) / (rows * 13)
cx, cy, cw, chh = .04, .07, .92, .93
w = chh * box; x0 = cx + (cw - w) / 2; y0, h = cy, chh
bar = (0.3625, 0.4637, 0.1288, 0.0325)
img = np.zeros((rows * CH, cols * CW), np.float32)
def dn(u, v):
    if u < 0 or v < 0 or u > 1 or v > 1: return 0.
    return D[min(1023, int(v * 1023)), min(1023, int(u * 1023))]
for j in range(rows):
    for i in range(cols):
        b = ((i + .5) / cols, (j + .5) / rows)
        ss = [dn(x0 + (b[0] + (a - .5) / cols * .5) * w, y0 + (b[1] + (c - .5) / rows * .5) * h) for a in (0, 1) for c in (0, 1)]
        val = .7 * sum(ss) / 4 + .3 * max(ss)
        u, v = x0 + b[0] * w, y0 + b[1] * h
        if bar[0] < u < bar[0] + bar[2] and bar[1] < v < bar[1] + bar[3]:
            img[j*CH:(j+1)*CH, i*CW+1:(i+1)*CW-1] = 1; continue
        k = int(np.floor(val * (len(tiles) - 1) + .5))
        if k: img[j*CH:(j+1)*CH, i*CW:(i+1)*CW] = tiles[k]
a = (img * 255).astype(np.uint8)
Image.fromarray(np.dstack([np.zeros_like(a)] * 3 + [a]), "RGBA").save(out, lossless=True)
print(out, cols, rows)
