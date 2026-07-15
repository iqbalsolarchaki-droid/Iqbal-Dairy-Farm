
import React, { useState, useRef } from 'react';
import { AppState, Animal, AnimalStatus, Gender } from '../types';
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

export const AnimalManager: React.FC<{ 
  state: AppState, 
  addAnimal: (a: Animal) => void,
  updateAnimal: (id: string, a: Partial<Animal>) => void,
  deleteAnimal: (id: string) => void 
}> = ({ state, addAnimal, updateAnimal, deleteAnimal }) => {
  const t = translations[state.language];
  const [showModal, setShowModal] = useLocalStorageState('am_draft_showModal', false);
  const [search, setSearch] = useLocalStorageState('am_draft_search', '');
  const [editingId, setEditingId] = useLocalStorageState<string | null>('am_draft_editingId', null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);

  const initialAnimalState: Partial<Animal> = {
    name: '',
    tagNumber: '',
    breed: 'Friesian',
    gender: 'Female',
    status: 'Milking',
    lactationNumber: 1,
    dob: getLocalDateString().split('T')[0],
    purchaseDate: getLocalDateString().split('T')[0],
    calvingDate: '',
    milkStopDate: '',
    sectionNo: 1,
    motherTagNumber: '',
    fatherName: '',
  };

  const [formState, setFormState] = useLocalStorageState<Partial<Animal>>('am_draft_form', initialAnimalState);
  
  useUnsavedChanges(showModal && formState !== initialAnimalState);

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
    const isDuplicate = state.animals.some(a => a.tagNumber === formState.tagNumber && a.id !== editingId);
    if (isDuplicate) {
      alert("Error: An animal with this Tag Number already exists.");
      return;
    }

    if (editingId) {
      updateAnimal(editingId, formState);
    } else {
      const animal: Animal = {
        id: Math.random().toString(36).substr(2, 9),
        name: formState.name || formState.tagNumber || 'Unnamed',
        tagNumber: formState.tagNumber || '000',
        breed: formState.breed || 'Local',
        gender: (formState.gender as Gender) || 'Female',
        dob: formState.dob || getLocalDateString().split('T')[0],
        purchaseDate: formState.purchaseDate || getLocalDateString().split('T')[0],
        lactationNumber: Number(formState.lactationNumber),
        status: (formState.status as AnimalStatus) || 'Milking',
        calvingDate: formState.calvingDate,
        milkStopDate: formState.milkStopDate,
        sectionNo: Number(formState.sectionNo) || 1,
        motherTagNumber: formState.motherTagNumber,
        fatherName: formState.fatherName,
      };
      addAnimal(animal);
      setFormState(initialAnimalState);
      setTimeout(() => {
        if (tagInputRef.current) {
          tagInputRef.current.focus();
        }
      }, 100);
    }
  };

  const handlePrint = () => {
    setPrintConfig({
      title: 'Animal List',
      columns: [
        { header: 'Tag Number', field: 'tagNumber' },
        { header: 'Section', field: 'sectionNo' },
        { header: 'Breed', field: 'breed' },
        { header: 'Age (Days)', field: 'ageDays', align: 'right' },
        { header: 'Status', field: 'status' }
      ],
      data: filtered.map(a => {
        const ageDays = Math.floor((new Date().getTime() - new Date(a.dob).getTime()) / (1000 * 60 * 60 * 24));
        return { ...a, ageDays };
      }),
      summary: [
        { label: 'Total Animals', value: filtered.length },
        { label: 'Milking', value: filtered.filter(a => a.status === 'Milking' || a.status.includes('Milking')).length },
        { label: 'Dry', value: filtered.filter(a => a.status === 'Dry').length },
        { label: 'Pregnant', value: filtered.filter(a => a.status === 'Pregnant').length },
        { label: 'Heifer', value: filtered.filter(a => a.status === 'Heifer').length }
      ]
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-blue-800/50  bg-[#0a192f] text-white-force  focus:ring-2 focus:ring-amber-900 outline-none dark:text-white-force"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="absolute left-3 top-2.5">🔍</span>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button 
            onClick={handlePrint}
            className="px-4 py-2 border border-amber-900 text-amber-900 rounded-xl font-bold hover:bg-amber-50 transition no-print"
          >
            🖨️ Print
          </button>
          <ExcelImport type="animals" onImportAnimals={(animals) => {
            animals.forEach(importedAnimal => {
              const existingAnimal = state.animals.find(a => a.tagNumber === importedAnimal.tagNumber);
              if (existingAnimal) {
                updateAnimal(existingAnimal.id, { status: importedAnimal.status });
              } else {
                addAnimal(importedAnimal);
              }
            });
          }} />
          <button 
            onClick={handleAddNew}
            className="flex-1 md:flex-none px-6 py-2 bg-amber-900 text-white-force rounded-xl hover:bg-amber-800 transition font-bold"
          >
            + {t.addAnimal}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-200  bg-[#112240]  text-white-force dark:text-white-force">
        <table className="w-full text-left">
          <thead className="bg-[#112240] /50 border-b  text-white-force dark:text-white-force">
            <tr>
              <th className="p-4 font-semibold text-sm">ID</th>
              <th className="p-4 font-semibold text-sm">Tag Number</th>
              <th className="p-4 font-semibold text-sm">Section</th>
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
              today.setHours(0, 0, 0, 0);
              const dob = new Date(animal.dob);
              dob.setHours(0, 0, 0, 0);
              const ageDays = Math.floor((today.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24));
              
              let statusInfo = '-';
              if (animal.status.includes('Milking') && animal.calvingDate) {
                const [y, m, d] = animal.calvingDate.split('-');
                const calving = new Date(Number(y), Number(m) - 1, Number(d));
                const dim = Math.floor((today.getTime() - calving.getTime()) / (1000 * 60 * 60 * 24));
                statusInfo = `DIM: ${dim > 0 ? dim : 0}`;
              } else if (animal.status === 'Dry' && animal.milkStopDate) {
                const [y, m, d] = animal.milkStopDate.split('-');
                const stop = new Date(Number(y), Number(m) - 1, Number(d));
                const dryDays = Math.floor((today.getTime() - stop.getTime()) / (1000 * 60 * 60 * 24));
                statusInfo = `Dry: ${dryDays > 0 ? dryDays : 0}`;
              }

              return (
                <tr key={animal.id} className="hover:bg-[#112240] dark:hover:bg-gray-700/30 transition text-white-force dark:text-white-force">
                  <td className="p-4 text-xs font-mono text-blue-300">#{animal.id.toUpperCase()}</td>
                  <td className="p-4">
                    <div className="font-bold">Tag: {animal.tagNumber}</div>
                    {animal.name && animal.name !== animal.tagNumber && (
                      <div className="text-xs text-blue-300">{animal.name}</div>
                    )}
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-1 bg-[#1a365d]  rounded-lg text-xs font-bold text-white-force">
                      Sec: {animal.sectionNo || '-'}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{animal.breed}</td>
                  <td className="p-4 text-sm font-bold text-amber-900">{ageDays} Days</td>
                  <td className="p-4 text-sm font-medium text-blue-600">{statusInfo}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      animal.status === 'Milking' || animal.status === 'Insemination + Milking' || animal.status === 'Pregnant + Milking' || animal.status === 'Abortion + Milking' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      animal.status === 'Pregnant' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                      animal.status === 'Insemination' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                      animal.status === 'Heifer' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      animal.status === 'Abortion' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      animal.status === 'Protocol' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                      animal.status === 'Expire' ? 'bg-black text-white-force  ' :
                      'bg-gray-100 text-blue-100  '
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
                <td colSpan={7} className="p-8 text-center text-white-force italic">No animals found matching search.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filtered.length === 1 && search.trim() !== '' && (
        <div className="mt-8 bg-[#112240]  rounded-2xl border border-gray-200  p-6 shadow-sm text-white-force dark:text-white-force">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>📋</span> {(t as any).completeHistory} - {filtered[0].tagNumber}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-[#0a192f] /30 p-4 rounded-xl">
                <h4 className="font-semibold text-white-force  mb-2">Lineage</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="block text-xs text-white-force">{(t as any).motherTagNumber}</span>
                    <span className="font-medium">{filtered[0].motherTagNumber || '-'}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-white-force">{(t as any).fatherName}</span>
                    <span className="font-medium">{filtered[0].fatherName || '-'}</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-[#0a192f] /30 p-4 rounded-xl">
                <h4 className="font-semibold text-white-force  mb-2">{(t as any).heifers}</h4>
                <div className="text-sm">
                  {state.animals.filter(a => a.motherTagNumber === filtered[0].tagNumber).length > 0 ? (
                    <ul className="list-disc list-inside space-y-1">
                      {state.animals.filter(a => a.motherTagNumber === filtered[0].tagNumber).map(heifer => (
                        <li key={heifer.id} className="font-medium">
                          Tag: {heifer.tagNumber} <span className="text-white-force text-xs">({heifer.status})</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-white-force italic">No heifers found</span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-[#0a192f] /30 p-4 rounded-xl">
                <h4 className="font-semibold text-white-force  mb-2">{(t as any).breedingHistory}</h4>
                <div className="text-sm">
                  {state.breedingRecords.filter(b => b.animalId === filtered[0].id).length > 0 ? (
                    <ul className="space-y-2">
                      {state.breedingRecords.filter(b => b.animalId === filtered[0].id).sort((a,b) => new Date(b.heatDate).getTime() - new Date(a.heatDate).getTime()).map(record => (
                        <li key={record.id} className="border-b border-gray-200  pb-2 last:border-0 last:pb-0">
                          <div className="flex justify-between">
                            <span className="font-medium">{record.heatDate}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-white-force dark:bg-blue-900/30 dark:text-white-force">{record.status}</span>
                          </div>
                          {record.bullName && <div className="text-xs text-white-force mt-1">Bull: {record.bullName}</div>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-white-force italic">No breeding records</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#112240]  w-full max-w-lg rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in duration-200 text-white-force dark:text-white-force">
            <h3 className={`text-xl font-bold mb-6 ${state.language === 'ur' ? 'urdu-font text-2xl' : ''}`}>
              {editingId ? t.edit : t.addAnimal}
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Tag Number</label>
                <input 
                  ref={tagInputRef}
                  required 
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.tagNumber}
                  onChange={e => setFormState({...formState, tagNumber: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Breed</label>
                <select 
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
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
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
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
                  <option value="Abortion + Milking">{(t as any).statusAbortionMilking || 'Abortion + Milking'}</option>
                  <option value="Protocol">{(t as any).statusProtocol}</option>
                  <option value="Expire">{(t as any).statusExpire}</option>
                  <option value="Sold">{(t as any).statusSold}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Section No. (1-50)</label>
                <input 
                  type="number" 
                  min="1" 
                  max="50"
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.sectionNo}
                  onChange={e => setFormState({...formState, sectionNo: Number(e.target.value)})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Lactation No.</label>
                <input 
                  type="number" 
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.lactationNumber}
                  onChange={e => setFormState({...formState, lactationNumber: Number(e.target.value)})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.dob}</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.dob}
                  onChange={e => setFormState({...formState, dob: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.calvingDate}</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.calvingDate}
                  onChange={e => setFormState({...formState, calvingDate: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.milkStopDate}</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.milkStopDate}
                  onChange={e => setFormState({...formState, milkStopDate: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{(t as any).motherTagNumber}</label>
                <input 
                  type="text" 
                  placeholder="e.g. 1234"
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.motherTagNumber || ''}
                  onChange={e => setFormState({...formState, motherTagNumber: e.target.value})} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{(t as any).fatherName}</label>
                <input 
                  type="text" 
                  placeholder="e.g. Super Bull"
                  className="w-full p-2.5 rounded-xl border border-gray-200    outline-none focus:ring-2 focus:ring-amber-900 transition" 
                  value={formState.fatherName || ''}
                  onChange={e => setFormState({...formState, fatherName: e.target.value})} 
                />
              </div>
              <div className="col-span-2 flex gap-3 mt-6">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="flex-1 py-3 rounded-xl border border-blue-700/50  hover:bg-[#0a192f] dark:hover:bg-gray-700 transition font-bold"
                >
                  {t.cancel}
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-3 rounded-xl bg-amber-900 text-white-force font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none"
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
            try {
              deleteAnimal(confirmDeleteId);
              setConfirmDeleteId(null);
              setShowModal(false);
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
