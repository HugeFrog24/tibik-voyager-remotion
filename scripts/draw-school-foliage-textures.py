"""Project-authored deterministic leaf/bark maps; no third-party imagery."""

import math
from pathlib import Path

from PIL import Image, ImageDraw

out = (
    Path(__file__).resolve().parents[1]
    / "public/neighborhood/halle-oebisfelder/foliage"
)
out.mkdir(parents=True, exist_ok=True)
scale = 3
for variant in range(3):
    size = 256
    mask = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(mask)
    points = []
    for side in (-1, 1):
        rows = range(100) if side == -1 else reversed(range(100))
        for i in rows:
            t = i / 99
            width = (math.sin(math.pi * t) ** (0.72 + variant * 0.12)) * (
                0.30 - variant * 0.025
            )
            width *= 1 + (0.045 if variant != 1 else 0.13) * math.sin(
                t * math.pi * (30 if variant != 1 else 12)
            )
            points.append(
                ((0.5 + side * width) * size * scale, (0.08 + t * 0.84) * size * scale)
            )
    draw.polygon(points, fill=255)
    draw.line(
        [
            (0.5 * size * scale, 0.90 * size * scale),
            (0.5 * size * scale, 0.99 * size * scale),
        ],
        fill=255,
        width=3 * scale,
    )
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)
    image = Image.new("RGBA", (size, size))
    for y in range(size):
        for x in range(size):
            vein = abs(x - size * 0.5) < 1.2
            noise = math.sin(x * 12.98 + y * 78.23) * 43758.5453
            noise = noise - math.floor(noise)
            shading = (
                155
                + 30 * math.sin(math.pi * x / size)
                + noise * 20
                + (12 if vein else 0)
            )
            image.putpixel(
                (x, y),
                (
                    int(shading),
                    int(shading + 5),
                    int(shading - 10),
                    mask.getpixel((x, y)),
                ),
            )
    veins = ImageDraw.Draw(image)
    for row in range(7):
        y = 60 + row * 23
        for side in (-1, 1):
            veins.line(
                [(128, y + 13), (128 + side * (45 - row * 3), y - 13)],
                fill=(172, 181, 143, 225),
                width=1,
            )
    image.putalpha(mask)
    image.save(out / f"leaf-{variant}.png", optimize=True)

bark = Image.new("RGB", (256, 512))
for y in range(512):
    for x in range(256):
        fissure = max(0, math.cos(x * 0.28 + math.sin(y * 0.025) * 1.5)) ** 12
        grain = math.sin(x * 3.1 + y * 0.31) * 7 + math.sin(x * 0.71 + y * 0.013) * 10
        v = int(143 + grain - fissure * 65)
        bark.putpixel((x, y), (v + 8, v + 3, v - 8))
bark.save(out / "bark.png", optimize=True)
print("Drew three alpha-cut leaf maps and bark.png from project formulas")
