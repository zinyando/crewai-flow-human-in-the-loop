export interface Expense {
  id: string;
  date: string;
  merchant: string;
  description: string;
  category: string;
  amount: number;
}

export type ExpenseFormData = Omit<Expense, 'id'>;
