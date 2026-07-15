import React, { useState, useMemo } from 'react';
import { AppState, AnimalSaleRecord, AnimalPurchaseRecord, Animal } from '../types';
import { formatDate } from '../utils';
import { ConfirmModal } from './ConfirmModal';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

interface Props {
  state: AppState;
  addAnimalSale: (sale: AnimalSaleRecord) => void;
  updateAnimalSale: (id: string, updates: Partial<AnimalSaleRecord>) => void;
  deleteAnimalSale: (id: string) => void;
  addAnimalPurchase: (purchase: AnimalPurchaseRecord) => void;
  updateAnimalPurchase: (id: string, updates: Partial<AnimalPurchaseRecord>) => void;
  deleteAnimalPurchase: (id: string) => void;
  addAnimal: (animal: Animal) => void;
}

export const AnimalSalesManagement: React.FC<Props> = ({
  state,
  addAnimalSale,
  updateAnimalSale,
  deleteAnimalSale,
  addAnimalPurchase,
  updateAnimalPurchase,
  deleteAnimalPurchase,
  addAnimal
}) => {
  const [activeTab, setActiveTab] = useState<'sales' | 'purchases'>('sales');

  // Shared state
  const [date, setDate] = useState(getLocalDateString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [partyName, setPartyName] = useState(''); // Buyer/Seller
  const [partyPhone, setPartyPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Sales specific
  const [animalId, setAnimalId] = useState('');

  // Purchases specific
  const [tagNumber, setTagNumber] = useState('');
  const [animalCategory, setAnimalCategory] = useState<'Milking' | 'Dry' | 'Heifer' | 'Calf' | 'Bull'>('Milking');

  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean, type: 'sale'|'purchase'|null, id: string|null, title: string, message: string}>({
    isOpen: false,
    type: null,
    id: null,
    title: '',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === 'sales') {
      if (!animalId || !amount || !partyName) {
        alert('Animal, Amount and Buyer Name are required!');
        return;
      }
      const selectedAnimal = state.animals.find(a => a.id === animalId);
      if (!selectedAnimal) return;

      if (editingId) {
        updateAnimalSale(editingId, {
          animalId,
          tagNumber: selectedAnimal.tagNumber,
          date,
          amount: Number(amount),
          buyerName: partyName,
          buyerPhone: partyPhone,
          notes
        });
        setEditingId(null);
      } else {
        addAnimalSale({
          id: Date.now().toString(),
          animalId,
          tagNumber: selectedAnimal.tagNumber,
          date,
          amount: Number(amount),
          buyerName: partyName,
          buyerPhone: partyPhone,
          notes,
          createdAt: getLocalDateString()
        });
      }
    } else {
      // Purchases
      if (!tagNumber || !amount || !partyName) {
        alert('Tag Number, Amount and Seller Name are required!');
        return;
      }

      let targetAnimalId = '';

      if (editingId) {
        const purchase = state.animalPurchases.find(p => p.id === editingId);
        targetAnimalId = purchase?.animalId || '';
        updateAnimalPurchase(editingId, {
          tagNumber,
          date,
          amount: Number(amount),
          sellerName: partyName,
          sellerPhone: partyPhone,
          notes
        });
        setEditingId(null);
      } else {
        targetAnimalId = 'A' + Date.now().toString();
        
        // Auto-add to animal management
        addAnimal({
          id: targetAnimalId,
          name: `Purchased Animal (${tagNumber})`,
          tagNumber,
          breed: 'Unknown',
          gender: ['Milking', 'Dry', 'Heifer'].includes(animalCategory) ? 'Female' : 'Male',
          dob: getLocalDateString().split('T')[0],
          purchaseDate: date,
          lactationNumber: 0,
          status: animalCategory as any,
          category: animalCategory as any
        } as any);

        addAnimalPurchase({
          id: Date.now().toString(),
          animalId: targetAnimalId,
          tagNumber,
          date,
          amount: Number(amount),
          sellerName: partyName,
          sellerPhone: partyPhone,
          notes,
          createdAt: getLocalDateString()
        });
      }
    }

    resetForm();
  };

  const handleEditSale = (sale: AnimalSaleRecord) => {
    setActiveTab('sales');
    setEditingId(sale.id);
    setAnimalId(sale.animalId);
    setDate(sale.date);
    setAmount(sale.amount.toString());
    setPartyName(sale.buyerName);
    setPartyPhone(sale.buyerPhone || '');
    setNotes(sale.notes || '');
  };

  const handleEditPurchase = (purchase: AnimalPurchaseRecord) => {
    setActiveTab('purchases');
    setEditingId(purchase.id);
    setTagNumber(purchase.tagNumber);
    setDate(purchase.date);
    setAmount(purchase.amount.toString());
    setPartyName(purchase.sellerName);
    setPartyPhone(purchase.sellerPhone || '');
    setNotes(purchase.notes || '');
  };

  const resetForm = () => {
    setAnimalId('');
    setTagNumber('');
    setAnimalCategory('Milking');
    setDate(getLocalDateString().split('T')[0]);
    setAmount('');
    setPartyName('');
    setPartyPhone('');
    setNotes('');
    setEditingId(null);
  };

  const handleTabChange = (tab: 'sales' | 'purchases') => {
    setActiveTab(tab);
    resetForm();
  };

  const openDeleteConfirm = (type: 'sale'|'purchase', id: string, tag: string) => {
    setConfirmDialog({
      isOpen: true,
      type,
      id,
      title: 'Delete Record',
      message: `Are you sure you want to delete the ${type} record for Tag No: ${tag}? This action cannot be undone.`
    });
  };

  const handleConfirmDelete = () => {
    if (confirmDialog.id && confirmDialog.type) {
      if (confirmDialog.type === 'sale') {
        deleteAnimalSale(confirmDialog.id);
      } else {
        deleteAnimalPurchase(confirmDialog.id);
      }
    }
    setConfirmDialog({ ...confirmDialog, isOpen: false });
  };

  const sortedSales = useMemo(() => {
    return [...(state.animalSales || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [state.animalSales]);

  const totalSaleAmount = useMemo(() => {
    return (state.animalSales || []).reduce((sum, sale) => sum + sale.amount, 0);
  }, [state.animalSales]);

  const sortedPurchases = useMemo(() => {
    return [...(state.animalPurchases || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [state.animalPurchases]);

  const totalPurchaseAmount = useMemo(() => {
    return (state.animalPurchases || []).reduce((sum, p) => sum + p.amount, 0);
  }, [state.animalPurchases]);

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h2 className="text-2xl md:text-3xl font-bold text-white-force flex items-center gap-2">
          <span className="text-3xl">🏷️</span> <span>Animal Trading</span>
        </h2>
        <div className="flex bg-[#0a192f] rounded-lg p-1">
          <button 
            onClick={() => handleTabChange('sales')}
            className={`px-4 py-2 rounded-md font-bold transition-all ${activeTab === 'sales' ? 'bg-[#112240] text-amber-500 shadow-sm' : 'text-white-force'}`}
          >
            Sales Record
          </button>
          <button 
            onClick={() => handleTabChange('purchases')}
            className={`px-4 py-2 rounded-md font-bold transition-all ${activeTab === 'purchases' ? 'bg-[#112240] text-amber-500 shadow-sm' : 'text-white-force'}`}
          >
            Purchases Record
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-gray-100 text-white-force">
            <h3 className="text-xl font-bold mb-4">
              {editingId ? `Edit ${activeTab === 'sales' ? 'Sale' : 'Purchase'}` : `New ${activeTab === 'sales' ? 'Sale' : 'Purchase'}`}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {activeTab === 'sales' ? (
                <div>
                  <label className="block text-sm font-medium mb-1">Select Animal *</label>
                  <select 
                    className="w-full p-2 border rounded-lg text-black bg-white"
                    value={animalId}
                    onChange={(e) => setAnimalId(e.target.value)}
                    required
                  >
                    <option value="">-- Select Animal --</option>
                    {state.animals.map(a => (
                      <option key={a.id} value={a.id}>{a.tagNumber} ({a.category})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Tag Number *</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border rounded-lg text-black bg-white"
                      value={tagNumber}
                      onChange={e => setTagNumber(e.target.value)}
                      placeholder="e.g. T-102"
                      required
                      disabled={!!editingId}
                    />
                    {!editingId && <p className="text-xs text-gray-400 mt-1">This will automatically add the animal to your main inventory.</p>}
                  </div>
                  {!editingId && (
                    <div>
                      <label className="block text-sm font-medium mb-1">Animal Category</label>
                      <select 
                        className="w-full p-2 border rounded-lg text-black bg-white"
                        value={animalCategory}
                        onChange={(e) => setAnimalCategory(e.target.value as any)}
                      >
                        <option value="Milking">Milking</option>
                        <option value="Dry">Dry</option>
                        <option value="Heifer">Heifer</option>
                        <option value="Calf">Calf</option>
                        <option value="Bull">Bull</option>
                      </select>
                    </div>
                  )}
                </>
              )}
              
              <div>
                <label className="block text-sm font-medium mb-1">Date *</label>
                <input 
                  type="date" 
                  className="w-full p-2 border rounded-lg text-black bg-white"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Amount (PKR) *</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-lg text-black bg-white"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="e.g. 150000"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{activeTab === 'sales' ? 'Buyer Name' : 'Seller Name'} *</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg text-black bg-white"
                  value={partyName}
                  onChange={e => setPartyName(e.target.value)}
                  placeholder="e.g. Ali"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{activeTab === 'sales' ? 'Buyer Phone' : 'Seller Phone'}</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg text-black bg-white"
                  value={partyPhone}
                  onChange={e => setPartyPhone(e.target.value)}
                  placeholder="0300-XXXXXXX"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Complete History / Notes</label>
                <textarea 
                  className="w-full p-2 border rounded-lg text-black bg-white"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={4}
                  placeholder={activeTab === 'purchases' ? "Write complete history here (age, milk yield, previous owner info)..." : "Notes..."}
                ></textarea>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingId ? 'Update Record' : 'Save Record'}
                </button>
                {editingId && (
                  <button 
                    type="button" 
                    onClick={resetForm}
                    className="py-3 px-4 bg-gray-500 text-white rounded-xl font-bold hover:bg-gray-600 transition"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-[#112240] p-6 rounded-2xl shadow-sm border border-gray-100 text-white-force h-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
              <h3 className="text-xl font-bold">{activeTab === 'sales' ? 'Sale History' : 'Purchase History'}</h3>
              <div className="bg-[#0a192f] px-4 py-2 rounded-lg border border-gray-700">
                <span className="text-sm text-gray-400 mr-2">Grand Total:</span>
                <span className={`text-xl font-bold ${activeTab === 'sales' ? 'text-green-400' : 'text-red-400'}`}>
                  PKR {activeTab === 'sales' ? totalSaleAmount.toLocaleString() : totalPurchaseAmount.toLocaleString()}
                </span>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#0a192f]">
                  <tr>
                    <th className="p-3 font-bold text-white-force">Date</th>
                    <th className="p-3 font-bold text-white-force">Tag No.</th>
                    <th className="p-3 font-bold text-white-force">Amount</th>
                    <th className="p-3 font-bold text-white-force">{activeTab === 'sales' ? 'Buyer' : 'Seller'}</th>
                    <th className="p-3 font-bold text-white-force text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {activeTab === 'sales' ? (
                    sortedSales.length > 0 ? sortedSales.map(sale => (
                      <tr key={sale.id} className="hover:bg-[#0a192f] transition-colors">
                        <td className="p-3">{formatDate(sale.date)}</td>
                        <td className="p-3 font-bold text-amber-500">{sale.tagNumber}</td>
                        <td className="p-3 font-bold text-green-400">PKR {sale.amount.toLocaleString()}</td>
                        <td className="p-3">
                          <div className="font-bold">{sale.buyerName}</div>
                          <div className="text-xs text-gray-400">{sale.buyerPhone}</div>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex justify-center gap-3">
                            <button onClick={() => handleEditSale(sale)} className="text-blue-400 hover:text-blue-300 transition" title="Edit">✏️</button>
                            <button onClick={() => openDeleteConfirm('sale', sale.id, sale.tagNumber)} className="text-red-400 hover:text-red-300 transition" title="Delete">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-400">No animal sale records found.</td>
                      </tr>
                    )
                  ) : (
                    sortedPurchases.length > 0 ? sortedPurchases.map(purchase => (
                      <tr key={purchase.id} className="hover:bg-[#0a192f] transition-colors">
                        <td className="p-3">{formatDate(purchase.date)}</td>
                        <td className="p-3 font-bold text-amber-500">{purchase.tagNumber}</td>
                        <td className="p-3 font-bold text-red-400">PKR {purchase.amount.toLocaleString()}</td>
                        <td className="p-3">
                          <div className="font-bold">{purchase.sellerName}</div>
                          <div className="text-xs text-gray-400">{purchase.sellerPhone}</div>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex justify-center gap-3">
                            <button onClick={() => handleEditPurchase(purchase)} className="text-blue-400 hover:text-blue-300 transition" title="Edit">✏️</button>
                            <button onClick={() => openDeleteConfirm('purchase', purchase.id, purchase.tagNumber)} className="text-red-400 hover:text-red-300 transition" title="Delete">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-gray-400">No animal purchase records found.</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
