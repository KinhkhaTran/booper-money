# Booper Money — Design Reference

Direction: **quiet surfaces, loud numbers** (per Claude design review, Dec 14 2026).

## Tokens
- Surfaces: page `#08090B` → cards `#121418` → raised `#191C21`; 1px borders `rgba(255,255,255,.07)`; no gradients, no card shadows in dark mode
- Accent `#3DD68C` (dark) / `#087F45` (light) — money-in, savings, primary action ONLY
- Type: system font, weights 400–600, sentence-case labels, tabular-nums everywhere, dimmed cents
- Radii 8/12/16, 4pt spacing grid, 44px tap targets, safe-area insets

## Principles
1. Three flat surface levels; depth from borders + lightness steps
2. Color carries exactly one meaning; nav/avatars neutral, avatars = 14% tint of merchant hue
3. Numbers are the hero; labels small and gray
4. Native iPhone first: full-bleed tab bar, bottom sheets, slim rows → detail sheet
5. Motion confirms, never decorates (80–320ms, transform/opacity only)

## Current design reference
Screenshots of the live design: `docs/design-reference/mobile-dashboard.png`,
`docs/design-reference/mobile-subdetail.png`. Match these before inventing new patterns.

## Skills in this repo (.claude/skills/)
frontend-design (Anthropic), impeccable, web-design-guidelines (Vercel),
emil-design-eng, brainstorming, systematic-debugging, test-driven-development,
verification-before-completion (obra/superpowers). Use them for any UI/code change;
screenshot-verify at 390px and 1280px before shipping.

## Safe-to-spend + lifecycle (Dec 14, 2026 gap-analysis pass)
- Hero is one number: safe to spend until payday, $/day sub-line, thin progress bar,
  status pill from the same number; tap for the breakdown. One filled CTA max on Home,
  only for a deadline inside ~48h.
- Cancelling items are amber Needs-action rows, never normal charges in Coming up.
- Coming-up rows: slim, grouped by day, hairline inset dividers, cap 4 + See all.
- Sentence-case labels throughout; single-letter monograms; ~ prefix on approximate amounts.
