#!/usr/bin/env python3
"""
Generate a bright, recognizable app icon for HealingLinh.

Design:
  - Deep indigo-to-violet gradient background
  - 6 golden outer lotus petals + 6 inner rose-gold petals
  - Bright central golden glow + white highlight
  - Thin golden ring
  - 4 sparkle star accents

Output: mobile/assets/icon.png  (1024 × 1024 RGBA)
"""
import math
import os
import shutil

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024
CX = CY = SIZE // 2

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(REPO_ROOT, "mobile", "assets", "icon.png")
BACKUP_PATH = os.path.join(REPO_ROOT, "mobile", "assets", "icon_original.png")


# ── Helpers ───────────────────────────────────────────────────────────────────

def lerp(a: float, b: float, t: float) -> int:
    return round(a + (b - a) * t)


def draw_sparkle(draw: ImageDraw.ImageDraw, cx: int, cy: int,
                 r_outer: int, r_inner: int, color: tuple) -> None:
    """Draw a 4-point star (diamond sparkle)."""
    pts = []
    for i in range(8):
        angle = math.radians(i * 45 - 90)
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
    draw.polygon(pts, fill=color)


def paste_petal(base: Image.Image, cx: int, cy: int,
                pw: int, ph: int, offset: int,
                angle_deg: float, color: tuple) -> None:
    """
    Draw one lotus petal as a rotated ellipse pasted at the given angle.

    The petal's visual center is `offset` pixels from (cx, cy)
    along the direction given by `angle_deg` (0° = up, clockwise).
    """
    # Canvas big enough to hold the unrotated ellipse without clipping
    cs = max(pw, ph) * 2 + 40
    half = cs // 2

    p = Image.new("RGBA", (cs, cs), (0, 0, 0, 0))
    pd = ImageDraw.Draw(p)
    pd.ellipse(
        [half - pw // 2, half - ph // 2, half + pw // 2, half + ph // 2],
        fill=color,
    )

    # Rotate the petal about its own centre
    p_rot = p.rotate(-angle_deg, resample=Image.BICUBIC, center=(half, half))

    # Position: offset petal centre from lotus centre
    ar = math.radians(angle_deg)
    px = cx + round(offset * math.sin(ar)) - half
    py = cy - round(offset * math.cos(ar)) - half

    base.paste(p_rot, (px, py), mask=p_rot)


# ── 1. Background: deep indigo → rich violet gradient ─────────────────────────
bg = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
for y in range(SIZE):
    t = y / (SIZE - 1)
    # Top (#1A0A38) → Bottom (#3C1270)
    r_val = lerp(26, 60, t)
    g_val = lerp(10, 18, t)
    b_val = lerp(56, 112, t)
    bg[y, :] = [r_val, g_val, b_val, 255]
img = Image.fromarray(bg, "RGBA")

# ── 2. Tight warm-amber glow at centre only (no edge fog) ────────────────────
# Old wide purple glow made everything look murky. Now a small warm circle
# sits only behind the lotus, adding heat without clouding the background.
glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for radius, alpha in [(280, 22), (180, 45), (100, 65)]:
    gd.ellipse(
        [CX - radius, CY - radius, CX + radius, CY + radius],
        fill=(160, 90, 30, alpha),   # warm amber, not purple
    )
glow = glow.filter(ImageFilter.GaussianBlur(55))
img = Image.alpha_composite(img, glow)

# ── 3. Outer golden lotus petals (6 petals, every 60°) ────────────────────────
OUTER_W, OUTER_H, OUTER_OFF = 135, 300, 115
# Alpha=255 everywhere — fully opaque so the dark background cannot bleed
# through and turn the gold brownish. Warm amber-gold (#FFB020 territory)
# rather than lemon-yellow — reads as "gold" not "yellow".
outer_colors = [
    (255, 178, 22, 255),
    (252, 170, 14, 255),
    (255, 183, 28, 255),
    (250, 174, 18, 255),
    (252, 172, 16, 255),
    (255, 180, 24, 255),
]
# Shadow pass first: slightly larger dark petal creates a thin separation edge
for i in range(6):
    paste_petal(img, CX, CY, OUTER_W + 10, OUTER_H + 10, OUTER_OFF, i * 60,
                (10, 4, 22, 180))
# Bright gold petals on top
for i in range(6):
    paste_petal(img, CX, CY, OUTER_W, OUTER_H, OUTER_OFF, i * 60, outer_colors[i])

# ── 4. Inner rose petals (6 petals, offset 30° from outer) ───────────────────
INNER_W, INNER_H, INNER_OFF = 90, 190, 70
# Vivid rose — fully opaque. Deeper magenta creates crisp contrast against
# the amber-gold outer petals — two complementary warm colours.
inner_colors = [
    (230, 55, 130, 255),
    (225, 48, 122, 255),
    (232, 58, 132, 255),
    (228, 52, 126, 255),
    (228, 54, 128, 255),
    (226, 50, 124, 255),
]
# Shadow pass
for i in range(6):
    paste_petal(img, CX, CY, INNER_W + 8, INNER_H + 8, INNER_OFF, i * 60 + 30,
                (10, 4, 22, 160))
# Vivid rose petals
for i in range(6):
    paste_petal(img, CX, CY, INNER_W, INNER_H, INNER_OFF, i * 60 + 30, inner_colors[i])

# ── 5. Bright golden centre ──────────────────────────────────────────────────
draw = ImageDraw.Draw(img)
# Tight glow layers — kept small so they don't wash out the inner petals
for r_px, alpha in [(72, 80), (52, 145), (34, 210), (20, 240)]:
    draw.ellipse(
        [CX - r_px, CY - r_px, CX + r_px, CY + r_px],
        fill=(255, 235, 100, alpha),
    )
# Crisp warm-white highlight
draw.ellipse([CX - 18, CY - 18, CX + 18, CY + 18], fill=(255, 255, 210, 255))
draw.ellipse([CX - 10, CY - 10, CX + 10, CY + 10], fill=(255, 255, 255, 255))

# ── 6. Golden orbital ring ─────────────────────────────────────────────────────
RING_R = 418
draw.ellipse(
    [CX - RING_R - 5, CY - RING_R - 5, CX + RING_R + 5, CY + RING_R + 5],
    outline=(180, 138, 45, 100), width=4,
)
draw.ellipse(
    [CX - RING_R, CY - RING_R, CX + RING_R, CY + RING_R],
    outline=(218, 175, 70, 210), width=7,
)
draw.ellipse(
    [CX - RING_R + 5, CY - RING_R + 5, CX + RING_R - 5, CY + RING_R - 5],
    outline=(240, 200, 100, 90), width=3,
)

# ── 7. Sparkle accents ── placed between petals at ~310–340 px from centre ────
# Petals are at 0°,60°,120°… so place sparkles at 45°,135°,225°,315° (between them)
_sq2 = math.sqrt(2) / 2
sparkle_positions = [
    (CX + round(325 * _sq2), CY - round(325 * _sq2)),   # 45° (NE)
    (CX - round(318 * _sq2), CY - round(318 * _sq2)),   # 135° (NW)
    (CX + round(320 * _sq2), CY + round(320 * _sq2)),   # 315° (SE)
    (CX - round(322 * _sq2), CY + round(322 * _sq2)),   # 225° (SW)
]
for sx, sy in sparkle_positions:
    # Outer glow dot
    draw.ellipse([sx - 26, sy - 26, sx + 26, sy + 26], fill=(255, 215, 100, 55))
    # Sparkle diamond
    draw_sparkle(draw, sx, sy, 24, 8, (255, 230, 140, 220))
    # Bright centre
    draw_sparkle(draw, sx, sy, 11, 4, (255, 252, 200, 255))

# ── 8. Save ────────────────────────────────────────────────────────────────────
if os.path.exists(OUT_PATH) and not os.path.exists(BACKUP_PATH):
    shutil.copy2(OUT_PATH, BACKUP_PATH)
    print(f"Original backed up → {BACKUP_PATH}")

img.convert("RGBA").save(OUT_PATH)
print(f"✓ New icon saved → {OUT_PATH}  ({img.size[0]}×{img.size[1]})")
