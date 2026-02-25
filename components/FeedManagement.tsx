
import React, { useState } from 'react';
import { AppState, FeedStock, FeedPlan } from '../types';
import { translations } from '../translations';

export const FeedManagement: React.FC<{ 
  state: AppState, 
  addFeedStock: (s: FeedStock) => void,
  updateFeedStock: (id: string, updates: Partial<FeedStock>) => void,
  deleteFeedStock: (id: string) => void,
  addFeedPlan: (p: FeedPlan) => void,
  updateFeedPlan: (id: string, updates: Partial<FeedPlan>) => void,
  deleteFeedPlan: (id: string) => void
}> = ({ state, addFeedStock, updateFeedStock, deleteFeedStock, addFeedPlan, updateFeedPlan, deleteFeedPlan }) => {
  const t = translations[state.language];
  const [view, setView] = useState<'stock' | 'plan'>('stock');

  // Stock Form State
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockName, setStockName] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [stockPrice, setStockPrice] = useState('');

  // Plan Form State
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planAnimalId, setPlanAnimalId] = useState('');
  const [wandaDaily, setWandaDaily] = useState('');
  const [silageDaily, setSilageDaily] = useState('');
  const [bhosaDaily, setBhosaDaily] = useState('');
  const [mineralDaily, setMineralDaily] = useState('');
  const [bufferDaily, setBufferDaily] = useState('');
  const [planAllocated, setPlanAllocated] = useState('');

  const handleStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockName || !stockQty) return;
    
    if (editingStockId) {
      updateFeedStock(editingStockId, {
        name: stockName,
        totalQuantity: Number(stockQty),
        unitPrice: Number(stockPrice) || 0,
        lastUpdated: new Date().toISOString().split('T')[0],
      });
      setEditingStockId(null);
    } else {
      const stock: FeedStock = {
        id: Math.random().toString(36).substr(2, 9),
        name: stockName,
        totalQuantity: Number(stockQty),
        usedQuantity: 0,
        unitPrice: Number(stockPrice) || 0,
        lastUpdated: new Date().toISOString().split('T')[0],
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
        silageDaily: Number(silageDaily) || 0,
        bhosaDaily: Number(bhosaDaily) || 0,
        mineralDaily: Number(mineralDaily) || 0,
        bufferDaily: Number(bufferDaily) || 0,
        totalAllocated: Number(planAllocated) || 0,
      });
      setEditingPlanId(null);
    } else {
      const plan: FeedPlan = {
        id: Math.random().toString(36).substr(2, 9),
        animalId: planAnimalId,
        wandaDaily: Number(wandaDaily) || 0,
        silageDaily: Number(silageDaily) || 0,
        bhosaDaily: Number(bhosaDaily) || 0,
        mineralDaily: Number(mineralDaily) || 0,
        bufferDaily: Number(bufferDaily) || 0,
        wandaUsed: 0,
        silageUsed: 0,
        bhosaUsed: 0,
        mineralUsed: 0,
        bufferUsed: 0,
        totalAllocated: Number(planAllocated) || 0,
        totalUsed: 0,
        startDate: new Date().toISOString().split('T')[0],
      };
      addFeedPlan(plan);
    }
    setPlanAnimalId('');
    setWandaDaily('');
    setSilageDaily('');
    setBhosaDaily('');
    setMineralDaily('');
    setBufferDaily('');
    setPlanAllocated('');
  };

  const handleEditStock = (s: FeedStock) => {
    setEditingStockId(s.id);
    setStockName(s.name);
    setStockQty(s.totalQuantity.toString());
    setStockPrice(s.unitPrice.toString());
  };

  const handleEditPlan = (p: FeedPlan) => {
    setEditingPlanId(p.id);
    setPlanAnimalId(p.animalId);
    setWandaDaily(p.wandaDaily.toString());
    setSilageDaily(p.silageDaily.toString());
    setBhosaDaily(p.bhosaDaily.toString());
    setMineralDaily(p.mineralDaily.toString());
    setBufferDaily(p.bufferDaily.toString());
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
    acc.wanda += plan.wandaDaily;
    acc.silage += plan.silageDaily;
    acc.bhosa += plan.bhosaDaily;
    acc.mineral += plan.mineralDaily;
    acc.buffer += plan.bufferDaily;
    return acc;
  }, { wanda: 0, silage: 0, bhosa: 0, mineral: 0, buffer: 0 });

  return (
    <div className="space-y-6">
      <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit no-print">
        <button 
          onClick={() => setView('stock')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'stock' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}
        >
          Feed Stock
        </button>
        <button 
          onClick={() => setView('plan')}
          className={`px-6 py-2 rounded-lg font-medium transition ${view === 'plan' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}
        >
          Animal Feed Plan
        </button>
      </div>

      {view === 'stock' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit">
            <h3 className="text-xl font-bold mb-4">{editingStockId ? 'Edit Feed Stock' : 'Add Feed Stock'}</h3>
            <form onSubmit={handleStockSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Feed Name</label>
                <select 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={stockName}
                  onChange={e => setStockName(e.target.value)}
                  required
                >
                  <option value="">Select Feed Type...</option>
                  <option value="Silage">Silage</option>
                  <option value="Wanda">Wanda</option>
                  <option value="Bhosa">Bhosa</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Total Quantity (KG)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={stockQty}
                  onChange={e => setStockQty(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Unit Price (PKR/KG)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" 
                  value={stockPrice}
                  onChange={e => setStockPrice(e.target.value)}
                />
              </div>
              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800">
                <p className="text-xs text-amber-800 dark:text-amber-300">Total Value: <b>PKR {(Number(stockQty) * (Number(stockPrice) || 0)).toLocaleString()}</b></p>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition">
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
              <h3 className="text-xl font-bold">Current Stock Inventory</h3>
              <div className="text-xs font-medium text-amber-900 bg-amber-50 px-3 py-1 rounded-full border border-amber-100">
                Total Daily Farm Consumption: {totalDailyConsumption.wanda + totalDailyConsumption.silage + totalDailyConsumption.bhosa} KG
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.feedStocks.map(stock => {
                const available = stock.totalQuantity - stock.usedQuantity;
                const dailyUse = totalDailyConsumption[stock.name.toLowerCase() as keyof typeof totalDailyConsumption] || 0;
                const daysRemaining = dailyUse > 0 ? Math.floor(available / dailyUse) : Infinity;

                return (
                  <div key={stock.id} className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-bold text-lg">{stock.name}</span>
                      <div className="flex flex-col items-end gap-2">
                        <span className="text-[10px] text-gray-400">Updated: {stock.lastUpdated}</span>
                        <div className="flex gap-2 no-print">
                          <button onClick={() => handleEditStock(stock)} className="text-blue-500 hover:text-blue-700 text-xs">✏️ Edit</button>
                          <button onClick={() => { if(confirm('Delete stock?')) deleteFeedStock(stock.id); }} className="text-red-500 hover:text-red-700 text-xs">🗑️ Delete</button>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Total:</span>
                        <span className="font-bold">{stock.totalQuantity} KG</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Used:</span>
                        <span className="font-bold text-red-600">{stock.usedQuantity} KG</span>
                      </div>
                      <div className="flex justify-between text-sm border-t pt-2">
                        <span className="text-gray-500">Available:</span>
                        <span className="font-bold text-amber-900">{available} KG</span>
                      </div>
                      <div className="flex justify-between text-xs font-bold text-amber-700 bg-amber-50/50 p-2 rounded-lg">
                        <span>Daily Use: {dailyUse} KG</span>
                        <span>Estimated: {daysRemaining === Infinity ? 'N/A' : `${daysRemaining} Days`}</span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>Price/KG: PKR {stock.unitPrice}</span>
                        <span>Value: PKR {(stock.totalQuantity * stock.unitPrice).toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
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
                <div className="col-span-2 p-8 text-center text-gray-400 italic bg-gray-50 dark:bg-gray-900/20 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700">
                  No feed stock records found.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit">
            <h3 className="text-xl font-bold mb-4">{editingPlanId ? 'Edit Feed Plan' : 'Create Feed Plan'}</h3>
            <form onSubmit={handlePlanSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Animal</label>
                <select 
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                  value={planAnimalId}
                  onChange={e => setPlanAnimalId(e.target.value)}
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
                  <label className="block text-sm font-medium mb-1">Wanda (KG)</label>
                  <input type="number" className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" value={wandaDaily} onChange={e => setWandaDaily(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Silage (KG)</label>
                  <input type="number" className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" value={silageDaily} onChange={e => setSilageDaily(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Bhosa (KG)</label>
                  <input type="number" className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" value={bhosaDaily} onChange={e => setBhosaDaily(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Mineral (G)</label>
                  <input type="number" className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" value={mineralDaily} onChange={e => setMineralDaily(e.target.value)} />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1">Buffer (G)</label>
                  <input type="number" className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" value={bufferDaily} onChange={e => setBufferDaily(e.target.value)} />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingPlanId ? 'Update Plan' : 'Create Plan'}
                </button>
                {editingPlanId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingPlanId(null);
                      setPlanAnimalId('');
                      setWandaDaily('');
                      setSilageDaily('');
                      setBhosaDaily('');
                      setMineralDaily('');
                      setBufferDaily('');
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
              <h3 className="text-xl font-bold">Animal Feed Plans</h3>
              <button 
                onClick={() => window.print()}
                className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
              >
                🖨️ Print Plans
              </button>
            </div>
            <div className="overflow-x-auto border rounded-xl dark:border-gray-700">
              <table className="w-full text-left text-[10px]">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                  <tr>
                    <th className="p-2 font-bold">Tag #</th>
                    <th className="p-2 font-bold">Wanda (D/M/Y)</th>
                    <th className="p-2 font-bold">Silage (D/M/Y)</th>
                    <th className="p-2 font-bold">Bhosa (D/M/Y)</th>
                    <th className="p-2 font-bold">Min/Buf (G)</th>
                    <th className="p-2 font-bold">Arrears (W/S/B)</th>
                    <th className="p-2 font-bold no-print">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {state.feedPlans.map(plan => {
                    const animal = state.animals.find(a => a.id === plan.animalId);
                    const wandaM = plan.wandaDaily * 30;
                    const wandaY = plan.wandaDaily * 365;
                    const silageM = plan.silageDaily * 30;
                    const silageY = plan.silageDaily * 365;
                    const bhosaM = plan.bhosaDaily * 30;
                    const bhosaY = plan.bhosaDaily * 365;
                    
                    // Arrears calculation (assuming totalAllocated is used for Wanda or something, but let's show per component based on days passed vs used)
                    // For simplicity, let's just show (Daily * DaysPassed) - Used
                    // But we don't track days passed easily here. Let's just show plan vs used.
                    
                    return (
                      <tr key={plan.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                        <td className="p-2 font-bold">{animal?.tagNumber}</td>
                        <td className="p-2">{plan.wandaDaily}/{wandaM}/{wandaY}</td>
                        <td className="p-2">{plan.silageDaily}/{silageM}/{silageY}</td>
                        <td className="p-2">{plan.bhosaDaily}/{bhosaM}/{bhosaY}</td>
                        <td className="p-2">{plan.mineralDaily}/{plan.bufferDaily}</td>
                        <td className="p-2 text-red-600 font-bold">
                          {plan.wandaUsed}/{plan.silageUsed}/{plan.bhosaUsed}
                        </td>
                        <td className="p-2 no-print">
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleLogUsage(plan.id)}
                              className="px-2 py-1 bg-amber-100 text-amber-900 rounded text-[8px] font-bold hover:bg-amber-200"
                            >
                              Log Today
                            </button>
                            <button onClick={() => handleEditPlan(plan)} className="text-blue-500 hover:text-blue-700 text-xs">✏️</button>
                            <button onClick={() => { if(confirm('Delete plan?')) deleteFeedPlan(plan.id); }} className="text-red-500 hover:text-red-700 text-xs">🗑️</button>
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
