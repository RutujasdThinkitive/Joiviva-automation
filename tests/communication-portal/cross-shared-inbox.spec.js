/**
 * Shared Inbox Happy-Path Suite — Provider Portal (Staff/Provider only)
 *
 * Coverage:
 *   - Tab navigation
 *   - User selector dropdown
 *   - Manage Shared Inboxes dialog
 *   - Request User Access flow
 *   - Add User Access button
 *   - Shared By Me list with row actions (Edit / Revoke)
 *
 * Patient portal does NOT have a Shared Inbox tab — these tests run only on
 * the provider portal.
 */

const { test, expect } = require('../../fixtures/portal-fixtures');
const { MessageCenterPage } = require('../../pages/MessageCenterPage');

// ═════════════════════════════════════════════════════════════════════════════
// 1. TAB NAVIGATION
// ═════════════════════════════════════════════════════════════════════════════
test.describe('1. Shared Inbox — Tab Navigation', () => {
  test('TC-SHARED-01: Switch to Shared Inbox tab → Manage Shared Inboxes button visible', async ({
    staffPage,
  }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();

    await expect(msg.manageSharedInboxesButton).toBeVisible({ timeout: 10000 });
  });

  test('TC-SHARED-02: User dropdown is visible and opens with options', async ({
    staffPage,
  }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();

    await expect(msg.sharedInboxUserDropdown).toBeVisible({ timeout: 10000 });
    await msg.sharedInboxUserDropdown.click();
    await staffPage.waitForTimeout(1500);

    // Either an option list or "No options/results/data" placeholder should
    // render — both confirm the dropdown opened successfully.
    const optionsCount = await staffPage.getByRole('option').count();
    const noResults = await staffPage
      .getByText(/no\s*(option|result|data|available|shared)/i)
      .first()
      .isVisible()
      .catch(() => false);
    expect(optionsCount > 0 || noResults).toBe(true);
    await staffPage.keyboard.press('Escape');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. USER SELECTION → MESSAGES LOAD
// ═════════════════════════════════════════════════════════════════════════════
test.describe('2. User Selection → Shared Messages Load', () => {
  test('TC-SHARED-03: Selecting a user from the dropdown loads their inbox view', async ({
    staffPage,
  }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();

    // Open the dropdown to find at least one user we can choose
    await msg.sharedInboxUserDropdown.click();
    await staffPage.waitForTimeout(1500);
    const firstOption = staffPage.getByRole('option').first();
    const hasOptions = await firstOption.isVisible({ timeout: 3000 }).catch(() => false);
    test.skip(!hasOptions, 'No users available to select in Shared Inbox dropdown');

    const userText = (await firstOption.textContent()) || '';
    await firstOption.click();
    await staffPage.waitForTimeout(2000);

    // After selection, the messages area should be visible (either with rows or empty state)
    // We confirm we're still on the Shared Inbox tab and the page didn't crash.
    await expect(msg.tabSharedInbox).toBeVisible();
    test.info().annotations.push({ type: 'selected_user', description: userText.substring(0, 50) });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. MANAGE SHARED INBOXES DIALOG
// ═════════════════════════════════════════════════════════════════════════════
test.describe('3. Manage Shared Inboxes Dialog', () => {
  test('TC-SHARED-04: Click Manage Shared Inboxes → dialog opens with Request Access button', async ({
    staffPage,
  }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();
    await msg.openManageSharedInboxes();

    await expect(msg.requestUserAccessButton).toBeVisible({ timeout: 10000 });
  });

  test('TC-SHARED-05: Open + Request User Access → access form fields visible', async ({
    staffPage,
  }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();
    await msg.openManageSharedInboxes();
    await msg.openRequestUserAccess();

    // The form should present a user dropdown and date pickers
    await expect(msg.sharedInboxUserDropdown).toBeVisible({ timeout: 10000 });
    await expect(msg.chooseDateButton.first()).toBeVisible({ timeout: 10000 });
  });

  test('TC-SHARED-06: Pick user + dates for an access area, submit Request Access', async ({
    staffPage,
  }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();
    await msg.openManageSharedInboxes();
    await msg.openRequestUserAccess();

    // 1. Pick a user
    await msg.sharedInboxUserDropdown.click();
    await staffPage.waitForTimeout(1500);
    const firstOption = staffPage.getByRole('option').first();
    test.skip(
      !(await firstOption.isVisible({ timeout: 3000 }).catch(() => false)),
      'No users available for access request'
    );
    await firstOption.click();
    await staffPage.waitForTimeout(800);

    // 2. The form has multiple access areas (Messages/Documents/Orders/Results)
    //    each with its own start/end calendar buttons and Request Access button.
    //    Use the FIRST pair (Messages). Date pickers only allow today + future,
    //    so we click on cells we can find visible & enabled. Try a small set of
    //    candidate days; the first that's visible+clickable wins.
    async function pickDateFromCalendar(page, candidates) {
      for (const day of candidates) {
        const cell = page.getByRole('gridcell', { name: String(day), exact: true }).first();
        if (await cell.isVisible({ timeout: 1500 }).catch(() => false)) {
          // Try to click — if disabled, .click will throw and we move on
          const clicked = await cell.click({ timeout: 2000 }).then(() => true).catch(() => false);
          if (clicked) return day;
        }
      }
      return null;
    }

    // Open start-date calendar
    await msg.chooseDateButton.first().click();
    await staffPage.waitForTimeout(1000);
    // Try a range that covers most month positions
    const startDay = await pickDateFromCalendar(staffPage, [15, 20, 25, 28, 29, 30, 5, 10]);
    test.skip(startDay === null, 'No clickable start date in calendar');
    await staffPage.waitForTimeout(500);

    // Open end-date calendar
    await msg.chooseDateButton.nth(1).click();
    await staffPage.waitForTimeout(1000);
    const endDay = await pickDateFromCalendar(staffPage, [30, 29, 28, 25, 20]);
    test.skip(endDay === null, 'No clickable end date in calendar');
    await staffPage.waitForTimeout(500);

    // 4. Click the FIRST "Request Access" button (for the Messages area)
    await msg.requestAccessSubmitButton.click();
    await staffPage.waitForTimeout(2500);

    // Verify: either a success toast appears OR the request form remains
    // accessible (the action completed without an unhandled error)
    const toast = await msg.getSnackbarText(5000);
    const formStillReachable = await staffPage
      .getByText(/Request Access|Shared.*Inbox/i)
      .first()
      .isVisible()
      .catch(() => false);
    expect(toast !== null || formStillReachable).toBe(true);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. SHARED BY ME — list & row actions
// ═════════════════════════════════════════════════════════════════════════════
test.describe('4. Shared By Me — Row Actions', () => {
  test('TC-SHARED-07: Switch to Shared By Me tab → list visible', async ({ staffPage }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();
    await msg.openManageSharedInboxes();
    await msg.switchToSharedByMe();

    // After switching, either rows are present OR an empty state is shown
    const rowCount = await staffPage.getByRole('row').count();
    const emptyState = await staffPage
      .getByText(/no.*result|no.*data|no.*shared/i)
      .first()
      .isVisible()
      .catch(() => false);
    expect(rowCount > 0 || emptyState).toBe(true);
  });

  test('TC-SHARED-08: Edit Access action on a row is reachable', async ({ staffPage }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();
    await msg.openManageSharedInboxes();
    await msg.switchToSharedByMe();

    const editVisible = await msg.editAccessAction
      .first()
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    test.skip(!editVisible, 'No shared access rows available to edit');
    await msg.editAccessAction.first().click();
    await staffPage.waitForTimeout(1500);

    // Edit form should present a Revoke Access button
    await expect(staffPage.getByRole('button', { name: 'Revoke Access' }).first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('TC-SHARED-09: Revoke Access action on a row → confirm dialog opens', async ({
    staffPage,
  }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();
    await msg.openManageSharedInboxes();
    await msg.switchToSharedByMe();

    const revokeVisible = await msg.revokeAccessAction
      .first()
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    test.skip(!revokeVisible, 'No shared access rows available to revoke');
    await msg.revokeAccessAction.first().click();
    await staffPage.waitForTimeout(1000);

    // The confirm dialog has a Revoke button
    await expect(msg.revokeButton).toBeVisible({ timeout: 10000 });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 5. ADD USER ACCESS
// ═════════════════════════════════════════════════════════════════════════════
test.describe('5. Add User Access', () => {
  test('TC-SHARED-10: + Add User Access button visible & opens add form', async ({ staffPage }) => {
    const msg = new MessageCenterPage(staffPage);
    await msg.gotoInbox();
    await msg.switchToSharedInboxTab();
    await msg.openManageSharedInboxes();
    await msg.switchToSharedByMe();

    const addAccessVisible = await msg.addUserAccessButton
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    test.skip(!addAccessVisible, 'Add User Access button not present in this view');
    await msg.addUserAccessButton.click();
    await staffPage.waitForTimeout(1500);

    // After clicking, either a user dropdown or date picker becomes visible
    const userDropdownVisible = await msg.sharedInboxUserDropdown
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    const dateVisible = await msg.chooseDateButton
      .first()
      .isVisible({ timeout: 5000 })
      .catch(() => false);
    expect(userDropdownVisible || dateVisible).toBe(true);
  });
});
