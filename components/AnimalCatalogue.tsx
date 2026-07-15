import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, addDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { AppState } from '../types';
import { searchBullOnline } from '../services/gemini';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

interface AnimalCatalogueProps {
  state: AppState;
}

export const AnimalCatalogue: React.FC<AnimalCatalogueProps> = ({ state }) => {
  const [bulls, setBulls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBull, setEditingBull] = useState<any | null>(null);
  const [viewingBull, setViewingBull] = useState<any | null>(null);
  const [printingBull, setPrintingBull] = useState<any | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteText, setDeleteText] = useState('');
  const [fetchingTraitsId, setFetchingTraitsId] = useState<string | null>(null);
  const [onlineTraitsBull, setOnlineTraitsBull] = useState<any | null>(null);

  // Search state
  const [search, setSearch] = useState("");
  const [bull, setBull] = useState<any | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchStatus, setSearchStatus] = useState("");
  const [error, setError] = useState("");

  const fetchBulls = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'animal_catalogue'));
      const snapshot = await getDocs(q);
      const data = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter((doc: any) => doc.is_deleted !== true);
      setBulls(data);
    } catch (error) {
      console.error("Error fetching bulls:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBulls();
  }, []);

  const handleSearch = async () => {
    if (!search.trim()) {
      setBull(null);
      setError("");
      setSearchStatus("");
      return;
    }

    setSearchLoading(true);
    setError("");
    setSearchStatus("Searching local catalogue...");
    setBull(null);

    try {
      const q = search.trim().toLowerCase();
      
      // Try exact match query first for performance (as requested)
      // Checking both flat structure and nested structure if possible, but Firestore requires exact paths.
      // We will check the flat structure `primary_naab` first.
      const exactQuery = query(
        collection(db, "animal_catalogue"), 
        where("primary_naab", "==", search.trim())
      );
      const exactSnapshot = await getDocs(exactQuery);
      
      let found = null;
      
      if (!exactSnapshot.empty) {
        const docData = exactSnapshot.docs[0].data();
        if (!docData.is_deleted) {
          found = { id: exactSnapshot.docs[0].id, ...docData };
        }
      }
      
      // Fallback to full scan for name includes, secondary naab, or nested structures
      if (!found) {
        const snapshot = await getDocs(collection(db, "animal_catalogue"));
        
        snapshot.forEach(doc => {
          const data = doc.data();
          if (data.is_deleted) return;
          
          // Handle both flat structure and nested bull_info structure
          const bullName = (data.bull_name || (data.bull_info && data.bull_info.bull_name) || '').toLowerCase();
          const primaryNaab = (data.primary_naab || (data.bull_info && data.bull_info.primary_naab) || '').toLowerCase();
          const secondaryNaab = (data.secondary_naab || (data.bull_info && data.bull_info.secondary_naab) || '').toLowerCase();
          
          if (
            bullName.includes(q) ||
            primaryNaab === q ||
            secondaryNaab === q
          ) {
            if (!found) found = { id: doc.id, ...data };
          }
        });
      }
      
      if (found) {
        setBull(found);
        setSearchStatus("");
      } else {
        setSearchStatus("Searching online database...");
        const onlineData = await searchBullOnline(search.trim());
        
        if (onlineData && onlineData.bull_name) {
          setBull({ ...onlineData, isOnlineResult: true });
          setSearchStatus("");
        } else {
          setError("No bull found locally or online.");
          setSearchStatus("");
        }
      }
    } catch (err) {
      console.error(err);
      setError("Search failed");
      setSearchStatus("");
    }
    
    setSearchLoading(false);
  };

  const handleSaveOnlineBull = async (onlineBull: any) => {
    try {
      const bullToSave = { ...onlineBull };
      delete bullToSave.isOnlineResult;
      bullToSave.created_at = getLocalDateString();
      bullToSave.updated_at = getLocalDateString();
      
      const docRef = await addDoc(collection(db, 'animal_catalogue'), bullToSave);
      
      setBull({ ...bullToSave, id: docRef.id });
      fetchBulls();
      alert('Bull saved to catalogue successfully!');
    } catch (err) {
      console.error("Error saving online bull:", err);
      alert('Failed to save bull.');
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBull) return;
    
    try {
      const bullRef = doc(db, 'animal_catalogue', editingBull.id);
      const updateData = { ...editingBull, updated_at: getLocalDateString() };
      delete updateData.id; // Don't save id in document
      delete updateData.created_at; // Ensure created_at is not modified
      
      await updateDoc(bullRef, updateData);
      setEditingBull(null);
      fetchBulls();
      alert('Bull updated successfully!');
    } catch (error) {
      console.error("Error updating bull:", error);
      alert('Failed to update bull.');
    }
  };

  const handleDelete = async (id: string) => {
    if (deleteText !== 'DELETE') {
      alert('Please type DELETE to confirm.');
      return;
    }
    
    try {
      const bullRef = doc(db, 'animal_catalogue', id);
      await updateDoc(bullRef, {
        is_deleted: true,
        deleted_at: getLocalDateString()
      });
      setDeleteConfirmId(null);
      setDeleteText('');
      fetchBulls();
      alert('Bull deleted successfully.');
    } catch (error) {
      console.error("Error deleting bull:", error);
      alert('Failed to delete bull.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleFetchOnlineTraits = async (bull: any) => {
    setFetchingTraitsId(bull.id);
    try {
      const queryStr = bull.primary_naab || bull.bull_name || (bull.bull_info && (bull.bull_info.primary_naab || bull.bull_info.bull_name));
      if (!queryStr) {
        alert("No NAAB or Bull Name available to search.");
        setFetchingTraitsId(null);
        return;
      }
      const onlineData = await searchBullOnline(queryStr);
      if (onlineData) {
        setOnlineTraitsBull({ localBull: bull, onlineData });
      } else {
        alert("Could not find data online for this bull.");
      }
    } catch (error) {
      console.error(error);
      alert("Error fetching data.");
    }
    setFetchingTraitsId(null);
  };

  const handleMergeOnlineData = async (localBull: any, onlineData: any) => {
    try {
      const deepMergeKeepLocal = (local: any, online: any): any => {
        if (local === undefined || local === null || local === '') return online;
        if (typeof local !== 'object' || typeof online !== 'object') return local;
        if (Array.isArray(local)) {
           return local.length > 0 ? local : online;
        }
        
        const result = { ...local };
        for (const key in online) {
          if (result[key] === undefined || result[key] === null || result[key] === '') {
            result[key] = online[key];
          } else if (typeof result[key] === 'object' && typeof online[key] === 'object' && !Array.isArray(result[key])) {
            result[key] = deepMergeKeepLocal(result[key], online[key]);
          }
        }
        return result;
      };

      const finalData = deepMergeKeepLocal({ ...localBull }, onlineData);
      finalData.updated_at = getLocalDateString();
      
      const bullRef = doc(db, 'animal_catalogue', localBull.id);
      const updateData = { ...finalData };
      delete updateData.id;
      
      await updateDoc(bullRef, updateData);
      
      setOnlineTraitsBull(null);
      fetchBulls();
      alert('Missing data merged successfully! Your original data was kept intact.');
    } catch (error) {
      console.error("Error merging data:", error);
      alert('Failed to merge data.');
    }
  };

  if (loading) return <div className="p-8 text-center">Loading Animal Catalogue...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center no-print">
        <h2 className="text-2xl font-bold">Animal Catalogue (Bulls)</h2>
        <button onClick={fetchBulls} className="px-4 py-2 bg-blue-600 text-white-force rounded-lg dark:text-white-force">Refresh</button>
      </div>

      {/* Search Section */}
      <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  no-print text-white-force dark:text-white-force">
        <h3 className="text-xl font-bold mb-4">Search Bull</h3>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Search by Name or NAAB..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearch();
              }
            }}
            className="flex-1 p-2 border rounded-lg  "
          />
          <button 
            onClick={handleSearch}
            disabled={searchLoading}
            className="px-6 py-2 bg-blue-600 text-white-force rounded-lg font-bold disabled:opacity-50 dark:text-white-force"
          >
            {searchLoading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {searchLoading && <p className="text-blue-600 font-bold">{searchStatus || 'Loading...'}</p>}
        {error && <p className="text-red-500 font-bold">{error}</p>}

        {bull && (
          <div className="mt-4 p-6 border rounded-xl  bg-blue-50 dark:bg-blue-900/20 text-white-force dark:text-white-force">
            {bull.isOnlineResult && (
              <div className="mb-4 inline-block px-3 py-1 bg-green-100 text-green-800 text-xs font-bold rounded-full">
                Found Online (Not Saved Yet)
              </div>
            )}
            <h4 className="text-2xl font-bold text-blue-700 dark:text-blue-300 mb-2">
              {bull.bull_name || (bull.bull_info && bull.bull_info.bull_name) || 'Unknown Bull'}
            </h4>
            <p className="text-gray-700  mb-1">
              <strong>Company:</strong> {bull.company || (bull.bull_info && bull.bull_info.company)}
            </p>
            <p className="text-gray-700  mb-1">
              <strong>Primary NAAB:</strong> {bull.primary_naab || (bull.bull_info && bull.bull_info.primary_naab)}
            </p>
            <p className="text-gray-700  mb-4">
              <strong>Secondary NAAB:</strong> {bull.secondary_naab || (bull.bull_info && bull.bull_info.secondary_naab)}
            </p>
            <div className="flex gap-2 mt-4 mb-4">
              <button onClick={() => setViewingBull(bull)} className="px-3 py-1.5 bg-blue-600 text-white-force rounded-lg text-sm font-bold dark:text-white-force">View Full Details</button>
              {bull.isOnlineResult ? (
                <button 
                  onClick={() => handleSaveOnlineBull(bull)} 
                  className="px-3 py-1.5 bg-green-600 text-white-force rounded-lg text-sm font-bold"
                >
                  Save to Catalogue
                </button>
              ) : (
                <>
                  <button onClick={() => setEditingBull(bull)} className="px-3 py-1.5 bg-amber-500 text-white-force rounded-lg text-sm font-bold">Edit</button>
                  <button onClick={() => { setPrintingBull(bull); setTimeout(handlePrint, 100); }} className="px-3 py-1.5 bg-gray-600 text-white-force rounded-lg text-sm font-bold">Print</button>
                </>
              )}
            </div>

            <div className="mt-6 bg-[#112240]  p-4 border  rounded-lg shadow-sm text-white-force dark:text-white-force">
              <h5 className="text-lg font-bold mb-3 border-b pb-2 ">Complete AI Extracted Data</h5>
              <div className="overflow-x-auto max-h-96 overflow-y-auto custom-scrollbar">
                <pre className="text-sm font-mono text-gray-800 ">
                  {JSON.stringify(bull, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 no-print">
        {bulls.map(bull => (
          <div key={bull.id} className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-2">{bull.bull_name || 'Unknown Bull'}</h3>
            <p className="text-sm text-white-force mb-1"><strong>NAAB:</strong> {bull.primary_naab}</p>
            <p className="text-sm text-white-force mb-1"><strong>Breed:</strong> {bull.breed}</p>
            <p className="text-sm text-white-force mb-4"><strong>Company:</strong> {bull.company}</p>
            
            <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t ">
              <button onClick={() => setViewingBull(bull)} className="px-3 py-1.5 bg-blue-100 text-white-force rounded-lg text-sm font-bold dark:text-white-force">View</button>
              <button onClick={() => setEditingBull(bull)} className="px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-sm font-bold">Edit</button>
              <button onClick={() => setDeleteConfirmId(bull.id)} className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm font-bold">Delete</button>
              <button onClick={() => { setPrintingBull(bull); setTimeout(handlePrint, 100); }} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold">Print</button>
              <button 
                onClick={() => handleFetchOnlineTraits(bull)} 
                disabled={fetchingTraitsId === bull.id}
                className="px-3 py-1.5 bg-purple-100 text-purple-700 rounded-lg text-sm font-bold disabled:opacity-50"
              >
                {fetchingTraitsId === bull.id ? 'Fetching...' : 'AI Fetch Traits'}
              </button>
            </div>

            {deleteConfirmId === bull.id && (
              <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                <p className="text-sm text-red-600 font-bold mb-2">Are you sure you want to delete this bull? This action cannot be undone.</p>
                <input 
                  type="text" 
                  placeholder="Type DELETE to confirm" 
                  value={deleteText}
                  onChange={e => setDeleteText(e.target.value)}
                  className="w-full p-2 border rounded mb-2 text-sm"
                />
                <div className="flex gap-2">
                  <button onClick={() => handleDelete(bull.id)} className="px-3 py-1 bg-red-600 text-white-force rounded text-sm font-bold">Confirm Delete</button>
                  <button onClick={() => { setDeleteConfirmId(null); setDeleteText(''); }} className="px-3 py-1 bg-[#0a192f]0 text-white-force rounded text-sm font-bold">Cancel</button>
                </div>
              </div>
            )}
          </div>
        ))}
        {bulls.length === 0 && (
          <div className="col-span-full text-center p-8 text-white-force">No bulls found in the catalogue.</div>
        )}
      </div>

      {/* Edit Modal */}
      {onlineTraitsBull && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-[#112240]  rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 text-white-force dark:text-white-force">
            <div className="flex justify-between items-center mb-6 border-b pb-4 ">
              <h2 className="text-2xl font-bold">Online Traits: {onlineTraitsBull.localBull.bull_name || onlineTraitsBull.localBull.primary_naab}</h2>
              <button onClick={() => setOnlineTraitsBull(null)} className="text-white-force hover:text-gray-700 text-2xl">&times;</button>
            </div>
            
            <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Note:</strong> This is the data found online. You can view it here or merge missing information into your catalogue. Your existing data will <strong>not</strong> be deleted or overwritten.
              </p>
            </div>

            <pre className="bg-[#0a192f]  p-4 rounded-lg overflow-x-auto text-sm mb-4">
              {JSON.stringify(onlineTraitsBull.onlineData, null, 2)}
            </pre>

            <div className="flex justify-end gap-2 pt-4 border-t ">
              <button onClick={() => setOnlineTraitsBull(null)} className="px-6 py-2 bg-[#0a192f]0 text-white-force rounded-lg font-bold">Close</button>
              <button onClick={() => handleMergeOnlineData(onlineTraitsBull.localBull, onlineTraitsBull.onlineData)} className="px-6 py-2 bg-purple-600 text-white-force rounded-lg font-bold">Merge Missing Data</button>
            </div>
          </div>
        </div>
      )}

      {editingBull && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-[#112240]  rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto text-white-force dark:text-white-force">
            <div className="p-6 border-b  flex justify-between items-center sticky top-0 bg-[#112240]  z-10 text-white-force dark:text-white-force">
              <h2 className="text-xl font-bold">Edit Bull: {editingBull.bull_name}</h2>
              <button onClick={() => setEditingBull(null)} className="text-white-force hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleEditSave} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold mb-1">Bull Name</label>
                  <input type="text" value={editingBull.bull_name || ''} onChange={e => setEditingBull({...editingBull, bull_name: e.target.value})} className="w-full p-2 border rounded-lg  " />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Primary NAAB</label>
                  <input type="text" value={editingBull.primary_naab || ''} onChange={e => setEditingBull({...editingBull, primary_naab: e.target.value})} className="w-full p-2 border rounded-lg  " />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Secondary NAAB</label>
                  <input type="text" value={editingBull.secondary_naab || ''} onChange={e => setEditingBull({...editingBull, secondary_naab: e.target.value})} className="w-full p-2 border rounded-lg  " />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Breed</label>
                  <input type="text" value={editingBull.breed || ''} onChange={e => setEditingBull({...editingBull, breed: e.target.value})} className="w-full p-2 border rounded-lg  " />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Company</label>
                  <input type="text" value={editingBull.company || ''} onChange={e => setEditingBull({...editingBull, company: e.target.value})} className="w-full p-2 border rounded-lg  " />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Price (Normal PKR)</label>
                  <input type="number" value={editingBull.price?.normal_semen_pkr || editingBull.price?.normal_pkr || ''} onChange={e => setEditingBull({...editingBull, price: {...(editingBull.price || {}), normal_semen_pkr: Number(e.target.value), normal_pkr: Number(e.target.value)}})} className="w-full p-2 border rounded-lg  " />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Price (Sexed PKR)</label>
                  <input type="number" value={editingBull.price?.sexed_semen_pkr || editingBull.price?.sexed_pkr || ''} onChange={e => setEditingBull({...editingBull, price: {...(editingBull.price || {}), sexed_semen_pkr: Number(e.target.value), sexed_pkr: Number(e.target.value)}})} className="w-full p-2 border rounded-lg  " />
                </div>
              </div>
              
              {/* Add JSON editors for complex objects for simplicity, or specific fields if needed */}
              <div>
                <label className="block text-sm font-bold mb-1">History (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.history || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, history: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Key Traits (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.key_traits || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, key_traits: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">International Standard (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.international_standard || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, international_standard: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Special Features (JSON Array)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.special_features || [], null, 2)} onChange={e => { try { setEditingBull({...editingBull, special_features: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Indexes (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.indexes || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, indexes: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">CDCB Summary (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.cdcbs_summary || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, cdcbs_summary: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Type Summary (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.type_summary || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, type_summary: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Traits (JSON Array)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.traits || [], null, 2)} onChange={e => { try { setEditingBull({...editingBull, traits: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">ST Traits (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.st_traits || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, st_traits: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Special Traits (JSON)</label>
                <textarea rows={3} value={JSON.stringify(editingBull.special_traits || {}, null, 2)} onChange={e => { try { setEditingBull({...editingBull, special_traits: JSON.parse(e.target.value)}) } catch(e) {} }} className="w-full p-2 border rounded-lg font-mono text-xs  " />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t ">
                <button type="button" onClick={() => setEditingBull(null)} className="px-6 py-2 bg-[#0a192f]0 text-white-force rounded-lg font-bold">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-blue-600 text-white-force rounded-lg font-bold dark:text-white-force">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewingBull && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-[#112240]  rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 text-white-force dark:text-white-force">
            <div className="flex justify-between items-center mb-6 border-b pb-4 ">
              <h2 className="text-2xl font-bold">{viewingBull.bull_name}</h2>
              <button onClick={() => setViewingBull(null)} className="text-white-force hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <pre className="bg-[#0a192f]  p-4 rounded-lg overflow-x-auto text-sm">
              {JSON.stringify(viewingBull, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {/* Print Layout */}
      {printingBull && (
        <div className="hidden print:block print-container">
          <style dangerouslySetInnerHTML={{__html: `
            @media print {
              body * { visibility: hidden; }
              .print-container, .print-container * { visibility: visible; }
              .print-container { position: absolute; left: 0; top: 0; width: 100%; }
              button { display: none !important; }
              body { background: white; color: black; }
              table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
              th, td { border: 1px solid #000; padding: 8px; text-align: left; }
              th { background-color: #f0f0f0 !important; -webkit-print-color-adjust: exact; }
              h1, h2, h3 { color: #000; margin-top: 20px; margin-bottom: 10px; }
              .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
            }
          `}} />
          
          <div className="text-center mb-8 border-b-2 border-black pb-4">
            <h1 className="text-4xl font-bold uppercase tracking-wider mb-2">{printingBull.bull_name}</h1>
            <div className="text-lg flex justify-center gap-6">
              <span><strong>Company:</strong> {printingBull.company}</span>
              <span><strong>Breed:</strong> {printingBull.breed}</span>
              <span><strong>NAAB:</strong> {printingBull.primary_naab} {printingBull.secondary_naab ? ` / ${printingBull.secondary_naab}` : ''}</span>
            </div>
            {printingBull.history && (
              <div className="text-md flex justify-center gap-6 mt-2 text-gray-700">
                {printingBull.history.country && <span><strong>Country:</strong> {printingBull.history.country}</span>}
                {printingBull.history.release_year && <span><strong>Release Year:</strong> {printingBull.history.release_year}</span>}
                {printingBull.history.genomic !== undefined && <span><strong>Genomic:</strong> {printingBull.history.genomic ? 'Yes' : 'No'}</span>}
              </div>
            )}
          </div>

          <div className="grid">
            <div>
              <h3 className="text-xl font-bold border-b border-black mb-2">Indexes</h3>
              <table>
                <tbody>
                  {Object.entries(printingBull.indexes || {}).map(([key, val]) => (
                    <tr key={key}>
                      <td className="font-bold w-1/2">{key}</td>
                      <td>{String(val)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h3 className="text-xl font-bold border-b border-black mb-2">CDCB Summary</h3>
              <table>
                <tbody>
                  {Object.entries(printingBull.cdcbs_summary || {}).map(([key, val]) => (
                    <tr key={key}>
                      <td className="font-bold w-1/2">{key}</td>
                      <td>{String(val)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              <h3 className="text-xl font-bold border-b border-black mb-2">Pricing (PKR)</h3>
              <table>
                <tbody>
                  <tr>
                    <td className="font-bold w-1/2">Normal</td>
                    <td>{printingBull.price?.normal_semen_pkr || printingBull.price?.normal_pkr || 'N/A'}</td>
                  </tr>
                  <tr>
                    <td className="font-bold w-1/2">Sexed</td>
                    <td>{printingBull.price?.sexed_semen_pkr || printingBull.price?.sexed_pkr || 'N/A'}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="text-xl font-bold border-b border-black mb-2">Type Summary</h3>
              <table>
                <tbody>
                  {Object.entries(printingBull.type_summary || {}).map(([key, val]) => (
                    <tr key={key}>
                      <td className="font-bold w-1/2">{key}</td>
                      <td>{String(val)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h3 className="text-xl font-bold border-b border-black mb-2">ST & Special Traits</h3>
              <table>
                <tbody>
                  {Object.entries(printingBull.st_traits || {}).map(([key, val]) => (
                    <tr key={key}>
                      <td className="font-bold w-1/2">{key}</td>
                      <td>{String(val)}</td>
                    </tr>
                  ))}
                  {Object.entries(printingBull.special_traits || {}).map(([key, val]) => (
                    <tr key={key}>
                      <td className="font-bold w-1/2">{key}</td>
                      <td>{String(val)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {printingBull.special_features && printingBull.special_features.length > 0 && (
                <div className="mt-4 mb-4">
                  <h3 className="text-xl font-bold border-b border-black mb-2">Special Features</h3>
                  <ul className="list-disc pl-5">
                    {printingBull.special_features.map((feature: string, i: number) => (
                      <li key={i}>{feature}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <h3 className="text-xl font-bold border-b border-black mb-2 mt-6">Key Traits & Standards</h3>
          <table>
            <thead>
              <tr>
                <th>Trait</th>
                <th>Value</th>
                <th>Int. Standard (Min - Max)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-bold">Milk</td>
                <td>{printingBull.key_traits?.milk ?? '-'}</td>
                <td>{printingBull.international_standard?.milk ? `${printingBull.international_standard.milk.min} to ${printingBull.international_standard.milk.max}` : '-'}</td>
              </tr>
              <tr>
                <td className="font-bold">Fat</td>
                <td>{printingBull.key_traits?.fat ?? '-'}</td>
                <td>{printingBull.international_standard?.fat ? `${printingBull.international_standard.fat.min} to ${printingBull.international_standard.fat.max}` : '-'}</td>
              </tr>
              <tr>
                <td className="font-bold">Protein</td>
                <td>{printingBull.key_traits?.protein ?? '-'}</td>
                <td>{printingBull.international_standard?.protein ? `${printingBull.international_standard.protein.min} to ${printingBull.international_standard.protein.max}` : '-'}</td>
              </tr>
              <tr>
                <td className="font-bold">Type</td>
                <td>{printingBull.key_traits?.type ?? '-'}</td>
                <td>-</td>
              </tr>
              <tr>
                <td className="font-bold">Udder</td>
                <td>{printingBull.key_traits?.udder ?? '-'}</td>
                <td>-</td>
              </tr>
              <tr>
                <td className="font-bold">Feet & Legs</td>
                <td>{printingBull.key_traits?.feet_legs ?? '-'}</td>
                <td>-</td>
              </tr>
              <tr>
                <td className="font-bold">Fertility</td>
                <td>{printingBull.key_traits?.fertility ?? '-'}</td>
                <td>-</td>
              </tr>
              <tr>
                <td className="font-bold">Longevity</td>
                <td>{printingBull.key_traits?.longevity ?? '-'}</td>
                <td>-</td>
              </tr>
              <tr>
                <td className="font-bold">Calving Ease</td>
                <td>{printingBull.key_traits?.calving_ease ?? '-'}</td>
                <td>-</td>
              </tr>
            </tbody>
          </table>

          <h3 className="text-xl font-bold border-b border-black mb-2 mt-6">Linear Traits Analysis</h3>
          <table>
            <thead>
              <tr>
                <th>Trait</th>
                <th>Value</th>
                <th>Min</th>
                <th>Max</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(printingBull.traits || []).map((t: any, i: number) => (
                <tr key={i}>
                  <td className="font-bold">{t.name || t.trait || 'Unknown'}</td>
                  <td>{t.value}</td>
                  <td>{t.min || '-'}</td>
                  <td>{t.max || '-'}</td>
                  <td>{t.status || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-8 border-t-2 border-black pt-4">
            <h3 className="text-xl font-bold mb-2">AI Analysis & Final Summary</h3>
            <p className="mb-4">{printingBull.ai_analysis?.english || 'No English analysis available.'}</p>
            <p className="text-right" dir="rtl" style={{ fontFamily: 'Jameel Noori Nastaleeq, Arial, sans-serif' }}>
              {printingBull.ai_analysis?.urdu || 'کوئی اردو تجزیہ دستیاب نہیں۔'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
