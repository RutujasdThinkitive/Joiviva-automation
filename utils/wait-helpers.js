/**
 * Wait helpers for Playwright tests.
 *
 * Replaces ad-hoc `page.waitForTimeout(N)` patterns with semantic, condition-based
 * waits. Centralizes the cross-user "eventual consistency" pattern that was
 * inlined into ~6 different tests across Shared Inbox + Groups regression suites.
 *
 * Use these instead of `waitForTimeout` whenever possible.
 */

/**
 * Wait until a predicate function returns truthy. Re-evaluates on each tick.
 * Use this for general state polling that doesn't fit a single locator wait.
 *
 * @param {Function} predicate - async fn returning truthy when condition met
 * @param {object} [opts]
 * @param {number} [opts.timeout=15000]
 * @param {number} [opts.interval=500]
 * @param {string} [opts.message] - hint for failure message
 * @returns {Promise<*>} - the predicate's truthy return value
 * @throws if timeout exceeded
 */
async function waitFor(predicate, { timeout = 15000, interval = 500, message } = {}) {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = await predicate();
      if (result) return result;
    } catch (e) {
      lastError = e;
    }
    await new Promise((r) => setTimeout(r, interval));
  }
  const hint = message ? ` — ${message}` : '';
  const errInfo = lastError ? ` (last error: ${lastError.message})` : '';
  throw new Error(`waitFor timed out after ${timeout}ms${hint}${errInfo}`);
}

/**
 * Cross-user reflection helper. The most common pattern in our suite:
 *   User A does something → User B's session needs to reflect it after refresh.
 *
 * Polls the predicate, reloading User B's page on each miss, until truthy or
 * timeout. Eliminates the inlined while-loop boilerplate from TC-65, TC-46,
 * TC-50, TC-55, TC-59, etc.
 *
 * @param {import('@playwright/test').Page} page - the OBSERVING user's page (the one waiting to see the change)
 * @param {Function} predicate - async () => boolean
 * @param {object} [opts]
 * @param {number} [opts.timeout=60000]
 * @param {number} [opts.interval=2500]
 * @param {boolean} [opts.reload=true] - force a page reload between attempts
 * @param {string} [opts.message]
 */
async function waitForReflection(page, predicate, opts = {}) {
  const {
    timeout = 60000,
    interval = 2500,
    reload = true,
    message = 'cross-user reflection',
  } = opts;
  const deadline = Date.now() + timeout;
  let attempt = 0;
  while (Date.now() < deadline) {
    attempt++;
    try {
      if (await predicate()) return true;
    } catch {
      /* swallow + retry */
    }
    if (reload && attempt > 1) {
      await page.reload().catch(() => {});
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    }
    await new Promise((r) => setTimeout(r, interval));
  }
  throw new Error(`waitForReflection timed out after ${timeout}ms — ${message}`);
}

/**
 * Wait for a row matching `rowText` to appear in any table on the page.
 * Useful for verifying that a newly-created group / request / share appears.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string|RegExp} rowText
 * @param {object} [opts] same as waitForReflection
 */
async function waitForRow(page, rowText, opts = {}) {
  const matcher = typeof rowText === 'string' ? rowText : rowText.source;
  return waitForReflection(
    page,
    async () => {
      const locator =
        typeof rowText === 'string'
          ? page.getByText(rowText, { exact: false }).first()
          : page.getByText(rowText).first();
      return await locator.isVisible({ timeout: 1500 }).catch(() => false);
    },
    { message: `row matching "${matcher}"`, ...opts }
  );
}

/**
 * Wait for any toast/snackbar to appear, return its text.
 *
 * @param {import('@playwright/test').Page} page
 * @param {object} [opts]
 * @param {number} [opts.timeout=8000]
 * @returns {Promise<string|null>}
 */
async function waitForToast(page, { timeout = 8000 } = {}) {
  const toast = page
    .locator('[role="alert"]')
    .or(page.locator('[class*="MuiSnackbar"]'))
    .first();
  try {
    await toast.waitFor({ state: 'visible', timeout });
    return (await toast.textContent()) || '';
  } catch {
    return null;
  }
}

/**
 * Wait for a network response matching a URL pattern.
 * Wraps Playwright's waitForResponse with sensible defaults.
 */
async function waitForResponse(page, urlPattern, { timeout = 15000 } = {}) {
  return await page.waitForResponse(
    (resp) =>
      (typeof urlPattern === 'string'
        ? resp.url().includes(urlPattern)
        : urlPattern.test(resp.url())),
    { timeout }
  );
}

/**
 * Defensive sleep — only use this when you're explicitly waiting for an
 * animation or a settle period that has no observable signal. Most uses of
 * `waitForTimeout` should be replaced with one of the helpers above instead.
 */
async function settle(page, ms = 300) {
  await page.waitForTimeout(ms);
}

module.exports = {
  waitFor,
  waitForReflection,
  waitForRow,
  waitForToast,
  waitForResponse,
  settle,
};
