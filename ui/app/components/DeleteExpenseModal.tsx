import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { Expense } from "~/types/expense";

interface DeleteExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: Expense | null;
  onConfirm: (expenseId: string) => Promise<void>;
  loading?: boolean;
}

export function DeleteExpenseModal({
  open,
  onOpenChange,
  expense,
  onConfirm,
  loading = false,
}: DeleteExpenseModalProps) {
  if (!expense) {
    return null;
  }

  const handleConfirm = async () => {
    try {
      await onConfirm(expense.id);
      onOpenChange(false);
    } catch (error) {
      console.error("Error deleting expense:", error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
            Delete Expense
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-gray-600">
            Are you sure you want to delete this expense? This action cannot be
            undone.
          </p>

          {/* Expense Summary */}
          <div className="bg-gray-50 rounded-lg p-4 border">
            <div className="space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-gray-900">
                    {expense.merchant}
                  </p>
                  <p className="text-sm text-gray-700">{expense.description}</p>
                </div>
                <p className="font-semibold text-lg text-gray-900">
                  {formatCurrency(expense.amount)}
                </p>
              </div>
              <div className="flex justify-between text-sm text-gray-700">
                <span>{expense.category}</span>
                <span>{formatDate(expense.date)}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              className="bg-gray-200 hover:bg-gray-300 text-gray-700"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Expense"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
