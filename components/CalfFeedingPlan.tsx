import React, { useState, useMemo } from 'react';
import { ConfirmModal } from './ConfirmModal';
import { AppState, CalfFeedingScheduleEntry, CalfFeedingPlan } from '../types';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

interface Props {
  state: AppState;
  updateState: (newState: Partial<AppState>) => void;
}

const nrcDefaultSchedule: CalfFeedingScheduleEntry[] = [
  { id: '1', stage: 'Day 0', startDay: 0, endDay: 0, milkPerDay: 6, feedings: 2, instructions: '4L colostrum immediately after birth, additional 2L later' },
  { id: '2', stage: 'Day 1-3', startDay: 1, endDay: 3, milkPerDay: 6, feedings: 3, instructions: '5-6 liters milk' },
  { id: '3', stage: 'Day 4-7', startDay: 4, endDay: 7, milkPerDay: 5, feedings: 2, instructions: 'Start clean water' },
  { id: '4', stage: 'Day 8-15', startDay: 8, endDay: 15, milkPerDay: 5, feedings: 2, instructions: 'Start calf starter feed' },
  { id: '5', stage: 'Day 16-30', startDay: 16, endDay: 30, milkPerDay: 6, feedings: 2, instructions: 'Peak feeding stage' },
  { id: '6', stage: 'Day 31-45', startDay: 31, endDay: 45, milkPerDay: 6, feedings: 2, instructions: 'Growth stage' },
  { id: '7', stage: 'Day 46-60', startDay: 46, endDay: 60, milkPerDay: 5, feedings: 2, instructions: 'Increase starter intake' },
  { id: '8', stage: 'Day 61-75', startDay: 61, endDay: 75, milkPerDay: 4, feedings: 2, instructions: 'Begin milk reduction' },
  { id: '9', stage: 'Day 76-85', startDay: 76, endDay: 85, milkPerDay: 3, feedings: 1, instructions: 'Weaning transition stage' },
  { id: '10', stage: 'Day 86-90', startDay: 86, endDay: 90, milkPerDay: 2, feedings: 1, instructions: '1-2 liters milk then stop, complete weaning' }
];

export default function CalfFeedingPlanView({ state, updateState }: Props) {
  const [activeTab, setActiveTab] = useState<'create' | 'list'>('create');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  // Editor state
  const [planName, setPlanName] = useState('');
  const [planBirthDate, setPlanBirthDate] = useState<string>(getLocalDateString().split('T')[0]);
  const [schedule, setSchedule] = useState<CalfFeedingScheduleEntry[]>(nrcDefaultSchedule.map(s => ({ ...s })));
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');

  const [showPrintPlan, setShowPrintPlan] = useState<CalfFeedingPlan | null>(null);
  const [calfBirthDate, setCalfBirthDate] = useState<string>(getLocalDateString().split('T')[0]);
  const [printViewMode, setPrintViewMode] = useState<'summary' | 'daily'>('summary');

  const addDays = (dateStr: string, daysToAdd: number) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    date.setDate(date.getDate() + daysToAdd);
    return date.toLocaleDateString('en-GB'); 
  };

  const handleUpdateSchedule = (index: number, field: keyof CalfFeedingScheduleEntry, value: string | number) => {
    const newSchedule = [...schedule];
    newSchedule[index] = { ...newSchedule[index], [field]: value };
    setSchedule(newSchedule);
  };

  const calculateBreakdown = (sched: CalfFeedingScheduleEntry[]) => {
    let day0to30 = 0;
    let day31to60 = 0;
    let day61to90 = 0;

    sched.forEach(entry => {
      for (let day = entry.startDay; day <= entry.endDay; day++) {
        if (day <= 30) day0to30 += entry.milkPerDay;
        else if (day <= 60) day31to60 += entry.milkPerDay;
        else if (day <= 90) day61to90 += entry.milkPerDay;
      }
    });

    return {
      day0to30,
      day31to60,
      day61to90,
      total: day0to30 + day31to60 + day61to90
    };
  };

  const currentMilkStats = useMemo(() => calculateBreakdown(schedule), [schedule]);

  const handleReset = () => {
    setSchedule(nrcDefaultSchedule.map(s => ({ ...s })));
    setPlanName('');
    setPlanBirthDate(getLocalDateString().split('T')[0]);
    setNotes('');
    setEditingId(null);
  };

  const handleSave = () => {
    if (!planName.trim()) return alert("Please enter a plan name.");
    
    const newPlan: CalfFeedingPlan = {
      id: editingId || `cfp-${Date.now()}`,
      name: planName,
      calfBirthDate: planBirthDate,
      schedule: schedule.map(s => ({ ...s })),
      totalMilk: currentMilkStats.total,
      notes,
      createdAt: getLocalDateString()
    };

    if (editingId) {
      updateState({
        calfFeedingPlans: (state.calfFeedingPlans || []).map(p => p.id === editingId ? newPlan : p)
      });
    } else {
      updateState({
        calfFeedingPlans: [...(state.calfFeedingPlans || []), newPlan]
      });
    }

    handleReset();
    setActiveTab('list');
  };

  const handleEdit = (plan: CalfFeedingPlan) => {
    setEditingId(plan.id);
    setPlanName(plan.name);
    setPlanBirthDate(plan.calfBirthDate || getLocalDateString().split('T')[0]);
    setSchedule(plan.schedule.map(s => ({ ...s })));
    setNotes(plan.notes || '');
    setActiveTab('create');
  };

  const handleDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDelete = () => {
    if (confirmDeleteId) {
      updateState({
        calfFeedingPlans: state.calfFeedingPlans.filter(p => p.id !== confirmDeleteId)
      });
      setConfirmDeleteId(null);
    }
  };

  const downloadPDF = async (plan: CalfFeedingPlan) => {
    // Basic download stub using html2canvas/jspdf which is imported dynamically
    const element = document.getElementById('calf-printout');
    if (!element) return;
    const html2canvas = (await import('html2canvas')).default;
    const { jsPDF } = await import('jspdf');

    const originalOverflow = element.style.overflow;
    element.style.overflow = 'visible';

    const canvas = await html2canvas(element, { scale: 2 });
    element.style.overflow = originalOverflow;

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const ratio = canvas.width / canvas.height;
    
    let imgWidth = pdfWidth - 20;
    let imgHeight = imgWidth / ratio;
    
    if (imgHeight > pdfHeight - 20) {
      imgHeight = pdfHeight - 20;
      imgWidth = imgHeight * ratio;
    }

    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 10, 10, imgWidth, imgHeight);
    pdf.save(`${plan.name.replace(/\s+/g, '_')}_Calf_Plan.pdf`);
  };

  const filteredPlans = (state.calfFeedingPlans || []).filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex overflow-x-auto gap-2 mb-4 pb-2 border-b ">
        <button onClick={() => setActiveTab('create')} className={`px-4 py-2 font-bold whitespace-nowrap ${activeTab === 'create' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-white-force'}`}>Create / Edit Plan</button>
        <button onClick={() => setActiveTab('list')} className={`px-4 py-2 font-bold whitespace-nowrap ${activeTab === 'list' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-white-force'}`}>Saved Plans</button>
      </div>

      {activeTab === 'create' && (
        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <div className="mb-6 flex justify-between items-center">
            <h3 className="text-xl font-bold text-gray-900 ">NRC-Based Dairy Calf Milk Feeding Plan</h3>
            <button onClick={handleReset} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg text-sm font-bold hover:bg-gray-300">Reset Defaults</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-bold mb-1">Plan Name</label>
              <input type="text" value={planName} onChange={e => setPlanName(e.target.value)} placeholder="e.g., Winter Calf Plan 2024" className="w-full p-2 border rounded-lg  " />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">Calf Birth Date</label>
              <input type="date" value={planBirthDate} onChange={e => setPlanBirthDate(e.target.value)} className="w-full p-2 border rounded-lg  " />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">Notes</label>
              <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Additional instructions..." className="w-full p-2 border rounded-lg  " />
            </div>
          </div>

          <div className="overflow-x-auto mb-6">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0a192f] /50">
                  <th className="p-3 border-b  font-bold">Age / Stage</th>
                  <th className="p-3 border-b  font-bold">Days</th>
                  <th className="p-3 border-b  font-bold min-w-[140px]">Expected Dates</th>
                  <th className="p-3 border-b  font-bold">Milk / Day (Liters)</th>
                  <th className="p-3 border-b  font-bold">Feedings</th>
                  <th className="p-3 border-b  font-bold">Instructions & NRC Guidelines</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {schedule.map((entry, idx) => (
                  <tr key={entry.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700/20">
                    <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">{entry.stage}</td>
                    <td className="p-3 text-sm">{entry.startDay === entry.endDay ? `Day ${entry.startDay}` : `Days ${entry.startDay}-${entry.endDay}`}</td>
                    <td className="p-3 text-sm font-medium text-gray-700 ">
                      {entry.startDay === entry.endDay 
                        ? addDays(planBirthDate, entry.startDay) 
                        : `${addDays(planBirthDate, entry.startDay)} to ${addDays(planBirthDate, entry.endDay)}`}
                    </td>
                    <td className="p-3">
                      <input 
                        type="number" 
                        value={entry.milkPerDay} 
                        onChange={e => handleUpdateSchedule(idx, 'milkPerDay', Number(e.target.value))} 
                        className="w-20 p-1 border rounded text-center  " 
                        max={6}
                      />
                    </td>
                    <td className="p-3">
                      <input 
                        type="number" 
                        value={entry.feedings} 
                        onChange={e => handleUpdateSchedule(idx, 'feedings', Number(e.target.value))} 
                        className="w-16 p-1 border rounded text-center  " 
                      />
                    </td>
                    <td className="p-3">
                      <input 
                        type="text" 
                        value={entry.instructions} 
                        onChange={e => handleUpdateSchedule(idx, 'instructions', e.target.value)} 
                        className="w-full p-1 border rounded   text-sm" 
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 mb-6 flex flex-col items-center gap-4 text-white-force dark:text-white-force">
            <h4 className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-2 mb-2">
              <span className="text-xl">📊</span> Total Milk Consumption Summary
            </h4>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full text-center">
              <div className="p-3 bg-[#112240]  rounded-lg shadow-sm text-white-force dark:text-white-force">
                <p className="text-sm font-bold text-white-force mb-1">0-30 Days</p>
                <p className="text-xl font-bold text-blue-600">{currentMilkStats.day0to30.toFixed(1)} L</p>
              </div>
              <div className="p-3 bg-[#112240]  rounded-lg shadow-sm text-white-force dark:text-white-force">
                <p className="text-sm font-bold text-white-force mb-1">31-60 Days</p>
                <p className="text-xl font-bold text-blue-600">{currentMilkStats.day31to60.toFixed(1)} L</p>
              </div>
              <div className="p-3 bg-[#112240]  rounded-lg shadow-sm text-white-force dark:text-white-force">
                <p className="text-sm font-bold text-white-force mb-1">61-90 Days</p>
                <p className="text-xl font-bold text-blue-600">{currentMilkStats.day61to90.toFixed(1)} L</p>
              </div>
              <div className="p-3 bg-blue-600 rounded-lg shadow-sm text-white-force dark:text-white-force">
                <p className="text-sm font-bold text-blue-200 mb-1">Grand Total</p>
                <p className="text-2xl font-black">{currentMilkStats.total.toFixed(1)} L</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button onClick={handleSave} className="px-8 py-3 bg-blue-600 text-white-force font-bold rounded-xl shadow-lg hover:bg-blue-700 transition dark:text-white-force">
              {editingId ? 'Update Feed Plan' : 'Save Feed Plan'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'list' && (
        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
            <h3 className="text-xl font-bold">Saved Calf Feeding Plans</h3>
            <input 
              type="text" 
              placeholder="Search plans..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="p-2 border rounded-lg   w-full md:w-64"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPlans.map(plan => (
              <div key={plan.id} className="border border-gray-200  rounded-xl p-5 hover:shadow-md transition bg-[#0a192f] /50">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-lg text-amber-900 dark:text-amber-500">{plan.name}</h4>
                  <span className="bg-blue-100 text-white-force text-xs font-bold px-2 py-1 rounded dark:bg-blue-900/30 dark:text-white-force">
                    {plan.totalMilk.toFixed(1)} Liters
                  </span>
                </div>
                <p className="text-sm text-white-force mb-4 h-10 overflow-hidden text-ellipsis">{plan.notes || 'No notes added.'}</p>
                <div className="flex justify-between border-t border-gray-200  pt-4 mt-auto">
                  <button onClick={() => {
                    setShowPrintPlan(plan);
                    setCalfBirthDate(plan.calfBirthDate || getLocalDateString().split('T')[0]);
                  }} className="text-blue-600 font-bold hover:underline text-sm">View / Print</button>
                  <div className="flex gap-3">
                    <button onClick={() => handleEdit(plan)} className="text-amber-600 font-bold hover:underline text-sm">Edit</button>
                    <button onClick={() => handleDelete(plan.id)} className="text-red-600 font-bold hover:underline text-sm">Delete</button>
                  </div>
                </div>
              </div>
            ))}
            {filteredPlans.length === 0 && (
              <div className="col-span-full py-12 text-center text-white-force font-bold">
                No calf feeding plans found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Print View Modal */}
      {showPrintPlan && (
       <div className="fixed inset-0 bg-black/60 z-[9999] flex justify-center items-center p-4 overflow-y-auto print-preview-overlay">
          <div className="bg-[#112240] rounded-2xl max-w-4xl w-full text-white-force my-auto dark:text-white-force">
            <div className="flex justify-between items-center p-6 border-b border-gray-200 no-print">
              <h2 className="text-2xl font-bold">Calf Feeding Plan</h2>
              <div className="flex gap-2">
                <button onClick={() => downloadPDF(showPrintPlan)} className="px-4 py-2 bg-green-600 text-white-force rounded font-bold">Save PDF</button>
                <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white-force rounded font-bold dark:text-white-force">Print</button>
                <button onClick={() => setShowPrintPlan(null)} className="px-4 py-2 bg-gray-200 text-white-force rounded font-bold">Close</button>
              </div>
            </div>

            <div className="p-6 bg-[#0a192f] border-b border-gray-200 no-print flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-sm font-bold mb-1 text-gray-700">Calf Birth Date:</label>
                <input 
                  type="date" 
                  value={calfBirthDate} 
                  onChange={e => setCalfBirthDate(e.target.value)}
                  className="p-2 border border-gray-300 rounded-lg text-white-force bg-[#112240] dark:text-white-force"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1 text-gray-700">Print View Format:</label>
                <select 
                  value={printViewMode} 
                  onChange={e => setPrintViewMode(e.target.value as 'summary' | 'daily')}
                  className="p-2 border border-gray-300 rounded-lg text-white-force bg-[#112240] dark:text-white-force"
                >
                  <option value="summary">Stage Summary (Dates Added)</option>
                  <option value="daily">90-Day Daily Checklist</option>
                </select>
              </div>
            </div>

            <div id="calf-printout" className="p-8 print:p-0">
              <div className="text-center mb-8 border-b-2 border-amber-900 pb-6">
                <h1 className="text-3xl font-black text-amber-900 urdu-font mb-2">IQBAL DAIRY FARM LAYYAH</h1>
                <h2 className="text-2xl font-bold text-gray-800">NRC-Based Dairy Calf Milk Feeding Plan</h2>
                <div className="flex justify-center flex-wrap gap-6 mt-4 text-sm font-bold text-gray-600">
                  <p>Plan Name: <span className="text-white-force">{showPrintPlan.name}</span></p>
                  <p>Birth Date: <span className="text-white-force">{new Date(calfBirthDate).toLocaleDateString()}</span></p>
                  <p>Created: <span className="text-white-force">{new Date(showPrintPlan.createdAt).toLocaleDateString()}</span></p>
                  <p>Total Milk: <span className="text-blue-700">{showPrintPlan.totalMilk.toFixed(1)} Liters</span></p>
                </div>
              </div>

              {showPrintPlan.notes && (
                <div className="mb-6 bg-[#0a192f] p-4 rounded-lg border border-gray-200">
                  <h4 className="font-bold text-sm text-white-force uppercase">Notes</h4>
                  <p className="font-bold">{showPrintPlan.notes}</p>
                </div>
              )}

              {printViewMode === 'summary' ? (
                <table className="w-full text-left border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-amber-50">
                      <th className="p-3 border border-gray-300 font-bold text-amber-900">Age / Stage</th>
                      <th className="p-3 border border-gray-300 font-bold text-amber-900">Dates</th>
                      <th className="p-3 border border-gray-300 font-bold text-amber-900 text-center">Milk / Day (L)</th>
                      <th className="p-3 border border-gray-300 font-bold text-amber-900 text-center">Feedings</th>
                      <th className="p-3 border border-gray-300 font-bold text-amber-900">Instructions & NRC Guidelines</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-300">
                    {showPrintPlan.schedule.map(entry => (
                      <tr key={entry.id}>
                        <td className="p-3 border border-gray-300 font-bold text-amber-800">{entry.stage}</td>
                        <td className="p-3 border border-gray-300">
                          {entry.startDay === entry.endDay 
                            ? addDays(calfBirthDate, entry.startDay) 
                            : `${addDays(calfBirthDate, entry.startDay)} to ${addDays(calfBirthDate, entry.endDay)}`}
                          <div className="text-xs text-white-force font-normal mt-1">
                            {entry.startDay === entry.endDay ? `Day ${entry.startDay}` : `Days ${entry.startDay}-${entry.endDay}`}
                          </div>
                        </td>
                        <td className="p-3 border border-gray-300 text-center font-bold">{entry.milkPerDay} L</td>
                        <td className="p-3 border border-gray-300 text-center">{entry.feedings}</td>
                        <td className="p-3 border border-gray-300">{entry.instructions}</td>
                      </tr>
                    ))}
                    <tr className="bg-gray-100 font-bold">
                      <td colSpan={2} className="p-3 border border-gray-300 text-right">Total Milk Consumption (0-90 Days):</td>
                      <td colSpan={3} className="p-3 border border-gray-300 text-blue-700 text-xl">{showPrintPlan.totalMilk.toFixed(1)} Liters</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-amber-50">
                      <th className="p-2 border border-gray-300 font-bold text-amber-900 w-16">Day</th>
                      <th className="p-2 border border-gray-300 font-bold text-amber-900">Date</th>
                      <th className="p-2 border border-gray-300 font-bold text-amber-900 text-center">Milk (L)</th>
                      <th className="p-2 border border-gray-300 font-bold text-amber-900 text-center">Feedings</th>
                      <th className="p-2 border border-gray-300 font-bold text-amber-900 text-center">Done</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-300">
                    {Array.from({ length: 91 }).map((_, day) => {
                      const entry = showPrintPlan.schedule.find(e => day >= e.startDay && day <= e.endDay) || showPrintPlan.schedule[showPrintPlan.schedule.length - 1];
                      return (
                        <tr key={`day-${day}`} className={day % 7 === 0 ? 'bg-[#0a192f]' : ''}>
                          <td className="p-2 border border-gray-300 font-bold text-sm">Day {day}</td>
                          <td className="p-2 border border-gray-300 text-sm whitespace-nowrap">{addDays(calfBirthDate, day)}</td>
                          <td className="p-2 border border-gray-300 text-center font-bold text-sm">{entry ? entry.milkPerDay : 0} L</td>
                          <td className="p-2 border border-gray-300 text-center text-sm">{entry ? entry.feedings : 0} x</td>
                          <td className="p-2 border border-gray-300">
                            <div className="w-5 h-5 border-2 border-gray-400 rounded-sm mx-auto bg-[#112240] text-white-force dark:text-white-force"></div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              <div className="mt-8 border border-amber-200 bg-amber-50 rounded-lg p-5">
                <h3 className="font-bold text-amber-900 mb-3 text-lg">💡 NRC Recommendations Highlights</h3>
                <ul className="list-disc pl-5 space-y-2 text-amber-900/80 font-medium">
                  <li><strong>Colostrum:</strong> Very critical! First 4 liters must be fed within 1-2 hours of birth.</li>
                  <li><strong>Clean Water:</strong> Free choice clean water availability from Day 4 stimulates dry feed intake.</li>
                  <li><strong>Calf Starter:</strong> Introduce high-quality calf starter (18-20% CP) around Day 8 to start rumen development early.</li>
                  <li><strong>Weaning:</strong> Do not wean until calf is consistently consuming 1 to 1.5 KG of calf starter per day for 3 consecutive days.</li>
                  <li><strong>Temperature:</strong> Maintain milk feeding temperature between 38°C to 40°C consistently.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmDeleteId}
        title="Delete Feeding Plan"
        message="Are you sure you want to delete this plan?"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmDeleteId(null)}
        confirmText="Delete"
      />
    </div>
  );
}
