#!/usr/bin/env python3
"""
Generate 3 additional HealingLinh icon variants + a comparison grid.

Variants:
  v1  (already icon.png)   — Golden Lotus on Deep Indigo (existing)
  v2  icon_v2_moon.png     — Moonlit Oracle: navy + golden crescent moon + stars
  v3  icon_v3_flame.png    — Sacred Flame: burgundy + bright flame/teardrop in gold
  v4  icon_v4_crystal.png  — Mystic Crystal: deep teal + silver-white 6-point mandala
  grid  icon_comparison.png — 4-up 512×512 comparison sheet

Usage:
  cd /path/to/repo
  source .venv/bin/activate
  python scripts/generate_icon_variants.py
"""

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024
CX = CY = SIZE // 2
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(REPO_ROOT, "mobile", "assets")


# ── Shared helpers ─────────────────────────────────────────────────────────────

def lerp(a: float, b: float, t: float) -> int:
    return round(a + (b - a) * t)


def v_gradient(top_rgb: tuple, bot_rgb: tuple) -> Image.Image:
    """Create a vertical gradient background."""
    arr = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    for y in range(SIZE):
        t = y / (SIZE - 1)
        arr[y, :] = [
            lerp(top_rgb[0], bot_rgb[0], t),
            lerp(top_rgb[1], bot_rgb[1], t),
            lerp(top_rgb[2], bot_rgb[2], t),
            255,
        ]
    return Image.fromarray(arr, "RGBA")


def radial_glow(color_rgb: tuple, radii_alphas: list[tuple],
                blur: int = 90) -> Image.Image:
    """Soft radial glow layer, blurred."""
    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for r, a in radii_alphas:
        d.ellipse([CX - r, CY - r, CX + r, CY + r], fill=(*color_rgb, a))
    return layer.filter(ImageFilter.GaussianBlur(blur))


def sparkle(draw: ImageDraw.ImageDraw, cx: int, cy: int,
            r_outer: int, r_inner: int, color: tuple) -> None:
    """4-point diamond sparkle."""
    pts = []
    for i in range(8):
        ang = math.radians(i * 45 - 90)
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    draw.polygon(pts, fill=color)


def paste_petal(base: Image.Image, cx: int, cy: int,
                pw: int, ph: int, offset: int,
                angle_deg: float, color: tuple) -> None:
    cs = max(pw, ph) * 2 + 40
    half = cs // 2
    p = Image.new("RGBA", (cs, cs), (0, 0, 0, 0))
    pd = ImageDraw.Draw(p)
    pd.ellipse([half - pw // 2, half - ph // 2,
                half + pw // 2, half + ph // 2], fill=color)
    p_rot = p.rotate(-angle_deg, resample=Image.BICUBIC, center=(half, half))
    ar = math.radians(angle_deg)
    px = cx + round(offset * math.sin(ar)) - half
    py = cy - round(offset * math.cos(ar)) - half
    base.paste(p_rot, (px, py), mask=p_rot)


# ══════════════════════════════════════════════════════════════════════════════
# VARIANT 2 — Moonlit Oracle
#   Deep midnight-navy gradient • Large gold crescent moon • Star field
# ══════════════════════════════════════════════════════════════════════════════

def make_v2_moon() -> Image.Image:
    # Background: midnight navy → deep indigo
    img = v_gradient((8, 10, 40), (22, 18, 72))

    # Subtle radial glow behind moon
    glow = radial_glow((90, 130, 240), [(420, 25), (300, 40), (200, 55)], blur=100)
    img = Image.alpha_composite(img, glow)

    # Star field — deterministic positions (not random)
    draw = ImageDraw.Draw(img)
    star_seed = [
        (200, 160), (700, 120), (880, 300), (140, 600), (750, 780),
        (900, 650), (300, 900), (820, 200), (100, 380), (650, 920),
        (450, 80),  (950, 480), (380, 700), (580, 200), (200, 480),
        (860, 840), (480, 950), (120, 820), (720, 380), (320, 200),
    ]
    for sx, sy in star_seed:
        r = ((sx * 7 + sy * 3) % 3) + 1      # 1-3 px
        a = 140 + ((sx + sy) % 100)
        draw.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(220, 230, 255, a))

    # ── Crescent moon ──────────────────────────────────────────────────────
    MOON_R = 300       # outer circle radius
    HOLE_R = 255       # inner (cutout) circle radius
    HOLE_OFFSET = 90   # shift the hole left/down to create crescent

    # 1) Draw full golden circle on a temp layer
    moon_layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    md = ImageDraw.Draw(moon_layer)

    # Golden fill with gradient-like inner glow
    for r_px in range(MOON_R, 0, -4):
        t = 1 - r_px / MOON_R
        rc = lerp(200, 255, t)
        gc = lerp(155, 225, t)
        bc = lerp(40, 110, t)
        md.ellipse([CX - r_px, CY - r_px, CX + r_px, CY + r_px],
                   fill=(rc, gc, bc, 255))

    # 2) Cut the hole using a mask (background-coloured disc offset)
    hole_layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hole_layer)
    hx = CX - HOLE_OFFSET
    hy = CY + HOLE_OFFSET
    hd.ellipse([hx - HOLE_R, hy - HOLE_R, hx + HOLE_R, hy + HOLE_R],
               fill=(255, 255, 255, 255))
    # Use hole as a mask: erase moon where hole exists
    moon_arr = np.array(moon_layer)
    hole_arr = np.array(hole_layer)
    moon_arr[hole_arr[:, :, 3] > 0] = [0, 0, 0, 0]
    moon_layer = Image.fromarray(moon_arr, "RGBA")

    img = Image.alpha_composite(img, moon_layer)
    draw = ImageDraw.Draw(img)   # refresh after composite

    # Glow rim on the crescent edge
    rim_glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    rg = ImageDraw.Draw(rim_glow)
    rg.ellipse([CX - MOON_R - 18, CY - MOON_R - 18,
                CX + MOON_R + 18, CY + MOON_R + 18],
               outline=(255, 215, 80, 80), width=20)
    rim_glow = rim_glow.filter(ImageFilter.GaussianBlur(14))
    img = Image.alpha_composite(img, rim_glow)
    draw = ImageDraw.Draw(img)

    # ── Decorative stars (large sparkles near crescent) ───────────────────
    big_stars = [
        (CX + 310, CY - 340, 24, 8),
        (CX - 80,  CY - 370, 18, 6),
        (CX + 340, CY + 100, 14, 5),
    ]
    for sx, sy, ro, ri in big_stars:
        draw.ellipse([sx - ro - 6, sy - ro - 6, sx + ro + 6, sy + ro + 6],
                     fill=(255, 230, 100, 50))
        sparkle(draw, sx, sy, ro, ri, (255, 245, 155, 230))
        sparkle(draw, sx, sy, ro // 2, ri // 2, (255, 255, 220, 255))

    return img


# ══════════════════════════════════════════════════════════════════════════════
# VARIANT 3 — Sacred Flame
#   Deep crimson-to-burgundy • Tall bright flame in gold/white • Warm healing
# ══════════════════════════════════════════════════════════════════════════════

def make_v3_flame() -> Image.Image:
    # Background: very dark crimson → deep burgundy
    img = v_gradient((32, 6, 12), (90, 18, 36))

    # Warm ambient glow
    glow = radial_glow((220, 80, 40), [(400, 30), (280, 55), (160, 80)], blur=100)
    img = Image.alpha_composite(img, glow)

    # ── Flame / teardrop shape ─────────────────────────────────────────────
    # Built from concentric layers (outer glow → bright core)
    flame_layers = [
        # (half-width, half-height, y-offset-from-center, color)
        (200, 340, 60,  (255, 160,  50, 140)),  # outer amber
        (160, 290, 50,  (255, 195,  70, 180)),  # mid warm gold
        (120, 235, 38,  (255, 220,  90, 210)),  # inner bright gold
        ( 80, 175, 24,  (255, 240, 130, 235)),  # hot yellow-white
        ( 45, 110, 12,  (255, 255, 200, 250)),  # near white
        ( 22,  60,  4,  (255, 255, 240, 255)),  # white core
    ]
    flame_layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    fd = ImageDraw.Draw(flame_layer)

    for hw, hh, yo, color in flame_layers:
        # Teardrop = ellipse + triangle on top
        ey = CY + yo  # ellipse vertical center (slightly below canvas center)
        # Ellipse (bottom of flame)
        fd.ellipse([CX - hw, ey - hw, CX + hw, ey + hw], fill=color)
        # Triangle tip above (pointing up)
        tip_y = CY - hh - yo
        tri = [(CX, tip_y), (CX - hw, ey), (CX + hw, ey)]
        fd.polygon(tri, fill=color)

    img = Image.alpha_composite(img, flame_layer)
    draw = ImageDraw.Draw(img)

    # ── 3 decorative rings (halos) ─────────────────────────────────────────
    for ring_r, ring_w, ring_alpha in [(330, 5, 160), (370, 3, 100), (410, 2, 60)]:
        draw.ellipse(
            [CX - ring_r, CY - ring_r, CX + ring_r, CY + ring_r],
            outline=(255, 195, 80, ring_alpha), width=ring_w,
        )

    # ── Small flying sparks ────────────────────────────────────────────────
    sparks = [
        (CX - 200, CY - 300), (CX + 220, CY - 280),
        (CX - 260, CY - 80),  (CX + 245, CY - 60),
        (CX - 150, CY - 380), (CX + 165, CY - 360),
    ]
    for i, (sx, sy) in enumerate(sparks):
        r = 8 + (i % 3) * 4
        draw.ellipse([sx - r, sy - r, sx + r, sy + r],
                     fill=(255, 215, 100, 190 - i * 15))

    return img


# ══════════════════════════════════════════════════════════════════════════════
# VARIANT 4 — Mystic Crystal
#   Deep teal-to-emerald • Glowing 6-point crystal mandala • Silver-white
# ══════════════════════════════════════════════════════════════════════════════

def make_v4_crystal() -> Image.Image:
    # Background: very dark teal → deep emerald-teal
    img = v_gradient((4, 24, 28), (8, 56, 58))

    # Soft cyan glow
    glow = radial_glow((40, 200, 200), [(420, 25), (300, 45), (180, 65)], blur=100)
    img = Image.alpha_composite(img, glow)

    # ── 6-pointed star / mandala (two overlapping equilateral triangles) ──
    def tri_pts(cx, cy, r, angle_offset_deg):
        pts = []
        for i in range(3):
            a = math.radians(angle_offset_deg + i * 120)
            pts.append((cx + r * math.sin(a), cy - r * math.cos(a)))
        return pts

    crystal_layers = [
        (320, 50,  (160, 235, 235, 80)),
        (280, 30,  (190, 245, 245, 120)),
        (230, 0,   (200, 250, 255, 160)),
        (185, 30,  (220, 255, 255, 200)),
        (148, 0,   (235, 255, 255, 230)),
        (115, 30,  (245, 255, 255, 250)),
        ( 82, 0,   (255, 255, 255, 255)),
    ]

    star_layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    sd = ImageDraw.Draw(star_layer)

    for r, rot, color in crystal_layers:
        # Down-pointing triangle
        sd.polygon(tri_pts(CX, CY, r, 0 + rot), fill=color)
        # Up-pointing triangle
        sd.polygon(tri_pts(CX, CY, r, 180 + rot), fill=color)

    star_layer = star_layer.filter(ImageFilter.GaussianBlur(3))
    img = Image.alpha_composite(img, star_layer)
    draw = ImageDraw.Draw(img)

    # ── 6 petal accents in the notches of the star ────────────────────────
    for i in range(6):
        angle = i * 60 + 30   # 30° offset = align with star notches
        ar = math.radians(angle)
        px = CX + round(260 * math.sin(ar))
        py = CY - round(260 * math.cos(ar))
        draw.ellipse([px - 22, py - 22, px + 22, py + 22],
                     fill=(160, 230, 240, 160))
        draw.ellipse([px - 10, py - 10, px + 10, py + 10],
                     fill=(210, 250, 255, 220))

    # ── Outer golden ring ─────────────────────────────────────────────────
    RING_R = 418
    draw.ellipse([CX - RING_R - 4, CY - RING_R - 4,
                  CX + RING_R + 4, CY + RING_R + 4],
                 outline=(100, 200, 200, 90), width=3)
    draw.ellipse([CX - RING_R, CY - RING_R,
                  CX + RING_R, CY + RING_R],
                 outline=(150, 240, 240, 200), width=6)

    # ── Corner sparkles ────────────────────────────────────────────────────
    sq2 = math.sqrt(2) / 2
    for sx, sy in [
        (CX + round(320 * sq2), CY - round(320 * sq2)),
        (CX - round(315 * sq2), CY - round(315 * sq2)),
        (CX + round(318 * sq2), CY + round(318 * sq2)),
        (CX - round(322 * sq2), CY + round(322 * sq2)),
    ]:
        draw.ellipse([sx - 18, sy - 18, sx + 18, sy + 18],
                     fill=(160, 245, 245, 60))
        sparkle(draw, sx, sy, 18, 6, (180, 248, 252, 215))
        sparkle(draw, sx, sy,  8, 3, (230, 255, 255, 255))

    # ── Bright white centre ────────────────────────────────────────────────
    for r_px, alpha in [(80, 60), (55, 100), (34, 170), (18, 230)]:
        draw.ellipse([CX - r_px, CY - r_px, CX + r_px, CY + r_px],
                     fill=(220, 255, 255, alpha))
    draw.ellipse([CX - 14, CY - 14, CX + 14, CY + 14], fill=(255, 255, 255, 255))

    return img


# ══════════════════════════════════════════════════════════════════════════════
# COMPARISON GRID
#   4 icons at 512×512, labelled, in a 2×2 grid
# ══════════════════════════════════════════════════════════════════════════════

def make_grid(icons: list[tuple[str, Image.Image]]) -> Image.Image:
    CELL = 512
    COLS = 2
    ROWS = (len(icons) + COLS - 1) // COLS
    PAD = 20
    LABEL_H = 38

    grid_w = COLS * CELL + (COLS + 1) * PAD
    grid_h = ROWS * (CELL + LABEL_H) + (ROWS + 1) * PAD
    grid = Image.new("RGB", (grid_w, grid_h), (18, 14, 32))
    gd = ImageDraw.Draw(grid)

    for idx, (label, icon) in enumerate(icons):
        col = idx % COLS
        row = idx // COLS
        x = PAD + col * (CELL + PAD)
        y = PAD + row * (CELL + LABEL_H + PAD)

        thumb = icon.convert("RGB").resize((CELL, CELL), Image.LANCZOS)
        grid.paste(thumb, (x, y))

        # Label
        lx = x + CELL // 2
        ly = y + CELL + 8
        gd.text((lx, ly), label, fill=(210, 200, 240), anchor="mm")

    return grid


# ══════════════════════════════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════════════════════════════

def main() -> None:
    # Load existing v1 (current icon.png)
    v1_path = os.path.join(ASSETS, "icon.png")
    v1 = Image.open(v1_path).convert("RGBA")

    print("Generating v2 — Moonlit Oracle …")
    v2 = make_v2_moon()
    v2_path = os.path.join(ASSETS, "icon_v2_moon.png")
    v2.save(v2_path)
    print(f"  ✓ {v2_path}")

    print("Generating v3 — Sacred Flame …")
    v3 = make_v3_flame()
    v3_path = os.path.join(ASSETS, "icon_v3_flame.png")
    v3.save(v3_path)
    print(f"  ✓ {v3_path}")

    print("Generating v4 — Mystic Crystal …")
    v4 = make_v4_crystal()
    v4_path = os.path.join(ASSETS, "icon_v4_crystal.png")
    v4.save(v4_path)
    print(f"  ✓ {v4_path}")

    print("Building comparison grid …")
    grid = make_grid([
        ("V1 · Golden Lotus (current)", v1),
        ("V2 · Moonlit Oracle",         v2),
        ("V3 · Sacred Flame",           v3),
        ("V4 · Mystic Crystal",         v4),
    ])
    grid_path = os.path.join(ASSETS, "icon_comparison.png")
    grid.save(grid_path)
    print(f"  ✓ {grid_path}")

    print("\nDone! Open mobile/assets/icon_comparison.png to compare all 4 designs.")
    print("To apply a variant, copy it over icon.png:")
    print("  cp mobile/assets/icon_v2_moon.png   mobile/assets/icon.png")
    print("  cp mobile/assets/icon_v3_flame.png  mobile/assets/icon.png")
    print("  cp mobile/assets/icon_v4_crystal.png mobile/assets/icon.png")


if __name__ == "__main__":
    main()
