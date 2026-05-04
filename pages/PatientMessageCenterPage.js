const { BasePage } = require('./BasePage');

/**
 * PatientMessageCenterPage — Patient portal Communications > Messages module.
 *
 * Portal:        patient.qa.joiviva.org
 * Inbox URL:     /messages/inbox  (NOT /patient/communications/messages — different from provider!)
 * Tabs:          Inbox | Groups  (no Shared Inbox)
 * Sidebar:       Inbox | Sent | Bookmarks | Archive | Bin  (no Drafts, no Documents)
 *
 * The compose form is simpler than the provider side — only To, Subject,
 * Message. No Patient/Type/Priority/CC/Save-to-Chart fields.
 */
class PatientMessageCenterPage extends BasePage {
  constructor(page) {
    super(page);

    // ─── TABS ────────────────────────────────────────────────────────────────
    this.tabInbox = page.getByRole('tab', { name: 'Inbox', exact: true });
    this.tabGroups = page.getByRole('tab', { name: 'Groups' });

    // ─── SIDEBAR ─────────────────────────────────────────────────────────────
    this.sidebarInbox = page.getByText('Inbox', { exact: true });
    this.sidebarSent = page.getByText('Sent', { exact: true });
    this.sidebarBookmarks = page.getByText('Bookmarks', { exact: true });
    this.sidebarArchive = page.getByText('Archive', { exact: true });
    this.sidebarBin = page.getByText('Bin', { exact: true });

    // ─── MESSAGE LIST ────────────────────────────────────────────────────────
    // Patient portal labels this button as "+ New" (vs provider's "New Message")
    this.newMessageButton = page
      .getByRole('button', { name: /^(\+\s*)?New(\s*Message)?$/i })
      .first();
    this.searchInput = page.getByRole('textbox', { name: /search by subject/i });
    this.emptyState = page.getByText(/no messages|no results|no threads/i);

    // ─── COMPOSE DRAWER ─────────────────────────────────────────────────────
    // Patient drawer says "Compose Message" (NOT "Compose New Message" like provider)
    this.composeTitle = page.getByText(/^compose message$/i).first();
    this.composeCloseButton = page.getByRole('button', { name: 'close', exact: true });

    // Patient compose has fewer fields than provider — only To, Subject, Content
    this.toCombobox = page.getByRole('combobox', { name: /^search and select$/i }).first();
    this.subjectInput = page.getByRole('textbox', { name: /enter message subject/i });
    this.messageBody = page.locator('.ql-editor').first();

    // Buttons
    this.attachFileButton = page.getByRole('button', { name: 'Attach File' });
    this.sendButton = page.getByRole('button', { name: 'Send' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });

    // ─── DETAIL PANEL — ACTIONS ─────────────────────────────────────────────
    this.printAction = page.getByRole('button', { name: 'Print' });
    this.markAsReadAction = page.getByRole('button', { name: 'Mark as read' });
    this.markAsUnreadAction = page.getByRole('button', { name: 'Mark as unread' });
    this.archiveAction = page.getByRole('button', { name: /^Archive$/ });
    this.deleteAction = page.getByRole('button', { name: 'Delete' }).or(page.getByTitle('Delete'));
    this.bookmarkAction = page.getByRole('button', { name: 'Add Bookmark' }).or(
      page.getByRole('button', { name: 'Bookmark' }).first()
    );

    // Thread actions (above message body)
    this.replyButton = page.getByRole('button', { name: 'Reply', exact: true });
    this.replyAllButton = page.getByRole('button', { name: 'Reply all' });
    this.forwardButton = page.getByRole('button', { name: 'Forward' });

    // Toast
    this.snackbar = page.locator('[role="alert"]').or(page.locator('[class*="MuiSnackbar"]')).first();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // NAVIGATION
  // ═══════════════════════════════════════════════════════════════════════════

  /** Direct navigation to patient Inbox */
  async gotoInbox() {
    const base = process.env.PATIENT_BASE_URL || 'https://patient.qa.joiviva.org';
    await this.page.goto(base + '/messages/inbox');
    await this.waitForInboxLoaded();
  }

  async waitForInboxLoaded() {
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    // Either New Message or sidebar Inbox should be visible
    await Promise.any([
      this.newMessageButton.waitFor({ state: 'visible', timeout: 15000 }),
      this.sidebarInbox.first().waitFor({ state: 'visible', timeout: 15000 }),
    ]).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SIDEBAR
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * @param {'inbox'|'sent'|'bookmarks'|'archive'|'bin'} folder
   */
  async openFolder(folder) {
    const map = {
      inbox: this.sidebarInbox,
      sent: this.sidebarSent,
      bookmarks: this.sidebarBookmarks,
      archive: this.sidebarArchive,
      bin: this.sidebarBin,
    };
    const target = map[folder.toLowerCase()];
    if (!target) {
      throw new Error(`Unknown patient folder: ${folder}`);
    }
    await target.first().click();
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MESSAGE LIST
  // ═══════════════════════════════════════════════════════════════════════════

  async search(query) {
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1500);
  }

  async clearSearch() {
    await this.searchInput.fill('');
    await this.page.waitForTimeout(1000);
  }

  async openMessageBySubject(subject) {
    const row = this.page.getByText(subject, { exact: false }).first();
    await row.waitFor({ state: 'visible', timeout: 15000 });
    await row.click();
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  }

  async hasMessageWithSubject(subject) {
    return await this.page
      .getByText(subject, { exact: false })
      .first()
      .isVisible()
      .catch(() => false);
  }

  /** Wait for a specific subject to appear, with periodic refreshes */
  async waitForMessageWithSubject(subject, { timeout = 30000, refreshEvery = 5000 } = {}) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await this.hasMessageWithSubject(subject)) return true;
      await this.page.waitForTimeout(Math.min(refreshEvery, deadline - Date.now()));
      // Soft refresh
      await this.sidebarInbox.first().click().catch(() => {});
    }
    return false;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // COMPOSE (simpler than provider — only To/Subject/Body)
  // ═══════════════════════════════════════════════════════════════════════════

  async openCompose() {
    await this.newMessageButton.click();
    await this.composeTitle.waitFor({ state: 'visible', timeout: 10000 });
  }

  async selectRecipient(name) {
    await this.toCombobox.click();
    await this.toCombobox.fill(name);
    await this.page.waitForTimeout(1500);
    const option = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await option.waitFor({ state: 'visible', timeout: 10000 });
    await option.click();
    // Autocomplete auto-closes after option-click. No Tab/Escape — those trigger
    // a Save Draft confirmation prompt that blocks subsequent fields.
    await this.page.waitForTimeout(400);
  }

  async fillSubject(subject) {
    await this.subjectInput.fill(subject);
  }

  async fillBody(body) {
    await this.messageBody.click();
    await this.messageBody.fill(body);
  }

  async clickSend() {
    await this.sendButton.click();
  }

  async closeCompose() {
    await this.composeCloseButton.click();
  }

  /**
   * Compose and send. Patient compose only needs to/subject/body.
   * @param {object} opts
   * @param {string} opts.to
   * @param {string} opts.subject
   * @param {string} opts.body
   */
  async composeAndSend(opts) {
    await this.openCompose();
    await this.selectRecipient(opts.to);
    await this.fillSubject(opts.subject);
    await this.fillBody(opts.body);
    await this.clickSend();
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DETAIL PANEL ACTIONS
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

  async clickPrintAndGetPopup() {
    const popupPromise = this.page.waitForEvent('popup');
    await this.printAction.click();
    return await popupPromise;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // HELPERS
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
}

module.exports = { PatientMessageCenterPage };
