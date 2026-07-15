
import React, { useState } from 'react';
import { ConfirmModal } from './ConfirmModal';
import { AppState, AccountTransaction } from '../types';
import { translations } from '../translations';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';
import { getWorkerStats } from './salaryUtils';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

export const Reports: React.FC<{ 
  state: AppState, 
  setState: (s: AppState) => void,
  addAccountTransaction: (tx: AccountTransaction) => void,
  updateAccountTransaction: (id: string, tx: Partial<AccountTransaction>) => void,
  deleteAccountTransaction: (id: string) => void
}> = ({ state, setState, addAccountTransaction, updateAccountTransaction, deleteAccountTransaction }) => {
  const t = translations[state.language];

  const [selectedMonth, setSelectedMonth] = useState(getLocalDateString().substring(0, 7));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [reportView, setReportView] = useState<'financial' | 'accounts'>('financial');

  const [confirmDialog, setConfirmDialog] = useState<{
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Account Transaction Form State
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txDate, setTxDate] = useState(getLocalDateString().split('T')[0]);
  const [txType, setTxType] = useState<'Debit' | 'Credit'>('Credit');
  const [txAccount, setTxAccount] = useState<'Cash' | 'Bank'>('Cash');
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');

  // Milk Income (from Milk Sales)
  const milkIncomeMonthly = state.milkSales
    .filter(s => s.date.startsWith(selectedMonth))
    .reduce((sum, s) => sum + s.amount, 0);
  const milkIncomeYearly = state.milkSales
    .filter(s => s.date.startsWith(selectedYear))
    .reduce((sum, s) => sum + s.amount, 0);

  // Expenses (General)
  const expensesMonthly = state.expenses
    .filter(e => e.date.startsWith(selectedMonth))
    .reduce((sum, e) => sum + e.amount, 0);
  const expensesYearly = state.expenses
    .filter(e => e.date.startsWith(selectedYear))
    .reduce((sum, e) => sum + e.amount, 0);

  // Salary Expenses (Earned in specific month/year)
  let salaryMonthly = 0;
  let salaryYearly = 0;
  
  state.workers.forEach(w => {
    const stats = getWorkerStats(state, w.id);
    const monthlyDetail = stats.monthlyDetails.find(d => d.month === selectedMonth);
    if (monthlyDetail) {
      salaryMonthly += monthlyDetail.earned;
    }
    
    const yearlyDetails = stats.monthlyDetails.filter(d => d.month.startsWith(selectedYear));
    yearlyDetails.forEach(d => {
      salaryYearly += d.earned;
    });
  });

  let grandWandaD = 0, grandSilageD = 0, grandStrawD = 0, grandGfD = 0;
  (state.wandaFeedPlans || []).forEach(plan => {
    const count = plan.animalCount || 0;
    grandWandaD += (plan.wandaPerAnimal || 0) * count;
    grandSilageD += (plan.silagePerAnimal || 0) * count;
    grandStrawD += (plan.strawPerAnimal || 0) * count;
    grandGfD += (plan.greenFodderPerAnimal || 0) * count;
  });

  const estCostWanda = state.feedCosts?.wanda || 0;
  const estCostSilage = state.feedCosts?.silage || 0;
  const estCostStraw = state.feedCosts?.straw || 0;
  const estCostGf = state.feedCosts?.gf || 0;

  const dailyFeedCost = (grandWandaD * estCostWanda) + (grandSilageD * estCostSilage) + (grandStrawD * estCostStraw) + (grandGfD * estCostGf);
  const monthlyFeedCost = dailyFeedCost * 30;
  const yearlyFeedCost = dailyFeedCost * 365;

  const totalExpensesMonthly = expensesMonthly + salaryMonthly + monthlyFeedCost;
  const totalExpensesYearly = expensesYearly + salaryYearly + yearlyFeedCost;

  // Milk Production Averages
  const today = getLocalDateString().split('T')[0];
  
  const todayLogs = state.milkLogs.filter(l => l.date === today);
  const todayTotalMilk = todayLogs.reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);
  const todayAnimalsMilked = new Set(todayLogs.map(l => l.animalId)).size;
  const dailyAvgMilk = todayAnimalsMilked > 0 ? todayTotalMilk / todayAnimalsMilked : 0;

  const monthLogs = state.milkLogs.filter(l => l.date.startsWith(selectedMonth));
  const monthTotalMilk = monthLogs.reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);
  const monthAnimalsMilked = new Set(monthLogs.map(l => l.animalId + l.date)).size;
  const monthlyAvgMilk = monthAnimalsMilked > 0 ? monthTotalMilk / monthAnimalsMilked : 0;

  const yearLogs = state.milkLogs.filter(l => l.date.startsWith(selectedYear));
  const yearTotalMilk = yearLogs.reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);
  const yearAnimalsMilked = new Set(yearLogs.map(l => l.animalId + l.date)).size;
  const yearlyAvgMilk = yearAnimalsMilked > 0 ? yearTotalMilk / yearAnimalsMilked : 0;

  const monthTotalSoldMilk = state.milkSales
    .filter(s => s.date.startsWith(selectedMonth))
    .reduce((sum, s) => sum + s.totalMilk, 0);
  const yearTotalSoldMilk = state.milkSales
    .filter(s => s.date.startsWith(selectedYear))
    .reduce((sum, s) => sum + s.totalMilk, 0);

  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const handlePrint = (reportType: string) => {
    if (reportType === 'financial-summary') {
      setPrintConfig({
        title: 'Complete System Report',
        columns: [
          { header: 'Category', field: 'category' },
          { header: 'Monthly', field: 'monthly', align: 'right' },
          { header: 'Yearly', field: 'yearly', align: 'right' }
        ],
        data: [
          { category: 'Total Income', monthly: `PKR ${milkIncomeMonthly.toLocaleString()}`, yearly: `PKR ${milkIncomeYearly.toLocaleString()}` },
          { category: 'Total Expenses (Incl. Salary & Est. Feed)', monthly: `PKR ${totalExpensesMonthly.toLocaleString()}`, yearly: `PKR ${totalExpensesYearly.toLocaleString()}` },
          { category: 'Net Profit', monthly: `PKR ${(milkIncomeMonthly - totalExpensesMonthly).toLocaleString()}`, yearly: `PKR ${(milkIncomeYearly - totalExpensesYearly).toLocaleString()}` },
          { category: 'Total Milk Production', monthly: `${monthTotalMilk.toFixed(1)} L`, yearly: `${yearTotalMilk.toFixed(1)} L` },
          { category: 'Total Milk Sold', monthly: `${monthTotalSoldMilk.toFixed(1)} L`, yearly: `${yearTotalSoldMilk.toFixed(1)} L` },
          { category: 'Difference (Prod. - Sold)', monthly: `${(monthTotalMilk - monthTotalSoldMilk).toFixed(1)} L`, yearly: `${(yearTotalMilk - yearTotalSoldMilk).toFixed(1)} L` },
          { category: 'Average Yield per Animal', monthly: `${monthlyAvgMilk.toFixed(1)} L`, yearly: `${yearlyAvgMilk.toFixed(1)} L` }
        ],
        summary: []
      });
    }
  };

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "dairypro_backup_" + getLocalDateString() + ".json");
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

  const handleTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txAmount || !txDesc) return;
    
    if (editingTxId) {
      updateAccountTransaction(editingTxId, {
        date: txDate,
        type: txType,
        accountType: txAccount,
        amount: Number(txAmount),
        description: txDesc,
      });
      setEditingTxId(null);
    } else {
      const tx: AccountTransaction = {
        id: Math.random().toString(36).substr(2, 9),
        date: txDate,
        type: txType,
        accountType: txAccount,
        amount: Number(txAmount),
        description: txDesc,
      };
      addAccountTransaction(tx);
    }
    setTxAmount('');
    setTxDesc('');
  };

  const handleEditTx = (tx: AccountTransaction) => {
    setEditingTxId(tx.id);
    setTxDate(tx.date);
    setTxType(tx.type);
    setTxAccount(tx.accountType);
    setTxAmount(tx.amount.toString());
    setTxDesc(tx.description);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4 no-print">
        <button 
          onClick={() => setReportView('financial')}
          className={`px-6 py-3 rounded-2xl font-bold transition ${reportView === 'financial' ? 'bg-amber-900 text-white-force shadow-lg' : 'bg-[#112240]  text-gray-600 '}`}
        >
          Financial Summary
        </button>
        <button 
          onClick={() => setReportView('accounts')}
          className={`px-6 py-3 rounded-2xl font-bold transition ${reportView === 'accounts' ? 'bg-amber-900 text-white-force shadow-lg' : 'bg-[#112240]  text-gray-600 '}`}
        >
          Accounts & Transactions
        </button>
      </div>

      {reportView === 'financial' && (
        <>
          <div className="flex flex-wrap gap-4 no-print">
            <div className="bg-[#0a192f]  p-4 rounded-2xl shadow-sm border border-blue-800/50  flex items-center gap-3 text-white-force dark:text-white-force">
              <label className="text-sm font-bold text-white-force">Select Month:</label>
              <input 
                type="month" 
                className="p-2 border rounded-lg  "
                value={selectedMonth}
                onChange={e => setSelectedMonth(e.target.value)}
              />
            </div>
            <div className="bg-[#112240]  p-4 rounded-2xl shadow-sm border border-gray-100  flex items-center gap-3 text-white-force dark:text-white-force">
              <label className="text-sm font-bold">Select Year:</label>
              <select 
                className="p-2 border rounded-lg  "
                value={selectedYear}
                onChange={e => setSelectedYear(e.target.value)}
              >
                {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button 
              onClick={() => handlePrint('financial-summary')}
              className="px-6 py-4 bg-amber-900 text-white-force rounded-2xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none ml-auto"
            >
              🖨️ Print Full Report
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="text-white-force  font-bold mb-4">Total Income</h3>
          <div className="flex justify-between items-end">
            <div>
              <p className="text-sm text-white-force mb-1">Monthly</p>
              <p className="text-2xl font-bold text-green-600">PKR {milkIncomeMonthly.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white-force mb-1">Yearly</p>
              <p className="text-xl font-bold text-green-700">PKR {milkIncomeYearly.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="text-white-force  font-bold mb-4">Total Expenses (Incl. Salary & Est. Feed)</h3>
          <div className="flex justify-between items-end mb-2">
            <div>
              <p className="text-sm text-white-force mb-1">Monthly</p>
              <p className="text-2xl font-bold text-red-600">PKR {totalExpensesMonthly.toLocaleString()}</p>
              <p className="text-[10px] text-white-force mt-1">Exp: {expensesMonthly.toLocaleString()} | Sal: {salaryMonthly.toLocaleString()} | Feed: {monthlyFeedCost.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white-force mb-1">Yearly</p>
              <p className="text-xl font-bold text-red-700">PKR {totalExpensesYearly.toLocaleString()}</p>
              <p className="text-[10px] text-white-force mt-1">Exp: {expensesYearly.toLocaleString()} | Sal: {salaryYearly.toLocaleString()} | Feed: {yearlyFeedCost.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="text-white-force  font-bold mb-4">Net Profit</h3>
          <div className="flex justify-between items-end">
            <div>
              <p className="text-sm text-white-force mb-1">Monthly</p>
              <p className={`text-2xl font-bold ${milkIncomeMonthly - totalExpensesMonthly >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                PKR {(milkIncomeMonthly - totalExpensesMonthly).toLocaleString()}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white-force mb-1">Yearly</p>
              <p className={`text-xl font-bold ${milkIncomeYearly - totalExpensesYearly >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
                PKR {(milkIncomeYearly - totalExpensesYearly).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="text-white-force  font-bold mb-4">Total Milk Production vs Sales</h3>
          <div className="flex justify-between items-end mb-4 border-b border-gray-700 pb-2">
            <div>
              <p className="text-sm text-white-force mb-1">Production (Monthly)</p>
              <p className="text-2xl font-bold text-amber-900 dark:text-amber-500">{monthTotalMilk.toFixed(1)} L</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white-force mb-1">Production (Yearly)</p>
              <p className="text-xl font-bold text-amber-900 dark:text-amber-500">{yearTotalMilk.toFixed(1)} L</p>
            </div>
          </div>
          <div className="flex justify-between items-end mb-4 border-b border-gray-700 pb-2">
            <div>
              <p className="text-sm text-white-force mb-1">Sold (Monthly)</p>
              <p className="text-2xl font-bold text-blue-400">{monthTotalSoldMilk.toFixed(1)} L</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white-force mb-1">Sold (Yearly)</p>
              <p className="text-xl font-bold text-blue-400">{yearTotalSoldMilk.toFixed(1)} L</p>
            </div>
          </div>
          <div className="flex justify-between items-end">
            <div>
              <p className="text-sm text-white-force mb-1">Difference (Monthly)</p>
              <p className={`text-2xl font-bold ${(monthTotalMilk - monthTotalSoldMilk) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {(monthTotalMilk - monthTotalSoldMilk).toFixed(1)} L
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white-force mb-1">Difference (Yearly)</p>
              <p className={`text-xl font-bold ${(yearTotalMilk - yearTotalSoldMilk) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {(yearTotalMilk - yearTotalSoldMilk).toFixed(1)} L
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="text-white-force  font-bold mb-4">Average Yield per Animal</h3>
          <div className="flex justify-between items-end">
            <div>
              <p className="text-sm text-white-force mb-1">Monthly</p>
              <p className="text-2xl font-bold text-amber-900 dark:text-amber-500">{monthlyAvgMilk.toFixed(1)} L</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white-force mb-1">Yearly</p>
              <p className="text-xl font-bold text-amber-900 dark:text-amber-500">{yearlyAvgMilk.toFixed(1)} L</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 no-print">
        <div className="p-6 bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="font-bold text-lg mb-4">Export Records</h3>
          <p className="text-blue-300 text-sm mb-6">Download your entire farm database as a JSON file for backup or offline storage.</p>
          <button onClick={exportData} className="w-full py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
            Download Backup
          </button>
        </div>

        <div className="p-6 bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="font-bold text-lg mb-4">Restore Backup</h3>
          <p className="text-white-force text-sm mb-6">Select a previously exported file to restore all your animal and milk records.</p>
          <input type="file" onChange={importData} className="hidden" id="restore-input" />
          <label htmlFor="restore-input" className="block text-center w-full py-3 bg-amber-900 text-white-force rounded-xl font-bold cursor-pointer hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
            Upload File
          </label>
        </div>

        <div className="p-6 bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="font-bold text-lg mb-4">Performance PDF</h3>
          <p className="text-white-force text-sm mb-6">Generate a summary report for the current month including profit/loss and top cows.</p>
          <button onClick={() => handlePrint('financial-summary')} className="w-full py-3 border-2 border-amber-900 text-amber-900 rounded-xl font-bold hover:bg-amber-50">
            Print Summary
          </button>
        </div>
      </div>
      </>
      )}

      {reportView === 'accounts' && (
        <div className="space-y-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
            <h3 className="text-lg font-bold mb-4">{editingTxId ? 'Edit Transaction' : 'New Transaction'}</h3>
            <form onSubmit={handleTxSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-bold mb-1">Date</label>
                <input type="date" value={txDate} onChange={e => setTxDate(e.target.value)} required className="w-full p-2 border rounded-lg  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Type</label>
                <select value={txType} onChange={e => setTxType(e.target.value as 'Debit' | 'Credit')} className="w-full p-2 border rounded-lg  ">
                  <option value="Credit">Income (Credit)</option>
                  <option value="Debit">Expense (Debit)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Account</label>
                <select value={txAccount} onChange={e => setTxAccount(e.target.value as 'Cash' | 'Bank')} className="w-full p-2 border rounded-lg  ">
                  <option value="Cash">Cash</option>
                  <option value="Bank">Bank</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Amount (PKR)</label>
                <input type="number" value={txAmount} onChange={e => setTxAmount(e.target.value)} required min="0" className="w-full p-2 border rounded-lg  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Description</label>
                <input type="text" value={txDesc} onChange={e => setTxDesc(e.target.value)} required className="w-full p-2 border rounded-lg  " />
              </div>
              <div className="lg:col-span-5 flex justify-end gap-2 mt-2">
                {editingTxId && <button type="button" onClick={() => { setEditingTxId(null); setTxAmount(''); setTxDesc(''); }} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-bold">Cancel</button>}
                <button type="submit" className="px-6 py-2 bg-blue-600 text-white-force rounded-lg font-bold hover:bg-blue-700 dark:text-white-force">{editingTxId ? 'Update' : 'Save'} Transaction</button>
              </div>
            </form>
          </div>

          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
            <h3 className="text-lg font-bold mb-4">Transaction History</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0a192f] ">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Account</th>
                    <th className="p-3">Type</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {[...(state.accountTransactions || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(tx => (
                    <tr key={tx.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                      <td className="p-3">{tx.date}</td>
                      <td className="p-3">{tx.description}</td>
                      <td className="p-3">{tx.accountType}</td>
                      <td className="p-3"><span className={`px-2 py-1 rounded text-xs font-bold ${tx.type === 'Credit' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{tx.type}</span></td>
                      <td className="p-3 text-right font-bold">PKR {tx.amount.toLocaleString()}</td>
                      <td className="p-3 text-center space-x-2">
                        <button onClick={() => handleEditTx(tx)} className="text-blue-600 hover:underline">Edit</button>
                        <button onClick={() => setConfirmDialog({
                          message: 'Are you sure you want to delete this transaction?',
                          onConfirm: () => {
                            deleteAccountTransaction(tx.id);
                            setConfirmDialog(null);
                          }
                        })} className="text-red-600 hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                  {(!state.accountTransactions || state.accountTransactions.length === 0) && (
                    <tr><td colSpan={6} className="p-4 text-center text-white-force">No transactions recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      
      {printConfig && (
        <PrintPreview
          title={printConfig.title}
          columns={printConfig.columns}
          data={printConfig.data}
          summary={printConfig.summary}
          onClose={() => setPrintConfig(null)}
        />
      )}

      <ConfirmModal
        isOpen={!!confirmDialog}
        title="Confirm Deletion"
        message={confirmDialog?.message || ""}
        onConfirm={() => { if (confirmDialog) confirmDialog.onConfirm(); }}
        onCancel={() => setConfirmDialog(null)}
        confirmText="Delete"
      />
    </div>
  );
};
