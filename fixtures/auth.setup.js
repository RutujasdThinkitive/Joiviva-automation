const { test: setup } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const ADMIN_AUTH_FILE = path.join(__dirname, '../.auth/admin.json');
const PROVIDER_AUTH_FILE = path.join(__dirname, '../.auth/provider.json');
const STAFF_AUTH_FILE = path.join(__dirname, '../.auth/staff.json');
const PATIENT_AUTH_FILE = path.join(__dirname, '../.auth/patient.json');
const CAREGIVER_AUTH_FILE = path.join(__dirname, '../.auth/caregiver.json');

const PROVIDER_PORTAL_URL =
  process.env.PROVIDER_BASE_URL || process.env.BASE_URL || 'https://portal.qa.joiviva.org';
const PATIENT_PORTAL_URL =
  process.env.PATIENT_BASE_URL || 'https://patient.qa.joiviva.org';

const PROVIDER_PORTAL_HOST = new URL(PROVIDER_PORTAL_URL).host;
const PATIENT_PORTAL_HOST = new URL(PATIENT_PORTAL_URL).host;

/**
 * Skip the login step if the storage state file is recent. Saves ~90s per run.
 * Override with FORCE_AUTH_SETUP=true to always re-login. Threshold (minutes)
 * tunable via AUTH_FRESH_MINUTES env var.
 */
const STORAGE_FRESH_MINUTES = Number(process.env.AUTH_FRESH_MINUTES || 30);

function isStorageStateFresh(filePath) {
  if (process.env.FORCE_AUTH_SETUP === 'true') return false;
  try {
    const ageMinutes = (Date.now() - fs.statSync(filePath).mtimeMs) / 60000;
    return ageMinutes < STORAGE_FRESH_MINUTES;
  } catch {
    return false; // missing file → must run setup
  }
}

/**
 * Shared Keycloak login helper. Both portals use the same Keycloak realm,
 * so the form selectors are identical.
 *
 * After submit, waits for the URL to leave Keycloak and land on the
 * expected portal host (path is intentionally not checked — it can vary).
 */
async function keycloakLogin(page, username, password, expectedHost) {
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});

  const usernameInput = page.locator('#username, input[name="username"]').first();
  await usernameInput.waitFor({ state: 'visible', timeout: 15000 });
  await usernameInput.fill(username);
  await page
    .locator('#password, input[name="password"], input[type="password"]')
    .first()
    .fill(password);
  await page
    .locator('#kc-login, input[name="login"], input[type="submit"]')
    .first()
    .click();

  // Wait for redirect off Keycloak onto the expected portal host.
  await page.waitForURL((url) => url.host === expectedHost, { timeout: 30000 });
  await page.waitForLoadState('networkidle').catch(() => {});
}

setup('authenticate as admin', async ({ page }) => {
  setup.skip(
    isStorageStateFresh(ADMIN_AUTH_FILE),
    `admin storage state is fresh (< ${STORAGE_FRESH_MINUTES} min) — skipping login`
  );
  await page.goto(PROVIDER_PORTAL_URL);
  await keycloakLogin(
    page,
    process.env.ADMIN_USERNAME || 'olivia',
    process.env.ADMIN_PASSWORD || 'Pass@123',
    PROVIDER_PORTAL_HOST
  );
  await page.context().storageState({ path: ADMIN_AUTH_FILE });
});

setup('authenticate as provider', async ({ page }) => {
  setup.skip(
    isStorageStateFresh(PROVIDER_AUTH_FILE),
    `provider storage state is fresh (< ${STORAGE_FRESH_MINUTES} min) — skipping login`
  );
  await page.goto(PROVIDER_PORTAL_URL);
  await keycloakLogin(
    page,
    process.env.PROVIDER_USERNAME || 'natasha',
    process.env.PROVIDER_PASSWORD || 'Pass@123',
    PROVIDER_PORTAL_HOST
  );
  await page.context().storageState({ path: PROVIDER_AUTH_FILE });
});

setup('authenticate as staff', async ({ page }) => {
  setup.skip(
    isStorageStateFresh(STAFF_AUTH_FILE),
    `staff storage state is fresh (< ${STORAGE_FRESH_MINUTES} min) — skipping login`
  );
  await page.goto(PROVIDER_PORTAL_URL);
  await keycloakLogin(
    page,
    process.env.STAFF_USERNAME || 'sandhya',
    process.env.STAFF_PASSWORD || 'Pass@123',
    PROVIDER_PORTAL_HOST
  );
  await page.context().storageState({ path: STAFF_AUTH_FILE });
});

setup('authenticate as patient', async ({ page }) => {
  setup.skip(
    isStorageStateFresh(PATIENT_AUTH_FILE),
    `patient storage state is fresh (< ${STORAGE_FRESH_MINUTES} min) — skipping login`
  );
  await page.goto(PATIENT_PORTAL_URL);
  await keycloakLogin(
    page,
    process.env.PATIENT_USERNAME || 'emilywright',
    process.env.PATIENT_PASSWORD || 'Pass@123',
    PATIENT_PORTAL_HOST
  );
  await page.context().storageState({ path: PATIENT_AUTH_FILE });
});

setup('authenticate as caregiver', async ({ page }) => {
  // Caregiver out of scope for current Communication Portal work. Set
  // SKIP_CAREGIVER_SETUP=false in .env to enable.
  setup.skip(
    process.env.SKIP_CAREGIVER_SETUP !== 'false',
    'Caregiver setup skipped — out of current scope'
  );
  await page.goto(PATIENT_PORTAL_URL);
  await keycloakLogin(
    page,
    process.env.CAREGIVER_USERNAME || 'alfiecaregiver',
    process.env.CAREGIVER_PASSWORD || 'Pass@123',
    PATIENT_PORTAL_HOST
  );
  await page.context().storageState({ path: CAREGIVER_AUTH_FILE });
});

module.exports = {
  ADMIN_AUTH_FILE,
  PROVIDER_AUTH_FILE,
  STAFF_AUTH_FILE,
  PATIENT_AUTH_FILE,
  CAREGIVER_AUTH_FILE,
};
