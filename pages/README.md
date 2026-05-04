# Page Object Conventions

Quick rules every Page Object in this folder must follow.

## Locator priority order

When picking how to find an element, use the highest-stability option that works. Going down the list = more brittle.

| # | Strategy | Example | When to use |
|---|----------|---------|-------------|
| 1 | `data-testid` | `page.getByTestId('compose-send-btn')` | **Preferred.** If missing, request it from the dev team. |
| 2 | `getByRole` | `page.getByRole('button', { name: /send/i })` | Accessible & semantic. Survives copy & style changes. |
| 3 | `getByLabel` | `page.getByLabel('Subject')` | Form fields with associated labels. |
| 4 | `getByPlaceholder` | `page.getByPlaceholder('Enter Subject')` | When there's no label or test-id. |
| 5 | `getByText` | `page.getByText(/no messages/i)` | Status messages, empty states. Avoid for buttons (use role). |
| 6 | CSS class / structure | `page.locator('[class*="messageRow"]')` | **Last resort.** MUI internals break on lib upgrades. |

## Other rules

- **No hard waits.** Replace `page.waitForTimeout(...)` with `expect(locator).toBeVisible()`, `page.waitForResponse(...)`, or `expect.poll(...)`.
- **Locators in constructor, methods after.** Keep the file scannable.
- **One responsibility per method.** Don't mix actions and assertions in the same method — return data or void, let the test do the asserting.
- **Don't catch errors silently.** `await locator.click().catch(() => {})` hides real failures. Only catch when the optional path is documented (e.g., dismissing a confirmation dialog that may or may not appear).
- **Extend `BasePage`.** Always.
- **Portal-aware methods explicit.** If a method only works on one portal (provider vs patient), name it accordingly: `gotoMessages()` vs `gotoPatientMessages()`.

## When you have to use a fragile selector

Add a one-line comment explaining what would break it, so the next person knows where to look:

```js
// Fragile: MUI internal class — replace with data-testid once dev adds one
this.snackbar = page.locator('[class*="MuiSnackbar"]').first();
```

## Auto-retrying assertions are your friend

Prefer:

```js
await expect(page.getByText('Sent')).toBeVisible();
```

Over:

```js
await page.waitForTimeout(2000);
const isVisible = await page.getByText('Sent').isVisible();
expect(isVisible).toBeTruthy();
```

The first one auto-retries until the configured `expect.timeout` (10s by default in `playwright.config.js`).
