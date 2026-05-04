// @ts-check
require('dotenv').config();
const path = require('path');

const { defineConfig, devices } = require('@playwright/test');

// ─── Auth Storage State Files ─────────────────────────────────────────────────
const ADMIN_AUTH_FILE = path.join(__dirname, '.auth/admin.json');
const PROVIDER_AUTH_FILE = path.join(__dirname, '.auth/provider.json');
const STAFF_AUTH_FILE = path.join(__dirname, '.auth/staff.json');
const PATIENT_AUTH_FILE = path.join(__dirname, '.auth/patient.json');
const CAREGIVER_AUTH_FILE = path.join(__dirname, '.auth/caregiver.json');

// ─── Portal URLs ──────────────────────────────────────────────────────────────
const PROVIDER_PORTAL_URL =
  process.env.PROVIDER_BASE_URL || process.env.BASE_URL || 'https://portal.qa.joiviva.org';
const PATIENT_PORTAL_URL =
  process.env.PATIENT_BASE_URL || 'https://patient.qa.joiviva.org';

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Retry once locally too — flakiness from cross-user/eventual-consistency
  // is real on QA. Failures that pass on retry are flagged as "flaky" (not failed)
  retries: process.env.CI ? 2 : 1,
  workers: undefined,
  timeout: 90000, // up from 60s — multi-phase cross-user tests need it
  expect: {
    timeout: 10000,
  },
  reporter: [
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL: PROVIDER_PORTAL_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },

  projects: [
    // ─── Auth Setup (runs once, saves session per role) ───────────────────────
    {
      name: 'setup',
      testMatch: /auth\.setup\.js/,
      testDir: './fixtures',
    },

    // ─── Single-role projects (use saved storage state) ───────────────────────
    {
      name: 'chromium-admin',
      testMatch: /admin-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: ADMIN_AUTH_FILE,
        baseURL: PROVIDER_PORTAL_URL,
      },
      dependencies: ['setup'],
    },
    {
      name: 'chromium-provider',
      testMatch: /provider-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: PROVIDER_AUTH_FILE,
        baseURL: PROVIDER_PORTAL_URL,
      },
      dependencies: ['setup'],
    },
    {
      name: 'chromium-staff',
      testMatch: /staff-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: STAFF_AUTH_FILE,
        baseURL: PROVIDER_PORTAL_URL,
      },
      dependencies: ['setup'],
    },
    {
      name: 'chromium-patient',
      testMatch: /patient-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: PATIENT_AUTH_FILE,
        baseURL: PATIENT_PORTAL_URL,
      },
      dependencies: ['setup'],
    },
    {
      name: 'chromium-caregiver',
      testMatch: /caregiver-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: CAREGIVER_AUTH_FILE,
        baseURL: PATIENT_PORTAL_URL,
      },
      dependencies: ['setup'],
    },

    // ─── Cross-role project (uses portal-fixtures.js for multi-context) ───────
    // Specs named cross-*.spec.js spin up multiple per-role contexts internally.
    {
      name: 'chromium-cross',
      testMatch: /cross-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
      },
      dependencies: ['setup'],
    },

    // ─── Login project (no pre-auth, validates the login flow itself) ─────────
    {
      name: 'chromium-login',
      testMatch: /login-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },

    // ─── Default chromium (general tests, no pre-auth) ────────────────────────
    {
      name: 'chromium',
      testIgnore: /\b(admin|provider|staff|patient|caregiver|login|cross)-.*\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },

    // ─── Multi-browser (regression) ───────────────────────────────────────────
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
      },
    },
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 5'],
      },
    },
    {
      name: 'mobile-safari',
      use: {
        ...devices['iPhone 12'],
      },
    },

    // ─── API tests ────────────────────────────────────────────────────────────
    {
      name: 'api',
      testMatch: /.*\.api\.spec\.js/,
      use: {
        baseURL: process.env.API_BASE_URL || PROVIDER_PORTAL_URL,
      },
    },
  ],
});
