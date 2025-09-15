import React, { useState } from "react";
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
import { Loader2, Edit3, Check, X } from "lucide-react";
import type { ExpenseReviewData, ExpenseItem } from "~/types/expense";

interface ExpenseReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reviewData: ExpenseReviewData | null;
  onConfirm: (data: ExpenseReviewData) => Promise<void>;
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

export function ExpenseReviewModal({
  open,
  onOpenChange,
  reviewData,
  onConfirm,
  loading = false,
}: ExpenseReviewModalProps) {
  const [editedData, setEditedData] = useState<ExpenseReviewData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (reviewData) {
      // Convert date from MM/DD/YYYY to YYYY-MM-DD format for HTML date input
      const convertedData = { ...reviewData };
      if (convertedData.date && convertedData.date.includes("/")) {
        const [month, day, year] = convertedData.date.split("/");
        convertedData.date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      }
      setEditedData(convertedData);
    }
  }, [reviewData]);

  if (!reviewData || !editedData) {
    return null;
  }

  const handleFieldChange = (field: keyof ExpenseReviewData, value: any) => {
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
      await onConfirm({
        ...editedData,
        receipt_url: editedData.receipt_url,
      });
    } catch (error) {
      console.error("Error confirming expense:", error);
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
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="h-5 w-5" />
            Review & Edit Expense
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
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
                  onChange={(e) =>
                    handleFieldChange("merchant", e.target.value)
                  }
                  className="text-sm text-gray-700"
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
                  onChange={(e) =>
                    handleFieldChange("amount", parseFloat(e.target.value) || 0)
                  }
                  className="text-sm text-gray-700"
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
                  value={editedData.date}
                  onChange={(e) => handleFieldChange("date", e.target.value)}
                  className="text-sm text-gray-700"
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
                onChange={(e) =>
                  handleFieldChange("description", e.target.value)
                }
                className="text-sm text-gray-700"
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
                  onChange={(e) =>
                    handleFieldChange(
                      "tax",
                      parseFloat(e.target.value) || undefined
                    )
                  }
                  className="text-sm text-gray-700"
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
                  onChange={(e) =>
                    handleFieldChange(
                      "tip",
                      parseFloat(e.target.value) || undefined
                    )
                  }
                  className="text-sm text-gray-700"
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
                onChange={(e) => handleFieldChange("notes", e.target.value)}
                className="text-sm bg-white text-gray-700"
                placeholder="Add any additional notes..."
                rows={3}
              />
            </div>
          </div>

          {/* Line Items */}
          {editedData.items && editedData.items.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-700">Line Items</h3>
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
                          handleItemChange(index, "description", e.target.value)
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
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              className="text-gray-700 hover:text-gray-900"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Confirming...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Confirm Expense
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
