
export type AnimalStatus = 'Milking' | 'Dry' | 'Pregnant' | 'Sold' | 'Heifer' | 'Insemination' | 'Insemination + Milking' | 'Pregnant + Milking' | 'Abortion' | 'Protocol' | 'Expire';
export type Gender = 'Male' | 'Female';

export interface Animal {
  id: string;
  name: string;
  tagNumber: string;
  breed: string;
  gender: Gender;
  dob: string;
  purchaseDate: string;
  lactationNumber: number;
  calvingDate?: string;
  milkStopDate?: string;
  status: AnimalStatus;
  photoUrl?: string;
}

export interface MilkLog {
  id: string;
  animalId: string;
  date: string;
  morning: number; // in KG
  afternoon: number; // in KG
  evening: number; // in KG
  ratePerKg: number;
  fatPercentage?: number;
}

export interface BreedingRecord {
  id: string;
  animalId: string;
  heatDate: string;
  aiDate?: string;
  bullName?: string;
  naabCode?: string;
  status: 'Repeat' | 'Matricure' | 'Protocol' | 'Confirm' | 'Success' | 'Pending';
  pregnancyCheckDate?: string;
  expectedCalvingDate?: string;
  notes: string;
}

export interface HealthRecord {
  id: string;
  animalId: string;
  date: string;
  type: 'Vaccination' | 'Medicine' | 'Doctor Visit' | 'Treatment';
  disease?: string;
  medicineName?: string;
  description: string;
  cost: number;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  type: 'Feed' | 'Labor' | 'Utility' | 'Maintenance' | 'Other';
  description: string;
  amount: number;
}

export type Language = 'en' | 'ur';
export type Theme = 'light' | 'dark';
export type UserRole = 'Admin' | 'Manager' | 'Staff';

export interface User {
  id: string;
  username: string;
  password?: string;
  role: UserRole;
  recoveryQuestion?: string;
  recoveryAnswer?: string;
  permissions: string[]; // e.g., ['animals:delete', 'expenses:add']
}

export interface FeedStock {
  id: string;
  name: string;
  totalQuantity: number; // in KG
  usedQuantity: number;
  unitPrice: number;
  lastUpdated: string;
}

export interface FeedPlan {
  id: string;
  animalId: string;
  wandaDaily: number; // KG
  silageDaily: number; // KG
  bhosaDaily: number; // KG
  mineralDaily: number; // Grams
  bufferDaily: number; // Grams
  wandaUsed: number;
  silageUsed: number;
  bhosaUsed: number;
  mineralUsed: number;
  bufferUsed: number;
  totalAllocated: number; // Total value or just a placeholder
  totalUsed: number;
  startDate: string;
  notes?: string;
}

export interface Worker {
  id: string;
  name: string;
  position: string;
  monthlySalary: number;
  joiningDate: string;
}

export interface SalaryRecord {
  id: string;
  workerId: string;
  date: string;
  amount: number;
  type: 'Salary' | 'Advance' | 'Bonus';
  month: string; // YYYY-MM
  notes?: string;
}

export interface AppState {
  animals: Animal[];
  milkLogs: MilkLog[];
  breedingRecords: BreedingRecord[];
  healthRecords: HealthRecord[];
  expenses: ExpenseRecord[];
  feedStocks: FeedStock[];
  feedPlans: FeedPlan[];
  workers: Worker[];
  salaryRecords: SalaryRecord[];
  users: User[];
  currentUser: User | null;
  lastMilkRate: number;
  language: Language;
  theme: Theme;
}
