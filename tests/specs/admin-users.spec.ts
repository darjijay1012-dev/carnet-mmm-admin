import { test, expect } from "@playwright/test";
import { AdminUsersPage } from "../pages/admin-users.page";

// REQ-022: Admin Users (A21) — Super-Admin-gated table + Add/Edit Admin modal.
// Guarded client-side via useAdminMe + router.replace("/dashboard") for
// non-Super-Admin roles (verified in app/(admin)/admin-users/page.tsx).
test.describe("Admin Users (REQ-022) @critical", () => {
  test("table renders Admin/Email/Role/Last Active/Status/Actions columns @smoke", async ({ page }) => {
    const adminUsers = new AdminUsersPage(page);
    await adminUsers.goto();
    await expect(page).toHaveURL(/\/admin-users/);
    for (const header of ["Admin", "Email", "Role", "Last Active", "Status", "Actions"]) {
      await expect(adminUsers.table.getByText(header, { exact: true })).toBeVisible();
    }
  });

  test("create admin: valid name + email + password succeeds and the new admin appears in the table @critical", async ({ page }) => {
    const adminUsers = new AdminUsersPage(page);
    const email = `test_admin_${Date.now()}@carnet.in`;
    const name = `TEST_Admin_${Date.now()}`;

    await adminUsers.goto();
    await adminUsers.openCreateModal();
    const modal = adminUsers.modal("Add Admin");
    await adminUsers.nameInput(modal).fill(name);
    await adminUsers.emailInput(modal).fill(email);
    await adminUsers.passwordInput(modal).fill("TempPass123!");
    await adminUsers.roleSelect(modal).selectOption("Admin");
    await adminUsers.saveButton(modal).click();

    await adminUsers.expectToast("Admin created");
    await expect(page.getByText(email)).toBeVisible({ timeout: 10_000 });

    // Cleanup: deactivate the test admin via the UI (no delete endpoint
    // exists for admin users — deactivate is the closest "remove" action).
    const row = adminUsers.rowByEmail(email);
    await adminUsers.deactivateButtonForRow(row).click();
    await adminUsers.expectToast("deactivated");
  });

  test("Role select offers Super Admin / Admin / Delivery Agent", async ({ page }) => {
    const adminUsers = new AdminUsersPage(page);
    await adminUsers.goto();
    await adminUsers.openCreateModal();
    const modal = adminUsers.modal("Add Admin");
    const select = adminUsers.roleSelect(modal);
    await expect(select.locator("option")).toHaveCount(3);
    for (const role of ["Super Admin", "Admin", "Delivery Agent"]) {
      // hasText does substring matching, so "Admin" would otherwise also
      // match the "Super Admin" option — anchor to the full option text.
      await expect(select.locator("option", { hasText: new RegExp(`^${role}$`) })).toHaveCount(1);
    }
    await adminUsers.cancelButton(modal).click();
  });

  test("Role select is disabled when editing an existing Super Admin record", async ({ page }) => {
    const adminUsers = new AdminUsersPage(page);
    await adminUsers.goto();
    // The seeded/owner Super Admin row always exists per skill.md context
    // (logged-in account is Super Admin); find any row whose role chip reads
    // "Super Admin" and edit it.
    const superAdminRow = adminUsers.table
      .locator("tbody tr")
      .filter({ has: page.getByText("Super Admin", { exact: true }) })
      .first();
    await expect(superAdminRow).toBeVisible({ timeout: 10_000 });
    await adminUsers.editButtonForRow(superAdminRow).click();
    const modal = adminUsers.modal(/^Edit /);
    await expect(adminUsers.roleSelect(modal)).toBeDisabled();
    await adminUsers.cancelButton(modal).click();
  });

  test("Password field is labeled '(leave blank to keep)' when editing, and unlabeled-required when creating", async ({ page }) => {
    const adminUsers = new AdminUsersPage(page);
    const email = `test_admin_pw_${Date.now()}@carnet.in`;
    const name = `TEST_AdminPw_${Date.now()}`;

    await adminUsers.goto();
    await adminUsers.openCreateModal();
    let modal = adminUsers.modal("Add Admin");
    await expect(modal.getByText("(leave blank to keep)")).not.toBeVisible();
    await adminUsers.nameInput(modal).fill(name);
    await adminUsers.emailInput(modal).fill(email);
    await adminUsers.passwordInput(modal).fill("TempPass123!");
    await adminUsers.saveButton(modal).click();
    await adminUsers.expectToast("Admin created");

    const row = adminUsers.rowByEmail(email);
    await adminUsers.editButtonForRow(row).click();
    modal = adminUsers.modal(new RegExp(`^Edit ${name}$`));
    await expect(modal.getByText("(leave blank to keep)")).toBeVisible();
    await expect(adminUsers.passwordInput(modal)).toHaveValue("");
    await adminUsers.cancelButton(modal).click();

    await adminUsers.deactivateButtonForRow(adminUsers.rowByEmail(email)).click();
  });

  test("editing an admin without re-entering a password keeps the existing password (blank = unchanged)", async ({ page }) => {
    const adminUsers = new AdminUsersPage(page);
    const email = `test_admin_edit_${Date.now()}@carnet.in`;
    const name = `TEST_AdminEdit_${Date.now()}`;

    await adminUsers.goto();
    await adminUsers.openCreateModal();
    let modal = adminUsers.modal("Add Admin");
    await adminUsers.nameInput(modal).fill(name);
    await adminUsers.emailInput(modal).fill(email);
    await adminUsers.passwordInput(modal).fill("TempPass123!");
    await adminUsers.saveButton(modal).click();
    await adminUsers.expectToast("Admin created");

    const row = adminUsers.rowByEmail(email);
    await adminUsers.editButtonForRow(row).click();
    modal = adminUsers.modal(new RegExp(`^Edit ${name}$`));
    const newName = `${name}_Updated`;
    await adminUsers.nameInput(modal).fill(newName);
    // Leave password blank deliberately.
    await adminUsers.saveButton(modal).click();
    await adminUsers.expectToast("Admin updated");
    await expect(page.getByText(newName)).toBeVisible({ timeout: 10_000 });

    await adminUsers.deactivateButtonForRow(adminUsers.rowByName(newName)).click();
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("required field enforcement: submitting with name and email empty is blocked with a toast", async ({ page }) => {
      const adminUsers = new AdminUsersPage(page);
      await adminUsers.goto();
      await adminUsers.openCreateModal();
      const modal = adminUsers.modal("Add Admin");
      await adminUsers.saveButton(modal).click();
      await adminUsers.expectToast("Name and email are required");
      await expect(modal).toBeVisible();
      await adminUsers.cancelButton(modal).click();
    });

    test("required field enforcement: a new admin with name+email but no password is blocked with a distinct toast", async ({ page }) => {
      const adminUsers = new AdminUsersPage(page);
      await adminUsers.goto();
      await adminUsers.openCreateModal();
      const modal = adminUsers.modal("Add Admin");
      await adminUsers.nameInput(modal).fill("TEST_NoPassword");
      await adminUsers.emailInput(modal).fill(`test_nopass_${Date.now()}@carnet.in`);
      await adminUsers.saveButton(modal).click();
      // Error message correctness: this is a DIFFERENT toast from the
      // name/email check, correctly describing the real missing field.
      await adminUsers.expectToast("Password is required for new admins");
      await expect(modal).toBeVisible();
      await adminUsers.cancelButton(modal).click();
    });

    test("type/format correctness: Email field accepts a malformed address with no client-side rejection (CONFIRMED GAP)", async ({ page }) => {
      // AdminUserModal's handleSave only checks `!email.trim()` — no regex,
      // no type="email" on the <input>. Asserting the real (permissive) behavior.
      const adminUsers = new AdminUsersPage(page);
      const name = `TEST_BadEmail_${Date.now()}`;
      await adminUsers.goto();
      await adminUsers.openCreateModal();
      const modal = adminUsers.modal("Add Admin");
      await adminUsers.nameInput(modal).fill(name);
      await adminUsers.emailInput(modal).fill("not-an-email");
      await adminUsers.passwordInput(modal).fill("TempPass123!");
      await adminUsers.saveButton(modal).click();

      // App Bug (validation): a malformed email ("not-an-email") is accepted
      // and the admin is created successfully instead of being rejected.
      await adminUsers.expectToast("Admin created");
      await expect(page.getByText(name)).toBeVisible({ timeout: 10_000 });

      await adminUsers.deactivateButtonForRow(adminUsers.rowByName(name)).click();
    });

    test("type/format correctness: Phone field accepts a non-numeric, wrong-length value with no client-side rejection (CONFIRMED GAP)", async ({ page }) => {
      const adminUsers = new AdminUsersPage(page);
      const name = `TEST_BadPhone_${Date.now()}`;
      await adminUsers.goto();
      await adminUsers.openCreateModal();
      const modal = adminUsers.modal("Add Admin");
      await adminUsers.nameInput(modal).fill(name);
      await adminUsers.emailInput(modal).fill(`test_badphone_${Date.now()}@carnet.in`);
      await adminUsers.passwordInput(modal).fill("TempPass123!");
      await adminUsers.phoneInput(modal).fill("phone-not-valid");
      await adminUsers.saveButton(modal).click();

      await adminUsers.expectToast("Admin created");
      await expect(page.getByText(name)).toBeVisible({ timeout: 10_000 });

      await adminUsers.deactivateButtonForRow(adminUsers.rowByName(name)).click();
    });

    test("no silent failure: an invalid submit always surfaces a toast and keeps the modal open", async ({ page }) => {
      const adminUsers = new AdminUsersPage(page);
      await adminUsers.goto();
      await adminUsers.openCreateModal();
      const modal = adminUsers.modal("Add Admin");
      await adminUsers.phoneInput(modal).fill("9876543210");
      await adminUsers.saveButton(modal).click();
      await adminUsers.expectToast("Name and email are required");
      await expect(modal).toBeVisible();
      await adminUsers.cancelButton(modal).click();
    });
  });

  test.describe("Edge case: deactivation gating (REQ-022)", () => {
    test("CORRECTED: Super Admin rows have NO deactivate control at all — gating is role-based, not self-based", async ({ page }) => {
      // REQ-022's stated edge case is "deactivating your own currently-logged-in
      // admin account is blocked." Reading the source (ToggleButton in
      // app/(admin)/admin-users/page.tsx) shows the real guard is
      // `const disabled = user.role === "Super Admin"; if (disabled) return null;`
      // — i.e. it's gated by ROLE, not by "is this the currently logged-in
      // user." ANY Super Admin row (not just the one you're logged in as)
      // has no deactivate button rendered at all (not merely disabled).
      // We verify this against the actual logged-in Super Admin's own row.
      const adminUsers = new AdminUsersPage(page);
      await adminUsers.goto();
      const superAdminRow = adminUsers.table
        .locator("tbody tr")
        .filter({ has: page.getByText("Super Admin", { exact: true }) })
        .first();
      await expect(superAdminRow).toBeVisible({ timeout: 10_000 });
      // Only the Edit (pencil) button should exist in Actions — no
      // deactivate/reactivate icon button at all for a Super Admin row.
      await expect(superAdminRow.locator("td").last().locator("button")).toHaveCount(1);
    });

    test("a non-Super-Admin row DOES expose a working deactivate/reactivate toggle", async ({ page }) => {
      const adminUsers = new AdminUsersPage(page);
      const email = `test_admin_deact_${Date.now()}@carnet.in`;
      const name = `TEST_Deactivate_${Date.now()}`;

      await adminUsers.goto();
      await adminUsers.openCreateModal();
      const modal = adminUsers.modal("Add Admin");
      await adminUsers.nameInput(modal).fill(name);
      await adminUsers.emailInput(modal).fill(email);
      await adminUsers.passwordInput(modal).fill("TempPass123!");
      await adminUsers.roleSelect(modal).selectOption("Admin");
      await adminUsers.saveButton(modal).click();
      await adminUsers.expectToast("Admin created");

      const row = adminUsers.rowByEmail(email);
      await expect(row.getByText("Active", { exact: true })).toBeVisible({ timeout: 10_000 });
      await adminUsers.deactivateButtonForRow(row).click();
      await adminUsers.expectToast("deactivated");
      await expect(row.getByText("Inactive", { exact: true })).toBeVisible({ timeout: 10_000 });
    });
  });
});
