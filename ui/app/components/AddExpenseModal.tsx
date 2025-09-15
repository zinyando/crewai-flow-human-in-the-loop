import React, { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Plus, Upload, X, Image as ImageIcon, Loader2 } from "lucide-react";
import { useExpenses } from "~/contexts/ExpenseContext";
import { ExpenseModal } from "./ExpenseModal";

export function AddExpenseModal() {
  const { addExpenseFromImage, pendingReview, confirmExpense, clearPendingReview } = useExpenses();
  const [open, setOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    if (file && file.type.startsWith("image/")) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      setError(null);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleUpload = async () => {
    if (selectedFile) {
      try {
        setUploading(true);
        setError(null);

        // Use the new two-step flow: upload image → process with AI → review
        await addExpenseFromImage(selectedFile, () => {
          setUploading(false);
          setProcessing(true);
        });

        // Reset upload form and open review modal
        setSelectedImage(null);
        setSelectedFile(null);
        setOpen(false);
        setReviewModalOpen(true);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload expense');
      } finally {
        setUploading(false);
        setProcessing(false);
      }
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const handleConfirmExpense = async (reviewData: any) => {
    await confirmExpense(reviewData);
    setReviewModalOpen(false);
  };

  const handleReviewModalClose = (open: boolean) => {
    setReviewModalOpen(open);
    if (!open) {
      clearPendingReview();
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">
            <Plus className="h-4 w-4 mr-2" />
            Add Expense
          </Button>
        </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Upload Expense Receipt</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          
          {!selectedImage ? (
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 hover:border-gray-400"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <ImageIcon className="h-12 w-12 mx-auto text-gray-600 mb-4" />
              <div className="space-y-2">
                <p className="text-lg font-medium text-gray-900">
                  Drop your receipt here
                </p>
                <p className="text-sm text-gray-700">
                  or click to browse files
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={openFileDialog}
                className="mt-4 text-gray-700 cursor-pointer"
              >
                <Upload className="h-4 w-4 mr-2" />
                Choose File
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <img
                  src={selectedImage}
                  alt="Selected receipt"
                  className="w-full h-64 object-contain bg-gray-50 rounded-lg border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={removeImage}
                  className="absolute top-2 right-2"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer text-gray-700"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            {selectedImage && (
              <Button
                onClick={handleUpload}
                disabled={uploading || processing}
                className="bg-blue-600 hover:bg-blue-700 cursor-pointer disabled:opacity-50"
              >
                {uploading || processing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {uploading ? 'Uploading...' : 'Processing...'}
                  </>
                ) : (
                  'Upload Receipt'
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
    
    <ExpenseModal
      mode="review"
      open={reviewModalOpen}
      onOpenChange={handleReviewModalClose}
      reviewData={pendingReview}
      onConfirm={handleConfirmExpense}
    />
  </>
  );
}
