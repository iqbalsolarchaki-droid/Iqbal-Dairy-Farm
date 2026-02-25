
import { useState, useEffect } from 'react';
import { AppState, Animal, MilkLog, BreedingRecord, HealthRecord, ExpenseRecord, Language, Theme, FeedStock, FeedPlan, Worker, SalaryRecord, User } from './types';

const STORAGE_KEY = 'dairypro_data_v1';

const initialData: AppState = {
  animals: [],
  milkLogs: [],
  breedingRecords: [],
  healthRecords: [],
  expenses: [],
  feedStocks: [],
  feedPlans: [],
  workers: [],
  salaryRecords: [],
  users: [
    {
      id: 'admin-1',
      username: 'Admin',
      password: 'Admin123',
      role: 'Admin',
      permissions: ['all'],
    }
  ],
  currentUser: null,
  lastMilkRate: 180,
  language: 'en',
  theme: 'light',
};

export function useStore() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...initialData, ...parsed };
      } catch (e) {
        return initialData;
      }
    }
    return initialData;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state]);

  const setLanguage = (lang: Language) => setState(prev => ({ ...prev, language: lang }));
  const setTheme = (theme: Theme) => setState(prev => ({ ...prev, theme }));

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

  const addBreeding = (rec: BreedingRecord) => setState(prev => ({ ...prev, breedingRecords: [...prev.breedingRecords, rec] }));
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
  const deleteFeedStock = (id: string) => setState(prev => ({
    ...prev,
    feedStocks: prev.feedStocks.filter(s => s.id !== id)
  }));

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

  return {
    state,
    setLanguage,
    setTheme,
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
    addFeedPlan,
    updateFeedPlan,
    deleteFeedPlan,
    addWorker,
    updateWorker,
    deleteWorker,
    addSalaryRecord,
    updateSalaryRecord,
    deleteSalaryRecord,
    setCurrentUser,
    addUser,
    updateUser,
    deleteUser,
    setState
  };
}
