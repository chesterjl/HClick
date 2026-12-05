// client/src/service/types.ts

export type Role = 'owner' | 'manager' | 'staff';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  address?: string;
  isActive: boolean;
  suspensionReason?: string;
  suspendedAt?: string;
  mustChangePassword?: boolean;
  createdAt: string;
}

// Backend always answers { success, message?, ...payload }
export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  expiresIn: string;
  user: User;
}

export interface Paginated<T> {
  success: boolean;
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Create/update responses: { success, message, data }
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ListResponse<T> {
  success: boolean;
  data: T[];
}

export interface Category { _id: string; name: string; productCount?: number }
export interface Brand { _id: string; name: string; productCount?: number }

export interface Product {
  _id: string;
  categoryId: { _id: string; name: string } | string;
  brandId: { _id: string; name: string } | string;
  supplierId?: string; // not populated by the list endpoint
  name: string;
  sku: string;
  description?: string;
  stock: number;
  reorderLevel: number;
  costPrice?: number; 
  price: number;
  isActive: boolean;
  imageUrl?: string;
}

export interface Supplier {
  _id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  inUse?: boolean;
  isActive: boolean;
}

export interface Purchase {
  _id: string;
  referenceNo: string;
  supplierId: { _id: string; name: string } | null;
  createdBy: { _id: string; name: string } | null;
  totalAmount: number;
  purchaseDate: string;
  notes?: string;
}

export interface PurchaseItem {
  productId: string;
  name: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
}

// GET /purchases/:id (adds items and the supplier's contact details)
export interface PurchaseDetail extends Omit<Purchase, 'supplierId'> {
  supplierId: { _id: string; name: string; phone?: string; email?: string } | null;
  items: PurchaseItem[];
}

export interface Sale {
  _id: string;
  invoiceNo: string;
  customerName?: string;
  totalAmount: number;
  paymentMethod: 'cash' | 'card' | 'gcash' | 'bank';
  soldBy: { _id: string; name: string } | null;
  createdAt: string;
}

export interface SaleItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

// GET /sales/:id (adds the line items; the list endpoint leaves them out)
export interface SaleDetail extends Sale {
  items: SaleItem[];
  returnedQty: Record<string, number>; // productId -> units already returned
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface DashboardData {
  summary: { todayRevenue: number; todaySales: number; monthRevenue: number; monthSales: number; products: number; lowStock: number };
  trend: { date: string; revenue: number; sales: number }[];
  topProducts: { productId: string; name: string; quantity: number; revenue: number }[];
  payments: { method: Sale['paymentMethod']; count: number; revenue: number }[];
  lowStockItems: { _id: string; name: string; sku: string; stock: number; reorderLevel: number }[];
}

export type PreorderStatus = 'pending' | 'received' | 'cancelled';

export interface PreorderItem {
  productId: string;
  name: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
}

export interface Preorder {
  _id: string;
  referenceNo: string;
  supplierId: { _id: string; name: string } | null;
  createdBy: { _id: string; name: string } | null;
  items: PreorderItem[];
  totalAmount: number;
  status: PreorderStatus;
  expectedDate?: string;
  notes?: string;
  receivedAt?: string;
  createdAt: string;
  cancelledAt?: string;
}

export interface SaleReturnItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  refundAmount: number;
}

// ---- Reports (GET /reports/*) ----
export interface ReportRange { from: string; to: string }

export interface ReportPage<T> {
  rows: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StaffRow {
  userId: string; 
  name: string; 
  email: string; 
  role: Role; 
  isActive: boolean;
  sales: number; 
  itemsSold: number; 
  revenue: number; 
  profit: number;
  avgSale: number; 
  lastSaleAt: string | null;
}
export interface StaffReport {
  range: ReportRange;
  summary: { staffCount: number; activeStaff: number; totalSales: number; totalProfit: number; totalRevenue: number };
  rows: StaffRow[];
}

export type StockStatus = 'in' | 'low' | 'out';
export interface InventoryRow {
  _id: string; name: string; sku: string; category: string; brand: string;
  stock: number; reorderLevel: number; costPrice?: number; price: number; stockValue: number; status: StockStatus;
}
export interface InventoryReport extends ReportPage<InventoryRow> {
  summary: { products: number; units: number; costValue: number; retailValue: number; lowStock: number; outOfStock: number };
}

export interface ReturnRow {
  _id: string;
  invoiceNo: string;
  items: SaleReturnItem[];
  reason?: string;
  restocked: boolean;
  totalRefund: number;
  processedBy: { _id: string; name: string } | null;
  createdAt: string;
}
export interface ReturnsReport extends ReportPage<ReturnRow> {
  range: ReportRange;
  summary: { returns: number; units: number; totalRefund: number };
  topProducts: { productId: string; name: string; quantity: number; refund: number }[];
}

export type StockReason = 'damaged' | 'lost' | 'found' | 'recount' | 'other';
export type MovementType = 'sale' | 'return' | 'purchase' | 'preorder' | 'adjustment';
export interface StockMovement {
  _id: string; type: MovementType; change: number; reason?: StockReason; note?: string;
  refNo?: string; createdBy: { _id: string; name: string } | null; createdAt: string;
}

export type AuditAction = 'create' | 'update' | 'delete' | 'adjust' | 'status' | 'reset_password' | 'return';
export type AuditEntity = 'product' | 'category' | 'brand' | 'supplier' | 'user' | 'preorder' | 'purchase' | 'sale';
export interface AuditLog {
  _id: string; actorName: string; action: AuditAction; entity: AuditEntity; summary: string; createdAt: string;
}