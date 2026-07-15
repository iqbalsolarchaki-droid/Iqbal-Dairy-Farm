
export type AnimalStatus = 'Milking' | 'Dry' | 'Pregnant' | 'Sold' | 'Heifer' | 'Insemination' | 'Insemination + Milking' | 'Pregnant + Milking' | 'Abortion' | 'Abortion + Milking' | 'Protocol' | 'Expire';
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
  sectionNo?: number; // 1 to 50
  motherTagNumber?: string;
  fatherName?: string;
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
  status: 'Repeat' | 'Matricure' | 'Protocol' | 'Confirm' | 'Success' | 'Pending' | 'Expired' | 'Sold';
  pregnancyCheckDate?: string;
  milkStopDate?: string;
  closeUpDate?: string;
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
  type: string;
  description: string;
  amount: number;
  accountType?: 'Cash' | 'Bank';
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
  type: 'Silage' | 'Wanda' | 'Wheat straw' | 'Semen' | 'Other';
  totalQuantity: number; // in KG or Units for Semen
  usedQuantity: number;
  unitPrice: number;
  lastUpdated: string;
}

export interface SemenStock {
  id: string;
  name: string;
  price: number;
  quantity: number;
  usedQuantity: number;
  type: 'Sexed' | 'Conventional';
  lastUpdated: string;
}

export interface MedicineStock {
  id: string;
  name: string;
  unit: 'ML' | 'Vial';
  quantity: number;
  pricePerUnit: number;
  lastUpdated: string;
}

export interface MedicineLog {
  id: string;
  medicineId: string;
  date: string;
  type: 'IN' | 'OUT';
  quantity: number;
  totalPrice: number;
  animalId?: string;
  notes?: string;
}

export interface AccountTransaction {
  id: string;
  date: string;
  type: 'Debit' | 'Credit';
  accountType: 'Cash' | 'Bank';
  amount: number;
  description: string;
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
  section: string;
  notes?: string;
  wandaType?: string;
  wandaRate?: number;
  silageRate?: number;
  bhosaRate?: number;
  wandaCost?: number;
  silageCost?: number;
  bhosaCost?: number;
  totalCost?: number;
}

export interface Worker {
  id: string;
  name: string;
  position: string;
  monthlySalary: number;
  joiningDate: string;
  relievingDate?: string;
}

export interface SalaryRecord {
  id: string;
  workerId: string;
  date: string;
  amount: number;
  type: 'Salary Earned' | 'Payment' | 'Advance';
  month: string; // YYYY-MM
  notes?: string;
}

export interface MilkCustomer {
  id: string; // Auto-generated MDF01, MDF02, etc.
  name: string;
  phone: string;
  address: string;
  rate: number;
  createdAt: string;
}

export interface MilkSale {
  id: string;
  customerId: string;
  date: string;
  morning: number;
  evening: number;
  totalMilk: number;
  amount: number;
  payment: number;
  arrears: number;
}

export interface CashAccount {
  cashBalance: number;
  bankBalance: number;
}

export interface HeiferWeightRecord {
  id: string;
  animalId: string;
  date: string;
  previousWeight: number;
  previousDate?: string;
  currentWeight: number;
  weightGain: number;
  dailyGainGrams?: number;
  notes?: string;
}

export interface WandaIngredient {
  id: string;
  name: string;
  unit: string; // 'KG'
  ratePerKg: number;
  minStockLevel: number;
  currentStock: number;
}

export interface WandaStockEntry {
  id: string;
  date: string;
  ingredientId: string;
  quantityIn: number;
  rate: number;
  totalValue: number;
}

export interface WandaRateHistory {
  id: string;
  ingredientId: string;
  oldRate: number;
  newRate: number;
  date: string;
}

export interface WandaFormulaIngredient {
  ingredientId: string;
  quantity: number;
  estimatedPricePerKg?: number;
}

export interface WandaFormula {
  id: string;
  formulaNumber: string;
  name: string;
  ingredients: WandaFormulaIngredient[];
  baseUnit: number; // e.g., 100 KG
  animalCategory?: string;
  laborCost?: number;
  targetCp?: number;
  budgetPerKg?: number;
}

export interface WandaProduction {
  id: string;
  date: string;
  formulaId: string;
  producedKg: number;
  costPerKg: number;
  totalCost: number;
}

export interface IngredientNutrition {
  id: string;
  ingredientId: string;
  cp: number;
  starch: number;
  fiber: number;
  tdn: number;
  ash: number;
  fat: number;
  ndf: number;
  adf: number;
  me: number;
  nem: number;
  neg: number;
  nel: number;
  de: number;
  calcium: number;
  phosphorus: number;
  magnesium: number;
  potassium: number;
}

export interface WandaFeedPlan {
  id: string;
  name: string;
  animalCategory: string;
  formulaId: string;
  date: string;
  notes?: string;
  animalCount?: number;
  bodyWeight?: number;
  milkProduction?: number;
  milkFat?: number;
  feedingsPerDay?: number;
  wandaPerAnimal?: number;
  silagePerAnimal?: number;
  strawPerAnimal?: number;
  greenFodderName?: string;
  greenFodderPerAnimal?: number;
  wandaDM?: number;
  silageDM?: number;
  strawDM?: number;
  greenFodderDM?: number;
}

export interface WandaAnimalGroup {
  id: string;
  name: string;
  category: string;
  animalCount: number;
  avgWeight: number;
  avgMilk: number;
  fatPercentage: number;
}

export interface CalfFeedingScheduleEntry {
  id: string;
  stage: string;
  startDay: number;
  endDay: number;
  milkPerDay: number;
  feedings: number;
  instructions: string;
}

export interface CalfFeedingPlan {
  id: string;
  name: string;
  calfId?: string;
  calfBirthDate?: string;
  schedule: CalfFeedingScheduleEntry[];
  totalMilk: number;
  notes?: string;
  createdAt: string;
}

export interface AnimalPurchaseRecord {
  id: string;
  animalId: string;
  tagNumber: string;
  date: string;
  amount: number;
  sellerName: string;
  sellerPhone?: string;
  notes?: string;
  createdAt: string;
}

export interface AnimalSaleRecord {
  id: string;
  animalId: string;
  tagNumber: string;
  date: string;
  amount: number;
  buyerName: string;
  buyerPhone?: string;
  notes?: string;
  createdAt: string;
}

export interface OvsynchProtocol {
  id: string;
  tagNumbers: string;
  startDate: string; // YYYY-MM-DD
  startTime: string; // PM
  day7Date: string;
  day7Time: string; // PM
  day9Date: string;
  day9Time: string; // PM
  day10Date: string;
  day10Time: string; // AM
  createdAt: string;
}

export interface AppState {
  protocols: OvsynchProtocol[];
  animals: Animal[];
  milkLogs: MilkLog[];
  breedingRecords: BreedingRecord[];
  healthRecords: HealthRecord[];
  expenses: ExpenseRecord[];
  feedStocks: FeedStock[];
  feedPlans: FeedPlan[];
  workers: Worker[];
  salaryRecords: SalaryRecord[];
  milkCustomers: MilkCustomer[];
  milkSales: MilkSale[];
  users: User[];
  currentUser: User | null;
  lastMilkRate: number;
  calfFeedingPlans: CalfFeedingPlan[];
  language: Language;
  theme: Theme;
  accounts: CashAccount;
  semenStocks: SemenStock[];
  medicineStocks: MedicineStock[];
  medicineLogs: MedicineLog[];
  accountTransactions: AccountTransaction[];
  dismissedNotifications?: string[];
  heiferWeights: HeiferWeightRecord[];
  wandaIngredients: WandaIngredient[];
  wandaStockEntries: WandaStockEntry[];
  wandaRateHistory: WandaRateHistory[];
  wandaFormulas: WandaFormula[];
  wandaProductions: WandaProduction[];
  ingredientNutrition: IngredientNutrition[];
  wandaFeedPlans: WandaFeedPlan[];
  wandaAnimalGroups: WandaAnimalGroup[];
  animalSales: AnimalSaleRecord[];
  animalPurchases: AnimalPurchaseRecord[];
  feedCosts?: {
    wanda: number;
    silage: number;
    straw: number;
    gf: number;
  };
}
