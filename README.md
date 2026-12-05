# Q-Day Map

A sourced map of post-quantum readiness across crypto: who is exposed, who is ready, what changed.

- `data/*.json`: every entity, event, voice, estimate and source. Add an entity by appending to `data/entities.json` with its source ids.
- `npm run verify`: loads every source URL and checks its key phrase is still there (writes `data/checks.json`).
- `npm run market`: pulls market values and the BTC price series from CoinGecko, appending to `data/metrics-history.json`.
- `npm run snapshot`: both of the above plus a "what moved this week" note in `data/weekly/`.
- `data/GAPS.md`: what is still missing or unverified.

Stage definitions and method: `/methodology` on the site.
