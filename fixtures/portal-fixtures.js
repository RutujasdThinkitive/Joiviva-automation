const { test: base, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

/**
 * Portal Fixtures — Multi-context fixtures for cross-role automation.
 *
 * Each fixture below returns a Page already authenticated as the given role,
 * navigated to the correct portal, ready to use. Each role gets its own
 * isolated browser context so cross-role tests can run concurrently:
 *
 *   test('Staff sends → Patient receives', async ({ staffPage, patientPage }) => {
 *     await staffPage.goto('/provider/communications/messages/inbox');
 *     await patientPage.goto('/patient/communications/messages/inbox');
 *     // both run in parallel — no re-login overhead
 *   });
 *
 * Storage states are produced by fixtures/auth.setup.js. The `setup` project
 * in playwright.config.js must run before specs using these fixtures.
 */

const PORTAL_URLS = {
  provider: process.env.PROVIDER_BASE_URL || 'https://portal.qa.joiviva.org',
  patient: process.env.PATIENT_BASE_URL || 'https://patient.qa.joiviva.org',
};

const AUTH_FILES = {
  admin: path.join(__dirname, '../.auth/admin.json'),
  provider: path.join(__dirname, '../.auth/provider.json'),
  staff: path.join(__dirname, '../.auth/staff.json'),
  patient: path.join(__dirname, '../.auth/patient.json'),
  caregiver: path.join(__dirname, '../.auth/caregiver.json'),
};

/**
 * Role → portal mapping. Determines which baseURL each role's context uses.
 */
const ROLE_PORTAL = {
  admin: 'provider',
  provider: 'provider',
  staff: 'provider',
  patient: 'patient',
  caregiver: 'patient',
};

/**
 * Creates a fresh browser context for the given role with its saved storage state,
 * pointed at the correct portal baseURL.
 */
async function createRoleContext(browser, role) {
  const portal = ROLE_PORTAL[role];
  const authFile = AUTH_FILES[role];
  const baseURL = PORTAL_URLS[portal];

  if (!fs.existsSync(authFile)) {
    throw new Error(
      `Storage state for "${role}" not found at ${authFile}. ` +
        `Run the setup project first: npx playwright test --project=setup`
    );
  }

  const context = await browser.newContext({
    storageState: authFile,
    baseURL,
  });
  const page = await context.newPage();
  return { context, page };
}

/**
 * Extended test object with one fixture per role.
 *
 * Use:
 *   const { test, expect } = require('../../fixtures/portal-fixtures');
 *   test('...', async ({ staffPage, patientPage }) => { ... });
 */
const test = base.extend({
  providerPage: async ({ browser }, use) => {
    const { context, page } = await createRoleContext(browser, 'provider');
    await use(page);
    await context.close();
  },

  staffPage: async ({ browser }, use) => {
    const { context, page } = await createRoleContext(browser, 'staff');
    await use(page);
    await context.close();
  },

  patientPage: async ({ browser }, use) => {
    const { context, page } = await createRoleContext(browser, 'patient');
    await use(page);
    await context.close();
  },

  caregiverPage: async ({ browser }, use) => {
    const { context, page } = await createRoleContext(browser, 'caregiver');
    await use(page);
    await context.close();
  },

  adminPage: async ({ browser }, use) => {
    const { context, page } = await createRoleContext(browser, 'admin');
    await use(page);
    await context.close();
  },
});

module.exports = { test, expect, PORTAL_URLS, AUTH_FILES };
