export interface Expense {
  id: string;
  date: string;
  merchant: string;
  description: string;
  category: string;
  amount: number;
  image?: string; // Base64 encoded image or URL
}

export type ExpenseFormData = Omit<Expense, 'id'>;
