
import React, { useState } from 'react';
import { AppState, Animal, AnimalStatus, Gender } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';

export const AnimalManager: React.FC<{ 
  state: AppState, 
  addAnimal: (a: Animal) => void,
  updateAnimal: (id: string, a: Partial<Animal>) => void,
  deleteAnimal: (id: string) => void 
}> = ({ state, addAnimal, updateAnimal, deleteAnimal }) => {
  const t = translations[state.language];
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const initialAnimalState: Partial<Animal> = {
    name: '',
    tagNumber: '',
    breed: 'Friesian',
    gender: 'Female',
    status: 'Milking',
    lactationNumber: 1,
    dob: new Date().toISOString().split('T')[0],
    purchaseDate: new Date().toISOString().split('T')[0],
    calvingDate: '',
    milkStopDate: '',
  };

  const [formState, setFormState] = useState<Partial<Animal>>(initialAnimalState);

  const filtered = state.animals.filter(a => 
    a.tagNumber.includes(search) || (a.name && a.name.toLowerCase().includes(search.toLowerCase()))
  );

  const handleEdit = (animal: Animal) => {
    setEditingId(animal.id);
    setFormState(animal);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingId(null);
    setFormState(initialAnimalState);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateAnimal(editingId, formState);
    } else {
      const animal: Animal = {
        id: Math.random().toString(36).substr(2, 9),
        name: formState.name || formState.tagNumber || 'Unnamed',
        tagNumber: formState.tagNumber || '000',
        breed: formState.breed || 'Local',
        gender: (formState.gender as Gender) || 'Female',
        dob: formState.dob || new Date().toISOString().split('T')[0],
        purchaseDate: formState.purchaseDate || new Date().toISOString().split('T')[0],
        lactationNumber: Number(formState.lactationNumber),
        status: (formState.status as AnimalStatus) || 'Milking',
        calvingDate: formState.calvingDate,
        milkStopDate: formState.milkStopDate,
      };
      addAnimal(animal);
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-amber-900 outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="absolute left-3 top-2.5">🔍</span>
        </div>
        <button 
          onClick={handleAddNew}
          className="w-full md:w-auto px-6 py-2 bg-amber-900 text-white rounded-xl hover:bg-amber-800 transition font-bold"
        >
          + {t.addAnimal}
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <table className="w-full text-left">
          <thead className="bg-gray-50 dark:bg-gray-700/50 border-b dark:border-gray-700">
            <tr>
              <th className="p-4 font-semibold text-sm">ID</th>
              <th className="p-4 font-semibold text-sm">Tag Number</th>
              <th className="p-4 font-semibold text-sm">Breed</th>
              <th className="p-4 font-semibold text-sm">Age (Days)</th>
              <th className="p-4 font-semibold text-sm">Status Info</th>
              <th className="p-4 font-semibold text-sm">Status</th>
              <th className="p-4 font-semibold text-sm">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {filtered.map(animal => {
              const today = new Date();
              const dob = new Date(animal.dob);
              const ageDays = Math.floor((today.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24));
              
              let statusInfo = '-';
              if (animal.status.includes('Milking') && animal.calvingDate) {
                const calving = new Date(animal.calvingDate);
                const dim = Math.floor((today.getTime() - calving.getTime()) / (1000 * 60 * 60 * 24));
                statusInfo = `DIM: ${dim > 0 ? dim : 0}`;
              } else if (animal.status === 'Dry' && animal.milkStopDate) {
                const stop = new Date(animal.milkStopDate);
                const dryDays = Math.floor((today.getTime() - stop.getTime()) / (1000 * 60 * 60 * 24));
                statusInfo = `Dry: ${dryDays > 0 ? dryDays : 0}`;
              }

              return (
                <tr key={animal.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                  <td className="p-4 text-xs font-mono text-gray-400">#{animal.id.toUpperCase()}</td>
                  <td className="p-4">
                    <div className="font-bold">Tag: {animal.tagNumber}</div>
                    {animal.name && animal.name !== animal.tagNumber && (
                      <div className="text-xs text-gray-500">{animal.name}</div>
                    )}
                  </td>
                  <td className="p-4 text-sm">{animal.breed}</td>
                  <td className="p-4 text-sm font-bold text-amber-900">{ageDays} Days</td>
                  <td className="p-4 text-sm font-medium text-blue-600">{statusInfo}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      animal.status === 'Milking' || animal.status === 'Insemination + Milking' || animal.status === 'Pregnant + Milking' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      animal.status === 'Pregnant' || animal.status === 'Pregnant + Milking' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                      animal.status === 'Insemination' || animal.status === 'Insemination + Milking' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                      animal.status === 'Heifer' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      animal.status === 'Abortion' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      animal.status === 'Protocol' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                      animal.status === 'Expire' ? 'bg-black text-white dark:bg-gray-900 dark:text-gray-400' :
                      'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                      {(t as any)[`status${animal.status.replace(/ \+ /g, '').replace(/ /g, '')}`] || animal.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleEdit(animal); }} 
                        className="text-blue-500 hover:text-blue-700 transition text-sm font-medium flex items-center gap-1"
                      >
                        <span>✏️</span> {t.edit}
                      </button>
                      {(state.currentUser?.role === 'Admin' || state.currentUser?.role === 'Manager') && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(animal.id); }} 
                          className="text-red-500 hover:text-red-700 transition text-sm font-medium flex items-center gap-1"
                        >
                          <span>🗑️</span> {t.delete}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500 italic">No animals found matching search.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-lg rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in duration-200">
            <h3 className={`text-xl font-bold mb-6 ${state.language === 'ur' ? 'urdu-font text-2xl' : ''}`}>
              {editingId ? t.edit : t.addAnimal}
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Tag Number</label>
                <input 
                  required 
                  className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.tagNumber}
                  onChange={e => setFormState({...formState, tagNumber: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Breed</label>
                <select 
                  className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.breed}
                  onChange={e => setFormState({...formState, breed: e.target.value})}
                >
                  <option>Friesian</option>
                  <option>Jersey</option>
                  <option>Sahiwal</option>
                  <option>Cholistani</option>
                  <option>Local</option>
                  <option>Cross</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.status}</label>
                <select 
                  className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.status}
                  onChange={e => setFormState({...formState, status: e.target.value as AnimalStatus})}
                >
                  <option value="Milking">{(t as any).statusMilking}</option>
                  <option value="Dry">{(t as any).statusDry}</option>
                  <option value="Pregnant">{(t as any).statusPregnant}</option>
                  <option value="Heifer">{(t as any).statusHeifer}</option>
                  <option value="Insemination">{(t as any).statusInsemination}</option>
                  <option value="Insemination + Milking">{(t as any).statusInseminationMilking}</option>
                  <option value="Pregnant + Milking">{(t as any).statusPregnantMilking}</option>
                  <option value="Abortion">{(t as any).statusAbortion}</option>
                  <option value="Protocol">{(t as any).statusProtocol}</option>
                  <option value="Expire">{(t as any).statusExpire}</option>
                  <option value="Sold">{(t as any).statusSold}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Lactation No.</label>
                <input 
                  type="number" 
                  className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.lactationNumber}
                  onChange={e => setFormState({...formState, lactationNumber: Number(e.target.value)})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.dob}</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.dob}
                  onChange={e => setFormState({...formState, dob: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.calvingDate}</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.calvingDate}
                  onChange={e => setFormState({...formState, calvingDate: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.milkStopDate}</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.milkStopDate}
                  onChange={e => setFormState({...formState, milkStopDate: e.target.value})} 
                />
              </div>
              <div className="col-span-2 flex gap-3 mt-6">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="flex-1 py-3 rounded-xl border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition font-bold"
                >
                  {t.cancel}
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-3 rounded-xl bg-amber-900 text-white font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none"
                >
                  {t.save}
                </button>
                {editingId && (
                  <button 
                    type="button"
                    onClick={() => { setConfirmDeleteId(editingId); }}
                    className="px-4 py-3 rounded-xl bg-red-100 text-red-600 font-bold hover:bg-red-200 transition"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal 
        isOpen={!!confirmDeleteId}
        title="Confirm Delete"
        message="Are you sure you want to delete this animal record? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteId) {
            deleteAnimal(confirmDeleteId);
            setConfirmDeleteId(null);
            setShowModal(false);
          }
        }}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};
