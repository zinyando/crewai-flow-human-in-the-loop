import React, { createContext, useContext, useState, useEffect } from "react";
import type {
  Expense,
  ExpenseFormData,
  ExpenseReviewData,
} from "~/types/expense";
import {
  apiService,
  type CreateExpenseRequest,
  type CreateExpenseFromImageRequest,
  type UpdateExpenseRequest,
} from "~/lib/api";

interface ExpenseContextType {
  expenses: Expense[];
  loading: boolean;
  error: string | null;
  pendingReview: ExpenseReviewData | null;
  addExpense: (expense: ExpenseFormData, receiptFile?: File) => Promise<void>;
  addExpenseFromImage: (
    receiptFile: File,
    onUploadComplete?: () => void
  ) => Promise<ExpenseReviewData>;
  confirmExpense: (reviewData: ExpenseReviewData) => Promise<void>;
  clearPendingReview: () => void;
  deleteExpense: (id: string) => Promise<void>;
  editExpense: (id: string, data: UpdateExpenseRequest) => Promise<void>;
  refreshExpenses: () => Promise<void>;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingReview, setPendingReview] = useState<ExpenseReviewData | null>(
    null
  );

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
      setError(err instanceof Error ? err.message : "Failed to load expenses");
      console.error("Failed to load expenses:", err);
    } finally {
      setLoading(false);
    }
  };

  const addExpense = async (
    expenseData: ExpenseFormData,
    receiptFile?: File
  ) => {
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
      setExpenses((prev) => [uiExpense, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create expense");
      console.error("Failed to create expense:", err);
      throw err; // Re-throw so UI can handle it
    }
  };

  const addExpenseFromImage = async (
    receiptFile: File,
    onUploadComplete?: () => void
  ): Promise<ExpenseReviewData> => {
    try {
      setError(null);

      // Step 1: Upload the image to get the receipt_url
      const uploadResponse = await apiService.uploadImage(receiptFile);

      // Notify that upload is complete and processing begins
      if (onUploadComplete) {
        onUploadComplete();
      }

      // Step 2: Process the uploaded image with AI flow
      const createRequest: CreateExpenseFromImageRequest = {
        receipt_url: uploadResponse.url,
      };

      const reviewData = await apiService.createExpenseFromImage(createRequest);
      setPendingReview(reviewData);
      return reviewData;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create expense from image"
      );
      console.error("Failed to create expense from image:", err);
      throw err; // Re-throw so UI can handle it
    }
  };

  const confirmExpense = async (reviewData: ExpenseReviewData) => {
    try {
      setError(null);

      // Create update request from review data
      const updateRequest: UpdateExpenseRequest = {
        id: reviewData.id,
        amount: reviewData.amount,
        description: reviewData.description,
        category: reviewData.category,
        date: reviewData.date,
        merchant: reviewData.merchant,
        items: reviewData.items,
        tax: reviewData.tax,
        tip: reviewData.tip,
        notes: reviewData.notes,
        receipt_url: reviewData.receipt_url,
      };

      // Update the expense via API
      const apiExpense = await apiService.updateExpense(
        reviewData.id,
        updateRequest
      );
      const uiExpense = apiService.convertToExpense(apiExpense);

      // Update local state
      setExpenses((prev) => [uiExpense, ...prev]);
      setPendingReview(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to confirm expense"
      );
      console.error("Failed to confirm expense:", err);
      throw err;
    }
  };

  const clearPendingReview = () => {
    setPendingReview(null);
  };

  const deleteExpense = async (id: string) => {
    try {
      setError(null);
      
      // Call API to delete expense
      await apiService.deleteExpense(id);
      
      // Remove from local state
      setExpenses((prev) => prev.filter((expense) => expense.id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete expense"
      );
      console.error("Failed to delete expense:", err);
      throw err;
    }
  };

  const editExpense = async (id: string, data: UpdateExpenseRequest) => {
    try {
      setError(null);
      
      // Call API to edit expense
      const apiExpense = await apiService.editExpense(id, data);
      const uiExpense = apiService.convertToExpense(apiExpense);
      
      // Update local state
      setExpenses((prev) => 
        prev.map((expense) => expense.id === id ? uiExpense : expense)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to edit expense"
      );
      console.error("Failed to edit expense:", err);
      throw err;
    }
  };

  return (
    <ExpenseContext.Provider
      value={{
        expenses,
        loading,
        error,
        pendingReview,
        addExpense,
        addExpenseFromImage,
        confirmExpense,
        clearPendingReview,
        deleteExpense,
        editExpense,
        refreshExpenses,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
}

export function useExpenses() {
  const context = useContext(ExpenseContext);
  if (context === undefined) {
    throw new Error("useExpenses must be used within an ExpenseProvider");
  }
  return context;
}
