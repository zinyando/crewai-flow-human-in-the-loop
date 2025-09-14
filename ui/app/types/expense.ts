export interface Expense {
  id: string;
  date: string;
  merchant: string;
  description: string;
  category: string;
  amount: number;
  image?: string; // Base64 encoded image or URL
}

export interface ExpenseItem {
  description: string;
  quantity?: number;
  unit_price?: number;
  total: number;
}

export interface ExpenseReviewData {
  expense_id: string;
  flow_id: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  receipt_url?: string;
  status: string;
  merchant?: string;
  items?: ExpenseItem[];
  tax?: number;
  tip?: number;
  notes?: string;
  reviewed: boolean;
}

export interface ExpenseResumeRequest {
  expense_id: string;
  flow_id: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  receipt_url?: string;
  merchant?: string;
  items?: ExpenseItem[];
  tax?: number;
  tip?: number;
  notes?: string;
  reviewed: boolean;
}

export type ExpenseFormData = Omit<Expense, "id">;
