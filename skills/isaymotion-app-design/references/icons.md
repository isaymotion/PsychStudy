# Icon style guide

Goal: the apps sit next to each other on a resident's home screen and read as one family — same shape language, each one its own colour.

## Rules
- **Shape:** 64×64 viewBox, rounded square `rx="14"` filled with the app's light `--night` colour (the top-bar colour). Nothing else in the background: no gradients, no borders.
- **Symbol:** one flat symbol in `--night-ink` (near-white), stroke 4 round-capped or simple filled shapes, occupying roughly the middle 60% (x 12–52). No text, no detail that disappears at 32 px.
- **Meaning:** the symbol says what the app is for, not what the book cover looks like — a brain outline for MSE, a pill for Stahl, two faces for Batch Tickler, a calendar grid for the duty scheduler, a speech bubble for Usap Tayo.
- **Maskable:** `make_icons.py` pads the same artwork into the safe zone on a solid `--night` square, so the symbol must not touch the edges in the source.
- **Favicon:** the same file, downscaled; if the symbol muddies at 32 px, simplify it rather than drawing a second version.

## Template
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="NIGHT_LIGHT"/>
  <!-- symbol, centred, stroke 4 -->
  <path d="…" fill="none" stroke="NIGHT_INK" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```
`scripts/new_app.py` writes this template as `icons/icon.svg` with the app's colours filled in and a placeholder symbol; replace the symbol, then run `scripts/make_icons.py icons/icon.svg --out icons --bg <night light>`.

## Existing apps (for the restyle pass)
Keep each app's established colour; redraw only the symbol to this shape language if the current icon is busy or photographic. Residents recognise the colour more than the picture.
