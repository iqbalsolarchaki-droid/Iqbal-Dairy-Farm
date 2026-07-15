
import React, { useState, useEffect, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AppState } from '../types';
import { translations } from '../translations';
import { getFarmInsights } from '../services/gemini';
import { ConfirmModal } from './ConfirmModal';
import { formatDate } from '../utils';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

const getStatusColor = (status: string) => {
  const s = status.toLowerCase();
  if (s === 'milking') return { bg: 'bg-blue-500/20', border: 'border-blue-500/30', text: 'text-blue-400', hover: 'hover:bg-blue-500/30', imgBorder: 'border-blue-500/50' };
  if (s === 'dry') return { bg: 'bg-orange-500/20', border: 'border-orange-500/30', text: 'text-orange-400', hover: 'hover:bg-orange-500/30', imgBorder: 'border-orange-500/50' };
  if (s === 'pregnant') return { bg: 'bg-purple-500/20', border: 'border-purple-500/30', text: 'text-purple-400', hover: 'hover:bg-purple-500/30', imgBorder: 'border-purple-500/50' };
  if (s === 'heifer') return { bg: 'bg-teal-500/20', border: 'border-teal-500/30', text: 'text-teal-400', hover: 'hover:bg-teal-500/30', imgBorder: 'border-teal-500/50' };
  if (s === 'calf') return { bg: 'bg-rose-500/20', border: 'border-rose-500/30', text: 'text-rose-400', hover: 'hover:bg-rose-500/30', imgBorder: 'border-rose-500/50' };
  if (s === 'sold') return { bg: 'bg-[#112240]0/20', border: 'border-gray-500/30', text: 'text-blue-300', hover: 'hover:bg-[#112240]0/30', imgBorder: 'border-gray-500/50' };
  if (s === 'dead' || s === 'expire') return { bg: 'bg-red-500/20', border: 'border-red-500/30', text: 'text-red-400', hover: 'hover:bg-red-500/30', imgBorder: 'border-red-500/50' };
  if (s === 'protocol') return { bg: 'bg-yellow-500/20', border: 'border-yellow-500/30', text: 'text-yellow-400', hover: 'hover:bg-yellow-500/30', imgBorder: 'border-yellow-500/50' };
  if (s === 'insemination + milking' || s === 'insemination + milk') return { bg: 'bg-indigo-500/20', border: 'border-indigo-500/30', text: 'text-indigo-400', hover: 'hover:bg-indigo-500/30', imgBorder: 'border-indigo-500/50' };
  if (s === 'pregnant + milking' || s === 'pregnant + milk') return { bg: 'bg-fuchsia-500/20', border: 'border-fuchsia-500/30', text: 'text-fuchsia-400', hover: 'hover:bg-fuchsia-500/30', imgBorder: 'border-fuchsia-500/50' };
  if (s === 'abortion + milking' || s === 'abortion + milk') return { bg: 'bg-red-500/20', border: 'border-red-500/30', text: 'text-red-400', hover: 'hover:bg-red-500/30', imgBorder: 'border-red-500/50' };
  return { bg: 'bg-slate-500/20', border: 'border-slate-500/30', text: 'text-slate-400', hover: 'hover:bg-slate-500/30', imgBorder: 'border-slate-500/50' };
};

export const Dashboard: React.FC<{ 
  state: AppState, 
  deleteAnimal: (id: string) => void,
  updateAccounts: (updates: Partial<{ cashBalance: number, bankBalance: number }>) => void,
  processDailyFeed: () => void,
  processMonthlyFeed: () => void,
  dismissNotification: (id: string) => void,
  dismissAllNotifications: (ids: string[]) => void
}> = ({ state, deleteAnimal, updateAccounts, processDailyFeed, processMonthlyFeed, dismissNotification, dismissAllNotifications }) => {
  const t = translations[state.language];
  const [insights, setInsights] = useState<string>("Analyzing your farm data...");
  const [searchTag, setSearchTag] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    getFarmInsights(state).then(setInsights);
  }, [state.language, state.animals.length, state.milkLogs.length]);

  const totalAnimals = state.animals.filter(a => a.status !== 'Sold' && a.status !== 'Expire').length;
  const milkingStatuses = ['Milking', 'Insemination + Milking', 'Pregnant + Milking', 'Abortion + Milking'];
  const milkingAnimals = state.animals.filter(a => milkingStatuses.includes(a.status)).length;
  const today = getLocalDateString().split('T')[0];
  const todayMilk = state.milkLogs
    .filter(log => log.date === today)
    .reduce((sum, log) => sum + (log.morning + (log.afternoon || 0) + log.evening), 0);
  
  const totalDailyConsumption = state.feedPlans.reduce((acc, plan) => {
    acc.wanda += Number(plan.wandaDaily) || 0;
    acc.silage += Number(plan.silageDaily) || 0;
    acc.bhosa += Number(plan.bhosaDaily) || 0;
    acc.mineral += Number(plan.mineralDaily) || 0;
    acc.buffer += Number(plan.bufferDaily) || 0;
    return acc;
  }, { wanda: 0, silage: 0, bhosa: 0, mineral: 0, buffer: 0 });

  const totalKgConsumption = totalDailyConsumption.wanda + 
                             totalDailyConsumption.silage + 
                             totalDailyConsumption.bhosa + 
                             (totalDailyConsumption.mineral / 1000) + 
                             (totalDailyConsumption.buffer / 1000);

  const monthlyMilkData = state.milkLogs.slice(-10).map(log => ({
    name: formatDate(log.date),
    milk: log.morning + (log.afternoon || 0) + log.evening
  }));

  const totalPregnant = state.breedingRecords.filter(r => r.status === 'Confirm').length;

  const statusCounts = {
    Milking: state.animals.filter(a => a.status === 'Milking').length,
    Dry: state.animals.filter(a => a.status === 'Dry').length,
    Heifer: state.animals.filter(a => a.status === 'Heifer').length,
    Insemination: state.animals.filter(a => a.status === 'Insemination').length,
    'Insemination + Milk': state.animals.filter(a => a.status === 'Insemination + Milking').length,
    Pregnant: state.animals.filter(a => a.status === 'Pregnant').length,
    'Pregnant + Milk': state.animals.filter(a => a.status === 'Pregnant + Milking').length,
    'Total Pregnant': totalPregnant,
    Abortion: state.animals.filter(a => a.status === 'Abortion').length,
    'Abortion + Milk': state.animals.filter(a => a.status === 'Abortion + Milking').length,
    Protocol: state.animals.filter(a => a.status === 'Protocol').length,
    Sold: state.animals.filter(a => a.status === 'Sold').length,
    Expire: state.animals.filter(a => a.status === 'Expire').length,
  };

  const latestBreedingStatus = new Map<string, any>();
  const sortedBreedingRecords = [...state.breedingRecords].sort((a,b) => new Date(a.heatDate).getTime() - new Date(b.heatDate).getTime());

  sortedBreedingRecords.forEach(r => {
    latestBreedingStatus.set(r.animalId, r);
  });

  const notifications = Array.from(latestBreedingStatus.values()).map(r => {
    if (!r.aiDate) return null;
    const ai = new Date(r.aiDate);
    const today = new Date();
    const diffTime = today.getTime() - ai.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    const animal = state.animals.find(a => a.id === r.animalId);
    if (!animal) return null;

    if (r.status === 'Pending' && diffDays >= 55) {
      return { id: r.id + '-ptest', type: 'P.Test', tag: animal.tagNumber, days: diffDays, msg: `P.Test due for Tag #${animal.tagNumber} (${diffDays} days since AI)`, color: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800' };
    }
    if (r.status === 'Confirm' && diffDays >= 210 && diffDays < 247) {
      return { id: r.id + '-milkstop', type: 'Milk Stop', tag: animal.tagNumber, days: diffDays, msg: `Milk Stop due for Tag #${animal.tagNumber} (${diffDays} days since AI)`, color: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800' };
    }
    if (r.status === 'Confirm' && diffDays >= 270) {
      return { id: r.id + '-calving', type: 'Calving Expected', tag: animal.tagNumber, days: diffDays, msg: `Calving expected for Tag #${animal.tagNumber} (${diffDays} days since AI)`, color: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800' };
    }
    if (r.status === 'Confirm' && diffDays >= 247 && diffDays < 270) {
      return { id: r.id + '-closeup', type: 'Close Up', tag: animal.tagNumber, days: diffDays, msg: `Move Tag #${animal.tagNumber} to Close Up section (${diffDays} days since AI)`, color: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800' };
    }
    return null;
  }).filter(n => n && !(state.dismissedNotifications || []).includes(n.id)) as any[];

  const latestHeiferWeights = new Map<string, any>();
  (state.heiferWeights || []).forEach(hw => {
    const existing = latestHeiferWeights.get(hw.animalId);
    if (!existing || new Date(hw.date) > new Date(existing.date)) {
      latestHeiferWeights.set(hw.animalId, hw);
    }
  });

  const heiferNotifications = Array.from(latestHeiferWeights.values())
    .filter(hw => hw.currentWeight >= 325)
    .map(hw => {
      const animal = state.animals.find(a => a.id === hw.animalId);
      if (!animal || animal.status !== 'Heifer') return null;
      return {
        id: `heifer-weight-${animal.id}`,
        type: 'Weight Target',
        tag: animal.tagNumber,
        days: 0,
        msg: `Heifer Tag #${animal.tagNumber} has reached ${hw.currentWeight} KG. Ready for breeding.`,
        color: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-900/20 dark:text-teal-300 dark:border-teal-800'
      };
    }).filter(n => n && !(state.dismissedNotifications || []).includes(n.id)) as any[];

  const protocolNotifications = (state.protocols || []).flatMap(p => {
    const alerts: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkDate = (dateStr: string, stepName: string, timeStr: string) => {
      if (!dateStr) return;
      const d = new Date(dateStr);
      d.setHours(0, 0, 0, 0);
      const diffTime = d.getTime() - today.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        alerts.push({
          id: `protocol-${p.id}-${stepName.replace(/\s+/g, '')}`,
          type: 'Ovsynch Protocol',
          tag: p.tagNumbers,
          days: diffDays,
          msg: `${stepName} for Tags: ${p.tagNumbers} tomorrow at ${timeStr}`,
          color: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800'
        });
      } else if (diffDays === 0) {
        alerts.push({
          id: `protocol-${p.id}-${stepName.replace(/\s+/g, '')}`,
          type: 'Ovsynch Protocol',
          tag: p.tagNumbers,
          days: diffDays,
          msg: `${stepName} for Tags: ${p.tagNumbers} today at ${timeStr}`,
          color: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800'
        });
      }
    };

    checkDate(p.startDate, 'Day 0 (Receptal 5ml)', p.startTime);
    checkDate(p.day7Date, 'Day 7 (Estrumate 4ml)', p.day7Time);
    checkDate(p.day9Date, 'Day 9 (Receptal 5ml)', p.day9Time);
    checkDate(p.day10Date, 'Day 10 (A.I)', p.day10Time);

    return alerts;
  }).filter(n => n && !(state.dismissedNotifications || []).includes(n.id));

  const allNotifications = [...notifications, ...heiferNotifications, ...protocolNotifications];

  let pendingSexed = 0, pendingNormal = 0;
  let confirmSexed = 0, confirmNormal = 0;
  let totalPendingPTest = 0;
  let firstTimerTags: string[] = [];
  let secondTimerTags: string[] = [];
  let thirdTimerTags: string[] = [];
  let fourthTimerTags: string[] = [];
  let sexedPregnantTags: string[] = [];
  let normalPregnantTags: string[] = [];

  latestBreedingStatus.forEach((r, animalId) => {
    // Check if animal still exists and is not dead/sold
    const animal = state.animals.find(a => a.id === animalId);
    if (!animal || animal.status === 'Sold' || animal.status === 'Dead') return;

    const notesStr = (r.notes || '').toLowerCase();
    const bullNameStr = (r.bullName || '').toLowerCase();
    const naabCodeStr = (r.naabCode || '').toLowerCase();
    const isSexed = notesStr.includes('sex') || bullNameStr.includes('sex') || naabCodeStr.includes('sex');
    const isFirstTimer = animal.lactationNumber === 0 || (animal.lactationNumber === 1 && (!animal.calvingDate || animal.calvingDate.trim() === '')) || animal.status === 'Heifer';

    if (r.status === 'Pending') {
      totalPendingPTest++;
      if (isSexed) pendingSexed++;
      else pendingNormal++;
    } else if (r.status === 'Confirm') {
      if (isSexed) {
        confirmSexed++;
        sexedPregnantTags.push(animal.tagNumber);
      } else {
        confirmNormal++;
        normalPregnantTags.push(animal.tagNumber);
      }
      
      if (isFirstTimer) {
        firstTimerTags.push(animal.tagNumber);
      } else {
        const lact = animal.lactationNumber || 1;
        if (lact === 1) secondTimerTags.push(animal.tagNumber);
        else if (lact === 2) thirdTimerTags.push(animal.tagNumber);
        else fourthTimerTags.push(animal.tagNumber);
      }
    }
  });

  const totalPendingBreeding = totalPendingPTest;

  const mainStats = [
    { label: t.totalAnimals, value: totalAnimals, color: 'bg-blue-600', icon: '🐃' },
    { label: t.milkingAnimals, value: milkingAnimals, color: 'bg-emerald-600', icon: '🥛' },
    { label: "Total Pregnant", value: totalPregnant, color: 'bg-purple-600', icon: '🐮' },
    { label: "Pending P.Test", value: totalPendingBreeding, color: 'bg-rose-600', icon: '🧪' },
    { label: t.todayMilk, value: `${todayMilk.toFixed(1)} KG`, color: 'bg-amber-500', icon: '💧' },
    { label: "Daily Feed Consumption", value: `${totalKgConsumption.toFixed(2)} KG`, color: 'bg-orange-500', icon: '🌾' },
    { label: t.monthlyIncome, value: `PKR ${(todayMilk * state.lastMilkRate * 30).toLocaleString()}`, color: 'bg-indigo-600', icon: '💰' },
  ];

  const farmDailyData = useMemo(() => {
    const map: any = {};
    state.milkLogs.forEach(l => {
      if(!map[l.date]) map[l.date] = 0;
      map[l.date] += l.morning + (l.afternoon || 0) + l.evening;
    });
    return Object.entries(map).map(([date, total]) => ({ date, total: total as number }))
      .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10); // Show last 10 days
  }, [state.milkLogs]);

  const farmMonthlyData = useMemo(() => {
    const map: any = {};
    state.milkLogs.forEach(l => {
      const month = l.date.substring(0, 7);
      if(!map[month]) map[month] = 0;
      map[month] += l.morning + (l.afternoon || 0) + l.evening;
    });
    return Object.entries(map).map(([month, total]) => ({ month, total: total as number }))
      .sort((a,b) => b.month.localeCompare(a.month))
      .slice(0, 12); // Show last 12 months
  }, [state.milkLogs]);

  const handleSearch = () => {
    const animal = state.animals.find(a => a.tagNumber === searchTag);
    if (animal) {
      const logs = state.milkLogs.filter(l => l.animalId === animal.id);
      
      // Daily (Last 7 days)
      const daily = logs.slice(-7).map(l => ({ date: l.date, total: l.morning + (l.afternoon || 0) + l.evening }));
      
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

      let dom = 0;
      if (animal.calvingDate) {
        const [y, m, d] = animal.calvingDate.split('-');
        const calvingDate = new Date(Number(y), Number(m) - 1, Number(d));
        
        let stopDate = new Date();
        if (animal.milkStopDate) {
          const [sy, sm, sd] = animal.milkStopDate.split('-');
          stopDate = new Date(Number(sy), Number(sm) - 1, Number(sd));
        }
        stopDate.setHours(0, 0, 0, 0);
        
        const diffTime = stopDate.getTime() - calvingDate.getTime();
        dom = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        if (dom < 0) dom = 0;
      }

      // Age Calculation
      const [by, bm, bd] = animal.dob.split('-');
      const birthDate = new Date(Number(by), Number(bm) - 1, Number(bd));
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const diffTime = now.getTime() - birthDate.getTime();
      const totalDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      const years = Math.floor(totalDays / 365);
      const months = Math.floor((totalDays % 365) / 30);
      const days = totalDays % 30;
      const ageStr = `${years}y ${months}m ${days}d`;

      setSelectedAnimal({ ...animal, dom, totalLactationMilk, daily, monthly, yearly, ageStr });
    } else {
      setSelectedAnimal(null);
    }
  };

  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const [isDownloading, setIsDownloading] = useState(false);

  const downloadDashboardPdf = async () => {
    setIsDownloading(true);
    try {
      const { jsPDF } = await import('jspdf');
      const html2canvas = (await import('html2canvas')).default;
      
      const element = document.getElementById('dashboard-main');
      if (!element) return;
      
      const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      let heightLeft = pdfHeight;
      let position = 0;
      const pageHeight = pdf.internal.pageSize.getHeight();

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`Farm_Dashboard_${getLocalDateString().split('T')[0]}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Error generating PDF');
    } finally {
      setIsDownloading(false);
    }
  };

  const showFarmDailyReport = () => {
    const farmDailyMap: any = {};
    state.milkLogs.forEach(l => {
      if(!farmDailyMap[l.date]) farmDailyMap[l.date] = 0;
      farmDailyMap[l.date] += l.morning + (l.afternoon || 0) + l.evening;
    });
    const data = Object.entries(farmDailyMap)
      .map(([date, total]) => ({ date, total: total as number }))
      .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
    setPrintConfig({
      title: 'Farm Daily Milk Report',
      columns: [
        { header: 'Date', field: 'date', format: (val) => formatDate(val) },
        { header: 'Total Milk (KG)', field: 'total', align: 'right', format: (val) => `${val.toFixed(1)} KG` }
      ],
      data: data,
      summary: [
        { label: 'Total Logs', value: data.length },
        { label: 'Total Farm Milk', value: `${data.reduce((sum, d) => sum + d.total, 0).toFixed(1)} KG` }
      ]
    });
  };

  const showFarmMonthlyReport = () => {
    const farmMonthlyMap: any = {};
    state.milkLogs.forEach(l => {
      const month = l.date.substring(0, 7);
      if(!farmMonthlyMap[month]) farmMonthlyMap[month] = 0;
      farmMonthlyMap[month] += l.morning + (l.afternoon || 0) + l.evening;
    });
    const data = Object.entries(farmMonthlyMap)
      .map(([month, total]) => ({ month, total: total as number }))
      .sort((a,b) => b.month.localeCompare(a.month));
      
    setPrintConfig({
      title: 'Farm Monthly Milk Report',
      columns: [
        { header: 'Month', field: 'month' },
        { header: 'Total Milk (KG)', field: 'total', align: 'right', format: (val) => `${val.toFixed(1)} KG` }
      ],
      data: data,
      summary: [
        { label: 'Total Months', value: data.length },
        { label: 'Total Farm Milk', value: `${data.reduce((sum, d) => sum + d.total, 0).toFixed(1)} KG` }
      ]
    });
  };

  const handlePrint = (reportType: string) => {
    if (reportType === 'dashboard-main') {
      window.print();
    } else if (reportType === 'animal-performance-report' && selectedAnimal) {
      setPrintConfig({
        title: `Animal Performance - ${selectedAnimal.tagNumber}`,
        columns: [
          { header: 'Date/Period', field: 'period' },
          { header: 'Total Milk (KG)', field: 'total', align: 'right', format: (val) => `${val.toFixed(1)} KG` }
        ],
        data: [
          ...selectedAnimal.daily.map((d: any) => ({ period: formatDate(d.date), total: d.total })),
          ...selectedAnimal.monthly.map((m: any) => ({ period: m.month, total: m.total })),
          ...selectedAnimal.yearly.map((y: any) => ({ period: y.year, total: y.total }))
        ],
        summary: [
          { label: 'Total Lactation Milk', value: `${selectedAnimal.totalLactationMilk.toFixed(1)} KG` },
          { label: 'Days in Milk', value: selectedAnimal.dom }
        ]
      });
    }
  };

  return (
    <div className="space-y-6 bg-transparent p-4 sm:p-6 rounded-3xl min-h-screen text-white-force" id="dashboard-main">
      {/* Main Stats */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <h3 className="text-2xl font-bold text-white-force">Farm Overview</h3>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={showFarmDailyReport}
            className="px-4 py-2 bg-amber-600 text-white-force rounded-xl font-bold hover:bg-amber-500 transition flex items-center gap-2 text-sm shadow-lg shadow-amber-900/20"
          >
            🌾 Daily Log
          </button>
          <button 
            onClick={showFarmMonthlyReport}
            className="px-4 py-2 bg-amber-700 text-white-force rounded-xl font-bold hover:bg-amber-600 transition flex items-center gap-2 text-sm shadow-lg shadow-amber-900/20"
          >
            📅 Monthly Log
          </button>
          <button 
            onClick={downloadDashboardPdf}
            disabled={isDownloading}
            className="px-4 py-2 bg-slate-800 border border-slate-600 text-white-force rounded-xl font-bold hover:bg-slate-700 transition flex items-center gap-2 text-sm disabled:opacity-50"
          >
            🖨️ {isDownloading ? 'Saving as PDF...' : 'Print PDF'}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {mainStats.map((stat, i) => (
          <div key={i} className={`${stat.color} p-6 rounded-2xl shadow-lg border border-white/10 text-white-force flex items-center justify-between transition-transform hover:scale-[1.02]`}>
            <div>
              <p className="text-white-force/80 text-sm font-medium uppercase tracking-wider">{stat.label}</p>
              <h3 className="text-3xl font-bold mt-1">{stat.value}</h3>
            </div>
            <div className="text-5xl opacity-80 drop-shadow-md">
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Notifications */}
      {allNotifications.length > 0 && (
        <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] no-print text-white-force">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2 text-white-force">
              <span className="text-xl">🔔</span> Action Required
            </h3>
            <button 
              onClick={() => dismissAllNotifications(allNotifications.map(n => n.id))}
              className="text-sm px-3 py-1.5 bg-[#233554] hover:bg-[#2a4066] text-white-force rounded-lg transition"
            >
              {state.language === 'ur' ? 'سب کو ختم کریں' : 'Dismiss All'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allNotifications.map(n => (
              <div key={n.id} className={`p-4 rounded-xl border ${n.color.replace('bg-', 'bg-opacity-20 bg-').replace('text-', 'text-opacity-90 text-')} bg-transparent flex flex-col gap-1 relative group`}>
                <button 
                  onClick={() => dismissNotification(n.id)}
                  className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full bg-[#112240]/10 hover:bg-[#112240]/20 transition opacity-0 group-hover:opacity-100 text-white-force"
                  title="Dismiss notification"
                >
                  ✕
                </button>
                <div className="flex justify-between items-center pr-6">
                  <span className="font-bold text-sm uppercase tracking-wide text-white-force">{n.type}</span>
                  <span className="font-mono text-xs font-bold bg-black/30 text-white-force px-2 py-1 rounded-md">Tag: {n.tag}</span>
                </div>
                <p className="text-sm mt-1 text-blue-100">{n.msg}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Animal Search & Performance */}
      <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] text-white-force">
        <h3 className="text-lg font-bold mb-4 text-white-force">{t.animalSearch}</h3>
        <div className="flex gap-2 mb-6">
          <input 
            type="text" 
            placeholder={t.tagNumber}
            className="flex-1 p-2.5 rounded-xl border border-blue-700/50 bg-[#112240] text-white-force outline-none focus:ring-2 focus:ring-amber-500 placeholder-blue-300 dark:text-white-force"
            value={searchTag}
            onChange={e => setSearchTag(e.target.value)}
          />
          <button 
            onClick={handleSearch}
            className="px-6 py-2.5 bg-amber-600 text-white-force rounded-xl font-bold hover:bg-amber-500 transition shadow-lg shadow-amber-900/20"
          >
            Search
          </button>
        </div>

        {selectedAnimal ? (
          <div id="animal-performance-report" className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex justify-between items-center border-b pb-4 border-[#233554]">
              <div>
                <h4 className="text-2xl font-bold text-white-force">Tag: {selectedAnimal.tagNumber}</h4>
                <p className="text-sm text-blue-200">{selectedAnimal.name} | {selectedAnimal.breed} | {selectedAnimal.status}</p>
                <div className="flex gap-4 mt-2 text-xs text-blue-100">
                   <span>{t.calvingDate}: <b className="text-white-force">{selectedAnimal.calvingDate || 'N/A'}</b></span>
                   <span>{t.milkStopDate}: <b className="text-white-force">{selectedAnimal.milkStopDate || 'Active'}</b></span>
                   <span className="text-amber-400 font-bold">{t.age}: {selectedAnimal.ageStr}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-amber-400">{selectedAnimal.totalLactationMilk.toFixed(1)} KG</div>
                <div className="text-[10px] uppercase font-bold text-blue-200">{t.totalLactationMilk}</div>
                <div className="text-sm font-bold text-amber-400">{selectedAnimal.dom} {t.daysInMilk}</div>
                <div className="flex gap-2 mt-2 no-print justify-end">
                  <button 
                    onClick={() => handlePrint('animal-performance-report')}
                    className="px-4 py-2 border border-blue-700/50 text-blue-100 rounded-lg text-sm font-bold hover:bg-[#1a365d] transition"
                  >
                    🖨️ {t.printReport}
                  </button>
                  <button 
                    onClick={() => { if(deleteAnimal) setConfirmDeleteId(selectedAnimal.id); }}
                    className="px-4 py-2 border border-red-500/50 text-red-400 rounded-lg text-sm font-bold hover:bg-red-500/10 transition"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8">
              {/* Daily Table */}
              <div className="bg-transparent rounded-xl border border-[#233554] overflow-hidden text-white-force">
                <div className="p-4 border-b border-[#233554] bg-[#112240]/50 flex justify-between items-center text-white-force">
                  <h5 className="font-bold text-sm uppercase tracking-wider text-blue-100">{t.daily} (Last 7 Entries)</h5>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-blue-100">
                    <thead className="bg-[#112240]/50 border-b border-[#233554] text-white-force">
                      <tr>
                        <th className="p-3 font-semibold text-white-force">Date</th>
                        <th className="p-3 font-semibold text-right text-white-force">Total Milk (KG)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-800/30">
                      {selectedAnimal.daily.map((d: any, i: number) => (
                        <tr key={i} className="hover:bg-[#112240]/50 transition-colors text-white-force">
                          <td className="p-3 font-mono text-xs">{formatDate(d.date)}</td>
                          <td className="p-3 font-bold text-right text-amber-400">{d.total.toFixed(1)} KG</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Monthly Table */}
                <div className="bg-transparent rounded-xl border border-[#233554] overflow-hidden text-white-force">
                  <div className="p-4 border-b border-[#233554] bg-[#112240]/50 text-white-force">
                    <h5 className="font-bold text-sm uppercase tracking-wider text-blue-100">{t.monthly}</h5>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-blue-100">
                      <thead className="bg-[#112240]/50 border-b border-[#233554] text-white-force">
                        <tr>
                          <th className="p-3 font-semibold text-white-force">Month</th>
                          <th className="p-3 font-semibold text-right text-white-force">Total Milk (KG)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-800/30">
                        {selectedAnimal.monthly.map((m: any, i: number) => (
                          <tr key={i} className="hover:bg-[#112240]/50 transition-colors text-white-force">
                            <td className="p-3 font-mono text-xs">{m.month}</td>
                            <td className="p-3 font-bold text-right text-blue-400">{m.total.toFixed(1)} KG</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Yearly Table */}
                <div className="bg-transparent rounded-xl border border-[#233554] overflow-hidden text-white-force">
                  <div className="p-4 border-b border-[#233554] bg-[#112240]/50 text-white-force">
                    <h5 className="font-bold text-sm uppercase tracking-wider text-blue-100">{t.yearly}</h5>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-blue-100">
                      <thead className="bg-[#112240]/50 border-b border-[#233554] text-white-force">
                        <tr>
                          <th className="p-3 font-semibold text-white-force">Year</th>
                          <th className="p-3 font-semibold text-right text-white-force">Total Milk (KG)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-800/30">
                        {selectedAnimal.yearly.map((y: any, i: number) => (
                          <tr key={i} className="hover:bg-[#112240]/50 transition-colors text-white-force">
                            <td className="p-3 font-mono text-xs">{y.year}</td>
                            <td className="p-3 font-bold text-right text-purple-400">{y.total.toFixed(1)} KG</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : searchTag && (
          <p className="text-center text-blue-300 italic py-4">{t.noData}</p>
        )}
      </div>

      {/* Status Breakdown */}
      <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] text-white-force">
        <h3 className={`text-lg font-bold mb-4 text-white-force ${state.language === 'ur' ? 'urdu-font text-xl' : ''}`}>Herd Breakdown</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3">
          {Object.entries(statusCounts).map(([status, count]) => {
            const colors = getStatusColor(status);
            return (
            <div key={status} className={`text-center p-2 rounded-xl ${colors.bg} border ${colors.border} flex flex-col items-center justify-between min-h-[100px] ${colors.hover} transition-colors`}>
              <div className={`w-12 h-12 bg-transparent rounded-full shadow-sm flex items-center justify-center mb-2 overflow-hidden border ${colors.imgBorder}`}>
                <img 
                  src={
                    status === 'Protocol' ? 'https://picsum.photos/seed/cow-protocol/100/100' :
                    status === 'Dry' ? 'https://picsum.photos/seed/big-cow/100/100' :
                    status === 'Sold' ? 'https://picsum.photos/seed/cow-sold/100/100' :
                    `https://picsum.photos/seed/cow-${status.replace(/\s/g, '')}/100/100`
                  } 
                  alt={status}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <p className={`${colors.text} font-medium leading-tight ${state.language === 'ur' ? 'urdu-font text-[10px]' : 'text-[8px] uppercase tracking-wider'}`}>
                {status === 'Insemination + Milk' ? (t as any).statusInseminationMilking : 
                 status === 'Pregnant + Milk' ? (t as any).statusPregnantMilking : 
                 status === 'Abortion + Milk' ? (t as any).statusAbortionMilking || 'Abortion + Milk' :
                 (t as any)[`status${status}`] || status}
              </p>
              <p className="text-lg font-bold mt-1 text-yellow-400">{count}</p>
            </div>
          )})}
        </div>
      </div>

      {/* Breeding Details (Semen Type) */}
      <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] text-white-force">
        <h3 className={`text-lg font-bold mb-4 text-white-force ${state.language === 'ur' ? 'urdu-font text-xl' : ''}`}>
          {state.language === 'ur' ? 'بریڈنگ کی تفصیل (سیمن)' : 'Breeding Details (Semen Type)'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
          <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl text-center">
            <h4 className="text-rose-400 font-bold mb-4 uppercase text-sm tracking-wider flex items-center justify-center gap-2">
              <span className="text-xl">🧪</span> {state.language === 'ur' ? 'زیر التوا' : 'Pending P.Test'}
            </h4>
            <div className="flex justify-around">
              <div>
                <p className="text-xs text-rose-300 font-medium mb-1 uppercase">Sexed</p>
                <p className="text-2xl font-bold text-white-force">{pendingSexed}</p>
              </div>
              <div className="w-px bg-rose-500/30 mx-2"></div>
              <div>
                <p className="text-xs text-rose-300 font-medium mb-1 uppercase">Normal</p>
                <p className="text-2xl font-bold text-white-force">{pendingNormal}</p>
              </div>
            </div>
          </div>
          <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-xl text-center">
            <h4 className="text-green-400 font-bold mb-4 uppercase text-sm tracking-wider flex items-center justify-center gap-2">
              <span className="text-xl">✔️</span> {state.language === 'ur' ? 'کنفرم پریگنینٹ' : 'Confirmed Pregnant'}
            </h4>
            <div className="flex flex-col md:flex-row justify-around gap-4">
              <div className="flex-1">
                <p className="text-xs text-green-300 font-medium mb-1 uppercase">Sexed</p>
                <p className="text-2xl font-bold text-white-force mb-2">{confirmSexed}</p>
                <div className="flex flex-wrap justify-center gap-1">
                  {sexedPregnantTags.map((t, i) => <span key={i} className="px-2 py-0.5 bg-green-500/20 text-green-200 text-xs rounded border border-green-500/30">#{t}</span>)}
                </div>
              </div>
              <div className="hidden md:block w-px bg-green-500/30 mx-2"></div>
              <div className="flex-1">
                <p className="text-xs text-green-300 font-medium mb-1 uppercase">Normal</p>
                <p className="text-2xl font-bold text-white-force mb-2">{confirmNormal}</p>
                <div className="flex flex-wrap justify-center gap-1">
                  {normalPregnantTags.map((t, i) => <span key={i} className="px-2 py-0.5 bg-green-500/20 text-green-200 text-xs rounded border border-green-500/30">#{t}</span>)}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {firstTimerTags.length > 0 && (
            <div className="bg-purple-500/10 border border-purple-500/30 p-4 rounded-xl text-center flex flex-col">
              <h4 className="text-purple-400 font-bold mb-3 uppercase text-sm tracking-wider flex items-center justify-center gap-2">
                <span className="text-xl">🌟</span> {state.language === 'ur' ? '1st ٹائمر' : '1st Timers'} - {firstTimerTags.length}
              </h4>
              <div className="flex flex-wrap justify-center gap-1 mt-auto">
                {firstTimerTags.map((tag, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-purple-500/20 text-purple-200 rounded text-xs font-bold border border-purple-500/30 shadow-sm">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
          {secondTimerTags.length > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/30 p-4 rounded-xl text-center flex flex-col">
              <h4 className="text-blue-400 font-bold mb-3 uppercase text-sm tracking-wider flex items-center justify-center gap-2">
                2nd Timers - {secondTimerTags.length}
              </h4>
              <div className="flex flex-wrap justify-center gap-1 mt-auto">
                {secondTimerTags.map((tag, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-blue-500/20 text-blue-200 rounded text-xs font-bold border border-blue-500/30 shadow-sm">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
          {thirdTimerTags.length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl text-center flex flex-col">
              <h4 className="text-amber-400 font-bold mb-3 uppercase text-sm tracking-wider flex items-center justify-center gap-2">
                3rd Timers - {thirdTimerTags.length}
              </h4>
              <div className="flex flex-wrap justify-center gap-1 mt-auto">
                {thirdTimerTags.map((tag, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-amber-500/20 text-amber-200 rounded text-xs font-bold border border-amber-500/30 shadow-sm">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
          {fourthTimerTags.length > 0 && (
            <div className="bg-teal-500/10 border border-teal-500/30 p-4 rounded-xl text-center flex flex-col">
              <h4 className="text-teal-400 font-bold mb-3 uppercase text-sm tracking-wider flex items-center justify-center gap-2">
                4th+ Timers - {fourthTimerTags.length}
              </h4>
              <div className="flex flex-wrap justify-center gap-1 mt-auto">
                {fourthTimerTags.map((tag, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-teal-500/20 text-teal-200 rounded text-xs font-bold border border-teal-500/30 shadow-sm">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] text-white-force">
          <h3 className="text-lg font-bold mb-4 text-white-force uppercase tracking-wider">{state.language === 'ur' ? 'یومیہ دودھ کی تفصل' : 'Farm Daily Milk Log'}</h3>
          <div className="overflow-x-auto max-h-64 custom-scrollbar">
            <table className="w-full text-left text-sm text-blue-100">
              <thead className="bg-[#112240] border-b border-[#233554] sticky top-0 text-white-force">
                <tr>
                  <th className="p-3 font-semibold text-white-force">Date</th>
                  <th className="p-3 font-semibold text-right text-white-force">Total Milk (KG)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-800/30">
                {farmDailyData.map((d: any, i: number) => (
                  <tr key={i} className="hover:bg-[#112240]/50 transition-colors text-white-force">
                    <td className="p-3 font-mono text-xs">{formatDate(d.date)}</td>
                    <td className="p-3 font-bold text-right text-amber-400">{d.total.toFixed(1)} KG</td>
                  </tr>
                ))}
                {farmDailyData.length === 0 && (
                  <tr><td colSpan={2} className="p-4 text-center text-blue-300">No data available</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] text-white-force">
          <h3 className="text-lg font-bold mb-4 text-white-force uppercase tracking-wider">{state.language === 'ur' ? 'ماہانہ دودھ کی تفصل' : 'Farm Monthly Milk Log'}</h3>
          <div className="overflow-x-auto max-h-64 custom-scrollbar">
            <table className="w-full text-left text-sm text-blue-100">
              <thead className="bg-[#112240] border-b border-[#233554] sticky top-0 text-white-force">
                <tr>
                  <th className="p-3 font-semibold text-white-force">Month</th>
                  <th className="p-3 font-semibold text-right text-white-force">Total Milk (KG)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-800/30">
                {farmMonthlyData.map((m: any, i: number) => (
                  <tr key={i} className="hover:bg-[#112240]/50 transition-colors text-white-force">
                    <td className="p-3 font-mono text-xs">{m.month}</td>
                    <td className="p-3 font-bold text-right text-blue-400">{m.total.toFixed(1)} KG</td>
                  </tr>
                ))}
                {farmMonthlyData.length === 0 && (
                  <tr><td colSpan={2} className="p-4 text-center text-blue-300">No data available</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-[#112240] p-6 rounded-2xl shadow-sm border border-[#233554] text-white-force">
          <h3 className="text-lg font-bold mb-6 text-white-force">Production Overview (3 Sessions Total)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyMilkData}>
                <defs>
                  <linearGradient id="colorMilk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                  itemStyle={{ color: '#fbbf24' }}
                />
                <Area type="monotone" dataKey="milk" stroke="#fbbf24" strokeWidth={2} fillOpacity={1} fill="url(#colorMilk)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insights */}
        <div className="bg-amber-900/20 p-6 rounded-2xl border border-amber-800/50">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">💡</span>
            <h3 className="text-lg font-bold text-amber-400">{t.aiInsights}</h3>
          </div>
          <div className={`text-amber-200/80 leading-relaxed whitespace-pre-wrap ${state.language === 'ur' ? 'urdu-font text-lg' : 'text-sm'}`}>
            {insights}
          </div>
        </div>
      </div>

      <ConfirmModal 
        isOpen={!!confirmDeleteId}
        title="Delete Animal"
        message="Are you sure you want to delete this animal? This will remove all their records."
        onConfirm={() => {
          if (confirmDeleteId && deleteAnimal) {
            try {
              deleteAnimal(confirmDeleteId);
              setConfirmDeleteId(null);
              setSelectedAnimal(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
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
