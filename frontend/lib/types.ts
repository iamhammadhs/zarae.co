export interface Me {
  id: string;
  email: string;
  full_name: string;
  partner_id: string | null;
}

export interface Partner {
  id: string;
  name: string;
  email: string;
  equity_percent: string;
  initial_investment: string;
  balance: string;
}

export type LedgerEntryType =
  | "initial_investment"
  | "expense_settlement"
  | "distribution"
  | "adjustment";

export interface LedgerEntry {
  id: string;
  entry_type: LedgerEntryType;
  amount: string;
  description: string | null;
  expense_id: string | null;
  created_at: string;
}

export interface PartnerDetail extends Partner {
  ledger_entries: LedgerEntry[];
}

export interface Expense {
  id: string;
  description: string;
  amount: string;
  category: string;
  expense_date: string;
  notes: string | null;
  paid_by_partner_id: string | null;
  created_by: string | null;
  created_by_name: string | null;
  has_receipt: boolean;
  created_at: string;
}

export interface ShopifyOrder {
  id: string;
  shopify_order_id: string;
  order_number: string;
  total_amount: string;
  currency: string;
  financial_status: string | null;
  customer_name: string | null;
  ordered_at: string;
}

export interface ShopifyStatus {
  connected: boolean;
  shop_domain: string | null;
  oauth_configured: boolean;
}

export interface TaskSetting {
  id: string;
  task_key: string;
  display_name: string;
  enabled: boolean;
  interval_seconds: number;
  last_run_at: string | null;
}

export interface CategoryTotal {
  category: string;
  total: string;
}

export interface DashboardSummary {
  partners: Partner[];
  total_expenses: string;
  total_sales_revenue: string;
  expenses_by_category: CategoryTotal[];
  recent_expenses: Expense[];
  recent_orders: ShopifyOrder[];
  currency: string;
}
