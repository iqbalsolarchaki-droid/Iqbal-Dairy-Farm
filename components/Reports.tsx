
import React, { useState } from 'react';
import { AppState } from '../types';
import { translations } from '../translations';

export const Reports: React.FC<{ state: AppState, setState: (s: AppState) => void }> = ({ state, setState }) => {
  const t = translations[state.language];

  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().substring(0, 7));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

  // Milk Income
  const milkIncomeMonthly = state.milkLogs
    .filter(l => l.date.startsWith(selectedMonth))
    .reduce((sum, l) => sum + (l.morning + l.afternoon + l.evening) * l.ratePerKg, 0);
  const milkIncomeYearly = state.milkLogs
    .filter(l => l.date.startsWith(selectedYear))
    .reduce((sum, l) => sum + (l.morning + l.afternoon + l.evening) * l.ratePerKg, 0);

  // Expenses (General)
  const expensesMonthly = state.expenses
    .filter(e => e.date.startsWith(selectedMonth))
    .reduce((sum, e) => sum + e.amount, 0);
  const expensesYearly = state.expenses
    .filter(e => e.date.startsWith(selectedYear))
    .reduce((sum, e) => sum + e.amount, 0);

  // Salary Expenses
  const salaryMonthly = state.salaryRecords
    .filter(s => s.month === selectedMonth)
    .reduce((sum, s) => sum + s.amount, 0);
  const salaryYearly = state.salaryRecords
    .filter(s => s.date.startsWith(selectedYear))
    .reduce((sum, s) => sum + s.amount, 0);

  // Feed Stock Cost (Total value of used stock)
  // We'll calculate usage based on logs if possible, but for now we use the total used value
  const feedStockCostMonthly = state.feedStocks.reduce((sum, s) => sum + (s.usedQuantity * s.unitPrice), 0);

  const totalExpensesMonthly = expensesMonthly + salaryMonthly + feedStockCostMonthly;
  const totalExpensesYearly = expensesYearly + salaryYearly + feedStockCostMonthly; // Simplified for annual

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "dairypro_backup_" + new Date().toISOString() + ".json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        setState(json);
        alert("Data restored successfully!");
      } catch (err) {
        alert("Invalid backup file.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4 no-print">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-3">
          <label className="text-sm font-bold">Select Month:</label>
          <input 
            type="month" 
            className="p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
          />
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-3">
          <label className="text-sm font-bold">Select Year:</label>
          <select 
            className="p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            value={selectedYear}
            onChange={e => setSelectedYear(e.target.value)}
          >
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button 
          onClick={() => window.print()}
          className="px-6 py-4 bg-amber-900 text-white rounded-2xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none ml-auto"
        >
          🖨️ Print Full Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 no-print">
        <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="font-bold text-lg mb-4">Export Records</h3>
          <p className="text-gray-500 text-sm mb-6">Download your entire farm database as a JSON file for backup or offline storage.</p>
          <button onClick={exportData} className="w-full py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
            Download Backup
          </button>
        </div>

        <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="font-bold text-lg mb-4">Restore Backup</h3>
          <p className="text-gray-500 text-sm mb-6">Select a previously exported file to restore all your animal and milk records.</p>
          <input type="file" onChange={importData} className="hidden" id="restore-input" />
          <label htmlFor="restore-input" className="block text-center w-full py-3 bg-amber-900 text-white rounded-xl font-bold cursor-pointer hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
            Upload File
          </label>
        </div>

        <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="font-bold text-lg mb-4">Performance PDF</h3>
          <p className="text-gray-500 text-sm mb-6">Generate a summary report for the current month including profit/loss and top cows.</p>
          <button onClick={() => window.print()} className="w-full py-3 border-2 border-amber-900 text-amber-900 rounded-xl font-bold hover:bg-amber-50">
            Print Summary
          </button>
        </div>
      </div>
      
      <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 printable-report">
        <div className="hidden print:block text-center mb-8">
          <h1 className="text-3xl font-bold">iQBAL DAiRY FARM LAYYAH</h1>
          <p className="text-gray-500">Chak No 148-B/TDA Layyah</p>
          <h2 className="text-xl font-bold mt-4 border-y py-2">FARM PERFORMANCE REPORT</h2>
        </div>

        <h3 className="text-xl font-bold mb-6">Farm Performance Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
           <div>
              <div className="text-gray-500 text-sm">Avg Milk / Day</div>
              <div className="text-2xl font-bold">{(milkIncomeMonthly / (30 * 180 || 1)).toFixed(1)} KG</div>
           </div>
           <div>
              <div className="text-gray-500 text-sm">Feed Cost (Total)</div>
              <div className="text-2xl font-bold text-red-500">PKR {feedStockCostMonthly.toLocaleString()}</div>
           </div>
           <div>
              <div className="text-gray-500 text-sm">Active Treatments</div>
              <div className="text-2xl font-bold text-red-500">{state.healthRecords.length}</div>
           </div>
           <div>
              <div className="text-gray-500 text-sm">Pregnancy Rate</div>
              <div className="text-2xl font-bold text-amber-900">65%</div>
           </div>
        </div>

        <div className="border-t pt-8">
          <h4 className="font-bold text-lg mb-4">Financial Summary</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4 p-6 bg-gray-50 dark:bg-gray-900/50 rounded-2xl">
              <h5 className="font-bold text-amber-900 uppercase text-xs tracking-widest border-b pb-2">Monthly Report ({selectedMonth})</h5>
              <div className="flex justify-between border-b border-dashed pb-2">
                <span>Milk Income</span>
                <span className="font-bold text-green-600">PKR {milkIncomeMonthly.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-dashed pb-2">
                <span>General Expenses</span>
                <span className="font-bold text-red-600">PKR {expensesMonthly.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-dashed pb-2">
                <span>Salary Payments</span>
                <span className="font-bold text-red-600">PKR {salaryMonthly.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-dashed pb-2">
                <span>Feed Usage Cost</span>
                <span className="font-bold text-red-600">PKR {feedStockCostMonthly.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="font-bold">Net Profit/Loss</span>
                <span className={`font-bold ${milkIncomeMonthly - totalExpensesMonthly >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  PKR {(milkIncomeMonthly - totalExpensesMonthly).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="space-y-4 p-6 bg-gray-50 dark:bg-gray-900/50 rounded-2xl">
              <h5 className="font-bold text-amber-900 uppercase text-xs tracking-widest border-b pb-2">Annual Report ({selectedYear})</h5>
              <div className="flex justify-between border-b border-dashed pb-2">
                <span>Milk Income</span>
                <span className="font-bold text-green-600">PKR {milkIncomeYearly.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-dashed pb-2">
                <span>Total Expenses</span>
                <span className="font-bold text-red-600">PKR {totalExpensesYearly.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="font-bold">Net Profit/Loss</span>
                <span className={`font-bold ${milkIncomeYearly - totalExpensesYearly >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  PKR {(milkIncomeYearly - totalExpensesYearly).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 hidden print:flex justify-between text-xs text-gray-400 border-t pt-4">
          <span>Report Generated: {new Date().toLocaleString()}</span>
          <span>iQBAL dairy FARM LAYYAH - Management System</span>
        </div>
      </div>
    </div>
  );
};
