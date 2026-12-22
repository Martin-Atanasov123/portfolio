"""Prints the project screenshots into the blank frames of the office photo.

Run from the repo root after changing a screenshot:  python scripts/hang-pictures.py
Needs Pillow and numpy. Writes public/office.webp.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
K = 1
OUT_WIDTH = 2560
# Paper openings in scripts/office-blank.webp: left, top, right, bottom
FRAMES = {
    "uniput": (793, 522, 1047, 682),
    "nowdrop": (1196, 497, 1499, 682),
    "belot": (1650, 520, 1915, 681),
    "deskhub": (796, 795, 1058, 963),
    "edgestage": (1648, 795, 1913, 963),
}


def cover(img, w, h):
    k = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * k + 0.5), round(img.height * k + 0.5)), Image.LANCZOS)
    x = (img.width - w) // 2
    return img.crop((x, 0, x + w, h))


blank = Image.open(ROOT / "scripts/office-blank.webp").convert("RGB")
photo = np.asarray(blank.resize((blank.width * K, blank.height * K), Image.LANCZOS)).astype(float) / 255
rng = np.random.default_rng(7)

for name, box in FRAMES.items():
    x0, y0, x1, y1 = (v * K for v in box)
    w, h = x1 - x0, y1 - y0
    paper = photo[y0:y1, x0:x1].copy()
    shot = cover(Image.open(ROOT / f"public/projects/{name}.webp").convert("RGB"), w, h)
    ink = np.asarray(shot.filter(ImageFilter.GaussianBlur(0.9))).astype(float) / 255

    # Printed ink never reaches pure black or full saturation
    grey = ink.mean(-1, keepdims=True)
    ink = 0.055 + 0.9 * (grey + (ink - grey) * 0.86)
    # The photographed paper carries the spotlight and the reflections
    printed = ink * paper * 1.02
    floor = np.percentile(paper, 12, axis=(0, 1))
    printed += np.clip(paper - floor, 0, None) * 0.34 + 0.012
    printed += rng.normal(0, 0.011, (h, w, 1))

    # The mat is thick: it drops a shadow on the top and left of the print
    yy, xx = np.mgrid[0:h, 0:w]
    printed *= (1 - 0.5 * np.exp(-yy / 5.0) - 0.3 * np.exp(-xx / 4.0))[..., None].clip(0.3, 1)
    photo[y0:y1, x0:x1] = printed

out = Image.fromarray((photo.clip(0, 1) * 255).astype("uint8"))
out = out.resize((OUT_WIDTH, round(OUT_WIDTH * blank.height / blank.width)), Image.LANCZOS)
out.save(ROOT / "public/office.webp", quality=84, method=6)
print("public/office.webp", out.size)
