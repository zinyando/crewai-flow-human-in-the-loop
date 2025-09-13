#!/usr/bin/env python
from pydantic import BaseModel, Field, HttpUrl
from typing import List, Optional
from crewai.flow import Flow, listen, start

import os
from litellm import completion

os.environ["OPENAI_API_KEY"] = "your-api-key"


class ExpenseItem(BaseModel):
    """Individual item within an expense"""

    description: str = Field(..., description="Description of the item")
    quantity: Optional[float] = Field(None, ge=0, description="Quantity of the item")
    unit_price: Optional[float] = Field(
        None, ge=0, description="Unit price of the item"
    )
    total: float = Field(..., ge=0, description="Total amount for this item")


class ExpenseState(BaseModel):
    """Complete expense model matching the Zod schema"""

    merchant: str = Field(..., description="The name of the merchant or store")
    amount: float = Field(..., gt=0, description="The total amount of the expense")
    currency: str = Field(default="USD", description="Currency code, e.g., USD, EUR")
    date: str = Field(..., description="Date of the expense")
    category: str = Field(..., description="Expense category")
    category_id: str = Field(..., description="Expense category ID")
    image_url: HttpUrl = Field(..., description="Valid image URL is required")
    items: Optional[List[ExpenseItem]] = Field(
        None, description="List of individual items"
    )
    tax: Optional[float] = Field(None, description="Tax amount")
    tip: Optional[float] = Field(None, description="Tip amount")
    notes: Optional[str] = Field(None, description="Additional notes")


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
                                "url": self.state.image_url,
                            },
                        },
                    ],
                }
            ],
            response_format=ExpenseState,
        )

        self.state = response

    @listen(extract_expense_data)
    def categorize_expense(self):
        print("Categorizing expense")

    @listen(categorize_expense)
    def review_expense(self):
        print("Reviewing expense")

    @listen(review_expense)
    def save_expense(self):
        print("Expense saved")


def kickoff():
    expense_flow = ExpenseFlow()
    expense_flow.kickoff()


def plot():
    expense_flow = ExpenseFlow()
    expense_flow.plot()


if __name__ == "__main__":
    kickoff()
