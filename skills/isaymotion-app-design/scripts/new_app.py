#!/usr/bin/env python3
"""Scaffold a new isaymotion app from assets/starter/.

Usage:
  python scripts/new_app.py --name "Batch Tickler" --repo BatchTickler --hue teal \
      --tagline "Get to know your co-residents" --out ./BatchTickler [--study] [--version 1.0.0]

--hue is a number 0-360 or a name from scripts/palette.py (teal, coral, violet, amber,
slate, rose, olive, cobalt, plum, sea). It generates the light/dark color tokens with the
same structure as the live apps; the script warns if the hue sits too close to an
existing app's hue.

Fills every {{PLACEHOLDER}} in the starter files and writes them to --out.
"""
import argparse, datetime, pathlib, re, shutil, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import palette  # noqa: E402

STARTER = HERE.parent / "assets" / "starter"
STUDY_DISCLAIMER = ("An independent study aid for psychiatry residents built from {source}. "
                    "Not affiliated with or endorsed by the author or publisher. "
                    "Not a substitute for the source book or for clinical judgment.")
TOOL_DISCLAIMER = ("A tool for the Psychiatry and Public Mental Health Residency Training Program, "
                   "Mariveles Mental Wellness and General Hospital. Everything you enter stays on this device "
                   "unless you export it; nothing is sent to a server.")
TEXT_EXT = {".html", ".css", ".js", ".webmanifest", ".md", ".json", ".txt", ".svg"}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True, help='Full app name, e.g. "Batch Tickler"')
    ap.add_argument("--repo", help='GitHub repo name, e.g. "BatchTickler" (default: name without spaces)')
    ap.add_argument("--short", help="Home-screen short name (default: first word of name)")
    ap.add_argument("--tagline", default="", help='Subtitle under the brand, e.g. "Resident directory"')
    ap.add_argument("--purpose", default="", help="One or two sentences for the home hero")
    ap.add_argument("--hue", default="teal", help="0-360 or a named hue; see scripts/palette.py")
    ap.add_argument("--version", default="1.0.0")
    ap.add_argument("--study", action="store_true", help="Use the study-aid disclaimer")
    ap.add_argument("--source", default="the source book", help="Book name for the study disclaimer")
    ap.add_argument("--out", required=True)
    ap.add_argument("--force", action="store_true", help="Overwrite existing files")
    a = ap.parse_args()

    hue = palette.NAMED.get(a.hue)
    if hue is None:
        try:
            hue = int(a.hue) % 360
        except ValueError:
            sys.exit(f"--hue must be a number or one of: {', '.join(palette.NAMED)}")
    near, dist = palette.nearest_taken(hue)
    if dist < 15:
        print(f"WARNING: hue {hue} is within {dist}° of {near}; consider another so the apps look distinct.",
              file=sys.stderr)
    light, dark, meta = palette.tokens_for_hue(hue)

    today = datetime.date.today()
    repo = a.repo or re.sub(r"\s+", "", a.name)
    repo_slug = slug(repo)
    prefix = "".join(w[0] for w in re.findall(r"[A-Za-z]+", a.name)).lower()[:4] or repo_slug[:4]
    subs = {
        "APP_NAME": a.name,
        "SHORT_NAME": a.short or a.name.split()[0],
        "TAGLINE": a.tagline or a.name,
        "PURPOSE": a.purpose or a.tagline or a.name,
        "VERSION": a.version,
        "DATE": today.isoformat(),
        "MONTH_YEAR": today.strftime("%B %Y"),
        "DISCLAIMER": STUDY_DISCLAIMER.format(source=a.source) if a.study else TOOL_DISCLAIMER,
        "REPO": repo,
        "REPO_SLUG": repo_slug,
        "STORAGE_PREFIX": f"{prefix}:v1:",
        "TOKENS_LIGHT": palette.css_block(light),
        "TOKENS_DARK": palette.css_block(dark),
        **meta,
    }

    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    written, left = [], set()
    for src in sorted(STARTER.rglob("*")):
        if src.is_dir():
            continue
        rel = src.relative_to(STARTER)
        dst = out / rel
        if dst.exists() and not a.force:
            print(f"skip (exists): {dst}", file=sys.stderr)
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        if src.suffix in TEXT_EXT or src.name == ".gitkeep":
            text = src.read_text(encoding="utf-8")
            is_js = src.suffix == ".js" or src.name == "index.html"  # head scripts live in index.html
            for k, v in subs.items():
                val = v.replace("\\", "\\\\").replace("'", "\\'") if is_js and k not in ("TOKENS_LIGHT", "TOKENS_DARK") else v
                text = text.replace("{{" + k + "}}", val)
            left.update(re.findall(r"\{\{([A-Z_]+)\}\}", text))
            dst.write_text(text, encoding="utf-8")
        else:
            shutil.copy2(src, dst)
        written.append(str(rel))

    icon = out / "icons" / "icon.svg"
    if not icon.exists() or a.force:
        icon.parent.mkdir(parents=True, exist_ok=True)
        icon.write_text(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n'
            f'  <rect width="64" height="64" rx="14" fill="{light["night"]}"/>\n'
            '  <!-- Replace this placeholder symbol: one flat shape, stroke 4, inside x 12-52 (see references/icons.md) -->\n'
            f'  <circle cx="32" cy="32" r="14" fill="none" stroke="{light["night-ink"]}" stroke-width="4"/>\n'
            f'  <path d="M32 22v10l7 5" fill="none" stroke="{light["night-ink"]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>\n'
            '</svg>\n', encoding="utf-8")
        written.append("icons/icon.svg (placeholder symbol — redraw)")

    # Offline copy panel: list of files + cache name for js/offline.js (re-run on every publish).
    import subprocess
    subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name("make_offline_list.py")), str(out)], check=False)
    print(f"Created {a.name} in {out.resolve()}  (hue {hue}, storage prefix {subs['STORAGE_PREFIX']})")
    for w in written:
        print("  ", w)
    if left:
        print("UNFILLED placeholders:", ", ".join(sorted(left)), file=sys.stderr)
    print("\nNext: add screens to VIEWS/NAV in js/app.js, fill SEARCH_INDEX, redraw the symbol in icons/icon.svg, "
          f"run scripts/make_icons.py icons/icon.svg --out icons --bg \"{light['night']}\", then scripts/check_design.py.")


if __name__ == "__main__":
    main()
