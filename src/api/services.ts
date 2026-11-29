import { apiClient } from "./client";
import type { Category, Product, ProductReview } from "../data/products";

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface CategoryDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  parentId: number | null;
}

export interface ProductSearch {
  q?: string;
  categoryId?: number;
  brand?: string[];
  minPrice?: number;
  maxPrice?: number;
  minimumRating?: number;
  inStock?: boolean;
  page?: number;
  size?: number;
  sortBy?: "name" | "price" | "rating" | "reviewCount" | "createdAt";
  direction?: "asc" | "desc";
}

export interface ProductSummaryDto {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount: number;
  stockQuantity: number;
  image: string | null;
}

export interface ProductDetailDto extends ProductSummaryDto {
  description: string;
  categoryId: number;
  images: { id: number; url: string; altText: string | null; displayOrder: number }[];
  createdAt: string;
}

export interface CartDto {
  id: number;
  items: CartItemDto[];
  itemCount: number;
  originalSubtotal: number;
  productSavings: number;
  subtotal: number;
  delivery: number;
  estimatedTotal: number;
  amountUntilFreeDelivery: number;
}

export interface CartItemDto {
  productId: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  image: string | null;
  quantity: number;
  stockQuantity: number;
  unitPrice: number;
  originalUnitPrice: number;
  lineTotal: number;
  savings: number;
}

export interface AddressDto {
  id: number;
  recipientName: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone: string;
  defaultAddress: boolean;
}

export type AddressInput = Omit<AddressDto, "id">;

export interface OrderDto {
  id: number;
  orderNumber: string;
  status: string;
  subtotal: number;
  discount: number;
  delivery: number;
  tax: number;
  total: number;
  createdAt: string;
  deliveryAddress: Omit<AddressDto, "id" | "defaultAddress">;
  items: { productId: number; name: string; sku: string; unitPrice: number; originalUnitPrice: number; quantity: number; lineTotal: number }[];
  payment: { method: string; status: string; amount: number };
}

export interface PaymentIntentDto {
  orderId: number;
  paymentIntentId: string | null;
  clientSecret: string | null;
  publishableKey: string;
  status: string;
  amount: number;
  currency: string;
}

export interface PaymentDto {
  id: number;
  orderId: number;
  orderNumber: string;
  method: "CARD" | "DIGITAL_WALLET" | "CASH_ON_DELIVERY";
  status: "PENDING" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "REFUNDED" | "CANCELLED";
  amount: number;
  providerReference: string | null;
  createdAt: string;
}

export interface LowStockProductDto {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  stockQuantity: number;
  lowStockThreshold: number;
}

export interface AdminDashboardDto {
  totalSales: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  revenue: { date: string; amount: number }[];
  recentOrders: AdminOrderDto[];
}

export interface AdminOrderDto {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  status: string;
  total: number;
  itemCount: number;
  createdAt: string;
}

export interface AdminProductDto {
  id: number;
  sku: string;
  name: string;
  description: string;
  brand: string;
  categoryId: number;
  category: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount: number;
  stockQuantity: number;
  active: boolean;
  images: { id: number; url: string; altText: string | null; displayOrder: number }[];
  updatedAt: string;
}

export interface AdminProductInput {
  sku: string;
  name: string;
  description: string;
  brand: string;
  categoryId: number;
  price: number;
  originalPrice: number;
  stockQuantity: number;
  active: boolean;
  imageUrls: string[];
}

export interface AdminCategoryDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  parentId: number | null;
  active: boolean;
  updatedAt: string;
}

export interface AdminCustomerDto {
  id: number;
  fullName: string;
  email: string;
  joinedAt: string;
  totalOrders: number;
  totalSpend: number;
}

export interface AuthDto {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: { id: number; fullName: string; email: string; roles: string[] };
}

interface ApiPage<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export function mapProduct(dto: ProductSummaryDto | ProductDetailDto): Product {
  const detail = dto as ProductDetailDto;
  const images = detail.images?.map((image) => image.url).filter(Boolean) ?? [];
  return {
    id: dto.id,
    title: dto.name,
    category: dto.category as Category,
    price: Number(dto.price),
    originalPrice: Number(dto.originalPrice),
    rating: Number(dto.rating),
    reviewCount: dto.reviewCount,
    delivery: "Delivery options at checkout",
    image: images[0] ?? dto.image ?? "",
    images,
    brand: dto.brand,
    stock: dto.stockQuantity,
    description: "description" in dto ? dto.description : undefined,
    createdAt: "createdAt" in dto ? dto.createdAt : undefined,
  };
}

export async function register(input: { fullName: string; email: string; password: string }) {
  const response = await apiClient.post<AuthDto>("/auth/register", input);
  return response.data;
}

export async function login(input: { email: string; password: string }) {
  const response = await apiClient.post<AuthDto>("/auth/login", input);
  return response.data;
}

export async function getProfile() {
  const response = await apiClient.get<AuthDto["user"]>("/users/me");
  return response.data;
}

export async function getCategories() {
  const response = await apiClient.get<CategoryDto[]>("/categories");
  return response.data;
}

export async function getBrands() {
  const response = await apiClient.get<string[]>("/brands");
  return response.data;
}

export async function getProducts(filters: ProductSearch = {}) {
  const response = await apiClient.get<ApiPage<ProductSummaryDto>>("/products", { params: filters });
  return response.data;
}

export async function getProduct(id: number) {
  const response = await apiClient.get<ProductDetailDto>(`/products/${id}`);
  return response.data;
}

export async function getReviews(productId: number, page = 0) {
  const response = await apiClient.get<ApiPage<{
    id: number;
    author: string;
    rating: number;
    title: string;
    body: string;
    verifiedPurchase: boolean;
    createdAt: string;
  }>>(`/products/${productId}/reviews`, { params: { page, size: 10 } });
  return response.data.content.map((review): ProductReview => ({
    id: review.id,
    author: review.author,
    rating: review.rating,
    title: review.title,
    body: review.body,
    date: new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(review.createdAt)),
    verified: review.verifiedPurchase,
  }));
}

export async function getCart() {
  const response = await apiClient.get<CartDto>("/cart");
  return response.data;
}

export async function addCartItem(productId: number, quantity: number) {
  const response = await apiClient.post<CartDto>("/cart/items", { productId, quantity });
  return response.data;
}

export async function updateCartItem(productId: number, quantity: number) {
  const response = await apiClient.put<CartDto>(`/cart/items/${productId}`, { quantity });
  return response.data;
}

export async function removeCartItem(productId: number) {
  const response = await apiClient.delete<CartDto>(`/cart/items/${productId}`);
  return response.data;
}

export async function clearCart() {
  await apiClient.delete("/cart");
}

export async function getAddresses() {
  const response = await apiClient.get<AddressDto[]>("/addresses");
  return response.data;
}

export async function saveAddress(input: AddressInput) {
  const response = await apiClient.post<AddressDto>("/addresses", input);
  return response.data;
}

export async function createOrder(addressId: number, paymentMethod: "CARD" | "DIGITAL_WALLET" | "CASH_ON_DELIVERY") {
  const response = await apiClient.post<OrderDto>("/orders", { addressId, paymentMethod });
  return response.data;
}

export async function createPaymentIntent(orderId: number) {
  const response = await apiClient.post<PaymentIntentDto>(`/payments/orders/${orderId}/intent`);
  return response.data;
}

export async function getPayment(orderId: number) {
  const response = await apiClient.get<PaymentDto>(`/payments/orders/${orderId}`);
  return response.data;
}

export async function cancelOrder(orderId: number) {
  const response = await apiClient.post<PaymentDto>(`/orders/${orderId}/cancel`);
  return response.data;
}

export async function getLowStockProducts() {
  const response = await apiClient.get<LowStockProductDto[]>("/admin/inventory/low-stock");
  return response.data;
}

export async function updateProductStock(productId: number, stockQuantity: number, note: string) {
  const response = await apiClient.patch<LowStockProductDto>(`/admin/inventory/products/${productId}`, { stockQuantity, note });
  return response.data;
}

export async function getAdminDashboard() {
  const response = await apiClient.get<AdminDashboardDto>("/admin/dashboard");
  return response.data;
}

export async function getAdminProducts(search = "", page = 0) {
  const response = await apiClient.get<ApiPage<AdminProductDto>>("/admin/products", {
    params: { search: search || undefined, page, size: 25 },
  });
  return response.data;
}

export async function getAdminProduct(productId: number) {
  const response = await apiClient.get<AdminProductDto>(`/admin/products/${productId}`);
  return response.data;
}

export async function saveAdminProduct(input: AdminProductInput, productId?: number) {
  const response = productId === undefined
    ? await apiClient.post<AdminProductDto>("/admin/products", input)
    : await apiClient.put<AdminProductDto>(`/admin/products/${productId}`, input);
  return response.data;
}

export async function archiveAdminProduct(productId: number) {
  await apiClient.delete(`/admin/products/${productId}`);
}

export async function uploadAdminProductImage(file: File) {
  const body = new FormData();
  body.append("file", file);
  const response = await apiClient.post<{ url: string }>("/admin/products/images", body, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function getAdminCategories() {
  const response = await apiClient.get<AdminCategoryDto[]>("/admin/categories");
  return response.data;
}

export async function saveAdminCategory(
  input: { name: string; slug: string; description: string },
  categoryId?: number,
) {
  const response = categoryId === undefined
    ? await apiClient.post<AdminCategoryDto>("/admin/categories", input)
    : await apiClient.put<AdminCategoryDto>(`/admin/categories/${categoryId}`, input);
  return response.data;
}

export async function archiveAdminCategory(categoryId: number) {
  await apiClient.delete(`/admin/categories/${categoryId}`);
}

export async function getAdminInventory(page = 0) {
  const response = await apiClient.get<ApiPage<LowStockProductDto>>("/admin/inventory", {
    params: { page, size: 50 },
  });
  return response.data;
}

export async function getAdminOrders(page = 0) {
  const response = await apiClient.get<ApiPage<AdminOrderDto>>("/admin/orders", {
    params: { page, size: 25 },
  });
  return response.data;
}

export async function updateAdminOrderStatus(orderId: number, status: string) {
  const response = await apiClient.patch<AdminOrderDto>(`/admin/orders/${orderId}/status`, { status });
  return response.data;
}

export async function getAdminCustomers(search = "", page = 0) {
  const response = await apiClient.get<ApiPage<AdminCustomerDto>>("/admin/customers", {
    params: { search: search || undefined, page, size: 25 },
  });
  return response.data;
}

export async function getOrders(page = 0) {
  const response = await apiClient.get<ApiPage<OrderDto>>("/orders", { params: { page, size: 10 } });
  return response.data;
}

export async function getOrder(orderId: number) {
  const response = await apiClient.get<OrderDto>(`/orders/${orderId}`);
  return response.data;
}
