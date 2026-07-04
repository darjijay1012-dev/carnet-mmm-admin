import { Page, Locator, expect } from "@playwright/test";

/**
 * Admin Users screen (app/(admin)/admin-users/page.tsx). Super-Admin gated
 * via useAdminMe + router.replace("/dashboard") for non-Super-Admin roles.
 * AdminUserModal is defined inline — Radix Dialog, role="dialog" with
 * accessible name "Add Admin" (create) or "Edit {name}" (edit, dynamic).
 *
 * Deactivate is role-gated, not self-gated: ToggleButton returns `null`
 * (not just disabled) whenever `user.role === "Super Admin"`, regardless of
 * whether that row is the currently logged-in admin. A non-Super-Admin row
 * always renders an active toggle button.
 */
export class AdminUsersPage {
  constructor(private page: Page) {}

  get addAdminButton(): Locator {
    return this.page.getByRole("button", { name: "Add Admin" });
  }

  get table(): Locator {
    return this.page.locator("table");
  }

  get emptyState(): Locator {
    return this.page.getByText("No admin users");
  }

  rowByEmail(email: string): Locator {
    return this.table.locator("tbody tr").filter({ hasText: email });
  }

  rowByName(name: string): Locator {
    return this.table.locator("tbody tr").filter({ hasText: name });
  }

  editButtonForRow(row: Locator): Locator {
    return row.locator("button").first();
  }

  /** Present only for non-Super-Admin rows; absent (not just disabled) for Super Admin rows. */
  deactivateButtonForRow(row: Locator): Locator {
    return row.locator("button").nth(1);
  }

  // ---- Modal ----
  modal(title: string | RegExp): Locator {
    return this.page.getByRole("dialog", { name: title });
  }

  nameInput(modal: Locator): Locator {
    return modal.getByText("Name", { exact: true }).locator("..").locator("input");
  }

  emailInput(modal: Locator): Locator {
    return modal.getByText("Email", { exact: true }).locator("..").locator("input");
  }

  passwordInput(modal: Locator): Locator {
    return modal.locator('input[type="password"]');
  }

  phoneInput(modal: Locator): Locator {
    return modal.getByText("Phone", { exact: true }).locator("..").locator("input");
  }

  roleSelect(modal: Locator): Locator {
    return modal.locator("select");
  }

  activeToggle(modal: Locator): Locator {
    return modal.getByText("Active", { exact: true }).locator("..").locator("div").first();
  }

  saveButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: /^(Save|Saving…)$/ });
  }

  cancelButton(modal: Locator): Locator {
    return modal.getByRole("button", { name: "Cancel" });
  }

  async goto() {
    await this.page.goto("/admin-users");
  }

  async openCreateModal() {
    await this.addAdminButton.click();
    await expect(this.modal("Add Admin")).toBeVisible();
  }

  async expectToast(text: string) {
    await expect(this.page.getByText(text)).toBeVisible();
  }
}
