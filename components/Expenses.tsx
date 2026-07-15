
import React, { useState } from 'react';
import { AppState, ExpenseRecord, AccountTransaction } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { formatDate } from '../utils';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';
import { getOverallSalaryStats } from './salaryUtils';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

export const Expenses: React.FC<{ 
  state: AppState, 
  addExpense: (e: ExpenseRecord) => void,
  updateExpense: (id: string, e: Partial<ExpenseRecord>) => void,
  deleteExpense: (id: string) => void,
  updateAccounts: (updates: Partial<{ cashBalance: number, bankBalance: number }>) => void,
  addAccountTransaction: (tx: AccountTransaction) => void,
  updateAccountTransaction: (id: string, tx: Partial<AccountTransaction>) => void,
  deleteAccountTransaction: (id: string) => void
}> = ({ state, addExpense, updateExpense, deleteExpense, updateAccounts, addAccountTransaction, updateAccountTransaction, deleteAccountTransaction }) => {
  const t = translations[state.language];
  const [view, setView] = useState<'expenses' | 'transactions'>('expenses');

  // Expense State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [type, setType] = useState<string>('Feed');
  const [customType, setCustomType] = useState('');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getLocalDateString().split('T')[0]);
  const [expenseAccount, setExpenseAccount] = useState<'Cash' | 'Bank'>('Cash');

  // Transaction State
  const [txType, setTxType] = useState<'Debit' | 'Credit'>('Credit');
  const [txAccount, setTxAccount] = useState<'Cash' | 'Bank'>('Cash');
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(getLocalDateString().split('T')[0]);
  const [confirmDeleteTxId, setConfirmDeleteTxId] = useState<string | null>(null);
  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSalaryEarned = getOverallSalaryStats(state).totalEarnedOverall;
  const grandTotalExpenses = totalExpenses + totalSalaryEarned;
  
  const today = getLocalDateString().split('T')[0];
  const currentMonth = getLocalDateString().substring(0, 7);
  const currentYear = getLocalDateString().substring(0, 4);

  const dailyTotal = state.expenses.filter(e => e.date === today).reduce((sum, e) => sum + e.amount, 0);
  const monthlyTotal = state.expenses.filter(e => e.date.startsWith(currentMonth)).reduce((sum, e) => sum + e.amount, 0);
  const yearlyTotal = state.expenses.filter(e => e.date.startsWith(currentYear)).reduce((sum, e) => sum + e.amount, 0);

  const dailySalary = state.salaryRecords.filter(s => s.date === today && s.type === 'Payment').reduce((sum, s) => sum + s.amount, 0);
  const monthlySalary = state.salaryRecords.filter(s => s.date.startsWith(currentMonth) && s.type === 'Payment').reduce((sum, s) => sum + s.amount, 0);
  const yearlySalary = state.salaryRecords.filter(s => s.date.startsWith(currentYear) && s.type === 'Payment').reduce((sum, s) => sum + s.amount, 0);

  // --- External Feed Cost Calculations ---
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
  const monthlyFeedCost = dailyFeedCost * 30; // standard 30 day month used in estimation totals

  const dailyGrandTotal = dailyTotal + dailySalary + dailyFeedCost;
  const monthlyGrandTotal = monthlyTotal + monthlySalary + monthlyFeedCost;
  // Note: we can map yearly feed cost by *365 for a unified total
  const yearlyFeedCost = dailyFeedCost * 365;
  const yearlyGrandTotal = yearlyTotal + yearlySalary + yearlyFeedCost;
  
  const grandTotalExpensesWithFeed = grandTotalExpenses + monthlyFeedCost; // Or whichever metric user wants, usually they just mean combined.

  const expenseTypes = ['Feed', 'Wanda', 'Labor', 'Straw', 'Wheat', 'Utility', 'Plumber', 'Semen Stock', 'Medicine', 'Roty', 'Petrol', 'Machine oil+DiP Solution', 'Gas Container', 'Gas cylander', 'Mics', 'Rait Troly', 'Mazdoor', 'Other'];

  const combinedExpenses = [
    ...state.expenses
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleEdit = (exp: ExpenseRecord) => {
    setEditingId(exp.id);
    if (expenseTypes.includes(exp.type)) {
      setType(exp.type);
      setCustomType('');
    } else {
      setType('Other');
      setCustomType(exp.type);
    }
    setDesc(exp.description);
    setAmount(exp.amount.toString());
    setDate(exp.date);
    setExpenseAccount(exp.accountType || 'Cash');
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!amount) return;
    
    const finalType = type === 'Other' && customType ? customType : type;

    if (editingId) {
      updateExpense(editingId, {
        date,
        type: finalType,
        description: desc,
        amount: Number(amount),
        accountType: expenseAccount
      });
      setEditingId(null);
    } else {
      const exp: ExpenseRecord = {
        id: Math.random().toString(36).substr(2, 9),
        date: date,
        type: finalType,
        description: desc,
        amount: Number(amount),
        accountType: expenseAccount
      };
      addExpense(exp);
      
      // Auto-deduct from account
      addAccountTransaction({
        id: Math.random().toString(36).substr(2, 9),
        date: date,
        type: 'Debit',
        accountType: expenseAccount,
        amount: Number(amount),
        description: `Expense: ${finalType} - ${desc}`
      });
    }
    setDesc('');
    setAmount('');
    setCustomType('');
  };

  const handleTxSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!txAmount) return;

    addAccountTransaction({
      id: Math.random().toString(36).substr(2, 9),
      date: txDate,
      type: txType,
      accountType: txAccount,
      amount: Number(txAmount),
      description: txDesc
    });

    setTxAmount('');
    setTxDesc('');
  };

  return (
    <div className="space-y-6">
      <div className="flex bg-[#1a365d]  p-1.5 rounded-2xl w-fit no-print mb-8 border border-blue-800/50 ">
        <button 
          onClick={() => setView('expenses')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'expenses' ? 'bg-[#0a192f]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-blue-300 hover:text-blue-100'}`}
        >
          <span className="text-xl">💸</span> Expenses
        </button>
        <button 
          onClick={() => setView('transactions')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'transactions' ? 'bg-[#112240]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-white-force hover:text-gray-700'}`}
        >
          <span className="text-xl">🏦</span> Account Transactions
        </button>
      </div>

      {view === 'expenses' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 bg-[#112240]  p-6 rounded-2xl shadow-sm border border-blue-800/50  h-fit no-print text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-6">{editingId ? 'Edit Expense' : 'Log Expense'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Type</label>
                <select 
                  className="w-full p-2 rounded-lg border text-black"
                  value={type}
                  onChange={e => setType(e.target.value)}
                >
                  {expenseTypes.map(t => <option key={t} value={t} className="text-black">{t}</option>)}
                </select>
                {type === 'Other' && (
                  <input 
                    type="text" 
                    placeholder="Custom Expense Name"
                    className="w-full p-2 mt-2 rounded-lg border  "
                    value={customType}
                    onChange={e => setCustomType(e.target.value)}
                    required
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Account</label>
                <select 
                  className="w-full p-2 rounded-lg border  "
                  value={expenseAccount}
                  onChange={e => setExpenseAccount(e.target.value as 'Cash' | 'Bank')}
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank">Bank</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input 
                  type="date" 
                  className="w-full p-2 rounded-lg border  "
                  value={date}
                  onChange={e => setDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount (PKR)</label>
                <input 
                  type="number" 
                  className="w-full p-2 rounded-lg border  "
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea 
                  className="w-full p-2 rounded-lg border   h-20"
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
                  {editingId ? 'Update Expense' : 'Save Expense'}
                </button>
                {editingId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingId(null);
                      setDesc('');
                      setAmount('');
                      setCustomType('');
                    }}
                    className="px-4 py-3 border-gray-200  rounded-xl font-bold text-white-force dark:text-white-force"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="md:col-span-2 space-y-6" id="expense-report">
            {/* SCREEN VIEW */}
            <div className="print:hidden space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
                  <p className="text-white-force text-[10px] uppercase font-bold tracking-wider mb-1">Daily Total (Est)</p>
                  <p className="text-lg font-bold text-amber-900">PKR {dailyGrandTotal.toLocaleString()}</p>
                </div>
                <div className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
                  <p className="text-white-force text-[10px] uppercase font-bold tracking-wider mb-1">Monthly Total (Est)</p>
                  <p className="text-lg font-bold text-amber-900">PKR {monthlyGrandTotal.toLocaleString()}</p>
                </div>
                <div className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
                  <p className="text-white-force text-[10px] uppercase font-bold tracking-wider mb-1">Yearly Total (Est)</p>
                  <p className="text-lg font-bold text-amber-900">PKR {yearlyGrandTotal.toLocaleString()}</p>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/20 p-6 rounded-2xl border border-amber-100 dark:border-amber-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <p className="text-amber-800 dark:text-amber-300 font-medium">Total Overall Expenses (Incl. Salary & Est. Feed)</p>
                  <h2 className="text-3xl font-bold text-amber-900">PKR {grandTotalExpensesWithFeed.toLocaleString()}</h2>
                </div>
                <button 
                  onClick={() => {
                    setPrintConfig({
                      title: 'Expenses Report',
                      columns: [
                        { header: t.date, field: 'date', format: (val) => formatDate(val) },
                        { header: t.type, field: 'type' },
                        { header: t.description, field: 'description' },
                        { header: 'Account', field: 'account' },
                        { header: t.amount, field: 'amount', align: 'right', format: (val) => `PKR ${val.toLocaleString()}` }
                      ],
                      data: combinedExpenses,
                      summary: [
                        { label: 'Total Records', value: combinedExpenses.length },
                        { label: 'Overall Total (Incl. Salary & Est. Feed)', value: `PKR ${grandTotalExpensesWithFeed.toLocaleString()}` }
                      ]
                    });
                  }}
                  className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition"
                >
                  🖨️ Print Report
                </button>
              </div>

              <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  overflow-x-auto text-white-force dark:text-white-force">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#112240]  border-b  text-white-force dark:text-white-force">
                    <tr>
                      <th className="p-4 font-semibold border ">Date</th>
                      <th className="p-4 font-semibold border ">Type</th>
                      <th className="p-4 font-semibold border ">Account</th>
                      <th className="p-4 font-semibold border ">Amount</th>
                      <th className="p-4 font-semibold border ">Notes</th>
                      <th className="p-4 font-semibold border ">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {combinedExpenses.map(exp => (
                      <tr key={exp.id}>
                        <td className="p-4 text-sm font-mono border ">{formatDate(exp.date)}</td>
                        <td className="p-4 border "><span className="px-2 py-1 bg-gray-100 text-black rounded text-xs font-bold">{exp.type}</span></td>
                        <td className="p-4 border "><span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${exp.accountType === 'Bank' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>{exp.accountType || 'Cash'}</span></td>
                        <td className="p-4 font-bold text-red-600 border ">PKR {exp.amount.toLocaleString()}</td>
                        <td className="p-4 text-sm text-white-force italic border ">{exp.description}</td>
                        <td className="p-4 border ">
                          <div className="flex gap-2">
                            <button onClick={() => handleEdit(exp)} className="text-blue-500 hover:text-blue-700">✏️</button>
                            <button onClick={() => setConfirmDeleteId(exp.id)} className="text-red-500 hover:text-red-700">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit no-print text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-6">Log Transaction</h3>
            <form onSubmit={handleTxSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input 
                  type="date" 
                  className="w-full p-2 rounded-lg border  "
                  value={txDate}
                  onChange={e => setTxDate(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <select 
                    className="w-full p-2 rounded-lg border  "
                    value={txType}
                    onChange={e => setTxType(e.target.value as 'Debit' | 'Credit')}
                  >
                    <option value="Credit">Credit (IN)</option>
                    <option value="Debit">Debit (OUT)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Account</label>
                  <select 
                    className="w-full p-2 rounded-lg border  "
                    value={txAccount}
                    onChange={e => setTxAccount(e.target.value as 'Cash' | 'Bank')}
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount (PKR)</label>
                <input 
                  type="number" 
                  className="w-full p-2 rounded-lg border  "
                  value={txAmount}
                  onChange={e => setTxAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea 
                  className="w-full p-2 rounded-lg border   h-20"
                  value={txDesc}
                  onChange={e => setTxDesc(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="w-full py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
                Save Transaction
              </button>
            </form>
          </div>

          <div className="md:col-span-2 space-y-6">
            {/* Financial Accounts */}
            <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  no-print text-white-force dark:text-white-force">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  💵 Cash & Bank Balances
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-100 dark:border-green-900/30">
                  <p className="text-[10px] text-green-600 uppercase font-bold">Cash Balance</p>
                  <p className="text-xl font-bold text-green-700">PKR {state.accounts.cashBalance.toLocaleString()}</p>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/30 text-white-force dark:text-white-force">
                  <p className="text-[10px] text-blue-600 uppercase font-bold">Bank Balance</p>
                  <p className="text-xl font-bold text-blue-700">PKR {state.accounts.bankBalance.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  overflow-hidden text-white-force dark:text-white-force">
              <h3 className="text-lg font-bold p-6 border-b ">Recent Transactions</h3>
              <table className="w-full text-left">
                <thead className="bg-[#0a192f]  border-b ">
                  <tr>
                    <th className="p-4 font-semibold">Date</th>
                    <th className="p-4 font-semibold">Account</th>
                    <th className="p-4 font-semibold">Type</th>
                    <th className="p-4 font-semibold">Amount</th>
                    <th className="p-4 font-semibold">Description</th>
                    <th className="p-4 font-semibold no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {(state.accountTransactions || []).slice().reverse().map(tx => (
                    <tr key={tx.id}>
                      <td className="p-4 text-sm font-mono">{formatDate(tx.date)}</td>
                      <td className="p-4"><span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${tx.accountType === 'Bank' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>{tx.accountType}</span></td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${tx.type === 'Credit' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className={`p-4 font-bold ${tx.type === 'Credit' ? 'text-green-600' : 'text-red-600'}`}>
                        {tx.type === 'Credit' ? '+' : '-'} PKR {tx.amount.toLocaleString()}
                      </td>
                      <td className="p-4 text-sm text-white-force italic">{tx.description}</td>
                      <td className="p-4 no-print">
                        <button onClick={() => setConfirmDeleteTxId(tx.id)} className="text-red-500 hover:text-red-700">🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal 
        isOpen={!!confirmDeleteId}
        title="Delete Expense"
        message="Are you sure you want to delete this expense record? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteId) {
            try {
              deleteExpense(confirmDeleteId);
              setConfirmDeleteId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />
      <ConfirmModal 
        isOpen={!!confirmDeleteTxId}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction? This will reverse the balance change."
        onConfirm={() => {
          if (confirmDeleteTxId) {
            try {
              deleteAccountTransaction(confirmDeleteTxId);
              setConfirmDeleteTxId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteTxId(null)}
      />

      {printConfig && (
        <PrintPreview
          title={printConfig.title}
          columns={printConfig.columns}
          data={printConfig.data}
          summary={printConfig.summary}
          onClose={() => setPrintConfig(null)}
        />
      )}
    </div>
  );
};
