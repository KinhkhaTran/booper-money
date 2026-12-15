# Booper Money 💸

A polished, private, Rocket Money–style personal finance dashboard — original branding, no bank login, no tracking. Built for Kinhkha Tran and seeded with his real subscriptions, bills, income, and 25/15/50/10 paycheck rule (Dec 14, 2026).

Plain HTML/CSS/JS. No build step, no CDN dependencies — it works offline, from `file://`, and on GitHub Pages. All edits persist in your browser via `localStorage`.

## Features

- **Safe to spend hero** — paycheck − savings rule (25% + 15%) − fixed charges due before payday − variable spending since last payday, with $/day, a status pill, and a tap-through breakdown. Negative shows "Over by $X", never clamped
- **Dashboard** — needs-action cancel deadlines, next-14-days charges grouped by day, KPI cards (saved vs pending cancel savings), spending-by-category, paycheck-rule bars, alerts feed
- **Subscriptions** — full cancellation lifecycle (active / trial / unsure / cancelling / cancelled) with deadline chips, a cancel checklist (open page → record confirmation → verify no charge), trial-end tracking, price history, search/sort/filter, and per-service cancel guides
- **Bills calendar** — month view with bills, subscriptions, paydays, and cancel/trial deadlines; agenda list; total due this month
- **Spending** — month switcher, variable-only categories (fixed bills never double-count), pacing vs budget, searchable transactions
- **Insights** — price increases (Prime $7.53 → $15.06), unknown charges (the $7.37 Amazon one), redundant subscriptions, duplicate Apple charges, missed cancel deadlines, trial endings, annual fees
- **Settings** — editable budget rule, dark/light theme, JSON backup **export + import** (with preview), calendar reminders (.ics with 3-day/1-day alarms), reset to seed
- **Durable local data** — schema-versioned storage with migration (v1 → v2), persistent-storage request, backup-staleness banner, installable PWA with offline service worker
- Fully responsive (sidebar on desktop, bottom nav on mobile), toast notifications, modal forms, add/edit/delete everything

## Run locally

Just open `index.html` in a browser, or serve it:

```bash
cd booper-money
python3 -m http.server 8000
# → http://localhost:8000
```

## Deploy to GitHub Pages

```bash
cd booper-money
git add -A && git commit -m "Booper Money"
gh repo create booper-money --public --source=. --push   # or create the repo on github.com and push manually
```

Then on GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / (root)` → Save.**

Your app will be live at `https://KinhkhaTran.github.io/booper-money/` within a minute or two. Add it to your iPhone home screen (Share → Add to Home Screen) for an app-like experience.

> Note: the seed data contains real subscription/bill amounts (no account numbers or credentials). If you'd rather keep that private, make the repo **private** — GitHub Pages on private repos requires a paid plan — or edit the seed data in `app.js` before pushing.

## Files

| File | Purpose |
|---|---|
| `index.html` | App shell, navigation, modal/toast containers |
| `styles.css` | Dark/light fintech UI, responsive layout, animations |
| `app.js` | Seed data, state + localStorage, all views, charts (inline SVG), cancel guides |
