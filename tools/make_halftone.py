"""Build the halftone source texture: R = tone (photo luminance, curved), G = cutout mask. Background is zero in both."""
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGBA").resize((512, 512), Image.LANCZOS)
a = np.asarray(im).astype(np.float32) / 255
lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
m = a[..., 3]
# lift the dark hair and shirt a little so they read as small dots, keep the face open
tone = np.clip((lum - 0.03) / 0.82, 0, 1) ** 0.8
tone = tone * (m > 0.02)
mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
rgb = np.zeros((512, 512, 3), np.uint8)
rgb[..., 0] = (tone * 255).astype(np.uint8)
rgb[..., 1] = np.asarray(mask)
Image.fromarray(rgb, "RGB").save(out, optimize=True)
print(out, "tone mean in mask", tone[m > .5].mean().round(3))
