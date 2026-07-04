import { Page, Locator, expect } from "@playwright/test";

/**
 * Categories (app/(admin)/categories/page.tsx) + its modal
 * (components/features/categories/category-modal.tsx). The modal is a Radix
 * Dialog via ModalWrapper, so its accessible name comes from <Dialog.Title>
 * ("Add Category" / "Edit Category") — prefer getByRole("dialog", {name})
 * over text/CSS scoping per the discovery noted in skill.md.
 *
 * Each parent row renders exactly 3 unlabelled <button>s in this fixed
 * order: [0] ToggleSwitch (active/inactive), [1] Edit, [2] Delete. None has
 * an accessible name, so position within the row is the only stable
 * locator available — documented here rather than left implicit.
 */
export class CategoriesPage {
  constructor(private page: Page) {}

  get addCategoryButton(): Locator {
    return this.page.getByRole("button", { name: "Add Category" });
  }

  get addSubcategoryButton(): Locator {
    return this.page.getByRole("button", { name: "Add Subcategory" });
  }

  get parentPanel(): Locator {
    // No data-testid exists; `.col-span-2` is the left panel's own layout
    // class (not a brittle nth-child index into a generic list), used as
    // the last-resort scoping CSS locator per skill.md's selector priority.
    return this.page.locator(".col-span-2");
  }

  get subcategoryPanel(): Locator {
    return this.page.locator(".col-span-3");
  }

  parentRow(name: string): Locator {
    return this.parentPanel.locator("div.cursor-pointer").filter({ hasText: name });
  }

  subcategoryRow(name: string): Locator {
    return this.subcategoryPanel.getByText(name, { exact: true });
  }

  get noCategoriesEmptyState(): Locator {
    return this.page.getByText("No categories yet");
  }

  get noSubcategoriesEmptyState(): Locator {
    return this.page.getByText("No subcategories yet");
  }

  toggleForParent(name: string): Locator {
    return this.parentRow(name).locator("button").nth(0);
  }

  editButtonForParent(name: string): Locator {
    return this.parentRow(name).locator("button").nth(1);
  }

  deleteButtonForParent(name: string): Locator {
    return this.parentRow(name).locator("button").nth(2);
  }

  subcategoryRowContainer(name: string): Locator {
    return this.subcategoryPanel.locator("div.border-divider").filter({ hasText: name });
  }

  deleteButtonForSubcategory(name: string): Locator {
    return this.subcategoryRowContainer(name).getByRole("button");
  }

  // --- Modal (Add/Edit Category & Add Subcategory all reuse CategoryModal) ---
  modal(title: "Add Category" | "Edit Category"): Locator {
    return this.page.getByRole("dialog", { name: title });
  }

  nameInput(title: "Add Category" | "Edit Category" = "Add Category"): Locator {
    return this.modal(title).getByPlaceholder("e.g. School Stationery");
  }

  /** Type radio is only rendered for create (isEdit hides it). */
  typeOption(type: "Parent Category" | "Subcategory"): Locator {
    return this.modal("Add Category").getByText(type, { exact: true });
  }

  parentCategorySelect(): Locator {
    return this.modal("Add Category").locator("select");
  }

  requiredNameError(title: "Add Category" | "Edit Category" = "Add Category"): Locator {
    // handleSave() reports this via toast.error, not a field-level message —
    // see categories.spec.ts §3a block, which asserts this as a confirmed gap.
    return this.page.getByText("Name is required");
  }

  requiredParentError(): Locator {
    return this.page.getByText("Pick a parent category");
  }

  /**
   * Active toggle only rendered for type === "parent". The label text
   * "Active" sits in a <p> inside a <div>, whose sibling <div> is the
   * clickable toggle — no accessible name/role exists on the toggle itself.
   */
  activeToggleInModal(title: "Add Category" | "Edit Category" = "Add Category"): Locator {
    return this.modal(title)
      .locator("div.border-t", { hasText: "Active" })
      .locator("> div")
      .last();
  }

  saveButton(title: "Add Category" | "Edit Category" = "Add Category"): Locator {
    return this.modal(title).getByRole("button", { name: /^Save Category$|^Saving…$/ });
  }

  cancelButtonInModal(title: "Add Category" | "Edit Category" = "Add Category"): Locator {
    return this.modal(title).getByRole("button", { name: "Cancel" });
  }

  async goto() {
    await this.page.goto("/categories");
    await expect(this.addCategoryButton).toBeVisible();
  }

  async openAddCategoryModal() {
    await this.addCategoryButton.click();
    await expect(this.modal("Add Category")).toBeVisible();
  }

  async openAddSubcategoryModal() {
    await this.addSubcategoryButton.click();
    await expect(this.modal("Add Category")).toBeVisible();
  }

  async openEditModal(name: string) {
    await this.editButtonForParent(name).click();
    await expect(this.modal("Edit Category")).toBeVisible();
  }

  async selectParentCategory(name: string) {
    await this.parentRow(name).click();
  }

  async fillCategoryName(name: string, title: "Add Category" | "Edit Category" = "Add Category") {
    await this.nameInput(title).fill(name);
  }

  async createParentCategory(name: string) {
    await this.openAddCategoryModal();
    await this.fillCategoryName(name);
    await this.saveButton().click();
    await expect(this.modal("Add Category")).toBeHidden();
  }

  async expectParentVisible(name: string) {
    await expect(this.parentRow(name)).toBeVisible();
  }

  async expectParentHidden(name: string) {
    await expect(this.parentRow(name)).toHaveCount(0);
  }
}
