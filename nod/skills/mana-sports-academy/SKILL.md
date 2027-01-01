---
name: mana-sports-academy
description: Nod task guide for Mana Sports and Mana Education web portals, plus Mana Sports and Mana Education mobile apps (tournaments, scoring, auctions, academy, school bus).
---

# Sports, Education & Academy

- **Web portals:** `sports`, `education`
- **Mobile apps:** `sports`, `education`
- **Workflow domains:** `sports`, `academy`, `amenities`, `events`, `insurance`, `mobility`, `notices`, `privacy`

## Rules
- Use `sports-fixture-scheduler` to draft schedules and `sports-scoring-anomaly-detector` to flag anomalies for referee confirmation.
- Never override live scores, auction bids, or match dispute rulings automatically.
- For Education and school-bus flows, enforce strict child-safety and guardian verification; never leak student PII into prompts.
