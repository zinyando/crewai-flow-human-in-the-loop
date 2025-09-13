import type { Route } from "./+types/home";
import { ExpenseProvider } from "~/contexts/ExpenseContext";
import { ExpenseTable } from "~/components/ExpenseTable";
import { AddExpenseModal } from "~/components/AddExpenseModal";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Expense Tracker" },
    { name: "description", content: "Track and manage your expenses" },
  ];
}

export default function Home() {
  return (
    <ExpenseProvider>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Expenses</h1>
              <p className="text-gray-600 mt-1">
                A list of all your expenses including their date, merchant, category, and amount.
              </p>
            </div>
            <AddExpenseModal />
          </div>

          {/* Expense Table */}
          <ExpenseTable />
        </div>
      </div>
    </ExpenseProvider>
  );
}
