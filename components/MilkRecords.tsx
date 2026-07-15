
import React, { useState, useRef, useMemo } from 'react';
import { AppState, MilkLog } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { ExcelImport } from './ExcelImport';
import { formatDate, useLocalStorageState, useUnsavedChanges } from '../utils';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

export const MilkRecords: React.FC<{ 
  state: AppState, 
  addMilkLog: (l: MilkLog) => void,
  updateMilkLog: (id: string, l: Partial<MilkLog>) => void,
  deleteMilkLog: (id: string) => void,
  updateAnimal: (id: string, updates: any) => void,
  deleteAnimal: (id: string) => void
}> = ({ state, addMilkLog, updateMilkLog, deleteMilkLog, updateAnimal, deleteAnimal }) => {
  const t = translations[state.language];
  const [editingLogId, setEditingLogId] = useLocalStorageState<string | null>('milk_draft_editingLogId', null);
  const [animalId, setAnimalId] = useLocalStorageState('milk_draft_animalId', '');
  const [morning, setMorning] = useLocalStorageState('milk_draft_morning', '');
  const [afternoon, setAfternoon] = useLocalStorageState('milk_draft_afternoon', '');
  const [evening, setEvening] = useLocalStorageState('milk_draft_evening', '');
  const [rate, setRate] = useLocalStorageState('milk_draft_rate', state.lastMilkRate.toString());
  const [recordDate, setRecordDate] = useState(getLocalDateString().split('T')[0]);
  const animalSelectRef = useRef<HTMLSelectElement>(null);

  useUnsavedChanges(Boolean(animalId || morning || evening || afternoon));

  const [editingDatesId, setEditingDatesId] = useLocalStorageState<string | null>('milk_draft_editingDatesId', null);
  const [editCalving, setEditCalving] = useLocalStorageState('milk_draft_editCalving', '');
  const [editStop, setEditStop] = useLocalStorageState('milk_draft_editStop', '');

  const [showFullReport, setShowFullReport] = useLocalStorageState('milk_draft_showFullReport', false);
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(null);
  const [confirmDeleteAnimalId, setConfirmDeleteAnimalId] = useState<string | null>(null);
  const [confirmResetDatesId, setConfirmResetDatesId] = useState<string | null>(null);

  const [logTimeFilter, setLogTimeFilter] = useLocalStorageState('milk_draft_logTimeFilter', 'all');
  const [logSpecificDate, setLogSpecificDate] = useState(getLocalDateString().split('T')[0]);
  const [logSpecificMonth, setLogSpecificMonth] = useState(getLocalDateString().substring(0, 7));
  const [logAnimalFilter, setLogAnimalFilter] = useLocalStorageState('milk_draft_logAnimalFilter', 'all');
  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const [analysisDate, setAnalysisDate] = useState(getLocalDateString().split('T')[0]);
  const [frequencyPeriod, setFrequencyPeriod] = useLocalStorageState('milk_draft_frequencyPeriod', 'Daily');

  const milkingStatuses = ['Milking', 'Insemination + Milking', 'Pregnant + Milking', 'Abortion + Milking'];
  const milkingAnimals = state.animals.filter(a => milkingStatuses.includes(a.status));

  const milkAnalysisStats = useMemo(() => {
    const todayObj = new Date(analysisDate);
    const analysisMonth = analysisDate.slice(0, 7);
    const analysisYear = analysisDate.slice(0, 4);

    return milkingAnimals.map(a => {
      const logs = state.milkLogs.filter(l => l.animalId === a.id);
      const sortedLogs = [...logs].sort((x, y) => y.date.localeCompare(x.date));
      const recentLog = sortedLogs[0];
      const recentMilk = recentLog ? (recentLog.morning + (recentLog.afternoon || 0) + recentLog.evening) : 0;
      const todayLog = logs.find(l => l.date === analysisDate);
      const todayMilk = todayLog ? (todayLog.morning + (todayLog.afternoon || 0) + todayLog.evening) : 0;
      
      const lactationLogs = a.calvingDate ? logs.filter(l => l.date >= a.calvingDate && l.date <= analysisDate) : logs.filter(l => l.date <= analysisDate);
      const totalMilk = lactationLogs.reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);
      const lactationDays = new Set(lactationLogs.map(l => l.date)).size;
      const averageMilk = lactationDays > 0 ? totalMilk / lactationDays : 0;

      const monthlyLogs = logs.filter(l => l.date.startsWith(analysisMonth) && l.date <= analysisDate);
      const monthlyMilk = monthlyLogs.reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);
      const monthlyDays = new Set(monthlyLogs.map(l => l.date)).size;
      const avgMonthly = monthlyDays > 0 ? monthlyMilk / monthlyDays : 0;

      const yearlyLogs = logs.filter(l => l.date.startsWith(analysisYear) && l.date <= analysisDate);
      const yearlyMilk = yearlyLogs.reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);
      const yearlyDays = new Set(yearlyLogs.map(l => l.date)).size;
      const avgYearly = yearlyDays > 0 ? yearlyMilk / yearlyDays : 0;
      
      const currentProd = todayMilk > 0 ? todayMilk : recentMilk;

      let dim = 0;
      if (a.calvingDate) {
         const cd = new Date(a.calvingDate);
         dim = Math.floor((todayObj.getTime() - cd.getTime()) / (1000 * 60 * 60 * 24));
      }

      let pregDays = 0;
      let inseminationDays = 0;
      const bRecords = state.breedingRecords.filter(b => b.animalId === a.id).sort((x, y) => {
         const dx = x.heatDate || x.aiDate || '';
         const dy = y.heatDate || y.aiDate || '';
         return dy.localeCompare(dx);
      });
      if (bRecords.length > 0 && a.status !== 'Milking') {
        const latestBr = bRecords[0];
        const brDateStr = latestBr.heatDate || latestBr.aiDate;
        if (brDateStr) {
           const brDate = new Date(brDateStr);
           const daysSinceBr = Math.floor((todayObj.getTime() - brDate.getTime()) / (1000 * 60 * 60 * 24));
           
           if (latestBr.status === 'Confirm' || a.status.includes('Pregnant')) {
                pregDays = daysSinceBr;
           } else if (latestBr.status === 'Pending' || a.status.includes('Insemination') || latestBr.status === 'Protocol' || latestBr.status === 'Success') {
                inseminationDays = daysSinceBr;
           }
        }
      }

      return {
        id: a.id,
        tag: a.tagNumber,
        name: a.name || 'Unknown',
        status: a.status,
        todayMilk,
        averageMilk,
        monthlyMilk,
        yearlyMilk,
        avgMonthly,
        avgYearly,
        currentProd,
        dim: dim > 0 ? dim : 0,
        pregDays: pregDays > 0 ? pregDays : 0,
        inseminationDays: inseminationDays > 0 ? inseminationDays : 0
      };
    }).sort((a, b) => b.currentProd - a.currentProd);
  }, [milkingAnimals, state.milkLogs, state.breedingRecords, analysisDate]);

  const highProducers = useMemo(() => milkAnalysisStats.filter(a => a.currentProd >= 15), [milkAnalysisStats]);
  const lowProducers = useMemo(() => milkAnalysisStats.filter(a => a.currentProd < 15 && a.currentProd > 0), [milkAnalysisStats]);
  
  const getGroupStats = (group: any[]) => {
    const sumToday = group.reduce((sum, a) => sum + a.todayMilk, 0);
    const sumMonth = group.reduce((sum, a) => sum + a.monthlyMilk, 0);
    const sumYear = group.reduce((sum, a) => sum + a.yearlyMilk, 0);
    const avgDailyProd = group.length > 0 ? sumToday / group.length : 0;
    const avgMoProd = group.length > 0 ? group.reduce((sum, a) => sum + a.avgMonthly, 0) / group.length : 0;
    const avgYrProd = group.length > 0 ? group.reduce((sum, a) => sum + a.avgYearly, 0) / group.length : 0;
    return { count: group.length, sumToday, sumMonth, sumYear, avgDailyProd, avgMoProd, avgYrProd };
  };

  const highStats = getGroupStats(highProducers);
  const lowStats = getGroupStats(lowProducers);

  const milkingFrequencyGroups = useMemo(() => {
    const groups = { threeTime: [] as string[], twoTime: [] as string[], oneTime: [] as string[] };
    
    const endDate = new Date(analysisDate);
    let startDate = new Date(analysisDate);
    if (frequencyPeriod === 'Weekly') {
      startDate.setDate(endDate.getDate() - 7);
    } else if (frequencyPeriod === 'Monthly') {
      startDate.setMonth(endDate.getMonth() - 1);
    }
    const startStr = startDate.toISOString().split('T')[0];
    const endStr = analysisDate;

    state.animals.filter(a => a.status.includes('Milking')).forEach(animal => {
      let animalLogs = state.milkLogs.filter(l => l.animalId === animal.id && l.date <= endStr);
      
      if (frequencyPeriod === 'Daily') {
         animalLogs = animalLogs.filter(l => l.date === endStr);
      } else {
         animalLogs = animalLogs.filter(l => l.date >= startStr && l.date <= endStr);
      }

      if (animalLogs.length > 0) {
        animalLogs.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const latestLog = animalLogs[0];
        let timesMilked = 0;
        if (latestLog.morning > 0) timesMilked++;
        if ((latestLog.afternoon || 0) > 0) timesMilked++;
        if (latestLog.evening > 0) timesMilked++;

        if (timesMilked === 3) groups.threeTime.push(animal.tagNumber);
        else if (timesMilked === 2) groups.twoTime.push(animal.tagNumber);
        else if (timesMilked === 1) groups.oneTime.push(animal.tagNumber);
      }
    });
    return groups;
  }, [state.animals, state.milkLogs, analysisDate, frequencyPeriod]);

  const comparisonStats = useMemo(() => {
    const today = new Date(analysisDate);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const todayStr = analysisDate;
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const week1Start = new Date(today);
    week1Start.setDate(today.getDate() - 6);
    const week1StartStr = week1Start.toISOString().split('T')[0];

    const week2End = new Date(week1Start);
    week2End.setDate(week1Start.getDate() - 1);
    const week2EndStr = week2End.toISOString().split('T')[0];

    const week2Start = new Date(week2End);
    week2Start.setDate(week2End.getDate() - 6);
    const week2StartStr = week2Start.toISOString().split('T')[0];

    let todayTotal = 0;
    let yesterdayTotal = 0;
    let week1Total = 0;
    let week2Total = 0;

    const animalStats = milkingAnimals.map(a => {
      const logs = state.milkLogs.filter(l => l.animalId === a.id);
      
      const getMilk = (dateStr: string) => {
        const log = logs.find(l => l.date === dateStr);
        return log ? (log.morning + (log.afternoon || 0) + log.evening) : 0;
      };

      const getMilkRange = (start: string, end: string) => {
        return logs
          .filter(l => l.date >= start && l.date <= end)
          .reduce((sum, l) => sum + (l.morning + (l.afternoon || 0) + l.evening), 0);
      };

      const aToday = getMilk(todayStr);
      const aYesterday = getMilk(yesterdayStr);
      const aWeek1 = getMilkRange(week1StartStr, todayStr);
      const aWeek2 = getMilkRange(week2StartStr, week2EndStr);

      todayTotal += aToday;
      yesterdayTotal += aYesterday;
      week1Total += aWeek1;
      week2Total += aWeek2;

      return {
        id: a.id,
        tag: a.tagNumber,
        name: a.name || 'Unknown',
        today: aToday,
        yesterday: aYesterday,
        diffDay: aToday - aYesterday,
        week1: aWeek1,
        week2: aWeek2,
        diffWeek: aWeek1 - aWeek2
      };
    });

    return {
      todayStr, yesterdayStr, week1StartStr, week2StartStr, week2EndStr,
      todayTotal, yesterdayTotal, diffDay: todayTotal - yesterdayTotal,
      week1Total, week2Total, diffWeek: week1Total - week2Total,
      animalStats: animalStats.sort((a, b) => b.diffDay - a.diffDay)
    };
  }, [milkingAnimals, state.milkLogs, analysisDate]);

  const parseDateLocal = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-');
    return new Date(Number(y), Number(m) - 1, Number(d));
  };

  const calculateLactationStats = (animal: any) => {
    let dom = 0;
    if (animal.calvingDate) {
      const calvingDate = parseDateLocal(animal.calvingDate);
      const stopDate = animal.milkStopDate ? parseDateLocal(animal.milkStopDate) : new Date();
      stopDate.setHours(0, 0, 0, 0);
      const diffTime = stopDate.getTime() - calvingDate.getTime();
      dom = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      if (dom < 0) dom = 0;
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
    setRecordDate(log.date);
    setMorning(log.morning.toString());
    setAfternoon((log.afternoon || 0).toString());
    setEvening(log.evening.toString());
    setRate(log.ratePerKg.toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!animalId || !morning || !evening || !rate || !recordDate) return;

    const isDuplicate = state.milkLogs.some(log => log.animalId === animalId && log.date === recordDate && log.id !== editingLogId);
    if (isDuplicate) {
      alert("Error: A milk log for this animal already exists on this date.");
      return;
    }
    
    if (editingLogId) {
      updateMilkLog(editingLogId, {
        animalId,
        date: recordDate,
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
        date: recordDate,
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
    setAnalysisDate(recordDate);
    setLogSpecificDate(recordDate);
    
    setTimeout(() => {
      if (animalSelectRef.current) {
        animalSelectRef.current.focus();
      }
    }, 100);
  };

  const [searchTag, setSearchTag] = useState('');
  const [selectedAnimalReport, setSelectedAnimalReport] = useState<any>(null);

  const handleAnimalSearch = () => {
    const animal = state.animals.find(a => a.tagNumber === searchTag);
    if (animal) {
      const logs = state.milkLogs.filter(l => l.animalId === animal.id);
      
      // Calculate DOM
      const { dom } = calculateLactationStats(animal);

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

  const printReport = (reportType: string) => {
    if (reportType === 'animal-lactation-report' && selectedAnimalReport) {
      setPrintConfig({
        title: `Animal Lactation Report - ${selectedAnimalReport.name || selectedAnimalReport.tag}`,
        columns: [
          { header: t.date, field: 'date', format: (val) => formatDate(val) },
          { header: t.morning, field: 'morning', align: 'right' },
          { header: t.afternoon, field: 'afternoon', align: 'right' },
          { header: t.evening, field: 'evening', align: 'right' },
          { header: t.totalMilk, field: 'total', align: 'right', format: (_, row) => (row.morning + (row.afternoon || 0) + row.evening).toFixed(1) }
        ],
        data: selectedAnimalReport.logs,
        summary: [
          { label: 'Days in Milk (DOM)', value: selectedAnimalReport.dom },
          { label: 'Total Lactation Milk', value: selectedAnimalReport.totalLactationMilk.toFixed(1) }
        ]
      });
    } else if (reportType === 'full-herd-report') {
      const herdData = milkingAnimals.map(animal => {
        const logs = state.milkLogs.filter(l => l.animalId === animal.id);
        const dom = animal.calvingDate ? Math.floor((new Date().getTime() - new Date(animal.calvingDate).getTime()) / (1000 * 3600 * 24)) : 0;
        const totalLactationMilk = logs
          .filter(l => !animal.calvingDate || l.date >= animal.calvingDate)
          .reduce((sum, l) => sum + l.morning + (l.afternoon || 0) + l.evening, 0);
        return { ...animal, dom, totalLactationMilk };
      });
      setPrintConfig({
        title: t.fullHerdLactationReport,
        columns: [
          { header: t.tag, field: 'tagNumber' },
          { header: t.name, field: 'name' },
          { header: t.calvingDate, field: 'calvingDate', format: (val) => val ? formatDate(val) : '-' },
          { header: t.milkStopDate, field: 'milkStopDate', format: (val) => val ? formatDate(val) : 'Active' },
          { header: t.dom, field: 'dom', align: 'right' },
          { header: t.totalLactationMilk, field: 'totalLactationMilk', align: 'right', format: (val) => Number(val).toFixed(1) }
        ],
        data: herdData,
        summary: [
          { label: 'Total Milking Animals', value: herdData.length },
          { label: 'Total Herd Lactation Milk', value: herdData.reduce((sum, a) => sum + a.totalLactationMilk, 0).toFixed(1) }
        ]
      });
    }
  };

  const getFilteredLogs = () => {
    let filtered = [...state.milkLogs];

    if (logAnimalFilter !== 'all') {
      filtered = filtered.filter(log => log.animalId === logAnimalFilter);
    }

    const todayStr = getLocalDateString().split('T')[0];
    
    if (logTimeFilter === 'daily') {
      filtered = filtered.filter(log => log.date === todayStr);
    } else if (logTimeFilter === 'specific_date') {
      filtered = filtered.filter(log => log.date === logSpecificDate);
    } else if (logTimeFilter === 'specific_month') {
      filtered = filtered.filter(log => log.date.startsWith(logSpecificMonth));
    } else if (logTimeFilter === 'weekly') {
      const today = new Date();
      const lastWeek = new Date(today);
      lastWeek.setDate(today.getDate() - 7);
      const lastWeekStr = lastWeek.toISOString().split('T')[0];
      filtered = filtered.filter(log => log.date >= lastWeekStr && log.date <= todayStr);
    } else if (logTimeFilter === 'monthly') {
      const currentMonth = todayStr.substring(0, 7);
      filtered = filtered.filter(log => log.date.startsWith(currentMonth));
    } else if (logTimeFilter === 'yearly') {
      const currentYear = todayStr.substring(0, 4);
      filtered = filtered.filter(log => log.date.startsWith(currentYear));
    }

    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (logTimeFilter === 'all' && logAnimalFilter === 'all') {
      return filtered.slice(0, 50);
    }
    return filtered;
  };

  const filteredLogs = getFilteredLogs();
  const totalFilteredMilk = filteredLogs.reduce((sum, log) => sum + log.morning + (log.afternoon || 0) + log.evening, 0);
  const totalFilteredIncome = filteredLogs.reduce((sum, log) => sum + ((log.morning + (log.afternoon || 0) + log.evening) * log.ratePerKg), 0);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center no-print">
        <h2 className="text-2xl font-bold">Milk Records</h2>
        <ExcelImport type="milk" onImportMilkLogs={(logs) => logs.forEach(l => addMilkLog(l))} />
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Entry Form */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 h-fit text-black">
          <h3 className="text-xl font-bold mb-6 text-black">Enter Daily Log</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input 
                  type="date"
                  className="w-full p-2 rounded-lg border text-black   "
                  value={recordDate}
                  onChange={e => setRecordDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Select Animal</label>
                <select 
                  ref={animalSelectRef}
                  className="w-full p-2 rounded-lg border text-black   "
                  value={animalId}
                  onChange={e => setAnimalId(e.target.value)}
                  required
                >
                  <option value="">Choose...</option>
                  {milkingAnimals.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 truncate">{t.morning}</label>
                <input 
                  type="number" step="0.1" 
                  className="w-full p-2 rounded-lg border text-black   "
                  value={morning}
                  onChange={e => setMorning(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 truncate">{t.afternoon}</label>
                <input 
                  type="number" step="0.1" 
                  className="w-full p-2 rounded-lg border text-black   "
                  value={afternoon}
                  onChange={e => setAfternoon(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 truncate">{t.evening}</label>
                <input 
                  type="number" step="0.1" 
                  className="w-full p-2 rounded-lg border text-black   "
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
                className="w-full p-2 rounded-lg border text-black   "
                value={rate}
                onChange={e => setRate(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="w-full py-3 bg-amber-900 text-black rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
              Save Entry
            </button>
          </form>
        </div>

        {/* Recent History */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-xl font-bold">Recent Logs</h3>
              <div className="text-sm text-blue-300 font-medium mt-1">Current Rate: PKR {state.lastMilkRate} / KG</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <select 
                className="p-2 text-sm rounded-lg border   bg-blue-50  text-black dark:text-black"
                value={logTimeFilter}
                onChange={e => setLogTimeFilter(e.target.value)}
              >
                <option value="all">All Time</option>
                <option value="daily">Today (Daily)</option>
                <option value="specific_date">Specific Date</option>
                <option value="specific_month">Specific Month</option>
                <option value="weekly">This Week</option>
                <option value="monthly">This Month</option>
                <option value="yearly">This Year</option>
              </select>
              {logTimeFilter === 'specific_date' && (
                <input 
                  type="date" 
                  className="p-2 text-sm rounded-lg border text-black dark:text-black   bg-blue-50 "
                  value={logSpecificDate}
                  onChange={e => setLogSpecificDate(e.target.value)}
                />
              )}
              {logTimeFilter === 'specific_month' && (
                <input 
                  type="month" 
                  className="p-2 text-sm rounded-lg border text-black dark:text-black   bg-blue-50 "
                  value={logSpecificMonth}
                  onChange={e => setLogSpecificMonth(e.target.value)}
                />
              )}
              <select 
                className="p-2 text-sm rounded-lg border   bg-blue-50  text-black dark:text-black"
                value={logAnimalFilter}
                onChange={e => setLogAnimalFilter(e.target.value)}
              >
                <option value="all">All Herds</option>
                {state.animals.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden overflow-x-auto text-black">
            <table className="w-full text-left min-w-[700px]">
              <thead className="bg-gray-100 border-b border-gray-200 text-black">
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
                {filteredLogs.length > 0 ? filteredLogs.map(log => {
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
                    <tr key={log.id} className="hover:bg-gray-50 bg-white transition text-black">
                      <td className="p-4 text-xs font-mono text-black">{formatDate(log.date)}</td>
                      <td className="p-4 font-bold text-black">{animal?.name || 'Deleted'} ({animal?.tagNumber})</td>
                      <td className="p-4 text-sm font-medium text-black">{dim}</td>
                      <td className="p-4 text-sm text-black">{log.morning} / {log.afternoon || 0} / {log.evening}</td>
                      <td className="p-4 font-bold text-black">{total.toFixed(1)} KG</td>
                      <td className="p-4 text-sm font-semibold text-black">PKR {(total * log.ratePerKg).toLocaleString()}</td>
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
                }) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-black italic">No records found for the selected filters.</td>
                  </tr>
                )}
              </tbody>
              {filteredLogs.length > 0 && (
                <tfoot className="bg-[#0a192f]  border-t  font-bold">
                  <tr>
                    <td colSpan={4} className="p-4 text-right">Total for Selected Logs:</td>
                    <td className="p-4 text-amber-900">{totalFilteredMilk.toFixed(1)} KG</td>
                    <td className="p-4">PKR {totalFilteredIncome.toLocaleString()}</td>
                    <td className="p-4 no-print"></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>

      {/* Advanced Analysis */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 no-print mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b pb-4">
          <h2 className="text-xl font-bold text-gray-800">Advanced Milk Analysis</h2>
          <div className="flex items-center gap-2">
            <label className="text-sm font-bold text-gray-600">Analysis Date:</label>
            <input 
              type="date" 
              value={analysisDate} 
              onChange={e => setAnalysisDate(e.target.value)} 
              className="p-2 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none text-black transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* High Producers */}
          <div className="bg-emerald-50 p-5 rounded-xl shadow-sm border border-emerald-200 text-black">
            <h3 className="text-lg font-bold mb-4 text-emerald-900 border-b border-emerald-200 pb-2">HIGH PRODUCERS (15+ LITERS)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="bg-white p-3 rounded-lg shadow-sm border border-emerald-100 flex flex-col justify-center">
                <p className="text-[10px] text-emerald-600 font-bold uppercase mb-1">Total Animals</p>
                <p className="text-xl font-black text-emerald-900">{highStats.count}</p>
              </div>
              <div className="bg-white p-3 rounded-lg shadow-sm border border-emerald-100 flex flex-col justify-center">
                <p className="text-[10px] text-emerald-600 font-bold uppercase mb-1">Average Prod</p>
                <p className="text-xl font-black text-emerald-900" title="Daily Avg">{highStats.avgDailyProd.toFixed(1)} L</p>
                <p className="text-[9px] text-emerald-600 font-bold mt-1">Mo: {highStats.avgMoProd.toFixed(1)}L | Yr: {highStats.avgYrProd.toFixed(1)}L</p>
              </div>
              <div className="bg-white p-3 rounded-lg shadow-sm border border-emerald-100 flex flex-col justify-center">
                <p className="text-[10px] text-emerald-600 font-bold uppercase mb-1">Daily Milk (Total)</p>
                <p className="text-xl font-black text-emerald-900">
                  {highStats.sumToday.toFixed(1)} L
                  <span className="text-xs font-bold ml-1 text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full">(Avg: {highStats.avgDailyProd.toFixed(1)}L)</span>
                </p>
              </div>
              <div className="bg-white p-3 rounded-lg shadow-sm border border-emerald-100 flex flex-col justify-center">
                <p className="text-[10px] text-emerald-600 font-bold uppercase mb-1">Month Milk (Total)</p>
                <p className="text-xl font-black text-emerald-900">{highStats.sumMonth.toFixed(1)} L</p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-emerald-200">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-emerald-800 text-white">
                  <tr>
                    <th className="p-2 font-bold rounded-tl-lg">Tag</th>
                    <th className="p-2 font-bold">Animal</th>
                    <th className="p-2 font-bold">Daily L</th>
                    <th className="p-2 font-bold hidden sm:table-cell">Mo/Yr Avg</th>
                    <th className="p-2 font-bold">DIM</th>
                    <th className="p-2 font-bold">Preg/Ins</th>
                    <th className="p-2 font-bold rounded-tr-lg">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-emerald-100">
                  {highProducers.map(a => (
                    <tr key={a.id} className="hover:bg-emerald-50/50">
                      <td className="p-2 font-bold text-gray-800">{a.tag}</td>
                      <td className="p-2 text-gray-700">{a.name}</td>
                      <td className="p-2 font-bold text-emerald-700">{a.todayMilk.toFixed(1)}</td>
                      <td className="p-2 font-medium text-gray-500 hidden sm:table-cell text-[10px] space-y-0.5">
                        <div>Mo: <span className="text-gray-800">{a.avgMonthly.toFixed(1)}L</span></div>
                        <div>Yr: <span className="text-gray-800">{a.avgYearly.toFixed(1)}L</span></div>
                      </td>
                      <td className="p-2 font-medium text-gray-600">{a.dim > 0 ? `${a.dim} d` : '-'}</td>
                      <td className="p-2 font-medium text-gray-600">
                        {a.pregDays > 0 ? <span className="text-purple-600 bg-purple-100 px-1 rounded">{a.pregDays} d (P)</span> : 
                         a.inseminationDays > 0 ? <span className="text-amber-600 bg-amber-100 px-1 rounded">{a.inseminationDays} d (I)</span> : '-'}
                      </td>
                      <td className="p-2 text-[10px] truncate max-w-[120px]">{a.status}</td>
                    </tr>
                  ))}
                  {highProducers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-gray-500 italic rounded-b-lg">No high producers found for this date.</td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-emerald-100 font-bold text-emerald-900 border-t-2 border-emerald-300">
                  <tr>
                    <td colSpan={2} className="p-2 text-right">Total:</td>
                    <td className="p-2">
                      {highStats.sumToday.toFixed(1)} L
                      <span className="text-xs font-medium ml-1 bg-emerald-200/50 px-1 rounded">(Avg: {highStats.avgDailyProd.toFixed(1)} L)</span>
                    </td>
                    <td colSpan={4} className="p-2"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Low Producers */}
          <div className="bg-rose-50 p-5 rounded-xl shadow-sm border border-rose-200 text-black">
            <h3 className="text-lg font-bold mb-4 text-rose-900 border-b border-rose-200 pb-2">LOW PRODUCERS (&lt;15 LITERS)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="bg-white p-3 rounded-lg shadow-sm border border-rose-100 flex flex-col justify-center">
                <p className="text-[10px] text-rose-600 font-bold uppercase mb-1">Total Animals</p>
                <p className="text-xl font-black text-rose-900">{lowStats.count}</p>
              </div>
              <div className="bg-white p-3 rounded-lg shadow-sm border border-rose-100 flex flex-col justify-center">
                <p className="text-[10px] text-rose-600 font-bold uppercase mb-1">Average Prod</p>
                <p className="text-xl font-black text-rose-900" title="Daily Avg">{lowStats.avgDailyProd.toFixed(1)} L</p>
                <p className="text-[9px] text-rose-600 font-bold mt-1">Mo: {lowStats.avgMoProd.toFixed(1)}L | Yr: {lowStats.avgYrProd.toFixed(1)}L</p>
              </div>
              <div className="bg-white p-3 rounded-lg shadow-sm border border-rose-100 flex flex-col justify-center">
                <p className="text-[10px] text-rose-600 font-bold uppercase mb-1">Daily Milk (Total)</p>
                <p className="text-xl font-black text-rose-900">
                  {lowStats.sumToday.toFixed(1)} L
                  <span className="text-xs font-bold ml-1 text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded-full">(Avg: {lowStats.avgDailyProd.toFixed(1)}L)</span>
                </p>
              </div>
              <div className="bg-white p-3 rounded-lg shadow-sm border border-rose-100 flex flex-col justify-center">
                <p className="text-[10px] text-rose-600 font-bold uppercase mb-1">Month Milk (Total)</p>
                <p className="text-xl font-black text-rose-900">{lowStats.sumMonth.toFixed(1)} L</p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-rose-200">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-rose-800 text-white">
                  <tr>
                    <th className="p-2 font-bold rounded-tl-lg">Tag</th>
                    <th className="p-2 font-bold">Animal</th>
                    <th className="p-2 font-bold">Daily L</th>
                    <th className="p-2 font-bold hidden sm:table-cell">Mo/Yr Avg</th>
                    <th className="p-2 font-bold">DIM</th>
                    <th className="p-2 font-bold">Preg/Ins</th>
                    <th className="p-2 font-bold rounded-tr-lg">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-rose-100">
                  {lowProducers.map(a => (
                    <tr key={a.id} className="hover:bg-rose-50/50">
                      <td className="p-2 font-bold text-gray-800">{a.tag}</td>
                      <td className="p-2 text-gray-700">{a.name}</td>
                      <td className="p-2 font-bold text-rose-700">{a.todayMilk.toFixed(1)}</td>
                      <td className="p-2 font-medium text-gray-500 hidden sm:table-cell text-[10px] space-y-0.5">
                        <div>Mo: <span className="text-gray-800">{a.avgMonthly.toFixed(1)}L</span></div>
                        <div>Yr: <span className="text-gray-800">{a.avgYearly.toFixed(1)}L</span></div>
                      </td>
                      <td className="p-2 font-medium text-gray-600">{a.dim > 0 ? `${a.dim} d` : '-'}</td>
                      <td className="p-2 font-medium text-gray-600">
                        {a.pregDays > 0 ? <span className="text-purple-600 bg-purple-100 px-1 rounded">{a.pregDays} d (P)</span> : 
                         a.inseminationDays > 0 ? <span className="text-amber-600 bg-amber-100 px-1 rounded">{a.inseminationDays} d (I)</span> : '-'}
                      </td>
                      <td className="p-2 text-[10px] truncate max-w-[120px]">{a.status}</td>
                    </tr>
                  ))}
                  {lowProducers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-gray-500 italic rounded-b-lg">No low producers found for this date.</td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-rose-100 font-bold text-rose-900 border-t-2 border-rose-300">
                  <tr>
                    <td colSpan={2} className="p-2 text-right">Total:</td>
                    <td className="p-2">{lowStats.sumToday.toFixed(1)} L</td>
                    <td colSpan={4} className="p-2"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl shadow-sm text-center">
             <h3 className="text-xl font-bold text-blue-900 mb-2">Grand Total</h3>
             <div className="flex justify-center items-center gap-6">
                <div className="text-blue-800">
                  <span className="block text-xs uppercase font-bold mb-1">Total Animals</span>
                  <span className="text-2xl font-black">{highStats.count + lowStats.count}</span>
                </div>
                <div className="w-px h-10 bg-blue-200"></div>
                <div className="text-blue-800">
                  <span className="block text-xs uppercase font-bold mb-1">Total Milk Prod</span>
                  <div className="text-2xl font-black flex items-center justify-center gap-2">
                    {(highStats.sumToday + lowStats.sumToday).toFixed(1)} L
                    <span className="text-sm font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">(Avg: {((highStats.sumToday + lowStats.sumToday) / Math.max(1, highStats.count + lowStats.count)).toFixed(1)} L)</span>
                  </div>
                </div>
             </div>
          </div>
        </div>
      </div>
      
      {/* Milk Production Comparison */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 text-black mb-8 no-print">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b pb-4">
          <h2 className="text-xl font-bold text-gray-800">Production Comparison (Yield Trends)</h2>
          <div className="flex gap-4 items-center">
            <div className="text-sm bg-gray-100 p-2 rounded-lg">
              <span className="font-bold">Today vs Yesterday: </span>
              <span className={`font-black ${comparisonStats.diffDay > 0 ? 'text-green-600' : comparisonStats.diffDay < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                {comparisonStats.diffDay > 0 ? '+' : ''}{comparisonStats.diffDay.toFixed(1)} L
              </span>
            </div>
            <div className="text-sm bg-gray-100 p-2 rounded-lg">
              <span className="font-bold">This Week vs Last Week: </span>
              <span className={`font-black ${comparisonStats.diffWeek > 0 ? 'text-green-600' : comparisonStats.diffWeek < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                {comparisonStats.diffWeek > 0 ? '+' : ''}{comparisonStats.diffWeek.toFixed(1)} L
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-100 text-gray-800">
              <tr>
                <th className="p-3 font-bold">Tag</th>
                <th className="p-3 font-bold">Animal</th>
                <th className="p-3 font-bold text-right">Today ({comparisonStats.todayStr.slice(-5)})</th>
                <th className="p-3 font-bold text-right">Yesterday ({comparisonStats.yesterdayStr.slice(-5)})</th>
                <th className="p-3 font-bold text-right border-r border-gray-300">Daily Diff</th>
                <th className="p-3 font-bold text-right">This Wk ({comparisonStats.week1StartStr.slice(-5)} to {comparisonStats.todayStr.slice(-5)})</th>
                <th className="p-3 font-bold text-right">Last Wk ({comparisonStats.week2StartStr.slice(-5)} to {comparisonStats.week2EndStr.slice(-5)})</th>
                <th className="p-3 font-bold text-right">Weekly Diff</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {comparisonStats.animalStats.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="p-3 font-bold">{a.tag}</td>
                  <td className="p-3">{a.name}</td>
                  <td className="p-3 text-right font-medium">{a.today.toFixed(1)}</td>
                  <td className="p-3 text-right text-gray-500">{a.yesterday.toFixed(1)}</td>
                  <td className={`p-3 text-right font-bold border-r border-gray-200 ${a.diffDay > 0 ? 'text-green-600' : a.diffDay < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                    {a.diffDay > 0 ? '+' : ''}{a.diffDay.toFixed(1)}
                  </td>
                  <td className="p-3 text-right font-medium">{a.week1.toFixed(1)}</td>
                  <td className="p-3 text-right text-gray-500">{a.week2.toFixed(1)}</td>
                  <td className={`p-3 text-right font-bold ${a.diffWeek > 0 ? 'text-green-600' : a.diffWeek < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                    {a.diffWeek > 0 ? '+' : ''}{a.diffWeek.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-100 font-bold text-gray-900 border-t-2 border-gray-300">
              <tr>
                <td colSpan={2} className="p-3 text-right uppercase">Overall Total:</td>
                <td className="p-3 text-right">{comparisonStats.todayTotal.toFixed(1)}</td>
                <td className="p-3 text-right">{comparisonStats.yesterdayTotal.toFixed(1)}</td>
                <td className={`p-3 text-right border-r border-gray-300 ${comparisonStats.diffDay > 0 ? 'text-green-700' : comparisonStats.diffDay < 0 ? 'text-red-700' : ''}`}>
                  {comparisonStats.diffDay > 0 ? '+' : ''}{comparisonStats.diffDay.toFixed(1)}
                </td>
                <td className="p-3 text-right">{comparisonStats.week1Total.toFixed(1)}</td>
                <td className="p-3 text-right">{comparisonStats.week2Total.toFixed(1)}</td>
                <td className={`p-3 text-right ${comparisonStats.diffWeek > 0 ? 'text-green-700' : comparisonStats.diffWeek < 0 ? 'text-red-700' : ''}`}>
                  {comparisonStats.diffWeek > 0 ? '+' : ''}{comparisonStats.diffWeek.toFixed(1)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      
      {/* Milking Frequency Breakdown */}
      <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] text-white-force mb-8 no-print">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
          <h3 className={`text-lg font-bold text-white-force ${state.language === 'ur' ? 'urdu-font text-xl' : ''}`}>
            {state.language === 'ur' ? 'ملکنگ کی تفصیل' : 'Milking Frequency Breakdown'}
          </h3>
          <div className="flex items-center gap-2">
            <label className="text-sm font-bold text-gray-400">Period:</label>
            <select
              value={frequencyPeriod}
              onChange={(e) => setFrequencyPeriod(e.target.value as any)}
              className="px-3 py-2 bg-[#0a192f] border border-[#233554] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-white"
            >
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-xl text-center text-white-force">
            <h4 className="text-blue-400 font-medium mb-2">{state.language === 'ur' ? 'تین ٹائم ملکنگ' : 'Three Time Milking'}</h4>
            <p className="text-3xl font-bold text-yellow-400 mb-2">{milkingFrequencyGroups.threeTime.length}</p>
            {milkingFrequencyGroups.threeTime.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1">
                {milkingFrequencyGroups.threeTime.map(tag => (
                  <span key={tag} className="text-xs font-mono bg-blue-500/20 text-blue-200 px-1.5 py-0.5 rounded">{tag}</span>
                ))}
              </div>
            )}
          </div>
          <div className="bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl text-center text-white-force">
            <h4 className="text-indigo-400 font-medium mb-2">{state.language === 'ur' ? 'دو ٹائم ملکنگ' : 'Two Time Milking'}</h4>
            <p className="text-3xl font-bold text-yellow-400 mb-2">{milkingFrequencyGroups.twoTime.length}</p>
            {milkingFrequencyGroups.twoTime.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1">
                {milkingFrequencyGroups.twoTime.map(tag => (
                  <span key={tag} className="text-xs font-mono bg-indigo-500/20 text-indigo-200 px-1.5 py-0.5 rounded">{tag}</span>
                ))}
              </div>
            )}
          </div>
          <div className="bg-purple-500/10 border border-purple-500/30 p-4 rounded-xl text-center">
            <h4 className="text-purple-400 font-medium mb-2">{state.language === 'ur' ? 'ایک ٹائم ملکنگ' : 'One Time Milking'}</h4>
            <p className="text-3xl font-bold text-yellow-400 mb-2">{milkingFrequencyGroups.oneTime.length}</p>
            {milkingFrequencyGroups.oneTime.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1">
                {milkingFrequencyGroups.oneTime.map(tag => (
                  <span key={tag} className="text-xs font-mono bg-purple-500/20 text-purple-200 px-1.5 py-0.5 rounded">{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Lactation Report Search */}
      <div className="bg-blue-50  p-6 rounded-2xl shadow-sm border border-gray-100  text-black dark:text-black">
        <h3 className="text-xl font-bold mb-4">{t.lactationReport}</h3>
        <div className="flex gap-2 mb-6 no-print">
          <input 
            type="text" 
            placeholder={t.tagNumber}
            className="flex-1 p-2.5 rounded-xl border border-blue-800/50 text-black    outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTag}
            onChange={e => setSearchTag(e.target.value)}
          />
          <button 
            onClick={handleAnimalSearch}
            className="px-6 py-2.5 bg-blue-600 text-black rounded-xl font-bold hover:bg-blue-700 transition dark:text-black"
          >
            Generate Report
          </button>
        </div>

        {selectedAnimalReport ? (
          <div id="animal-lactation-report" className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex justify-between items-start border-b pb-6 ">
              <div>
                <h2 className="text-3xl font-black text-black text-black ">Tag: {selectedAnimalReport.tagNumber}</h2>
                <p className="text-black mt-1">{selectedAnimalReport.name} | {selectedAnimalReport.breed} | {selectedAnimalReport.status}</p>
                <div className="flex gap-4 mt-4 text-sm">
                  <div className="px-3 py-1 bg-[#1a365d]  rounded-full">
                    <span className="text-black">{t.calvingDate}:</span> <span className="font-bold">{selectedAnimalReport.calvingDate || 'N/A'}</span>
                  </div>
                  <div className="px-3 py-1 bg-gray-100  rounded-full">
                    <span className="text-black">{t.milkStopDate}:</span> <span className="font-bold">{selectedAnimalReport.milkStopDate || 'Active'}</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-black text-amber-900">{selectedAnimalReport.totalLactationMilk.toFixed(1)} KG</div>
                <div className="text-sm font-bold text-blue-300 uppercase tracking-widest">{t.totalLactationMilk}</div>
                <div className="mt-2 text-xl font-bold text-amber-900">{selectedAnimalReport.dom} {t.daysInMilk}</div>
                <button 
                  onClick={() => printReport('animal-lactation-report')}
                  className="mt-4 px-4 py-2 bg-[#0a192f] text-black dark:bg-[#112240] dark:text-black rounded-lg text-sm font-bold hover:opacity-80 transition no-print"
                >
                  🖨️ {t.printReport}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Monthly Breakdown */}
              <div className="bg-[#0a192f] /30 rounded-2xl border border-gray-100  overflow-hidden">
                <div className="p-4 bg-gray-100  font-bold text-sm uppercase tracking-wider">{t.monthly} Summary</div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b ">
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
              <div className="bg-[#0a192f] /30 rounded-2xl border border-gray-100  overflow-hidden">
                <div className="p-4 bg-gray-100  font-bold text-sm uppercase tracking-wider">{t.yearly} Summary</div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b ">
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
            <div className="bg-blue-50  rounded-2xl border border-gray-100  overflow-hidden text-black dark:text-black">
              <div className="p-4 bg-[#0a192f]  font-bold text-sm uppercase tracking-wider">Detailed History (Last 30 Entries)</div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b ">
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
                          <td className="p-3 font-mono text-xs">{formatDate(l.date)}</td>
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
          <p className="text-center text-black italic py-8">{t.noData}</p>
        )}
      </div>

      {/* Full Herd Lactation Report */}
      <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-gray-700 text-white-force">
        <div className="flex justify-between items-center mb-6 no-print">
          <h3 className="text-xl font-bold">{t.fullHerdLactationReport}</h3>
          <button 
            onClick={() => setShowFullReport(!showFullReport)}
            className="px-4 py-2 bg-blue-600 text-white-force rounded-xl font-bold hover:bg-blue-500 transition shadow-md"
          >
            {showFullReport ? 'Hide Report' : 'Show Report'}
          </button>
        </div>

        {showFullReport && (
          <div id="full-herd-report" className="animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-bold hidden print:block text-white-force">{t.fullHerdLactationReport}</h4>
              <button 
                onClick={() => printReport('full-herd-report')}
                className="px-4 py-2 border border-blue-600 bg-[#0a192f] text-white-force rounded-lg text-sm font-bold hover:bg-blue-900 transition no-print"
              >
                🖨️ {t.printReport}
              </button>
            </div>
            <div className="overflow-x-auto border border-gray-700 rounded-xl">
              <table className="w-full text-left text-sm text-white-force">
                <thead className="bg-[#0a192f] border-b border-gray-700 text-white-force">
                  <tr>
                    <th className="p-3 font-bold text-white-force">Tag #</th>
                    <th className="p-3 font-bold text-white-force">Name</th>
                    <th className="p-3 font-bold text-white-force">{t.calvingDate}</th>
                    <th className="p-3 font-bold text-white-force">{t.milkStopDate}</th>
                    <th className="p-3 font-bold text-center text-white-force">{t.daysInMilk}</th>
                    <th className="p-3 font-bold text-right text-white-force">{t.totalLactationMilk} (KG)</th>
                    <th className="p-3 font-bold no-print text-white-force">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {milkingAnimals.map(animal => {
                    const { dom, totalMilk } = calculateLactationStats(animal);
                    return (
                      <tr key={animal.id} className="hover:bg-[#0a192f] transition">
                        <td className="p-3 font-bold text-white-force">{animal.tagNumber}</td>
                        <td className="p-3 text-gray-300">{animal.name}</td>
                        <td className="p-3 text-xs font-mono text-gray-300">{animal.calvingDate || 'N/A'}</td>
                        <td className="p-3 text-xs font-mono text-gray-300">{animal.milkStopDate || 'Active'}</td>
                        <td className="p-3 text-center font-semibold text-white-force">{dom}</td>
                        <td className="p-3 text-right font-bold text-amber-400">{totalMilk.toFixed(1)}</td>
                        <td className="p-3 no-print">
                          <div className="flex gap-2">
                            <button 
                              onClick={() => startEditing(animal)}
                              className="text-blue-400 hover:text-blue-300"
                            >
                              ✏️
                            </button>
                            {(state.currentUser?.role === 'Admin' || state.currentUser?.role === 'Manager') && (
                              <button 
                                onClick={() => setConfirmDeleteAnimalId(animal.id)}
                                className="text-red-400 hover:text-red-300"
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
                  <tfoot className="bg-[#0a192f]  border-t  font-bold">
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
      <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-gray-700 text-white-force">
        <h3 className="text-xl font-bold mb-4">Lactation Overview (All Active)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {milkingAnimals.map(animal => {
            const { dom, totalMilk } = calculateLactationStats(animal);

            return (
              <div key={animal.id} className="p-4 rounded-xl bg-[#0a192f] border border-gray-700 text-white-force">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold">{animal.tagNumber}</h4>
                  <div className="flex gap-2">
                    <span className="text-xs text-gray-300">{animal.breed}</span>
                    {editingDatesId !== animal.id && (
                      <div className="flex gap-1">
                        <button 
                          onClick={() => startEditing(animal)}
                          className="text-[10px] bg-blue-600 text-white-force px-1.5 py-0.5 rounded hover:bg-blue-500 transition"
                        >
                          Edit
                        </button>
                        {(state.currentUser?.role === 'Admin' || state.currentUser?.role === 'Manager') && (
                          <button 
                            onClick={() => setConfirmDeleteAnimalId(animal.id)}
                            className="text-[10px] bg-red-900/50 text-red-300 px-1.5 py-0.5 rounded hover:bg-red-800 transition"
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
                      <label className="text-[10px] uppercase font-bold text-gray-300">{t.calvingDate}</label>
                      <input 
                        type="date" 
                        className="w-full p-1 text-xs rounded border text-black"
                        value={editCalving}
                        onChange={e => setEditCalving(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-300">{t.milkStopDate}</label>
                      <input 
                        type="date" 
                        className="w-full p-1 text-xs rounded border text-black"
                        value={editStop}
                        onChange={e => setEditStop(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button 
                        onClick={() => handleSaveDates(animal.id)}
                        className="flex-1 py-1 bg-green-600 text-white-force text-xs rounded font-bold"
                      >
                        Save
                      </button>
                      <button 
                        onClick={() => setEditingDatesId(null)}
                        className="flex-1 py-1 border-gray-600 bg-gray-800 text-white-force text-xs rounded font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                    <button 
                      onClick={() => setConfirmResetDatesId(animal.id)}
                      className="w-full py-1 mt-1 text-[10px] text-red-400 hover:text-red-300 hover:underline"
                    >
                      Delete/Reset Dates
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-sm text-gray-200">
                    <div>{t.daysInMilk}:</div>
                    <div className="font-semibold text-right text-white-force">{dom} Days</div>
                    <div>{t.totalLactationMilk}:</div>
                    <div className="font-bold text-amber-400 text-right">{totalMilk.toFixed(1)} KG</div>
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
            try {
              deleteMilkLog(confirmDeleteLogId);
              setConfirmDeleteLogId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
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
            try {
              deleteAnimal(confirmDeleteAnimalId);
              setConfirmDeleteAnimalId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteAnimalId(null)}
      />

      <ConfirmModal 
        isOpen={!!confirmResetDatesId}
        title="Reset Dates"
        message="Are you sure you want to reset the calving and milk stop dates for this animal?"
        onConfirm={() => {
          if (confirmResetDatesId) {
            updateAnimal(confirmResetDatesId, { calvingDate: '', milkStopDate: '' });
            setConfirmResetDatesId(null);
            setEditingDatesId(null);
            alert("Dates reset successfully");
          }
        }}
        onCancel={() => setConfirmResetDatesId(null)}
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
