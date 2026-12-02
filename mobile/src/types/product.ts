
export type ProductCategory =
  | "Purifiers"
  | "Dispensers"
  | "Pumps"
  | "Filters"
  | "Spare Parts";

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  description: string;
  retailPrice: number;
  wholesalePrice: number;
  stock: number;
  imageUrl: string;
  isActive: boolean;
  createdAt?: unknown;
}
