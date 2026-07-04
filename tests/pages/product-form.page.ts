import { Page, Locator, expect } from "@playwright/test";

/**
 * Add/Edit Product (app/(admin)/products/[id]/page.tsx). Same component for
 * both /products/new (isNew) and /products/:id. No data-testid anywhere;
 * every field has a real <label> with required fields marked with a
 * trailing "*", so getByLabel works for all text/number/select inputs.
 * Numeric fields render `value={mrp || ""}` — entering 0 visually empties
 * the box, so assertions on numeric fields should tolerate that.
 */
export class ProductFormPage {
  constructor(private page: Page) {}

  // --- Basic Info ---
  get nameInput(): Locator {
    return this.page.getByPlaceholder("e.g. Classmate Spiral Notebook A5");
  }

  get descriptionTextarea(): Locator {
    return this.page.getByPlaceholder("Product description for customers…");
  }

  get brandInput(): Locator {
    // exact:true required — "e.g. Classmate" is otherwise a substring match
    // of the Name field's placeholder ("e.g. Classmate Spiral Notebook A5"),
    // causing a strict-mode "resolved to 2 elements" violation.
    return this.page.getByPlaceholder("e.g. Classmate", { exact: true });
  }

  get skuInput(): Locator {
    return this.page.getByPlaceholder("e.g. CLS-NB-A5-001");
  }

  // --- Pricing & Stock ---
  // These <label> elements have no htmlFor/id and don't wrap their <input>
  // (plain sibling <div><label>…</label><input/></div> markup), so
  // getByLabel() cannot associate them. Fall back to a scoped traversal from
  // the label text to its following-sibling input, same pattern already
  // used in login.page.ts for the password-toggle button.
  get mrpInput(): Locator {
    return this.page
      .locator("label", { hasText: "MRP (₹)" })
      .locator("xpath=following-sibling::input[1]");
  }

  get salePriceInput(): Locator {
    return this.page
      .locator("label", { hasText: "Sale Price (₹)" })
      .locator("xpath=following-sibling::input[1]");
  }

  get stockQtyInput(): Locator {
    return this.page
      .locator("label", { hasText: "Stock Qty" })
      .locator("xpath=following-sibling::input[1]");
  }

  get lowThresholdInput(): Locator {
    return this.page
      .locator("label", { hasText: "Low Threshold" })
      .locator("xpath=following-sibling::input[1]");
  }

  get discountBadge(): Locator {
    return this.page.getByText(/% off/);
  }

  // --- Images ---
  get imageDropzone(): Locator {
    return this.page.getByText("Drop images here or click to upload");
  }

  get imageFileInput(): Locator {
    // Hidden <input type="file">, only one on this page.
    return this.page.locator('input[type="file"][accept="image/*"]');
  }

  get primaryBadge(): Locator {
    return this.page.getByText("Primary");
  }

  get removeImageButtons(): Locator {
    return this.page.getByRole("button", { name: "Remove image" });
  }

  get uploadedImageThumbnails(): Locator {
    return this.page.locator('img[alt^="Product image"]');
  }

  // --- Category ---
  // Same unlabelled-<select> situation as the pricing inputs above — no
  // htmlFor/id, so target via the <select>'s default placeholder option
  // text instead, which is unique per dropdown.
  get categorySelect(): Locator {
    return this.page.locator("select").filter({ has: this.page.locator('option[value=""]', { hasText: "Select category" }) });
  }

  get subcategorySelect(): Locator {
    return this.page.locator("select").filter({ has: this.page.locator('option[value=""]', { hasText: "Select subcategory" }) });
  }

  // --- Status toggles (custom <div> switches inside a <label>, no role) ---
  toggleByLabel(label: string): Locator {
    return this.page.locator("label", { hasText: label }).locator("div").first();
  }

  get activeToggle(): Locator {
    return this.toggleByLabel("Active (visible on app)");
  }

  get featuredToggle(): Locator {
    return this.toggleByLabel("Featured");
  }

  get bestSellerToggle(): Locator {
    return this.toggleByLabel("Best Seller");
  }

  get newArrivalToggle(): Locator {
    return this.toggleByLabel("New Arrival");
  }

  // --- SEO ---
  get slugInput(): Locator {
    return this.page.getByPlaceholder("classmate-spiral-notebook-a5");
  }

  get slugPreview(): Locator {
    // "/products/<slug>" preview line directly under the slug input.
    return this.page.locator("p", { hasText: "/products/" });
  }

  // --- Bottom action bar ---
  get cancelButton(): Locator {
    return this.page.getByRole("button", { name: "Cancel" });
  }

  get saveDraftButton(): Locator {
    return this.page.getByRole("button", { name: "Save Draft" });
  }

  get publishButton(): Locator {
    return this.page.getByRole("button", { name: "Publish Product" });
  }

  get saveProductButton(): Locator {
    return this.page.getByRole("button", { name: "Save Product" });
  }

  get pageHeading(): Locator {
    return this.page.getByRole("heading", { level: 1 });
  }

  async gotoNew() {
    await this.page.goto("/products/new");
    await expect(this.nameInput).toBeVisible();
  }

  async gotoEdit(id: string) {
    await this.page.goto(`/products/${id}`);
    await expect(this.nameInput).toBeVisible();
  }

  async fillRequiredFields(opts: {
    name: string;
    brand: string;
    category: string;
    mrp: number;
    salePrice: number;
  }) {
    await this.nameInput.fill(opts.name);
    await this.brandInput.fill(opts.brand);
    await this.categorySelect.selectOption({ label: opts.category });
    await this.mrpInput.fill(String(opts.mrp));
    await this.salePriceInput.fill(String(opts.salePrice));
  }

  async uploadImage(filePath: string) {
    await this.imageFileInput.setInputFiles(filePath);
  }

  async uploadImages(filePaths: string[]) {
    await this.imageFileInput.setInputFiles(filePaths);
  }

  async removeFirstImage() {
    await this.removeImageButtons.first().click();
  }

  /**
   * The generic-toast validation path in onSubmit() (skill.md §3a confirmed
   * gap: no field-level error UI exists for required fields on this form).
   * This helper names the actual toast text so the test fails loudly/clearly
   * if/when field-level errors are implemented and this copy disappears.
   */
  get genericValidationToast(): Locator {
    return this.page.getByText("Fill name, brand, category, MRP and sale price");
  }

  async expectOnProductsList() {
    await expect(this.page).toHaveURL(/\/products(\?|$)/);
  }

  async expectOnProductDetail(id?: string) {
    if (id) {
      await expect(this.page).toHaveURL(new RegExp(`/products/${id}$`));
    } else {
      await expect(this.page).toHaveURL(/\/products\/(?!new)[^/]+$/);
    }
  }
}
