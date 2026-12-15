# MVP Content Catalog (M0 draft, config_version = 1)

Authoritative calibration seed data for the first-player milestone. Derived from `docs/01-product-summary.md`; **all numbers are tunable defaults**, not code constants. In M2 these CSVs are loaded into Postgres catalog tables (`districts`, `locations`, `travel_edges`, `housing_tiers`, `jobs`, `skills`, `traits`, `dreams`, `game_config`) by an idempotent seed script, with schema validation.

**Review status:** draft for product review (M0). All names, places and copy are original Stockholm Life content — nothing copied from Lagos Life/Vatar.

## Files

| File | Rows | Notes |
|------|------|-------|
| `districts.csv` | 5 | Aggregated districts for the 2D map |
| `locations.csv` | 12 | `home` is a typed per-lease location (no fixed coordinates); `stadshuset` is an overlay landmark in M3, added as interactive location only with the civic layer |
| `travel_edges.csv` | 34 | Undirected edges; each row is valid in both directions |
| `housing_tiers.csv` | 7 | Tiers 0–6 in scope; Tier 7 (waterfront) is Phase 2 and intentionally absent |
| `jobs.csv` | 12 | 4 jobs × 3 ranks |
| `skills.csv` | 5 | Shared skill catalog |
| `traits.csv` | 10 | Pick 1–2 per character |
| `dreams.csv` | 5 | Pick 1 per character |
| `game_config.csv` | 45 | Calibration values, config_version 1 |

CSV format: UTF-8, comma-separated, first row is the header. JSON columns are single-quoted in the CSV for spreadsheet readability and meant to be parsed after replacing `'` with `"`.
