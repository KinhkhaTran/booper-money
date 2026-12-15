# Booper Money 💸

A polished, private, Rocket Money–style personal finance dashboard — original branding, no bank login, no tracking. Built for Kinhkha Tran and seeded with his real subscriptions, bills, income, and 25/15/50/10 paycheck rule (Dec 14, 2026).

Plain HTML/CSS/JS. No build step, no CDN dependencies — it works offline, from `file://`, and on GitHub Pages. All edits persist in your browser via `localStorage`.

## Features

- **Dashboard** — monthly money picture, next-14-days renewals with countdowns, KPI cards, spending-by-category donut, paycheck-rule bars, alerts feed
- **Subscriptions** — keep / decide later / cancel decisions, search, sort, filter, yearly costs, a savings calculator, and a **cancel guide** per service with steps + direct cancellation links (Claude, Spotify, Prime, Splice, Apple, Rocket Money…)
- **Bills calendar** — month view with bills, subscriptions, and paydays; total due this month
- **Spending** — category breakdown, month pacing vs budget, searchable transactions, add/delete transactions
- **Insights** — automatic detection of price increases (Prime $7.53 → $15.06), unknown charges (the $7.37 Amazon one), redundant subscriptions (Rocket Money itself), duplicate Apple charges, and annual-fee reminders
- **Settings** — editable budget-rule percentages, dark/light theme, JSON backup export, reset to seed data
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
