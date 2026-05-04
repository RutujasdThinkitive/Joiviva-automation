const { BasePage } = require('./BasePage');

/**
 * MessageCenterPage — Provider/Staff portal Communications > Messages module.
 *
 * Portal:        portal.qa.joiviva.org
 * Inbox URL:     /provider/communications/messages/inbox
 * Tabs:          Inbox | Shared Inbox | Groups
 * Sidebar:       Inbox (Messages, Documents) | Sent | Drafts | Bookmarks | Archive | Bin
 *
 * Selector strategy: getByRole/getByLabel first. The dev codebase has no
 * data-testid attributes, but aria-labels and roles are well-defined.
 */
class MessageCenterPage extends BasePage {
  constructor(page) {
    super(page);

    // ─── TOP NAV ─────────────────────────────────────────────────────────────
    this.navCommunications = page.getByRole('link', { name: 'Communications' })
      .or(page.getByText('Communications', { exact: true }));

    // ─── TABS ────────────────────────────────────────────────────────────────
    this.tabInbox = page.getByRole('tab', { name: 'Inbox', exact: true });
    this.tabSharedInbox = page.getByRole('tab', { name: 'Shared Inbox' });
    this.tabGroups = page.getByRole('tab', { name: 'Groups' });

    // ─── SIDEBAR ─────────────────────────────────────────────────────────────
    // The Inbox accordion expands to show Messages + Documents.
    this.sidebarInboxAccordion = page.locator('div').filter({ hasText: /^Inbox$/ }).first();
    this.sidebarMessages = page.getByText('Messages', { exact: true });
    this.sidebarDocuments = page.getByText('Documents', { exact: true });
    this.sidebarSent = page.getByText('Sent', { exact: true });
    this.sidebarDrafts = page.getByText('Drafts', { exact: true });
    this.sidebarBookmarks = page.getByText('Bookmarks', { exact: true });
    this.sidebarArchive = page.getByText('Archive', { exact: true });
    this.sidebarBin = page.getByText('Bin', { exact: true });

    // ─── MESSAGE LIST ────────────────────────────────────────────────────────
    this.newMessageButton = page.getByRole('button', { name: 'New Message' });
    this.searchInput = page.getByRole('textbox', { name: /search by subject/i });
    this.messageRows = page.locator('[class*="MuiListItem"]').or(
      page.locator('[role="listitem"]')
    );
    this.emptyState = page.getByText(/no messages|no results|no threads/i);

    // ─── COMPOSE DRAWER ─────────────────────────────────────────────────────
    this.composeTitle = page.getByText(/compose new message/i).first();
    this.composeDrawer = this.composeTitle.locator('..');
    this.composeCloseButton = page.getByRole('button', { name: 'close', exact: true });

    // Form fields — Compose
    this.toCombobox = page.getByRole('combobox', { name: 'Search and Select Clinician/' }).first();
    this.ccCombobox = page.getByRole('combobox', { name: 'Search and Select Clinician/' }).nth(1);
    this.patientCombobox = page.getByRole('combobox', { name: 'Search and Select Patient' });
    this.messageTypeDropdown = page.getByRole('combobox', { name: 'Select' }).nth(1);
    this.priorityDropdown = page.getByRole('combobox', { name: 'Select' }).nth(2);
    this.subjectInput = page.getByRole('textbox', { name: 'Enter Subject' });
    this.messageBody = page.locator('.ql-editor').first();
    this.saveToChartCheckbox = page.getByRole('checkbox', { name: /save to chart/i });
    this.disableRepliesCheckbox = page.getByRole('checkbox', { name: /disable further replies/i });

    // Compose footer buttons
    this.attachFileButton = page.getByRole('button', { name: 'Attach File' });
    this.saveAsDraftButton = page.getByRole('button', { name: 'Save as Draft' });
    this.sendButton = page.getByRole('button', { name: 'Send' });
    this.discardButton = page.getByRole('button', { name: 'Discard' });

    // Tasks section in compose
    this.newTaskButton = page.getByRole('button', { name: 'New Task' });

    // ─── DETAIL PANEL — TOP-RIGHT ACTIONS ───────────────────────────────────
    this.saveToChartAction = page.getByRole('button', { name: 'Save to Chart' });
    this.printAction = page.getByRole('button', { name: 'Print' });
    this.markAsReadAction = page.getByRole('button', { name: 'Mark as read' });
    this.markAsUnreadAction = page.getByRole('button', { name: 'Mark as unread' });
    this.archiveAction = page.getByRole('button', { name: /^Archive$/ });
    this.unarchiveAction = page.getByRole('button', { name: /^Unarchive$/ });
    this.deleteAction = page.getByRole('button', { name: 'Delete' }).or(page.getByTitle('Delete'));
    this.bookmarkAction = page.getByRole('button', { name: 'Add Bookmark' }).or(
      page.getByRole('button', { name: 'Bookmark' }).first()
    );
    this.removeBookmarkAction = page.getByRole('button', { name: 'Remove Bookmark' });

    // ─── DETAIL PANEL — THREAD ACTIONS (above message body) ─────────────────
    this.replyButton = page.getByRole('button', { name: 'Reply', exact: true });
    this.replyAllButton = page.getByRole('button', { name: 'Reply all' });
    this.forwardButton = page.getByRole('button', { name: 'Forward' });

    // ─── PRIORITY BADGE ─────────────────────────────────────────────────────
    this.highPriorityBadge = page.getByText('HIGH', { exact: true });
    this.lowPriorityBadge = page.getByText('LOW', { exact: true });
    this.mediumPriorityBadge = page.getByText('MEDIUM', { exact: true });

    // ─── TOAST / SNACKBAR ────────────────────────────────────────────────────
    this.snackbar = page.locator('[role="alert"]').or(page.locator('[class*="MuiSnackbar"]')).first();

    // ─── SHARED INBOX TAB ────────────────────────────────────────────────────
    this.sharedInboxUserDropdown = page.getByRole('combobox', { name: 'Search and Select User' });
    this.manageSharedInboxesButton = page.getByRole('button', { name: 'Manage Shared Inboxes' });
    this.requestUserAccessButton = page.getByRole('button', { name: '+ Request User Access' });
    this.addUserAccessButton = page.getByRole('button', { name: '+ Add User Access' });
    this.requestAccessSubmitButton = page.getByRole('button', { name: 'Request Access' }).first();
    this.revokeButton = page.getByRole('button', { name: 'Revoke', exact: true });
    this.sharedByMeTab = page.getByText('Shared By Me');
    this.editAccessAction = page.getByLabel('Edit Access');
    this.revokeAccessAction = page.getByLabel('Revoke Access');
    this.chooseDateButton = page.getByRole('button', { name: 'Choose date' });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // NAVIGATION
  // ═══════════════════════════════════════════════════════════════════════════

  /** Direct navigation to provider Inbox via URL */
  async gotoInbox() {
    const base =
      process.env.PROVIDER_BASE_URL || process.env.BASE_URL || 'https://portal.qa.joiviva.org';
    await this.page.goto(base + '/provider/communications/messages/inbox');
    await this.waitForInboxLoaded();
  }

  /** Navigate via top-nav click instead of URL */
  async navigateToMessages() {
    await this.navCommunications.click();
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.waitForInboxLoaded();
  }

  /** Wait for inbox content to be ready (list visible OR empty state) */
  async waitForInboxLoaded() {
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    // Either the New Message button is visible (inbox loaded) or we wait briefly
    await this.newMessageButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TABS
  // ═══════════════════════════════════════════════════════════════════════════

  async switchToInboxTab() {
    await this.tabInbox.click();
  }

  async switchToSharedInboxTab() {
    await this.tabSharedInbox.click();
  }

  async switchToGroupsTab() {
    await this.tabGroups.click();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SIDEBAR NAVIGATION
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Click a sidebar folder by name.
   * @param {'messages'|'documents'|'sent'|'drafts'|'bookmarks'|'archive'|'bin'} folder
   */
  async openFolder(folder) {
    const map = {
      messages: this.sidebarMessages,
      documents: this.sidebarDocuments,
      sent: this.sidebarSent,
      drafts: this.sidebarDrafts,
      bookmarks: this.sidebarBookmarks,
      archive: this.sidebarArchive,
      bin: this.sidebarBin,
    };
    const target = map[folder.toLowerCase()];
    if (!target) {
      throw new Error(`Unknown folder: ${folder}`);
    }
    await target.first().click();
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    // Folder list loads asynchronously — wait for any "Loading…" / "Updating…" indicator to clear.
    const loading = this.page.getByText(/^(Updating|Loading messages)\.{3}$/);
    await loading.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    // Small settle to allow the list to populate after the spinner hides
    await this.page.waitForTimeout(800);
  }

  /**
   * Defensive: if the "Save Draft?" confirmation modal is visible, dismiss it
   * by clicking Discard. Useful as a safety net inside form-fill methods if a
   * stray Escape/Tab/click-outside accidentally triggered it.
   */
  async dismissSaveDraftModalIfVisible() {
    const modalTitle = this.page.getByText('Save Draft?', { exact: true });
    if (await modalTitle.isVisible({ timeout: 300 }).catch(() => false)) {
      await this.page.getByRole('button', { name: 'Discard', exact: true }).click().catch(() => {});
      await this.page.waitForTimeout(500);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MESSAGE LIST
  // ═══════════════════════════════════════════════════════════════════════════

  /** Search messages by subject or participant */
  async search(query) {
    await this.searchInput.fill(query);
    // Debounce — search is async
    await this.page.waitForTimeout(1500);
  }

  async clearSearch() {
    await this.searchInput.fill('');
    await this.page.waitForTimeout(1000);
  }

  /** Open a message by its visible subject text */
  async openMessageBySubject(subject) {
    const row = this.page.getByText(subject, { exact: false }).first();
    await row.waitFor({ state: 'visible', timeout: 15000 });
    await row.click();
    // Wait for detail panel to render
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  }

  /** Returns true if a message with the given subject is visible in the current list */
  async hasMessageWithSubject(subject) {
    return await this.page
      .getByText(subject, { exact: false })
      .first()
      .isVisible()
      .catch(() => false);
  }

  /** Wait until a message with the given subject is visible (with retry/refresh) */
  async waitForMessageWithSubject(subject, { timeout = 30000, refreshEvery = 5000 } = {}) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await this.hasMessageWithSubject(subject)) return true;
      await this.page.waitForTimeout(Math.min(refreshEvery, deadline - Date.now()));
      // Soft refresh: re-trigger inbox load by clicking sidebar
      await this.sidebarMessages.first().click().catch(() => {});
    }
    return false;
  }

  /**
   * Wait for a message subject to appear in the *current* list view, without
   * navigating. Use this after `search()` or for one-shot in-place checks.
   * Auto-retries the locator visibility check.
   */
  async waitForMessageInList(subject, { timeout = 15000 } = {}) {
    return await this.page
      .getByText(subject, { exact: false })
      .first()
      .waitFor({ state: 'visible', timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Wait for a message subject to appear in a specific folder, forcing a real
   * data re-fetch on each retry by navigating away (Messages) and back.
   *
   * Use this for verification *after* an action (archive/delete/bookmark/send)
   * — clicking the same folder twice doesn't always re-fetch from the backend
   * due to client-side caching.
   *
   * @param {string} subject — substring to match
   * @param {'messages'|'documents'|'sent'|'drafts'|'bookmarks'|'archive'|'bin'} folder
   * @param {object} [opts]
   * @param {number} [opts.timeout=45000]
   * @param {number} [opts.refreshEvery=3000]
   */
  async waitForMessageInFolder(subject, folder, { timeout = 45000, refreshEvery = 3000 } = {}) {
    const deadline = Date.now() + timeout;
    // First-time navigation to the target folder
    await this.openFolder(folder);
    while (Date.now() < deadline) {
      if (await this.hasMessageWithSubject(subject)) return true;
      await this.page.waitForTimeout(Math.min(refreshEvery, deadline - Date.now()));
      // Force a fresh fetch: bounce through Messages then back to the target.
      // Skip the bounce if we *are* messages already.
      if (folder !== 'messages') {
        await this.openFolder('messages').catch(() => {});
      }
      await this.openFolder(folder).catch(() => {});
    }
    return false;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // COMPOSE
  // ═══════════════════════════════════════════════════════════════════════════

  async openCompose() {
    await this.newMessageButton.click();
    await this.composeTitle.waitFor({ state: 'visible', timeout: 10000 });
  }

  /** Select a recipient in the To field. Falls back to keyboard nav if option click misses. */
  async selectRecipient(name) {
    await this.toCombobox.click();
    await this.toCombobox.fill(name);
    await this.page.waitForTimeout(2000);
    const option = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    if (await option.isVisible({ timeout: 5000 }).catch(() => false)) {
      await option.click();
    } else {
      // Fallback: arrow-down + enter selects first match — works when option
      // click misses or the option list is rendered differently
      await this.page.keyboard.press('ArrowDown');
      await this.page.keyboard.press('Enter');
    }
    await this.page.waitForTimeout(500);
  }

  /** Select a patient in the Patient field with keyboard fallback */
  async selectPatient(name) {
    await this.patientCombobox.click();
    await this.patientCombobox.fill(name);
    await this.page.waitForTimeout(2000);
    const option = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    if (await option.isVisible({ timeout: 5000 }).catch(() => false)) {
      await option.click();
    } else {
      await this.page.keyboard.press('ArrowDown');
      await this.page.keyboard.press('Enter');
    }
    await this.page.waitForTimeout(500);
  }

  /** Add a CC recipient with keyboard fallback (option click can miss) */
  async selectCcRecipient(name) {
    await this.ccCombobox.click();
    await this.ccCombobox.fill(name);
    await this.page.waitForTimeout(2000);
    const option = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    if (await option.isVisible({ timeout: 5000 }).catch(() => false)) {
      await option.click();
    } else {
      await this.page.keyboard.press('ArrowDown');
      await this.page.keyboard.press('Enter');
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * @param {'Message'|'Documents'} type
   */
  async selectMessageType(type) {
    await this.messageTypeDropdown.click();
    await this.page.getByRole('option', { name: type, exact: true }).click();
  }

  /**
   * @param {'Low'|'Medium'|'Urgent'|'High'} priority
   */
  async selectPriority(priority) {
    await this.priorityDropdown.click();
    await this.page.getByRole('option', { name: priority, exact: true }).click();
  }

  async fillSubject(subject) {
    await this.subjectInput.fill(subject);
  }

  async fillBody(body) {
    await this.messageBody.click();
    await this.messageBody.fill(body);
  }

  async toggleSaveToChart() {
    await this.saveToChartCheckbox.check();
  }

  async toggleDisableReplies() {
    await this.disableRepliesCheckbox.check();
  }

  async clickSend() {
    await this.sendButton.click();
  }

  async clickSaveAsDraft() {
    await this.saveAsDraftButton.click();
  }

  async clickDiscard() {
    await this.discardButton.click();
  }

  async closeCompose() {
    await this.composeCloseButton.click();
  }

  /**
   * Compose and send a complete message.
   * @param {object} opts
   * @param {string}  opts.to - Recipient name
   * @param {string} [opts.cc] - Optional CC recipient
   * @param {string} [opts.patient] - Patient name (provider compose only)
   * @param {string} [opts.messageType='Message'] - 'Message' or 'Documents'
   * @param {string} [opts.priority='Medium'] - 'Low' | 'Medium' | 'Urgent' | 'High'
   * @param {string}  opts.subject - Subject line
   * @param {string}  opts.body - Message body text
   * @param {boolean} [opts.saveToChart=false]
   * @param {boolean} [opts.disableReplies=false]
   */
  async composeAndSend(opts) {
    await this.openCompose();
    await this.selectRecipient(opts.to);
    // The form auto-fills the Patient field when the recipient is a patient.
    // Only call selectPatient explicitly if a *different* patient is wanted.
    if (opts.patient && opts.patient !== opts.to) {
      await this.selectPatient(opts.patient);
    }
    await this.dismissSaveDraftModalIfVisible();
    await this.selectMessageType(opts.messageType || 'Message');
    await this.selectPriority(opts.priority || 'Medium');
    if (opts.cc) await this.selectCcRecipient(opts.cc);
    await this.fillSubject(opts.subject);
    await this.fillBody(opts.body);
    if (opts.saveToChart) await this.toggleSaveToChart();
    if (opts.disableReplies) await this.toggleDisableReplies();
    await this.clickSend();
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  }

  /**
   * Compose and save as draft (does NOT send).
   * Same opts as composeAndSend (subject and body required).
   */
  async composeAndSaveDraft(opts) {
    await this.openCompose();
    if (opts.to) await this.selectRecipient(opts.to);
    if (opts.patient) await this.selectPatient(opts.patient);
    if (opts.messageType) await this.selectMessageType(opts.messageType);
    if (opts.priority) await this.selectPriority(opts.priority);
    if (opts.subject) await this.fillSubject(opts.subject);
    if (opts.body) await this.fillBody(opts.body);
    await this.clickSaveAsDraft();
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DETAIL PANEL ACTIONS (operate on currently-open message)
  // ═══════════════════════════════════════════════════════════════════════════

  async clickReply() {
    await this.replyButton.click();
    await this.composeTitle.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  }

  async clickReplyAll() {
    await this.replyAllButton.click();
    await this.composeTitle.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  }

  async clickForward() {
    await this.forwardButton.click();
    await this.composeTitle.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  }

  async clickArchive() {
    await this.archiveAction.click();
  }

  async clickDelete() {
    await this.deleteAction.first().click();
  }

  async clickBookmark() {
    await this.bookmarkAction.first().click();
  }

  async clickMarkAsRead() {
    await this.markAsReadAction.click();
  }

  async clickMarkAsUnread() {
    await this.markAsUnreadAction.click();
  }

  async clickSaveToChart() {
    await this.saveToChartAction.click();
  }

  /** Click Print and return the popup page */
  async clickPrintAndGetPopup() {
    const popupPromise = this.page.waitForEvent('popup');
    await this.printAction.click();
    return await popupPromise;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // COMPOSE — EXTRA ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Click the X close button at the top-right of the compose drawer. With
   * unsaved changes this triggers the "Save Draft?" confirmation modal.
   */
  async clickComposeClose() {
    await this.composeCloseButton.click();
  }

  /** Click "Discard" in the Save Draft modal */
  async confirmDiscard() {
    await this.page.getByRole('button', { name: 'Discard', exact: true }).click();
  }

  /** Click "Save as Draft" in the Save Draft modal (different from compose footer button) */
  async confirmSaveAsDraftFromModal() {
    // The modal has its own Save as Draft button — the second one on the page
    const modalSaveDraft = this.page
      .getByText('Save Draft?', { exact: true })
      .locator('..')
      .getByRole('button', { name: 'Save as Draft' });
    await modalSaveDraft.click();
  }

  /**
   * Attach a file via the compose Attach File button.
   * Uses Playwright's file chooser pattern — opens picker, picks file, closes.
   */
  async attachFile(absolutePath) {
    const fileChooserPromise = this.page.waitForEvent('filechooser');
    await this.attachFileButton.click();
    const chooser = await fileChooserPromise;
    await chooser.setFiles(absolutePath);
  }

  /**
   * In the Forward drawer, select a recipient by name (the option uses a
   * checkbox-style multi-select).
   */
  async selectForwardRecipient(name) {
    // Forward uses a different recipient combobox — same role/name pattern
    const combobox = this.page
      .getByRole('combobox', { name: 'Search and Select Clinician/' })
      .first();
    await combobox.click();
    await combobox.fill(name);
    await this.page.waitForTimeout(1500);
    const option = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await option.waitFor({ state: 'visible', timeout: 10000 });
    // Forward options are checkboxes — click the checkbox if present, else click option
    const checkbox = option.getByRole('checkbox');
    if (await checkbox.isVisible({ timeout: 1000 }).catch(() => false)) {
      await checkbox.check();
    } else {
      await option.click();
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * Click the Forward submit button at the bottom of the Forward drawer.
   * Distinct from the top-bar Forward action button.
   */
  async submitForward() {
    // The Forward drawer has a "Forward" send button at the bottom right
    const submitBtn = this.page.getByRole('button', { name: 'Forward' }).last();
    await submitBtn.click();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // HELPERS / ASSERTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  async getSnackbarText(timeout = 8000) {
    try {
      await this.snackbar.waitFor({ state: 'visible', timeout });
      return (await this.snackbar.textContent()) || '';
    } catch {
      return null;
    }
  }

  async isComposeDrawerVisible() {
    return await this.composeTitle.isVisible().catch(() => false);
  }

  /** Returns true if Reply button is visible (i.e., a message is open and not reply-disabled) */
  async isReplyAvailable() {
    return await this.replyButton.isVisible().catch(() => false);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SHARED INBOX TAB
  // ═══════════════════════════════════════════════════════════════════════════

  /** Switch to the Shared Inbox tab */
  async switchToSharedInboxTab() {
    await this.tabSharedInbox.click();
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    // Wait for an actual signal of readiness — the Manage button is the
    // tab-specific anchor that confirms the Shared Inbox view rendered.
    await this.manageSharedInboxesButton
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});
  }

  /**
   * Select a user from the Shared Inbox user dropdown.
   * Uses typeahead (search-first) since the dropdown is a typeahead.
   * @param {string} name - Partial match against user name in option list
   */
  async selectSharedInboxUser(name) {
    await this.sharedInboxUserDropdown.click();
    await this.sharedInboxUserDropdown.fill(name);
    const option = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await option.waitFor({ state: 'visible', timeout: 8000 });
    await option.click();
  }

  /** Open the Manage Shared Inboxes dialog */
  async openManageSharedInboxes() {
    await this.manageSharedInboxesButton.click();
    // Dialog title is the readiness signal
    await this.page
      .getByText('All Shared Inbox Access', { exact: false })
      .first()
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});
  }

  /** Click the "+ Request User Access" button to open the request form */
  async openRequestUserAccess() {
    await this.requestUserAccessButton.click();
    // Wait for the form's user dropdown to appear
    await this.sharedInboxUserDropdown
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});
  }

  /**
   * Request access to a user's inbox. Uses today and tomorrow as default dates
   * if not provided. Date format expected: a day of month visible in the picker.
   */
  async submitAccessRequest(userName, startDay, endDay) {
    // 1. Pick the user
    await this.sharedInboxUserDropdown.click();
    await this.page.waitForTimeout(1000);
    const option = this.page.getByRole('option', { name: new RegExp(userName, 'i') }).first();
    if (await option.isVisible({ timeout: 5000 }).catch(() => false)) {
      await option.click();
    } else {
      await this.page.keyboard.press('ArrowDown');
      await this.page.keyboard.press('Enter');
    }
    await this.page.waitForTimeout(500);

    // 2. Pick start date
    await this.chooseDateButton.first().click();
    await this.page.waitForTimeout(800);
    if (startDay) {
      await this.page
        .getByRole('gridcell', { name: String(startDay), exact: true })
        .click()
        .catch(() => {});
    } else {
      // Click the first available enabled date
      await this.page.getByRole('gridcell').filter({ hasText: /^\d+$/ }).first().click();
    }
    await this.page.waitForTimeout(500);

    // 3. Pick end date
    await this.chooseDateButton.nth(1).click();
    await this.page.waitForTimeout(800);
    if (endDay) {
      await this.page
        .getByRole('gridcell', { name: String(endDay), exact: true })
        .click()
        .catch(() => {});
    } else {
      await this.page.getByRole('gridcell').filter({ hasText: /^\d+$/ }).last().click();
    }
    await this.page.waitForTimeout(500);

    // 4. Submit
    await this.requestAccessSubmitButton.click();
    await this.page.waitForTimeout(1500);
  }

  /** Switch to "Shared By Me" tab inside Manage Shared Inboxes dialog */
  async switchToSharedByMe() {
    await this.sharedByMeTab.click();
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { MessageCenterPage };
