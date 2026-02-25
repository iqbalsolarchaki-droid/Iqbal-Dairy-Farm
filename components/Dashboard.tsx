
import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AppState } from '../types';
import { translations } from '../translations';
import { getFarmInsights } from '../services/gemini';
import { ConfirmModal } from './ConfirmModal';

export const Dashboard: React.FC<{ state: AppState, deleteAnimal: (id: string) => void }> = ({ state, deleteAnimal }) => {
  const t = translations[state.language];
  const [insights, setInsights] = useState<string>("Analyzing your farm data...");
  const [searchTag, setSearchTag] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    getFarmInsights(state).then(setInsights);
  }, [state.language, state.animals.length, state.milkLogs.length]);

  const totalAnimals = state.animals.filter(a => a.status !== 'Sold' && a.status !== 'Expire').length;
  const milkingAnimals = state.animals.filter(a => a.status !== 'Dry' && a.status !== 'Sold' && a.status !== 'Expire').length;
  const today = new Date().toISOString().split('T')[0];
  const todayMilk = state.milkLogs
    .filter(log => log.date === today)
    .reduce((sum, log) => sum + (log.morning + (log.afternoon || 0) + log.evening), 0);
  
  const monthlyMilkData = state.milkLogs.slice(-10).map(log => ({
    name: log.date.split('-').slice(1).join('/'),
    milk: log.morning + (log.afternoon || 0) + log.evening
  }));

  const statusCounts = {
    Milking: state.animals.filter(a => a.status === 'Milking').length,
    Dry: state.animals.filter(a => a.status === 'Dry').length,
    Heifer: state.animals.filter(a => a.status === 'Heifer').length,
    Insemination: state.animals.filter(a => a.status === 'Insemination').length,
    'Insemination + Milk': state.animals.filter(a => a.status === 'Insemination + Milking').length,
    Pregnant: state.animals.filter(a => a.status === 'Pregnant').length,
    'Pregnant + Milk': state.animals.filter(a => a.status === 'Pregnant + Milking').length,
    Abortion: state.animals.filter(a => a.status === 'Abortion').length,
    Protocol: state.animals.filter(a => a.status === 'Protocol').length,
    Sold: state.animals.filter(a => a.status === 'Sold').length,
    Expire: state.animals.filter(a => a.status === 'Expire').length,
  };

  const mainStats = [
    { label: t.totalAnimals, value: totalAnimals, color: 'blue' },
    { label: t.milkingAnimals, value: milkingAnimals, color: 'green' },
    { label: t.todayMilk, value: `${todayMilk.toFixed(1)} KG`, color: 'amber' },
    { label: t.monthlyIncome, value: `PKR ${(todayMilk * state.lastMilkRate * 30).toLocaleString()}`, color: 'emerald' },
  ];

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

      const calvingDate = animal.calvingDate ? new Date(animal.calvingDate) : null;
      const stopDate = animal.milkStopDate ? new Date(animal.milkStopDate) : new Date();
      let dom = 0;
      if (calvingDate) {
        const diffTime = Math.abs(stopDate.getTime() - calvingDate.getTime());
        dom = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      // Age Calculation
      const birthDate = new Date(animal.dob);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - birthDate.getTime());
      const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const years = Math.floor(totalDays / 365);
      const months = Math.floor((totalDays % 365) / 30);
      const days = totalDays % 30;
      const ageStr = `${years}y ${months}m ${days}d`;

      setSelectedAnimal({ ...animal, dom, totalLactationMilk, daily, monthly, yearly, ageStr });
    } else {
      setSelectedAnimal(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Stats */}
      <div className="flex justify-between items-center no-print">
        <h3 className="text-xl font-bold">Farm Overview</h3>
        <button 
          onClick={() => window.print()}
          className="px-4 py-2 bg-white dark:bg-gray-800 border border-amber-900 text-amber-900 rounded-xl font-bold hover:bg-amber-50 transition flex items-center gap-2"
        >
          🖨️ Print Dashboard
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {mainStats.map((stat, i) => (
          <div key={i} className={`p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700`}>
            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">{stat.label}</p>
            <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>

      {/* Animal Search & Performance */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <h3 className="text-lg font-bold mb-4">{t.animalSearch}</h3>
        <div className="flex gap-2 mb-6">
          <input 
            type="text" 
            placeholder={t.tagNumber}
            className="flex-1 p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 outline-none focus:ring-2 focus:ring-amber-900"
            value={searchTag}
            onChange={e => setSearchTag(e.target.value)}
          />
          <button 
            onClick={handleSearch}
            className="px-6 py-2.5 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition"
          >
            Search
          </button>
        </div>

        {selectedAnimal ? (
          <div id="printable-report" className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex justify-between items-center border-b pb-4 dark:border-gray-700">
              <div>
                <h4 className="text-2xl font-bold">Tag: {selectedAnimal.tagNumber}</h4>
                <p className="text-sm text-gray-500">{selectedAnimal.name} | {selectedAnimal.breed} | {selectedAnimal.status}</p>
                <div className="flex gap-4 mt-2 text-xs">
                   <span>{t.calvingDate}: <b>{selectedAnimal.calvingDate || 'N/A'}</b></span>
                   <span>{t.milkStopDate}: <b>{selectedAnimal.milkStopDate || 'Active'}</b></span>
                   <span className="text-amber-900 font-bold">{t.age}: {selectedAnimal.ageStr}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-amber-900">{selectedAnimal.totalLactationMilk.toFixed(1)} KG</div>
                <div className="text-[10px] uppercase font-bold text-gray-400">{t.totalLactationMilk}</div>
                <div className="text-sm font-bold text-amber-900">{selectedAnimal.dom} {t.daysInMilk}</div>
                <div className="flex gap-2 mt-2 no-print justify-end">
                  <button 
                    onClick={() => window.print()}
                    className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition"
                  >
                    🖨️ {t.printReport}
                  </button>
                  <button 
                    onClick={() => { if(deleteAnimal) setConfirmDeleteId(selectedAnimal.id); }}
                    className="px-4 py-2 border border-red-600 text-red-600 rounded-lg text-sm font-bold hover:bg-red-50 transition"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8">
              {/* Daily Table */}
              <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-100 dark:border-gray-600 overflow-hidden">
                <div className="p-4 border-b dark:border-gray-600 bg-gray-100/50 dark:bg-gray-800/50 flex justify-between items-center">
                  <h5 className="font-bold text-sm uppercase tracking-wider text-gray-600 dark:text-gray-400">{t.daily} (Last 7 Entries)</h5>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-100/50 dark:bg-gray-800/50 border-b dark:border-gray-600">
                      <tr>
                        <th className="p-3 font-semibold">Date</th>
                        <th className="p-3 font-semibold text-right">Total Milk (KG)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-gray-600">
                      {selectedAnimal.daily.map((d: any, i: number) => (
                        <tr key={i} className="hover:bg-white/50 dark:hover:bg-gray-800/50">
                          <td className="p-3 font-mono text-xs">{d.date}</td>
                          <td className="p-3 font-bold text-right text-amber-900">{d.total.toFixed(1)} KG</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Monthly Table */}
                <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-100 dark:border-gray-600 overflow-hidden">
                  <div className="p-4 border-b dark:border-gray-600 bg-gray-100/50 dark:bg-gray-800/50">
                    <h5 className="font-bold text-sm uppercase tracking-wider text-gray-600 dark:text-gray-400">{t.monthly}</h5>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-100/50 dark:bg-gray-800/50 border-b dark:border-gray-600">
                        <tr>
                          <th className="p-3 font-semibold">Month</th>
                          <th className="p-3 font-semibold text-right">Total Milk (KG)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-gray-600">
                        {selectedAnimal.monthly.map((m: any, i: number) => (
                          <tr key={i} className="hover:bg-white/50 dark:hover:bg-gray-800/50">
                            <td className="p-3 font-mono text-xs">{m.month}</td>
                            <td className="p-3 font-bold text-right text-blue-600">{m.total.toFixed(1)} KG</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Yearly Table */}
                <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-100 dark:border-gray-600 overflow-hidden">
                  <div className="p-4 border-b dark:border-gray-600 bg-gray-100/50 dark:bg-gray-800/50">
                    <h5 className="font-bold text-sm uppercase tracking-wider text-gray-600 dark:text-gray-400">{t.yearly}</h5>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-100/50 dark:bg-gray-800/50 border-b dark:border-gray-600">
                        <tr>
                          <th className="p-3 font-semibold">Year</th>
                          <th className="p-3 font-semibold text-right">Total Milk (KG)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-gray-600">
                        {selectedAnimal.yearly.map((y: any, i: number) => (
                          <tr key={i} className="hover:bg-white/50 dark:hover:bg-gray-800/50">
                            <td className="p-3 font-mono text-xs">{y.year}</td>
                            <td className="p-3 font-bold text-right text-purple-600">{y.total.toFixed(1)} KG</td>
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
          <p className="text-center text-gray-500 italic py-4">{t.noData}</p>
        )}
      </div>

      {/* Status Breakdown */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <h3 className={`text-lg font-bold mb-4 ${state.language === 'ur' ? 'urdu-font text-xl' : ''}`}>Herd Breakdown</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 gap-3">
          {Object.entries(statusCounts).map(([status, count]) => (
            <div key={status} className="text-center p-2 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 flex flex-col justify-between min-h-[70px]">
              <p className={`text-gray-500 dark:text-gray-400 font-medium leading-tight ${state.language === 'ur' ? 'urdu-font text-[10px]' : 'text-[8px] uppercase tracking-wider'}`}>
                {status === 'Insemination + Milk' ? (t as any).statusInseminationMilking : 
                 status === 'Pregnant + Milk' ? (t as any).statusPregnantMilking : 
                 (t as any)[`status${status}`] || status}
              </p>
              <p className="text-lg font-bold mt-1">{count}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <h3 className="text-lg font-bold mb-6">Production Overview (3 Sessions Total)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyMilkData}>
                <defs>
                  <linearGradient id="colorMilk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#78350f" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#78350f" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="milk" stroke="#78350f" fillOpacity={1} fill="url(#colorMilk)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insights */}
        <div className="bg-amber-50 dark:bg-amber-900/20 p-6 rounded-2xl border border-amber-100 dark:border-amber-800">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">💡</span>
            <h3 className="text-lg font-bold text-amber-800 dark:text-amber-300">{t.aiInsights}</h3>
          </div>
          <div className={`text-amber-700 dark:text-amber-400 leading-relaxed whitespace-pre-wrap ${state.language === 'ur' ? 'urdu-font text-lg' : 'text-sm'}`}>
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
            deleteAnimal(confirmDeleteId);
            setConfirmDeleteId(null);
            setSelectedAnimal(null);
          }
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};
