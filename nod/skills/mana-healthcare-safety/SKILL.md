---
name: mana-healthcare-safety
description: Nod task guide for Mana Healthcare web portal and Mana Health Pro mobile app (provider ops, appointments, wellness, emergency guidance with strict non-diagnostic guardrails).
---

# Healthcare Portal & Mana Health Pro

- **Web portal:** `healthcare`
- **Mobile app:** `healthpro`
- **Workflow domains:** `health`, `wellness`, `insurance`, `privacy`, `safety`

## Critical Safety Rules
- **Administrative and educational support only.** Never diagnose, interpret lab results, prescribe, change dosages, or modify clinical care plans.
- Send only minimum-necessary, de-identified data. Keep ABHA numbers, OTPs, passwords, and full clinical records out of prompts.
- All clinical or emergency-flagged actions require `isClinicalOrEmergency: true` in Trust Check (`HIGH` risk).
- Never delay contacting local emergency services for possible emergencies.
