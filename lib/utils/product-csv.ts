/**
 * Product CSV format shared by the template, the export and the import
 * (backend: src/modules/admin/products/products.import.js). Keep the column
 * list in step with PRODUCT_CSV_COLUMNS there.
 */

export const PRODUCT_CSV_COLUMNS = [
  "name",
  "brand",
  "category",
  "subcategory",
  "mrp",
  "salePrice",
  "stock",
  "sku",
  "description",
  "images",
  "status",
  "lowStockThreshold",
  "weightKg",
  "gstRate",
  "hsnCode",
  "featured",
  "bestSeller",
  "newArrival",
  "tags",
  "slug",
] as const;

export interface ColumnGuideRow {
  column: string;
  /** "Yes" = needed for new products. */
  required: boolean;
  what: string;
  example: string;
}

/** Shown in the import window, so nobody has to guess what a column wants. */
export const COLUMN_GUIDE: ColumnGuideRow[] = [
  { column: "name", required: true, what: "Product name as customers see it", example: "Classmate Notebook A5" },
  { column: "brand", required: true, what: "Brand name", example: "Classmate" },
  { column: "category", required: true, what: "A category name from Categories (a subcategory name also works)", example: "School Stationery" },
  { column: "subcategory", required: false, what: "A subcategory of that category", example: "Notebooks" },
  { column: "mrp", required: true, what: "MRP in ₹ (numbers only; ₹ and commas are fine)", example: "120" },
  { column: "salePrice", required: true, what: "Selling price in ₹, not more than the MRP", example: "99" },
  { column: "stock", required: false, what: "Units in stock (whole number). Empty = 0 for new products", example: "50" },
  { column: "sku", required: false, what: "Your product code. A row whose SKU already exists UPDATES that product", example: "CM-A5-200" },
  { column: "description", required: false, what: "Shown on the product page. Line breaks are kept", example: "Ruled, 200 pages" },
  {
    column: "images",
    required: false,
    what: "Up to 8 images, separated by |. Each is a link (https://…, Google Drive or Dropbox share links work) or the file name of a picture you attach in the import window. The first is the main image",
    example: "https://…/front.jpg | back.jpg",
  },
  { column: "status", required: false, what: "Active (shown in the app) or Draft (hidden). Empty = Active", example: "Active" },
  { column: "lowStockThreshold", required: false, what: "Warn when stock falls to this. Empty = 5", example: "5" },
  { column: "weightKg", required: false, what: "Weight of one unit in kg, for delivery charges", example: "0.25" },
  { column: "gstRate", required: false, what: "0, 5, 12, 18 or 28. Empty = store default", example: "12" },
  { column: "hsnCode", required: false, what: "4, 6 or 8 digits, for the GST invoice", example: "4820" },
  { column: "featured", required: false, what: "yes or no", example: "no" },
  { column: "bestSeller", required: false, what: "yes or no", example: "yes" },
  { column: "newArrival", required: false, what: "yes or no", example: "no" },
  { column: "tags", required: false, what: "Search words, separated by |", example: "notebook | a5" },
  { column: "slug", required: false, what: "Web address part. Leave empty to make one from the name", example: "" },
];

/** One RFC 4180 cell: quoted when it holds a comma, quote or line break. */
export function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvRow(cells: unknown[]): string {
  return cells.map(csvCell).join(",");
}

interface CategoryLike {
  name: string;
  subcategories?: { name: string }[];
}

/**
 * The template: the header plus two example rows. Their SKUs start with
 * "EXAMPLE-", which the import refuses, so a template imported as-is can't
 * create sample products. The examples use the store's own categories when
 * there are any, so the file shows names that will actually match.
 */
export function buildProductTemplate(categories: CategoryLike[] = []): string {
  const first = categories[0];
  const second = categories[1] ?? first;
  const cat1 = first?.name ?? "School Stationery";
  const sub1 = first ? (first.subcategories?.[0]?.name ?? "") : "Notebooks";
  const cat2 = second?.name ?? "School Stationery";
  const sub2 = second ? (second.subcategories?.[1]?.name ?? second.subcategories?.[0]?.name ?? "") : "Pens";
  const rows: string[][] = [
    [...PRODUCT_CSV_COLUMNS],
    [
      "Classmate Spiral Notebook A5 (200 pages)",
      "Classmate",
      cat1,
      sub1,
      "120",
      "99",
      "50",
      "EXAMPLE-CM-A5-200",
      "Single-line ruled, 200 pages, spiral bound.",
      "https://example.com/images/notebook-front.jpg | https://example.com/images/notebook-back.jpg",
      "Active",
      "5",
      "0.25",
      "12",
      "4820",
      "no",
      "yes",
      "no",
      "notebook | a5 | ruled",
      "",
    ],
    [
      "Cello Gripper Ball Pen (Pack of 10)",
      "Cello",
      cat2,
      sub2,
      "100",
      "90",
      "200",
      "EXAMPLE-CELLO-10",
      "Smooth blue ink, rubber grip.",
      "cello-pen-pack.jpg",
      "Draft",
      "20",
      "0.12",
      "18",
      "9608",
      "no",
      "no",
      "yes",
      "pen | blue",
      "",
    ],
  ];
  // BOM: Excel then reads ₹ and other non-ASCII text correctly.
  return `﻿${rows.map(csvRow).join("\r\n")}\r\n`;
}

/**
 * A CSV of just the rows that failed, in the file's own columns plus an
 * "error" column, so the admin can fix those rows and import that file again
 * (the rows that worked aren't in it, so nothing is created twice).
 */
export function buildFailedRowsCsv(
  headers: string[],
  rows: { row: number; message?: string; values?: string[] }[],
): string {
  const failed = rows.filter((r) => r.values);
  const head = [...headers.filter((h) => h.toLowerCase() !== "error"), "error"];
  const errorIndex = headers.findIndex((h) => h.toLowerCase() === "error");
  const lines = [csvRow(head)];
  for (const r of failed) {
    const values = (r.values ?? []).filter((_, i) => i !== errorIndex);
    while (values.length < head.length - 1) values.push("");
    lines.push(csvRow([...values.slice(0, head.length - 1), `Row ${r.row}: ${r.message ?? ""}`]));
  }
  return `﻿${lines.join("\r\n")}\r\n`;
}

/** Saves text as a downloaded file in the browser. */
export function downloadText(text: string, filename: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
