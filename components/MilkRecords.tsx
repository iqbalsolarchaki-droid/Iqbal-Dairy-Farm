
import React, { useState } from 'react';
import { AppState, MilkLog } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';

export const MilkRecords: React.FC<{ 
  state: AppState, 
  addMilkLog: (l: MilkLog) => void,
  updateMilkLog: (id: string, l: Partial<MilkLog>) => void,
  deleteMilkLog: (id: string) => void,
  updateAnimal: (id: string, updates: any) => void,
  deleteAnimal: (id: string) => void
}> = ({ state, addMilkLog, updateMilkLog, deleteMilkLog, updateAnimal, deleteAnimal }) => {
  const t = translations[state.language];
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [animalId, setAnimalId] = useState('');
  const [morning, setMorning] = useState('');
  const [afternoon, setAfternoon] = useState('');
  const [evening, setEvening] = useState('');
  const [rate, setRate] = useState(state.lastMilkRate.toString());

  const [editingDatesId, setEditingDatesId] = useState<string | null>(null);
  const [editCalving, setEditCalving] = useState('');
  const [editStop, setEditStop] = useState('');

  const [showFullReport, setShowFullReport] = useState(false);
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(null);
  const [confirmDeleteAnimalId, setConfirmDeleteAnimalId] = useState<string | null>(null);

  const milkingAnimals = state.animals.filter(a => 
    a.status !== 'Dry' && 
    a.status !== 'Sold' && 
    a.status !== 'Expire'
  );

  const calculateLactationStats = (animal: any) => {
    const calvingDate = animal.calvingDate ? new Date(animal.calvingDate) : null;
    const stopDate = animal.milkStopDate ? new Date(animal.milkStopDate) : new Date();
    
    let dom = 0;
    if (calvingDate) {
      const diffTime = Math.abs(stopDate.getTime() - calvingDate.getTime());
      dom = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    const totalMilk = state.milkLogs
      .filter(log => log.animalId === animal.id && (!animal.calvingDate || log.date >= animal.calvingDate))
      .reduce((sum, log) => sum + log.morning + (log.afternoon || 0) + log.evening, 0);

    return { dom, totalMilk };
  };

  const handleSaveDates = (id: string) => {
    updateAnimal(id, { calvingDate: editCalving, milkStopDate: editStop });
    setEditingDatesId(null);
  };

  const startEditing = (animal: any) => {
    setEditingDatesId(animal.id);
    setEditCalving(animal.calvingDate || '');
    setEditStop(animal.milkStopDate || '');
  };

  const handleEditLog = (log: MilkLog) => {
    setEditingLogId(log.id);
    setAnimalId(log.animalId);
    setMorning(log.morning.toString());
    setAfternoon((log.afternoon || 0).toString());
    setEvening(log.evening.toString());
    setRate(log.ratePerKg.toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!animalId || !morning || !evening || !rate) return;
    
    if (editingLogId) {
      updateMilkLog(editingLogId, {
        animalId,
        morning: Number(morning),
        afternoon: Number(afternoon || 0),
        evening: Number(evening),
        ratePerKg: Number(rate),
      });
      setEditingLogId(null);
    } else {
      const log: MilkLog = {
        id: Math.random().toString(36).substr(2, 9),
        animalId,
        date: new Date().toISOString().split('T')[0],
        morning: Number(morning),
        afternoon: Number(afternoon || 0),
        evening: Number(evening),
        ratePerKg: Number(rate),
      };
      addMilkLog(log);
    }
    setAnimalId('');
    setMorning('');
    setAfternoon('');
    setEvening('');
  };

  const [searchTag, setSearchTag] = useState('');
  const [selectedAnimalReport, setSelectedAnimalReport] = useState<any>(null);

  const handleAnimalSearch = () => {
    const animal = state.animals.find(a => a.tagNumber === searchTag);
    if (animal) {
      const logs = state.milkLogs.filter(l => l.animalId === animal.id);
      
      // Calculate DOM
      const calvingDate = animal.calvingDate ? new Date(animal.calvingDate) : null;
      const stopDate = animal.milkStopDate ? new Date(animal.milkStopDate) : new Date();
      let dom = 0;
      if (calvingDate) {
        const diffTime = Math.abs(stopDate.getTime() - calvingDate.getTime());
        dom = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      // Monthly
      const monthlyMap: any = {};
      logs.forEach(l => {
        const month = l.date.substring(0, 7);
        monthlyMap[month] = (monthlyMap[month] || 0) + l.morning + (l.afternoon || 0) + l.evening;
      });
      const monthly = Object.entries(monthlyMap).map(([month, total]) => ({ month, total: total as number }));

      // Yearly
      const yearlyMap: any = {};
      logs.forEach(l => {
        const year = l.date.substring(0, 4);
        yearlyMap[year] = (yearlyMap[year] || 0) + l.morning + (l.afternoon || 0) + l.evening;
      });
      const yearly = Object.entries(yearlyMap).map(([year, total]) => ({ year, total: total as number }));

      const totalLactationMilk = logs
        .filter(l => !animal.calvingDate || l.date >= animal.calvingDate)
        .reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);

      setSelectedAnimalReport({ ...animal, dom, totalLactationMilk, monthly, yearly, logs: logs.slice(-30).reverse() });
    } else {
      setSelectedAnimalReport(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Entry Form */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit">
          <h3 className="text-xl font-bold mb-6">Enter Daily Log</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Select Animal</label>
              <select 
                className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
                value={animalId}
                onChange={e => setAnimalId(e.target.value)}
                required
              >
                <option value="">Choose...</option>
                {milkingAnimals.map(a => (
                  <option key={a.id} value={a.id}>{a.name} ({a.tagNumber})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 truncate">{t.morning}</label>
                <input 
                  type="number" step="0.1" 
                  className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
                  value={morning}
                  onChange={e => setMorning(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 truncate">{t.afternoon}</label>
                <input 
                  type="number" step="0.1" 
                  className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
                  value={afternoon}
                  onChange={e => setAfternoon(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 truncate">{t.evening}</label>
                <input 
                  type="number" step="0.1" 
                  className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
                  value={evening}
                  onChange={e => setEvening(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t.rate}</label>
              <input 
                type="number" 
                className="w-full p-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600"
                value={rate}
                onChange={e => setRate(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="w-full py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
              Save Entry
            </button>
          </form>
        </div>

        {/* Recent History */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold">Recent Logs</h3>
            <div className="text-sm text-gray-500 font-medium">Current Rate: PKR {state.lastMilkRate} / KG</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden overflow-x-auto">
            <table className="w-full text-left min-w-[700px]">
              <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                <tr>
                  <th className="p-4 font-semibold text-sm">Date</th>
                  <th className="p-4 font-semibold text-sm">Animal</th>
                  <th className="p-4 font-semibold text-sm">{t.dimAtEntry}</th>
                  <th className="p-4 font-semibold text-sm">M / A / E</th>
                  <th className="p-4 font-semibold text-sm">Total</th>
                  <th className="p-4 font-semibold text-sm">Income</th>
                  <th className="p-4 font-semibold text-sm no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {state.milkLogs.slice(-15).reverse().map(log => {
                  const animal = state.animals.find(a => a.id === log.animalId);
                  const total = log.morning + (log.afternoon || 0) + log.evening;
                  
                  let dim = '-';
                  if (animal?.calvingDate) {
                    const cDate = new Date(animal.calvingDate);
                    const lDate = new Date(log.date);
                    const diff = lDate.getTime() - cDate.getTime();
                    if (diff >= 0) {
                      dim = Math.ceil(diff / (1000 * 60 * 60 * 24)).toString();
                    }
                  }

                  return (
                    <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                      <td className="p-4 text-xs font-mono text-gray-500">{log.date}</td>
                      <td className="p-4 font-bold">{animal?.name || 'Deleted'} ({animal?.tagNumber})</td>
                      <td className="p-4 text-sm font-medium text-amber-900">{dim}</td>
                      <td className="p-4 text-sm">{log.morning} / {log.afternoon || 0} / {log.evening}</td>
                      <td className="p-4 font-bold text-amber-900">{total.toFixed(1)} KG</td>
                      <td className="p-4 text-sm font-semibold">PKR {(total * log.ratePerKg).toLocaleString()}</td>
                      <td className="p-4 no-print">
                        <div className="flex gap-2">
                          <button onClick={() => handleEditLog(log)} className="text-blue-500 hover:text-blue-700">✏️</button>
                          {(state.currentUser?.role === 'Admin' || state.currentUser?.role === 'Manager') && (
                            <button onClick={() => setConfirmDeleteLogId(log.id)} className="text-red-500 hover:text-red-700">🗑️</button>
                          )}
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

      {/* Detailed Lactation Report Search */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4">{t.lactationReport}</h3>
        <div className="flex gap-2 mb-6 no-print">
          <input 
            type="text" 
            placeholder={t.tagNumber}
            className="flex-1 p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTag}
            onChange={e => setSearchTag(e.target.value)}
          />
          <button 
            onClick={handleAnimalSearch}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition"
          >
            Generate Report
          </button>
        </div>

        {selectedAnimalReport ? (
          <div id="animal-lactation-report" className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex justify-between items-start border-b pb-6 dark:border-gray-700">
              <div>
                <h2 className="text-3xl font-black text-gray-900 dark:text-white">Tag: {selectedAnimalReport.tagNumber}</h2>
                <p className="text-gray-500 mt-1">{selectedAnimalReport.name} | {selectedAnimalReport.breed} | {selectedAnimalReport.status}</p>
                <div className="flex gap-4 mt-4 text-sm">
                  <div className="px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full">
                    <span className="text-gray-500">{t.calvingDate}:</span> <span className="font-bold">{selectedAnimalReport.calvingDate || 'N/A'}</span>
                  </div>
                  <div className="px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full">
                    <span className="text-gray-500">{t.milkStopDate}:</span> <span className="font-bold">{selectedAnimalReport.milkStopDate || 'Active'}</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-black text-amber-900">{selectedAnimalReport.totalLactationMilk.toFixed(1)} KG</div>
                <div className="text-sm font-bold text-gray-400 uppercase tracking-widest">{t.totalLactationMilk}</div>
                <div className="mt-2 text-xl font-bold text-amber-900">{selectedAnimalReport.dom} {t.daysInMilk}</div>
                <button 
                  onClick={() => window.print()}
                  className="mt-4 px-4 py-2 bg-gray-900 text-white dark:bg-white dark:text-gray-900 rounded-lg text-sm font-bold hover:opacity-80 transition no-print"
                >
                  🖨️ {t.printReport}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Monthly Breakdown */}
              <div className="bg-gray-50 dark:bg-gray-700/30 rounded-2xl border border-gray-100 dark:border-gray-600 overflow-hidden">
                <div className="p-4 bg-gray-100 dark:bg-gray-800 font-bold text-sm uppercase tracking-wider">{t.monthly} Summary</div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b dark:border-gray-600">
                    <tr>
                      <th className="p-3">Month</th>
                      <th className="p-3 text-right">Milk (KG)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-600">
                    {selectedAnimalReport.monthly.map((m: any, i: number) => (
                      <tr key={i}>
                        <td className="p-3 font-mono">{m.month}</td>
                        <td className="p-3 text-right font-bold text-blue-600">{m.total.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Yearly Breakdown */}
              <div className="bg-gray-50 dark:bg-gray-700/30 rounded-2xl border border-gray-100 dark:border-gray-600 overflow-hidden">
                <div className="p-4 bg-gray-100 dark:bg-gray-800 font-bold text-sm uppercase tracking-wider">{t.yearly} Summary</div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b dark:border-gray-600">
                    <tr>
                      <th className="p-3">Year</th>
                      <th className="p-3 text-right">Milk (KG)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-600">
                    {selectedAnimalReport.yearly.map((y: any, i: number) => (
                      <tr key={i}>
                        <td className="p-3 font-mono">{y.year}</td>
                        <td className="p-3 text-right font-bold text-purple-600">{y.total.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detailed History Table for this animal */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
              <div className="p-4 bg-gray-50 dark:bg-gray-700 font-bold text-sm uppercase tracking-wider">Detailed History (Last 30 Entries)</div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b dark:border-gray-600">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">DIM</th>
                      <th className="p-3">M / A / E</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-600">
                    {selectedAnimalReport.logs.map((l: any) => {
                      let dim = '-';
                      if (selectedAnimalReport.calvingDate) {
                        const cDate = new Date(selectedAnimalReport.calvingDate);
                        const lDate = new Date(l.date);
                        const diff = lDate.getTime() - cDate.getTime();
                        if (diff >= 0) dim = Math.ceil(diff / (1000 * 60 * 60 * 24)).toString();
                      }
                      return (
                        <tr key={l.id}>
                          <td className="p-3 font-mono text-xs">{l.date}</td>
                          <td className="p-3 font-bold text-blue-500">{dim}</td>
                          <td className="p-3">{l.morning} / {l.afternoon || 0} / {l.evening}</td>
                          <td className="p-3 text-right font-bold text-green-600">{(l.morning + (l.afternoon || 0) + l.evening).toFixed(1)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : searchTag && (
          <p className="text-center text-gray-500 italic py-8">{t.noData}</p>
        )}
      </div>

      {/* Full Herd Lactation Report */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex justify-between items-center mb-6 no-print">
          <h3 className="text-xl font-bold">{t.fullHerdLactationReport}</h3>
          <button 
            onClick={() => setShowFullReport(!showFullReport)}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-md"
          >
            {showFullReport ? 'Hide Report' : 'Show Report'}
          </button>
        </div>

        {showFullReport && (
          <div id="full-herd-report" className="animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-bold hidden print:block">{t.fullHerdLactationReport}</h4>
              <button 
                onClick={() => window.print()}
                className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg text-sm font-bold hover:bg-blue-50 transition no-print"
              >
                🖨️ {t.printReport}
              </button>
            </div>
            <div className="overflow-x-auto border rounded-xl dark:border-gray-700">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                  <tr>
                    <th className="p-3 font-bold">Tag #</th>
                    <th className="p-3 font-bold">Name</th>
                    <th className="p-3 font-bold">{t.calvingDate}</th>
                    <th className="p-3 font-bold">{t.milkStopDate}</th>
                    <th className="p-3 font-bold text-center">{t.daysInMilk}</th>
                    <th className="p-3 font-bold text-right">{t.totalLactationMilk} (KG)</th>
                    <th className="p-3 font-bold no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {milkingAnimals.map(animal => {
                    const { dom, totalMilk } = calculateLactationStats(animal);
                    return (
                      <tr key={animal.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                        <td className="p-3 font-bold">{animal.tagNumber}</td>
                        <td className="p-3">{animal.name}</td>
                        <td className="p-3 text-xs font-mono">{animal.calvingDate || 'N/A'}</td>
                        <td className="p-3 text-xs font-mono">{animal.milkStopDate || 'Active'}</td>
                        <td className="p-3 text-center font-semibold text-amber-900">{dom}</td>
                        <td className="p-3 text-right font-bold text-amber-900">{totalMilk.toFixed(1)}</td>
                        <td className="p-3 no-print">
                          <div className="flex gap-2">
                            <button 
                              onClick={() => startEditing(animal)}
                              className="text-blue-500 hover:text-blue-700"
                            >
                              ✏️
                            </button>
                            {(state.currentUser?.role === 'Admin' || state.currentUser?.role === 'Manager') && (
                              <button 
                                onClick={() => setConfirmDeleteAnimalId(animal.id)}
                                className="text-red-500 hover:text-red-700"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                  <tfoot className="bg-gray-50 dark:bg-gray-700 border-t dark:border-gray-600 font-bold">
                    <tr>
                      <td colSpan={5} className="p-3 text-right">Herd Total:</td>
                      <td className="p-3 text-right text-amber-900">
                        {milkingAnimals.reduce((sum, a) => sum + calculateLactationStats(a).totalMilk, 0).toFixed(1)} KG
                      </td>
                    </tr>
                  </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Lactation Stats (Overview Cards) */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4">Lactation Overview (All Active)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {milkingAnimals.map(animal => {
            const calvingDate = animal.calvingDate ? new Date(animal.calvingDate) : null;
            const stopDate = animal.milkStopDate ? new Date(animal.milkStopDate) : new Date();
            
            let dom = 0;
            if (calvingDate) {
              const diffTime = Math.abs(stopDate.getTime() - calvingDate.getTime());
              dom = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }

            const totalMilk = state.milkLogs
              .filter(log => log.animalId === animal.id && (!animal.calvingDate || log.date >= animal.calvingDate))
              .reduce((sum, log) => sum + log.morning + (log.afternoon || 0) + log.evening, 0);

            return (
              <div key={animal.id} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold">{animal.tagNumber}</h4>
                  <div className="flex gap-2">
                    <span className="text-xs text-gray-500">{animal.breed}</span>
                    {editingDatesId !== animal.id && (
                      <div className="flex gap-1">
                        <button 
                          onClick={() => startEditing(animal)}
                          className="text-[10px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded hover:bg-blue-200 transition"
                        >
                          Edit
                        </button>
                        {(state.currentUser?.role === 'Admin' || state.currentUser?.role === 'Manager') && (
                          <button 
                            onClick={() => setConfirmDeleteAnimalId(animal.id)}
                            className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded hover:bg-red-200 transition"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {editingDatesId === animal.id ? (
                  <div className="space-y-2 mt-2 animate-in zoom-in-95 duration-200">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400">{t.calvingDate}</label>
                      <input 
                        type="date" 
                        className="w-full p-1 text-xs rounded border dark:bg-gray-800 dark:border-gray-600"
                        value={editCalving}
                        onChange={e => setEditCalving(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400">{t.milkStopDate}</label>
                      <input 
                        type="date" 
                        className="w-full p-1 text-xs rounded border dark:bg-gray-800 dark:border-gray-600"
                        value={editStop}
                        onChange={e => setEditStop(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button 
                        onClick={() => handleSaveDates(animal.id)}
                        className="flex-1 py-1 bg-green-600 text-white text-xs rounded font-bold"
                      >
                        Save
                      </button>
                      <button 
                        onClick={() => setEditingDatesId(null)}
                        className="flex-1 py-1 bg-gray-200 text-gray-700 text-xs rounded font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                    <button 
                      onClick={() => {
                        if(confirm('Reset these dates?')) {
                          updateAnimal(animal.id, { calvingDate: '', milkStopDate: '' });
                          setEditingDatesId(null);
                        }
                      }}
                      className="w-full py-1 mt-1 text-[10px] text-red-500 hover:underline"
                    >
                      Delete/Reset Dates
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-gray-500">{t.daysInMilk}:</div>
                    <div className="font-semibold text-right">{dom} Days</div>
                    <div className="text-gray-500">{t.totalLactationMilk}:</div>
                    <div className="font-bold text-amber-900 text-right">{totalMilk.toFixed(1)} KG</div>
                    <div className="col-span-2 text-[10px] text-gray-400 mt-1 flex justify-between">
                      <span>Calving: {animal.calvingDate || 'N/A'}</span>
                      <span>Stop: {animal.milkStopDate || 'N/A'}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <ConfirmModal 
        isOpen={!!confirmDeleteLogId}
        title="Delete Milk Log"
        message="Are you sure you want to delete this milk entry?"
        onConfirm={() => {
          if (confirmDeleteLogId) {
            deleteMilkLog(confirmDeleteLogId);
            setConfirmDeleteLogId(null);
          }
        }}
        onCancel={() => setConfirmDeleteLogId(null)}
      />

      <ConfirmModal 
        isOpen={!!confirmDeleteAnimalId}
        title="Delete Animal"
        message="Are you sure you want to delete this animal? This will remove all their records."
        onConfirm={() => {
          if (confirmDeleteAnimalId) {
            deleteAnimal(confirmDeleteAnimalId);
            setConfirmDeleteAnimalId(null);
          }
        }}
        onCancel={() => setConfirmDeleteAnimalId(null)}
      />
    </div>
  );
};
