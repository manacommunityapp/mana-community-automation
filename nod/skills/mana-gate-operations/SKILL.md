---
name: mana-gate-operations
description: Nod task guide for Mana Operations web app and Mana Gate mobile app (visitors, ANPR parking, smart turnstiles, parcels, domestic staff, hardware monitoring).
---

# Operations Portal & Mana Gate Mobile

- **Web portal:** `operations`
- **Mobile app:** `gate`
- **Workflow domains:** `safety`, `parking`, `infra`, `iot`, `helpdesk`, `auth`

## Rules
- Workflows (`safety-visitor-screening-auditor`, `safety-anpr-parking-enforcer`, `smart-turnstile-access-review`) are **advisory only**.
- Never auto-unlock gates, override boom barriers, or revoke resident access without human security officer confirmation.
- Minimize PII: do not send biometric embeddings, face images, or full phone numbers in AI prompts.
