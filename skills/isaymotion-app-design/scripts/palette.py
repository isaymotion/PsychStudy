"""Generate the Companion-family color tokens for a new app from one hue.

Every isaymotion app keeps the same token NAMES and the same lightness
structure (dark chrome, warm paper, white cards, muted rules, a warmer
accent 35 degrees round the wheel) so screens feel identical, while the
hue gives each app its own identity. The numbers below are fitted to the
DSMVapp (hue 350) and Stahl (hue 155) values in references/design-tokens.md.

Usage from code:  light, dark, meta = tokens_for_hue(185)
CLI:              python scripts/palette.py 185   (prints the CSS blocks)
"""
import colorsys, sys

# Hues already used by live apps — new apps should stay clear of these.
TAKEN = {
    "DSM-5-TR (maroon)": 350, "Stahl (green)": 155, "Kaplan (indigo)": 235,
    "MSE Trainer (plum)": 325, "Shea (forest)": 150, "Usap Tayo (navy)": 222,
}
NAMED = {"teal": 185, "coral": 12, "violet": 268, "amber": 38, "slate": 208,
         "rose": 340, "olive": 95, "cobalt": 215, "plum": 300, "sea": 170}


def hsl(h, s, l):
    h = (h % 360) / 360.0
    r, g, b = colorsys.hls_to_rgb(h, l / 100.0, s / 100.0)
    return "#%02X%02X%02X" % (round(r * 255), round(g * 255), round(b * 255))


def tokens_for_hue(h):
    a = h + 35  # accent sits a little warmer than the chrome, as in DSM (maroon→orange)
    light = {
        "night": hsl(h, 60, 27), "night-deep": hsl(h, 65, 18),
        "night-ink": hsl(h, 60, 96), "night-ink-2": hsl(h, 45, 85), "leaf-ink": hsl(a, 55, 42),
        "paper": hsl(h, 45, 97), "surface": "#FFFFFF", "tint": hsl(h, 45, 93), "side": hsl(h, 40, 95),
        "ink": hsl(h, 35, 12), "ink-2": hsl(h, 20, 30), "ink-3": hsl(h, 12, 42), "rule": hsl(h, 35, 87),
        "accent": hsl(a, 72, 40), "accent-ink": "#FFFFFF",
        "good": "#2E7D4F", "bad": "#C8364B", "focus": "#2B6CB0", "mark": "#FFE3B8", "upd-bg": "#FFF3DE",
        "hero-a": hsl(h, 55, 92), "hero-b": hsl(a, 60, 92), "hero-c": hsl(a + 20, 70, 95),
        "petal-a": hsl(a, 70, 96), "petal-b": hsl(h, 60, 85),
    }
    dark = {
        "night": hsl(h, 40, 9), "night-deep": hsl(h, 45, 6),
        "night-ink": hsl(h, 30, 94), "night-ink-2": hsl(h, 20, 80), "leaf-ink": hsl(a, 60, 55),
        "paper": hsl(h, 35, 7), "surface": hsl(h, 30, 11), "tint": hsl(h, 30, 14), "side": hsl(h, 35, 8),
        "ink": hsl(h, 30, 93), "ink-2": hsl(h, 18, 78), "ink-3": hsl(h, 12, 62), "rule": hsl(h, 30, 19),
        "accent": hsl(a, 80, 58), "accent-ink": hsl(a, 70, 10),
        "good": "#6FD39A", "bad": "#FF7F8E", "focus": "#8EC2FF", "mark": "#5A3A14", "upd-bg": "#2A1E10",
        "hero-a": hsl(h, 45, 13), "hero-b": hsl(a, 50, 12), "hero-c": hsl(a + 20, 40, 10),
        "petal-a": hsl(h, 25, 80), "petal-b": hsl(h, 30, 60),
    }
    meta = {"THEME_COLOR_LIGHT": light["night"], "THEME_COLOR_DARK": dark["night"],
            "THEME_COLOR_LIGHT_BG": light["paper"]}
    return light, dark, meta


def css_block(d):
    return "".join("--%s:%s;" % (k, v) for k, v in d.items())


def nearest_taken(h):
    best = min(TAKEN.items(), key=lambda kv: min(abs(kv[1] - h), 360 - abs(kv[1] - h)))
    dist = min(abs(best[1] - h), 360 - abs(best[1] - h))
    return best[0], dist


if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else "185"
    h = NAMED.get(arg, None)
    h = int(arg) if h is None else h
    L, D, M = tokens_for_hue(h)
    print(":root{" + css_block(L) + "}")
    print(':root[data-theme="dark"]{' + css_block(D) + "}")
    print("/* theme-color light %(THEME_COLOR_LIGHT)s dark %(THEME_COLOR_DARK)s */" % M)
    name, dist = nearest_taken(h)
    if dist < 15:
        print("/* WARNING: within %d° of %s — pick another hue so the apps stay distinguishable */" % (dist, name))
