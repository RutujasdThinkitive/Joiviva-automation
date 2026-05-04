const { BasePage } = require('./BasePage');

/**
 * LoginPage - Joiviva Keycloak SSO login page.
 *
 * Provider portal: provider.qa.joiviva.org (provider, staff)
 * Patient portal:  patient.qa.joiviva.org  (patient, caregiver)
 * Both redirect to Keycloak for authentication.
 */
class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    // Keycloak login form selectors
    this.usernameInput = page.locator('#username, input[name="username"]').first();
    this.passwordInput = page.locator('#password, input[name="password"], input[type="password"]').first();
    this.loginButton = page.locator('#kc-login, input[name="login"], input[type="submit"]')
      .or(page.getByRole('button', { name: /sign in/i }))
      .first();
    this.rememberMe = page.locator('#rememberMe, input[name="rememberMe"]').first();
    this.forgotPasswordLink = page.locator('a:has-text("Forgot Password")');
    this.errorMessage = page.locator('.alert, .kc-feedback-text, [role="alert"], .alert-error, .pf-m-danger, #input-error').first();
  }

  /**
   * Navigate to the default (provider) portal login page.
   * For patient portal, use gotoPatientPortal().
   */
  async goto() {
    const url = process.env.PROVIDER_BASE_URL || process.env.BASE_URL || 'https://portal.qa.joiviva.org';
    await this.page.goto(url);
    // Wait for Keycloak redirect
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(3000);
  }

  /**
   * Navigate to the provider portal login page.
   */
  async gotoProviderPortal() {
    const url = process.env.PROVIDER_BASE_URL || 'https://portal.qa.joiviva.org';
    await this.page.goto(url);
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(3000);
  }

  /**
   * Navigate to the patient portal login page.
   */
  async gotoPatientPortal() {
    const url = process.env.PATIENT_BASE_URL || 'https://patient.qa.joiviva.org';
    await this.page.goto(url);
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(3000);
  }

  async login(username, password) {
    await this.usernameInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.page.waitForTimeout(5000);
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  }

  async loginAsAdmin() {
    const username = process.env.ADMIN_USERNAME || 'olivia';
    const password = process.env.ADMIN_PASSWORD || 'Pass@123';
    await this.login(username, password);
    await this.page.waitForURL(/\/admin\//, { timeout: 30000 });
  }

  async loginAsProvider() {
    const username = process.env.PROVIDER_USERNAME || 'natasha';
    const password = process.env.PROVIDER_PASSWORD || 'Pass@123';
    await this.login(username, password);
    await this.page.waitForURL(/\/provider\//, { timeout: 30000 });
  }

  /**
   * Login as Staff on the provider portal (Communication Portal scope).
   * Default user: sandhya
   */
  async loginAsStaff() {
    const username = process.env.STAFF_USERNAME || 'sandhya';
    const password = process.env.STAFF_PASSWORD || 'Pass@123';
    await this.login(username, password);
    await this.page.waitForURL(/\/(provider|staff)\//, { timeout: 30000 });
  }

  async loginAsProvider2() {
    const username = process.env.PROVIDER2_USERNAME || 'palak';
    const password = process.env.PROVIDER2_PASSWORD || 'Pass@123';
    await this.login(username, password);
    await this.page.waitForURL(/\/provider\//, { timeout: 30000 });
  }

  async loginAsProvider3() {
    const username = process.env.PROVIDER3_USERNAME || 'vicky';
    const password = process.env.PROVIDER3_PASSWORD || 'Pass@123';
    await this.login(username, password);
    await this.page.waitForURL(/\/provider\//, { timeout: 30000 });
  }

  async loginAsPatient() {
    const username = process.env.PATIENT_USERNAME || 'emilywright';
    const password = process.env.PATIENT_PASSWORD || 'Pass@123';
    await this.login(username, password);
    await this.page.waitForURL(/\/patient\//, { timeout: 30000 });
  }

  /**
   * Login as Caregiver on the patient portal (Communication Portal scope).
   * Default user: alfiecaregiver
   */
  async loginAsCaregiver() {
    const username = process.env.CAREGIVER_USERNAME || 'alfiecaregiver';
    const password = process.env.CAREGIVER_PASSWORD || 'Pass@123';
    await this.login(username, password);
    await this.page.waitForURL(/\/(patient|caregiver)\//, { timeout: 30000 });
  }

  async getErrorText() {
    try {
      await this.errorMessage.waitFor({ state: 'visible', timeout: 5000 });
      return await this.errorMessage.textContent();
    } catch {
      return null;
    }
  }

  async isErrorVisible() {
    try {
      return await this.errorMessage.isVisible();
    } catch {
      return false;
    }
  }

  async isLoginFormVisible() {
    try {
      const u = await this.usernameInput.isVisible();
      const p = await this.passwordInput.isVisible();
      return u && p;
    } catch {
      return false;
    }
  }
}

module.exports = { LoginPage };
