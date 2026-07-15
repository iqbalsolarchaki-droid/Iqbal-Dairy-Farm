
import React, { useState } from 'react';
import { AppState, FeedStock, FeedPlan, WandaFeedPlan, WandaAnimalGroup } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { formatDate, useLocalStorageState, useUnsavedChanges } from '../utils';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

export const FeedManagement: React.FC<{ 
  state: AppState, 
  addFeedStock: (s: FeedStock) => void,
  updateFeedStock: (id: string, updates: Partial<FeedStock>) => void,
  deleteFeedStock: (id: string) => void,
  addFeedPlan: (p: FeedPlan) => void,
  updateFeedPlan: (id: string, updates: Partial<FeedPlan>) => void,
  deleteFeedPlan: (id: string) => void,
  processDailyFeed: () => void,
  processMonthlyFeed: () => void,
  updateFeedCosts: (costs: Partial<{ wanda: number; silage: number; straw: number; gf: number }>) => void,
  updateWandaFeedPlan?: (id: string, updates: Partial<WandaFeedPlan>) => void,
  deleteWandaFeedPlan?: (id: string) => void,
  updateWandaAnimalGroup?: (id: string, updates: Partial<WandaAnimalGroup>) => void,
  deleteWandaAnimalGroup?: (id: string) => void
}> = ({ state, addFeedStock, updateFeedStock, deleteFeedStock, addFeedPlan, updateFeedPlan, deleteFeedPlan, processDailyFeed, processMonthlyFeed, updateFeedCosts, updateWandaFeedPlan, deleteWandaFeedPlan, updateWandaAnimalGroup, deleteWandaAnimalGroup }) => {
  const t = translations[state.language];
  const [view, setView] = useLocalStorageState<'stock' | 'plan' | 'summary'>('feed_draft_view', 'stock');
  const [summaryType, setSummaryType] = useLocalStorageState<'daily' | 'weekly' | 'monthly' | 'yearly'>('feed_draft_summaryType', 'daily');
  const [selectedDate, setSelectedDate] = useLocalStorageState('feed_draft_selectedDate', getLocalDateString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useLocalStorageState('feed_draft_selectedMonth', getLocalDateString().slice(0, 7));
  const [selectedYear, setSelectedYear] = useLocalStorageState('feed_draft_selectedYear', new Date().getFullYear().toString());
  const [planMonth, setPlanMonth] = useLocalStorageState('feed_draft_planMonth', getLocalDateString().slice(0, 7));

  // Stock Form State
  const [editingStockId, setEditingStockId] = useLocalStorageState<string | null>('feed_draft_editingStockId', null);
  const [stockName, setStockName] = useLocalStorageState('feed_draft_stockName', '');
  const [stockType, setStockType] = useLocalStorageState<'Silage' | 'Wanda' | 'Wheat straw' | 'Semen' | 'Other'>('feed_draft_stockType', 'Silage');
  const [stockQty, setStockQty] = useLocalStorageState('feed_draft_stockQty', '');
  const [stockPrice, setStockPrice] = useLocalStorageState('feed_draft_stockPrice', '');

  // Plan Form State
  const [editingPlanId, setEditingPlanId] = useLocalStorageState<string | null>('feed_draft_editingPlanId', null);
  const [planAnimalId, setPlanAnimalId] = useLocalStorageState('feed_draft_planAnimalId', '');
  const [wandaDaily, setWandaDaily] = useLocalStorageState('feed_draft_wandaDaily', '');
  const [wandaType, setWandaType] = useLocalStorageState('feed_draft_wandaType', '');
  const [wandaRate, setWandaRate] = useLocalStorageState('feed_draft_wandaRate', '');
  const [silageDaily, setSilageDaily] = useLocalStorageState('feed_draft_silageDaily', '');
  const [silageRate, setSilageRate] = useLocalStorageState('feed_draft_silageRate', '');
  const [bhosaDaily, setBhosaDaily] = useLocalStorageState('feed_draft_bhosaDaily', '');
  const [bhosaRate, setBhosaRate] = useLocalStorageState('feed_draft_bhosaRate', '');
  const [mineralDaily, setMineralDaily] = useLocalStorageState('feed_draft_mineralDaily', '');
  const [bufferDaily, setBufferDaily] = useLocalStorageState('feed_draft_bufferDaily', '');
  const [planSection, setPlanSection] = useLocalStorageState('feed_draft_planSection', '');
  const [planAllocated, setPlanAllocated] = useLocalStorageState('feed_draft_planAllocated', '');
  const [filterSection, setFilterSection] = useLocalStorageState('feed_draft_filterSection', '');

  const [confirmDeleteStockId, setConfirmDeleteStockId] = useState<string | null>(null);
  const [confirmDeletePlanId, setConfirmDeletePlanId] = useState<string | null>(null);

  useUnsavedChanges(Boolean(stockName || stockQty || stockPrice || wandaDaily || silageDaily || bhosaDaily));

  const estCostWanda = state.feedCosts?.wanda || 0;
  const estCostSilage = state.feedCosts?.silage || 0;
  const estCostStraw = state.feedCosts?.straw || 0;
  const estCostGf = state.feedCosts?.gf || 0;

  const setEstCostWanda = (val: number) => updateFeedCosts({ wanda: val });
  const setEstCostSilage = (val: number) => updateFeedCosts({ silage: val });
  const setEstCostStraw = (val: number) => updateFeedCosts({ straw: val });
  const setEstCostGf = (val: number) => updateFeedCosts({ gf: val });

  const handleStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockName || !stockQty) return;
    
    if (editingStockId) {
      updateFeedStock(editingStockId, {
        name: stockName,
        type: stockType,
        totalQuantity: Number(stockQty),
        unitPrice: Number(stockPrice) || 0,
        lastUpdated: getLocalDateString().split('T')[0],
      });
      setEditingStockId(null);
    } else {
      const stock: FeedStock = {
        id: Math.random().toString(36).substr(2, 9),
        name: stockName,
        type: stockType,
        totalQuantity: Number(stockQty),
        usedQuantity: 0,
        unitPrice: Number(stockPrice) || 0,
        lastUpdated: getLocalDateString().split('T')[0],
      };
      addFeedStock(stock);
    }
    setStockName('');
    setStockQty('');
    setStockPrice('');
  };

  const handlePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planAnimalId) return;
    
    if (editingPlanId) {
      updateFeedPlan(editingPlanId, {
        animalId: planAnimalId,
        wandaDaily: Number(wandaDaily) || 0,
        wandaType: wandaType,
        wandaRate: Number(wandaRate) || 0,
        wandaCost: (Number(wandaDaily) || 0) * (Number(wandaRate) || 0),
        silageDaily: Number(silageDaily) || 0,
        silageRate: Number(silageRate) || 0,
        silageCost: (Number(silageDaily) || 0) * (Number(silageRate) || 0),
        bhosaDaily: Number(bhosaDaily) || 0,
        bhosaRate: Number(bhosaRate) || 0,
        bhosaCost: (Number(bhosaDaily) || 0) * (Number(bhosaRate) || 0),
        totalCost: ((Number(wandaDaily) || 0) * (Number(wandaRate) || 0)) + ((Number(silageDaily) || 0) * (Number(silageRate) || 0)) + ((Number(bhosaDaily) || 0) * (Number(bhosaRate) || 0)),
        mineralDaily: Number(mineralDaily) || 0,
        bufferDaily: Number(bufferDaily) || 0,
        section: planSection,
        totalAllocated: Number(planAllocated) || 0,
      });
      setEditingPlanId(null);
    } else {
      const plan: FeedPlan = {
        id: Math.random().toString(36).substr(2, 9),
        animalId: planAnimalId,
        wandaDaily: Number(wandaDaily) || 0,
        wandaType: wandaType,
        wandaRate: Number(wandaRate) || 0,
        wandaCost: (Number(wandaDaily) || 0) * (Number(wandaRate) || 0),
        silageDaily: Number(silageDaily) || 0,
        silageRate: Number(silageRate) || 0,
        silageCost: (Number(silageDaily) || 0) * (Number(silageRate) || 0),
        bhosaDaily: Number(bhosaDaily) || 0,
        bhosaRate: Number(bhosaRate) || 0,
        bhosaCost: (Number(bhosaDaily) || 0) * (Number(bhosaRate) || 0),
        totalCost: ((Number(wandaDaily) || 0) * (Number(wandaRate) || 0)) + ((Number(silageDaily) || 0) * (Number(silageRate) || 0)) + ((Number(bhosaDaily) || 0) * (Number(bhosaRate) || 0)),
        mineralDaily: Number(mineralDaily) || 0,
        bufferDaily: Number(bufferDaily) || 0,
        wandaUsed: 0,
        silageUsed: 0,
        bhosaUsed: 0,
        mineralUsed: 0,
        bufferUsed: 0,
        totalAllocated: Number(planAllocated) || 0,
        totalUsed: 0,
        startDate: getLocalDateString().split('T')[0],
        section: planSection,
      };
      addFeedPlan(plan);
    }
    setPlanAnimalId('');
    setWandaDaily('');
    setWandaType('');
    setWandaRate('');
    setSilageDaily('');
    setSilageRate('');
    setBhosaDaily('');
    setBhosaRate('');
    setMineralDaily('');
    setBufferDaily('');
    setPlanSection('');
    setPlanAllocated('');
  };

  const handleEditStock = (s: FeedStock) => {
    setEditingStockId(s.id);
    setStockName(s.name);
    setStockType(s.type);
    setStockQty(s.totalQuantity.toString());
    setStockPrice(s.unitPrice.toString());
  };

  const handleEditPlan = (p: FeedPlan) => {
    setEditingPlanId(p.id);
    setPlanAnimalId(p.animalId);
    setWandaDaily(p.wandaDaily.toString());
    setWandaType(p.wandaType || '');
    setWandaRate(p.wandaRate?.toString() || '');
    setSilageDaily(p.silageDaily.toString());
    setSilageRate(p.silageRate?.toString() || '');
    setBhosaDaily(p.bhosaDaily.toString());
    setBhosaRate(p.bhosaRate?.toString() || '');
    setMineralDaily(p.mineralDaily.toString());
    setBufferDaily(p.bufferDaily.toString());
    setPlanSection(p.section || '');
    setPlanAllocated(p.totalAllocated.toString());
  };

  const handleLogUsage = (planId: string) => {
    const plan = state.feedPlans.find(p => p.id === planId);
    if (plan) {
      updateFeedPlan(planId, { 
        wandaUsed: plan.wandaUsed + plan.wandaDaily,
        silageUsed: plan.silageUsed + plan.silageDaily,
        bhosaUsed: plan.bhosaUsed + plan.bhosaDaily,
        mineralUsed: plan.mineralUsed + plan.mineralDaily,
        bufferUsed: plan.bufferUsed + plan.bufferDaily,
        totalUsed: plan.totalUsed + 1 
      });
      
      // Update stocks
      const updateStock = (name: string, amount: number) => {
        const stock = state.feedStocks.find(s => s.name.toLowerCase() === name.toLowerCase());
        if (stock) {
          updateFeedStock(stock.id, { usedQuantity: stock.usedQuantity + amount });
        }
      };
      
      updateStock('Wanda', plan.wandaDaily);
      updateStock('Silage', plan.silageDaily);
      updateStock('Bhosa', plan.bhosaDaily);
    }
  };

  // Calculate total daily consumption for each feed type across all plans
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

  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const handlePrint = (reportType: string) => {
    if (reportType === 'stock-inventory') {
      setPrintConfig({
        title: 'Stock / Inventory Report',
        columns: [
          { header: 'Item Name', field: 'name' },
          { header: 'Category', field: 'category' },
          { header: 'Quantity', field: 'quantity', align: 'right', format: (val, row) => `${val} ${row.unit}` },
          { header: 'Unit Price', field: 'pricePerUnit', align: 'right', format: (val) => `PKR ${val.toLocaleString()}` },
          { header: 'Total Value', field: 'totalValue', align: 'right', format: (val, row) => `PKR ${(row.quantity * row.pricePerUnit).toLocaleString()}` },
          { header: 'Min Level', field: 'minLevel', align: 'right', format: (val, row) => `${val} ${row.unit}` },
          { header: 'Last Restocked', field: 'lastRestocked', format: (val) => formatDate(val) }
        ],
        data: state.feedStock,
        summary: [
          { label: 'Total Items', value: state.feedStock.length },
          { label: 'Total Value', value: `PKR ${state.feedStock.reduce((sum, item) => sum + (item.quantity * item.pricePerUnit), 0).toLocaleString()}` }
        ]
      });
    } else if (reportType === 'feed-plans') {
      setPrintConfig({
        title: 'Feed Plans Report',
        columns: [
          { header: 'Plan Name', field: 'name' },
          { header: 'Applicable Animals', field: 'applicableAnimals', format: (val) => val.join(', ') },
          { header: 'Wanda (kg/day)', field: 'wandaDaily', align: 'right' },
          { header: 'Silage (kg/day)', field: 'silageDaily', align: 'right' },
          { header: 'Bhosa (kg/day)', field: 'bhosaDaily', align: 'right' },
          { header: 'Mineral (g/day)', field: 'mineralDaily', align: 'right' },
          { header: 'Buffer (g/day)', field: 'bufferDaily', align: 'right' }
        ],
        data: state.feedPlans,
        summary: [
          { label: 'Total Plans', value: state.feedPlans.length }
        ]
      });
    } else if (reportType === 'feed-summary') {
      let grandAnimals = 0;
      let grandWandaD = 0, grandSilageD = 0, grandStrawD = 0, grandGfD = 0;

      let multiplier = 1;
      let titleLabel = 'Daily';
      if (summaryType === 'weekly') {
        multiplier = 7;
        titleLabel = 'Weekly';
      } else if (summaryType === 'monthly') {
        const [year, month] = selectedMonth.split('-').map(Number);
        multiplier = new Date(year, month, 0).getDate();
        titleLabel = 'Monthly';
      } else if (summaryType === 'yearly') {
        multiplier = 365;
        titleLabel = 'Yearly';
      }

      const groupData = (state.wandaFeedPlans || []).map(plan => {
        const count = plan.animalCount || 0;
        
        const wpA = plan.wandaPerAnimal || 0;
        const silA = plan.silagePerAnimal || 0;
        const strA = plan.strawPerAnimal || 0;
        const gfA = plan.greenFodderPerAnimal || 0;

        const wandaTotal = wpA * count * multiplier;
        const silageTotal = silA * count * multiplier;
        const bhosaTotal = strA * count * multiplier;
        const gfTotal = gfA * count * multiplier;

        // Base Daily values for cost estimation
        const wandaD = wpA * count;
        const silageD = silA * count;
        const bhosaD = strA * count;
        const gfD = gfA * count;

        const dailyCost = (wandaD * estCostWanda) + (silageD * estCostSilage) + (bhosaD * estCostStraw) + (gfD * estCostGf);
        const totalCost = dailyCost * multiplier;

        grandAnimals += count;
        grandWandaD += wandaD;
        grandSilageD += silageD;
        grandStrawD += bhosaD;
        grandGfD += gfD;

        return {
          group: plan.name + ' (' + plan.animalCategory + ')',
          animals: count,
          wanda: `${wandaTotal.toFixed(1)} kg (${(wandaTotal / 40).toFixed(2)} Mund)`,
          silage: `${silageTotal.toFixed(1)} kg (${(silageTotal / 40).toFixed(2)} Mund)`,
          straw: `${bhosaTotal.toFixed(1)} kg (${(bhosaTotal / 40).toFixed(2)} Mund)`,
          gf: `${gfTotal.toFixed(1)} kg (${(gfTotal / 40).toFixed(2)} Mund)`,
          cost: `${totalCost.toLocaleString()} PKR`
        };
      });

      const totalDailyCost = (grandWandaD * estCostWanda) + (grandSilageD * estCostSilage) + (grandStrawD * estCostStraw) + (grandGfD * estCostGf);

      // Build Wanda formula usage summary
      const formulaUsage: Record<string, number> = {};
      (state.wandaFeedPlans || []).forEach(plan => {
        const count = plan.animalCount || 0;
        const wpA = plan.wandaPerAnimal || 0;
        const usage = wpA * count * multiplier;
        if (usage > 0) {
          const formulaId = plan.formulaId;
          const formula = state.wandaFormulas?.find(f => f.id === formulaId);
          const formulaName = formula ? formula.name : (plan.wandaType || 'Wanda');
          formulaUsage[formulaName] = (formulaUsage[formulaName] || 0) + usage;
        }
      });

      const summaryItems: PrintSummaryItem[] = [
        { label: 'Total Animals', value: grandAnimals },
        { label: `Total ${titleLabel} Cost`, value: `${(totalDailyCost * multiplier).toLocaleString()} PKR` },
        { label: `Total ${titleLabel} Wanda`, value: `${(grandWandaD * multiplier).toFixed(1)} kg (${((grandWandaD * multiplier) / 40).toFixed(2)} Mund)` },
        { label: `Total ${titleLabel} Silage`, value: `${(grandSilageD * multiplier).toFixed(1)} kg (${((grandSilageD * multiplier) / 40).toFixed(2)} Mund)` },
        { label: `Total ${titleLabel} Straw`, value: `${(grandStrawD * multiplier).toFixed(1)} kg (${((grandStrawD * multiplier) / 40).toFixed(2)} Mund)` },
        { label: `Total ${titleLabel} GF`, value: `${(grandGfD * multiplier).toFixed(1)} kg (${((grandGfD * multiplier) / 40).toFixed(2)} Mund)` }
      ];

      Object.entries(formulaUsage).forEach(([name, val]) => {
        summaryItems.push({ label: `Used: ${name}`, value: `${val.toFixed(1)} kg (${(val / 40).toFixed(2)} Mund)` });
      });

      setPrintConfig({
        title: `${titleLabel} Feed Consumption Summary`,
        columns: [
          { header: 'Plan/Group', field: 'group' },
          { header: 'Animals', field: 'animals', align: 'center' },
          { header: `Wanda (${titleLabel})`, field: 'wanda', align: 'right' },
          { header: `Silage (${titleLabel})`, field: 'silage', align: 'right' },
          { header: `Straw (${titleLabel})`, field: 'straw', align: 'right' },
          { header: `GF (${titleLabel})`, field: 'gf', align: 'right' },
          { header: `Est. Cost (${titleLabel})`, field: 'cost', align: 'right' }
        ],
        data: groupData,
        summary: summaryItems
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex bg-[#1a365d]  p-1.5 rounded-2xl w-fit no-print mb-8 border border-blue-800/50 ">
        <button 
          onClick={() => setView('stock')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'stock' ? 'bg-[#0a192f]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-blue-300 hover:text-blue-100'}`}
        >
          <span className="text-xl">🌾</span> Feed Stock
        </button>
        <button 
          onClick={() => setView('plan')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'plan' ? 'bg-[#112240]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-white-force hover:text-gray-700'}`}
        >
          <span className="text-xl">📋</span> Animal Feed Plan
        </button>
        <button 
          onClick={() => setView('summary')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'summary' ? 'bg-[#112240]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-white-force hover:text-gray-700'}`}
        >
          <span className="text-xl">📊</span> Feed Summary
        </button>
      </div>

      {/* Feed Stock Status Summary */}
      <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-blue-800/50  no-print text-white-force dark:text-white-force">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold">🌾 Feed Stock Status Summary</h3>
          <div className="flex gap-2">
            <button 
              onClick={() => {
                if(confirm('Process daily feed for all animals? This will deduct from stock.')) {
                  processDailyFeed();
                  alert('Daily feed processed successfully');
                }
              }}
              className="px-4 py-2 bg-amber-900 text-white-force rounded-lg text-xs font-bold hover:bg-amber-800 transition"
            >
              Process Daily Feed
            </button>
            <button 
              onClick={() => {
                if(confirm('Process monthly feed (30 days) for all animals? This will deduct from stock.')) {
                  processMonthlyFeed();
                  alert('Monthly feed processed successfully');
                }
              }}
              className="px-4 py-2 bg-amber-700 text-white-force rounded-lg text-xs font-bold hover:bg-amber-600 transition"
            >
              Process Monthly Feed
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {state.feedStocks.slice(0, 3).map(stock => (
            <div key={stock.id} className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-bold">{stock.name}</span>
                <span>{stock.totalQuantity > 0 ? ((stock.totalQuantity - stock.usedQuantity) / stock.totalQuantity * 100).toFixed(0) : 0}% Remaining</span>
              </div>
              <div className="w-full border-gray-200  rounded-full h-2 text-white-force dark:text-white-force">
                <div 
                  className="bg-amber-600 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${Math.max(0, Math.min(100, stock.totalQuantity > 0 ? (stock.totalQuantity - stock.usedQuantity) / stock.totalQuantity * 100 : 0))}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Group Feed Requirements */}
      <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4 no-print">
          <h3 className="text-lg font-bold text-white-force">📍 Group Feed Requirements & Estimated Costs</h3>
          <div className="flex gap-2 items-center">
            <input 
              type="month" 
              value={planMonth} 
              onChange={(e) => setPlanMonth(e.target.value)} 
              className="px-3 py-1.5 bg-[#0a192f] border border-gray-600 rounded text-sm text-white-force"
            />
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-blue-600 text-white-force rounded hover:bg-blue-500 transition text-sm font-bold flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
              Print Month
            </button>
          </div>
        </div>
        
        {/* Printable Title for this section */}
        <h3 className="text-xl font-bold mb-4 hidden print:block text-black">Group Feed Requirements & Estimated Costs ({planMonth})</h3>
        
        <div className="flex flex-wrap gap-4 mb-4 no-print">
          <div className="bg-amber-50  p-3 rounded-lg border border-amber-200  flex-1">
            <label className="block text-xs font-bold text-amber-900 dark:text-amber-300 mb-1">Cost Per KG (Wanda)</label>
            <input type="number" value={estCostWanda} onChange={e => setEstCostWanda(Number(e.target.value))} className="w-full p-1.5 border rounded  " />
          </div>
          <div className="bg-emerald-50  p-3 rounded-lg border border-emerald-200  flex-1">
            <label className="block text-xs font-bold text-emerald-900 dark:text-emerald-300 mb-1">Cost Per KG (Silage)</label>
            <input type="number" value={estCostSilage} onChange={e => setEstCostSilage(Number(e.target.value))} className="w-full p-1.5 border rounded  " />
          </div>
          <div className="bg-blue-50  p-3 rounded-lg border border-blue-200  flex-1 text-white-force dark:text-white-force">
            <label className="block text-xs font-bold text-blue-900 dark:text-blue-300 mb-1">Cost Per KG (Straw)</label>
            <input type="number" value={estCostStraw} onChange={e => setEstCostStraw(Number(e.target.value))} className="w-full p-1.5 border rounded  " />
          </div>
          <div className="bg-green-50  p-3 rounded-lg border border-green-200  flex-1">
            <label className="block text-xs font-bold text-green-900 dark:text-green-300 mb-1">Cost Per KG (GF)</label>
            <input type="number" value={estCostGf} onChange={e => setEstCostGf(Number(e.target.value))} className="w-full p-1.5 border rounded  " />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#112240]  border-b  text-white-force dark:text-white-force">
              <tr>
                <th className="p-3 font-bold text-white-force">Plan/Group</th>
                <th className="p-3 font-bold text-center text-white-force">Animals (Qty)</th>
                <th className="p-3 font-bold text-center text-white-force">Wanda (D/W/M)</th>
                <th className="p-3 font-bold text-center text-white-force">Silage (D/W/M)</th>
                <th className="p-3 font-bold text-center text-white-force">Straw (D/W/M)</th>
                <th className="p-3 font-bold text-center text-white-force">GF (D/W/M)</th>
                <th className="p-3 font-bold text-center text-white-force no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {(() => {
                let grandAnimals = 0;
                let grandWandaD = 0, grandSilageD = 0, grandStrawD = 0, grandGfD = 0;

                const getPlanMonthStr = (dateStr: string) => {
                   if (!dateStr) return '';
                   // Format expected from save: 16-Jun-2026
                   const parts = dateStr.split('-');
                   if (parts.length === 3) {
                      const m = new Date(`${parts[1]} 1, 2000`).getMonth() + 1;
                      return `${parts[2]}-${m.toString().padStart(2, '0')}`;
                   }
                   return ''; // Fallback
                };

                const filteredPlans = (state.wandaFeedPlans || []).filter(plan => {
                   return getPlanMonthStr(plan.date) === planMonth;
                });

                const rows = filteredPlans.map(plan => {
                  const count = plan.animalCount || 0;
                  
                  const wpA = plan.wandaPerAnimal || 0;
                  const silA = plan.silagePerAnimal || 0;
                  const strA = plan.strawPerAnimal || 0;
                  const gfA = plan.greenFodderPerAnimal || 0;

                  const wpG = wpA * count;
                  const silG = silA * count;
                  const strG = strA * count;
                  const gfG = gfA * count;

                  grandAnimals += count;
                  grandWandaD += wpG;
                  grandSilageD += silG;
                  grandStrawD += strG;
                  grandGfD += gfG;

                  const renderBreakdown = (daily: number, colorStart: string = 'gray') => (
                    <div className="flex flex-col gap-1 text-[11px]">
                      <div className={`bg-${colorStart}-900/30 p-1 rounded font-bold text-white-force`}>
                        D: {daily.toFixed(1)} KG
                      </div>
                      <div className={`bg-${colorStart}-900/20 p-1 rounded font-medium text-white-force`}>
                        W: {(daily * 7).toFixed(1)} KG
                      </div>
                      <div className={`bg-${colorStart}-900/10 p-1 rounded font-medium text-white-force`}>
                        M: {(daily * 30).toFixed(1)} KG
                      </div>
                    </div>
                  );

                  return (
                    <tr key={plan.id} className="hover:bg-[#0a192f] transition text-white-force">
                      <td className="p-3 align-top">
                        <span className="font-bold text-white-force">{plan.name}</span>
                        <div className="text-[10px] text-gray-300 mt-1">Group: {plan.animalCategory}</div>
                        <div className="text-[10px] text-gray-300 mt-2">
                          Per Animal: W:{wpA} S:{silA} St:{strA} GF:{gfA}
                        </div>
                      </td>
                      <td className="p-3 text-center align-top">
                        <span className="text-lg font-bold bg-[#112240] text-white-force px-3 py-1 rounded-lg border border-gray-600">{count}</span>
                      </td>
                      <td className="p-3 text-center align-top">{renderBreakdown(wpG, 'amber')}</td>
                      <td className="p-3 text-center align-top">{renderBreakdown(silG, 'emerald')}</td>
                      <td className="p-3 text-center align-top">{renderBreakdown(strG, 'blue')}</td>
                      <td className="p-3 text-center align-top">{renderBreakdown(gfG, 'green')}</td>
                      <td className="p-3 text-center align-top no-print">
                        <div className="flex flex-col gap-2 justify-center items-center">
                          <button
                            onClick={() => {
                              if (updateWandaFeedPlan) {
                                const newCount = prompt('Enter new Animal Count:', count.toString());
                                if (newCount !== null && !isNaN(Number(newCount))) {
                                  updateWandaFeedPlan(plan.id, { animalCount: Number(newCount) });
                                }
                              }
                            }}
                            className="p-1.5 bg-[#0a192f] text-blue-400 rounded hover:bg-[#112240] transition"
                            title="Edit Animal Count"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Delete this feed plan?')) {
                                if (deleteWandaFeedPlan) deleteWandaFeedPlan(plan.id);
                              }
                            }}
                            className="p-1.5 bg-red-900/30 text-red-500 rounded hover:bg-red-900/50 transition"
                            title="Delete Plan"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                });

                if (rows.length === 0) {
                  return (
                    <tr><td colSpan={7} className="p-4 text-center text-white-force">No feed plans assigned for this month.</td></tr>
                  );
                }

                const renderTotalBreakdown = (daily: number) => (
                  <div className="flex flex-col gap-1 text-[11px]">
                    <div className="bg-[#112240]/50 p-1 rounded font-black text-white-force">
                      D: {daily.toFixed(1)} KG
                    </div>
                    <div className="bg-[#112240]/30 p-1 rounded font-bold text-white-force">
                      W: {(daily * 7).toFixed(1)} KG
                    </div>
                    <div className="bg-[#112240]/20 p-1 rounded font-bold text-white-force">
                      M: {(daily * 30).toFixed(1)} KG
                    </div>
                  </div>
                );

                rows.push(
                  <tr key="grand-totals" className="bg-[#0a192f] border-t-2 border-gray-600 text-white-force">
                    <td className="p-3 align-top font-black text-lg text-white-force uppercase tracking-wider">
                      Grand Total Feed
                    </td>
                    <td className="p-3 text-center align-top">
                      <span className="text-xl font-black bg-[#112240] text-white-force px-4 py-2 rounded-lg shadow-md dark:text-white-force">{grandAnimals}</span>
                    </td>
                    <td className="p-3 text-center align-top">{renderTotalBreakdown(grandWandaD)}</td>
                    <td className="p-3 text-center align-top">{renderTotalBreakdown(grandSilageD)}</td>
                    <td className="p-3 text-center align-top">{renderTotalBreakdown(grandStrawD)}</td>
                    <td className="p-3 text-center align-top">{renderTotalBreakdown(grandGfD)}</td>
                    <td className="p-3 no-print"></td>
                  </tr>
                );

                const renderCostBreakdown = (dailyKg: number, costPerKg: number) => {
                  const dCost = dailyKg * costPerKg;
                  return (
                    <div className="flex flex-col gap-1 text-[11px]">
                      <div className="bg-red-50 dark:bg-red-900/30 p-1 rounded font-black text-red-900 border border-red-200">
                        D: {(dCost).toLocaleString()} PKR
                      </div>
                      <div className="bg-red-50/80 dark:bg-red-900/20 p-1 rounded font-bold text-red-800 border border-red-100">
                        W: {(dCost * 7).toLocaleString()} PKR
                      </div>
                      <div className="bg-red-50/50 dark:bg-red-900/10 p-1 rounded font-bold text-red-700">
                        M: {(dCost * 30).toLocaleString()} PKR
                      </div>
                    </div>
                  );
                };
                
                const totalDailyCost = (grandWandaD * estCostWanda) + (grandSilageD * estCostSilage) + (grandStrawD * estCostStraw) + (grandGfD * estCostGf);

                rows.push(
                  <tr key="grand-totals-cost" className="bg-red-100/50 dark:bg-red-900/20 border-t-4 border-red-300 dark:border-red-900/50">
                    <td className="p-3 align-top font-black text-lg text-red-900 dark:text-red-300 uppercase tracking-wider">
                      Estimated Cost (PKR)
                    </td>
                    <td className="p-3 text-center align-center">
                      <div className="flex flex-col gap-1 text-[11px]">
                        <div className="bg-red-50 dark:bg-red-900/30 p-1 rounded font-black text-red-900 border border-red-200">
                          Total D: {(totalDailyCost).toLocaleString()}
                        </div>
                        <div className="bg-red-50/80 dark:bg-red-900/20 p-1 rounded font-bold text-red-800 border border-red-100">
                          Total W: {(totalDailyCost * 7).toLocaleString()}
                        </div>
                        <div className="bg-red-50/50 dark:bg-red-900/10 p-1 rounded font-bold text-red-700">
                          Total M: {(totalDailyCost * 30).toLocaleString()}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-center align-top">{renderCostBreakdown(grandWandaD, estCostWanda)}</td>
                    <td className="p-3 text-center align-top">{renderCostBreakdown(grandSilageD, estCostSilage)}</td>
                    <td className="p-3 text-center align-top">{renderCostBreakdown(grandStrawD, estCostStraw)}</td>
                    <td className="p-3 text-center align-top">{renderCostBreakdown(grandGfD, estCostGf)}</td>
                    <td className="p-3 no-print"></td>
                  </tr>
                );

                return rows;
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {view === 'stock' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingStockId ? 'Edit Feed Stock' : 'Add Feed Stock'}</h3>
            <form onSubmit={handleStockSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Stock Name</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg  " 
                  value={stockName}
                  onChange={e => setStockName(e.target.value)}
                  placeholder="e.g. Semen XYZ, Wanda Grade A"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Feed Type</label>
                <select 
                  className="w-full p-2 border rounded-lg  " 
                  value={stockType}
                  onChange={e => setStockType(e.target.value as any)}
                  required
                >
                  <option value="Silage">Silage</option>
                  <option value="Wanda">Wanda</option>
                  <option value="Wheat straw">Wheat straw</option>
                  <option value="Semen">Semen</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Total Quantity ({stockType === 'Semen' ? 'Units' : 'KG'})</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg  " 
                  value={stockQty}
                  onChange={e => setStockQty(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Unit Price (PKR/KG)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg  " 
                  value={stockPrice}
                  onChange={e => setStockPrice(e.target.value)}
                />
              </div>
              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800">
                <p className="text-xs text-amber-800 dark:text-amber-300">Total Value: <b>PKR {(Number(stockQty) * (Number(stockPrice) || 0)).toLocaleString()}</b></p>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingStockId ? 'Update Stock' : 'Save Stock'}
                </button>
                {editingStockId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingStockId(null);
                      setStockName('');
                      setStockQty('');
                      setStockPrice('');
                    }}
                    className="px-4 py-3 bg-gray-200  rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Current Stock Inventory</h3>
              <div className="flex gap-2">
                <div className="text-xs font-medium text-amber-900 bg-amber-50 px-3 py-1 rounded-full border border-amber-100 flex items-center">
                  Total Daily Farm Consumption: {totalKgConsumption.toFixed(2)} KG
                </div>
                <button 
                  onClick={() => handlePrint('stock-inventory')}
                  className="px-3 py-1 bg-amber-100 text-amber-900 rounded-lg text-xs font-bold hover:bg-amber-200 transition border border-amber-200"
                >
                  🖨️ Print Inventory
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.feedStocks.map(stock => {
                const available = stock.totalQuantity - stock.usedQuantity;
                const dailyUse = totalDailyConsumption[stock.name.toLowerCase() as keyof typeof totalDailyConsumption] || 0;
                const daysRemaining = dailyUse > 0 ? Math.floor(available / dailyUse) : Infinity;

                return (
                  <div key={stock.id} className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30 text-white-force dark:text-white-force">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex flex-col">
                        <span className="font-bold text-lg">{stock.name}</span>
                        <span className="text-[10px] text-amber-600 font-bold uppercase">{stock.type}</span>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="text-[10px] text-blue-300">Updated: {formatDate(stock.lastUpdated)}</span>
                        <div className="flex gap-2 no-print">
                          <button 
                            onClick={() => handleEditStock(stock)} 
                            className="p-1.5 bg-blue-50 text-white-force rounded-lg hover:bg-blue-100 transition dark:text-white-force"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button 
                            onClick={() => { 
                              setConfirmDeleteStockId(stock.id);
                            }} 
                            className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-white-force">Total:</span>
                        <span className="font-bold">{stock.totalQuantity} {stock.type === 'Semen' ? 'Units' : 'KG'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-white-force">Used:</span>
                        <span className="font-bold text-red-600">{stock.usedQuantity} {stock.type === 'Semen' ? 'Units' : 'KG'}</span>
                      </div>
                      <div className="flex justify-between text-sm border-t pt-2">
                        <span className="text-white-force">Available:</span>
                        <span className="font-bold text-amber-900">{available} {stock.type === 'Semen' ? 'Units' : 'KG'}</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold text-amber-700 bg-amber-50/50 p-2 rounded-lg">
                        <span>Daily Use: {dailyUse} KG</span>
                        <span>Estimated: {daysRemaining === Infinity ? 'N/A' : `${daysRemaining} Days`}</span>
                      </div>
                      <div className="flex justify-between text-xs text-white-force">
                        <span>Price/KG: PKR {stock.unitPrice}</span>
                        <span>Value: PKR {(stock.totalQuantity * stock.unitPrice).toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-gray-200  rounded-full h-2 mt-2">
                        <div 
                          className="bg-amber-900 h-2 rounded-full" 
                          style={{ width: `${Math.min(100, (stock.usedQuantity / stock.totalQuantity) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {state.feedStocks.length === 0 && (
                <div className="col-span-2 p-8 text-center text-white-force italic bg-[#0a192f] /20 rounded-2xl border border-dashed border-gray-200 ">
                  No feed stock records found.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : view === 'plan' ? (
        <div className="space-y-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">Active Animal Group Feed Plans</h3>
            <div className="overflow-x-auto border rounded-xl ">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0a192f] border-b border-gray-700">
                  <tr>
                    <th className="p-3 font-bold text-white-force border-r border-gray-700">Category Group</th>
                    <th className="p-3 font-bold text-white-force border-r border-gray-700 text-center">Animals</th>
                    <th className="p-3 font-bold text-white-force border-r border-gray-700 text-center">Wanda (Total Daily)</th>
                    <th className="p-3 font-bold text-white-force border-r border-gray-700 text-center">Silage (Total Daily)</th>
                    <th className="p-3 font-bold text-white-force border-r border-gray-700 text-center">Straw (Total Daily)</th>
                    <th className="p-3 font-bold text-white-force border-r border-gray-700 text-center">Green Fodder (Total Daily)</th>
                    <th className="p-3 font-bold text-white-force text-center no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {(state.wandaAnimalGroups || []).map(group => {
                    const plans = (state.wandaFeedPlans || []).filter(p => p.animalCategory === group.category);
                    plans.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                    const plan = plans[0];
                    if (!plan) return null;

                    const count = group.animalCount || 0;
                    return (
                      <tr key={group.id} className="hover:bg-[#0a192f] transition text-white-force">
                        <td className="p-3 font-bold border-r border-gray-700">
                          {group.category}
                          <div className="text-xs text-gray-300 font-normal mt-1">Plan: {plan.name} ({plan.date})</div>
                        </td>
                        <td className="p-3 text-center border-r border-gray-700 font-bold text-blue-400">{count}</td>
                        <td className="p-3 text-center border-r border-gray-700">
                          <div className="font-bold">{(count * (plan.wandaPerAnimal || 0)).toFixed(1)} KG</div>
                          <div className="text-[10px] text-gray-300">{plan.wandaPerAnimal || 0} / animal</div>
                        </td>
                        <td className="p-3 text-center border-r border-gray-700">
                          <div className="font-bold">{(count * (plan.silagePerAnimal || 0)).toFixed(1)} KG</div>
                          <div className="text-[10px] text-gray-300">{plan.silagePerAnimal || 0} / animal</div>
                        </td>
                        <td className="p-3 text-center border-r border-gray-700">
                          <div className="font-bold">{(count * (plan.strawPerAnimal || 0)).toFixed(1)} KG</div>
                          <div className="text-[10px] text-gray-300">{plan.strawPerAnimal || 0} / animal</div>
                        </td>
                        <td className="p-3 text-center border-r border-gray-700">
                          <div className="font-bold">{(count * (plan.greenFodderPerAnimal || 0)).toFixed(1)} KG</div>
                          <div className="text-[10px] text-gray-300">{plan.greenFodderPerAnimal || 0} / animal</div>
                        </td>
                        <td className="p-3 text-center no-print">
                          <div className="flex flex-col gap-2 justify-center items-center">
                            <button
                              onClick={() => {
                                if (updateWandaAnimalGroup) {
                                  const newCount = prompt('Enter new Animal Count for group:', count.toString());
                                  if (newCount !== null && !isNaN(Number(newCount))) {
                                    updateWandaAnimalGroup(group.id, { animalCount: Number(newCount) });
                                  }
                                }
                              }}
                              className="p-1.5 bg-[#0a192f] text-blue-400 rounded hover:bg-[#112240] transition"
                              title="Edit Animals Count"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                            </button>
                            <button
                              onClick={() => {
                                if (confirm('Delete this feed plan group?')) {
                                  if (deleteWandaAnimalGroup) deleteWandaAnimalGroup(group.id);
                                }
                              }}
                              className="p-1.5 bg-red-900/30 text-red-500 rounded hover:bg-red-900/50 transition"
                              title="Delete Group"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </button>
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
        <div className="space-y-6" id="printable-report">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  no-print text-white-force dark:text-white-force">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <h3 className="text-xl font-bold">📊 Feed Consumption Summary</h3>
              <div className="flex flex-wrap gap-2">
                <div className="flex bg-gray-100  p-1 rounded-lg">
                  <button 
                    onClick={() => setSummaryType('daily')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition ${summaryType === 'daily' ? 'bg-[#112240]  shadow-sm text-amber-900 dark:text-amber-100' : 'text-white-force'}`}
                  >
                    Daily
                  </button>
                  <button 
                    onClick={() => setSummaryType('weekly')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition ${summaryType === 'weekly' ? 'bg-[#112240]  shadow-sm text-amber-900 dark:text-amber-100' : 'text-white-force'}`}
                  >
                    Weekly
                  </button>
                  <button 
                    onClick={() => setSummaryType('monthly')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition ${summaryType === 'monthly' ? 'bg-[#112240]  shadow-sm text-amber-900 dark:text-amber-100' : 'text-white-force'}`}
                  >
                    Monthly
                  </button>
                </div>

                {summaryType === 'daily' && (
                  <input 
                    type="date" 
                    className="p-2 border rounded-lg   text-xs"
                    value={selectedDate}
                    onChange={e => setSelectedDate(e.target.value)}
                  />
                )}
                {summaryType === 'weekly' && (
                  <div className="p-2 border rounded-lg   text-xs text-white-force italic bg-[#112240]  dark:text-white-force">
                    7 Days
                  </div>
                )}
                {summaryType === 'monthly' && (
                  <input 
                    type="month" 
                    className="p-2 border rounded-lg   text-xs"
                    value={selectedMonth}
                    onChange={e => setSelectedMonth(e.target.value)}
                  />
                )}
                <button 
                  onClick={() => handlePrint('feed-summary')}
                  className="px-4 py-2 bg-amber-900 text-white-force rounded-lg text-xs font-bold hover:bg-amber-800 transition"
                >
                  🖨️ Print Summary
                </button>
              </div>
            </div>

            {(() => {
              let multiplier = 1;
              if (summaryType === 'weekly') {
                multiplier = 7;
              } else if (summaryType === 'monthly') {
                const [year, month] = selectedMonth.split('-').map(Number);
                multiplier = new Date(year, month, 0).getDate();
              } else if (summaryType === 'yearly') {
                multiplier = 365;
              }

              const allPlans = (state.wandaFeedPlans || []);

              const formulaUsage: Record<string, number> = {};

              const grandTotals = allPlans.reduce((acc, plan) => {
                const count = plan.animalCount || 0;
                
                const wandaVal = (Number(plan.wandaPerAnimal) || 0) * count * multiplier;
                acc.wanda += wandaVal;
                acc.silage += (Number(plan.silagePerAnimal) || 0) * count * multiplier;
                acc.bhosa += (Number(plan.strawPerAnimal) || 0) * count * multiplier;
                acc.gf += (Number(plan.greenFodderPerAnimal) || 0) * count * multiplier;
                
                if (wandaVal > 0) {
                  const formulaId = plan.formulaId;
                  const formula = state.wandaFormulas?.find(f => f.id === formulaId);
                  const formulaName = formula ? formula.name : (plan.wandaType || 'Wanda');
                  formulaUsage[formulaName] = (formulaUsage[formulaName] || 0) + wandaVal;
                }
                
                return acc;
              }, { wanda: 0, silage: 0, bhosa: 0, gf: 0, cost: 0 });

              return (
                <div className="flex flex-col gap-6 mb-8">
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-2xl border border-amber-100 dark:border-amber-800">
                      <p className="text-xs text-amber-700 dark:text-amber-400 font-bold uppercase mb-1">Total Wanda</p>
                      <p className="text-xl font-black text-amber-900 dark:text-amber-100">{grandTotals.wanda.toLocaleString(undefined, {maximumFractionDigits:1})} KG</p>
                      <p className="text-sm font-bold text-amber-800 dark:text-amber-200 mt-1">{(grandTotals.wanda / 40).toLocaleString(undefined, {maximumFractionDigits:2})} Mund</p>
                      <p className="text-[10px] text-amber-600 mt-1 italic">For {summaryType === 'daily' ? '1 Day' : `${multiplier} Days`}</p>
                    </div>
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-100 dark:border-emerald-800">
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold uppercase mb-1">Total Silage</p>
                      <p className="text-xl font-black text-emerald-900 dark:text-emerald-100">{grandTotals.silage.toLocaleString(undefined, {maximumFractionDigits:1})} KG</p>
                      <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200 mt-1">{(grandTotals.silage / 40).toLocaleString(undefined, {maximumFractionDigits:2})} Mund</p>
                      <p className="text-[10px] text-emerald-600 mt-1 italic">For {summaryType === 'daily' ? '1 Day' : `${multiplier} Days`}</p>
                    </div>
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800 text-white-force dark:text-white-force">
                      <p className="text-xs text-blue-700 dark:text-blue-400 font-bold uppercase mb-1">Total Straw</p>
                      <p className="text-xl font-black text-blue-900 dark:text-blue-100">{grandTotals.bhosa.toLocaleString(undefined, {maximumFractionDigits:1})} KG</p>
                      <p className="text-sm font-bold text-blue-800 dark:text-blue-200 mt-1">{(grandTotals.bhosa / 40).toLocaleString(undefined, {maximumFractionDigits:2})} Mund</p>
                      <p className="text-[10px] text-blue-600 mt-1 italic">For {summaryType === 'daily' ? '1 Day' : `${multiplier} Days`}</p>
                    </div>
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl border border-green-100 dark:border-green-800">
                      <p className="text-xs text-green-700 dark:text-green-400 font-bold uppercase mb-1">Total GF</p>
                      <p className="text-xl font-black text-green-900 dark:text-green-100">{grandTotals.gf.toLocaleString(undefined, {maximumFractionDigits:1})} KG</p>
                      <p className="text-sm font-bold text-green-800 dark:text-green-200 mt-1">{(grandTotals.gf / 40).toLocaleString(undefined, {maximumFractionDigits:2})} Mund</p>
                      <p className="text-[10px] text-green-600 mt-1 italic">For {summaryType === 'daily' ? '1 Day' : `${multiplier} Days`}</p>
                    </div>
                    <div className="p-4 bg-[#0a192f] /20 rounded-2xl border border-gray-200 ">
                      <p className="text-xs text-gray-700  font-bold uppercase mb-1">Active Plans</p>
                      <p className="text-xl font-black text-gray-900 ">{allPlans.length}</p>
                      <p className="text-[10px] text-white-force mt-1 italic">Saved Feed Plans</p>
                    </div>
                  </div>

                  {Object.keys(formulaUsage).length > 0 && (
                    <div className="bg-amber-50/50 dark:bg-amber-900/10 p-4 rounded-xl border border-amber-100 dark:border-amber-800/30">
                      <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300 mb-3">Sub Category: Wanda Usage Details</h4>
                      <div className="flex flex-wrap gap-4">
                        {Object.entries(formulaUsage).map(([name, val]) => (
                          <div key={name} className="bg-[#112240]  p-3 rounded-lg shadow-sm border border-amber-200 dark:border-amber-700/50 flex-1 min-w-[200px] text-white-force dark:text-white-force">
                            <p className="text-xs font-bold text-white-force  uppercase">{name}</p>
                            <p className="text-lg font-black text-amber-800 dark:text-amber-200 mt-1">{val.toLocaleString(undefined, {maximumFractionDigits:1})} KG</p>
                            <p className="text-sm font-bold text-amber-700 dark:text-amber-400 mt-1">{(val / 40).toLocaleString(undefined, {maximumFractionDigits:2})} Mund</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="overflow-x-auto border rounded-xl ">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0a192f] border-b border-gray-700 text-white-force">
                  <tr>
                    <th className="p-3 font-bold text-white-force">Plan/Group</th>
                    <th className="p-3 font-bold text-center text-white-force">Animals (Qty)</th>
                    <th className="p-3 font-bold text-amber-400 text-center">Wanda (D/W/M)</th>
                    <th className="p-3 font-bold text-emerald-400 text-center">Silage (D/W/M)</th>
                    <th className="p-3 font-bold text-blue-400 text-center">Straw (D/W/M)</th>
                    <th className="p-3 font-bold text-green-400 text-center">GF (D/W/M)</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {(() => {
                    const allPlans = state.wandaFeedPlans || [];

                    if (allPlans.length === 0) {
                      return (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-white-force italic">
                            No active feed plans found to generate summary.
                          </td>
                        </tr>
                      );
                    }

                    let totalAnimals = 0;
                    let grandWandaD = 0, grandSilageD = 0, grandBhosaD = 0, grandGfD = 0;

                    const rows = allPlans.map(plan => {
                      const count = plan.animalCount || 0;
                      const wandaD = (Number(plan.wandaPerAnimal) || 0) * count;
                      const silageD = (Number(plan.silagePerAnimal) || 0) * count;
                      const bhosaD = (Number(plan.strawPerAnimal) || 0) * count;
                      const gfD = (Number(plan.greenFodderPerAnimal) || 0) * count;

                      totalAnimals += count;
                      grandWandaD += wandaD;
                      grandSilageD += silageD;
                      grandBhosaD += bhosaD;
                      grandGfD += gfD;

                      const renderBreakdown = (daily: number, colorStart: string) => (
                        <div className="flex flex-col gap-1 text-[11px]">
                          <div className={`bg-${colorStart}-900/30 p-1 rounded font-bold text-white-force`}>
                            D: {daily.toFixed(1)} KG
                          </div>
                          <div className={`bg-${colorStart}-900/20 p-1 rounded font-medium text-white-force`}>
                            W: {(daily * 7).toFixed(1)} KG
                          </div>
                          <div className={`bg-${colorStart}-900/10 p-1 rounded font-medium text-white-force`}>
                            M: {(daily * 30).toFixed(1)} KG
                          </div>
                        </div>
                      );

                      return (
                        <tr key={plan.id} className="hover:bg-[#0a192f] transition text-white-force">
                          <td className="p-3 align-top">
                            <span className="font-bold text-white-force">{plan.name}</span>
                            <div className="text-[10px] text-gray-300 mt-1">Group: {plan.animalCategory}</div>
                          </td>
                          <td className="p-3 text-center align-top">
                            <span className="text-lg font-bold bg-[#112240] text-white-force px-3 py-1 rounded-lg border border-gray-600">{count}</span>
                          </td>
                          <td className="p-3 text-center align-top">{renderBreakdown(wandaD, 'amber')}</td>
                          <td className="p-3 text-center align-top">{renderBreakdown(silageD, 'emerald')}</td>
                          <td className="p-3 text-center align-top">{renderBreakdown(bhosaD, 'blue')}</td>
                          <td className="p-3 text-center align-top">{renderBreakdown(gfD, 'green')}</td>
                        </tr>
                      );
                    });

                    const renderTotalBreakdown = (daily: number) => (
                      <div className="flex flex-col gap-1 text-[11px]">
                        <div className="bg-[#112240]/50 p-1 rounded font-black text-white-force">
                          D: {daily.toFixed(1)} KG
                        </div>
                        <div className="bg-[#112240]/30 p-1 rounded font-bold text-white-force">
                          W: {(daily * 7).toFixed(1)} KG
                        </div>
                        <div className="bg-[#112240]/20 p-1 rounded font-bold text-white-force">
                          M: {(daily * 30).toFixed(1)} KG
                        </div>
                      </div>
                    );

                    rows.push(
                      <tr key="grand-totals" className="bg-[#0a192f] border-t-2 border-gray-600 text-white-force">
                        <td className="p-3 align-top font-black text-lg text-white-force uppercase tracking-wider">
                          Grand Total Feed
                        </td>
                        <td className="p-3 text-center align-top">
                          <span className="text-xl font-black bg-[#112240] text-white-force px-4 py-2 rounded-lg shadow-md dark:text-white-force">{totalAnimals}</span>
                        </td>
                        <td className="p-3 text-center align-top">{renderTotalBreakdown(grandWandaD)}</td>
                        <td className="p-3 text-center align-top">{renderTotalBreakdown(grandSilageD)}</td>
                        <td className="p-3 text-center align-top">{renderTotalBreakdown(grandBhosaD)}</td>
                        <td className="p-3 text-center align-top">{renderTotalBreakdown(grandGfD)}</td>
                      </tr>
                    );

                    const renderCostBreakdown = (dailyKg: number, costPerKg: number) => {
                      const dCost = dailyKg * costPerKg;
                      return (
                        <div className="flex flex-col gap-1 text-[11px]">
                          <div className="bg-red-50 dark:bg-red-900/30 p-1 rounded font-black text-red-900 border border-red-200">
                            D: {(dCost).toLocaleString()} PKR
                          </div>
                          <div className="bg-red-50/80 dark:bg-red-900/20 p-1 rounded font-bold text-red-800 border border-red-100">
                            W: {(dCost * 7).toLocaleString()} PKR
                          </div>
                          <div className="bg-red-50/50 dark:bg-red-900/10 p-1 rounded font-bold text-red-700">
                            M: {(dCost * 30).toLocaleString()} PKR
                          </div>
                        </div>
                      );
                    };
                    
                    const totalDailyCost = (grandWandaD * estCostWanda) + (grandSilageD * estCostSilage) + (grandBhosaD * estCostStraw) + (grandGfD * estCostGf);

                    rows.push(
                      <tr key="grand-totals-cost" className="bg-red-100/50 dark:bg-red-900/20 border-t-4 border-red-300 dark:border-red-900/50">
                        <td className="p-3 align-top font-black text-lg text-red-900 dark:text-red-300 uppercase tracking-wider">
                          Estimated Cost (PKR)
                        </td>
                        <td className="p-3 text-center align-center">
                          <div className="flex flex-col gap-1 text-[11px]">
                            <div className="bg-red-50 dark:bg-red-900/30 p-1 rounded font-black text-red-900 border border-red-200">
                              Total D: {(totalDailyCost).toLocaleString()}
                            </div>
                            <div className="bg-red-50/80 dark:bg-red-900/20 p-1 rounded font-bold text-red-800 border border-red-100">
                              Total W: {(totalDailyCost * 7).toLocaleString()}
                            </div>
                            <div className="bg-red-50/50 dark:bg-red-900/10 p-1 rounded font-bold text-red-700">
                              Total M: {(totalDailyCost * 30).toLocaleString()}
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-center align-top">{renderCostBreakdown(grandWandaD, estCostWanda)}</td>
                        <td className="p-3 text-center align-top">{renderCostBreakdown(grandSilageD, estCostSilage)}</td>
                        <td className="p-3 text-center align-top">{renderCostBreakdown(grandBhosaD, estCostStraw)}</td>
                        <td className="p-3 text-center align-top">{renderCostBreakdown(grandGfD, estCostGf)}</td>
                      </tr>
                    );

                    return rows;
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal 
        isOpen={!!confirmDeletePlanId}
        title="Delete Feed Plan"
        message="Are you sure you want to delete this feed plan?"
        onConfirm={() => {
          if (confirmDeletePlanId) {
            try {
              deleteFeedPlan(confirmDeletePlanId);
              setConfirmDeletePlanId(null);
              alert("Feed plan deleted successfully.");
            } catch (e) {
              console.error(e);
              alert("Failed to delete feed plan.");
            }
          }
        }}
        onCancel={() => setConfirmDeletePlanId(null)}
      />
      <ConfirmModal 
        isOpen={!!confirmDeleteStockId}
        title="Delete Stock Item"
        message="Are you sure you want to delete this stock item?"
        onConfirm={() => {
          if (confirmDeleteStockId) {
            try {
              deleteFeedStock(confirmDeleteStockId);
              setConfirmDeleteStockId(null);
              alert("Stock item deleted successfully.");
            } catch (e) {
              console.error(e);
              alert("Failed to delete stock item.");
            }
          }
        }}
        onCancel={() => setConfirmDeleteStockId(null)}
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
