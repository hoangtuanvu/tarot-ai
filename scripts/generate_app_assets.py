#!/usr/bin/env python3
"""
Generate HealingLinh mobile app assets from source icon design.

Source:  mobile/assets/z7836307590577_5b1c185188bcfbe78dfe7b9f5094726e.jpg
Outputs:
  mobile/assets/icon.png          — 1024×1024 RGB PNG, no alpha  (App Store)
  mobile/assets/splash.png        — 1242×2736 PNG splash screen
  mobile/assets/adaptive-icon.png — 1024×1024 for Android adaptive icon foreground

Usage (from repo root):
  source .venv/bin/activate
  python scripts/generate_app_assets.py

Validation (after running):
  sips -g pixelWidth -g pixelHeight -g hasAlpha mobile/assets/icon.png
  # hasAlpha must be: NO
"""
from __future__ import annotations

import os
import shutil
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# ── Paths ─────────────────────────────────────────────────────────────────────
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(REPO_ROOT, "mobile", "assets")
SOURCE = os.path.join(
    ASSETS, "z7836307590577_5b1c185188bcfbe78dfe7b9f5094726e.jpg"
)

# ── Sizes ─────────────────────────────────────────────────────────────────────
ICON_SIZE = 1024          # App Store requires 1024×1024
SPLASH_W  = 1242          # covers all iPhone widths
SPLASH_H  = 2736          # covers iPhone 15 Pro Max (2796 px) — Expo scales/crops

# ── Brand colours (sampled from source, kept as constants for reproducibility) ─
_BG_TOP = (28, 55, 70)    # dark teal-blue  (top of source gradient)
_BG_BOT = (59, 95, 82)    # muted sage-green (bottom of source gradient)
_CREAM  = (245, 237, 216) # warm cream  matching the moon
_LIGHT  = (175, 205, 185) # soft sage-green for secondary text


# ── Helpers ───────────────────────────────────────────────────────────────────

def _gradient(width: int, height: int,
               top: tuple[int, int, int],
               bot: tuple[int, int, int]) -> Image.Image:
    """Vertical linear gradient, RGB."""
    arr = np.zeros((height, width, 3), dtype=np.uint8)
    for y in range(height):
        t = y / max(height - 1, 1)
        arr[y] = [round(top[i] + (bot[i] - top[i]) * t) for i in range(3)]
    return Image.fromarray(arr, "RGB")


def _sample_bg(img: Image.Image) -> tuple[tuple, tuple]:
    """
    Sample background gradient colours from the edges of the resized source.
    Uses four sample points away from the main design to avoid the moon/glow.
    """
    w, h = img.size
    # Top-right corner area (above the sparkle star, in dark sky)
    top1 = img.getpixel((int(w * 0.88), int(h * 0.06)))
    top2 = img.getpixel((int(w * 0.75), int(h * 0.04)))
    # Bottom edge (below water reflections, in sage-green zone)
    bot1 = img.getpixel((int(w * 0.50), int(h * 0.94)))
    bot2 = img.getpixel((int(w * 0.25), int(h * 0.96)))

    top_avg = tuple(round((top1[i] + top2[i]) / 2) for i in range(3))
    bot_avg = tuple(round((bot1[i] + bot2[i]) / 2) for i in range(3))
    return top_avg, bot_avg  # type: ignore[return-value]


def _rounded_mask(size: int, radius: int) -> Image.Image:
    """White-inside rounded rectangle mask (for compositing)."""
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1],
                                         radius=radius, fill=255)
    return m


def _clean_corners(logo: Image.Image,
                   top_bg: tuple, bot_bg: tuple,
                   radius_frac: float = 0.225,
                   border_frac: float = 0.016) -> Image.Image:
    """
    Replace the white rounded-corner areas of the JPEG mockup with a smooth
    gradient that matches the surrounding background.

    The source JPEG is an iOS app-icon mockup that has:
      • The actual design inside a rounded rectangle.
      • A thin white "shadow/border" ring along the rounded-rect boundary.
      • White (or light) corners outside the rounded rectangle.

    We mask the logo with a slightly *inset* rounded rectangle so the gradient
    fills both the outer corners AND the white border ring, leaving only the
    clean interior design visible.
    """
    sz     = logo.size[0]
    inset  = int(sz * border_frac)          # pixels to skip inward from the border
    r      = int((sz - 2 * inset) * radius_frac)

    bg   = _gradient(sz, sz, top_bg, bot_bg)
    mask = Image.new("L", (sz, sz), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [inset, inset, sz - 1 - inset, sz - 1 - inset],
        radius=r, fill=255,
    )
    return Image.composite(logo, bg, mask)  # logo inside inset mask, bg everywhere else


def _font(paths: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    """Try each path; fall back to built-in if none found."""
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


_SERIF_PATHS = [
    "/System/Library/Fonts/Supplemental/Georgia.ttf",
    "/System/Library/Fonts/Georgia.ttf",
    "/Library/Fonts/Georgia.ttf",
]
_SANS_PATHS = [
    "/System/Library/Fonts/HelveticaNeue.ttc",
    "/System/Library/Fonts/Helvetica.ttc",
    "/System/Library/Fonts/SFNSText.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Arial.ttf",
]


def _backup(path: str) -> None:
    if os.path.exists(path):
        shutil.copy2(path, path + ".bak")


# ── Asset generators ──────────────────────────────────────────────────────────

def generate_icon() -> None:
    """
    icon.png — 1024×1024 RGB PNG, no alpha.

    Process:
      1. Resize source JPEG to 1024×1024.
      2. Sample actual gradient colours from the edges.
      3. Fill the white rounded-corner areas (JPEG mockup artefact) with the
         matching gradient so the square looks seamless.
      4. Save as RGB PNG (no alpha channel — App Store requirement).
    """
    src = Image.open(SOURCE).convert("RGB")
    icon = src.resize((ICON_SIZE, ICON_SIZE), Image.LANCZOS)

    top_bg, bot_bg = _sample_bg(icon)
    print(f"  Sampled colours — top: {top_bg}  bot: {bot_bg}")

    # Replace white corners with gradient fill
    icon_clean = _clean_corners(icon, top_bg, bot_bg)

    out = os.path.join(ASSETS, "icon.png")
    _backup(out)
    icon_clean.save(out, "PNG", optimize=True)

    # ── Validate ──
    v = Image.open(out)
    assert v.size == (ICON_SIZE, ICON_SIZE), f"Wrong size: {v.size}"
    assert v.mode == "RGB", f"Has alpha channel: mode={v.mode}"
    print(f"  ✓ icon.png  {v.size}  mode={v.mode}  (no alpha)")


def generate_splash() -> None:
    """
    splash.png — 1242×2736 RGB PNG.

    Layout:
      • Full-screen vertical gradient matching the icon's colour scheme.
      • Centred app icon (~60 % of width) at golden-ratio position (~30 % from top).
      • "HealingLinh" title in Georgia serif below the icon.
      • English + Vietnamese taglines in a lighter sans-serif.
      • Subtle horizontal rule before the bottom tagline pair.
    """
    src = Image.open(SOURCE).convert("RGB")
    src_1k = src.resize((ICON_SIZE, ICON_SIZE), Image.LANCZOS)
    top_bg, bot_bg = _sample_bg(src_1k)

    # Full splash background
    bg = _gradient(SPLASH_W, SPLASH_H, top_bg, bot_bg)
    draw = ImageDraw.Draw(bg)

    # ── Icon on splash ────────────────────────────────────────────────────────
    logo_sz = int(SPLASH_W * 0.58)   # 58 % of width ≈ 720 px
    logo    = src.resize((logo_sz, logo_sz), Image.LANCZOS)

    # gradient patch for the logo area so corners blend into background
    lx = (SPLASH_W - logo_sz) // 2
    ly = int(SPLASH_H * 0.18)

    # interpolate bg colours at the logo's vertical position
    t_top = ly / SPLASH_H
    t_bot = (ly + logo_sz) / SPLASH_H
    logo_top = tuple(round(top_bg[i] + (bot_bg[i] - top_bg[i]) * t_top) for i in range(3))
    logo_bot = tuple(round(top_bg[i] + (bot_bg[i] - top_bg[i]) * t_bot) for i in range(3))

    logo_clean = _clean_corners(logo, logo_top, logo_bot)  # type: ignore[arg-type]
    bg.paste(logo_clean, (lx, ly))

    # ── Typography ────────────────────────────────────────────────────────────
    font_title = _font(_SERIF_PATHS, 108)
    font_tag   = _font(_SANS_PATHS, 44)
    font_sub   = _font(_SANS_PATHS, 38)

    ty = ly + logo_sz + 52

    # Title
    draw.text((SPLASH_W // 2, ty), "HealingLinh",
              font=font_title, fill=_CREAM, anchor="mt")

    # Hairline divider
    div_y = ty + 135
    draw.line([(SPLASH_W // 2 - 180, div_y), (SPLASH_W // 2 + 180, div_y)],
              fill=(*_LIGHT, 120), width=1)  # type: ignore[arg-type]

    # English tagline
    draw.text((SPLASH_W // 2, div_y + 18),
              "Heal Your Mind  ·  Love Yourself  ·  Live Your Light",
              font=font_tag, fill=_LIGHT, anchor="mt")

    # Vietnamese tagline
    draw.text((SPLASH_W // 2, div_y + 76),
              "Chữa Lành Tâm Trí  ·  Yêu Thương Bản Thân  ·  Sống Trong Ánh Sáng",
              font=font_sub, fill=_LIGHT, anchor="mt")

    # ── Save ──────────────────────────────────────────────────────────────────
    out = os.path.join(ASSETS, "splash.png")
    _backup(out)
    bg.save(out, "PNG", optimize=True)

    v = Image.open(out)
    assert v.size == (SPLASH_W, SPLASH_H), f"Wrong size: {v.size}"
    assert v.mode == "RGB", f"Unexpected mode: {v.mode}"
    print(f"  ✓ splash.png  {v.size}  mode={v.mode}")


def generate_adaptive_icon() -> None:
    """
    adaptive-icon.png — 1024×1024 RGB PNG for Android adaptive icon foreground.

    Android adaptive icons use a 108dp canvas with a 72dp safe zone (≈ 66.7 %).
    We scale the design to 72 % of the canvas, centred, so it always stays within
    the safe zone regardless of the device's masking shape.
    """
    src    = Image.open(SOURCE).convert("RGB")
    src_1k = src.resize((ICON_SIZE, ICON_SIZE), Image.LANCZOS)
    top_bg, bot_bg = _sample_bg(src_1k)

    # Full-canvas gradient background
    bg = _gradient(ICON_SIZE, ICON_SIZE, top_bg, bot_bg)

    # Design scaled to ~72 % of canvas (safe-zone)
    inner = int(ICON_SIZE * 0.72)
    logo  = src.resize((inner, inner), Image.LANCZOS)

    t_top = (ICON_SIZE - inner) / 2 / ICON_SIZE
    t_bot = ((ICON_SIZE - inner) / 2 + inner) / ICON_SIZE
    logo_top = tuple(round(top_bg[i] + (bot_bg[i] - top_bg[i]) * t_top) for i in range(3))
    logo_bot = tuple(round(top_bg[i] + (bot_bg[i] - top_bg[i]) * t_bot) for i in range(3))

    logo_clean = _clean_corners(logo, logo_top, logo_bot)  # type: ignore[arg-type]

    ox = (ICON_SIZE - inner) // 2
    oy = (ICON_SIZE - inner) // 2
    bg.paste(logo_clean, (ox, oy))

    out = os.path.join(ASSETS, "adaptive-icon.png")
    _backup(out)
    bg.save(out, "PNG", optimize=True)

    v = Image.open(out)
    assert v.size == (ICON_SIZE, ICON_SIZE)
    assert v.mode == "RGB"
    print(f"  ✓ adaptive-icon.png  {v.size}  mode={v.mode}")


# ── Main ──────────────────────────────────────────────────────────────────────

def main() -> None:
    if not os.path.exists(SOURCE):
        print(f"ERROR: Source file not found:\n  {SOURCE}", file=sys.stderr)
        sys.exit(1)

    src_info = Image.open(SOURCE)
    print(f"Source: {os.path.basename(SOURCE)}  {src_info.size}  mode={src_info.mode}")
    print()

    print("Generating icon.png …")
    generate_icon()

    print("Generating splash.png …")
    generate_splash()

    print("Generating adaptive-icon.png …")
    generate_adaptive_icon()

    print()
    print("All assets written to:", ASSETS)
    print()
    print("Validate with sips (hasAlpha must be NO for icon.png):")
    print(f"  sips -g pixelWidth -g pixelHeight -g hasAlpha {os.path.join(ASSETS, 'icon.png')}")


if __name__ == "__main__":
    main()
