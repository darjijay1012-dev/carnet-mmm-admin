import { Page, Locator, expect } from "@playwright/test";

/**
 * Login screen (app/(auth)/login/page.tsx).
 * Plain <input> elements, no labels/data-testid — selectors fall through to
 * getByPlaceholder per skill.md priority order.
 */
export class LoginPage {
  constructor(private page: Page) {}

  get emailInput(): Locator {
    return this.page.getByPlaceholder("murtuza@carnet.in");
  }

  get passwordInput(): Locator {
    return this.page.getByPlaceholder("••••••••••");
  }

  get togglePasswordVisibilityButton(): Locator {
    // The eye-icon toggle has no accessible name; it's the only button inside
    // the password field's wrapper, immediately after the password input.
    return this.passwordInput.locator("xpath=following-sibling::button[1]");
  }

  get signInButton(): Locator {
    return this.page.getByRole("button", { name: "Sign In to Admin Panel" });
  }

  get forgotPasswordButton(): Locator {
    return this.page.getByRole("button", { name: "Forgot password?" });
  }

  get forgotPasswordModalGotItButton(): Locator {
    return this.page.getByRole("button", { name: "Got it" });
  }

  get errorMessage(): Locator {
    // The combined inline error div — no role/label, identified by its
    // position directly above the submit button. Scoped by exact known copy
    // at call sites; this locator finds whichever message is currently shown.
    return this.page.locator("form div.bg-error-surface, form div.text-error").last();
  }

  /**
   * The "Remember me" control is a custom <div> (not a real checkbox role)
   * inside a <label> — flagged exception per skill.md: no accessible
   * selector exists here, so we fall back to a scoped CSS locator.
   */
  get rememberMeToggle(): Locator {
    return this.page.locator('label:has-text("Remember me on this device") > div');
  }

  async goto() {
    await this.page.goto("/login");
  }

  async fillEmail(value: string) {
    await this.emailInput.fill(value);
  }

  async fillPassword(value: string) {
    await this.passwordInput.fill(value);
  }

  async submit() {
    await this.signInButton.click();
  }

  async login(email: string, password: string) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.submit();
  }

  async submitViaEnter() {
    await this.passwordInput.press("Enter");
  }

  async expectErrorMessage(text: string) {
    await expect(this.page.getByText(text, { exact: true })).toBeVisible();
  }

  async expectOnLoginPage() {
    await expect(this.page).toHaveURL(/\/login/);
  }

  async expectRedirectedToDashboard() {
    await expect(this.page).toHaveURL(/\/dashboard/);
  }
}
