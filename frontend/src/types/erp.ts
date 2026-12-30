export type Page =
  | "Dashboard"
  | "Categories"
  | "Products"
  | "Customers"
  | "Suppliers"
  | "Purchases"
  | "Sales"
  | "Inventory"
  | "Collections"
  | "Progress"
  | "Reports";

export type Item = {
  id: number;
  name: string;
  code?: string;
  description?: string;
  category?: string;
  categoryId?: number;
  unit?: string;
  phone?: string;
  address?: string;
  contactPerson?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  stock?: number;
  outstandingAmount?: number;
  isActive?: boolean;
};

export type TransactionItem = {
  id: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
};

export type Transaction = {
  id: number;
  productId?: number;
  customerId?: number;
  supplierId?: number;
  quantity?: number;
  unitPrice?: number;
  totalAmount?: number;
  grandTotal?: number;
  paidAmount?: number;
  balanceAmount?: number;
  amount?: number;
  paymentType?: string;
  paymentMode?: string;
  notes?: string;
  purchaseDate?: string;
  saleDate?: string;
  collectionDate?: string;
  invoiceNumber?: string;
  receiptNumber?: string;
  items?: TransactionItem[];
};

export type Line = {
  productId: string;
  quantity: string;
  unitPrice: string;
};

export type ProgressPeriod = "daily" | "weekly" | "monthly";

export type ProgressPoint = {
  label: string;
  sales: number;
  purchases: number;
  collections: number;
  cashSales: number;
  creditSales: number;
};

export type TopProductStat = {
  productId: number;
  name: string;
  quantitySold: number;
  revenue: number;
};

export type ProgressData = {
  period: ProgressPeriod;
  totals: {
    sales: number;
    purchases: number;
    collections: number;
    cashSales: number;
    creditSales: number;
    outstanding: number;
  };
  currentPeriod: {
    label: string;
    sales: number;
    purchases: number;
    collections: number;
    salesGrowthPct: number;
    purchasesGrowthPct: number;
    collectionsGrowthPct: number;
  };
  highestSalesPeriod: { label: string; amount: number } | null;
  lowestSalesPeriod: { label: string; amount: number } | null;
  averageRates: {
    purchaseRate: number;
    sellingRate: number;
  };
  inventorySummary: {
    totalProducts: number;
    activeProducts: number;
    totalStockUnits: number;
    lowStockCount: number;
    outOfStockCount: number;
    stockValue: number;
  };
  topProducts: TopProductStat[];
  series: ProgressPoint[];
};
