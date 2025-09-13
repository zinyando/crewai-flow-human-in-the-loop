import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Expense, ExpenseFormData } from '~/types/expense';

interface ExpenseContextType {
  expenses: Expense[];
  addExpense: (expense: ExpenseFormData) => void;
  deleteExpense: (id: string) => void;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Load expenses from localStorage on mount
  useEffect(() => {
    const savedExpenses = localStorage.getItem('expenses');
    if (savedExpenses) {
      setExpenses(JSON.parse(savedExpenses));
    } else {
      // Initialize with sample data
      const sampleExpenses: Expense[] = [
        {
          id: '1',
          date: '2017-07-17',
          merchant: 'Coffee House',
          description: 'Store #150, Austin, TX',
          category: 'Food & Dining',
          amount: 4.78
        },
        {
          id: '2',
          date: '2014-02-06',
          merchant: 'Buon Giorno Caffe and Bistro',
          description: 'haha',
          category: 'Food & Dining',
          amount: 430.27
        },
        {
          id: '3',
          date: '2014-02-05',
          merchant: 'Buon Giorno Caffe and Bistro',
          description: 'Expense at Buon Giorno Caffe and Bistro',
          category: 'Food & Dining',
          amount: 430.27
        },
        {
          id: '4',
          date: '2014-02-05',
          merchant: 'Buon Giorno Caffe and Bistro',
          description: 'I love it',
          category: 'Food & Dining',
          amount: 430.27
        },
        {
          id: '5',
          date: '2019-11-05',
          merchant: 'Uber',
          description: 'Uber Cash used',
          category: 'Transport',
          amount: 43.61
        },
        {
          id: '6',
          date: '2019-12-26',
          merchant: 'The Java Station',
          description: 'Expense at The Java Station',
          category: 'Food & Dining',
          amount: 15.96
        },
        {
          id: '7',
          date: '2017-07-16',
          merchant: 'Coffee House',
          description: 'Expense at Coffee House',
          category: 'Food & Dining',
          amount: 4.78
        },
        {
          id: '8',
          date: '2017-07-27',
          merchant: 'Walmart',
          description: 'PET TOY',
          category: 'Food & Dining',
          amount: 98.21
        }
      ];
      setExpenses(sampleExpenses);
      localStorage.setItem('expenses', JSON.stringify(sampleExpenses));
    }
  }, []);

  // Save expenses to localStorage whenever expenses change
  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  const addExpense = (expenseData: ExpenseFormData) => {
    const newExpense: Expense = {
      ...expenseData,
      id: Date.now().toString()
    };
    setExpenses(prev => [newExpense, ...prev]);
  };

  const deleteExpense = (id: string) => {
    setExpenses(prev => prev.filter(expense => expense.id !== id));
  };

  return (
    <ExpenseContext.Provider value={{ expenses, addExpense, deleteExpense }}>
      {children}
    </ExpenseContext.Provider>
  );
}

export function useExpenses() {
  const context = useContext(ExpenseContext);
  if (context === undefined) {
    throw new Error('useExpenses must be used within an ExpenseProvider');
  }
  return context;
}
