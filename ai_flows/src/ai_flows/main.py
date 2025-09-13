#!/usr/bin/env python
from pydantic import BaseModel
from crewai.flow import Flow, listen, start


class ExpenseState(BaseModel):
    amount: float = 0
    description: str = ""
    category: str = ""
    date: str = ""
    receipt_url: str = ""
    status: str = ""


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
