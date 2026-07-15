import React, { useState, useMemo } from 'react';
import { AppState, HeiferWeightRecord } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { formatDate } from '../utils';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

const calculateAge = (dob: string, targetDate: string) => {
  if (!dob) return '-';
  const birth = new Date(dob);
  const target = new Date(targetDate);
  if (isNaN(birth.getTime()) || isNaN(target.getTime())) return '-';

  let years = target.getFullYear() - birth.getFullYear();
  let months = target.getMonth() - birth.getMonth();
  let days = target.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(target.getFullYear(), target.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) return '-';

  const parts = [];
  if (years > 0) parts.push(`${years}Y`);
  if (months > 0) parts.push(`${months}M`);
  if (days > 0) parts.push(`${days}D`);

  return parts.join(' ') || '0D';
};

export const HeiferWeight: React.FC<{ 
  state: AppState, 
  addHeiferWeight: (r: HeiferWeightRecord) => void,
  updateHeiferWeight: (id: string, r: Partial<HeiferWeightRecord>) => void,
  deleteHeiferWeight: (id: string) => void
}> = ({ state, addHeiferWeight, updateHeiferWeight, deleteHeiferWeight }) => {
  const t = translations[state.language];
  const isRTL = state.language === 'ur';

  const [date, setDate] = useState(getLocalDateString().split('T')[0]);
  const [animalId, setAnimalId] = useState('');
  const [currentWeight, setCurrentWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('date');
  const [filterDate, setFilterDate] = useState(getLocalDateString().split('T')[0]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Auto-calculate previous weight based on selected animal
  const previousRecord = useMemo(() => {
    if (!animalId) return null;
    const records = state.heiferWeights.filter(r => r.animalId === animalId && r.id !== editingId);
    if (records.length === 0) return null;
    
    // Sort by date descending
    records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return records[0];
  }, [animalId, state.heiferWeights, editingId]);

  const previousWeight = previousRecord ? previousRecord.currentWeight : 0;
  const previousDate = previousRecord ? previousRecord.date : undefined;

  const weightGain = useMemo(() => {
    const current = Number(currentWeight) || 0;
    if (current === 0) return 0;
    return current - previousWeight;
  }, [currentWeight, previousWeight]);

  const dailyGainGrams = useMemo(() => {
    if (!previousDate || !date) return 0;
    const daysDiff = (new Date(date).getTime() - new Date(previousDate).getTime()) / (1000 * 60 * 60 * 24);
    if (daysDiff <= 0) return 0;
    return (weightGain / daysDiff) * 1000;
  }, [weightGain, previousDate, date]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!animalId || !currentWeight) return;

    if (editingId) {
      updateHeiferWeight(editingId, {
        animalId,
        date,
        previousWeight,
        previousDate,
        currentWeight: Number(currentWeight),
        weightGain,
        dailyGainGrams,
        notes
      });
      setEditingId(null);
    } else {
      const record: HeiferWeightRecord = {
        id: Math.random().toString(36).substr(2, 9),
        animalId,
        date,
        previousWeight,
        previousDate,
        currentWeight: Number(currentWeight),
        weightGain,
        dailyGainGrams,
        notes
      };
      addHeiferWeight(record);
    }
    
    // Reset form
    setAnimalId('');
    setCurrentWeight('');
    setNotes('');
  };

  const handleEdit = (record: HeiferWeightRecord) => {
    setEditingId(record.id);
    setAnimalId(record.animalId);
    setDate(record.date);
    setCurrentWeight(record.currentWeight.toString());
    setNotes(record.notes || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredRecords = state.heiferWeights.filter(r => {
    if (searchQuery) {
      const animal = state.animals.find(a => a.id === r.animalId);
      const matchesSearch = animal?.tagNumber.toLowerCase().includes(searchQuery.toLowerCase()) || 
             animal?.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
    }

    const recordDate = new Date(r.date);
    const today = new Date();
    
    if (filterType === 'date') {
      return r.date === filterDate;
    } else if (filterType === 'today') {
      return recordDate.toDateString() === today.toDateString();
    } else if (filterType === 'month') {
      return recordDate.getMonth() === today.getMonth() && recordDate.getFullYear() === today.getFullYear();
    } else if (filterType === 'year') {
      return recordDate.getFullYear() === today.getFullYear();
    }
    return true;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalWeightGain = filteredRecords.reduce((sum, r) => sum + (r.weightGain || 0), 0);
  const averageWeightGain = filteredRecords.length > 0 ? totalWeightGain / filteredRecords.length : 0;
  
  const totalDailyGain = filteredRecords.reduce((sum, r) => sum + (r.dailyGainGrams || 0), 0);
  const averageDailyGain = filteredRecords.length > 0 ? totalDailyGain / filteredRecords.length : 0;

  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const handlePrint = () => {
    setPrintConfig({
      title: 'Heifer Weight Records',
      columns: [
        { header: 'Date', field: 'date', format: (val) => formatDate(val) },
        { header: 'Tag', field: 'tagNumber' },
        { header: 'Name', field: 'name' },
        { header: 'Age', field: 'age' },
        { header: 'Weight (KG)', field: 'currentWeight', align: 'right' },
        { header: 'Gain (KG)', field: 'weightGain', align: 'right', format: (val) => val ? `+${val.toFixed(1)}` : '-' },
        { header: 'Daily Gain (g)', field: 'dailyGainGrams', align: 'right', format: (val) => val ? `+${val.toFixed(0)}` : '-' }
      ],
      data: filteredRecords.map(r => {
        const animal = state.animals.find(a => a.id === r.animalId);
        return {
          ...r,
          tagNumber: animal?.tagNumber || 'Unknown',
          name: animal?.name || 'Unknown',
          age: calculateAge(animal?.dob || '', r.date)
        };
      }),
      summary: [
        { label: 'Total Records', value: filteredRecords.length },
        { label: 'Total Weight Gain', value: `${totalWeightGain.toFixed(1)} KG` },
        { label: 'Avg Weight Gain', value: `${averageWeightGain.toFixed(1)} KG` },
        { label: 'Avg Daily Gain', value: `${averageDailyGain.toFixed(0)} g` }
      ]
    });
  };

  return (
    <div className={`space-y-6 ${isRTL ? 'urdu-font' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-800 ">
            {editingId ? t.edit + ' ' + t.heiferWeight : t.heiferWeight}
          </h3>
          {editingId && (
            <button 
              onClick={() => {
                setEditingId(null);
                setAnimalId('');
                setCurrentWeight('');
                setNotes('');
              }}
              className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400"
            >
              {t.cancel}
            </button>
          )}
        </div>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-white-force ">Date</label>
            <input 
              type="date" 
              className="w-full p-2 border rounded-lg text-black bg-white" 
              value={date} 
              onChange={e => setDate(e.target.value)} 
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white-force ">{t.tagNumber}</label>
            <select 
              className="w-full p-2 border rounded-lg text-black bg-white" 
              value={animalId} 
              onChange={e => setAnimalId(e.target.value)} 
              required
            >
              <option value="">Select Animal...</option>
              {state.animals.map(a => (
                <option key={a.id} value={a.id}>{a.tagNumber} - {a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white-force ">{t.previousWeight}</label>
            <input 
              type="number" 
              className="w-full p-2 border rounded-lg bg-gray-100 text-black cursor-not-allowed" 
              value={previousWeight} 
              readOnly
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white-force ">{t.currentWeight}</label>
            <input 
              type="number" 
              step="0.01"
              className="w-full p-2 border rounded-lg text-black bg-white" 
              value={currentWeight} 
              onChange={e => setCurrentWeight(e.target.value)} 
              placeholder="Enter current weight"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white-force ">{t.weightGain}</label>
            <input 
              type="number" 
              className={`w-full p-2 border rounded-lg font-bold ${weightGain > 0 ? 'text-green-600 bg-green-50 dark:bg-green-900/20' : weightGain < 0 ? 'text-red-600 bg-red-50 dark:bg-red-900/20' : "bg-gray-100 text-black"}  cursor-not-allowed`} 
              value={weightGain.toFixed(2)} 
              readOnly
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white-force ">{t.dailyGain || "Daily Gain (g)"}</label>
            <input 
              type="number" 
              className={`w-full p-2 border rounded-lg font-bold ${dailyGainGrams > 0 ? 'text-green-600 bg-green-50 dark:bg-green-900/20' : dailyGainGrams < 0 ? 'text-red-600 bg-red-50 dark:bg-red-900/20' : "bg-gray-100 text-black"}  cursor-not-allowed`} 
              value={dailyGainGrams.toFixed(0)} 
              readOnly
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium mb-1 text-white-force ">Notes</label>
            <input 
              type="text" 
              className="w-full p-2 border rounded-lg text-black bg-white" 
              value={notes} 
              onChange={e => setNotes(e.target.value)} 
              placeholder="Optional notes"
            />
          </div>
          <div className="flex items-end lg:col-span-4">
            <button 
              type="submit" 
              className="w-full bg-amber-900 text-white-force p-3 rounded-lg font-bold hover:bg-amber-800 transition"
            >
              {editingId ? (t.update || "Update") : t.save}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800 text-white-force dark:text-white-force">
            <h4 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wider">Total Records</h4>
            <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">{filteredRecords.length}</p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-100 dark:border-green-800">
            <h4 className="text-sm font-bold text-green-800 dark:text-green-300 uppercase tracking-wider">Avg Weight Gain</h4>
            <p className="text-2xl font-bold text-green-900 dark:text-green-100 mt-1">{averageWeightGain > 0 ? '+' : ''}{averageWeightGain.toFixed(2)} KG</p>
          </div>
          <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-100 dark:border-amber-800">
            <h4 className="text-sm font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">Avg Daily Gain</h4>
            <p className="text-2xl font-bold text-amber-900 dark:text-amber-100 mt-1">{averageDailyGain > 0 ? '+' : ''}{averageDailyGain.toFixed(0)} g</p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <h3 className="text-xl font-bold text-gray-800 ">{t.weightRecords}</h3>
          <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
            <button 
              onClick={handlePrint}
              className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
            >
              🖨️ Print
            </button>
            <select 
              className="p-2 border rounded-lg text-black bg-white"
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
            >
              <option value="date">Specific Date</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
              <option value="all">All Time</option>
            </select>
            {filterType === 'date' && (
              <input 
                type="date" 
                className="p-2 border rounded-lg text-black bg-white"
                value={filterDate}
                onChange={e => setFilterDate(e.target.value)}
              />
            )}
            <input 
              type="text" 
              placeholder={t.searchPlaceholder}
              className="w-full md:w-64 p-2 border rounded-lg text-black bg-white"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0a192f]  border-b ">
                <th className="p-3 font-semibold text-white-force ">Date</th>
                <th className="p-3 font-semibold text-white-force ">{t.tagNumber}</th>
                <th className="p-3 font-semibold text-white-force ">{t.ageAtWeight || "Age"}</th>
                <th className="p-3 font-semibold text-white-force ">{t.previousWeight}</th>
                <th className="p-3 font-semibold text-white-force ">{t.currentWeight}</th>
                <th className="p-3 font-semibold text-white-force ">{t.weightGain}</th>
                <th className="p-3 font-semibold text-white-force ">{t.dailyGain || "Daily Gain (g)"}</th>
                <th className="p-3 font-semibold text-white-force ">Notes</th>
                <th className="p-3 font-semibold text-white-force  w-24">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {filteredRecords.length > 0 ? (
                filteredRecords.map(record => {
                  const animal = state.animals.find(a => a.id === record.animalId);
                  const age = animal ? calculateAge(animal.dob, record.date) : '-';
                  return (
                    <tr key={record.id} className="hover:bg-[#0a192f] dark:hover:bg-[#112240] transition">
                      <td className="p-3 font-mono text-xs">{formatDate(record.date)}</td>
                      <td className="p-3 font-bold">{animal?.tagNumber || 'Unknown'}</td>
                      <td className="p-3 text-sm text-gray-600 ">{age}</td>
                      <td className="p-3 text-gray-600 ">{record.previousWeight} KG</td>
                      <td className="p-3 font-bold text-blue-600 dark:text-blue-400">{record.currentWeight} KG</td>
                      <td className="p-3 font-bold">
                        <span className={record.weightGain > 0 ? 'text-green-600' : record.weightGain < 0 ? 'text-red-600' : 'text-white-force'}>
                          {record.weightGain > 0 ? '+' : ''}{record.weightGain.toFixed(2)} KG
                        </span>
                      </td>
                      <td className="p-3 font-bold">
                        <span className={(record.dailyGainGrams || 0) > 0 ? 'text-green-600' : (record.dailyGainGrams || 0) < 0 ? 'text-red-600' : 'text-white-force'}>
                          {(record.dailyGainGrams || 0) > 0 ? '+' : ''}{(record.dailyGainGrams || 0).toFixed(0)} g
                        </span>
                      </td>
                      <td className="p-3 text-sm text-white-force">{record.notes || '-'}</td>
                      <td className="p-3 flex gap-2">
                        <button 
                          onClick={() => handleEdit(record)} 
                          className="text-blue-500 hover:text-blue-700 transition p-1"
                          title={t.edit}
                        >
                          ✏️
                        </button>
                        <button 
                          onClick={() => setConfirmDeleteId(record.id)} 
                          className="text-red-500 hover:text-red-700 transition p-1"
                          title={t.delete}
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-white-force italic">
                    {t.noData}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal 
        isOpen={!!confirmDeleteId}
        title="Delete Weight Record"
        message="Are you sure you want to delete this weight record? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteId) {
            deleteHeiferWeight(confirmDeleteId);
            setConfirmDeleteId(null);
          }
        }}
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
