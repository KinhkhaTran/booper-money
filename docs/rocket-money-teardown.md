# Rocket Money teardown (behavioral, Dec 14 2026)
Read-only mapping of app.rocketmoney.com on owner's account. Functional analysis only; original branding.

Nav: Dashboard, Recurring, Spending, Budgets, Net Worth, Transactions, Credit Score, Offers.
Dashboard: Current Spend (MTD vs last month line), Accounts (checking/card/net cash/savings/investments), Upcoming 7d + payday pill, Budget rows, Recent Transactions inline-editable, offers/survey cards.
Recurring: Upcoming/All/Calendar tabs; groups Subscriptions/Bills/Card Payment/Other with yearly totals; sort/search; detail page 12-mo chart, lifetime spent, history, editable summary; cancel modal with honest DIY fallback (email/website/instructions) or concierge.
Calendar: month/week, day modal, Income/Bills/Subs footer totals, Paid vs Needs Attention.
Spending: period selector, 6-mo stacked bars, donut + include-bills toggle, category % change, needs-categorization queue, frequent/largest.
Budgets: category-level monthly, Earnings/Bills/Spending groups, add-budget recommendations from avg spend, ~22 categories.
Transactions: search/filters/export, detail modal (rename, recategorize, note, tax flag, ignore, split, add rule, raw descriptor).
Rules: match conditions with live match count -> actions wizard.
Net Worth: assets vs debt, range chart, manual assets/debts, include-home/vehicle toggles.
Notifications: weekly/monthly digests, upcoming bills, payday, large txn, bill increase, uncategorized.
Premium: concierge cancel, bill negotiation (Premium+ $15/mo, keep 100%), autopilot savings goals, credit monitoring, shared accounts. Credit score web = waitlist only. Rowan = SMS AI agent.
UX patterns: relative plain-English framing, aggregates one click from transactions, right-rail insights, honest limitation copy, instructive empty states, data-quality surfacing.
