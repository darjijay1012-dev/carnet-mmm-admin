export interface Category {
  id: string;
  name: string;
  icon: string;
  slug: string;
  productCount: number;
  active: boolean;
  sortOrder: number;
  subcategories: Subcategory[];
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
  productCount: number;
  active: boolean;
  sortOrder: number;
}

export const mockCategories: Category[] = [
  {
    id: "CAT001", name: "School Stationery", icon: "📚", slug: "school-stationery", productCount: 48, active: true, sortOrder: 1,
    subcategories: [
      { id: "SUB001", name: "Notebooks", slug: "notebooks", productCount: 12, active: true, sortOrder: 1 },
      { id: "SUB002", name: "Pens", slug: "pens", productCount: 10, active: true, sortOrder: 2 },
      { id: "SUB003", name: "Pencils", slug: "pencils", productCount: 8, active: true, sortOrder: 3 },
      { id: "SUB004", name: "Rulers", slug: "rulers", productCount: 4, active: true, sortOrder: 4 },
      { id: "SUB005", name: "Erasers", slug: "erasers", productCount: 6, active: true, sortOrder: 5 },
      { id: "SUB006", name: "Geometry Boxes", slug: "geometry-boxes", productCount: 4, active: true, sortOrder: 6 },
      { id: "SUB007", name: "Sharpeners", slug: "sharpeners", productCount: 4, active: true, sortOrder: 7 },
    ],
  },
  {
    id: "CAT002", name: "Office Supplies", icon: "🖊️", slug: "office-supplies", productCount: 32, active: true, sortOrder: 2,
    subcategories: [
      { id: "SUB008", name: "Files & Folders", slug: "files-folders", productCount: 8, active: true, sortOrder: 1 },
      { id: "SUB009", name: "Staplers", slug: "staplers", productCount: 4, active: true, sortOrder: 2 },
      { id: "SUB010", name: "Sticky Notes", slug: "sticky-notes", productCount: 6, active: true, sortOrder: 3 },
      { id: "SUB011", name: "Markers", slug: "markers", productCount: 6, active: true, sortOrder: 4 },
      { id: "SUB012", name: "Mechanical Pencils", slug: "mechanical-pencils", productCount: 4, active: true, sortOrder: 5 },
      { id: "SUB013", name: "Tapes", slug: "tapes", productCount: 4, active: true, sortOrder: 6 },
    ],
  },
  {
    id: "CAT003", name: "Paper Products", icon: "📄", slug: "paper-products", productCount: 18, active: true, sortOrder: 3,
    subcategories: [
      { id: "SUB014", name: "Copy Paper", slug: "copy-paper", productCount: 8, active: true, sortOrder: 1 },
      { id: "SUB015", name: "Craft Paper", slug: "craft-paper", productCount: 6, active: true, sortOrder: 2 },
      { id: "SUB016", name: "Letterhead Paper", slug: "letterhead-paper", productCount: 4, active: true, sortOrder: 3 },
    ],
  },
  {
    id: "CAT004", name: "Art & Craft", icon: "🎨", slug: "art-craft", productCount: 24, active: true, sortOrder: 4,
    subcategories: [
      { id: "SUB017", name: "Watercolours", slug: "watercolours", productCount: 5, active: true, sortOrder: 1 },
      { id: "SUB018", name: "Colour Pencils", slug: "colour-pencils", productCount: 5, active: true, sortOrder: 2 },
      { id: "SUB019", name: "Sketch Pens", slug: "sketch-pens", productCount: 5, active: true, sortOrder: 3 },
      { id: "SUB020", name: "Adhesives", slug: "adhesives", productCount: 5, active: true, sortOrder: 4 },
      { id: "SUB021", name: "Origami", slug: "origami", productCount: 4, active: true, sortOrder: 5 },
    ],
  },
  {
    id: "CAT005", name: "Computer Accessories", icon: "💻", slug: "computer-accessories", productCount: 12, active: true, sortOrder: 5,
    subcategories: [
      { id: "SUB022", name: "USB Drives", slug: "usb-drives", productCount: 4, active: true, sortOrder: 1 },
      { id: "SUB023", name: "Mouse Pads", slug: "mouse-pads", productCount: 4, active: true, sortOrder: 2 },
      { id: "SUB024", name: "CD/DVD", slug: "cd-dvd", productCount: 4, active: true, sortOrder: 3 },
    ],
  },
  {
    id: "CAT006", name: "Books & Diaries", icon: "📖", slug: "books-diaries", productCount: 20, active: true, sortOrder: 6,
    subcategories: [
      { id: "SUB025", name: "Diaries", slug: "diaries", productCount: 8, active: true, sortOrder: 1 },
      { id: "SUB026", name: "Planners", slug: "planners", productCount: 6, active: true, sortOrder: 2 },
      { id: "SUB027", name: "Sketch Books", slug: "sketch-books", productCount: 6, active: true, sortOrder: 3 },
    ],
  },
  {
    id: "CAT007", name: "Gift & Packaging", icon: "🎁", slug: "gift-packaging", productCount: 10, active: true, sortOrder: 7,
    subcategories: [
      { id: "SUB028", name: "Gift Wraps", slug: "gift-wraps", productCount: 5, active: true, sortOrder: 1 },
      { id: "SUB029", name: "Ribbons", slug: "ribbons", productCount: 5, active: true, sortOrder: 2 },
    ],
  },
  {
    id: "CAT008", name: "Bulk/Wholesale", icon: "📦", slug: "bulk-wholesale", productCount: 8, active: true, sortOrder: 8,
    subcategories: [
      { id: "SUB030", name: "Bulk Notebooks", slug: "bulk-notebooks", productCount: 4, active: true, sortOrder: 1 },
      { id: "SUB031", name: "Bulk Pens", slug: "bulk-pens", productCount: 4, active: true, sortOrder: 2 },
    ],
  },
];
