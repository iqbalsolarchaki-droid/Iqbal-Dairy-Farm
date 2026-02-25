
import React, { useState } from 'react';
import { AppState, BreedingRecord, HealthRecord } from '../types';
import { translations } from '../translations';

export const HealthBreeding: React.FC<{ 
  state: AppState, 
  addBreeding: (b: BreedingRecord) => void,
  updateBreeding: (id: string, b: Partial<BreedingRecord>) => void,
  deleteBreeding: (id: string) => void,
  addHealth: (h: HealthRecord) => void,
  updateHealth: (id: string, h: Partial<HealthRecord>) => void,
  deleteHealth: (id: string) => void
}> = ({ state, addBreeding, updateBreeding, deleteBreeding, addHealth, updateHealth, deleteHealth }) => {
  const t = translations[state.language];
  const [view, setView] = useState<'breeding' | 'health'>('breeding');

  // Breeding Form State
  const [editingBreedingId, setEditingBreedingId] = useState<string | null>(null);
  const [breedingDate, setBreedingDate] = useState(new Date().toISOString().split('T')[0]);
  const [breedingAnimalId, setBreedingAnimalId] = useState('');
  const [bullName, setBullName] = useState('');
  const [naabCode, setNaabCode] = useState('');
  const [breedingStatus, setBreedingStatus] = useState<BreedingRecord['status']>('Pending');
  const [breedingNotes, setBreedingNotes] = useState('');

  // Health Form State
  const [editingHealthId, setEditingHealthId] = useState<string | null>(null);
  const [healthAnimalId, setHealthAnimalId] = useState('');
  const [healthType, setHealthType] = useState<HealthRecord['type']>('Vaccination');
  const [healthDisease, setHealthDisease] = useState('');
  const [healthMedicine, setHealthMedicine] = useState('');
  const [healthCost, setHealthCost] = useState('');
  const [healthDesc, setHealthDesc] = useState('');
  const [healthDate, setHealthDate] = useState(new Date().toISOString().split('T')[0]);

  const handleBreedingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!breedingAnimalId || !breedingDate) return;

    const aiDate = breedingDate;
    const d = new Date(aiDate);
    
    // Auto Formulas
    const expectedCalving = new Date(d);
    expectedCalving.setDate(d.getDate() + 280);
    
    if (editingBreedingId) {
      updateBreeding(editingBreedingId, {
        animalId: breedingAnimalId,
        heatDate: breedingDate,
        aiDate: aiDate,
        bullName,
        naabCode,
        status: breedingStatus,
        expectedCalvingDate: expectedCalving.toISOString().split('T')[0],
        notes: breedingNotes,
      });
      setEditingBreedingId(null);
    } else {
      const record: BreedingRecord = {
        id: Math.random().toString(36).substr(2, 9),
        animalId: breedingAnimalId,
        heatDate: breedingDate,
        aiDate: aiDate,
        bullName,
        naabCode,
        status: breedingStatus,
        expectedCalvingDate: expectedCalving.toISOString().split('T')[0],
        notes: breedingNotes,
      };
      addBreeding(record);
    }

    setBreedingAnimalId('');
    setBullName('');
    setNaabCode('');
    setBreedingNotes('');
    setBreedingStatus('Pending');
  };

  const handleHealthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!healthAnimalId || !healthCost) return;

    if (editingHealthId) {
      updateHealth(editingHealthId, {
        animalId: healthAnimalId,
        date: healthDate,
        type: healthType,
        disease: healthDisease,
        medicineName: healthMedicine,
        description: healthDesc,
        cost: Number(healthCost),
      });
      setEditingHealthId(null);
    } else {
      const record: HealthRecord = {
        id: Math.random().toString(36).substr(2, 9),
        animalId: healthAnimalId,
        date: healthDate,
        type: healthType,
        disease: healthDisease,
        medicineName: healthMedicine,
        description: healthDesc,
        cost: Number(healthCost),
      };
      addHealth(record);
    }

    setHealthAnimalId('');
    setHealthCost('');
    setHealthDesc('');
    setHealthDisease('');
    setHealthMedicine('');
  };

  const handleEditBreeding = (r: BreedingRecord) => {
    setEditingBreedingId(r.id);
    setBreedingDate(r.heatDate);
    setBreedingAnimalId(r.animalId);
    setBullName(r.bullName || '');
    setNaabCode(r.naabCode || '');
    setBreedingStatus(r.status);
    setBreedingNotes(r.notes || '');
  };

  const handleEditHealth = (h: HealthRecord) => {
    setEditingHealthId(h.id);
    setHealthAnimalId(h.animalId);
    setHealthDate(h.date);
    setHealthType(h.type);
    setHealthDisease(h.disease || '');
    setHealthMedicine(h.medicineName || '');
    setHealthCost(h.cost.toString());
    setHealthDesc(h.description || '');
  };

  const getRepeatCount = (animalId: string) => {
    return state.breedingRecords.filter(r => r.animalId === animalId && (r.status === 'Repeat' || r.status === 'Pending')).length;
  };

  const [showAlertsReport, setShowAlertsReport] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [healthSearch, setHealthSearch] = useState('');

  const confirmedPregnancies = state.breedingRecords.filter(r => r.status === 'Confirm');

  const filteredBreeding = state.breedingRecords.filter(r => {
    const animal = state.animals.find(a => a.id === r.animalId);
    return animal?.tagNumber.includes(historySearch) || animal?.name.toLowerCase().includes(historySearch.toLowerCase());
  });

  const filteredHealth = state.healthRecords.filter(r => {
    const animal = state.animals.find(a => a.id === r.animalId);
    return animal?.tagNumber.includes(healthSearch) || 
           animal?.name.toLowerCase().includes(healthSearch.toLowerCase()) ||
           r.disease?.toLowerCase().includes(healthSearch.toLowerCase()) ||
           r.medicineName?.toLowerCase().includes(healthSearch.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit no-print">
        <button 
          onClick={() => setView('breeding')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'breeding' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}
        >
          {t.breeding}
        </button>
        <button 
          onClick={() => setView('health')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'health' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}
        >
          {t.health}
        </button>
      </div>

      {view === 'breeding' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Breeding Form */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit no-print">
              <h3 className="text-xl font-bold mb-4">{editingBreedingId ? 'Edit Breeding Record' : 'Add Breeding Record'}</h3>
              <form onSubmit={handleBreedingSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                    value={breedingDate}
                    onChange={e => setBreedingDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Animal</label>
                  <select 
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    value={breedingAnimalId}
                    onChange={e => setBreedingAnimalId(e.target.value)}
                    required
                  >
                    <option value="">Select Animal...</option>
                    {state.animals.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.tagNumber})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.bullName}</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                      value={bullName}
                      onChange={e => setBullName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.naabCode}</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                      value={naabCode}
                      onChange={e => setNaabCode(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t.status}</label>
                  <select 
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    value={breedingStatus}
                    onChange={e => setBreedingStatus(e.target.value as any)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Repeat">{t.repeat}</option>
                    <option value="Matricure">{t.matricure}</option>
                    <option value="Protocol">{t.protocol}</option>
                    <option value="Confirm">{t.confirm}</option>
                    <option value="Success">Success (Calved)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Notes</label>
                  <textarea 
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 h-20"
                    value={breedingNotes}
                    onChange={e => setBreedingNotes(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition">
                    {editingBreedingId ? 'Update Record' : 'Save Record'}
                  </button>
                  {editingBreedingId && (
                    <button 
                      type="button" 
                      onClick={() => {
                        setEditingBreedingId(null);
                        setBreedingAnimalId('');
                        setBullName('');
                        setNaabCode('');
                        setBreedingNotes('');
                      }}
                      className="px-4 py-3 bg-gray-200 dark:bg-gray-700 rounded-xl font-bold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Reminders / Alerts */}
            <div className="lg:col-span-2 space-y-4 no-print">
              <div className="flex justify-between items-center">
                <h4 className="font-bold flex items-center gap-2">
                  <span className="text-xl">🔔</span> Breeding Alerts
                </h4>
                <button 
                  onClick={() => setShowAlertsReport(!showAlertsReport)}
                  className="text-xs bg-amber-100 text-amber-900 px-3 py-1.5 rounded-lg font-bold hover:bg-amber-200 transition"
                >
                  {showAlertsReport ? 'Hide Full Report' : 'Show Full Report'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {confirmedPregnancies.slice(0, 4).map(r => {
                  const animal = state.animals.find(a => a.id === r.animalId);
                  const aiDate = new Date(r.aiDate!);
                  
                  const milkStopDate = new Date(aiDate);
                  milkStopDate.setDate(aiDate.getDate() + 220);
                  
                  const closeDate = new Date(aiDate);
                  closeDate.setDate(aiDate.getDate() + 250);

                  const calvingDate = new Date(aiDate);
                  calvingDate.setDate(aiDate.getDate() + 280);

                  return (
                    <div key={r.id} className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30">
                      <div className="flex justify-between items-start mb-3">
                        <span className="font-bold text-lg">{animal?.tagNumber}</span>
                        <span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] rounded-full font-bold uppercase">Confirmed</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t.expectedMilkStop}:</span>
                          <span className="font-bold text-orange-600">{milkStopDate.toISOString().split('T')[0]}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t.expectedCloseDate}:</span>
                          <span className="font-bold text-red-600">{closeDate.toISOString().split('T')[0]}</span>
                        </div>
                        <div className="flex justify-between border-t pt-2 mt-2">
                          <span className="text-gray-500">Exp. Calving (280d):</span>
                          <span className="font-bold text-amber-900">{calvingDate.toISOString().split('T')[0]}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {confirmedPregnancies.length === 0 && (
                  <div className="col-span-2 p-8 text-center text-gray-400 italic bg-gray-50 dark:bg-gray-900/20 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
                    No confirmed pregnancies to track alerts for.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Printable Breeding Alerts Report */}
          {showAlertsReport && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 animate-in fade-in slide-in-from-top-4 duration-500" id="breeding-alerts-report">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">{t.breedingAlertsReport}</h3>
                <button 
                  onClick={() => window.print()}
                  className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
                >
                  🖨️ {t.printReport}
                </button>
              </div>
              <div className="overflow-x-auto border rounded-xl dark:border-gray-700">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                    <tr>
                      <th className="p-3 font-bold">Tag #</th>
                      <th className="p-3 font-bold">AI Date</th>
                      <th className="p-3 font-bold">{t.expectedMilkStop}</th>
                      <th className="p-3 font-bold">{t.expectedCloseDate}</th>
                      <th className="p-3 font-bold">Exp. Calving</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-700">
                    {confirmedPregnancies.map(r => {
                      const animal = state.animals.find(a => a.id === r.animalId);
                      const aiDate = new Date(r.aiDate!);
                      const milkStop = new Date(aiDate); milkStop.setDate(aiDate.getDate() + 220);
                      const closeDate = new Date(aiDate); closeDate.setDate(aiDate.getDate() + 250);
                      const calving = new Date(aiDate); calving.setDate(aiDate.getDate() + 280);
                      
                      return (
                        <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                          <td className="p-3 font-bold">{animal?.tagNumber}</td>
                          <td className="p-3 font-mono text-xs">{r.aiDate}</td>
                          <td className="p-3 font-bold text-orange-600">{milkStop.toISOString().split('T')[0]}</td>
                          <td className="p-3 font-bold text-red-600">{closeDate.toISOString().split('T')[0]}</td>
                          <td className="p-3 font-bold text-amber-900">{calving.toISOString().split('T')[0]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Breeding History Table */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-xl font-bold">{t.breedingHistory}</h3>
              <div className="flex gap-2 w-full md:w-auto no-print">
                <input 
                  type="text" 
                  placeholder={t.searchPlaceholder}
                  className="p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-sm"
                  value={historySearch}
                  onChange={e => setHistorySearch(e.target.value)}
                />
                <button 
                  onClick={() => window.print()}
                  className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition"
                >
                  🖨️ {t.printReport}
                </button>
              </div>
            </div>
            <div className="overflow-x-auto" id="breeding-history-report">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                  <tr>
                    <th className="p-3 font-bold">Tag #</th>
                    <th className="p-3 font-bold">AI Date</th>
                    <th className="p-3 font-bold">{t.bullName}</th>
                    <th className="p-3 font-bold">{t.status}</th>
                    <th className="p-3 font-bold text-center">{t.repeatCount}</th>
                    <th className="p-3 font-bold">Exp. Calving</th>
                    <th className="p-3 font-bold">Notes</th>
                    <th className="p-3 font-bold no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {filteredBreeding.slice().reverse().map(r => {
                    const animal = state.animals.find(a => a.id === r.animalId);
                    return (
                      <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                        <td className="p-3 font-bold">{animal?.tagNumber}</td>
                        <td className="p-3 font-mono text-xs">{r.aiDate}</td>
                        <td className="p-3">{r.bullName} <span className="text-[10px] text-gray-400">({r.naabCode})</span></td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            r.status === 'Confirm' ? 'bg-green-100 text-green-700' :
                            r.status === 'Repeat' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="p-3 text-center font-bold text-orange-600">{getRepeatCount(r.animalId)}</td>
                        <td className="p-3 font-mono text-xs text-amber-900">{r.expectedCalvingDate}</td>
                        <td className="p-3 text-gray-500 italic max-w-xs truncate">{r.notes}</td>
                        <td className="p-3 no-print">
                          <div className="flex gap-2">
                            <button onClick={() => handleEditBreeding(r)} className="text-blue-500 hover:text-blue-700">✏️</button>
                            <button onClick={() => { if(confirm('Delete record?')) deleteBreeding(r.id); }} className="text-red-500 hover:text-red-700">🗑️</button>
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit">
            <h3 className="text-xl font-bold mb-4">{editingHealthId ? 'Edit Health Record' : 'Add Health Record'}</h3>
            <form onSubmit={handleHealthSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input 
                  type="date" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={healthDate}
                  onChange={e => setHealthDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Animal</label>
                <select 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                  value={healthAnimalId}
                  onChange={e => setHealthAnimalId(e.target.value)}
                  required
                >
                  <option value="">Select Animal...</option>
                  {state.animals.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.tagNumber})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t.status}</label>
                  <select 
                    className={`w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600`}
                    value={healthType}
                    onChange={e => setHealthType(e.target.value as any)}
                  >
                    <option value="Vaccination">{t.vaccination}</option>
                    <option value="Medicine">{t.medicineName}</option>
                    <option value="Treatment">{t.treatment}</option>
                    <option value="Doctor Visit">Doctor Visit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Cost (PKR)</label>
                  <input 
                    type="number" 
                    placeholder="Cost (PKR)" 
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                    value={healthCost}
                    onChange={e => setHealthCost(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.disease}</label>
                <input 
                  type="text" 
                  placeholder="e.g. Mastitis, Fever" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={healthDisease}
                  onChange={e => setHealthDisease(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.medicineName}</label>
                <input 
                  type="text" 
                  placeholder="e.g. Amoxicillin" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={healthMedicine}
                  onChange={e => setHealthMedicine(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea 
                  placeholder="Additional details..." 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 h-20" 
                  value={healthDesc}
                  onChange={e => setHealthDesc(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
                  {editingHealthId ? 'Update Record' : 'Save Record'}
                </button>
                {editingHealthId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingHealthId(null);
                      setHealthAnimalId('');
                      setHealthCost('');
                      setHealthDesc('');
                      setHealthDisease('');
                      setHealthMedicine('');
                    }}
                    className="px-4 py-3 bg-gray-200 dark:bg-gray-700 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-bold">{t.healthHistory}</h4>
              <div className="flex gap-2 no-print">
                <input 
                  type="text" 
                  placeholder="Search Tag / Disease..."
                  className="p-1.5 text-xs border rounded-lg dark:bg-gray-700 dark:border-gray-600 w-40"
                  value={healthSearch}
                  onChange={e => setHealthSearch(e.target.value)}
                />
                <button 
                  onClick={() => window.print()}
                  className="px-3 py-1.5 border border-amber-900 text-amber-900 rounded-lg text-xs font-bold hover:bg-amber-50 transition"
                >
                  🖨️
                </button>
              </div>
            </div>
            <div id="health-history-report">
              {filteredHealth.length === 0 && (
                <div className="text-gray-500 italic">No health records found.</div>
              )}
              {filteredHealth.slice().reverse().map(h => {
                const animal = state.animals.find(a => a.id === h.animalId);
                return (
                  <div key={h.id} className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-bold text-amber-900">{animal?.tagNumber}</span>
                        <span className="ml-2 px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[10px] uppercase font-bold">{h.type}</span>
                      </div>
                      <span className="text-amber-900 font-bold">PKR {h.cost}</span>
                      <div className="flex gap-2 no-print">
                        <button onClick={() => handleEditHealth(h)} className="text-blue-500 hover:text-blue-700 text-xs">✏️ Edit</button>
                        <button onClick={() => { if(confirm('Delete record?')) deleteHealth(h.id); }} className="text-red-500 hover:text-red-700 text-xs">🗑️ Delete</button>
                      </div>
                    </div>
                    {h.disease && (
                      <div className="mt-2 text-sm">
                        <span className="text-gray-500">{t.disease}:</span> <span className="font-semibold">{h.disease}</span>
                      </div>
                    )}
                    {h.medicineName && (
                      <div className="mt-1 text-sm">
                        <span className="text-gray-500">{t.medicineName}:</span> <span className="font-semibold">{h.medicineName}</span>
                      </div>
                    )}
                    <p className="text-sm text-gray-500 mt-2 italic">{h.description}</p>
                    <p className="text-[10px] text-gray-400 mt-2">{h.date}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

