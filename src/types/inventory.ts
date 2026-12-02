export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export type TransactionType = 'sale' | 'purchase';

export type UserRole = 'admin' | 'user';

export type NavSection =
  | 'overview'
  | 'products'
  | 'transactions'
  | 'alerts'
  | 'suppliers'
  | 'reports'
  | 'access';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  role: UserRole;
  status: 'active' | 'disabled';
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  shopId?: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  leadTimeDays: number;
}

export interface Product {
  id: string;
  shopId?: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  reorderLevel: number;
  supplierId: string;
  updatedAt: string;
}

export interface StockTransaction {
  id: string;
  shopId?: string;
  type: TransactionType;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  previousStock: number;
  newStock: number;
  partyName: string;
  referenceNo: string;
  note: string;
  recordedBy?: string;
  recordedByName?: string;
  timestamp: string;
}

export interface ShopSettings {
  shopName: string;
  ownerName: string;
  location: string;
  currencySymbol: '₹' | '$' | '€' | '£';
  defaultReorderLevel: number;
}

export interface ProductFormValues {
  sku: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  reorderLevel: number;
  supplierId: string;
}

export interface TransactionFormValues {
  type: TransactionType;
  productId: string;
  quantity: number;
  unitPrice: number;
  partyName: string;
  referenceNo: string;
  note: string;
}
