import React, { useState, useMemo, useEffect } from 'react';
import { ConfirmModal } from './ConfirmModal';
import { AppState, WandaIngredient, WandaStockEntry, WandaRateHistory, WandaFormula, WandaProduction } from '../types';
import { translations } from '../translations';
import { PrintPreview } from './PrintPreview';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

interface WandaStockManagementProps {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  addWandaIngredient: (ingredient: WandaIngredient) => void;
  updateWandaIngredient: (id: string, updates: Partial<WandaIngredient>) => void;
  deleteWandaIngredient: (id: string) => void;
  addWandaStockEntry: (entry: WandaStockEntry) => void;
  updateWandaStockEntry: (id: string, updates: Partial<WandaStockEntry>) => void;
  deleteWandaStockEntry: (id: string) => void;
  addWandaRateHistory: (history: WandaRateHistory) => void;
  addWandaFormula: (formula: WandaFormula) => void;
  updateWandaFormula: (id: string, updates: Partial<WandaFormula>) => void;
  deleteWandaFormula: (id: string) => void;
  addWandaProduction: (production: WandaProduction) => void;
  updateWandaProduction: (id: string, updates: Partial<WandaProduction>) => void;
  deleteWandaProduction: (id: string) => void;
}

export const WandaStockManagement: React.FC<WandaStockManagementProps> = ({
  state,
  setState,
  addWandaIngredient,
  updateWandaIngredient,
  deleteWandaIngredient,
  addWandaStockEntry,
  updateWandaStockEntry,
  deleteWandaStockEntry,
  addWandaRateHistory,
  addWandaFormula,
  updateWandaFormula,
  deleteWandaFormula,
  addWandaProduction,
  updateWandaProduction,
  deleteWandaProduction
}) => {
  const t = translations[state.language];
  const [activeSubTab, setActiveSubTab] = useState<'ingredients' | 'rates' | 'stock' | 'formulas' | 'production' | 'reports'>('ingredients');

  const [printConfig, setPrintConfig] = useState<any>(null);

  const ingredients = state.wandaIngredients || [];
  const stockEntries = state.wandaStockEntries || [];
  const rateHistory = state.wandaRateHistory || [];
  const formulas = state.wandaFormulas || [];
  const productions = state.wandaProductions || [];

  // INGREDIENTS STATE
  const [showIngredientModal, setShowIngredientModal] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<WandaIngredient | null>(null);
  const [ingName, setIngName] = useState('');
  const [ingRate, setIngRate] = useState('');
  const [ingMinStock, setIngMinStock] = useState('');

  // STOCK ENTRY STATE
  const [showStockModal, setShowStockModal] = useState(false);
  const [editingStockEntry, setEditingStockEntry] = useState<WandaStockEntry | null>(null);
  const [stockDate, setStockDate] = useState(getLocalDateString().split('T')[0]);
  const [stockIngredientId, setStockIngredientId] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [stockRate, setStockRate] = useState('');

  // FORMULA STATE
  const [showFormulaModal, setShowFormulaModal] = useState(false);
  const [editingFormula, setEditingFormula] = useState<WandaFormula | null>(null);
  const [formulaNumber, setFormulaNumber] = useState('');
  const [formulaName, setFormulaName] = useState('');
  const [formulaBaseUnit, setFormulaBaseUnit] = useState('100');
  const [formulaIngredients, setFormulaIngredients] = useState<{ ingredientId: string, quantity: string }[]>([]);

  // PRODUCTION STATE
  const [showProductionModal, setShowProductionModal] = useState(false);
  const [prodDate, setProdDate] = useState(getLocalDateString().split('T')[0]);
  const [prodFormulaId, setProdFormulaId] = useState('');
  const [prodKg, setProdKg] = useState('');

  // REPORTS STATE
  const [reportType, setReportType] = useState<'production' | 'stock' | 'rate'>('production');
  const [prodFilterValue, setProdFilterValue] = useState(getLocalDateString().slice(0, 7));
  const [prodFilterType, setProdFilterType] = useState<'date' | 'month' | 'year'>('month');
  const [reportView, setReportView] = useState<'production' | 'usage'>('production');
  const [usageFilterType, setUsageFilterType] = useState<'date' | 'month' | 'year'>('month');
  const [usageFilterValue, setUsageFilterValue] = useState(getLocalDateString().slice(0, 7));

  // CONFIRM DIALOG STATE
  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean, title: string, message: string, onConfirm: () => void} | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
  };

  // MERGE DUPLICATE STOCK ENTRIES
  useEffect(() => {
    const duplicatesExist = stockEntries.some((e, i, arr) => arr.findIndex(x => x.ingredientId === e.ingredientId) !== i);
    if (duplicatesExist) {
      const mergedEntries: WandaStockEntry[] = [];
      stockEntries.forEach(entry => {
        const existing = mergedEntries.find(e => e.ingredientId === entry.ingredientId);
        if (existing) {
          existing.quantityIn += entry.quantityIn;
          existing.totalValue += entry.totalValue;
          existing.rate = existing.totalValue / existing.quantityIn;
          if (new Date(entry.date) > new Date(existing.date)) {
            existing.date = entry.date;
          }
        } else {
          mergedEntries.push({ ...entry });
        }
      });
      setState(prev => ({ ...prev, wandaStockEntries: mergedEntries }));
    }
  }, [stockEntries, setState]);

  // HANDLERS
  const handleSaveIngredient = () => {
    setErrorMessage(null);
    if (!ingName || !ingRate || !ingMinStock) return setErrorMessage('Please fill all fields');
    
    const newRate = Number(ingRate);
    
    if (editingIngredient) {
      if (editingIngredient.ratePerKg !== newRate) {
        addWandaRateHistory({
          id: Date.now().toString(),
          ingredientId: editingIngredient.id,
          oldRate: editingIngredient.ratePerKg,
          newRate: newRate,
          date: getLocalDateString()
        });
      }
      updateWandaIngredient(editingIngredient.id, {
        name: ingName,
        ratePerKg: newRate,
        minStockLevel: Number(ingMinStock)
      });
    } else {
      addWandaIngredient({
        id: Date.now().toString(),
        name: ingName,
        unit: 'KG',
        ratePerKg: newRate,
        minStockLevel: Number(ingMinStock),
        currentStock: 0
      });
    }
    setShowIngredientModal(false);
  };

  const handleSaveStock = () => {
    setErrorMessage(null);
    if (!stockDate || !stockIngredientId || !stockQuantity || !stockRate) return setErrorMessage('Please fill all fields');
    
    if (editingStockEntry) {
      updateWandaStockEntry(editingStockEntry.id, {
        date: stockDate,
        ingredientId: stockIngredientId,
        quantityIn: Number(stockQuantity),
        rate: Number(stockRate),
        totalValue: Number(stockQuantity) * Number(stockRate)
      });
    } else {
      const existingEntry = stockEntries.find(e => e.ingredientId === stockIngredientId);
      if (existingEntry) {
        const newQuantity = existingEntry.quantityIn + Number(stockQuantity);
        const newTotalValue = existingEntry.totalValue + (Number(stockQuantity) * Number(stockRate));
        const newRate = newTotalValue / newQuantity;
        
        updateWandaStockEntry(existingEntry.id, {
          date: stockDate,
          quantityIn: newQuantity,
          rate: newRate,
          totalValue: newTotalValue
        });
      } else {
        addWandaStockEntry({
          id: Date.now().toString(),
          date: stockDate,
          ingredientId: stockIngredientId,
          quantityIn: Number(stockQuantity),
          rate: Number(stockRate),
          totalValue: Number(stockQuantity) * Number(stockRate)
        });
      }
    }
    
    // Also update ingredient rate
    const ing = ingredients.find(i => i.id === stockIngredientId);
    if (ing && ing.ratePerKg !== Number(stockRate)) {
      addWandaRateHistory({
        id: Date.now().toString(),
        ingredientId: ing.id,
        oldRate: ing.ratePerKg,
        newRate: Number(stockRate),
        date: stockDate
      });
      updateWandaIngredient(ing.id, { ratePerKg: Number(stockRate) });
    }
    
    setShowStockModal(false);
  };

  const handleSaveFormula = () => {
    setErrorMessage(null);
    if (!formulaNumber || !formulaName || !formulaBaseUnit || formulaIngredients.length === 0) return setErrorMessage('Please fill all fields');
    
    const validIngredients = formulaIngredients.filter(fi => fi.ingredientId && fi.quantity).map(fi => ({
      ingredientId: fi.ingredientId,
      quantity: Number(fi.quantity)
    }));

    if (validIngredients.length === 0) return setErrorMessage('Please add valid ingredients');

    if (editingFormula) {
      updateWandaFormula(editingFormula.id, {
        formulaNumber,
        name: formulaName,
        baseUnit: Number(formulaBaseUnit),
        ingredients: validIngredients
      });
    } else {
      addWandaFormula({
        id: Date.now().toString(),
        formulaNumber,
        name: formulaName,
        baseUnit: Number(formulaBaseUnit),
        ingredients: validIngredients
      });
    }
    setShowFormulaModal(false);
  };

  const handleSaveProduction = () => {
    setErrorMessage(null);
    if (!prodDate || !prodFormulaId || !prodKg) return setErrorMessage('Please fill all fields');
    
    const formula = formulas.find(f => f.id === prodFormulaId);
    if (!formula) return setErrorMessage('Formula not found');

    const multiplier = Number(prodKg) / formula.baseUnit;
    let totalCost = 0;

    // Check stock availability
    for (const fi of formula.ingredients) {
      const ing = ingredients.find(i => i.id === fi.ingredientId);
      if (!ing) return setErrorMessage('Ingredient not found');
      const required = fi.quantity * multiplier;
      if (ing.currentStock < required) {
        return setErrorMessage(`Not enough stock for ${ing.name}. Required: ${required.toFixed(2)} KG, Available: ${ing.currentStock.toFixed(2)} KG`);
      }
      totalCost += required * ing.ratePerKg;
    }

    addWandaProduction({
      id: Date.now().toString(),
      date: prodDate,
      formulaId: prodFormulaId,
      producedKg: Number(prodKg),
      totalCost: totalCost,
      costPerKg: totalCost / Number(prodKg)
    });
    
    setShowProductionModal(false);
  };

  const printIngredients = () => {
    setPrintConfig({
      title: 'Wanda Ingredients & Stock',
      columns: [
        { header: 'Name', field: 'name' },
        { header: 'Unit', field: 'unit' },
        { header: 'Rate/KG', field: 'ratePerKg' },
        { header: 'Min Stock', field: 'minStockLevel' },
        { header: 'Current Stock', field: 'currentStock' },
        { header: 'Status', field: 'status' }
      ],
      data: ingredients.map(i => ({
        ...i,
        status: i.currentStock < i.minStockLevel ? 'Low Stock' : 'OK'
      }))
    });
  };


  const filteredProductions = productions.filter(p => {
    if (prodFilterType === 'date') return p.date === prodFilterValue;
    if (prodFilterType === 'month') return p.date.startsWith(prodFilterValue.slice(0, 7));
    if (prodFilterType === 'year') return p.date.startsWith(prodFilterValue.slice(0, 4));
    return true;
  });

  const printProductionReport = () => {
    const filtered = filteredProductions;
    setPrintConfig({
      title: `Wanda Production Report - ${prodFilterType === 'date' ? prodFilterValue : prodFilterType === 'month' ? prodFilterValue.slice(0, 7) : prodFilterValue.slice(0, 4)}`,
      columns: [
        { header: 'Date', field: 'date', format: (v: string) => formatDate(v) },
        { header: 'Formula', field: 'formulaName' },
        { header: 'Produced (KG)', field: 'producedKg' },
        { header: 'Cost/KG', field: 'costPerKg', format: (v: number) => v.toFixed(2) },
        { header: 'Cost/40KG', field: 'costPer40Kg', format: (v: number) => v.toFixed(2) },
        { header: 'Total Cost', field: 'totalCost', format: (v: number) => v.toFixed(2) }
      ],
      data: filtered.map(p => ({
        ...p,
        formulaName: formulas.find(f => f.id === p.formulaId)?.name || 'Unknown',
        costPer40Kg: p.costPerKg * 40
      })),
      summary: [
        { label: 'Total Produced (KG)', value: filtered.reduce((sum, p) => sum + p.producedKg, 0).toFixed(2) },
        { label: 'Total Cost', value: filtered.reduce((sum, p) => sum + p.totalCost, 0).toFixed(2) }
      ]
    });
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-white-force flex items-center gap-2">
          <span className="text-3xl">🏭</span> <span>Wanda Stock Management</span>
        </h2>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto gap-2 mb-6 pb-2">
        {['ingredients', 'rates', 'stock', 'formulas', 'production', 'reports'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveSubTab(tab as any)}
            className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-all ${
              activeSubTab === tab 
                ? 'bg-amber-900 text-white-force shadow-md' 
                : 'bg-[#112240] text-white-force hover:bg-amber-50 dark:hover:bg-gray-700'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* INGREDIENTS TAB */}
      {activeSubTab === 'ingredients' && (
        <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Ingredient Master</h3>
            <div className="flex gap-2">
              <button onClick={() => {
                const csv = [
                  ['Name', 'Unit', 'Rate/KG', 'Min Stock', 'Current Stock', 'Status'],
                  ...ingredients.map(i => [i.name, i.unit, i.ratePerKg, i.minStockLevel, i.currentStock, i.currentStock < i.minStockLevel ? 'Low Stock' : 'OK'])
                ].map(row => row.join(',')).join('\n');
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `wanda-ingredients-stock.csv`;
                a.click();
              }} className="px-4 py-2 bg-green-700 text-white-force rounded-lg font-bold hover:bg-green-800">📥 Export CSV</button>
              <button onClick={printIngredients} className="px-4 py-2 bg-gray-100 text-gray-800 rounded-lg font-bold hover:bg-gray-200">🖨️ Print</button>
              <button onClick={() => {
                setEditingIngredient(null);
                setIngName(''); setIngRate(''); setIngMinStock('');
                setErrorMessage(null);
                setShowIngredientModal(true);
              }} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg font-bold hover:bg-amber-800">+ Add Ingredient</button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0a192f]  border-b ">
                <tr>
                  <th className="p-3 font-bold">Name</th>
                  <th className="p-3 font-bold">Rate/KG</th>
                  <th className="p-3 font-bold">Min Stock</th>
                  <th className="p-3 font-bold">Current Stock</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {ingredients.map(ing => (
                  <tr key={ing.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                    <td className="p-3 font-medium">{ing.name}</td>
                    <td className="p-3">{ing.ratePerKg.toFixed(2)}</td>
                    <td className="p-3">{ing.minStockLevel} KG</td>
                    <td className="p-3 font-bold">{ing.currentStock.toFixed(2)} KG</td>
                    <td className="p-3">
                      {ing.currentStock < ing.minStockLevel ? (
                        <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold animate-pulse">Low Stock 🚨</span>
                      ) : (
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">OK</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <button onClick={() => {
                        setEditingIngredient(ing);
                        setIngName(ing.name);
                        setIngRate(ing.ratePerKg.toString());
                        setIngMinStock(ing.minStockLevel.toString());
                        setErrorMessage(null);
                        setShowIngredientModal(true);
                      }} className="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                      <button onClick={() => {
                        setConfirmDialog({
                          isOpen: true,
                          title: 'Delete Ingredient',
                          message: 'Are you sure you want to delete this ingredient?',
                          onConfirm: () => {
                            deleteWandaIngredient(ing.id);
                            setConfirmDialog(null);
                          }
                        });
                      }} className="text-red-600 hover:text-red-800">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RATES TAB */}
      {activeSubTab === 'rates' && (
        <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Manual Rate List</h3>
            <p className="text-sm text-white-force">Updating rates here will automatically update the cost of all formulas.</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0a192f]  border-b ">
                <tr>
                  <th className="p-3 font-bold">Ingredient Name</th>
                  <th className="p-3 font-bold">Current Rate/KG</th>
                  <th className="p-3 font-bold">Update Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {ingredients.map(ing => (
                  <tr key={ing.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                    <td className="p-3 font-medium">{ing.name}</td>
                    <td className="p-3">{ing.ratePerKg.toFixed(2)}</td>
                    <td className="p-3">
                      <div className="flex gap-2 items-center">
                        <input 
                          type="number" 
                          defaultValue={ing.ratePerKg} 
                          id={`rate-${ing.id}`}
                          className="w-24 p-1 border rounded  "
                        />
                        <button 
                          onClick={() => {
                            const input = document.getElementById(`rate-${ing.id}`) as HTMLInputElement;
                            const newRate = Number(input.value);
                            if (newRate > 0 && newRate !== ing.ratePerKg) {
                              addWandaRateHistory({
                                id: Date.now().toString(),
                                ingredientId: ing.id,
                                oldRate: ing.ratePerKg,
                                newRate: newRate,
                                date: getLocalDateString()
                              });
                              updateWandaIngredient(ing.id, { ratePerKg: newRate });
                              // Rate updated successfully
                            }
                          }}
                          className="px-3 py-1 bg-amber-900 text-white-force rounded font-bold hover:bg-amber-800 text-xs"
                        >
                          Update
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STOCK ENTRY TAB */}
      {activeSubTab === 'stock' && (
        <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Stock Entries</h3>
            <button onClick={() => {
              setEditingStockEntry(null);
              setStockDate(getLocalDateString().split('T')[0]);
              setStockIngredientId(''); setStockQuantity(''); setStockRate('');
              setErrorMessage(null);
              setShowStockModal(true);
            }} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg font-bold hover:bg-amber-800">+ Add Stock</button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0a192f]  border-b ">
                <tr>
                  <th className="p-3 font-bold">Date</th>
                  <th className="p-3 font-bold">Ingredient</th>
                  <th className="p-3 font-bold">Quantity (KG)</th>
                  <th className="p-3 font-bold">Used Stock</th>
                  <th className="p-3 font-bold">Available Stock</th>
                  <th className="p-3 font-bold">Rate</th>
                  <th className="p-3 font-bold">Amount</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {stockEntries.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(entry => {
                  const ing = ingredients.find(i => i.id === entry.ingredientId);
                  const formattedDate = formatDate(entry.date);
                  const availableStock = ing?.currentStock || 0;
                  const usedStock = entry.quantityIn - availableStock;
                  return (
                    <tr key={entry.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                      <td className="p-3">{formattedDate}</td>
                      <td className="p-3 font-medium">{ing?.name || 'Unknown'}</td>
                      <td className="p-3">{entry.quantityIn.toFixed(2)}</td>
                      <td className="p-3 text-red-600 font-medium">{usedStock > 0 ? usedStock.toFixed(2) : '0.00'}</td>
                      <td className="p-3 text-green-600 font-bold">{availableStock.toFixed(2)}</td>
                      <td className="p-3">{entry.rate.toFixed(2)}</td>
                      <td className="p-3 font-bold">{entry.totalValue.toFixed(2)}</td>
                      <td className="p-3 text-right">
                        <button onClick={() => {
                          setEditingStockEntry(entry);
                          setStockDate(entry.date);
                          setStockIngredientId(entry.ingredientId);
                          setStockQuantity(entry.quantityIn.toString());
                          setStockRate(entry.rate.toString());
                          setErrorMessage(null);
                          setShowStockModal(true);
                        }} className="text-blue-600 hover:text-blue-800 mr-3">Edit</button>
                        <button onClick={() => {
                          setConfirmDialog({
                            isOpen: true,
                            title: 'Delete Stock Entry',
                            message: 'Are you sure you want to delete this entry? This will reduce the current stock.',
                            onConfirm: () => {
                              deleteWandaStockEntry(entry.id);
                              setConfirmDialog(null);
                            }
                          });
                        }} className="text-red-600 hover:text-red-800">Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-[#0a192f]  border-t ">
                <tr>
                  <td colSpan={2} className="p-3 font-bold text-right">Grand Total:</td>
                  <td className="p-3 font-bold text-blue-900 dark:text-blue-400">
                    {stockEntries.reduce((sum, entry) => sum + entry.quantityIn, 0).toFixed(2)} KG
                  </td>
                  <td className="p-3 font-bold text-red-900 dark:text-red-400">
                    {stockEntries.reduce((sum, entry) => {
                      const ing = ingredients.find(i => i.id === entry.ingredientId);
                      return sum + (entry.quantityIn - (ing?.currentStock || 0));
                    }, 0).toFixed(2)} KG
                  </td>
                  <td className="p-3 font-bold text-green-900 dark:text-green-400">
                    {stockEntries.reduce((sum, entry) => {
                      const ing = ingredients.find(i => i.id === entry.ingredientId);
                      return sum + (ing?.currentStock || 0);
                    }, 0).toFixed(2)} KG
                  </td>
                  <td className="p-3 font-bold text-right">Amount Total:</td>
                  <td className="p-3 font-bold text-amber-900 dark:text-amber-400">
                    {stockEntries.reduce((sum, entry) => sum + entry.totalValue, 0).toFixed(2)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* FORMULAS TAB */}
      {activeSubTab === 'formulas' && (
        <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Formulas</h3>
            <button onClick={() => {
              setEditingFormula(null);
              setFormulaNumber(''); setFormulaName(''); setFormulaBaseUnit('100'); setFormulaIngredients([]);
              setErrorMessage(null);
              setShowFormulaModal(true);
            }} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg font-bold hover:bg-amber-800">+ Create Formula</button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {formulas.map(formula => {
              const totalCost = formula.ingredients.reduce((sum, fi) => {
                const ing = ingredients.find(i => i.id === fi.ingredientId);
                return sum + (ing ? ing.ratePerKg * fi.quantity : 0);
              }, 0);
              const totalQuantity = formula.ingredients.reduce((sum, fi) => sum + fi.quantity, 0);
              const totalIngredients = formula.ingredients.length;
              
              return (
                <div key={formula.id} className="border  rounded-xl p-4 hover:shadow-md transition">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-bold text-lg">{formula.formulaNumber} - {formula.name}</h4>
                      <p className="text-sm text-white-force">Base: {formula.baseUnit} KG</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => {
                        setEditingFormula(formula);
                        setFormulaNumber(formula.formulaNumber);
                        setFormulaName(formula.name);
                        setFormulaBaseUnit(formula.baseUnit.toString());
                        setFormulaIngredients(formula.ingredients.map(i => ({ ingredientId: i.ingredientId, quantity: i.quantity.toString() })));
                        setErrorMessage(null);
                        setShowFormulaModal(true);
                      }} className="text-blue-600 hover:text-blue-800 text-sm">Edit</button>
                      <button onClick={() => {
                        setConfirmDialog({
                          isOpen: true,
                          title: 'Delete Formula',
                          message: 'Are you sure you want to delete this formula?',
                          onConfirm: () => {
                            deleteWandaFormula(formula.id);
                            setConfirmDialog(null);
                          }
                        });
                      }} className="text-red-600 hover:text-red-800 text-sm">Delete</button>
                    </div>
                  </div>
                  <div className="bg-[#0a192f]  rounded-lg p-3 text-sm mb-3">
                    {formula.ingredients.map((fi, idx) => {
                      const ing = ingredients.find(i => i.id === fi.ingredientId);
                      return (
                        <div key={idx} className="flex justify-between py-1 border-b last:border-0 ">
                          <span>{ing?.name || 'Unknown'}</span>
                          <span className="font-medium">{fi.quantity} KG</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 text-sm">
                    <div className="flex justify-between py-1">
                      <span className="text-gray-600 ">Total Ingredients:</span>
                      <span className="font-bold">{totalIngredients}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-gray-600 ">Total Quantity:</span>
                      <span className="font-bold text-blue-700 dark:text-blue-400">{totalQuantity.toFixed(2)} KG</span>
                    </div>
                    <div className="flex justify-between py-1 border-t border-amber-200 dark:border-amber-800 mt-1 pt-1">
                      <span className="font-bold text-amber-900 dark:text-amber-500">Grand Total (Est. Cost):</span>
                      <span className="font-bold text-amber-900 dark:text-amber-500">Rs {totalCost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="font-bold text-green-700 dark:text-green-500">Rate per KG:</span>
                      <span className="font-bold text-green-700 dark:text-green-500">Rs {(totalQuantity > 0 ? totalCost / totalQuantity : 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PRODUCTION TAB */}
      {activeSubTab === 'production' && (
        <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Wanda Production</h3>
            <button onClick={() => {
              setProdDate(getLocalDateString().split('T')[0]);
              setProdFormulaId(''); setProdKg('');
              setErrorMessage(null);
              setShowProductionModal(true);
            }} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg font-bold hover:bg-amber-800">+ New Production</button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0a192f]  border-b ">
                <tr>
                  <th className="p-3 font-bold">Date</th>
                  <th className="p-3 font-bold">Formula</th>
                  <th className="p-3 font-bold">Produced (KG)</th>
                  <th className="p-3 font-bold">Cost / KG</th>
                  <th className="p-3 font-bold">Cost / 40 KG</th>
                  <th className="p-3 font-bold">Total Cost</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {productions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(prod => {
                  const formula = formulas.find(f => f.id === prod.formulaId);
                  return (
                    <tr key={prod.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                      <td className="p-3">{formatDate(prod.date)}</td>
                      <td className="p-3 font-medium">{formula?.name || 'Unknown'}</td>
                      <td className="p-3 font-bold text-green-600">{prod.producedKg} KG</td>
                      <td className="p-3">{prod.costPerKg.toFixed(2)}</td>
                      <td className="p-3">{(prod.costPerKg * 40).toFixed(2)}</td>
                      <td className="p-3 font-bold">{prod.totalCost.toFixed(2)}</td>
                      <td className="p-3 text-right">
                        <button onClick={() => {
                          setConfirmDialog({
                            isOpen: true,
                            title: 'Delete Production',
                            message: 'Are you sure you want to delete this production? This will restore the ingredient stock.',
                            onConfirm: () => {
                              deleteWandaProduction(prod.id);
                              setConfirmDialog(null);
                            }
                          });
                        }} className="text-red-600 hover:text-red-800">Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORTS TAB */}
      {activeSubTab === 'reports' && (
        <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 text-white-force dark:text-white-force">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div className="flex items-center gap-4">
              <h3 className="text-xl font-bold">Reports</h3>
              <div className="flex bg-[#0a192f] rounded-lg p-1">
                <button 
                  onClick={() => setReportView('production')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${reportView === 'production' ? 'bg-[#112240]  shadow-sm text-amber-500' : 'text-white-force'}`}
                >
                  Production
                </button>
                <button 
                  onClick={() => setReportView('usage')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${reportView === 'usage' ? 'bg-[#112240]  shadow-sm text-amber-500' : 'text-white-force'}`}
                >
                  Stock Usage
                </button>
              </div>
            </div>

            {reportView === 'production' ? (
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-1 bg-white border border-gray-200 text-black p-1 rounded-lg">
                  {(['date', 'month', 'year'] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => setProdFilterType(mode)}
                      className={`px-3 py-1 rounded-md text-sm transition-colors ${prodFilterType === mode ? 'bg-blue-100 shadow-sm font-bold text-blue-800' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
                {prodFilterType === 'date' && (
                  <input type="date" value={prodFilterValue} onChange={e => setProdFilterValue(e.target.value)} className="p-2 border rounded-lg bg-white text-black" style={{ color: 'black', backgroundColor: 'white' }} />
                )}
                {prodFilterType === 'month' && (
                  <input type="month" value={prodFilterValue.slice(0, 7)} onChange={e => setProdFilterValue(e.target.value + '-01')} className="p-2 border rounded-lg bg-white text-black" style={{ color: 'black', backgroundColor: 'white' }} />
                )}
                {prodFilterType === 'year' && (
                  <select value={prodFilterValue.slice(0, 4)} onChange={e => setProdFilterValue(e.target.value + '-01-01')} className="p-2 border rounded-lg bg-white text-black" style={{ color: 'black', backgroundColor: 'white' }}>
                    {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                )}
                <button onClick={() => {
                  const filtered = filteredProductions;
                  const csv = [
                    ['Date', 'Formula', 'Produced (KG)', 'Cost/KG', 'Cost/40KG', 'Total Cost'],
                    ...filtered.map(p => {
                      const formula = formulas.find(f => f.id === p.formulaId);
                      return [formatDate(p.date), formula?.name || 'Unknown', p.producedKg, p.costPerKg.toFixed(2), (p.costPerKg * 40).toFixed(2), p.totalCost.toFixed(2)];
                    })
                  ].map(row => row.join(',')).join('\n');
                  const blob = new Blob([csv], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `wanda-production-${prodFilterType === "date" ? prodFilterValue : prodFilterType === "month" ? prodFilterValue.slice(0, 7) : prodFilterValue.slice(0, 4)}.csv`;
                  a.click();
                }} className="px-4 py-2 bg-green-700 text-white-force rounded-lg font-bold hover:bg-green-800">📥 Export CSV</button>
                <button onClick={printProductionReport} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg font-bold hover:bg-amber-800">🖨️ Print Production</button>
              </div>
            ) : (
              <div className="flex gap-4 items-center">
                <select 
                  value={usageFilterType} 
                  onChange={e => {
                    setUsageFilterType(e.target.value as any);
                    const now = new Date();
                    if (e.target.value === 'date') setUsageFilterValue(now.toISOString().split('T')[0]);
                    if (e.target.value === 'month') setUsageFilterValue(now.toISOString().slice(0, 7));
                    if (e.target.value === 'year') setUsageFilterValue(now.getFullYear().toString());
                  }}
                  className="p-2 border rounded-lg  "
                >
                  <option value="date">Daily</option>
                  <option value="month">Monthly</option>
                  <option value="year">Yearly</option>
                </select>
                <input 
                  type={usageFilterType === 'date' ? 'date' : usageFilterType === 'month' ? 'month' : 'number'} 
                  value={usageFilterValue}
                  onChange={e => setUsageFilterValue(e.target.value)}
                  placeholder={usageFilterType === 'year' ? 'YYYY' : ''}
                  className="p-2 border rounded-lg   w-40"
                />
              </div>
            )}
          </div>
          
          {reportView === 'production' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-100 dark:border-blue-800 text-white-force dark:text-white-force">
                  <h4 className="text-blue-800 dark:text-blue-300 font-bold mb-2">Total Produced {prodFilterType === "date" ? "This Date" : prodFilterType === "month" ? "This Month" : "This Year"}</h4>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                    {filteredProductions.reduce((sum, p) => sum + p.producedKg, 0)} KG
                  </p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-100 dark:border-green-800">
                  <h4 className="text-green-800 dark:text-green-300 font-bold mb-2">Total Cost {prodFilterType === "date" ? "This Date" : prodFilterType === "month" ? "This Month" : "This Year"}</h4>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">
                    {filteredProductions.reduce((sum, p) => sum + p.totalCost, 0).toFixed(2)}
                  </p>
                </div>
                <div className="bg-amber-50 dark:bg-amber-900/20 p-6 rounded-xl border border-amber-100 dark:border-amber-800">
                  <h4 className="text-amber-800 dark:text-amber-300 font-bold mb-2">Avg Cost / KG</h4>
                  <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">
                    {(filteredProductions.reduce((sum, p) => sum + p.totalCost, 0) / 
                     (filteredProductions.reduce((sum, p) => sum + p.producedKg, 0) || 1)).toFixed(2)}
                  </p>
                </div>
              </div>

              <h4 className="font-bold text-lg mb-4">Production Details ({prodFilterType === "date" ? prodFilterValue : prodFilterType === "month" ? prodFilterValue.slice(0, 7) : prodFilterValue.slice(0, 4)})</h4>
              <div className="overflow-x-auto mb-8">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a192f]  border-b ">
                    <tr>
                      <th className="p-3 font-bold">Date</th>
                      <th className="p-3 font-bold">Formula</th>
                      <th className="p-3 font-bold">Produced (KG)</th>
                      <th className="p-3 font-bold">Cost / KG</th>
                      <th className="p-3 font-bold">Cost / 40 KG</th>
                      <th className="p-3 font-bold">Total Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-700">
                    {filteredProductions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(p => {
                      const formula = formulas.find(f => f.id === p.formulaId);
                      return (
                        <tr key={p.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                          <td className="p-3">{formatDate(p.date)}</td>
                          <td className="p-3 font-medium">{formula?.name || 'Unknown'}</td>
                          <td className="p-3 font-bold text-green-600">{p.producedKg} KG</td>
                          <td className="p-3">{p.costPerKg.toFixed(2)}</td>
                          <td className="p-3">{(p.costPerKg * 40).toFixed(2)}</td>
                          <td className="p-3 font-bold">{p.totalCost.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                    {filteredProductions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-white-force">No production records found for {prodFilterType === "date" ? "this date" : prodFilterType === "month" ? "this month" : "this year"}.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <h4 className="font-bold text-lg mb-4">Rate History</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a192f]  border-b ">
                    <tr>
                      <th className="p-3 font-bold">Date</th>
                      <th className="p-3 font-bold">Ingredient</th>
                      <th className="p-3 font-bold">Old Rate</th>
                      <th className="p-3 font-bold">New Rate</th>
                      <th className="p-3 font-bold">Difference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-700">
                    {rateHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(h => {
                      const ing = ingredients.find(i => i.id === h.ingredientId);
                      const diff = h.newRate - h.oldRate;
                      return (
                        <tr key={h.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                          <td className="p-3">{formatDate(h.date)}</td>
                          <td className="p-3 font-medium">{ing?.name || 'Unknown'}</td>
                          <td className="p-3">{h.oldRate.toFixed(2)}</td>
                          <td className="p-3">{h.newRate.toFixed(2)}</td>
                          <td className={`p-3 font-bold ${diff > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {diff > 0 ? '+' : ''}{diff.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {reportView === 'usage' && (
            <>
              <h4 className="font-bold text-lg mb-4">Ingredient Usage & Stock Balance ({usageFilterValue})</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a192f]  border-b ">
                    <tr>
                      <th className="p-3 font-bold">Ingredient</th>
                      <th className="p-3 font-bold text-blue-600">Purchased (IN)</th>
                      <th className="p-3 font-bold text-red-600">Used (OUT)</th>
                      <th className="p-3 font-bold text-green-600">Current Available Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-700">
                    {ingredients.map(ing => {
                      const purchased = stockEntries
                        .filter(e => e.ingredientId === ing.id && e.date.startsWith(usageFilterValue))
                        .reduce((sum, e) => sum + e.quantityIn, 0);

                      const used = productions
                        .filter(p => p.date.startsWith(usageFilterValue))
                        .reduce((sum, p) => {
                          const formula = formulas.find(f => f.id === p.formulaId);
                          if (!formula) return sum;
                          const fi = formula.ingredients.find(i => i.ingredientId === ing.id);
                          if (!fi) return sum;
                          const multiplier = p.producedKg / formula.baseUnit;
                          return sum + (fi.quantity * multiplier);
                        }, 0);

                      return (
                        <tr key={ing.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-700">
                          <td className="p-3 font-medium">{ing.name}</td>
                          <td className="p-3 font-bold text-blue-600">{purchased > 0 ? `+${purchased.toFixed(2)} KG` : '-'}</td>
                          <td className="p-3 font-bold text-red-600">{used > 0 ? `-${used.toFixed(2)} KG` : '-'}</td>
                          <td className="p-3 font-bold text-green-600">{ing.currentStock.toFixed(2)} KG</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* MODALS */}
      {showIngredientModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#112240]  rounded-2xl p-6 w-full max-w-md text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingIngredient ? 'Edit Ingredient' : 'Add Ingredient'}</h3>
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm font-bold">
                {errorMessage}
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Name</label>
                <input type="text" value={ingName} onChange={e => setIngName(e.target.value)} className="w-full p-2 border rounded-lg   text-white-force " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Rate per KG</label>
                <input type="number" value={ingRate} onChange={e => setIngRate(e.target.value)} className="w-full p-2 border rounded-lg   text-white-force " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Minimum Stock Level (KG)</label>
                <input type="number" value={ingMinStock} onChange={e => setIngMinStock(e.target.value)} className="w-full p-2 border rounded-lg   text-white-force " />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => {
                setShowIngredientModal(false);
                setErrorMessage(null);
              }} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleSaveIngredient} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg hover:bg-amber-800">Save</button>
            </div>
          </div>
        </div>
      )}

      {showStockModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#112240]  rounded-2xl p-6 w-full max-w-md text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingStockEntry ? 'Edit Stock Entry' : 'Add Stock Entry'}</h3>
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm font-bold">
                {errorMessage}
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Date</label>
                <input type="date" value={stockDate} onChange={e => setStockDate(e.target.value)} className="w-full p-2 border rounded-lg  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Ingredient</label>
                <select value={stockIngredientId} onChange={e => {
                  setStockIngredientId(e.target.value);
                  const ing = ingredients.find(i => i.id === e.target.value);
                  if (ing) setStockRate(ing.ratePerKg.toString());
                }} className="w-full p-2 border rounded-lg  ">
                  <option value="">Select Ingredient</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Quantity IN (KG)</label>
                <input type="number" value={stockQuantity} onChange={e => setStockQuantity(e.target.value)} className="w-full p-2 border rounded-lg  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Rate</label>
                <input type="number" value={stockRate} onChange={e => setStockRate(e.target.value)} className="w-full p-2 border rounded-lg  " />
              </div>
              {stockQuantity && stockRate && (
                <div className="p-3 bg-[#0a192f]  rounded-lg font-bold">
                  Total Value: {(Number(stockQuantity) * Number(stockRate)).toFixed(2)}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => {
                setShowStockModal(false);
                setErrorMessage(null);
              }} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleSaveStock} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg hover:bg-amber-800">Save</button>
            </div>
          </div>
        </div>
      )}

      {showFormulaModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#112240]  rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingFormula ? 'Edit Formula' : 'Create Formula'}</h3>
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm font-bold">
                {errorMessage}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-sm font-bold mb-1">Formula Number</label>
                <input type="text" value={formulaNumber} onChange={e => setFormulaNumber(e.target.value)} className="w-full p-2 border rounded-lg  " placeholder="e.g. F-01" />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Name</label>
                <input type="text" value={formulaName} onChange={e => setFormulaName(e.target.value)} className="w-full p-2 border rounded-lg  " placeholder="e.g. Milking Cow Wanda" />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Base Unit (KG)</label>
                <input type="number" value={formulaBaseUnit} onChange={e => setFormulaBaseUnit(e.target.value)} className="w-full p-2 border rounded-lg  " />
              </div>
            </div>

            <h4 className="font-bold mb-2">Ingredients</h4>
            <div className="space-y-2 mb-4">
              {formulaIngredients.map((fi, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <select value={fi.ingredientId} onChange={e => {
                    const newArr = [...formulaIngredients];
                    newArr[idx].ingredientId = e.target.value;
                    setFormulaIngredients(newArr);
                  }} className="flex-1 p-2 border rounded-lg   text-white-force ">
                    <option value="">Select Ingredient</option>
                    {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                  <input type="number" value={fi.quantity} onChange={e => {
                    const newArr = [...formulaIngredients];
                    newArr[idx].quantity = e.target.value;
                    setFormulaIngredients(newArr);
                  }} className="w-24 p-2 border rounded-lg   text-white-force " placeholder="KG" />
                  <button onClick={() => {
                    const newArr = [...formulaIngredients];
                    newArr.splice(idx, 1);
                    setFormulaIngredients(newArr);
                  }} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">✕</button>
                </div>
              ))}
              <button onClick={() => setFormulaIngredients([...formulaIngredients, { ingredientId: '', quantity: '' }])} className="text-sm text-blue-600 font-bold hover:underline">+ Add Ingredient</button>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t ">
              <button onClick={() => {
                setShowFormulaModal(false);
                setErrorMessage(null);
              }} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleSaveFormula} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg hover:bg-amber-800">Save Formula</button>
            </div>
          </div>
        </div>
      )}

      {showProductionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#112240]  rounded-2xl p-6 w-full max-w-md text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">New Production</h3>
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm font-bold">
                {errorMessage}
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Date</label>
                <input type="date" value={prodDate} onChange={e => setProdDate(e.target.value)} className="w-full p-2 border rounded-lg  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Formula</label>
                <select value={prodFormulaId} onChange={e => setProdFormulaId(e.target.value)} className="w-full p-2 border rounded-lg  ">
                  <option value="">Select Formula</option>
                  {formulas.map(f => <option key={f.id} value={f.id}>{f.formulaNumber} - {f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Quantity to Produce (KG)</label>
                <input type="number" value={prodKg} onChange={e => setProdKg(e.target.value)} className="w-full p-2 border rounded-lg  " />
                <div className="flex flex-wrap gap-2 mt-2">
                  {[50, 100, 200, 300, 400, 500, 1000].map(kg => (
                    <button key={kg} onClick={() => setProdKg(kg.toString())} className="px-2 py-1 text-xs bg-gray-100  rounded hover:bg-gray-200 dark:hover:bg-gray-600">{kg} KG</button>
                  ))}
                </div>
              </div>

              {prodFormulaId && prodKg && (
                <div className="mt-4 p-4 bg-[#0a192f]  rounded-xl">
                  <h4 className="font-bold mb-2 text-sm">Required Ingredients:</h4>
                  <div className="space-y-1 text-sm">
                    {(() => {
                      const formula = formulas.find(f => f.id === prodFormulaId);
                      if (!formula) return null;
                      const multiplier = Number(prodKg) / formula.baseUnit;
                      let totalCost = 0;
                      return (
                        <>
                          {formula.ingredients.map(fi => {
                            const ing = ingredients.find(i => i.id === fi.ingredientId);
                            const req = fi.quantity * multiplier;
                            const cost = req * (ing?.ratePerKg || 0);
                            totalCost += cost;
                            const isLow = (ing?.currentStock || 0) < req;
                            return (
                              <div key={fi.ingredientId} className="flex justify-between">
                                <span className={isLow ? 'text-red-600 font-bold' : ''}>{ing?.name || 'Unknown'}</span>
                                <span className={isLow ? 'text-red-600 font-bold' : ''}>{req.toFixed(2)} KG</span>
                              </div>
                            );
                          })}
                          <div className="border-t  mt-2 pt-2 font-bold flex justify-between">
                            <span>Estimated Cost:</span>
                            <span>{totalCost.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-green-600 dark:text-green-400 font-bold">
                            <span>Rate per KG:</span>
                            <span>{(Number(prodKg) > 0 ? totalCost / Number(prodKg) : 0).toFixed(2)}</span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => {
                setShowProductionModal(false);
                setErrorMessage(null);
              }} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleSaveProduction} className="px-4 py-2 bg-amber-900 text-white-force rounded-lg hover:bg-amber-800">Produce</button>
            </div>
          </div>
        </div>
      )}

      {printConfig && (
        <PrintPreview
          title={printConfig.title}
          columns={printConfig.columns}
          data={printConfig.data}
          summary={printConfig.summary}
          onClose={() => setPrintConfig(null)}
        />
      )}

      {/* CONFIRM DIALOG */}
      <ConfirmModal
        isOpen={!!(confirmDialog && confirmDialog.isOpen)}
        title={confirmDialog?.title || "Confirm Delete"}
        message={confirmDialog?.message || ""}
        onConfirm={() => { if (confirmDialog) confirmDialog.onConfirm(); }}
        onCancel={() => setConfirmDialog(null)}
        confirmText="Delete"
      />

    </div>
  );
};
