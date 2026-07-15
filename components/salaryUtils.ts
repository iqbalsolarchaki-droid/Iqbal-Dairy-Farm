import { AppState } from "../types";

export const calculateSalaryForMonth = (state: AppState, workerId: string, monthStr: string) => {
  const worker = state.workers.find(w => w.id === workerId);
  if (!worker || !worker.monthlySalary) return '';

  const [year, month] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  
  let startDay = 1;
  let endDay = daysInMonth;

  if (worker.joiningDate) {
    const [jYear, jMonth, jDay] = worker.joiningDate.split('-').map(Number);
    if (jYear === year && jMonth === month) {
      startDay = jDay;
    } else if (jYear > year || (jYear === year && jMonth > month)) {
      return '0'; // Joined after this month
    }
  }

  if (worker.relievingDate) {
    const [rYear, rMonth, rDay] = worker.relievingDate.split('-').map(Number);
    if (rYear === year && rMonth === month) {
      endDay = rDay;
    } else if (rYear < year || (rYear === year && rMonth < month)) {
      return '0'; // Relieved before this month
    }
  }

  const daysWorked = endDay - startDay + 1;
  if (daysWorked <= 0) return '0';

  let calculated = 0;
  if (daysWorked === daysInMonth) {
    calculated = worker.monthlySalary;
  } else {
    calculated = Math.round((worker.monthlySalary / daysInMonth) * daysWorked);
  }
  return calculated.toString();
};

export const getWorkerStats = (state: AppState, workerId: string) => {
  const worker = state.workers.find(w => w.id === workerId);
  if (!worker) return { totalEarned: 0, totalPaid: 0, totalAdvance: 0, balance: 0, monthlyDetails: [] };

  const records = state.salaryRecords.filter(r => r.workerId === workerId);
  
  const monthlyDetailsMap: Record<string, { earned: number, paid: number, advance: number, balance: number }> = {};

  // 1. Generate all months from joiningDate to current month (or relievingDate)
  const now = new Date();
  let endYear = now.getFullYear();
  let endMonth = now.getMonth() + 1;

  if (worker.relievingDate) {
    const [rYear, rMonth] = worker.relievingDate.split('-').map(Number);
    if (rYear < endYear || (rYear === endYear && rMonth <= endMonth)) {
      endYear = rYear;
      endMonth = rMonth;
    }
  }

  let startYear = endYear;
  let startMonth = endMonth;

  if (worker.joiningDate) {
    const [jYear, jMonth] = worker.joiningDate.split('-').map(Number);
    startYear = jYear;
    startMonth = jMonth;
  }

  // Ensure start is not after end
  if (startYear < endYear || (startYear === endYear && startMonth <= endMonth)) {
    let currYear = startYear;
    let currMonth = startMonth;
    while (currYear < endYear || (currYear === endYear && currMonth <= endMonth)) {
      const monthStr = `${currYear}-${currMonth.toString().padStart(2, '0')}`;
      
      // Auto-calculate earned for this month
      const autoEarned = Number(calculateSalaryForMonth(state, workerId, monthStr) || 0);

      // Also check if there's a manual override in records (optional but safe)
      const manualEarned = records.filter(r => r.month === monthStr && r.type === 'Salary Earned').reduce((sum, r) => sum + r.amount, 0);
      
      monthlyDetailsMap[monthStr] = { 
        earned: manualEarned > 0 ? manualEarned : autoEarned, 
        paid: 0, 
        advance: 0, 
        balance: 0 
      };

      currMonth++;
      if (currMonth > 12) {
        currMonth = 1;
        currYear++;
      }
    }
  }

  // 2. Add records (Payments & Advances, and any out-of-bound records)
  records.forEach(r => {
    if (!monthlyDetailsMap[r.month]) {
      monthlyDetailsMap[r.month] = { earned: 0, paid: 0, advance: 0, balance: 0 };
      if (r.type === 'Salary Earned') {
        monthlyDetailsMap[r.month].earned += r.amount;
      }
    }
    if (r.type === 'Payment') monthlyDetailsMap[r.month].paid += r.amount;
    if (r.type === 'Advance') monthlyDetailsMap[r.month].advance += r.amount;
  });

  let totalEarned = 0;
  let totalPaid = 0;
  let totalAdvance = 0;

  let runningBalance = 0;
  const sortedMonths = Object.keys(monthlyDetailsMap).sort();
  sortedMonths.forEach(m => {
    const detail = monthlyDetailsMap[m];
    totalEarned += detail.earned;
    totalPaid += detail.paid;
    totalAdvance += detail.advance;
    
    runningBalance += detail.earned - detail.paid - detail.advance;
    detail.balance = runningBalance;
  });

  const balance = totalEarned - totalPaid - totalAdvance;

  return { 
    totalEarned,
    totalPaid, 
    totalAdvance, 
    balance, 
    monthlyDetails: sortedMonths.reverse().map(m => ({ month: m, ...monthlyDetailsMap[m] })) 
  };
};

export const getOverallSalaryStats = (state: AppState) => {
  let totalEarnedOverall = 0;
  let totalPaidOverall = 0;
  let totalAdvanceOverall = 0;

  state.workers.forEach(w => {
    const stats = getWorkerStats(state, w.id);
    totalEarnedOverall += stats.totalEarned;
    totalPaidOverall += stats.totalPaid;
    totalAdvanceOverall += stats.totalAdvance;
  });

  return { totalEarnedOverall, totalPaidOverall, totalAdvanceOverall, balanceOverall: totalEarnedOverall - totalPaidOverall - totalAdvanceOverall };
};
