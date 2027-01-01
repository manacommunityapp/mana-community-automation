---
name: mana-commerce-vendor
description: Nod task guide for Mana Vendor and Service Provider web portals, plus Mana Partner and Mana Field mobile apps (catalog, orders, receipts, group buying, deliveries, field jobs).
---

# Vendor, Service Provider, Partner & Field

- **Web portals:** `vendor`, `service-provider`
- **Mobile apps:** `partner`, `field`
- **Workflow domains:** `food-kitchen`, `group-buying`, `helpdesk`, `home-services`, `marketplace`, `mobility`, `procurement-inventory`, `vehicle-care`, `finance`

## Rules
- Use `receipt-parse` for advisory OCR extraction; confirm totals, GST, and merchant name before posting.
- Use `marketplace-listing-screener` and `group-buying-deal-audit` to flag unsafe or inconsistent listings for human review.
- Never alter payout bank accounts, issue refunds, or close safety-flagged work orders without human approval.
