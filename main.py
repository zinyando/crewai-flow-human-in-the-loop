import os
import uuid
from datetime import datetime
from typing import Optional
from io import BytesIO

from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from supabase import create_client, Client
from dotenv import load_dotenv
import uvicorn

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="Expense Management API",
    description="A minimal FastAPI application with Supabase integration for expense management",
    version="1.0.0",
)

# Supabase configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET", "expense-receipts")

# Initialize Supabase client
supabase: Optional[Client] = None
if SUPABASE_URL and SUPABASE_KEY:
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


# Pydantic models
class ExpenseCreate(BaseModel):
    amount: float
    description: str
    category: str
    date: Optional[str] = None


class ExpenseResponse(BaseModel):
    id: str
    amount: float
    description: str
    category: str
    date: str
    receipt_url: Optional[str] = None
    status: str


class ResumeExpenseRequest(BaseModel):
    expense_id: str
    additional_notes: Optional[str] = None


# In-memory storage for mocked data (replace with actual database in production)
expenses_db = {}


@app.get("/")
async def root():
    """Health check endpoint"""
    return {"message": "Expense Management API is running", "status": "healthy"}


@app.post("/upload-image", response_model=dict)
async def upload_image(file: UploadFile = File(...)):
    """
    Upload an image to Supabase storage
    """
    if not supabase:
        raise HTTPException(
            status_code=500,
            detail="Supabase client not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.",
        )

    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"File type {file.content_type} not allowed. Allowed types: {allowed_types}",
        )

    # Validate file size (max 10MB)
    max_size = 10 * 1024 * 1024  # 10MB
    file_content = await file.read()
    if len(file_content) > max_size:
        raise HTTPException(status_code=400, detail="File size exceeds 10MB limit")

    try:
        # Generate unique filename
        file_extension = file.filename.split(".")[-1] if "." in file.filename else "jpg"
        unique_filename = f"{uuid.uuid4()}.{file_extension}"

        # Upload to Supabase storage
        response = supabase.storage.from_(SUPABASE_BUCKET).upload(
            path=unique_filename,
            file=file_content,
            file_options={"content-type": file.content_type},
        )

        if response.status_code != 200:
            raise HTTPException(
                status_code=500, detail=f"Failed to upload image: {response.json()}"
            )

        # Get public URL
        public_url = supabase.storage.from_(SUPABASE_BUCKET).get_public_url(
            unique_filename
        )

        return {
            "message": "Image uploaded successfully",
            "filename": unique_filename,
            "url": public_url,
            "size": len(file_content),
            "content_type": file.content_type,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error uploading image: {str(e)}")


@app.post("/expenses", response_model=ExpenseResponse)
async def create_expense(
    amount: float = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    date: Optional[str] = Form(None),
    receipt: Optional[UploadFile] = File(None),
):
    """
    Create a new expense (mocked implementation)
    Optionally upload a receipt image
    """
    try:
        # Generate unique expense ID
        expense_id = str(uuid.uuid4())

        # Handle receipt upload if provided
        receipt_url = None
        if receipt:
            # Upload receipt image
            upload_response = await upload_image(receipt)
            receipt_url = upload_response["url"]

        # Create expense object
        expense_date = date if date else datetime.now().isoformat()

        expense = ExpenseResponse(
            id=expense_id,
            amount=amount,
            description=description,
            category=category,
            date=expense_date,
            receipt_url=receipt_url,
            status="created",
        )

        # Store in mock database
        expenses_db[expense_id] = expense.dict()

        return expense

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating expense: {str(e)}")


@app.post("/expenses/resume", response_model=ExpenseResponse)
async def resume_expense_creation(request: ResumeExpenseRequest):
    """
    Resume expense creation process (mocked implementation)
    """
    try:
        # Check if expense exists
        if request.expense_id not in expenses_db:
            raise HTTPException(
                status_code=404,
                detail=f"Expense with ID {request.expense_id} not found",
            )

        # Get existing expense
        expense_data = expenses_db[request.expense_id].copy()

        # Update status and add notes if provided
        expense_data["status"] = "resumed"
        if request.additional_notes:
            expense_data["additional_notes"] = request.additional_notes

        # Update in mock database
        expenses_db[request.expense_id] = expense_data

        return ExpenseResponse(**expense_data)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error resuming expense creation: {str(e)}"
        )


@app.get("/expenses/{expense_id}", response_model=ExpenseResponse)
async def get_expense(expense_id: str):
    """
    Get expense by ID (helper endpoint for testing)
    """
    if expense_id not in expenses_db:
        raise HTTPException(
            status_code=404, detail=f"Expense with ID {expense_id} not found"
        )

    return ExpenseResponse(**expenses_db[expense_id])


@app.get("/expenses", response_model=list[ExpenseResponse])
async def list_expenses():
    """
    List all expenses (helper endpoint for testing)
    """
    return [ExpenseResponse(**expense) for expense in expenses_db.values()]


def main():
    """Run the FastAPI application"""
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


if __name__ == "__main__":
    main()
