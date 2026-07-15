
import React, { useState, useMemo, useEffect } from 'react';
import { AppState, Worker, SalaryRecord } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { formatDate } from '../utils';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';
import { calculateSalaryForMonth, getWorkerStats, getOverallSalaryStats } from './salaryUtils';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

export const SalaryManagement: React.FC<{ 
  state: AppState, 
  addWorker: (w: Worker) => void,
  updateWorker: (id: string, w: Partial<Worker>) => void,
  deleteWorker: (id: string) => void,
  addSalaryRecord: (s: SalaryRecord) => void,
  updateSalaryRecord: (id: string, s: Partial<SalaryRecord>) => void,
  deleteSalaryRecord: (id: string) => void
}> = ({ state, addWorker, updateWorker, deleteWorker, addSalaryRecord, updateSalaryRecord, deleteSalaryRecord }) => {
  const t = translations[state.language];
  const [view, setView] = useState<'workers' | 'salaries' | 'accounts'>('workers');
  const [selectedWorkerForAccount, setSelectedWorkerForAccount] = useState<string | null>(null);

  // Worker Form State
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);
  const [workerName, setWorkerName] = useState('');
  const [position, setPosition] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [joiningDate, setJoiningDate] = useState(getLocalDateString().split('T')[0]);
  const [relievingDate, setRelievingDate] = useState('');

  // Salary Form State
  const [editingSalaryId, setEditingSalaryId] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'Salary Earned' | 'Payment' | 'Advance'>('Salary Earned');
  const [month, setMonth] = useState(getLocalDateString().substring(0, 7));
  const [notes, setNotes] = useState('');

  // Confirm Modal State
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<'worker' | 'salary'>('worker');

  const calculateSalaryForMonthLocal = (workerId: string, monthStr: string) => {
    return calculateSalaryForMonth(state, workerId, monthStr);
  };

  React.useEffect(() => {
    if (type === 'Salary Earned' && selectedWorkerId && month && !editingSalaryId) {
      const calculated = calculateSalaryForMonthLocal(selectedWorkerId, month);
      if (calculated) {
        setAmount(calculated);
      }
    }
  }, [selectedWorkerId, month, type, editingSalaryId]);

  const handleWorkerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerName) return;
    
    if (editingWorkerId) {
      updateWorker(editingWorkerId, {
        name: workerName,
        position,
        monthlySalary: Number(monthlySalary) || 0,
        joiningDate,
        relievingDate: relievingDate || "",
      });
      setEditingWorkerId(null);
    } else {
      const worker: Worker = {
        id: Math.random().toString(36).substr(2, 9),
        name: workerName,
        position,
        monthlySalary: Number(monthlySalary) || 0,
        joiningDate,
        relievingDate: relievingDate || "",
      };
      addWorker(worker);
    }
    resetWorkerForm();
  };

  const resetWorkerForm = () => {
    setWorkerName('');
    setPosition('');
    setMonthlySalary('');
    setJoiningDate(getLocalDateString().split('T')[0]);
    setRelievingDate('');
    setEditingWorkerId(null);
  };

  const handleSalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkerId || !amount) return;
    
    if (editingSalaryId) {
      updateSalaryRecord(editingSalaryId, {
        workerId: selectedWorkerId,
        amount: Number(amount),
        type,
        month,
        notes,
      });
      setEditingSalaryId(null);
    } else {
      const record: SalaryRecord = {
        id: Math.random().toString(36).substr(2, 9),
        workerId: selectedWorkerId,
        date: getLocalDateString().split('T')[0],
        amount: Number(amount),
        type,
        month,
        notes,
      };
      addSalaryRecord(record);
    }
    setAmount('');
    setNotes('');
    setSelectedWorkerId('');
  };

  const handleEditWorker = (worker: Worker) => {
    setEditingWorkerId(worker.id);
    setWorkerName(worker.name);
    setPosition(worker.position);
    setMonthlySalary(worker.monthlySalary?.toString() || '');
    setJoiningDate(worker.joiningDate || getLocalDateString().split('T')[0]);
    setRelievingDate(worker.relievingDate || '');
    setView('workers');
  };

  const handleEditSalary = (rec: SalaryRecord) => {
    setEditingSalaryId(rec.id);
    setSelectedWorkerId(rec.workerId);
    setAmount(rec.amount.toString());
    setType(rec.type);
    setMonth(rec.month);
    setNotes(rec.notes || '');
    setView('salaries');
  };

  const getWorkerStatsLocal = (workerId: string) => {
    return getWorkerStats(state, workerId);
  };

  const overallStats = useMemo(() => {
    return getOverallSalaryStats(state);
  }, [state.workers, state.salaryRecords]);

  const handleDeleteClick = (id: string, type: 'worker' | 'salary') => {
    setConfirmDeleteId(id);
    setDeleteType(type);
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteId) return;
    if (deleteType === 'worker') {
      deleteWorker(confirmDeleteId);
    } else {
      deleteSalaryRecord(confirmDeleteId);
    }
    setConfirmDeleteId(null);
  };

  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const handlePrint = (reportType: string) => {
    if (reportType === 'worker-list') {
      const data = state.workers.map(worker => {
        const stats = getWorkerStatsLocal(worker.id);
        return {
          ...worker,
          totalEarned: stats.totalEarned,
          totalPaid: stats.totalPaid,
          balance: stats.balance
        };
      });
      setPrintConfig({
        title: 'Worker List',
        columns: [
          { header: 'Name', field: 'name' },
          { header: 'Position', field: 'position' },
          { header: 'Phone', field: 'phone' },
          { header: 'Joining Date', field: 'joiningDate', format: (val) => formatDate(val) },
          { header: 'Salary (PKR)', field: 'monthlySalary', align: 'right', format: (val) => val?.toLocaleString() },
          { header: 'Earned', field: 'totalEarned', align: 'right', format: (val) => val?.toLocaleString() },
          { header: 'Paid', field: 'totalPaid', align: 'right', format: (val) => val?.toLocaleString() },
          { header: 'Balance', field: 'balance', align: 'right', format: (val) => val?.toLocaleString() }
        ],
        data,
        summary: [
          { label: 'Total Workers', value: state.workers.length }
        ]
      });
    } else if (reportType === 'transaction-history') {
      const sortedSalaries = state.salaryRecords.slice().reverse();
      const data = sortedSalaries.map(s => {
        const worker = state.workers.find(w => w.id === s.workerId);
        return { ...s, workerName: worker?.name || 'Unknown' };
      });
      setPrintConfig({
        title: 'Transaction History',
        columns: [
          { header: 'Worker', field: 'workerName' },
          { header: 'Date', field: 'date', format: (val) => formatDate(val) },
          { header: 'Type', field: 'type' },
          { header: 'Month', field: 'month' },
          { header: 'Amount (PKR)', field: 'amount', align: 'right', format: (val) => val?.toLocaleString() }
        ],
        data,
        summary: [
          { label: 'Total Transactions', value: sortedSalaries.length },
          { label: 'Total Amount', value: sortedSalaries.reduce((sum, s) => sum + s.amount, 0).toLocaleString() }
        ]
      });
    } else if (reportType === 'worker-account-statement' && selectedWorkerForAccount) {
      const worker = state.workers.find(w => w.id === selectedWorkerForAccount);
      const stats = getWorkerStatsLocal(selectedWorkerForAccount);
      const data = state.salaryRecords.filter(s => s.workerId === selectedWorkerForAccount).sort((a, b) => a.date.localeCompare(b.date));
      setPrintConfig({
        title: `${worker?.name}'s Account Statement`,
        columns: [
          { header: 'Date', field: 'date', format: (val) => formatDate(val) },
          { header: 'Type', field: 'type' },
          { header: 'Month', field: 'month' },
          { header: 'Amount (PKR)', field: 'amount', align: 'right', format: (val) => val?.toLocaleString() }
        ],
        data,
        summary: [
          { label: 'Total Earned', value: stats.totalEarned.toLocaleString() },
          { label: 'Total Paid', value: stats.totalPaid.toLocaleString() },
          { label: 'Total Advance', value: stats.totalAdvance.toLocaleString() },
          { label: 'Current Balance', value: stats.balance.toLocaleString() }
        ]
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 no-print">
        <div className="bg-[#0a192f]  p-4 rounded-2xl border border-amber-100 dark:border-amber-900/30 shadow-sm text-white-force dark:text-white-force">
          <p className="text-[10px] text-blue-300 uppercase font-bold">Total Earned</p>
          <p className="text-lg font-bold text-blue-600">PKR {overallStats.totalEarnedOverall.toLocaleString()}</p>
        </div>
        <div className="bg-[#112240]  p-4 rounded-2xl border border-amber-100 dark:border-amber-900/30 shadow-sm text-white-force dark:text-white-force">
          <p className="text-[10px] text-white-force uppercase font-bold">Total Payments</p>
          <p className="text-lg font-bold text-green-600">PKR {overallStats.totalPaidOverall.toLocaleString()}</p>
        </div>
        <div className="bg-[#112240]  p-4 rounded-2xl border border-amber-100 dark:border-amber-900/30 shadow-sm text-white-force dark:text-white-force">
          <p className="text-[10px] text-white-force uppercase font-bold">Total Advances</p>
          <p className="text-lg font-bold text-red-600">PKR {overallStats.totalAdvanceOverall.toLocaleString()}</p>
        </div>
        <div className="bg-[#112240]  p-4 rounded-2xl border border-amber-100 dark:border-amber-900/30 shadow-sm text-white-force dark:text-white-force">
          <p className="text-[10px] text-white-force uppercase font-bold">Wajibul Ada (Total Payable)</p>
          <p className="text-lg font-bold text-amber-600">PKR {overallStats.balanceOverall.toLocaleString()}</p>
        </div>
      </div>

      <div className="flex bg-[#1a365d]  p-1 rounded-xl w-fit no-print">
        <button 
          onClick={() => setView('workers')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'workers' ? 'bg-[#112240]  shadow-sm' : 'text-white-force'}`}
        >
          Workers
        </button>
        <button 
          onClick={() => setView('salaries')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'salaries' ? 'bg-[#112240]  shadow-sm' : 'text-white-force'}`}
        >
          Salary & Payments
        </button>
        <button 
          onClick={() => setView('accounts')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'accounts' ? 'bg-[#112240]  shadow-sm' : 'text-white-force'}`}
        >
          Worker Accounts
        </button>
      </div>

      {view === 'workers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-blue-800/50  h-fit text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingWorkerId ? 'Edit Worker' : 'Add New Worker'}</h3>
            <form onSubmit={handleWorkerSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg  " 
                  value={workerName}
                  onChange={e => setWorkerName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Position</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg  " 
                  value={position}
                  onChange={e => setPosition(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Monthly Salary (PKR)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg  " 
                  value={monthlySalary}
                  onChange={e => setMonthlySalary(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Joining Date</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border rounded-lg  " 
                    value={joiningDate}
                    onChange={e => setJoiningDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Relieving Date (Optional)</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border rounded-lg  " 
                    value={relievingDate}
                    onChange={e => setRelievingDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingWorkerId ? 'Update Worker' : 'Save Worker'}
                </button>
                {editingWorkerId && (
                  <button 
                    type="button" 
                    onClick={resetWorkerForm}
                    className="px-4 py-3 border-gray-200  rounded-xl font-bold text-white-force dark:text-white-force"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4" id="printable-report">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Worker List</h3>
              <button 
                onClick={() => handlePrint('worker-list')}
                className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
              >
                🖨️ Print List
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.workers.map(worker => {
                const { totalEarned, totalPaid, totalAdvance, balance } = getWorkerStatsLocal(worker.id);
                return (
                  <div key={worker.id} className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30 text-white-force dark:text-white-force">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-bold text-lg">{worker.name}</h4>
                        <p className="text-xs text-white-force">{worker.position} | Salary: PKR {worker.monthlySalary?.toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="text-[10px] text-blue-300">Joined: {formatDate(worker.joiningDate)} {worker.relievingDate ? `| Relieved: ${formatDate(worker.relievingDate)}` : ''}</span>
                        <div className="flex gap-2 no-print">
                          <button onClick={() => handleEditWorker(worker)} className="text-blue-500 hover:text-blue-700 text-xs">✏️ Edit</button>
                          <button onClick={() => handleDeleteClick(worker.id, 'worker')} className="text-red-500 hover:text-red-700 text-xs">🗑️ Delete</button>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-white-force">Total Earned:</span>
                        <span className="font-bold">PKR {totalEarned.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white-force">Total Paid:</span>
                        <span className="font-bold text-green-600">PKR {totalPaid.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white-force">Total Advance:</span>
                        <span className="font-bold text-red-600">PKR {totalAdvance.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t ">
                        <span className="text-white-force font-bold">Wajibul Ada:</span>
                        <span className={`font-bold ${balance >= 0 ? 'text-amber-600' : 'text-red-600'}`}>
                          PKR {balance.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {view === 'salaries' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingSalaryId ? 'Edit Entry' : 'New Salary/Payment'}</h3>
            <form onSubmit={handleSalarySubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Worker</label>
                <select 
                  className="w-full p-2 border rounded-lg  "
                  value={selectedWorkerId}
                  onChange={e => setSelectedWorkerId(e.target.value)}
                  required
                >
                  <option value="">Select Worker...</option>
                  {state.workers.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <select 
                    className="w-full p-2 border rounded-lg  "
                    value={type}
                    onChange={e => setType(e.target.value as any)}
                  >
                    <option value="Salary Earned">Monthly Salary (Earned)</option>
                    <option value="Payment">Payment (Paid Out)</option>
                    <option value="Advance">Advance (Taken)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Month</label>
                  <input 
                    type="month" 
                    className="w-full p-2 border rounded-lg  "
                    value={month}
                    onChange={e => setMonth(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount (PKR)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg  " 
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea 
                  className="w-full p-2 border rounded-lg  " 
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingSalaryId ? 'Update Entry' : 'Save Entry'}
                </button>
                {editingSalaryId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingSalaryId(null);
                      setAmount('');
                      setSelectedWorkerId('');
                      setNotes('');
                    }}
                    className="px-4 py-3 bg-gray-200  rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4" id="printable-report">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Transaction History</h3>
              <button 
                onClick={() => handlePrint('transaction-history')}
                className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
              >
                🖨️ Print Report
              </button>
            </div>
            <div className="overflow-x-auto border rounded-xl ">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#112240]  border-b  text-white-force dark:text-white-force">
                  <tr>
                    <th className="p-3 font-bold">Worker</th>
                    <th className="p-3 font-bold">Date</th>
                    <th className="p-3 font-bold">Type</th>
                    <th className="p-3 font-bold">Month</th>
                    <th className="p-3 font-bold text-right">Amount</th>
                    <th className="p-3 font-bold no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {state.salaryRecords.slice().reverse().map(rec => {
                    const worker = state.workers.find(w => w.id === rec.workerId);
                    return (
                      <tr key={rec.id} className="hover:bg-[#112240] dark:hover:bg-[#112240] transition text-white-force dark:text-white-force">
                        <td className="p-3 font-bold">{worker?.name}</td>
                        <td className="p-3 text-xs">{formatDate(rec.date)}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            rec.type === 'Salary Earned' ? 'bg-blue-100 text-blue-700' :
                            rec.type === 'Payment' ? 'bg-green-100 text-green-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {rec.type}
                          </span>
                        </td>
                        <td className="p-3">{rec.month}</td>
                        <td className="p-3 text-right font-bold">PKR {rec.amount.toLocaleString()}</td>
                        <td className="p-3 no-print">
                          <div className="flex gap-2">
                            <button onClick={() => handleEditSalary(rec)} className="text-blue-500 hover:text-blue-700">✏️</button>
                            <button onClick={() => handleDeleteClick(rec.id, 'salary')} className="text-red-500 hover:text-red-700">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {view === 'accounts' && (
        <div className="space-y-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  no-print text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">Select Worker Account</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {state.workers.map(w => (
                <button 
                  key={w.id}
                  onClick={() => setSelectedWorkerForAccount(w.id)}
                  className={`p-3 rounded-xl border text-sm font-bold transition ${selectedWorkerForAccount === w.id ? 'bg-amber-900 text-white-force border-amber-900' : 'bg-[#0a192f]  hover:border-amber-900'}`}
                >
                  {w.name}
                </button>
              ))}
            </div>
          </div>

          {selectedWorkerForAccount && (
            <div className="space-y-6" id="printable-report">
              {(() => {
                const worker = state.workers.find(w => w.id === selectedWorkerForAccount);
                const stats = getWorkerStatsLocal(selectedWorkerForAccount);
                return (
                  <>
                    <div className="flex justify-between items-end">
                      <div>
                        <h3 className="text-2xl font-bold">{worker?.name}'s Account Statement</h3>
                        <p className="text-white-force">{worker?.position} | Joined: {formatDate(worker?.joiningDate)}</p>
                      </div>
                      <button 
                        onClick={() => handlePrint('worker-account-statement')}
                        className="px-6 py-2 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition no-print"
                      >
                        🖨️ Print Statement
                      </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 bg-[#112240]  rounded-2xl border border-gray-100  text-white-force dark:text-white-force">
                        <p className="text-[10px] text-white-force uppercase font-bold">Total Earned</p>
                        <p className="text-lg font-bold text-blue-600">PKR {stats.totalEarned.toLocaleString()}</p>
                      </div>
                      <div className="p-4 bg-[#112240]  rounded-2xl border border-gray-100  text-white-force dark:text-white-force">
                        <p className="text-[10px] text-white-force uppercase font-bold">Total Paid</p>
                        <p className="text-lg font-bold text-green-600">PKR {stats.totalPaid.toLocaleString()}</p>
                      </div>
                      <div className="p-4 bg-[#112240]  rounded-2xl border border-gray-100  text-white-force dark:text-white-force">
                        <p className="text-[10px] text-white-force uppercase font-bold">Total Advance</p>
                        <p className="text-lg font-bold text-red-600">PKR {stats.totalAdvance.toLocaleString()}</p>
                      </div>
                      <div className="p-4 bg-[#112240]  rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/30 text-white-force dark:text-white-force">
                        <p className="text-[10px] text-amber-600 uppercase font-bold">Wajibul Ada (Balance)</p>
                        <p className={`text-lg font-bold ${stats.balance >= 0 ? 'text-amber-600' : 'text-red-600'}`}>
                          PKR {stats.balance.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="bg-[#112240]  rounded-2xl border border-gray-100  overflow-hidden text-white-force dark:text-white-force">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#0a192f]  border-b ">
                          <tr>
                            <th className="p-4 font-bold">Month</th>
                            <th className="p-4 font-bold">Salary Earned</th>
                            <th className="p-4 font-bold">Paid Amount</th>
                            <th className="p-4 font-bold">Advance Taken</th>
                            <th className="p-4 font-bold text-right">Running Balance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-gray-700">
                          {stats.monthlyDetails.map(d => (
                            <tr key={d.month} className="hover:bg-[#0a192f] dark:hover:bg-[#112240] transition">
                              <td className="p-4 font-bold">{d.month}</td>
                              <td className="p-4">PKR {d.earned.toLocaleString()}</td>
                              <td className="p-4 text-green-600 font-medium">PKR {d.paid.toLocaleString()}</td>
                              <td className="p-4 text-red-600 font-medium">PKR {d.advance.toLocaleString()}</td>
                              <td className={`p-4 text-right font-bold ${d.balance >= 0 ? 'text-amber-600' : 'text-red-600'}`}>
                                PKR {d.balance.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}

      <ConfirmModal 
        isOpen={!!confirmDeleteId}
        title={`Delete ${deleteType === 'worker' ? 'Worker' : 'Payment Record'}?`}
        message={`Are you sure you want to delete this ${deleteType === 'worker' ? 'worker and all their salary history' : 'payment record'}? This action cannot be undone.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteId(null)}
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
