/**
 * API-level data seeding for Communication Portal tests.
 *
 * Why this exists:
 *   Cross-user tests (User A creates → User B verifies) currently drive all
 *   setup through the UI, which is slow (~3 min/test) and race-prone against
 *   QA's eventual-consistency. Direct API calls cut that to seconds and are
 *   deterministic.
 *
 * Two integration modes are supported:
 *
 *   1. CAPTURE MODE — call seedViaUiAndCaptureApi() once with a UI flow; it
 *      records the underlying API requests so you can copy the URL/headers/
 *      body shape into the direct-API functions below. Use this on first setup.
 *
 *   2. DIRECT MODE — once endpoints are known, the seedXxx() functions hit
 *      them directly via Playwright's APIRequestContext.
 *
 * Auth is taken from the saved storage state (.auth/*.json) and a bearer
 * token can be provided via env (AUTH_TOKEN).
 */

const fs = require('fs');
const path = require('path');

const PROVIDER_BASE = process.env.PROVIDER_BASE_URL || 'https://portal.qa.joiviva.org';

/**
 * Read auth headers from a saved storage state file.
 * The .auth/*.json files contain cookies + localStorage; we extract any
 * Bearer token if present.
 */
function loadAuthFromStorage(role) {
  const file = path.join(__dirname, '..', '.auth', `${role}.json`);
  if (!fs.existsSync(file)) return {};
  try {
    const state = JSON.parse(fs.readFileSync(file, 'utf8'));
    // Look for token in localStorage
    for (const origin of state.origins || []) {
      for (const item of origin.localStorage || []) {
        if (/token|access|jwt/i.test(item.name) && item.value && item.value.length > 20) {
          return { Authorization: `Bearer ${item.value.replace(/^"|"$/g, '')}` };
        }
      }
    }
    // Fall back to cookies — Playwright will use them automatically via context
    return {};
  } catch {
    return {};
  }
}

// ─── CAPTURE MODE ─────────────────────────────────────────────────────────────

/**
 * Run a UI flow with network interception enabled and return all API calls
 * made during it. Use this once to discover endpoint URLs + payloads, then
 * harden the direct-API functions below.
 *
 * @example
 *   const requests = await captureApiCalls(staffPage, async () => {
 *     const grp = new GroupsPage(staffPage);
 *     await grp.gotoGroups();
 *     await grp.createGroup('test-group', 'Natasha');
 *   });
 *   console.log(requests);
 */
async function captureApiCalls(page, uiFlow, { includeGet = false } = {}) {
  const captured = [];
  const handler = (request) => {
    const method = request.method();
    if (!includeGet && method === 'GET') return;
    if (!/api|graphql|share|inbox|group|message/i.test(request.url())) return;
    captured.push({
      method,
      url: request.url(),
      headers: request.headers(),
      postData: request.postData(),
    });
  };
  page.on('request', handler);
  try {
    await uiFlow();
  } finally {
    page.off('request', handler);
  }
  return captured;
}

// ─── DIRECT API SEEDERS ───────────────────────────────────────────────────────
// IMPORTANT: Endpoints below are placeholders. Run `captureApiCalls` once with
// the corresponding UI flow to get the real URL / payload, then update.

/**
 * Create a group directly via API. Falls back to UI flow if no endpoint configured.
 *
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {object} opts
 * @param {string} opts.name
 * @param {string[]} opts.memberIds - list of user IDs
 * @param {string} [opts.role='staff'] - which auth to use
 */
async function seedGroup(request, { name, memberIds = [], role = 'staff' }) {
  const headers = loadAuthFromStorage(role);
  // TODO: replace with actual endpoint after capture
  const endpoint = `${PROVIDER_BASE}/api/communications/groups`;
  const response = await request.post(endpoint, {
    headers,
    data: { name, memberIds },
  });
  if (!response.ok()) {
    throw new Error(`seedGroup failed: ${response.status()} — endpoint may not be configured`);
  }
  return await response.json();
}

/**
 * Send a message in a group directly via API.
 */
async function seedGroupMessage(request, { groupId, body, role = 'staff' }) {
  const headers = loadAuthFromStorage(role);
  // TODO: replace with actual endpoint
  const endpoint = `${PROVIDER_BASE}/api/communications/groups/${groupId}/messages`;
  const response = await request.post(endpoint, {
    headers,
    data: { body },
  });
  if (!response.ok()) {
    throw new Error(`seedGroupMessage failed: ${response.status()}`);
  }
  return await response.json();
}

/**
 * Submit a Shared Inbox access request directly via API.
 */
async function seedShareRequest(request, {
  fromRole = 'staff',
  toUserId,
  module = 'Messages',
  startDate,
  endDate,
}) {
  const headers = loadAuthFromStorage(fromRole);
  // TODO: replace with actual endpoint
  const endpoint = `${PROVIDER_BASE}/api/communications/shared-inbox/requests`;
  const response = await request.post(endpoint, {
    headers,
    data: { toUserId, module, startDate, endDate },
  });
  if (!response.ok()) {
    throw new Error(`seedShareRequest failed: ${response.status()}`);
  }
  return await response.json();
}

/**
 * Approve a pending share request directly via API.
 */
async function approveShareRequest(request, { requestId, role = 'provider' }) {
  const headers = loadAuthFromStorage(role);
  // TODO: replace with actual endpoint
  const endpoint = `${PROVIDER_BASE}/api/settings/requests/${requestId}/approve`;
  const response = await request.post(endpoint, { headers });
  if (!response.ok()) {
    throw new Error(`approveShareRequest failed: ${response.status()}`);
  }
  return await response.json();
}

module.exports = {
  captureApiCalls,
  seedGroup,
  seedGroupMessage,
  seedShareRequest,
  approveShareRequest,
  loadAuthFromStorage,
};
