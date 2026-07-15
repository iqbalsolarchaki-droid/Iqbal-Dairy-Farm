
import { useState, useEffect, useRef } from 'react';
import { AppState, Animal, MilkLog, BreedingRecord, HealthRecord, ExpenseRecord, Language, Theme, FeedStock, FeedPlan, Worker, SalaryRecord, User, SemenStock, AccountTransaction, MilkCustomer, MilkSale, MedicineStock, MedicineLog, HeiferWeightRecord, WandaIngredient, WandaStockEntry, WandaRateHistory, WandaFormula, WandaProduction, IngredientNutrition, WandaFeedPlan, WandaAnimalGroup, OvsynchProtocol } from './types';
import { db } from './firebase';
import { doc, onSnapshot, setDoc, collection, addDoc } from 'firebase/firestore';

const defaultNutrition: IngredientNutrition[] = [
  { id: 'n-1', ingredientId: 'wi-1', cp: 48, starch: 5, fiber: 6, tdn: 84, ash: 6, fat: 1.5, ndf: 15, adf: 10, me: 2.9, nem: 2.0, neg: 1.3, nel: 1.9, de: 3.5, calcium: 0.3, phosphorus: 0.7, magnesium: 0.3, potassium: 2.0 },
  { id: 'n-2', ingredientId: 'wi-2', cp: 38, starch: 4, fiber: 12, tdn: 75, ash: 7, fat: 3.5, ndf: 30, adf: 20, me: 2.6, nem: 1.8, neg: 1.1, nel: 1.7, de: 3.0, calcium: 0.6, phosphorus: 1.0, magnesium: 0.5, potassium: 1.2 },
  { id: 'n-3', ingredientId: 'wi-3', cp: 38, starch: 4, fiber: 12, tdn: 75, ash: 7, fat: 3.5, ndf: 30, adf: 20, me: 2.6, nem: 1.8, neg: 1.1, nel: 1.7, de: 3.0, calcium: 0.6, phosphorus: 1.0, magnesium: 0.5, potassium: 1.2 },
  { id: 'n-4', ingredientId: 'wi-4', cp: 13, starch: 40, fiber: 8, tdn: 80, ash: 10, fat: 13, ndf: 20, adf: 12, me: 2.8, nem: 1.9, neg: 1.2, nel: 1.8, de: 3.2, calcium: 0.1, phosphorus: 1.5, magnesium: 0.8, potassium: 1.5 },
  { id: 'n-5', ingredientId: 'wi-5', cp: 9, starch: 70, fiber: 2, tdn: 90, ash: 1.5, fat: 4, ndf: 9, adf: 3, me: 3.1, nem: 2.2, neg: 1.5, nel: 2.0, de: 3.8, calcium: 0.03, phosphorus: 0.3, magnesium: 0.1, potassium: 0.4 },
  { id: 'n-6', ingredientId: 'wi-6', cp: 30, starch: 20, fiber: 8, tdn: 80, ash: 4, fat: 3, ndf: 35, adf: 12, me: 2.8, nem: 1.9, neg: 1.2, nel: 1.8, de: 3.4, calcium: 0.1, phosphorus: 0.8, magnesium: 0.3, potassium: 0.5 },
  { id: 'n-7', ingredientId: 'wi-7', cp: 281, starch: 0, fiber: 0, tdn: 0, ash: 0, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-8', ingredientId: 'wi-8', cp: 16, starch: 25, fiber: 10, tdn: 70, ash: 6, fat: 4, ndf: 45, adf: 15, me: 2.5, nem: 1.7, neg: 1.0, nel: 1.6, de: 3.0, calcium: 0.1, phosphorus: 1.0, magnesium: 0.4, potassium: 1.2 },
  { id: 'n-9', ingredientId: 'wi-9', cp: 4, starch: 0, fiber: 40, tdn: 45, ash: 8, fat: 1, ndf: 75, adf: 50, me: 1.5, nem: 0.8, neg: 0.2, nel: 0.9, de: 1.8, calcium: 0.2, phosphorus: 0.1, magnesium: 0.1, potassium: 1.5 },
  { id: 'n-10', ingredientId: 'wi-10', cp: 0, starch: 0, fiber: 0, tdn: 170, ash: 0, fat: 99, ndf: 0, adf: 0, me: 6.0, nem: 5.5, neg: 4.5, nel: 5.5, de: 7.0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-11', ingredientId: 'wi-11', cp: 0, starch: 0, fiber: 0, tdn: 150, ash: 10, fat: 84, ndf: 0, adf: 0, me: 5.5, nem: 4.8, neg: 3.8, nel: 4.8, de: 6.0, calcium: 9, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-12', ingredientId: 'wi-12', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-13', ingredientId: 'wi-13', cp: 45, starch: 0, fiber: 0, tdn: 80, ash: 5, fat: 1, ndf: 0, adf: 0, me: 2.8, nem: 1.9, neg: 1.2, nel: 1.8, de: 3.2, calcium: 0.1, phosphorus: 1.5, magnesium: 0.2, potassium: 1.0 },
  { id: 'n-14', ingredientId: 'wi-14', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-15', ingredientId: 'wi-15', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-16', ingredientId: 'wi-16', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 22, phosphorus: 18, magnesium: 0, potassium: 0 },
  { id: 'n-17', ingredientId: 'wi-17', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 38, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-18', ingredientId: 'wi-18', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-19', ingredientId: 'wi-19', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 0, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-20', ingredientId: 'wi-20', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-21', ingredientId: 'wi-21', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-22', ingredientId: 'wi-22', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-23', ingredientId: 'wi-23', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-24', ingredientId: 'wi-24', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 0, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-25', ingredientId: 'wi-25', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 0, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-26', ingredientId: 'wi-26', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 0, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-27', ingredientId: 'wi-27', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 0, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0 },
  { id: 'n-28', ingredientId: 'wi-28', cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 100, fat: 0, ndf: 0, adf: 0, me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 54, potassium: 0 },
  { id: 'n-29', ingredientId: 'wi-29', cp: 4, starch: 0, fiber: 0, tdn: 72, ash: 10, fat: 0, ndf: 0, adf: 0, me: 2.4, nem: 1.7, neg: 1.0, nel: 1.6, de: 2.8, calcium: 1.0, phosphorus: 0.1, magnesium: 0.3, potassium: 3.5 }
];

const initialData: AppState = {
  protocols: [],
  animals: [],
  milkLogs: [],
  breedingRecords: [],
  healthRecords: [],
  expenses: [],
  feedStocks: [],
  feedPlans: [],
  workers: [],
  salaryRecords: [],
  milkCustomers: [],
  milkSales: [],
  users: [
    {
      id: 'admin-1',
      username: 'Iqbal Dairy Farm',
      password: 'idfl2021',
      role: 'Admin',
      permissions: ['all'],
    },
    {
      id: 'demo-1',
      username: 'demo',
      password: 'demo',
      role: 'Staff',
      permissions: ['read'],
    }
  ],
  currentUser: null,
  lastMilkRate: 180,
  language: 'en',
  theme: 'light',
  accounts: {
    cashBalance: 0,
    bankBalance: 0
  },
  semenStocks: [],
  medicineStocks: [],
  medicineLogs: [],
  accountTransactions: [],
  dismissedNotifications: [],
  heiferWeights: [],
  wandaIngredients: [
    { id: 'wi-1', name: 'Soyabean Meal', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-2', name: 'Canola Meal', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-3', name: 'Rapeseed Meal', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-4', name: 'Rice Polish', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-5', name: 'Maize', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-6', name: 'Maize Gluten 30%', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-7', name: 'Urea', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-8', name: 'Wheat Bran', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-9', name: 'Wheat Straw', unit: 'KG', ratePerKg: 0, minStockLevel: 100, currentStock: 0 },
    { id: 'wi-10', name: 'Bypass Fat 99%', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-11', name: 'Bypass Fat 84%', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-12', name: 'Toxin Binder', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-13', name: 'Yeast', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-14', name: 'Buffer', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-15', name: 'Metha Soda', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-16', name: 'DCP', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-17', name: 'Calcium Carbonate', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-18', name: 'Mineral', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-19', name: 'Glucoline', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-20', name: 'Heifer Premix', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-21', name: 'Trace Mineral', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-22', name: 'Salt', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 },
    { id: 'wi-23', name: 'Close Up Mint Premix', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-24', name: 'Super Decade', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-25', name: 'Losin', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-26', name: 'Progut', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-27', name: 'Choline Chloride', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-28', name: 'Magnesium Oxide', unit: 'KG', ratePerKg: 0, minStockLevel: 20, currentStock: 0 },
    { id: 'wi-29', name: 'Molasses', unit: 'KG', ratePerKg: 0, minStockLevel: 50, currentStock: 0 }
  ],
  wandaStockEntries: [],
  wandaRateHistory: [],
  wandaFormulas: [],
  wandaProductions: [],
  ingredientNutrition: defaultNutrition,
  wandaFeedPlans: [],
  wandaAnimalGroups: [],
  animalSales: [],
  animalPurchases: [],
  calfFeedingPlans: []
};

const sanitizeObject = (obj: any): any => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  const newObj: any = {};
  for (const key in obj) {
    if (obj[key] !== undefined) {
      newObj[key] = sanitizeObject(obj[key]);
    }
  }
  return newObj;
};

export function useStore() {
  const [state, setReactState] = useState<AppState>(initialData);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [isInitialized, setIsInitialized] = useState(false);
  const isRemoteUpdate = useRef(false);
  const pendingSave = useRef(false);
  const stateRef = useRef(state);
  const lastSyncedState = useRef<string>('');
  const lastMilkSales = useRef<any[]>([]);
  const lastMilkLogs = useRef<any[]>([]);

  const logActivity = async (action: 'Created' | 'Updated' | 'Deleted' | 'Restored', collectionName: string, documentId: string, data?: any) => {
    try {
      await addDoc(collection(db, 'farm', 'system_backups', 'logs'), {
        timestamp: new Date().toISOString(),
        action,
        collection: collectionName,
        documentId,
        data: data ? JSON.stringify(data) : null,
        user: stateRef.current.currentUser?.username || 'unknown'
      });
    } catch (e) {
      console.error('Failed to log activity:', e);
    }
  };

  const setState = (updater: any) => {
    setReactState(prev => {
      const newState = typeof updater === 'function' ? updater(prev) : updater;
      
      if (isRemoteUpdate.current) {
        return newState;
      }
      
      try {
        for (const key of Object.keys(newState)) {
          if (Array.isArray(newState[key]) && Array.isArray(prev[key as keyof AppState])) {
            const oldList = prev[key as keyof AppState] as any[];
            const newList = newState[key] as any[];
            if (oldList === newList) continue;
            
            const deleted = oldList.filter(o => o && o.id && !newList.find(n => n && n.id === o.id));
            for (const d of deleted) {
              logActivity('Deleted', key, d.id, d);
            }
            
            const added = newList.filter(n => n && n.id && !oldList.find(o => o && o.id === n.id));
            for (const a of added) {
              logActivity('Created', key, a.id, a);
            }
            
            const updated = newList.filter(n => {
              if (!n || !n.id) return false;
              const o = oldList.find(old => old && old.id === n.id);
              if (!o) return false;
              return JSON.stringify(o) !== JSON.stringify(n);
            });
            for (const u of updated) {
              logActivity('Updated', key, u.id, u);
            }
          }
        }
      } catch (e) {
        console.error("Error logging activity diff:", e);
      }
      
      return newState;
    });
  };

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    console.log('Connecting to Firebase...');
    const stateDocRef = doc(db, 'farm', 'main_state');
    const milkSalesDocRef = doc(db, 'farm', 'milk_sales');
    const milkLogsDocRef = doc(db, 'farm', 'milk_logs');

    const unsubscribeState = onSnapshot(stateDocRef, (docSnap) => {
      if (docSnap.exists()) {
        if (pendingSave.current || docSnap.metadata.hasPendingWrites) {
          console.log('Ignoring Firebase update due to pending local changes');
          return;
        }
        console.log('State loaded from Firebase');
        isRemoteUpdate.current = true;
        const data = docSnap.data() as AppState;
        
        // Ensure Iqbal Dairy Farm user exists or is updated
        let loadedUsers = data.users || [];
        const iqbalUserIndex = loadedUsers.findIndex(u => u.username === 'Iqbal Dairy Farm' || u.id === 'admin-1');
        let usersModified = false;

        if (iqbalUserIndex >= 0) {
          if (loadedUsers[iqbalUserIndex].username !== 'Iqbal Dairy Farm' || loadedUsers[iqbalUserIndex].password !== 'idfl2021') {
            loadedUsers[iqbalUserIndex] = {
              ...loadedUsers[iqbalUserIndex],
              username: 'Iqbal Dairy Farm',
              password: 'idfl2021'
            };
            usersModified = true;
          }
        } else {
          loadedUsers.push({
            id: 'admin-1',
            username: 'Iqbal Dairy Farm',
            password: 'idfl2021',
            role: 'Admin',
            permissions: ['all'],
          });
          usersModified = true;
        }
        
        if (usersModified) {
          data.users = loadedUsers;
        }
        
        setState(prev => {
          const newState = { ...prev, ...data, users: usersModified ? loadedUsers : (data.users || prev.users), currentUser: prev.currentUser };
          
          let nutritionChanged = false;
          if (!newState.ingredientNutrition || newState.ingredientNutrition.length === 0) {
            newState.ingredientNutrition = defaultNutrition;
            nutritionChanged = true;
          } else {
            const existingIds = new Set(newState.ingredientNutrition.map(n => n.ingredientId));
            const missing = defaultNutrition.filter(n => !existingIds.has(n.ingredientId));
            if (missing.length > 0) {
              newState.ingredientNutrition = [...newState.ingredientNutrition, ...missing];
              nutritionChanged = true;
            }
          }
          const stateToSave = sanitizeObject({ ...newState });
          delete (stateToSave as any).currentUser;
          delete (stateToSave as any).milkSales;
          delete (stateToSave as any).milkLogs;
          
          if (!nutritionChanged) {
            lastSyncedState.current = JSON.stringify(stateToSave);
          } else {
            const unmergedStateToSave = sanitizeObject({ ...prev, ...data, users: loadedUsers });
            delete (unmergedStateToSave as any).currentUser;
            delete (unmergedStateToSave as any).milkSales;
            delete (unmergedStateToSave as any).milkLogs;
            lastSyncedState.current = JSON.stringify(unmergedStateToSave);
          }
          
          return newState;
        });
      } else {
        console.log('Initializing Firebase with default state or local storage');
        // Try to recover from local storage if available
        const localData = localStorage.getItem('farm_state');
        let dataToSave = initialData;
        if (localData) {
          try {
            const parsed = JSON.parse(localData);
            if (parsed && typeof parsed === 'object') {
              dataToSave = { ...initialData, ...parsed };
            }
          } catch (e) {
            console.error('Failed to parse local storage data', e);
          }
        }
        
        setState(prev => {
          const newState = { ...prev, ...dataToSave, currentUser: prev.currentUser };
          const stateToSaveClean = sanitizeObject({ ...newState });
          delete (stateToSaveClean as any).currentUser;
          delete (stateToSaveClean as any).milkSales;
          delete (stateToSaveClean as any).milkLogs;
          lastSyncedState.current = JSON.stringify(stateToSaveClean);
          return newState;
        });
        
        const { milkSales, milkLogs, ...mainStateToSave } = dataToSave;
        
        Promise.all([
          setDoc(stateDocRef, mainStateToSave),
          setDoc(milkSalesDocRef, { data: milkSales || [] }),
          setDoc(milkLogsDocRef, { data: milkLogs || [] })
        ]).catch(e => console.error("Error initializing Firebase:", e));
      }
      setWsStatus('connected');
      setIsInitialized(true);
    }, (error) => {
      console.error("Firebase error:", error);
      setWsStatus('disconnected');
      
      // Fallback to local storage if Firebase fails
      const localData = localStorage.getItem('farm_state');
      if (localData) {
        try {
          const parsed = JSON.parse(localData);
          if (parsed && typeof parsed === 'object') {
            setState(prev => ({ ...prev, ...parsed, currentUser: prev.currentUser }));
          }
        } catch (e) {
          console.error('Failed to parse local storage data', e);
        }
      }
      
      setIsInitialized(true); // Ensure app loads even if Firebase fails
    });

    const unsubscribeSales = onSnapshot(milkSalesDocRef, (docSnap) => {
      if (docSnap.exists() && !pendingSave.current && !docSnap.metadata.hasPendingWrites) {
        isRemoteUpdate.current = true;
        setState(prev => ({ ...prev, milkSales: docSnap.data().data || [] }));
      }
    });

    const unsubscribeLogs = onSnapshot(milkLogsDocRef, (docSnap) => {
      if (docSnap.exists() && !pendingSave.current && !docSnap.metadata.hasPendingWrites) {
        isRemoteUpdate.current = true;
        setState(prev => ({ ...prev, milkLogs: docSnap.data().data || [] }));
      }
    });

    return () => {
      unsubscribeState();
      unsubscribeSales();
      unsubscribeLogs();
    };
  }, []);

  useEffect(() => {
    // Store the current value of the flag
    const wasRemoteUpdate = isRemoteUpdate.current;
    
    // Reset the remote update flag immediately so synchronous onSnapshot events
    // triggered by setDoc can set it back to true for the next render
    isRemoteUpdate.current = false;

    // Only send updates if we are initialized and this wasn't a remote update
    if (isInitialized && !wasRemoteUpdate) {
      const stateDocRef = doc(db, 'farm', 'main_state');
      const milkSalesDocRef = doc(db, 'farm', 'milk_sales');
      const milkLogsDocRef = doc(db, 'farm', 'milk_logs');
      
      const stateToSave = sanitizeObject({ ...state });
      delete (stateToSave as any).currentUser; // Don't sync current user across devices
      
      const milkSales = stateToSave.milkSales || [];
      const milkLogs = stateToSave.milkLogs || [];
      
      delete (stateToSave as any).milkSales;
      delete (stateToSave as any).milkLogs;
      
      const stateString = JSON.stringify(stateToSave);
      
      if (stateString !== lastSyncedState.current || state.milkSales !== lastMilkSales.current || state.milkLogs !== lastMilkLogs.current) {
        console.log('Scheduling state sync to Firebase');
        pendingSave.current = true;
        lastSyncedState.current = stateString;
        lastMilkSales.current = state.milkSales;
        lastMilkLogs.current = state.milkLogs;
        
        // Save to local storage as a backup immediately
        try {
          localStorage.setItem('farm_state', JSON.stringify({ ...stateToSave, milkSales, milkLogs }));
        } catch (e) {
          console.error("Error saving to local storage:", e);
        }
        
        const timeoutId = setTimeout(() => {
          Promise.all([
            setDoc(stateDocRef, stateToSave),
            setDoc(milkSalesDocRef, { data: milkSales }),
            setDoc(milkLogsDocRef, { data: milkLogs })
          ])
            .then(() => {
              pendingSave.current = false;
              console.log('Successfully synced state to Firebase');
            })
            .catch(e => {
              pendingSave.current = false;
              console.error("Error saving to Firebase:", e);
            });
        }, 1500); // 1.5 seconds debounce
        
        return () => clearTimeout(timeoutId);
      }
    }

    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state, isInitialized]);

  const setLanguage = (lang: Language) => setState(prev => ({ ...prev, language: lang }));
  const setTheme = (theme: Theme) => setState(prev => ({ ...prev, theme }));

  const addProtocol = (protocol: OvsynchProtocol) => setState(prev => ({ ...prev, protocols: [...(prev.protocols || []), protocol] }));
  const updateProtocol = (id: string, updates: Partial<OvsynchProtocol>) => setState(prev => ({
    ...prev,
    protocols: (prev.protocols || []).map(p => p.id === id ? { ...p, ...updates } : p)
  }));
  const deleteProtocol = (id: string) => setState(prev => ({
    ...prev,
    protocols: (prev.protocols || []).filter(p => p.id !== id)
  }));

  const addAnimal = (animal: Animal) => setState(prev => ({ ...prev, animals: [...prev.animals, animal] }));
  const updateAnimal = (id: string, updates: Partial<Animal>) => setState(prev => ({
    ...prev,
    animals: prev.animals.map(a => a.id === id ? { ...a, ...updates } : a)
  }));
  const deleteAnimal = (id: string) => setState(prev => ({
    ...prev,
    animals: prev.animals.filter(a => a.id !== id)
  }));

  const addMilkLog = (log: MilkLog) => setState(prev => ({ 
    ...prev, 
    milkLogs: [...prev.milkLogs, log],
    lastMilkRate: log.ratePerKg
  }));
  const updateMilkLog = (id: string, updates: Partial<MilkLog>) => setState(prev => ({
    ...prev,
    milkLogs: prev.milkLogs.map(l => l.id === id ? { ...l, ...updates } : l)
  }));
  const deleteMilkLog = (id: string) => setState(prev => ({
    ...prev,
    milkLogs: prev.milkLogs.filter(l => l.id !== id)
  }));

  const addExpense = (exp: ExpenseRecord) => setState(prev => ({ ...prev, expenses: [...prev.expenses, exp] }));
  const updateExpense = (id: string, updates: Partial<ExpenseRecord>) => setState(prev => ({
    ...prev,
    expenses: prev.expenses.map(e => e.id === id ? { ...e, ...updates } : e)
  }));
  const deleteExpense = (id: string) => setState(prev => ({
    ...prev,
    expenses: prev.expenses.filter(e => e.id !== id)
  }));

  const addBreeding = (rec: BreedingRecord) => setState(prev => {
    // Deduct semen if bullName is provided (assuming bullName refers to semen stock)
    const newSemenStocks = prev.semenStocks.map(s => {
      if (s.name === rec.bullName || s.id === rec.bullName) {
        return { ...s, usedQuantity: s.usedQuantity + 1 };
      }
      return s;
    });
    return { ...prev, breedingRecords: [...prev.breedingRecords, rec], semenStocks: newSemenStocks };
  });
  const updateBreeding = (id: string, updates: Partial<BreedingRecord>) => setState(prev => ({
    ...prev,
    breedingRecords: prev.breedingRecords.map(r => r.id === id ? { ...r, ...updates } : r)
  }));
  const deleteBreeding = (id: string) => setState(prev => ({
    ...prev,
    breedingRecords: prev.breedingRecords.filter(r => r.id !== id)
  }));

  const addHealth = (rec: HealthRecord) => setState(prev => ({ ...prev, healthRecords: [...prev.healthRecords, rec] }));
  const updateHealth = (id: string, updates: Partial<HealthRecord>) => setState(prev => ({
    ...prev,
    healthRecords: prev.healthRecords.map(r => r.id === id ? { ...r, ...updates } : r)
  }));
  const deleteHealth = (id: string) => setState(prev => ({
    ...prev,
    healthRecords: prev.healthRecords.filter(r => r.id !== id)
  }));

  const addFeedStock = (stock: FeedStock) => setState(prev => ({ ...prev, feedStocks: [...prev.feedStocks, stock] }));
  const updateFeedStock = (id: string, updates: Partial<FeedStock>) => setState(prev => ({
    ...prev,
    feedStocks: prev.feedStocks.map(s => s.id === id ? { ...s, ...updates } : s)
  }));
  const deleteFeedStock = (id: string) => setState(prev => {
    try {
      const newStocks = prev.feedStocks.filter(s => s.id !== id);
      return { ...prev, feedStocks: newStocks };
    } catch (e) {
      console.error('Failed to delete feed stock:', e);
      return prev;
    }
  });

  const addSemenStock = (stock: SemenStock) => setState(prev => ({ ...prev, semenStocks: [...prev.semenStocks, stock] }));
  const updateSemenStock = (id: string, updates: Partial<SemenStock>) => setState(prev => ({
    ...prev,
    semenStocks: prev.semenStocks.map(s => s.id === id ? { ...s, ...updates } : s)
  }));
  const deleteSemenStock = (id: string) => setState(prev => ({
    ...prev,
    semenStocks: prev.semenStocks.filter(s => s.id !== id)
  }));

  const addMedicineStock = (stock: MedicineStock) => setState(prev => ({ ...prev, medicineStocks: [...(prev.medicineStocks || []), stock] }));
  const updateMedicineStock = (id: string, updates: Partial<MedicineStock>) => setState(prev => ({
    ...prev,
    medicineStocks: (prev.medicineStocks || []).map(s => s.id === id ? { ...s, ...updates } : s)
  }));
  const deleteMedicineStock = (id: string) => setState(prev => ({
    ...prev,
    medicineStocks: (prev.medicineStocks || []).filter(s => s.id !== id)
  }));

  const addMedicineLog = (log: MedicineLog) => setState(prev => {
    const newStocks = (prev.medicineStocks || []).map(s => {
      if (s.id === log.medicineId) {
        if (log.type === 'IN') {
          return { ...s, quantity: s.quantity + log.quantity };
        } else if (log.type === 'OUT') {
          return { ...s, quantity: s.quantity - log.quantity };
        }
      }
      return s;
    });

    let newExpenses = prev.expenses;
    if (log.type === 'OUT') {
      const expense: ExpenseRecord = {
        id: Date.now().toString(),
        date: log.date,
        type: 'Medicine Usage',
        description: `Used ${log.quantity} of medicine (ID: ${log.medicineId}) ${log.animalId ? `for animal ${log.animalId}` : ''}`,
        amount: log.totalPrice,
        accountType: 'Cash'
      };
      newExpenses = [...prev.expenses, expense];
    }

    return { 
      ...prev, 
      medicineLogs: [...(prev.medicineLogs || []), log], 
      medicineStocks: newStocks,
      expenses: newExpenses
    };
  });

  const updateMedicineLog = (id: string, updates: Partial<MedicineLog>) => setState(prev => {
    const oldLog = (prev.medicineLogs || []).find(l => l.id === id);
    if (!oldLog) return prev;

    const newLog = { ...oldLog, ...updates };
    
    let newStocks = (prev.medicineStocks || []).map(s => {
      if (s.id === oldLog.medicineId) {
        if (oldLog.type === 'IN') return { ...s, quantity: s.quantity - oldLog.quantity };
        if (oldLog.type === 'OUT') return { ...s, quantity: s.quantity + oldLog.quantity };
      }
      return s;
    });

    newStocks = newStocks.map(s => {
      if (s.id === newLog.medicineId) {
        if (newLog.type === 'IN') return { ...s, quantity: s.quantity + newLog.quantity };
        if (newLog.type === 'OUT') return { ...s, quantity: s.quantity - newLog.quantity };
      }
      return s;
    });

    return {
      ...prev,
      medicineLogs: (prev.medicineLogs || []).map(l => l.id === id ? newLog : l),
      medicineStocks: newStocks
    };
  });

  const deleteMedicineLog = (id: string) => setState(prev => {
    const oldLog = (prev.medicineLogs || []).find(l => l.id === id);
    if (!oldLog) return prev;

    let newStocks = (prev.medicineStocks || []).map(s => {
      if (s.id === oldLog.medicineId) {
        if (oldLog.type === 'IN') return { ...s, quantity: s.quantity - oldLog.quantity };
        if (oldLog.type === 'OUT') return { ...s, quantity: s.quantity + oldLog.quantity };
      }
      return s;
    });

    return {
      ...prev,
      medicineLogs: (prev.medicineLogs || []).filter(l => l.id !== id),
      medicineStocks: newStocks
    };
  });

  const addAccountTransaction = (tx: AccountTransaction) => setState(prev => {
    const newBalance = tx.type === 'Credit' ? tx.amount : -tx.amount;
    const accounts = { ...prev.accounts };
    if (tx.accountType === 'Cash') accounts.cashBalance += newBalance;
    else accounts.bankBalance += newBalance;
    
    return { 
      ...prev, 
      accountTransactions: [...prev.accountTransactions, tx],
      accounts
    };
  });

  const updateAccountTransaction = (id: string, updates: Partial<AccountTransaction>) => setState(prev => {
    const oldTx = prev.accountTransactions.find(t => t.id === id);
    if (!oldTx) return prev;

    const newTx = { ...oldTx, ...updates };
    
    // Reverse old balance impact
    const oldBalanceAdj = oldTx.type === 'Credit' ? -oldTx.amount : oldTx.amount;
    const accounts = { ...prev.accounts };
    if (oldTx.accountType === 'Cash') accounts.cashBalance += oldBalanceAdj;
    else accounts.bankBalance += oldBalanceAdj;

    // Apply new balance impact
    const newBalanceAdj = newTx.type === 'Credit' ? newTx.amount : -newTx.amount;
    if (newTx.accountType === 'Cash') accounts.cashBalance += newBalanceAdj;
    else accounts.bankBalance += newBalanceAdj;

    return {
      ...prev,
      accountTransactions: prev.accountTransactions.map(t => t.id === id ? newTx : t),
      accounts
    };
  });

  const deleteAccountTransaction = (id: string) => setState(prev => {
    const tx = prev.accountTransactions.find(t => t.id === id);
    if (!tx) return prev;
    
    const balanceAdj = tx.type === 'Credit' ? -tx.amount : tx.amount;
    const accounts = { ...prev.accounts };
    if (tx.accountType === 'Cash') accounts.cashBalance += balanceAdj;
    else accounts.bankBalance += balanceAdj;
    
    return {
      ...prev,
      accountTransactions: prev.accountTransactions.filter(t => t.id !== id),
      accounts
    };
  });

  const addFeedPlan = (plan: FeedPlan) => setState(prev => ({ ...prev, feedPlans: [...prev.feedPlans, plan] }));
  const updateFeedPlan = (id: string, updates: Partial<FeedPlan>) => setState(prev => ({
    ...prev,
    feedPlans: prev.feedPlans.map(p => p.id === id ? { ...p, ...updates } : p)
  }));
  const deleteFeedPlan = (id: string) => setState(prev => ({
    ...prev,
    feedPlans: prev.feedPlans.filter(p => p.id !== id)
  }));

  const addWorker = (worker: Worker) => setState(prev => ({ ...prev, workers: [...prev.workers, worker] }));
  const updateWorker = (id: string, updates: Partial<Worker>) => setState(prev => ({
    ...prev,
    workers: prev.workers.map(w => w.id === id ? { ...w, ...updates } : w)
  }));
  const deleteWorker = (id: string) => setState(prev => ({
    ...prev,
    workers: prev.workers.filter(w => w.id !== id)
  }));

  const addSalaryRecord = (rec: SalaryRecord) => setState(prev => ({ ...prev, salaryRecords: [...prev.salaryRecords, rec] }));
  const updateSalaryRecord = (id: string, updates: Partial<SalaryRecord>) => setState(prev => ({
    ...prev,
    salaryRecords: prev.salaryRecords.map(r => r.id === id ? { ...r, ...updates } : r)
  }));
  const deleteSalaryRecord = (id: string) => setState(prev => ({
    ...prev,
    salaryRecords: prev.salaryRecords.filter(r => r.id !== id)
  }));

  const addMilkCustomer = (customer: MilkCustomer) => setState(prev => ({ ...prev, milkCustomers: [...prev.milkCustomers, customer] }));
  const updateMilkCustomer = (id: string, updates: Partial<MilkCustomer>) => setState(prev => ({
    ...prev,
    milkCustomers: prev.milkCustomers.map(c => c.id === id ? { ...c, ...updates } : c)
  }));
  const deleteMilkCustomer = (id: string) => setState(prev => ({
    ...prev,
    milkCustomers: prev.milkCustomers.filter(c => c.id !== id),
    milkSales: prev.milkSales.filter(s => s.customerId !== id)
  }));

  const addMilkSale = (sale: MilkSale) => setState(prev => ({ ...prev, milkSales: [...prev.milkSales, sale] }));
  const updateMilkSale = (id: string, updates: Partial<MilkSale>) => setState(prev => ({
    ...prev,
    milkSales: prev.milkSales.map(s => s.id === id ? { ...s, ...updates } : s)
  }));
  const deleteMilkSale = (id: string) => setState(prev => ({
    ...prev,
    milkSales: prev.milkSales.filter(s => s.id !== id)
  }));

  const setCurrentUser = (user: User | null) => setState(prev => ({ ...prev, currentUser: user }));
  const addUser = (user: User) => setState(prev => ({ ...prev, users: [...prev.users, user] }));
  const updateUser = (id: string, updates: Partial<User>) => setState(prev => ({
    ...prev,
    users: prev.users.map(u => u.id === id ? { ...u, ...updates } : u)
  }));
  const deleteUser = (id: string) => setState(prev => ({
    ...prev,
    users: prev.users.filter(u => u.id !== id)
  }));

  const updateAccounts = (updates: Partial<{ cashBalance: number, bankBalance: number }>) => setState(prev => ({
    ...prev,
    accounts: { ...prev.accounts, ...updates }
  }));

  const updateFeedCosts = (costs: Partial<{ wanda: number; silage: number; straw: number; gf: number }>) => setState(prev => ({
    ...prev,
    feedCosts: { ...(prev.feedCosts || { wanda: 100, silage: 30, straw: 20, gf: 10 }), ...costs }
  }));

  const syncState = () => {
    // Firebase sync is handled automatically via useEffect
  };

  const processDailyFeed = () => setState(prev => {
    const newStocks = prev.feedStocks.map(s => ({ ...s }));
    
    (prev.wandaFeedPlans || []).forEach(plan => {
      const count = plan.animalCount || 0;
      const updateStock = (type: string, perAnimalAmount: number) => {
        const totalAmount = (Number(perAnimalAmount) || 0) * count;
        if (totalAmount <= 0) return;
        const stockIndex = newStocks.findIndex(s => 
          s.type === type || s.name.toLowerCase() === type.toLowerCase()
        );
        if (stockIndex > -1) {
          newStocks[stockIndex].usedQuantity += totalAmount;
        }
      };

      updateStock('Wanda', plan.wandaPerAnimal || 0);
      updateStock('Silage', plan.silagePerAnimal || 0);
      updateStock('Wheat straw', plan.strawPerAnimal || 0);
      updateStock('Other', plan.greenFodderPerAnimal || 0);
    });

    return { ...prev, feedStocks: newStocks };
  });

  const processMonthlyFeed = () => setState(prev => {
    const newStocks = prev.feedStocks.map(s => ({ ...s }));
    
    (prev.wandaFeedPlans || []).forEach(plan => {
      const count = plan.animalCount || 0;
      const updateStock = (type: string, perAnimalAmount: number) => {
        const totalAmount = (Number(perAnimalAmount) || 0) * count * 30;
        if (totalAmount <= 0) return;
        const stockIndex = newStocks.findIndex(s => 
          s.type === type || s.name.toLowerCase() === type.toLowerCase()
        );
        if (stockIndex > -1) {
          newStocks[stockIndex].usedQuantity += totalAmount;
        }
      };

      updateStock('Wanda', plan.wandaPerAnimal || 0);
      updateStock('Silage', plan.silagePerAnimal || 0);
      updateStock('Wheat straw', plan.strawPerAnimal || 0);
      updateStock('Other', plan.greenFodderPerAnimal || 0);
    });

    return { ...prev, feedStocks: newStocks };
  });

  const addHeiferWeight = (record: HeiferWeightRecord) => setState(prev => ({ ...prev, heiferWeights: [...(prev.heiferWeights || []), record] }));
  const updateHeiferWeight = (id: string, updates: Partial<HeiferWeightRecord>) => setState(prev => ({
    ...prev,
    heiferWeights: (prev.heiferWeights || []).map(r => r.id === id ? { ...r, ...updates } : r)
  }));
  const deleteHeiferWeight = (id: string) => setState(prev => ({
    ...prev,
    heiferWeights: (prev.heiferWeights || []).filter(r => r.id !== id)
  }));

  const dismissNotification = (id: string) => setState(prev => ({
    ...prev,
    dismissedNotifications: [...(prev.dismissedNotifications || []), id]
  }));

  const dismissAllNotifications = (ids: string[]) => setState(prev => ({
    ...prev,
    dismissedNotifications: [...new Set([...(prev.dismissedNotifications || []), ...ids])]
  }));

  const addWandaIngredient = (ingredient: WandaIngredient) => setState(prev => ({ ...prev, wandaIngredients: [...(prev.wandaIngredients || []), ingredient] }));
  const updateWandaIngredient = (id: string, updates: Partial<WandaIngredient>) => setState(prev => ({
    ...prev,
    wandaIngredients: (prev.wandaIngredients || []).map(i => i.id === id ? { ...i, ...updates } : i)
  }));
  const deleteWandaIngredient = (id: string) => setState(prev => ({
    ...prev,
    wandaIngredients: (prev.wandaIngredients || []).filter(i => i.id !== id)
  }));

  const addWandaStockEntry = (entry: WandaStockEntry) => setState(prev => {
    const newIngredients = (prev.wandaIngredients || []).map(i => {
      if (i.id === entry.ingredientId) {
        return { ...i, currentStock: i.currentStock + entry.quantityIn };
      }
      return i;
    });
    return { 
      ...prev, 
      wandaStockEntries: [...(prev.wandaStockEntries || []), entry],
      wandaIngredients: newIngredients
    };
  });
  const updateWandaStockEntry = (id: string, updates: Partial<WandaStockEntry>) => setState(prev => {
    const oldEntry = (prev.wandaStockEntries || []).find(e => e.id === id);
    if (!oldEntry) return prev;
    const newEntry = { ...oldEntry, ...updates };
    
    const newIngredients = (prev.wandaIngredients || []).map(i => {
      if (i.id === oldEntry.ingredientId) {
        return { ...i, currentStock: i.currentStock - oldEntry.quantityIn + newEntry.quantityIn };
      }
      return i;
    });

    return {
      ...prev,
      wandaStockEntries: (prev.wandaStockEntries || []).map(e => e.id === id ? newEntry : e),
      wandaIngredients: newIngredients
    };
  });
  const deleteWandaStockEntry = (id: string) => setState(prev => {
    const oldEntry = (prev.wandaStockEntries || []).find(e => e.id === id);
    if (!oldEntry) return prev;
    
    const newIngredients = (prev.wandaIngredients || []).map(i => {
      if (i.id === oldEntry.ingredientId) {
        return { ...i, currentStock: i.currentStock - oldEntry.quantityIn };
      }
      return i;
    });

    return {
      ...prev,
      wandaStockEntries: (prev.wandaStockEntries || []).filter(e => e.id !== id),
      wandaIngredients: newIngredients
    };
  });

  const addWandaRateHistory = (history: WandaRateHistory) => setState(prev => ({ ...prev, wandaRateHistory: [...(prev.wandaRateHistory || []), history] }));

  const addWandaFormula = (formula: WandaFormula) => setState(prev => ({ ...prev, wandaFormulas: [...(prev.wandaFormulas || []), formula] }));
  const updateWandaFormula = (id: string, updates: Partial<WandaFormula>) => setState(prev => ({
    ...prev,
    wandaFormulas: (prev.wandaFormulas || []).map(f => f.id === id ? { ...f, ...updates } : f)
  }));
  const deleteWandaFormula = (id: string) => setState(prev => ({
    ...prev,
    wandaFormulas: (prev.wandaFormulas || []).filter(f => f.id !== id)
  }));

  const addWandaProduction = (production: WandaProduction) => setState(prev => {
    const formula = (prev.wandaFormulas || []).find(f => f.id === production.formulaId);
    if (!formula) return prev;
    
    const multiplier = production.producedKg / formula.baseUnit;
    
    const newIngredients = (prev.wandaIngredients || []).map(i => {
      const formulaIng = formula.ingredients.find(fi => fi.ingredientId === i.id);
      if (formulaIng) {
        const usedQty = formulaIng.quantity * multiplier;
        return { ...i, currentStock: i.currentStock - usedQty };
      }
      return i;
    });

    return { 
      ...prev, 
      wandaProductions: [...(prev.wandaProductions || []), production],
      wandaIngredients: newIngredients
    };
  });
  const updateWandaProduction = (id: string, updates: Partial<WandaProduction>) => setState(prev => {
    const oldProd = (prev.wandaProductions || []).find(p => p.id === id);
    if (!oldProd) return prev;
    const newProd = { ...oldProd, ...updates };

    const oldFormula = (prev.wandaFormulas || []).find(f => f.id === oldProd.formulaId);
    const newFormula = (prev.wandaFormulas || []).find(f => f.id === newProd.formulaId);

    if (!oldFormula || !newFormula) return prev;

    const oldMultiplier = oldProd.producedKg / oldFormula.baseUnit;
    const newMultiplier = newProd.producedKg / newFormula.baseUnit;

    const newIngredients = (prev.wandaIngredients || []).map(i => {
      let stock = i.currentStock;
      
      const oldFormulaIng = oldFormula.ingredients.find(fi => fi.ingredientId === i.id);
      if (oldFormulaIng) {
        stock += oldFormulaIng.quantity * oldMultiplier;
      }

      const newFormulaIng = newFormula.ingredients.find(fi => fi.ingredientId === i.id);
      if (newFormulaIng) {
        stock -= newFormulaIng.quantity * newMultiplier;
      }

      return { ...i, currentStock: stock };
    });

    return {
      ...prev,
      wandaProductions: (prev.wandaProductions || []).map(p => p.id === id ? newProd : p),
      wandaIngredients: newIngredients
    };
  });
  const deleteWandaProduction = (id: string) => setState(prev => {
    const oldProd = (prev.wandaProductions || []).find(p => p.id === id);
    if (!oldProd) return prev;

    const oldFormula = (prev.wandaFormulas || []).find(f => f.id === oldProd.formulaId);
    if (!oldFormula) return prev;

    const oldMultiplier = oldProd.producedKg / oldFormula.baseUnit;

    const newIngredients = (prev.wandaIngredients || []).map(i => {
      const oldFormulaIng = oldFormula.ingredients.find(fi => fi.ingredientId === i.id);
      if (oldFormulaIng) {
        return { ...i, currentStock: i.currentStock + oldFormulaIng.quantity * oldMultiplier };
      }
      return i;
    });

    return {
      ...prev,
      wandaProductions: (prev.wandaProductions || []).filter(p => p.id !== id),
      wandaIngredients: newIngredients
    };
  });

  const addIngredientNutrition = (nutrition: IngredientNutrition) => setState(prev => ({
    ...prev,
    ingredientNutrition: [...(prev.ingredientNutrition || []), nutrition]
  }));
  const updateIngredientNutrition = (id: string, updates: Partial<IngredientNutrition>) => setState(prev => ({
    ...prev,
    ingredientNutrition: (prev.ingredientNutrition || []).map(n => n.id === id ? { ...n, ...updates } : n)
  }));
  const deleteIngredientNutrition = (id: string) => setState(prev => ({
    ...prev,
    ingredientNutrition: (prev.ingredientNutrition || []).filter(n => n.id !== id)
  }));

  const addWandaFeedPlan = (plan: WandaFeedPlan) => setState(prev => ({
    ...prev,
    wandaFeedPlans: [...(prev.wandaFeedPlans || []), plan]
  }));
  const updateWandaFeedPlan = (id: string, updates: Partial<WandaFeedPlan>) => setState(prev => ({
    ...prev,
    wandaFeedPlans: (prev.wandaFeedPlans || []).map(p => p.id === id ? { ...p, ...updates } : p)
  }));
  const deleteWandaFeedPlan = (id: string) => setState(prev => ({
    ...prev,
    wandaFeedPlans: (prev.wandaFeedPlans || []).filter(p => p.id !== id)
  }));

  const addWandaAnimalGroup = (group: WandaAnimalGroup) => setState(prev => ({
    ...prev,
    wandaAnimalGroups: [...(prev.wandaAnimalGroups || []), group]
  }));
  const updateWandaAnimalGroup = (id: string, updates: Partial<WandaAnimalGroup>) => setState(prev => ({
    ...prev,
    wandaAnimalGroups: (prev.wandaAnimalGroups || []).map(g => g.id === id ? { ...g, ...updates } : g)
  }));
  const deleteWandaAnimalGroup = (id: string) => setState(prev => ({
    ...prev,
    wandaAnimalGroups: (prev.wandaAnimalGroups || []).filter(g => g.id !== id)
  }));

  const addAnimalSale = (sale: any) => setState(prev => ({ ...prev, animalSales: [...(prev.animalSales || []), sale] }));
  const updateAnimalSale = (id: string, updates: any) => setState(prev => ({
    ...prev,
    animalSales: (prev.animalSales || []).map(s => s.id === id ? { ...s, ...updates } : s)
  }));
  const deleteAnimalSale = (id: string) => setState(prev => ({ ...prev, animalSales: (prev.animalSales || []).filter(s => s.id !== id) }));

  const addAnimalPurchase = (purchase: any) => setState(prev => ({ ...prev, animalPurchases: [...(prev.animalPurchases || []), purchase] }));
  const updateAnimalPurchase = (id: string, updates: any) => setState(prev => ({
    ...prev,
    animalPurchases: (prev.animalPurchases || []).map(p => p.id === id ? { ...p, ...updates } : p)
  }));
  const deleteAnimalPurchase = (id: string) => setState(prev => ({ ...prev, animalPurchases: (prev.animalPurchases || []).filter(p => p.id !== id) }));

  return {
    state,
    wsStatus,
    syncState,
    isInitialized,
    setLanguage,
    setTheme,
    addProtocol,
    updateProtocol,
    deleteProtocol,
    addAnimal,
    updateAnimal,
    deleteAnimal,
    addMilkLog,
    updateMilkLog,
    deleteMilkLog,
    addExpense,
    updateExpense,
    deleteExpense,
    addBreeding,
    updateBreeding,
    deleteBreeding,
    addHealth,
    updateHealth,
    deleteHealth,
    addFeedStock,
    updateFeedStock,
    deleteFeedStock,
    addSemenStock,
    updateSemenStock,
    deleteSemenStock,
    addMedicineStock,
    updateMedicineStock,
    deleteMedicineStock,
    addMedicineLog,
    updateMedicineLog,
    deleteMedicineLog,
    addAccountTransaction,
    updateAccountTransaction,
    deleteAccountTransaction,
    addFeedPlan,
    updateFeedPlan,
    deleteFeedPlan,
    addWorker,
    updateWorker,
    deleteWorker,
    addSalaryRecord,
    updateSalaryRecord,
    deleteSalaryRecord,
    addMilkCustomer,
    updateMilkCustomer,
    deleteMilkCustomer,
    addMilkSale,
    updateMilkSale,
    deleteMilkSale,
    setCurrentUser,
    addUser,
    updateUser,
    deleteUser,
    updateAccounts,
    processDailyFeed,
    processMonthlyFeed,
    addHeiferWeight,
    updateHeiferWeight,
    deleteHeiferWeight,
    dismissNotification,
    dismissAllNotifications,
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
    deleteWandaProduction,
    addIngredientNutrition,
    updateIngredientNutrition,
    deleteIngredientNutrition,
    addWandaFeedPlan,
    updateWandaFeedPlan,
    deleteWandaFeedPlan,
    addWandaAnimalGroup,
    updateWandaAnimalGroup,
    deleteWandaAnimalGroup,
    addAnimalSale,
    updateAnimalSale,
    deleteAnimalSale,
    addAnimalPurchase,
    updateAnimalPurchase,
    deleteAnimalPurchase,
    updateFeedCosts
  };
}
