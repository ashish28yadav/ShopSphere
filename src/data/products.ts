export type Category = string;

export interface Product {
  id: number;
  title: string;
  category: Category;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount: number;
  delivery: string;
  image: string;
  badge?: string;
  brand?: string;
  description?: string;
  images?: string[];
  stock?: number;
  createdAt?: string;
  reviews?: ProductReview[];
}

export interface ProductReview {
  id: number;
  author: string;
  rating: number;
  date: string;
  title: string;
  body: string;
  verified: boolean;
}
