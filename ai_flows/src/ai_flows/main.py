#!/usr/bin/env python
from pydantic import BaseModel, Field, HttpUrl
from typing import List, Optional
from crewai.flow import Flow, listen, start
from crewai.flow.persistence import persist

import os
from litellm import completion
from supabase import create_client, Client
import json
from datetime import datetime
from .persistence.supabase import SupabaseFlowPersistence

import dotenv

dotenv.load_dotenv()

# OPENAI API key
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

# Supabase configuration
SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

persistence = SupabaseFlowPersistence()


class ExpenseItem(BaseModel):
    """Individual item within an expense"""

    description: str = Field(..., description="Description of the item")
    quantity: Optional[float] = Field(None, ge=0, description="Quantity of the item")
    unit_price: Optional[float] = Field(
        None, ge=0, description="Unit price of the item"
    )
    total: float = Field(..., ge=0, description="Total amount for this item")


@persist(persistence=persistence)
class ExpenseState(BaseModel):
    """Complete expense model matching the Zod schema"""

    merchant: str = Field(default="", description="The name of the merchant or store")
    amount: float = Field(default=0.0, description="The total amount of the expense")
    currency: str = Field(default="USD", description="Currency code, e.g., USD, EUR")
    date: str = Field(default="", description="Date of the expense")
    category: str = Field(default="", description="Expense category")
    category_id: str = Field(default="", description="Expense category ID")
    receipt_url: str = Field(default="", description="Valid image URL is required")
    items: Optional[List[ExpenseItem]] = Field(
        None, description="List of individual items"
    )
    tax: Optional[float] = Field(None, description="Tax amount")
    tip: Optional[float] = Field(None, description="Tip amount")
    notes: Optional[str] = Field(None, description="Additional notes")
    expense_id: str = Field(default="", description="Unique expense ID")
    reviewed: bool = Field(default=False, description="Expense has been reviewed")


def fetch_categories_from_api():
    """Fetch expense categories from API - placeholder implementation"""
    # This would typically make an API call to fetch categories
    # For now, returning common expense categories
    return [
        {"id": "food", "name": "Food & Dining"},
        {"id": "transport", "name": "Transportation"},
        {"id": "shopping", "name": "Shopping"},
        {"id": "entertainment", "name": "Entertainment"},
        {"id": "utilities", "name": "Utilities"},
        {"id": "healthcare", "name": "Healthcare"},
        {"id": "business", "name": "Business"},
        {"id": "travel", "name": "Travel"},
        {"id": "other", "name": "Other"},
    ]


class ExpenseFlow(Flow[ExpenseState]):

    @start()
    def extract_expense_data(self):
        print("Extracting expense data")

        # openai call
        response = completion(
            model="o4-mini",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": "You are an image data extractor assistant. Extract all expense information from this receipt in JSON format. Include merchant, amount, currency, date, category, and line items if available.\n\nFor the date, extract it exactly as it appears on the receipt. For the amount, extract just the number (no currency symbols). Ensure all number fields are actual numbers, not strings. If there is no quantity or unit price, set them to 1. If there is no tax or tip, set them to 0. If there is no notes, set it to "
                            ".",
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": self.state.receipt_url,
                            },
                        },
                    ],
                }
            ],
            response_format=ExpenseState,
        )

        data = response["choices"][0]["message"]["content"]
        data = json.loads(data)
        expense_data = ExpenseState(**data)

        self.state.merchant = expense_data.merchant
        self.state.amount = expense_data.amount
        self.state.currency = expense_data.currency
        self.state.date = expense_data.date
        self.state.category = expense_data.category
        self.state.category_id = expense_data.category_id
        self.state.receipt_url = expense_data.receipt_url
        self.state.items = expense_data.items
        self.state.tax = expense_data.tax
        self.state.tip = expense_data.tip
        self.state.notes = expense_data.notes

    @listen(extract_expense_data)
    def categorize_expense(self):
        print("Categorizing expense")

        # Fetch available categories
        categories_response = fetch_categories_from_api()
        categories = [{"id": c["id"], "name": c["name"]} for c in categories_response]

        category_names = [c["name"] for c in categories]

        # Prepare items description for categorization
        items_description = "N/A"
        if self.state.items:
            items_description = ", ".join(
                [item.description for item in self.state.items]
            )

        # Use litellm to categorize the expense
        response = completion(
            model="gpt-4o",
            messages=[
                {
                    "role": "system",
                    "content": f"You are an expense categorization assistant. Categorize the following expense into one of these categories: {', '.join(category_names)}. Return only the category name.",
                },
                {
                    "role": "user",
                    "content": f"Merchant: {self.state.merchant}, Items: {items_description}",
                },
            ],
        )

        category_response = response.choices[0].message.content.strip()

        # Find best match with fallback to 'Other'
        best_match = next(
            (c for c in categories if c["name"] == "Other"),
            {"id": "other", "name": "Other"},
        )

        if category_response:
            # Try exact match first
            exact_match = next(
                (c for c in categories if c["name"] == category_response), None
            )
            if exact_match:
                best_match = exact_match
            else:
                # Try case-insensitive match
                lower_case_response = category_response.lower()
                case_insensitive_match = next(
                    (c for c in categories if c["name"].lower() == lower_case_response),
                    None,
                )
                if case_insensitive_match:
                    best_match = case_insensitive_match

        # Update the state with categorization results
        self.state.category_id = best_match["id"]
        self.state.category = best_match["name"]

        print(f"Categorized as: {best_match['name']} (ID: {best_match['id']})")

    @listen(categorize_expense)
    def review_expense(self):
        print("Reviewing expense")
        if self.state.reviewed:
            return

        self.state.reviewed = True

    @listen(review_expense)
    def save_expense(self):
        print("Saving expense to database...")

        if not self.state.reviewed:
            return

        try:
            # Convert ExpenseState to dictionary for database insertion
            expense_data = {
                "merchant": self.state.merchant,
                "amount": self.state.amount,
                "currency": self.state.currency,
                "date": self.state.date,
                "category": self.state.category,
                "category_id": self.state.category_id,
                "receipt_url": str(self.state.receipt_url),
                "tax": self.state.tax,
                "tip": self.state.tip,
                "notes": self.state.notes,
                "created_at": datetime.now().isoformat(),
            }

            # Convert items to JSON if they exist
            if self.state.items:
                expense_data["items"] = [
                    {
                        "description": item.description,
                        "quantity": item.quantity,
                        "unit_price": item.unit_price,
                        "total": item.total,
                    }
                    for item in self.state.items
                ]
            else:
                expense_data["items"] = None

            # # Insert into Supabase expenses table
            # response = supabase.table("expenses").insert(expense_data).execute()

            # # Check if the insert was successful
            # if hasattr(response, "error") and response.error:
            #     print(f"Error saving expense: {response.error}")
            #     raise Exception(f"Database error: {response.error}")

            # print(
            #     f"Expense saved successfully with ID: {response.data[0]['id'] if response.data else 'Unknown'}"
            # )

        except Exception as e:
            print(f"Failed to save expense: {str(e)}")
            # Log the error but don't crash the flow
            # In production, you might want to add this to a retry queue
            raise e


def kickoff():
    expense_flow = ExpenseFlow()
    expense_flow.kickoff()


def plot():
    expense_flow = ExpenseFlow()
    expense_flow.plot()


if __name__ == "__main__":
    kickoff()
