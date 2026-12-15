# Booper Money — Design Reference

Direction: **F2 "Clay & Cream, Fresh"** — chosen by Kinhkha Dec 14, 2026 after
comparing concepts A–G/F1–F3 (`concepts/`). Clay & cream editorial (concept F)
with concept A/D freshness injected: chunky solid-clay hero, sticker, ticker;
boutique calm below the hero. Replaces the earlier "quiet surfaces, loud
numbers" zinc/mint system, which he rejected as too quiet.

## Tokens (light — default)
- Sand background `#f6efe3`, paper cards `#fdfaf2`, inset/day `#f3ead8`,
  hairlines `#e6d9c4` / rowlines `#efe3cf`
- Ink `#3d2c22`, secondary `#6d5747`, muted `#9a8574`
- Clay `#c4704f`, clay-deep `#a5573a` (primary actions), clay-soft `#f3ddd0`
- Olive `#7d8560` / soft `#e4e6d2` (positive/saved), ochre `#d9a441` /
  soft `#f6e8c8` (warn/sticker), rose `#c98a7d` (spent segment)
- Radii 12/18/26/32, cards 1.5px border + offset shadow `0 5px 0 rgba(61,44,34,.08)`
- Type: Georgia serif for display (hero number, section/card headings, KPI
  values, row amounts, calendar days); system sans for UI text; tabular-nums;
  dimmed cents, superscript $/cents on the hero

## Dark theme (F3 espresso adaptation)
- Background `#241a14` (subtle ochre dot grain), paper `#32241b`, ink cream
  `#f3e9d7`, clay brightens to `#d98a63`, olive `#a9b183`, ochre `#e0b45c`
- Same layout/components; hero uses clay-deep with near-black border
- Existing installs were switched to F2 light once (`meta.f2Theme`);
  the Settings toggle sticks after that

## Signature components
- **Hero**: solid clay card, 2.5px ink border, `0 8px 0` offset shadow,
  rotated ochre "ON TRACK ✓" sticker (TIGHT/OVER variants), cream serif
  safe-to-spend number, ink "$X / day" pill, paycheck split bar
  (Invest/Emerg./Fixed/Spent/Safe) with legend, paynote line. Tap = breakdown.
- **Ticker**: ink pill strip — PAYCHECK / SUBS / SAVING with olive/ochre/clay values
- **One thing to do**: clay-soft action card, paper tag pill, serif headline,
  full-width clay-deep pill button (nearest cancel deadline / trial end)
- **Coming up**: paper card, 48px pastel circle monograms (serif letter),
  name + weekday/date, serif −amount with $/yr beneath; charges until payday
- **Month calendar**: roomy full-width card, 48px day cells, heat shading
  (olive→ochre→clay) from *daily* variable transactions only — never fake
  daily values from aggregate totals — bill-due dots, clay today with ink ring
- **This month tiles**: food pace bar + subscription color dots, serif totals
- **Bottom nav**: floating ink pill, ochre-soft active tab; sidebar nav pills
  with ink active state on desktop. Dashboard is a centered 780px editorial
  column on desktop; other views use the full width.
- Buttons/inputs/segmented controls are pills; sheets are paper with serif
  titles; toasts are ink pills.

## Principles
1. Fresh on top, calm below: one loud clay hero, then quiet paper cards
2. Easy on the eyes: warm sand/cream, no neon, no bright green
3. Serif = money & headings; sans = labels & body
4. Data honesty: heat/pace/notes computed from tracked data, ~ on approximates
5. Safe-to-spend is the hero number; status sticker derives from the same math;
   cancelling items are action rows, never normal charges
6. Motion confirms, never decorates (transform/opacity, reduced-motion safe)

## Current design reference
`concepts/concept-f2.html` + `concepts/f2.png` (chosen mockup),
`concepts/concept-f3.html` (dark palette source), live screenshots
`shots/f2-*.png`. Match these before inventing new patterns.

## Skills in this repo (.claude/skills/)
frontend-design (Anthropic), impeccable, web-design-guidelines (Vercel),
emil-design-eng, brainstorming, systematic-debugging, test-driven-development,
verification-before-completion (obra/superpowers), reverse-engineer-anything.
Use them for any UI/code change; screenshot-verify at 390px and 1280px
(light + dark) before shipping.

## Audit expansion (Dec 14, 2026 evening)
Full audit: `docs/audit-2026-12-14.md`. Shipped in response, same F2 system:
- Charts over numbers: 6-month spending bars (dashboard + Spending), spending
  and subscriptions donuts (visible on mobile now), bills+subs stacked
  6-month chart, safe-to-spend arc gauge in breakdown, goal rings,
  net-worth line from snapshots. Hand-drawn SVG, tap a bar/point for values.
- Calendars function: dashboard + Bills days are buttons opening a day sheet
  (due / spent / items), month prev/next on both, plain legend.
- Dashboard decluttered: KPI wall, category/paycheck/alert cards removed;
  hero → action → coming up → calendar → tiles → trend → goals/net-worth.
- Schema v3: categories+budgets mapped to 25/15/50/10 buckets with pace
  bars, auto-categorize rules, needs-categorization queue, CSV import
  (Capital One/Chase auto-detect, dedupe, transfers, refunds), recurring +
  price-change detection with confirm/dismiss, sinking-fund goals
  (auto-suggested from yearly bills/EDC), manual net-worth accounts +
  snapshots. v2 data migrates in place.
- Backend call: stay static + CSV now; Supabase sync phase 2; Plaid phase 3
  (needs server for secrets). See audit doc.

## Mobile density pass (Dec 14, 2026 screenshots)
- Spending month switcher and Import CSV are separate rows on mobile;
  donut stacks above a full-width grid legend (name one line + ellipsis,
  % and amount right-aligned) instead of squeezing side-by-side.
- Goal/gauge rings: visible track, no round-cap dot at 0%, % centered.
- Tighter mobile type/spacing (16px gutters, 16px card padding, smaller
  headings/tiles/KPIs), shorter tile/card copy; subs filter segmented
  wraps instead of spilling offscreen.
- Sticky header: near-opaque + shadow + 20px fade strip below so cards
  dissolve under it; page bottom padding 150px + safe-area clears the
  floating nav. Bar charts: shorter, dashed gridlines, faint full-height
  tracks + $0 labels so empty months read intentional.
- Row names/meta wrap to two lines instead of ellipsis-crushing (subs,
  bills, transactions, coming-up); on mobile the sub status badge drops
  under the amount so name+meta get the width. Donut center label names
  what it totals (month / per month), never a hard-coded "THIS MONTH".
