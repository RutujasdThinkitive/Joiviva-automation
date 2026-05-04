# Communication Portal — Happy-Path Regression Suite

End-to-end automated regression coverage for the JoiViva Communication Portal.
Built with Playwright, multi-context fixtures, and a Page Object pattern.

## Suite at a glance

| Suite | File | Tests | What it covers |
|---|---|---|---|
| **Inbox** | `cross-staff-patient-inbox.spec.js` | 36 | Compose, send, reply, forward, reply-all, CC, attachments, drafts, save-to-chart, mark read/unread, bookmark, archive, delete, search, priority badges, sidebar nav |
| **Shared Inbox** | `cross-shared-inbox-regression.spec.js` | 65 | Tab nav, user dropdown, Manage dialog (both tabs), 5 access modules, Request flow, Add User Access, Edit/Delete row actions, Settings → Requests approval, two-user reflection spine, RBAC, empty states |
| **Groups** | `cross-groups-regression.spec.js` | 65 | Tab nav, sidebar (Groups/Bookmarks/Archive/Bin), search, Create Group, conversation pane, composer (send/attach/bold/emoji), header actions (view/edit/add participants), row actions (delete/archive/bookmark), member add/remove, two-user reflection spine, RBAC |
| **Cross-Module Reflection** | `cross-module-reflection.spec.js` | 12 | Bell notifications reflect group adds, Dashboard Messages widget reflects sent messages, Save-to-Chart messages appear in patient Documents |
| **Total** | | **178** | |

## How to run

```bash
# Run the full Communications regression suite
npm run test:comm:regression

# Run a specific module
npm run test:comm:inbox
npm run test:comm:shared-inbox
npm run test:comm:groups
npm run test:comm:cross-module

# View HTML report after a run
npm run report
```

## Architecture

### Fixtures (`fixtures/portal-fixtures.js`)
Multi-context auth: `staffPage` (Sandhya), `providerPage` (Natasha), `patientPage` (Emily), `adminPage`, `caregiverPage`. Each uses cached storage state from `.auth/*.json`.

### Page Objects (`pages/`)
- `BasePage.js` — base class
- `MessageCenterPage.js` — Inbox + Shared Inbox locators and actions
- `GroupsPage.js` — Groups locators and actions
- `PatientMessageCenterPage.js` — patient portal version

### Helpers (`utils/`)
- `wait-helpers.js` — `waitFor`, `waitForReflection`, `waitForRow`, `waitForToast` (replaces ad-hoc `waitForTimeout` patterns)
- `api-seed.js` — Direct-API data seeding scaffold + `captureApiCalls` for endpoint discovery
- `api-helpers.js`, `helpers.js` — generic auth + retry utilities

## Two-user reflection — the spine tests

The most important tests in the suite. They prove features actually work end-to-end across two browser sessions, not just that buttons render:

| Test | What it proves |
|---|---|
| `TC-SHAREDINBOX-65` | User A submits Shared Inbox request → User B sees PENDING in Settings → approves → User A sees User B in dropdown |
| `TC-GROUPS-59` | User A creates group with User B → A sends message → B receives → B replies → A sees reply |
| `TC-XMOD-04` | User A adds User B to group → User B's bell shows "added to group" notification |
| `TC-XMOD-08` | User A sends message → User B's Dashboard widget shows it |
| `TC-XMOD-10` | Message with Save-to-Chart → patient's Documents section shows "Thread Messages" doc |

## Self-seeding pattern

Tests don't depend on pre-existing data. Each test creates what it needs:
- `ensureGroupExists(staffPage)` — creates a group if none exists
- `ensureSharedAccessExists(staffPage, providerPage)` — runs full request → approve flow if no shared access exists
- `ensureSharedByMeRowExists(staffPage)` — grants a default access to seed Shared By Me grid
- `seedPendingRequest(staffPage)` — creates a fresh pending request

## Stability features

- **Retries: 1 local, 2 in CI** — flakes that pass on retry are flagged as "flaky", not failed
- **Anchor-based waits** — replaced fixed `waitForTimeout(N)` with locator-driven readiness signals
- **`waitForReflection` helper** — centralized cross-user polling pattern used across 8+ tests
- **HTML + JSON + JUnit reports** — `playwright-report/`, `test-results/results.json`, `test-results/junit.xml`

## Test data note

This is a **happy-path** suite. It deliberately excludes:
- Negative paths / validation errors
- Backend API contract tests (separate `tests/api/`)
- Mobile / responsive
- Accessibility regression
- Performance regression
- Other modules (Billing, Scheduling, Patients, etc.)

Tests create real data on the QA env (groups, requests, messages). Run a periodic cleanup or use a dedicated test environment.

## Troubleshooting

- **Auth setup fails** — check `.auth/*.json` freshness. Delete files to force fresh login.
- **Cross-user tests flake** — usually QA env eventual-consistency. Retries normally catch it.
- **List reporter buffers output mid-run** — use `--reporter=line` for live output during local dev.
- **Tests timing out** — bump `test.setTimeout(N)` for the specific test or check that QA env is responsive.
