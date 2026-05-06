const { BasePage } = require('./BasePage');

/**
 * SchedulingPage — Provider portal Scheduling + Settings → Availability module.
 *
 * Portal:        portal.qa.joiviva.org
 * URLs:
 *   Settings:    /provider/settings  (then click Edit Availability)
 *   Scheduling:  /provider/scheduling
 *
 * Covers:
 *   - Edit Availability flow (provider → time → mode → location → duration → tz → save)
 *   - Scheduling calendar (Day/Week/Month view, filter by provider)
 *   - Schedule New appointment modal (patient, clinician, location, mode, time, forms)
 *   - Appointment lifecycle (Start → Encounter → Check-In → Sign-off → Lock)
 *
 * Selector strategy: getByRole/getByLabel first; positional .nth() / raw CSS
 * fallbacks only where the UI has no accessible name.
 */
class SchedulingPage extends BasePage {
  constructor(page) {
    super(page);

    // ─── TOP NAV ─────────────────────────────────────────────────────────────
    this.navSettings = page.getByRole('link', { name: /settings icon Settings/i })
      .or(page.getByRole('link', { name: 'Settings' }));
    this.navScheduling = page.getByRole('link', { name: /event icon Scheduling/i })
      .or(page.getByRole('link', { name: 'Scheduling' }));
    this.navDashboard = page.getByRole('link', { name: /Dashboard/i });

    // ─── SETTINGS → EDIT AVAILABILITY ────────────────────────────────────────
    // Confirmed via DIAG: comboboxes use placeholder, not aria-label.
    // Timezone label is "Time zone" (with space), not "Timezone".
    this.editAvailabilityButton = page.getByRole('button', { name: /Edit Availability/i });
    this.providerSelect = page.getByRole('combobox', { name: 'Select Provider' });
    this.addAvailabilityButton = page.getByRole('button', { name: 'Add Availability' });

    // Time pickers — only TWO "Choose time" buttons (start + end). After clicking,
    // 3 listboxes appear: "Select hours", "Select minutes", "Select meridiem".
    // Hours options are zero-padded ("01"-"12"), NOT "2 hours" format.
    this.chooseTimeButton = page.getByRole('button', { name: 'Choose time' });
    this.hoursListbox = page.getByRole('listbox', { name: 'Select hours' });
    this.minutesListbox = page.getByRole('listbox', { name: 'Select minutes' });
    this.meridiemListbox = page.getByRole('listbox', { name: 'Select meridiem' });

    // Appointment Mode (Video Call / In-person / Phone)
    this.appointmentModeSelect = page.getByRole('combobox', { name: 'Select Appointment Mode' })
      .or(page.getByPlaceholder(/Appointment Mode/i));

    // Location dropdown
    this.locationSelect = page.getByPlaceholder('Select Location')
      .or(page.getByText('Select Location').first());

    // Duration (Months) and Timezone
    this.durationSelect = page.getByText('Months', { exact: true }).first();
    this.timezoneSelect = page.getByPlaceholder(/Time zone|Timezone/i)
      .or(page.getByText('Time zone', { exact: false }).first().locator('..'));
    this.timezoneMenu = page.locator('#menu-timezone, [role="listbox"]').first();

    // Save button
    this.availabilitySaveButton = page.getByRole('button', { name: 'Save', exact: true });

    // ─── SCHEDULING — CALENDAR ───────────────────────────────────────────────
    // The "Schedule New" affordance can render as a heading, button, link, or
    // plain clickable text depending on viewport / role. Match permissively.
    this.scheduleNewHeading = page.getByRole('heading', { name: 'Schedule New' })
      .or(page.getByText('Schedule New', { exact: true }).first());
    this.scheduleNewButton = page.getByRole('button', { name: /Schedule New/i })
      .or(page.getByRole('link', { name: /Schedule New/i }))
      .or(page.getByText('Schedule New', { exact: true }).first());

    // Calendar view toggle (Day / Week / Month)
    this.viewSelect = page.getByRole('combobox').filter({ hasText: /Day|Week|Month/i }).first();

    // Search by Provider
    this.searchByProviderButton = page.getByRole('button', { name: 'Search by Provider' });
    this.searchProviderCombobox = page.getByRole('combobox', { name: 'Select Provider' });

    // ─── SCHEDULE NEW APPOINTMENT MODAL ──────────────────────────────────────
    // Original (working) form locators — restored after .or() chains regressed
    // previously-passing tests. The DOM exposes both aria-label AND placeholder
    // for these comboboxes; getByRole('combobox', { name }) was the working pattern.
    this.patientCombobox = page.getByRole('combobox', { name: 'Search and Select Patient' });
    this.clinicianCombobox = page.getByRole('combobox', { name: 'Select Clinician' });
    this.scheduleLocationCombobox = page.getByRole('combobox', { name: 'Select Location' });

    // Appointment mode (In-person / Telehealth / Telephone) and type sub-dropdown
    this.appointmentModeOpenButton = page.getByRole('button', { name: 'Open' });
    this.appointmentTypeCombobox = page.getByRole('combobox', { name: 'Select', exact: true });
    this.formsCombobox = page.getByRole('combobox', { name: 'Search and Select Forms' });

    // Time slot buttons — labels look like "07:35 PM"
    this.timeSlotPattern = /^\d{1,2}:\d{2}\s?(AM|PM)$/;

    // Submit
    this.scheduleAppointmentButton = page.getByRole('button', { name: 'Schedule Appointment' });

    // Validation message (e.g. "Appointment type is required")
    this.appointmentTypeRequiredError = page.getByText(/Appointment type is required/i);

    // ─── APPOINTMENT LIFECYCLE BUTTONS ───────────────────────────────────────
    this.startButton = page.getByRole('button', { name: 'Start' });
    this.startEncounterButton = page.getByRole('button', { name: 'Start Encounter' });
    this.completeCheckInButton = page.getByRole('button', { name: 'Complete Check In' });
    this.previewSaveButton = page.getByRole('button', { name: 'Preview & Save' });
    this.signOffSaveButton = page.getByRole('button', { name: 'Sign Off & Save' });
    this.drawSignatureButton = page.getByRole('button', { name: 'Draw Signature' });
    this.signLockButton = page.getByRole('button', { name: 'Sign & Lock' });
    this.confirmOkayButton = page.getByRole('button', { name: 'Okay' });
    this.signatureCanvas = page.locator('canvas').first();
    this.appointmentsTab = page.getByRole('tab', { name: 'Appointments' });

    // ─── TOAST / SNACKBAR ────────────────────────────────────────────────────
    this.snackbar = page.locator('[role="alert"]').or(page.locator('[class*="MuiSnackbar"]')).first();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // NAVIGATION
  // ═══════════════════════════════════════════════════════════════════════════

  async gotoSettings() {
    const base = process.env.PROVIDER_BASE_URL || 'https://portal.qa.joiviva.org';
    await this.page.goto(`${base}/provider/settings`);
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.editAvailabilityButton
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});
  }

  async gotoScheduling() {
    const base = process.env.PROVIDER_BASE_URL || 'https://portal.qa.joiviva.org';
    await this.page.goto(`${base}/provider/scheduling`);
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // EDIT AVAILABILITY
  // ═══════════════════════════════════════════════════════════════════════════

  async openEditAvailability() {
    await this.editAvailabilityButton.click();
    await this.providerSelect.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  }

  /** Select a provider via typeahead */
  async selectProvider(name) {
    await this.providerSelect.click();
    await this.providerSelect.fill(name);
    await this.page.waitForTimeout(1000);
    const option = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await option.waitFor({ state: 'visible', timeout: 8000 });
    await option.click();
  }

  async openAddAvailability() {
    await this.addAvailabilityButton.click();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Set start + end time for a new availability slot.
   *
   * Confirmed via DIAG: only 2 "Choose time" buttons (start = first, end = nth(1)).
   * After clicking, 3 listboxes appear: hours / minutes / meridiem.
   * Hour options are zero-padded ("01"-"12"), NOT "2 hours" format.
   *
   * @param {object} opts
   * @param {string} [opts.startHour='02']  - "01"-"12" (zero-padded)
   * @param {string} [opts.endHour='04']
   * @param {string} [opts.period='PM']     - "AM" or "PM"
   */
  async setAvailabilityWindow({
    startHour = '02',
    endHour = '04',
    period = 'PM',
  } = {}) {
    // ─── START TIME ─────────────────────────────────────────────────────────
    await this.chooseTimeButton.first().click();
    await this.page.waitForTimeout(800);
    // Hours listbox is the FIRST listbox to appear; pick by exact option name
    await this.hoursListbox.getByRole('option', { name: startHour, exact: true }).click()
      .catch(async () => {
        // Fallback: pick from any visible option matching the hour
        await this.page.getByRole('option', { name: startHour, exact: true }).first().click();
      });
    // Pick AM/PM if meridiem listbox surfaced
    if (await this.meridiemListbox.isVisible({ timeout: 1500 }).catch(() => false)) {
      await this.meridiemListbox.getByRole('option', { name: period, exact: true }).click()
        .catch(() => {});
    }
    await this.page.waitForTimeout(500);
    // Click outside to close picker (some MUI dropdowns stay open)
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(400);

    // ─── END TIME ───────────────────────────────────────────────────────────
    await this.chooseTimeButton.nth(1).click();
    await this.page.waitForTimeout(800);
    await this.hoursListbox.getByRole('option', { name: endHour, exact: true }).click()
      .catch(async () => {
        await this.page.getByRole('option', { name: endHour, exact: true }).first().click();
      });
    if (await this.meridiemListbox.isVisible({ timeout: 1500 }).catch(() => false)) {
      await this.meridiemListbox.getByRole('option', { name: period, exact: true }).click()
        .catch(() => {});
    }
    await this.page.waitForTimeout(500);
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(400);
  }

  async setAppointmentMode(mode = 'Video Call') {
    await this.appointmentModeSelect.click();
    await this.page.getByRole('option', { name: mode }).click();
  }

  async setLocation(locationName) {
    await this.locationSelect.first().click();
    const opt = this.page.getByRole('option', { name: new RegExp(locationName, 'i') }).first();
    await opt.waitFor({ state: 'visible', timeout: 5000 });
    await opt.click();
  }

  async setDuration(months = '18 Months') {
    await this.durationSelect.click();
    await this.page.getByRole('option', { name: months }).click();
  }

  async setTimezone(tz = 'Pacific Standard Time') {
    await this.timezoneSelect.click();
    await this.timezoneMenu
      .getByText(tz, { exact: false })
      .first()
      .click()
      .catch(() => this.page.getByText(tz).first().click());
  }

  async saveAvailability() {
    await this.availabilitySaveButton.click();
    await this.page.waitForTimeout(2000);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SCHEDULE NEW APPOINTMENT
  // ═══════════════════════════════════════════════════════════════════════════

  async openScheduleNew() {
    if (await this.scheduleNewButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await this.scheduleNewButton.click();
    } else {
      await this.scheduleNewHeading.click();
    }
    await this.patientCombobox.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  }

  async selectPatient(name) {
    await this.patientCombobox.click();
    await this.patientCombobox.fill(name);
    await this.page.waitForTimeout(1000);
    const opt = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await opt.waitFor({ state: 'visible', timeout: 8000 });
    await opt.click();
  }

  async selectClinician(name) {
    await this.clinicianCombobox.click();
    await this.clinicianCombobox.fill(name);
    await this.page.waitForTimeout(1000);
    const opt = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await opt.waitFor({ state: 'visible', timeout: 8000 });
    await opt.click();
  }

  async selectScheduleLocation(name) {
    await this.scheduleLocationCombobox.click();
    const opt = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await opt.waitFor({ state: 'visible', timeout: 8000 });
    await opt.click();
  }

  /**
   * Pick appointment mode (In-person / Telehealth / Telephone).
   * Modes show as options in a dropdown opened by the "Open" button.
   */
  async selectAppointmentMode(mode = 'In-person') {
    // The codegen uses .nth(2) — the third "Open" button. Allow first match too as fallback.
    const opener = this.appointmentModeOpenButton.nth(2)
      .or(this.appointmentModeOpenButton.first());
    await opener.click();
    const opt = this.page.getByRole('option', { name: new RegExp(`^${mode}`, 'i') }).first();
    await opt.waitFor({ state: 'visible', timeout: 5000 });
    await opt.click();
  }

  async selectAppointmentType(typeName) {
    await this.appointmentTypeCombobox.click();
    const opt = this.page.getByRole('option', { name: new RegExp(typeName, 'i') }).first();
    await opt.waitFor({ state: 'visible', timeout: 5000 });
    await opt.click();
  }

  /** Click the first available time-slot button (e.g. "07:35 PM") */
  async pickFirstTimeSlot() {
    const slot = this.page.getByRole('button', { name: this.timeSlotPattern }).first();
    await slot.waitFor({ state: 'visible', timeout: 8000 });
    await slot.click();
  }

  /** Attach a form to the appointment via the Forms combobox */
  async attachForm(formName) {
    await this.formsCombobox.click();
    const opt = this.page.getByText(formName, { exact: false }).first();
    await opt.waitFor({ state: 'visible', timeout: 5000 });
    await opt.click();
  }

  async submitScheduleAppointment() {
    await this.scheduleAppointmentButton.click();
    await this.page.waitForTimeout(2500);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CALENDAR — VIEWS + FILTERS
  // ═══════════════════════════════════════════════════════════════════════════

  /** Switch calendar view: Day / Week / Month */
  async switchCalendarView(view = 'Day') {
    await this.viewSelect.click();
    await this.page.getByRole('option', { name: view }).click();
    await this.page.waitForTimeout(800);
  }

  async filterByProvider(name) {
    await this.searchByProviderButton.click();
    await this.searchProviderCombobox.click();
    await this.searchProviderCombobox.fill(name);
    await this.page.waitForTimeout(1000);
    const opt = this.page.getByRole('option', { name: new RegExp(name, 'i') }).first();
    await opt.waitFor({ state: 'visible', timeout: 8000 });
    await opt.click();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // APPOINTMENT LIFECYCLE
  // ═══════════════════════════════════════════════════════════════════════════

  async startAppointment() {
    await this.startButton.first().click();
    await this.page.waitForTimeout(1500);
  }

  async startEncounter() {
    await this.startEncounterButton.click();
    await this.page.waitForTimeout(1500);
  }

  async completeCheckIn() {
    await this.completeCheckInButton.click();
    await this.page.waitForTimeout(1500);
  }

  async previewSave() {
    await this.previewSaveButton.click();
    await this.page.waitForTimeout(1500);
  }

  async signOffSave() {
    await this.signOffSaveButton.click();
    await this.page.waitForTimeout(1500);
  }

  /**
   * Draw a signature on the canvas at a fixed point. Crude but mirrors codegen.
   */
  async drawSignature() {
    await this.drawSignatureButton.click();
    await this.page.waitForTimeout(800);
    await this.signatureCanvas.click({ position: { x: 191, y: 57 } });
    await this.page.waitForTimeout(500);
  }

  async signAndLock() {
    await this.signLockButton.click();
    await this.page.waitForTimeout(1000);
    if (await this.confirmOkayButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await this.confirmOkayButton.click();
      await this.page.waitForTimeout(1000);
    }
  }

  /**
   * Full happy-path lifecycle in one call:
   * Start → Start Encounter → Complete Check-In → Preview & Save → Sign Off → Draw → Sign & Lock
   */
  async completeAppointmentLifecycle() {
    await this.startAppointment();
    await this.startEncounter();
    await this.completeCheckIn();
    await this.previewSave();
    await this.signOffSave();
    await this.drawSignature();
    await this.signAndLock();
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
}

module.exports = { SchedulingPage };
