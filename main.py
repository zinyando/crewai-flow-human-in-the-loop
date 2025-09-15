import os
import uuid
from datetime import datetime
from typing import Optional
from io import BytesIO
import sys
import asyncio

from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from supabase import create_client, Client
from dotenv import load_dotenv
import uvicorn
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

# Add the ai_flows module to the path
sys.path.append(str(Path(__file__).parent / "ai_flows" / "src"))
from ai_flows.main import ExpenseFlow, ExpenseState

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


class ExpenseCreateFromImage(BaseModel):
    receipt_url: str


class ExpenseResponse(BaseModel):
    id: str
    flow_id: str
    amount: float
    description: str
    category: str
    date: str
    receipt_url: Optional[str] = None
    merchant: Optional[str] = None
    items: Optional[list] = None
    tax: Optional[float] = None
    tip: Optional[float] = None
    notes: Optional[str] = None


# Get the directory containing the built React app
ui_dir = Path(__file__).parent / "ui" / "build" / "client"

# Mount the static files from the React build
app.mount("/assets", StaticFiles(directory=str(ui_dir / "assets")), name="assets")


@app.post("/upload", response_model=dict)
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

        # Check if upload was successful - Supabase returns the response directly or raises an exception
        if hasattr(response, "error") and response.error:
            raise HTTPException(
                status_code=500, detail=f"Failed to upload image: {response.error}"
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
async def create_expense(request: ExpenseCreateFromImage):
    """
    Create a new expense from an uploaded image using AI flow

    Takes an receipt_url and processes it through the AI flow to extract expense details
    """
    try:
        # Initialize the AI flow with the image URL
        expense_flow = ExpenseFlow()

        # Run the AI flow to process the image
        result = await asyncio.create_task(
            asyncio.to_thread(
                expense_flow.kickoff, inputs={"receipt_url": request.receipt_url}
            )
        )

        # Get the processed state
        processed_state = expense_flow.state
        flow_id = expense_flow.state.id

        # Create response object with AI-extracted data
        expense = ExpenseResponse(
            id=expense_flow.state.expense_id,
            flow_id=flow_id,
            amount=processed_state.amount,
            description=processed_state.description,
            category=processed_state.category,
            date=processed_state.date,
            receipt_url=request.receipt_url,
            merchant=processed_state.merchant,
            items=(
                [
                    {
                        "description": item.description,
                        "quantity": item.quantity,
                        "unit_price": item.unit_price,
                        "total": item.total,
                    }
                    for item in processed_state.items
                ]
                if processed_state.items
                else None
            ),
            tax=processed_state.tax,
            tip=processed_state.tip,
            notes=processed_state.notes,
        )

        return expense

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating expense: {str(e)}")


@app.get("/expenses", response_model=list[ExpenseResponse])
async def get_expenses():
    """
    Get all expenses from Supabase database
    """
    if not supabase:
        raise HTTPException(
            status_code=500,
            detail="Supabase client not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.",
        )

    try:
        # Query all expenses from Supabase
        response = supabase.table("expenses").select("*").execute()

        expenses = []
        for expense_data in response.data:
            # Map database fields to ExpenseResponse fields with defaults for missing fields
            expense_response = ExpenseResponse(
                id=expense_data.get("id", ""),
                flow_id=expense_data.get("flow_id", ""),
                amount=expense_data.get("amount", 0),
                description=expense_data.get("description", ""),
                category=expense_data.get("category") or "Other",
                date=expense_data.get("date", ""),
                receipt_url=expense_data.get("receipt_url"),
                merchant=expense_data.get("merchant"),
                items=expense_data.get("items"),
                tax=expense_data.get("tax"),
                tip=expense_data.get("tip"),
                notes=expense_data.get("notes"),
            )
            expenses.append(expense_response)

        return expenses

    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error fetching expenses: {str(e)}"
        )


@app.get("/expenses/{expense_id}", response_model=ExpenseResponse)
async def get_expense(expense_id: str):
    """
    Get expense by ID from Supabase database
    """
    if not supabase:
        raise HTTPException(
            status_code=500,
            detail="Supabase client not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.",
        )

    try:
        # Query the expense from Supabase
        response = (
            supabase.table("expenses")
            .select("*")
            .eq("expense_id", expense_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404, detail=f"Expense with ID {expense_id} not found"
            )

        expense_data = response.data[0]

        # Map database fields to ExpenseResponse fields with defaults for missing fields
        expense_response = ExpenseResponse(
            id=expense_data.get("id", ""),
            flow_id=expense_data.get("flow_id", ""),
            amount=expense_data.get("amount", 0),
            description=expense_data.get("description", ""),
            category=expense_data.get("category") or "Other",
            date=expense_data.get("date", ""),
            receipt_url=expense_data.get("receipt_url"),
            merchant=expense_data.get("merchant"),
            items=expense_data.get("items"),
            tax=expense_data.get("tax"),
            tip=expense_data.get("tip"),
            notes=expense_data.get("notes"),
        )

        return expense_response

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching expense: {str(e)}")


class UpdateExpenseRequest(BaseModel):
    amount: float
    description: str
    category: str
    date: str
    merchant: Optional[str] = None
    items: Optional[list] = None
    tax: Optional[float] = None
    tip: Optional[float] = None
    notes: Optional[str] = None
    receipt_url: Optional[str] = None


@app.put("/expenses/{id}", response_model=ExpenseResponse)
async def edit_expense(id: str, expense_data: UpdateExpenseRequest):
    """
    Edit expense by ID in Supabase database (PUT method for full update)
    """
    if not supabase:
        raise HTTPException(
            status_code=500,
            detail="Supabase client not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.",
        )

    try:
        # First check if expense exists
        existing_response = (
            supabase.table("expenses").select("*").eq("id", id).execute()
        )

        if not existing_response.data:
            raise HTTPException(
                status_code=404, detail=f"Expense with ID {id} not found"
            )

        # Prepare update data
        update_data = {
            "amount": expense_data.amount,
            "description": expense_data.description,
            "category": expense_data.category,
            "date": expense_data.date,
            "merchant": expense_data.merchant,
            "items": expense_data.items,
            "tax": expense_data.tax,
            "tip": expense_data.tip,
            "notes": expense_data.notes,
            "receipt_url": expense_data.receipt_url,
        }

        # Update the expense in Supabase
        response = supabase.table("expenses").update(update_data).eq("id", id).execute()

        if not response.data:
            raise HTTPException(status_code=500, detail="Failed to update expense")

        updated_expense = response.data[0]

        # Map database fields to ExpenseResponse fields
        expense_response = ExpenseResponse(
            id=updated_expense.get("id", ""),
            flow_id=updated_expense.get("flow_id", ""),
            amount=updated_expense.get("amount", 0),
            description=updated_expense.get("description", ""),
            category=updated_expense.get("category") or "Other",
            date=updated_expense.get("date", ""),
            receipt_url=updated_expense.get("receipt_url"),
            merchant=updated_expense.get("merchant"),
            items=updated_expense.get("items"),
            tax=updated_expense.get("tax"),
            tip=updated_expense.get("tip"),
            notes=updated_expense.get("notes"),
        )

        return expense_response

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating expense: {str(e)}")


@app.post("/expenses/{id}", response_model=ExpenseResponse)
async def update_expense(id: str, expense_data: UpdateExpenseRequest):
    """
    Update or create expense by ID in Supabase database
    Handles both updating existing expenses and confirming new expenses from AI processing
    """
    if not supabase:
        raise HTTPException(
            status_code=500,
            detail="Supabase client not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.",
        )

    try:
        # Check if expense exists in database
        existing_response = (
            supabase.table("expenses").select("*").eq("id", id).execute()
        )

        # Prepare data for insert/update
        expense_data_dict = {
            "id": id,  # Include the ID for insert
            "amount": expense_data.amount,
            "description": expense_data.description,
            "category": expense_data.category,
            "date": expense_data.date,
            "merchant": expense_data.merchant,
            "items": expense_data.items,
            "tax": expense_data.tax,
            "tip": expense_data.tip,
            "notes": expense_data.notes,
            "receipt_url": expense_data.receipt_url,
        }

        if existing_response.data:
            # Expense exists - update it
            response = supabase.table("expenses").update(expense_data_dict).eq("id", id).execute()
            if not response.data:
                raise HTTPException(status_code=500, detail="Failed to update expense")
            updated_expense = response.data[0]
        else:
            # Expense doesn't exist - insert it (this handles the "confirm expense" flow)
            response = supabase.table("expenses").insert(expense_data_dict).execute()
            if not response.data:
                raise HTTPException(status_code=500, detail="Failed to create expense")
            updated_expense = response.data[0]

        # Map database fields to ExpenseResponse fields
        expense_response = ExpenseResponse(
            id=updated_expense.get("id", ""),
            flow_id=updated_expense.get("flow_id", ""),
            amount=updated_expense.get("amount", 0),
            description=updated_expense.get("description", ""),
            category=updated_expense.get("category") or "Other",
            date=updated_expense.get("date", ""),
            receipt_url=updated_expense.get("receipt_url"),
            merchant=updated_expense.get("merchant"),
            items=updated_expense.get("items"),
            tax=updated_expense.get("tax"),
            tip=updated_expense.get("tip"),
            notes=updated_expense.get("notes"),
        )

        return expense_response

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating expense: {str(e)}")


@app.delete("/expenses/{id}")
async def delete_expense(id: str):
    """
    Delete expense by ID from Supabase database
    """
    if not supabase:
        raise HTTPException(
            status_code=500,
            detail="Supabase client not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.",
        )

    try:
        # First check if expense exists
        existing_response = (
            supabase.table("expenses").select("*").eq("id", id).execute()
        )

        if not existing_response.data:
            raise HTTPException(
                status_code=404, detail=f"Expense with ID {id} not found"
            )

        # Delete the expense from Supabase
        response = supabase.table("expenses").delete().eq("id", id).execute()

        if not response.data:
            raise HTTPException(status_code=500, detail="Failed to delete expense")

        return {"message": "Expense deleted successfully", "id": id}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting expense: {str(e)}")


# Catch-all route for React app - MUST be last to avoid intercepting API routes
@app.get("/{full_path:path}")
async def serve_react_app(full_path: str):
    """Serve the React application and handle client-side routing."""
    # Exclude API routes from being handled by the React app
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")

    # Check if the path points to an existing file in the build directory
    requested_file = ui_dir / full_path

    if requested_file.exists() and requested_file.is_file():
        return FileResponse(requested_file)

    # If ui/build/client/index.html exists, serve it for client-side routing
    if ui_dir.exists() and (ui_dir / "index.html").exists():
        return FileResponse(ui_dir / "index.html")


def main():
    """Run the FastAPI application"""
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


if __name__ == "__main__":
    main()
