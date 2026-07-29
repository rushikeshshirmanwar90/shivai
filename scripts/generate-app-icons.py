#!/usr/bin/env python3
"""
Generate every app icon asset from assets/logo.png.

    python3 scripts/generate-app-icons.py

assets/logo.png is a wide banner (emblem + "SHIVAI construction" wordmark) on a
navy panel. A launcher icon is a small square, so the wordmark is unreadable at
that size — we use only the emblem and drop the text. The script finds the
emblem automatically: it locates the navy panel, then splits the content at the
white divider bar that separates the emblem from the wordmark.

Outputs (all overwritten in place):
    assets/images/icon.png                     1024x1024 RGB   iOS + main icon
    assets/images/android-icon-foreground.png   512x512  RGBA  adaptive fg
    assets/images/android-icon-background.png   512x512  RGB   adaptive bg
    assets/images/android-icon-monochrome.png   512x512  RGBA  themed icon
    assets/images/favicon.png                    48x48   RGBA  web

Requires Pillow:  pip3 install pillow
"""

import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO = os.path.join(ROOT, "assets", "logo.png")
OUT = os.path.join(ROOT, "assets", "images")

# Brand navy, sampled from the logo panel. Keep app.json's
# android.adaptiveIcon.backgroundColor in sync with this.
NAVY = (0, 7, 54)

# How much of the icon canvas the emblem fills.
# iOS/main icons are shown whole, so the emblem can be large.
ICON_FILL = 0.62
# Android crops the adaptive foreground to a circle/squircle and only the middle
# ~66% is guaranteed visible, so the emblem must stay well inside that.
ADAPTIVE_FILL = 0.52

# Alpha below this reads as panel noise rather than artwork; see keyed().
ALPHA_FLOOR = 0.12


def near(pixel, colour, tolerance):
    return sum(abs(a - b) for a, b in zip(pixel[:3], colour)) <= tolerance


def find_panel(logo):
    """
    Bounding box of the navy panel.

    logo.png has a white margin around the artwork, and white keys as "content"
    just like the emblem does — so the panel has to be isolated first or the
    margin swallows the emblem search.
    """
    px = logo.load()
    w, h = logo.size
    xs = [x for x in range(w) if any(near(px[x, y], NAVY, 60) for y in range(0, h, 4))]
    ys = [y for y in range(h) if any(near(px[x, y], NAVY, 60) for x in range(0, w, 4))]
    if not xs or not ys:
        sys.exit("Could not find the navy panel in logo.png — has the artwork changed?")
    return xs[0], ys[0], xs[-1], ys[-1]


def find_emblem(logo):
    """Return the emblem-only crop, background still navy."""
    px = logo.load()
    px0, py0, px1, py1 = find_panel(logo)
    # Inset so anti-aliasing along the panel edge isn't mistaken for artwork.
    px0, py0, px1, py1 = px0 + 4, py0 + 4, px1 - 4, py1 - 4
    print(f"  navy panel at ({px0}, {py0})-({px1}, {py1})")

    def column_has_content(x):
        return any(not near(px[x, y], NAVY, 45) for y in range(py0, py1, 2))

    xs = [x for x in range(px0, px1 + 1) if column_has_content(x)]
    if not xs:
        sys.exit("No artwork found inside the navy panel.")

    # Walk right from the first content column and stop at the first wide gap of
    # pure navy. That gap is the space before the white divider bar: everything
    # left of it is the emblem, everything right of it is the wordmark.
    content = set(xs)
    start = xs[0]
    end = start
    gap = 0
    for x in range(start, px1 + 1):
        if x in content:
            end = x
            gap = 0
        else:
            gap += 1
            if gap > 20:
                break

    ys = [
        y
        for y in range(py0, py1 + 1)
        if any(not near(px[x, y], NAVY, 45) for x in range(start, end + 1))
    ]
    box = (start, ys[0], end + 1, ys[-1] + 1)
    print(f"  emblem detected at {box} ({box[2] - box[0]}x{box[3] - box[1]})")
    return logo.crop(box)


def keyed(emblem):
    """
    Replace the navy backdrop with transparency.

    The emblem was flattened onto navy, so each pixel is
    observed = colour*alpha + navy*(1-alpha). We estimate alpha from how far the
    pixel sits from navy, then undo the blend so anti-aliased edges don't keep a
    dark navy fringe when placed on a different background.
    """
    src = emblem.convert("RGB")
    out = Image.new("RGBA", src.size, (0, 0, 0, 0))
    sp, op = src.load(), out.load()
    w, h = src.size

    for y in range(h):
        for x in range(w):
            r, g, b = sp[x, y]
            # Distance from navy, normalised per channel against the largest
            # possible excursion, so a bright red and a bright grey both key out.
            ratios = [
                abs(c - n) / max(255 - n, n, 1)
                for c, n in ((r, NAVY[0]), (g, NAVY[1]), (b, NAVY[2]))
            ]
            raw = min(1.0, max(ratios) * 1.5)
            # The navy panel isn't perfectly flat, so it keys out at a low but
            # non-zero alpha. Without a floor that noise survives as a faint
            # rectangle around the emblem — obvious on the themed icon, where
            # the system tints whatever has alpha. Cut below the floor and
            # rescale the rest so soft edges stay soft.
            if raw < ALPHA_FLOOR:
                continue
            alpha = (raw - ALPHA_FLOOR) / (1.0 - ALPHA_FLOOR)
            unblended = tuple(
                max(0, min(255, int(n + (c - n) / alpha)))
                for c, n in ((r, NAVY[0]), (g, NAVY[1]), (b, NAVY[2]))
            )
            op[x, y] = unblended + (int(alpha * 255),)

    return out


def fitted(emblem, canvas, fill):
    """Scale the emblem to `fill` of the canvas and centre it."""
    target = int(canvas * fill)
    w, h = emblem.size
    scale = min(target / w, target / h)
    resized = emblem.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    return resized, ((canvas - resized.width) // 2, (canvas - resized.height) // 2)


def main():
    if not os.path.exists(LOGO):
        sys.exit(f"Missing {LOGO}")

    print(f"Reading {LOGO}")
    logo = Image.open(LOGO).convert("RGB")
    emblem_navy = find_emblem(logo)
    emblem_rgba = keyed(emblem_navy)

    # iOS rejects icons with an alpha channel, so this one is flattened on navy.
    icon = Image.new("RGB", (1024, 1024), NAVY)
    art, pos = fitted(emblem_rgba, 1024, ICON_FILL)
    icon.paste(art, pos, art)
    icon.save(os.path.join(OUT, "icon.png"))
    print("  wrote icon.png (1024x1024, no alpha)")

    foreground = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    art, pos = fitted(emblem_rgba, 512, ADAPTIVE_FILL)
    foreground.paste(art, pos, art)
    foreground.save(os.path.join(OUT, "android-icon-foreground.png"))
    print("  wrote android-icon-foreground.png (512x512, transparent)")

    Image.new("RGB", (512, 512), NAVY).save(os.path.join(OUT, "android-icon-background.png"))
    print("  wrote android-icon-background.png (512x512 solid navy)")

    # Themed icons are tinted by the system, so only the silhouette matters.
    mono = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    solid = Image.new("RGBA", art.size, (255, 255, 255, 255))
    mono.paste(solid, pos, art)
    mono.save(os.path.join(OUT, "android-icon-monochrome.png"))
    print("  wrote android-icon-monochrome.png (512x512 silhouette)")

    favicon = Image.new("RGBA", (48, 48), NAVY + (255,))
    art, pos = fitted(emblem_rgba, 48, ICON_FILL)
    favicon.paste(art, pos, art)
    favicon.save(os.path.join(OUT, "favicon.png"))
    print("  wrote favicon.png (48x48)")

    print("\nDone. Rebuild the app for the new icons to appear (icons are baked in at build time).")


if __name__ == "__main__":
    main()
