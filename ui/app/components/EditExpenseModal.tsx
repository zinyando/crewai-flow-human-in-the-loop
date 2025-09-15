import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Loader2, Edit3, Save, X } from "lucide-react";
import type { Expense, ExpenseItem } from "~/types/expense";
import type { UpdateExpenseRequest } from "~/lib/api";

interface EditExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: Expense | null;
  onSave: (expenseId: string, data: UpdateExpenseRequest) => Promise<void>;
  loading?: boolean;
}

const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Transportation",
  "Office Supplies",
  "Travel",
  "Entertainment",
  "Healthcare",
  "Utilities",
  "Other",
];

export function EditExpenseModal({
  open,
  onOpenChange,
  expense,
  onSave,
  loading = false,
}: EditExpenseModalProps) {
  const [editedData, setEditedData] = useState<UpdateExpenseRequest | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (expense) {
      // Convert expense to UpdateExpenseRequest format
      const convertedData: UpdateExpenseRequest = {
        id: expense.id,
        amount: expense.amount,
        description: expense.description,
        category: expense.category,
        date: expense.date,
        merchant: expense.merchant,
        items: expense.items,
        tax: expense.tax,
        tip: expense.tip,
        notes: expense.notes,
        receipt_url: expense.image,
      };
      setEditedData(convertedData);
    }
  }, [expense]);

  if (!expense || !editedData) {
    return null;
  }

  const handleFieldChange = (field: keyof UpdateExpenseRequest, value: any) => {
    setEditedData((prev) => (prev ? { ...prev, [field]: value } : null));
  };

  const handleItemChange = (
    index: number,
    field: keyof ExpenseItem,
    value: any
  ) => {
    if (!editedData?.items) return;

    const updatedItems = [...editedData.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };

    // Recalculate total if quantity or unit_price changed
    if (field === "quantity" || field === "unit_price") {
      const item = updatedItems[index];
      if (item.quantity && item.unit_price) {
        item.total = item.quantity * item.unit_price;
      }
    }

    setEditedData((prev) => (prev ? { ...prev, items: updatedItems } : null));
  };

  const handleSubmit = async () => {
    if (!editedData) return;

    try {
      setIsSubmitting(true);
      await onSave(expense.id, editedData);
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving expense:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="h-5 w-5" />
            Edit Expense
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 pr-2">
          {/* Receipt Image */}
          {editedData.receipt_url && (
            <div className="bg-gray-50 rounded-lg p-4 border">
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Receipt Image
              </Label>
              <img
                src={editedData.receipt_url}
                alt="Receipt"
                className="w-full max-w-md h-48 object-contain bg-white rounded-lg border mx-auto"
              />
            </div>
          )}
          {/* Basic Information */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="merchant" className="font-medium text-gray-700">
                  Merchant
                </Label>
                <Input
                  id="merchant"
                  value={editedData.merchant || ""}
                  className="text-gray-700"
                  onChange={(e) =>
                    handleFieldChange("merchant", e.target.value)
                  }
                  placeholder="Enter merchant name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount" className="font-medium text-gray-700">
                  Amount
                </Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={editedData.amount}
                  className="text-gray-700"
                  onChange={(e) =>
                    handleFieldChange("amount", parseFloat(e.target.value) || 0)
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category" className="font-medium text-gray-700">
                  Category
                </Label>
                <Select
                  value={editedData.category}
                  onValueChange={(value) =>
                    handleFieldChange("category", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="date" className="font-medium text-gray-700">
                  Date
                </Label>
                <Input
                  id="date"
                  type="date"
                  className="text-gray-700"
                  value={editedData.date}
                  onChange={(e) => handleFieldChange("date", e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="description"
                className="font-medium text-gray-700"
              >
                Description
              </Label>
              <Input
                id="description"
                value={editedData.description}
                className="text-gray-700"
                onChange={(e) =>
                  handleFieldChange("description", e.target.value)
                }
                placeholder="Enter description"
              />
            </div>
          </div>
          {/* Additional Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-gray-700">
              Additional Details
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tax" className="font-medium text-gray-700">
                  Tax
                </Label>
                <Input
                  id="tax"
                  type="number"
                  step="0.01"
                  value={editedData.tax || ""}
                  className="text-gray-700"
                  onChange={(e) =>
                    handleFieldChange(
                      "tax",
                      parseFloat(e.target.value) || undefined
                    )
                  }
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tip" className="font-medium text-gray-700">
                  Tip
                </Label>
                <Input
                  id="tip"
                  type="number"
                  step="0.01"
                  value={editedData.tip || ""}
                  className="text-gray-700"
                  onChange={(e) =>
                    handleFieldChange(
                      "tip",
                      parseFloat(e.target.value) || undefined
                    )
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" className="font-medium text-gray-700">
                Notes
              </Label>
              <Textarea
                id="notes"
                value={editedData.notes || ""}
                className="text-gray-700"
                onChange={(e) => handleFieldChange("notes", e.target.value)}
                placeholder="Add any additional notes..."
                rows={3}
              />
            </div>
          </div>
          Line items: {editedData.items?.length || 0}
          {/* Line Items */}
          {editedData.items && editedData.items.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Line Items</CardTitle>
                <CardDescription>
                  Individual items from the receipt
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {editedData.items.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-4 gap-2 p-3 border rounded-lg bg-gray-50"
                    >
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">
                          Description
                        </Label>
                        <Input
                          value={item.description}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "description",
                              e.target.value
                            )
                          }
                          className="text-sm text-gray-700"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">
                          Quantity
                        </Label>
                        <Input
                          type="number"
                          value={item.quantity || ""}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "quantity",
                              parseInt(e.target.value) || undefined
                            )
                          }
                          className="text-sm text-gray-700"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">
                          Unit Price
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={item.unit_price || ""}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "unit_price",
                              parseFloat(e.target.value) || undefined
                            )
                          }
                          className="text-sm text-gray-700"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-gray-700">
                          Total
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={item.total}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "total",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="text-sm text-gray-700"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Action Buttons - Fixed at bottom */}
        <div className="flex justify-end space-x-3 pt-4 border-t bg-white">
          <Button
            type="button"
            variant="outline"
            className="text-gray-700 cursor-pointer"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
