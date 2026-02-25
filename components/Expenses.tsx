
import React, { useState } from 'react';
import { AppState, ExpenseRecord } from '../types';
import { translations } from '../translations';

export const Expenses: React.FC<{ 
  state: AppState, 
  addExpense: (e: ExpenseRecord) => void,
  updateExpense: (id: string, e: Partial<ExpenseRecord>) => void,
  deleteExpense: (id: string) => void
}> = ({ state, addExpense, updateExpense, deleteExpense }) => {
  const t = translations[state.language];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [type, setType] = useState<ExpenseRecord['type']>('Feed');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
  
  const today = new Date().toISOString().split('T')[0];
  const currentMonth = new Date().toISOString().substring(0, 7);
  const currentYear = new Date().toISOString().substring(0, 4);

  const dailyTotal = state.expenses.filter(e => e.date === today).reduce((sum, e) => sum + e.amount, 0);
  const monthlyTotal = state.expenses.filter(e => e.date.startsWith(currentMonth)).reduce((sum, e) => sum + e.amount, 0);
  const yearlyTotal = state.expenses.filter(e => e.date.startsWith(currentYear)).reduce((sum, e) => sum + e.amount, 0);

  const handleEdit = (exp: ExpenseRecord) => {
    setEditingId(exp.id);
    setType(exp.type);
    setDesc(exp.description);
    setAmount(exp.amount.toString());
    setDate(exp.date);
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!amount) return;
    
    if (editingId) {
      updateExpense(editingId, {
        date,
        type,
        description: desc,
        amount: Number(amount),
      });
      setEditingId(null);
    } else {
      const exp: ExpenseRecord = {
        id: Math.random().toString(36).substr(2, 9),
        date: date,
        type,
        description: desc,
        amount: Number(amount),
      };
      addExpense(exp);
    }
    setDesc('');
    setAmount('');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="md:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit no-print">
        <h3 className="text-xl font-bold mb-6">{editingId ? 'Edit Expense' : 'Log Expense'}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Type</label>
            <select 
              className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
              value={type}
              onChange={e => setType(e.target.value as ExpenseRecord['type'])}
            >
              <option>Feed</option>
              <option>Labor</option>
              <option>Utility</option>
              <option>Maintenance</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Date</label>
            <input 
              type="date" 
              className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
              value={date}
              onChange={e => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Amount (PKR)</label>
            <input 
              type="number" 
              className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Notes</label>
            <textarea 
              className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 h-20"
              value={desc}
              onChange={e => setDesc(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
              {editingId ? 'Update Expense' : 'Save Expense'}
            </button>
            {editingId && (
              <button 
                type="button" 
                onClick={() => {
                  setEditingId(null);
                  setDesc('');
                  setAmount('');
                }}
                className="px-4 py-3 bg-gray-200 dark:bg-gray-700 rounded-xl font-bold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="md:col-span-2 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">Daily Total</p>
            <p className="text-lg font-bold text-amber-900">PKR {dailyTotal.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">Monthly Total</p>
            <p className="text-lg font-bold text-amber-900">PKR {monthlyTotal.toLocaleString()}</p>
          </div>
          <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">Yearly Total</p>
            <p className="text-lg font-bold text-amber-900">PKR {yearlyTotal.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-amber-50 dark:bg-amber-900/20 p-6 rounded-2xl border border-amber-100 dark:border-amber-800 flex justify-between items-center">
          <div>
            <p className="text-amber-800 dark:text-amber-300 font-medium">Total Overall Expenses</p>
            <h2 className="text-3xl font-bold text-amber-900">PKR {totalExpenses.toLocaleString()}</h2>
          </div>
          <button 
            onClick={() => window.print()}
            className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
          >
            🖨️ Print Report
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
              <tr>
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold">Type</th>
                <th className="p-4 font-semibold">Amount</th>
                <th className="p-4 font-semibold">Notes</th>
                <th className="p-4 font-semibold no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {state.expenses.slice().reverse().map(exp => (
                <tr key={exp.id}>
                  <td className="p-4 text-sm">{exp.date}</td>
                  <td className="p-4"><span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">{exp.type}</span></td>
                  <td className="p-4 font-bold">PKR {exp.amount.toLocaleString()}</td>
                  <td className="p-4 text-sm text-gray-500">{exp.description}</td>
                  <td className="p-4 no-print">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(exp)} className="text-blue-500 hover:text-blue-700">✏️</button>
                      <button onClick={() => { if(confirm('Delete expense?')) deleteExpense(exp.id); }} className="text-red-500 hover:text-red-700">🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
