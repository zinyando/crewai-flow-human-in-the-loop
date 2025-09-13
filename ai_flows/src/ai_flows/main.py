#!/usr/bin/env python
from pydantic import BaseModel, Field, HttpUrl
from typing import List, Optional
from crewai.flow import Flow, listen, start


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
