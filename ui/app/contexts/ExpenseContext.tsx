import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Expense, ExpenseFormData } from '~/types/expense';
import { apiService, type CreateExpenseRequest, type CreateExpenseFromImageRequest } from '~/lib/api';

interface ExpenseContextType {
  expenses: Expense[];
  loading: boolean;
  error: string | null;
  addExpense: (expense: ExpenseFormData, receiptFile?: File) => Promise<void>;
  addExpenseFromImage: (receiptFile: File, onUploadComplete?: () => void) => Promise<void>;
  deleteExpense: (id: string) => void;
  refreshExpenses: () => Promise<void>;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load expenses from API on mount
  useEffect(() => {
    refreshExpenses();
  }, []);

  const refreshExpenses = async () => {
    try {
      setLoading(true);
      setError(null);
      const apiExpenses = await apiService.getExpenses();
      const uiExpenses = apiExpenses.map(apiService.convertToExpense);
      setExpenses(uiExpenses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses');
      console.error('Failed to load expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  const addExpense = async (expenseData: ExpenseFormData, receiptFile?: File) => {
    try {
      setError(null);
      
      // Use unified /expenses endpoint that handles both manual and AI processing
      const createRequest: CreateExpenseRequest = {
        amount: expenseData.amount,
        description: expenseData.description,
        category: expenseData.category,
        date: expenseData.date,
        receipt: receiptFile,
      };

      const apiExpense = await apiService.createExpense(createRequest);
      const uiExpense = apiService.convertToExpense(apiExpense);
      setExpenses(prev => [uiExpense, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create expense');
      console.error('Failed to create expense:', err);
      throw err; // Re-throw so UI can handle it
    }
  };

  const addExpenseFromImage = async (receiptFile: File, onUploadComplete?: () => void) => {
    try {
      setError(null);
      
      // Step 1: Upload the image to get the image_url
      const uploadResponse = await apiService.uploadImage(receiptFile);
      
      // Notify that upload is complete and processing begins
      if (onUploadComplete) {
        onUploadComplete();
      }
      
      // Step 2: Process the uploaded image with AI flow
      const createRequest: CreateExpenseFromImageRequest = {
        image_url: uploadResponse.url,
      };

      const apiExpense = await apiService.createExpenseFromImage(createRequest);
      const uiExpense = apiService.convertToExpense(apiExpense);
      setExpenses(prev => [uiExpense, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create expense from image');
      console.error('Failed to create expense from image:', err);
      throw err; // Re-throw so UI can handle it
    }
  };

  const deleteExpense = (id: string) => {
    // Note: Backend doesn't have delete endpoint yet, so we'll just remove from UI
    setExpenses(prev => prev.filter(expense => expense.id !== id));
  };

  return (
    <ExpenseContext.Provider value={{ expenses, loading, error, addExpense, addExpenseFromImage, deleteExpense, refreshExpenses }}>
      {children}
    </ExpenseContext.Provider>
  );
}

export function useExpenses() {
  const context = useContext(ExpenseContext);
  if (context === undefined) {
    throw new Error('useExpenses must be used within an ExpenseProvider');
  }
  return context;
}
