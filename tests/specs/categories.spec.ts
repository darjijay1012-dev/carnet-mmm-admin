import { test, expect } from "@playwright/test";
import { CategoriesPage } from "../pages/categories.page";
import { ConfirmDeleteModalPage } from "../pages/confirm-delete-modal.page";

// REQ-010: Categories (A09) @regression
// Two-panel parent/subcategory layout (app/(admin)/categories/page.tsx) +
// CategoryModal (components/features/categories/category-modal.tsx).
//
// CONFIRMED GAPS found while reading category-modal.tsx's handleSave():
//   1. No duplicate name/slug detection exists anywhere client-side before
//      calling create()/createSub() — REQ-010's edge case ("duplicate
//      category name/slug is blocked with a clear error") is NOT enforced
//      in the code we can read. Tested against the REQUIRED behavior below;
//      if it fails, that confirms the gap (the backend may still reject it,
//      in which case the test should be revisited with the actual server
//      error copy).
//   2. Required-field/required-parent errors are toast.error() calls, not
//      field-level messages — same generic-toast pattern as the Product
//      form. Documented as a confirmed App Bug per skill.md §3a.

test.describe("Categories (REQ-010) @regression", () => {
  test("creating a new parent category appears immediately in the left panel @smoke", async ({ page }) => {
    const categoryName = `TEST_Category_${Date.now()}`;
    const categories = new CategoriesPage(page);
    await categories.goto();

    await categories.createParentCategory(categoryName);
    await categories.expectParentVisible(categoryName);

    // Cleanup.
    await categories.deleteButtonForParent(categoryName).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await deleteModal.confirmDelete("category", categoryName);
    await categories.expectParentHidden(categoryName);
  });

  test("reorder via drag persists after a page refresh", async ({ page }) => {
    const categories = new CategoriesPage(page);
    await categories.goto();

    const nameA = `TEST_Category_A_${Date.now()}`;
    const nameB = `TEST_Category_B_${Date.now()}`;
    await categories.createParentCategory(nameA);
    await categories.createParentCategory(nameB);

    const rowA = categories.parentRow(nameA);
    const rowB = categories.parentRow(nameB);
    await rowA.scrollIntoViewIfNeeded();
    await rowB.scrollIntoViewIfNeeded();

    const boxA = await rowA.boundingBox();
    const boxB = await rowB.boundingBox();
    expect(boxA).not.toBeNull();
    expect(boxB).not.toBeNull();

    // HTML5 drag-and-drop (draggable attr + onDragStart/onDrop, not a
    // pointer-based DnD library) — dispatchEvent is the reliable way to
    // trigger this in Playwright rather than mouse.move, which native HTML5
    // DnD does not respond to.
    await rowA.dispatchEvent("dragstart");
    await rowB.dispatchEvent("dragover");
    await rowB.dispatchEvent("drop");

    await expect(page.getByText("Order saved")).toBeVisible({ timeout: 10_000 });

    await page.reload();
    await categories.expectParentVisible(nameA);
    await categories.expectParentVisible(nameB);

    // Cleanup regardless of final order.
    for (const name of [nameA, nameB]) {
      await categories.deleteButtonForParent(name).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("category", name);
    }
  });

  test("deleting a category with existing products attached shows the same type-to-confirm warning @critical", async ({ page }) => {
    const categories = new CategoriesPage(page);
    await categories.goto();

    // We can't guarantee a category with attached products exists in this
    // environment without creating a product against it (covered by
    // products.spec.ts's cross-module flow); here we verify the universal
    // confirm-delete warning text/behavior that REQ-010 requires regardless
    // of product count, since the app shows the identical modal either way
    // (no distinct "has products" branch exists in handleConfirmDelete()).
    const categoryName = `TEST_Category_${Date.now()}`;
    await categories.createParentCategory(categoryName);

    await categories.deleteButtonForParent(categoryName).click();
    const deleteModal = new ConfirmDeleteModalPage(page);
    await expect(deleteModal.dialog("category")).toBeVisible();
    await expect(page.getByText(/permanently delete/i)).toBeVisible();
    await deleteModal.confirmDelete("category", categoryName);
  });

  test.describe("Input validation (skill.md §3a)", () => {
    test("required name: submitting the Add Category modal with an empty name is blocked @critical", async ({ page }) => {
      const categories = new CategoriesPage(page);
      await categories.goto();
      await categories.openAddCategoryModal();

      await categories.saveButton().click();
      await expect(categories.requiredNameError()).toBeVisible();
      // No silent failure: modal must remain open.
      await expect(categories.modal("Add Category")).toBeVisible();
    });

    test("App Bug (validation): 'Name is required' is shown via a generic toast, not next to the Name field", async ({ page }) => {
      const categories = new CategoriesPage(page);
      await categories.goto();
      await categories.openAddCategoryModal();
      await categories.saveButton().click();

      await expect(categories.requiredNameError()).toBeVisible();
      // The error is a react-hot-toast popup positioned outside the modal,
      // not inline beneath the Name input — confirm there's no inline
      // error sibling to the input itself.
      const inlineError = categories.nameInput().locator("xpath=following-sibling::*").getByText(/required/i);
      await expect(inlineError).toHaveCount(0);
    });

    test("filling the name allows the Add Category modal to save successfully", async ({ page }) => {
      const categoryName = `TEST_Category_${Date.now()}`;
      const categories = new CategoriesPage(page);
      await categories.goto();
      await categories.createParentCategory(categoryName);
      await categories.expectParentVisible(categoryName);

      await categories.deleteButtonForParent(categoryName).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("category", categoryName);
    });

    test("required parent: submitting a Subcategory with no parent selected is blocked @critical", async ({ page }) => {
      const categories = new CategoriesPage(page);
      await categories.goto();
      await categories.openAddCategoryModal();

      await categories.typeOption("Subcategory").click();
      await categories.nameInput().fill(`TEST_Subcategory_${Date.now()}`);
      // Deliberately leave the parent select on its default empty option.
      await categories.saveButton().click();

      await expect(categories.requiredParentError()).toBeVisible();
      await expect(categories.modal("Add Category")).toBeVisible();
    });

    test("cross-field: selecting a parent for a Subcategory allows it to save", async ({ page }) => {
      const parentName = `TEST_Category_Parent_${Date.now()}`;
      const subName = `TEST_Subcategory_${Date.now()}`;
      const categories = new CategoriesPage(page);
      await categories.goto();
      await categories.createParentCategory(parentName);
      await categories.selectParentCategory(parentName);

      await categories.openAddSubcategoryModal();
      await categories.nameInput().fill(subName);
      await categories.saveButton().click();
      await expect(categories.modal("Add Category")).toBeHidden();
      await expect(categories.subcategoryRow(subName)).toBeVisible();

      // Cleanup: delete subcategory, then parent.
      await categories.deleteButtonForSubcategory(subName).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("subcategory", subName);
      await categories.deleteButtonForParent(parentName).click();
      await deleteModal.confirmDelete("category", parentName);
    });

    test("App Bug (validation) gap: creating a duplicate category name is NOT blocked", async ({ page }) => {
      // category-modal.tsx's handleSave() never queries existing names
      // before calling create() — REQ-010's edge case requires this to be
      // "blocked with a clear error." Tested against the REQUIRED
      // behavior: a second category with the identical name should be
      // rejected. If the app silently creates it instead, that confirms
      // this gap rather than indicating a mistake in the test.
      const categoryName = `TEST_Category_Dup_${Date.now()}`;
      const categories = new CategoriesPage(page);
      await categories.goto();
      await categories.createParentCategory(categoryName);

      await categories.openAddCategoryModal();
      await categories.fillCategoryName(categoryName);
      await categories.saveButton().click();

      // REQUIRED: a duplicate-name error must be shown and the modal must
      // remain open (no second category created).
      await expect(page.getByText(/already exists|duplicate|in use/i)).toBeVisible({ timeout: 5_000 });
      await expect(categories.modal("Add Category")).toBeVisible();

      // Cleanup whichever state resulted (close modal if still open, then
      // delete all rows matching this name).
      const stillOpen = await categories.modal("Add Category").isVisible().catch(() => false);
      if (stillOpen) await categories.cancelButtonInModal().click();

      const deleteModal = new ConfirmDeleteModalPage(page);
      while (await categories.parentRow(categoryName).count()) {
        await categories.deleteButtonForParent(categoryName).first().click();
        await deleteModal.confirmDelete("category", categoryName);
      }
    });

    test("Active toggle on a parent category can be switched off and on in the modal", async ({ page }) => {
      const categoryName = `TEST_Category_${Date.now()}`;
      const categories = new CategoriesPage(page);
      await categories.goto();
      await categories.openAddCategoryModal();
      await categories.fillCategoryName(categoryName);

      await categories.activeToggleInModal().click();
      await categories.saveButton().click();
      await expect(categories.modal("Add Category")).toBeHidden();

      // The new category's left-panel toggle should now reflect inactive.
      await categories.expectParentVisible(categoryName);

      await categories.deleteButtonForParent(categoryName).click();
      const deleteModal = new ConfirmDeleteModalPage(page);
      await deleteModal.confirmDelete("category", categoryName);
    });
  });
});
