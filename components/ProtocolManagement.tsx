import React, { useState, useRef } from 'react';
import { AppState, OvsynchProtocol } from '../types';
import { translations } from '../translations';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  state: AppState;
  addProtocol: (p: OvsynchProtocol) => void;
  updateProtocol: (id: string, p: Partial<OvsynchProtocol>) => void;
  deleteProtocol: (id: string) => void;
  updateAnimal?: (id: string, updates: any) => void;
}

export const ProtocolManagement: React.FC<Props> = ({ state, addProtocol, updateProtocol, deleteProtocol, updateAnimal }) => {
  const t = translations[state.language];
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [formState, setFormState] = useState<Partial<OvsynchProtocol>>({
    tagNumbers: '',
    startDate: new Date().toISOString().split('T')[0],
    startTime: '04:00 PM',
    day7Time: '04:00 PM',
    day9Time: '04:00 PM',
    day10Time: '08:00 AM'
  });

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Get animals with Protocol status
  const protocolAnimals = state.animals.filter(a => a.status === 'Protocol' && a.gender === 'Female');
  const protocolTags = protocolAnimals.map(a => a.tagNumber).join(', ');
  
  React.useEffect(() => {
    if (showForm && !editingId && !formState.tagNumbers && protocolTags) {
      setFormState(prev => ({ ...prev, tagNumbers: protocolTags }));
    }
  }, [showForm, editingId, protocolTags]);


  
  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  const calculateDate = (startDateStr: string, daysToAdd: number) => {
    if (!startDateStr) return '';
    const date = new Date(startDateStr);
    date.setDate(date.getDate() + daysToAdd);
    return date.toISOString().split('T')[0];
  };

  
  const calculateDay10Time = (pmTime: string) => {
    try {
      const match = pmTime.match(/(\d+):(\d+)\s*(PM|AM)/i);
      if (match) {
        let hours = parseInt(match[1]);
        const mins = match[2];
        const ampm = match[3].toUpperCase();
        
        if (ampm === 'PM' && hours < 12) hours += 12;
        if (ampm === 'AM' && hours === 12) hours = 0;
        
        let totalHours = hours + 16;
        totalHours = totalHours % 24;
        
        let newAmpm = totalHours >= 12 ? 'PM' : 'AM';
        let newHours = totalHours % 12;
        if (newHours === 0) newHours = 12;
        
        return `${newHours.toString().padStart(2, '0')}:${mins} ${newAmpm}`;
      }
    } catch(e) {}
    return '08:00 AM';
  };

  const handleStartTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value;
    setFormState({
      ...formState,
      startTime: time,
      day7Time: time,
      day9Time: time,
      day10Time: calculateDay10Time(time)
    });
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    setFormState({
      ...formState,
      startDate: newDate,
      day7Date: calculateDate(newDate, 7),
      day9Date: calculateDate(newDate, 9),
      day10Date: calculateDate(newDate, 10)
    });
  };

  
  const printProtocol = (p: OvsynchProtocol) => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text('Ovsynch Protocol Schedule', 14, 22);
    
    const numAnimals = (p.tagNumbers || '').split(',').filter(t => t.trim() !== '').length;
    const totalReceptal = numAnimals * 10; // 5ml on day 0 + 5ml on day 9
    const totalEstrumate = numAnimals * 4; // 4ml on day 7

    doc.setFontSize(12);
    doc.text(`Animal Tags: ${p.tagNumbers}`, 14, 32);
    doc.text(`Total Animals: ${numAnimals}`, 14, 40);
    doc.text(`Created On: ${formatDate(p.createdAt?.split('T')[0])}`, 14, 48);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Total Receptal Required: ${totalReceptal} ml`, 120, 32);
    doc.text(`Total Estrumate Required: ${totalEstrumate} ml`, 120, 40);
    doc.setTextColor(0);

    const tableData = [
      ['Day 0', formatDate(p.startDate), p.startTime, 'Receptal (5ml/animal)', ''],
      ['Day 7', formatDate(p.day7Date), p.day7Time, 'Estrumate (4ml/animal)', ''],
      ['Day 9', formatDate(p.day9Date), p.day9Time, 'Receptal (5ml/animal)', ''],
      ['Day 10', formatDate(p.day10Date), p.day10Time, 'A.I (Artificial Insemination)', '']
    ];

    autoTable(doc, {
      startY: 55,
      head: [['Day', 'Date', 'Time', 'Action / Hormone', 'Completed (✓)']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 11, cellPadding: 5 }
    });

    doc.save(`protocol_${p.tagNumbers.replace(/[^a-zA-Z0-9]/g, '_')}_${p.startDate}.pdf`);
  };

  const handleSubmit = (e: React.FormEvent, shouldPrint: boolean = false) => {
    e.preventDefault();
    if (!formState.startDate || !formState.tagNumbers) {
      alert(state.language === "ur" ? "براہ کرم ضروری معلومات درج کریں" : "Please fill in the required fields.");
      return;
    }

    const protocolData: OvsynchProtocol = {
      id: editingId || uuidv4(),
      tagNumbers: formState.tagNumbers || '',
      startDate: formState.startDate,
      startTime: formState.startTime || 'PM',
      day7Date: calculateDate(formState.startDate, 7),
      day7Time: formState.day7Time || 'PM',
      day9Date: calculateDate(formState.startDate, 9),
      day9Time: formState.day9Time || 'PM',
      day10Date: calculateDate(formState.startDate, 10),
      day10Time: formState.day10Time || 'AM',
      createdAt: new Date().toISOString()
    };

    const tagsArray = (formState.tagNumbers || '').split(',').map(t => t.trim()).filter(Boolean);
    if (updateAnimal) {
      tagsArray.forEach(tag => {
        const animal = state.animals.find(a => a.tagNumber === tag);
        if (animal && animal.status !== 'Protocol') {
          updateAnimal(animal.id, { status: 'Protocol' });
        }
      });
    }

    if (editingId) {
      updateProtocol(editingId, protocolData);
    } else {
      addProtocol(protocolData);
    }

    if (shouldPrint) {
      printProtocol(protocolData);
    }

    setShowForm(false);
    setEditingId(null);
    setFormState({
      tagNumbers: '',
      startDate: new Date().toISOString().split('T')[0],
      startTime: '04:00 PM',
      day7Time: '04:00 PM',
      day9Time: '04:00 PM',
      day10Time: '08:00 AM'
    });
  };

  const handleEdit = (p: OvsynchProtocol) => {
    setFormState(p);
    setEditingId(p.id);
    setShowForm(true);
  };

  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white dark:bg-[#112240] p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-[#233554]">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white-force">
            {state.language === 'ur' ? 'اوسنک پروٹوکول (Ovsynch)' : 'Ovsynch Protocol'}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {state.language === 'ur' ? 'جانوروں کا بریڈنگ پروٹوکول شیڈول کریں' : 'Manage synchronized breeding protocols'}
          </p>
        </div>
        <button 
          onClick={() => {
            setEditingId(null);
            setFormState({
              tagNumbers: '',
              startDate: new Date().toISOString().split('T')[0],
              startTime: '04:00 PM',
              day7Time: '04:00 PM',
              day9Time: '04:00 PM',
              day10Time: '08:00 AM'
            });
            setShowForm(!showForm);
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-medium flex items-center gap-2"
        >
          <span>{showForm ? 'Cancel' : '+ Add Protocol'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-[#112240] p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-[#233554] space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {state.language === 'ur' ? 'جانوروں کے ٹیگ نمبرز (کوما سے الگ کریں)' : 'Animal Tag Numbers (comma separated)'}
              </label>
              <input
                type="text"
                required
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-[#233554] dark:bg-[#0a192f] dark:text-white-force outline-none focus:ring-2 focus:ring-blue-500 transition"
                placeholder="e.g. 101, 102, 105"
                list="protocol-tags"
                value={formState.tagNumbers}
                onChange={e => setFormState({...formState, tagNumbers: e.target.value})}
              />
              <datalist id="protocol-tags">
                <option value={protocolTags} />
              </datalist>

            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {state.language === 'ur' ? 'شروع کرنے کی تاریخ (پہلا دن)' : 'Start Date (Day 0)'}
              </label>
              <input
                type="date"
                required
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-[#233554] dark:bg-[#0a192f] dark:text-white-force outline-none focus:ring-2 focus:ring-blue-500 transition"
                value={formState.startDate}
                onChange={handleDateChange}
              />
            </div>
          </div>

          <div className="border border-gray-200 dark:border-[#233554] rounded-xl overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-[#233554] text-gray-700 dark:text-gray-300">
                <tr>
                  <th className="p-3">Day</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Time</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#233554]">
                <tr className="text-black dark:text-white-force">
                  <td className="p-3 font-semibold">Day 0</td>
                  <td className="p-3">{formState.startDate || '-'}</td>
                  <td className="p-3">
                    <input type="text" className="w-24 p-1 rounded border border-gray-300 dark:border-gray-600 dark:bg-[#0a192f]" value={formState.startTime} onChange={handleStartTimeChange} placeholder="PM" />
                  </td>
                  <td className="p-3 text-blue-600 dark:text-blue-400 font-medium">Receptal (5ml)</td>
                </tr>
                <tr className="text-black dark:text-white-force">
                  <td className="p-3 font-semibold">Day 7</td>
                  <td className="p-3">{formState.startDate ? calculateDate(formState.startDate, 7) : '-'}</td>
                  <td className="p-3">
                    <input type="text" className="w-24 p-1 rounded border border-gray-300 dark:border-gray-600 dark:bg-[#0a192f]" value={formState.day7Time} onChange={e => setFormState({...formState, day7Time: e.target.value})} placeholder="PM" />
                  </td>
                  <td className="p-3 text-rose-600 dark:text-rose-400 font-medium">Estrumate (4ml)</td>
                </tr>
                <tr className="text-black dark:text-white-force">
                  <td className="p-3 font-semibold">Day 9</td>
                  <td className="p-3">{formState.startDate ? calculateDate(formState.startDate, 9) : '-'}</td>
                  <td className="p-3">
                    <input type="text" className="w-24 p-1 rounded border border-gray-300 dark:border-gray-600 dark:bg-[#0a192f]" value={formState.day9Time} onChange={e => setFormState({...formState, day9Time: e.target.value})} placeholder="PM" />
                  </td>
                  <td className="p-3 text-blue-600 dark:text-blue-400 font-medium">Receptal (5ml)</td>
                </tr>
                <tr className="text-black dark:text-white-force bg-amber-50 dark:bg-amber-900/10">
                  <td className="p-3 font-semibold">Day 10</td>
                  <td className="p-3">{formState.startDate ? calculateDate(formState.startDate, 10) : '-'}</td>
                  <td className="p-3">
                    <input type="text" className="w-24 p-1 rounded border border-gray-300 dark:border-gray-600 dark:bg-[#0a192f]" value={formState.day10Time} onChange={e => setFormState({...formState, day10Time: e.target.value})} placeholder="AM" />
                  </td>
                  <td className="p-3 text-amber-600 dark:text-amber-400 font-bold">A.I (Insemination)</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-4 gap-4">
            <button type="button" onClick={(e) => handleSubmit(e as any, true)} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-medium shadow-sm">
              {state.language === 'ur' ? 'محفوظ کریں اور پرنٹ کریں' : 'Save & Print PDF'}
            </button>
            <button type="button" onClick={(e) => handleSubmit(e as any, false)} className="px-6 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-medium shadow-sm">
              {editingId ? (state.language === 'ur' ? 'پروٹوکول اپ ڈیٹ کریں' : 'Update Protocol') : (state.language === 'ur' ? 'پروٹوکول محفوظ کریں' : 'Save Protocol')}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(state.protocols || []).slice().reverse().map(p => (
          <div key={p.id} className="bg-white dark:bg-[#112240] rounded-2xl shadow-sm border border-gray-100 dark:border-[#233554] overflow-hidden">
            <div className="p-4 bg-gray-50 dark:bg-[#233554]/50 border-b border-gray-100 dark:border-[#233554] flex justify-between items-start">
              <div>
                <h3 className="font-bold text-gray-800 dark:text-white-force text-lg">Tags: {p.tagNumbers}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Started: {formatDate(p.startDate)}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => printProtocol(p)} className="p-2 px-3 flex items-center gap-1 text-sm text-blue-600 bg-blue-50 hover:bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg transition" title="Print PDF">
                  🖨️ <span className="hidden sm:inline">{state.language === 'ur' ? 'پی ڈی ایف' : 'PDF'}</span>
                </button>
                <button onClick={() => handleEdit(p)} className="p-2 text-gray-600 hover:text-amber-600 hover:bg-amber-50 dark:text-gray-300 dark:hover:bg-amber-900/30 rounded-lg transition" title="Edit">
                  ✏️
                </button>
                <button onClick={() => setDeleteConfirmId(p.id)} className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 dark:text-gray-300 dark:hover:bg-red-900/30 rounded-lg transition" title="Delete">
                  🗑️
                </button>
              </div>
            </div>
            
            <div className="p-4">
              <div className="relative">
                <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gray-200 dark:bg-gray-700"></div>
                
                <div className="flex gap-4 mb-4 relative">
                  <div className="w-6 h-6 rounded-full bg-blue-100 border-2 border-blue-500 flex items-center justify-center z-10 shrink-0"></div>
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white-force">Day 0 ({formatDate(p.startDate)}) - {p.startTime}</p>
                    <p className="text-sm text-blue-600 dark:text-blue-400">Receptal (5ml)</p>
                  </div>
                </div>

                <div className="flex gap-4 mb-4 relative">
                  <div className="w-6 h-6 rounded-full bg-rose-100 border-2 border-rose-500 flex items-center justify-center z-10 shrink-0"></div>
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white-force">Day 7 ({formatDate(p.day7Date)}) - {p.day7Time}</p>
                    <p className="text-sm text-rose-600 dark:text-rose-400">Estrumate (4ml)</p>
                  </div>
                </div>

                <div className="flex gap-4 mb-4 relative">
                  <div className="w-6 h-6 rounded-full bg-blue-100 border-2 border-blue-500 flex items-center justify-center z-10 shrink-0"></div>
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white-force">Day 9 ({formatDate(p.day9Date)}) - {p.day9Time}</p>
                    <p className="text-sm text-blue-600 dark:text-blue-400">Receptal (5ml)</p>
                  </div>
                </div>

                <div className="flex gap-4 relative">
                  <div className="w-6 h-6 rounded-full bg-amber-100 border-2 border-amber-500 flex items-center justify-center z-10 shrink-0"></div>
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white-force">Day 10 ({formatDate(p.day10Date)}) - {p.day10Time}</p>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400">Artificial Insemination</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
        {(!state.protocols || state.protocols.length === 0) && (
          <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-[#112240] rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
            {state.language === 'ur' ? 'کوئی پروٹوکول موجود نہیں' : 'No protocols found. Create one to get started.'}
          </div>
        )}
      </div>

      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#112240] p-6 rounded-2xl shadow-xl max-w-sm w-full">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white-force mb-2">
              {state.language === 'ur' ? 'کیا آپ واقعی ڈیلیٹ کرنا چاہتے ہیں؟' : 'Are you sure you want to delete?'}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
              {state.language === 'ur' ? 'یہ عمل ناقابل واپسی ہے۔' : 'This action cannot be undone.'}
            </p>
            <div className="flex gap-4 justify-end">
              <button onClick={() => setDeleteConfirmId(null)} className="px-4 py-2 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition">
                {state.language === 'ur' ? 'منسوخ کریں' : 'Cancel'}
              </button>
              <button onClick={() => { deleteProtocol(deleteConfirmId); setDeleteConfirmId(null); }} className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 rounded-xl transition">
                {state.language === 'ur' ? 'ہاں، ڈیلیٹ کریں' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
