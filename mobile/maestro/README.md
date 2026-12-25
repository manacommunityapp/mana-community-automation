# Mana Mobile Maestro E2E Flows (9 Expo Apps)

Device/emulator E2E smoke suites using [Maestro](https://maestro.mobile.dev) covering all 9 Expo apps in `../../mobile/apps/`:

| App | Bundle / Package ID | Flow File |
| --- | --- | --- |
| Mana Community | `com.manacommunity.mobile` | `flows/community-smoke.yaml` |
| Mana Gate | `com.manacommunity.gate` | `flows/gate-smoke.yaml` |
| Mana Partner | `com.manacommunity.partner` | `flows/partner-smoke.yaml` |
| Mana Field | `com.manacommunity.field` | `flows/field-smoke.yaml` |
| Mana Sports | `com.manacommunity.sports` | `flows/sports-smoke.yaml` |
| Mana Education | `com.manacommunity.education` | `flows/education-smoke.yaml` |
| Mana Health Pro | `com.manacommunity.healthpro` | `flows/healthpro-smoke.yaml` |
| Mana Manage | `com.manacommunity.manage` | `flows/manage-smoke.yaml` |
| Mana Workforce | `com.manacommunity.workforce` | `flows/workforce-smoke.yaml` |

## Running Locally

```bash
# Run all 9 flows on a connected Android emulator / iOS simulator
maestro test mobile/maestro/flows

# Run a single app flow
maestro test mobile/maestro/flows/community-smoke.yaml
```
