#!/usr/bin/env python3
"""Produce the standard isaymotion icon set from one source image (SVG or PNG).

Usage:
  python scripts/make_icons.py icon.svg --out ./my-app [--bg "#0f6e8c"]

Writes into --out:
  icon.svg (copied if source is SVG), favicon.ico, favicon-32.png,
  apple-touch-icon.png (180), icon-192.png, icon-512.png, icon-maskable-512.png
The maskable icon pads the artwork to 80% inside a solid --bg square so Android
launchers can crop it to any shape.

Needs: pip install pillow cairosvg   (cairosvg only for SVG sources)
"""
import argparse, pathlib, shutil, sys

try:
    from PIL import Image
except ImportError:
    sys.exit("pip install pillow  (and cairosvg for SVG sources)")


def load(src: pathlib.Path, size: int) -> Image.Image:
    if src.suffix.lower() == ".svg":
        try:
            import cairosvg
        except ImportError:
            sys.exit("pip install cairosvg to rasterise SVG sources")
        import io
        png = cairosvg.svg2png(url=str(src), output_width=size, output_height=size)
        return Image.open(io.BytesIO(png)).convert("RGBA")
    im = Image.open(src).convert("RGBA")
    return im.resize((size, size), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("source")
    ap.add_argument("--out", required=True)
    ap.add_argument("--bg", default="#0f6e8c", help="Background for the maskable icon")
    a = ap.parse_args()
    src = pathlib.Path(a.source)
    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    if src.suffix.lower() == ".svg" and src.resolve() != (out / "icon.svg").resolve():
        shutil.copy2(src, out / "icon.svg")

    for name, size in [("favicon-32.png", 32), ("favicon-64.png", 64), ("apple-touch-icon.png", 180),
                       ("icon-192.png", 192), ("icon-512.png", 512)]:
        load(src, size).save(out / name)

    # maskable: solid bg, artwork at 80% in the safe zone
    big = Image.new("RGBA", (512, 512), a.bg)
    art = load(src, 410)
    big.paste(art, ((512 - 410) // 2, (512 - 410) // 2), art)
    big.save(out / "icon-maskable-512.png")

    load(src, 64).save(out / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

    print("Icons written to", out.resolve())
    print("Head/manifest links in the starter already match these names.")


if __name__ == "__main__":
    main()
