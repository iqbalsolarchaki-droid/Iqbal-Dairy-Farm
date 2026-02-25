
import React, { useState } from 'react';
import { AppState, Worker, SalaryRecord } from '../types';
import { translations } from '../translations';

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
  const [view, setView] = useState<'workers' | 'salaries'>('workers');

  // Worker Form State
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);
  const [workerName, setWorkerName] = useState('');
  const [position, setPosition] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('');

  // Salary Form State
  const [editingSalaryId, setEditingSalaryId] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'Salary' | 'Advance' | 'Bonus'>('Salary');
  const [month, setMonth] = useState(new Date().toISOString().substring(0, 7));

  const handleWorkerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerName || !monthlySalary) return;
    
    if (editingWorkerId) {
      updateWorker(editingWorkerId, {
        name: workerName,
        position,
        monthlySalary: Number(monthlySalary),
      });
      setEditingWorkerId(null);
    } else {
      const worker: Worker = {
        id: Math.random().toString(36).substr(2, 9),
        name: workerName,
        position,
        monthlySalary: Number(monthlySalary),
        joiningDate: new Date().toISOString().split('T')[0],
      };
      addWorker(worker);
    }
    setWorkerName('');
    setPosition('');
    setMonthlySalary('');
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
      });
      setEditingSalaryId(null);
    } else {
      const record: SalaryRecord = {
        id: Math.random().toString(36).substr(2, 9),
        workerId: selectedWorkerId,
        date: new Date().toISOString().split('T')[0],
        amount: Number(amount),
        type,
        month,
      };
      addSalaryRecord(record);
    }
    setAmount('');
    setSelectedWorkerId('');
  };

  const handleEditWorker = (worker: Worker) => {
    setEditingWorkerId(worker.id);
    setWorkerName(worker.name);
    setPosition(worker.position);
    setMonthlySalary(worker.monthlySalary.toString());
  };

  const handleEditSalary = (rec: SalaryRecord) => {
    setEditingSalaryId(rec.id);
    setSelectedWorkerId(rec.workerId);
    setAmount(rec.amount.toString());
    setType(rec.type);
    setMonth(rec.month);
  };

  const getWorkerBalance = (workerId: string) => {
    const records = state.salaryRecords.filter(r => r.workerId === workerId);
    const totalPaid = records.filter(r => r.type === 'Salary' || r.type === 'Bonus').reduce((sum, r) => sum + r.amount, 0);
    const totalAdvance = records.filter(r => r.type === 'Advance').reduce((sum, r) => sum + r.amount, 0);
    return { totalPaid, totalAdvance };
  };

  return (
    <div className="space-y-6">
      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit no-print">
        <button 
          onClick={() => setView('workers')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'workers' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}
        >
          Workers
        </button>
        <button 
          onClick={() => setView('salaries')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'salaries' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}
        >
          Salary Payments
        </button>
      </div>

      {view === 'workers' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit">
            <h3 className="text-xl font-bold mb-4">{editingWorkerId ? 'Edit Worker' : 'Add New Worker'}</h3>
            <form onSubmit={handleWorkerSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={workerName}
                  onChange={e => setWorkerName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Position</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={position}
                  onChange={e => setPosition(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Monthly Salary (PKR)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={monthlySalary}
                  onChange={e => setMonthlySalary(e.target.value)}
                  required
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingWorkerId ? 'Update Worker' : 'Save Worker'}
                </button>
                {editingWorkerId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingWorkerId(null);
                      setWorkerName('');
                      setPosition('');
                      setMonthlySalary('');
                    }}
                    className="px-4 py-3 bg-gray-200 dark:bg-gray-700 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Worker List</h3>
              <button 
                onClick={() => window.print()}
                className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
              >
                🖨️ Print List
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.workers.map(worker => {
                const { totalPaid, totalAdvance } = getWorkerBalance(worker.id);
                return (
                  <div key={worker.id} className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-bold text-lg">{worker.name}</h4>
                        <p className="text-xs text-gray-500">{worker.position}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="text-[10px] text-gray-400">Joined: {worker.joiningDate}</span>
                        <div className="flex gap-2 no-print">
                          <button onClick={() => handleEditWorker(worker)} className="text-blue-500 hover:text-blue-700 text-xs">✏️ Edit</button>
                          <button onClick={() => { if(confirm('Delete worker?')) deleteWorker(worker.id); }} className="text-red-500 hover:text-red-700 text-xs">🗑️ Delete</button>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Monthly Salary:</span>
                        <span className="font-bold">PKR {worker.monthlySalary.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Total Paid:</span>
                        <span className="font-bold text-green-600">PKR {totalPaid.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Total Advance:</span>
                        <span className="font-bold text-red-600">PKR {totalAdvance.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit">
            <h3 className="text-xl font-bold mb-4">{editingSalaryId ? 'Edit Payment' : 'Record Payment'}</h3>
            <form onSubmit={handleSalarySubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Worker</label>
                <select 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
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
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    value={type}
                    onChange={e => setType(e.target.value as any)}
                  >
                    <option value="Salary">Salary</option>
                    <option value="Advance">Advance</option>
                    <option value="Bonus">Bonus</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Month</label>
                  <input 
                    type="month" 
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    value={month}
                    onChange={e => setMonth(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount (PKR)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingSalaryId ? 'Update Payment' : 'Save Payment'}
                </button>
                {editingSalaryId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingSalaryId(null);
                      setAmount('');
                      setSelectedWorkerId('');
                    }}
                    className="px-4 py-3 bg-gray-200 dark:bg-gray-700 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Payment History</h3>
              <button 
                onClick={() => window.print()}
                className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
              >
                🖨️ Print Report
              </button>
            </div>
            <div className="overflow-x-auto border rounded-xl dark:border-gray-700">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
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
                      <tr key={rec.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                        <td className="p-3 font-bold">{worker?.name}</td>
                        <td className="p-3 text-xs">{rec.date}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            rec.type === 'Salary' ? 'bg-green-100 text-green-700' :
                            rec.type === 'Advance' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {rec.type}
                          </span>
                        </td>
                        <td className="p-3">{rec.month}</td>
                        <td className="p-3 text-right font-bold">PKR {rec.amount.toLocaleString()}</td>
                        <td className="p-3 no-print">
                          <div className="flex gap-2">
                            <button onClick={() => handleEditSalary(rec)} className="text-blue-500 hover:text-blue-700">✏️</button>
                            <button onClick={() => { if(confirm('Delete record?')) deleteSalaryRecord(rec.id); }} className="text-red-500 hover:text-red-700">🗑️</button>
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
    </div>
  );
};
