export type ProductStatus = "Active" | "Draft" | "Out of Stock";

export interface ProductVariant {
  type: string;
  value: string;
  priceOffset: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  sku: string;
  category: string;
  subcategory: string;
  description: string;
  mrp: number;
  salePrice: number;
  stock: number;
  lowStockThreshold: number;
  status: ProductStatus;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  imageUrl: string;
  tags: string[];
  slug: string;
  variants: ProductVariant[];
  lastRestocked: string;
}
