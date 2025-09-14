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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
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
        reviewed: true,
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

        <div className="space-y-6">
          {/* Receipt Image */}
          {editedData.receipt_url && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Receipt Image</CardTitle>
              </CardHeader>
              <CardContent>
                <img
                  src={editedData.receipt_url}
                  alt="Receipt"
                  className="w-full max-w-md h-48 object-contain bg-gray-50 rounded-lg border mx-auto"
                />
              </CardContent>
            </Card>
          )}

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Basic Information</CardTitle>
              <CardDescription>
                AI extracted this information. Please review and correct if
                needed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="merchant" className="font-medium">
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
                  <Label htmlFor="amount" className="font-medium">
                    Amount
                  </Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    value={editedData.amount}
                    onChange={(e) =>
                      handleFieldChange(
                        "amount",
                        parseFloat(e.target.value) || 0
                      )
                    }
                    className="text-sm text-gray-700"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category" className="font-medium">
                    Category
                  </Label>
                  <Select
                    value={editedData.category}
                    onValueChange={(value) =>
                      handleFieldChange("category", value)
                    }
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue
                        className="text-gray-700"
                        placeholder="Select category"
                      />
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
                  <Label htmlFor="date" className="font-medium">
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
                <Label htmlFor="description" className="font-medium">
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
            </CardContent>
          </Card>

          {/* Additional Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Additional Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tax" className="font-medium">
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
                  <Label htmlFor="tip" className="font-medium">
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
                <Label htmlFor="notes" className="font-medium">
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
            </CardContent>
          </Card>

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

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="text-gray-500 hover:text-gray-600 cursor-pointer"
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-green-600 hover:bg-green-700 cursor-pointer"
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
