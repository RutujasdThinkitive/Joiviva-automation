const { BasePage } = require('./BasePage');

/**
 * GroupsPage — Provider/Staff portal Communications > Messages > Groups module.
 *
 * Portal:        portal.qa.joiviva.org
 * URL:           /provider/communications/messages/groups
 * Tab strip:     Inbox | Shared Inbox | Groups
 * Sidebar:       Groups | Bookmarks | Archive | Bin
 *
 * Selector strategy: getByRole/getByText first; falls back to icon-position when
 * an element has no accessible name (icon-only buttons in row hover actions).
 */
class GroupsPage extends BasePage {
  constructor(page) {
    super(page);

    // ─── TOP NAV / TABS ──────────────────────────────────────────────────────
    this.tabInbox = page.getByRole('tab', { name: 'Inbox', exact: true });
    this.tabSharedInbox = page.getByRole('tab', { name: 'Shared Inbox' });
    this.tabGroups = page.getByRole('tab', { name: 'Groups' });

    // ─── LEFT RAIL ───────────────────────────────────────────────────────────
    this.createNewGroupButton = page.getByRole('button', { name: /Create New Group/i });
    this.sidebarGroups = page.getByText('Groups', { exact: true });
    this.sidebarBookmarks = page.getByText('Bookmarks', { exact: true });
    this.sidebarArchive = page.getByText('Archive', { exact: true });
    this.sidebarBin = page.getByText('Bin', { exact: true });

    // ─── GROUP LIST ──────────────────────────────────────────────────────────
    this.groupsHeader = page.getByText('Groups', { exact: true });
    this.searchInput = page.getByPlaceholder(/Search by group name/i);
    this.emptyStateNoGroups = page.getByText(/^No groups$/i).first();
    this.rightPaneEmptyState = page.getByText(/Select a group to view messages/i);

    // ─── CONVERSATION PANE — HEADER ──────────────────────────────────────────
    // Confirmed accessible names from the rendered DOM:
    //   "View group details" | "Edit group" | "Add participants"
    this.viewMembersIcon = page.getByRole('button', { name: 'View group details' });
    this.editGroupIcon = page.getByRole('button', { name: 'Edit group' });
    this.addMembersIcon = page.getByRole('button', { name: 'Add participants' });

    // ─── CONVERSATION PANE — MESSAGE THREAD ──────────────────────────────────
    this.conversationLabel = page.getByText('Conversation', { exact: true });
    this.systemEventLine = page.getByText(/was (added|removed) (to|from) the group/i);

    // ─── COMPOSER ────────────────────────────────────────────────────────────
    this.messageInput = page.getByPlaceholder(/Type your message/i);
    // Composer icons live below the message input. Paperclip = attachment;
    // their accessible names may not match generic "attach" — also try icon-class fallback.
    this.attachIcon = page.getByRole('button', { name: /attach/i }).first()
      .or(page.locator('[aria-label*="attach" i], [aria-label*="file" i], [data-testid*="attach" i]').first())
      .or(page.locator('button svg[class*="paperclip" i]').locator('..').first());
    this.boldButton = page.getByRole('button', { name: /^bold$/i }).first()
      .or(page.locator('button[aria-label*="bold" i]').first())
      .or(page.locator('button:has-text("B")').first());
    this.emojiIcon = page.getByRole('button', { name: /emoji/i }).first()
      .or(page.locator('[aria-label*="emoji" i], [aria-label*="smiley" i]').first());
    this.sendButton = page.getByRole('button', { name: 'Send', exact: true });

    // ─── CREATE GROUP FORM ───────────────────────────────────────────────────
    // Modal: "Create New Group"
    // Group Name input: placeholder "Enter Group Name"
    // Members field: placeholder "Search and Select Clinician/Staff/Patient" (typeahead)
    // Footer: Cancel | Save (Save disabled until form valid)
    this.createGroupModalTitle = page.getByText('Create New Group', { exact: true });
    this.groupNameInput = page.getByPlaceholder(/Enter Group Name/i);
    this.membersCombobox = page.getByPlaceholder(/Search and Select Clinician/i);
    this.createSubmitButton = page.getByRole('button', { name: /^Save$/, exact: true });
    this.createCancelButton = page.getByRole('button', { name: /^Cancel$/, exact: true });

    // ─── EDIT / MEMBERS DRAWER ───────────────────────────────────────────────
    this.editGroupTitle = page.getByText(/Edit Group|Group Settings/i).first();
    this.confirmDialog = page.getByRole('dialog')
      .or(page.locator('[role="alertdialog"]'));
    this.confirmYesButton = page.getByRole('button', {
      name: /^(Confirm|Yes|Delete|Remove|OK|Archive)$/i,
    }).first();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // NAVIGATION
  // ═══════════════════════════════════════════════════════════════════════════

  /** Direct nav to provider Groups view */
  async gotoGroups() {
    const base =
      process.env.PROVIDER_BASE_URL || process.env.BASE_URL || 'https://portal.qa.joiviva.org';
    await this.page.goto(base + '/provider/communications/messages/groups');
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.createNewGroupButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  async switchToGroupsTab() {
    await this.tabGroups.click();
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    // Wait for tab-specific anchor: the Create button only renders on Groups tab
    await this.createNewGroupButton
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});
  }

  /**
   * Open a sidebar folder by name.
   * @param {'groups'|'bookmarks'|'archive'|'bin'} folder
   */
  async openFolder(folder) {
    const map = {
      groups: this.sidebarGroups,
      bookmarks: this.sidebarBookmarks,
      archive: this.sidebarArchive,
      bin: this.sidebarBin,
    };
    const target = map[folder.toLowerCase()];
    if (!target) throw new Error(`Unknown folder: ${folder}`);
    await target.first().click();
    // Wait for any "Loading…" indicator to clear and search box to be ready
    await this.page
      .getByText(/^Loading|^Updating/)
      .first()
      .waitFor({ state: 'hidden', timeout: 5000 })
      .catch(() => {});
    await this.searchInput.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // GROUP LIST
  // ═══════════════════════════════════════════════════════════════════════════

  /** Locator for a group row by name */
  groupRow(groupName) {
    return this.page.getByRole('row').filter({ hasText: groupName }).first()
      .or(this.page.getByText(groupName, { exact: false }).first());
  }

  /** Open a group by clicking its row */
  async openGroup(groupName) {
    const row = this.page.getByText(groupName, { exact: false }).first();
    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row.click();
    // Conversation header is the readiness signal — composer should be visible
    await this.messageInput.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  }

  async search(query) {
    await this.searchInput.click();
    await this.searchInput.fill(query);
    // Search debounce — wait for network response or settle
    await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  }

  async clearSearch() {
    await this.searchInput.fill('');
    await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CREATE GROUP
  // ═══════════════════════════════════════════════════════════════════════════

  async openCreateGroupForm() {
    await this.createNewGroupButton.click();
    // Wait for modal title — readiness signal
    await this.createGroupModalTitle
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});
    await this.groupNameInput.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  }

  /**
   * Create a group with a name and a single member.
   * The members combobox is a multi-select with checkbox options — selecting one
   * does NOT close the dropdown, so we must explicitly collapse it before
   * clicking Save (otherwise the listbox overlay intercepts the click).
   *
   * @param {string} name
   * @param {string} memberSearchTerm - typeahead search term to find a member
   */
  async createGroup(name, memberSearchTerm) {
    await this.openCreateGroupForm();
    await this.groupNameInput.fill(name);

    if (memberSearchTerm) {
      await this.membersCombobox.click();
      await this.page.waitForTimeout(600);
      await this.membersCombobox.fill(memberSearchTerm);
      await this.page.waitForTimeout(1500);
      const opt = this.page.getByRole('option', { name: new RegExp(memberSearchTerm, 'i') }).first();
      if (await opt.isVisible({ timeout: 5000 }).catch(() => false)) {
        await opt.click();
        await this.page.waitForTimeout(500);
      }
      // Collapse the still-open listbox so Save isn't intercepted.
      await this.page.keyboard.press('Escape').catch(() => {});
      await this.page.waitForTimeout(400);
      // Defensive: click on the Group Name label area to ensure focus is off the combobox
      await this.groupNameInput.click({ timeout: 2000 }).catch(() => {});
      await this.page.waitForTimeout(300);
    }

    await this.createSubmitButton.click();
    await this.page.waitForTimeout(2500);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CONVERSATION ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  async sendMessage(body) {
    await this.messageInput.click();
    await this.messageInput.fill(body);
    await this.page.waitForTimeout(500);
    await this.sendButton.click();
    await this.page.waitForTimeout(1500);
  }

  /** Returns true if a message body is visible in the thread */
  async hasMessage(body) {
    return await this.page.getByText(body, { exact: false }).first().isVisible({ timeout: 5000 }).catch(() => false);
  }

  /** Wait for a message to appear in the thread (for cross-user reflection) */
  async waitForMessage(body, { timeout = 30000 } = {}) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await this.hasMessage(body)) return true;
      await this.page.reload();
      await this.page.waitForLoadState('networkidle').catch(() => {});
      await this.page.waitForTimeout(2000);
      // Re-open Groups tab if needed (page reload may reset)
    }
    return false;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ROW ACTIONS — DELETE / ARCHIVE / BOOKMARK
  // ═══════════════════════════════════════════════════════════════════════════

  /** Click the trash (delete) icon on a group row.
   *  Confirmed accessible names: "Delete" | "Archive" | "Add star". */
  async deleteGroup(groupName) {
    await this.page.getByText(groupName, { exact: false }).first().click();
    await this.page.waitForTimeout(500);
    await this.page.getByRole('button', { name: 'Delete', exact: true }).first().click();
    await this.page.waitForTimeout(1000);
    if (await this.confirmYesButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await this.confirmYesButton.click();
      await this.page.waitForTimeout(2000);
    }
  }

  async archiveGroup(groupName) {
    await this.page.getByText(groupName, { exact: false }).first().click();
    await this.page.waitForTimeout(500);
    await this.page.getByRole('button', { name: 'Archive', exact: true }).first().click();
    await this.page.waitForTimeout(1500);
    // Confirm dialog (if any)
    if (await this.confirmYesButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await this.confirmYesButton.click();
      await this.page.waitForTimeout(1500);
    }
  }

  async bookmarkGroup(groupName) {
    await this.page.getByText(groupName, { exact: false }).first().click();
    await this.page.waitForTimeout(500);
    // Toggle name flips between "Add star" (when not bookmarked) and "Remove star"
    const star = this.page.getByRole('button', { name: /^(Add star|Remove star|Bookmark|Unbookmark)$/ }).first();
    await star.click();
    await this.page.waitForTimeout(1500);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // HEADER ACTIONS — VIEW MEMBERS / EDIT / ADD MEMBERS
  // ═══════════════════════════════════════════════════════════════════════════

  async openViewMembers() {
    await this.viewMembersIcon.click();
    await this.page.waitForTimeout(1500);
  }

  async openEditGroup() {
    await this.editGroupIcon.click();
    await this.page.waitForTimeout(1500);
  }

  async openAddMembers() {
    await this.addMembersIcon.click();
    await this.page.waitForTimeout(1500);
  }
}

module.exports = { GroupsPage };
