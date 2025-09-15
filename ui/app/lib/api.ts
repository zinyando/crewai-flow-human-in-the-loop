import type { Expense, ExpenseReviewData } from "~/types/expense";

const API_BASE_URL = "http://localhost:8000";

export interface CreateExpenseRequest {
  amount: number;
  description: string;
  category: string;
  date?: string;
  receipt?: File;
}

export interface CreateExpenseFromImageRequest {
  receipt_url: string;
}

export interface UpdateExpenseRequest {
  id: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  merchant?: string;
  items?: Array<{
    description: string;
    quantity?: number;
    unit_price?: number;
    total: number;
  }>;
  tax?: number;
  tip?: number;
  notes?: string;
  receipt_url?: string;
  status?: string;
}

export interface UploadResponse {
  message: string;
  filename: string;
  url: string;
  size: number;
  content_type: string;
}

export interface ExpenseResponse {
  id: string;
  flow_id: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  receipt_url?: string;
  merchant?: string;
  items?: Array<{
    description: string;
    quantity?: number;
    unit_price?: number;
    total: number;
  }>;
  tax?: number;
  tip?: number;
  notes?: string;
}

class ApiService {
  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }
    return response.json();
  }

  async uploadImage(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: "POST",
      body: formData,
    });

    return this.handleResponse<UploadResponse>(response);
  }

  async createExpense(data: CreateExpenseRequest): Promise<ExpenseResponse> {
    const formData = new FormData();
    formData.append("amount", data.amount.toString());
    formData.append("description", data.description);
    formData.append("category", data.category);

    if (data.date) {
      formData.append("date", data.date);
    }

    if (data.receipt) {
      formData.append("receipt", data.receipt);
    }

    const response = await fetch(`${API_BASE_URL}/expenses`, {
      method: "POST",
      body: formData,
    });

    return this.handleResponse<ExpenseResponse>(response);
  }

  async createExpenseFromImage(
    data: CreateExpenseFromImageRequest
  ): Promise<ExpenseReviewData> {
    const response = await fetch(`${API_BASE_URL}/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return this.handleResponse<ExpenseReviewData>(response);
  }

  async getExpenses(): Promise<ExpenseResponse[]> {
    const response = await fetch(`${API_BASE_URL}/expenses`);
    return this.handleResponse<ExpenseResponse[]>(response);
  }

  async getExpense(id: string): Promise<ExpenseResponse> {
    const response = await fetch(`${API_BASE_URL}/expenses/${id}`);
    return this.handleResponse<ExpenseResponse>(response);
  }

  async updateExpense(
    expenseId: string,
    data: UpdateExpenseRequest
  ): Promise<ExpenseResponse> {
    const response = await fetch(`${API_BASE_URL}/expenses/${expenseId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return this.handleResponse<ExpenseResponse>(response);
  }

  async editExpense(
    expenseId: string,
    data: UpdateExpenseRequest
  ): Promise<ExpenseResponse> {
    const response = await fetch(`${API_BASE_URL}/expenses/${expenseId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return this.handleResponse<ExpenseResponse>(response);
  }

  async deleteExpense(
    expenseId: string
  ): Promise<{ message: string; id: string }> {
    const response = await fetch(`${API_BASE_URL}/expenses/${expenseId}`, {
      method: "DELETE",
    });

    return this.handleResponse<{ message: string; id: string }>(response);
  }

  // Convert API response to UI format
  convertToExpense(apiExpense: ExpenseResponse): Expense {
    return {
      id: apiExpense.id,
      date: apiExpense.date,
      merchant: apiExpense.merchant || "Unknown",
      description: apiExpense.description,
      category: apiExpense.category,
      amount: apiExpense.amount,
      image: apiExpense.receipt_url,
      items: apiExpense.items,
      tax: apiExpense.tax,
      tip: apiExpense.tip,
      notes: apiExpense.notes,
    };
  }

  // Convert review data to expense format
  convertReviewToExpense(reviewData: ExpenseReviewData): Expense {
    return {
      id: reviewData.id,
      date: reviewData.date,
      merchant: reviewData.merchant || "Unknown",
      description: reviewData.description,
      category: reviewData.category,
      amount: reviewData.amount,
      image: reviewData.receipt_url,
      items: reviewData.items,
      tax: reviewData.tax,
      tip: reviewData.tip,
      notes: reviewData.notes,
    };
  }
}

export const apiService = new ApiService();
