import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ConfirmModal } from './ConfirmModal';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

import { AppState, MilkCustomer, MilkSale } from '../types';
import { formatDate } from '../utils';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';

const CustomerSelect = ({ 
  customers, 
  selectedId, 
  onSelect, 
  placeholder,
  required
}: { 
  customers: MilkCustomer[], 
  selectedId: string, 
  onSelect: (id: string) => void,
  placeholder: string,
  required?: boolean
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(query.toLowerCase()) || 
    c.phone.includes(query) ||
    c.id.toLowerCase().includes(query.toLowerCase())
  );

  const selectedCustomer = customers.find(c => c.id === selectedId);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="w-full p-2 border rounded-lg bg-white relative"
        onClick={() => setIsOpen(true)}
      >
        <input 
          type="text" 
          className="w-full bg-transparent outline-none text-black placeholder-gray-500"
          style={{ color: "black", backgroundColor: "white" }}
          placeholder={selectedCustomer ? `${selectedCustomer.id} - ${selectedCustomer.name}` : placeholder}
          value={isOpen ? query : (selectedCustomer ? `${selectedCustomer.id} - ${selectedCustomer.name}` : '')}
          onChange={e => {
            setQuery(e.target.value);
            setIsOpen(true);
            if (e.target.value === '') onSelect('');
          }}
          onFocus={() => setIsOpen(true)}
          required={required && !selectedId}
        />
        <span className="text-black text-xs absolute right-3 top-3">▼</span>
      </div>
      
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-xl max-h-60 overflow-y-auto text-black">
          {filtered.length > 0 ? (
            filtered.map(c => (
              <div 
                key={c.id} 
                className="p-3 hover:bg-blue-50 cursor-pointer text-black border-b border-gray-200 last:border-0 dark:text-black"
                style={{ color: 'black' }}
                onClick={() => {
                  onSelect(c.id);
                  setQuery('');
                  setIsOpen(false);
                }}
              >
                <div className="font-bold">{c.name}</div>
                <div className="text-xs text-black">{c.id} | {c.phone}</div>
              </div>
            ))
          ) : (
            <div className="p-3 text-black text-sm">No customers found</div>
          )}
        </div>
      )}
    </div>
  );
};

interface Props {
  state: AppState;
  addMilkCustomer: (customer: MilkCustomer) => void;
  updateMilkCustomer: (id: string, updates: Partial<MilkCustomer>) => void;
  deleteMilkCustomer: (id: string) => void;
  addMilkSale: (sale: MilkSale) => void;
  updateMilkSale: (id: string, updates: Partial<MilkSale>) => void;
  deleteMilkSale: (id: string) => void;
}

export const MilkSaleRecord: React.FC<Props> = ({
  state,
  addMilkCustomer,
  updateMilkCustomer,
  deleteMilkCustomer,
  addMilkSale,
  updateMilkSale,
  deleteMilkSale
}) => {
  const [activeTab, setActiveTab] = useState<'add' | 'account' | 'bulk' | 'daily' | 'list'>('add');
  const [editingCustomer, setEditingCustomer] = useState<MilkCustomer | null>(null);
  const [editingSale, setEditingSale] = useState<MilkSale | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>(getLocalDateString().slice(0, 7));
  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateString().slice(0, 10));
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'month' | 'year'>('month');
  const [bulkMode, setBulkMode] = useState<'daily' | 'monthly'>('daily');
  const [bulkData, setBulkData] = useState<Record<string, { morning: string, evening: string, payment: string, id: string | null }>>({});
  const [monthlyBulkData, setMonthlyBulkData] = useState<Record<string, { morning: string, evening: string, payment: string, id: string | null }>>({});
  const [bulkStartDate, setBulkStartDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [bulkEndDate, setBulkEndDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  });
  const [autoFillMorning, setAutoFillMorning] = useState('');
  const [autoFillEvening, setAutoFillEvening] = useState('');
  const [applyFromDate, setApplyFromDate] = useState('');
  const [applyToDate, setApplyToDate] = useState('');
  const [listFilterType, setListFilterType] = useState<'day' | 'month' | 'year'>('month');
  const [listFilterDate, setListFilterDate] = useState<string>(getLocalDateString().slice(0, 10));
  const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean, message: string, onConfirm: () => void }>({ isOpen: false, message: '', onConfirm: () => {} });
  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const confirmAction = (message: string, onConfirm: () => void) => {
    setConfirmModal({ isOpen: true, message, onConfirm });
  };

  // Customer Add Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [rate, setRate] = useState('');

  // Sale Form State
  const [saleDate, setSaleDate] = useState(getLocalDateString().slice(0, 10));
  const [morning, setMorning] = useState('');
  const [evening, setEvening] = useState('');
  const [payment, setPayment] = useState('');

  const [initialMorning, setInitialMorning] = useState('');
  const [initialEvening, setInitialEvening] = useState('');
  const [initialPayment, setInitialPayment] = useState('');
  const [initialArrears, setInitialArrears] = useState('');
  const [autoGenStartDate, setAutoGenStartDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [autoGenEndDate, setAutoGenEndDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  });

  const t = state.language === 'ur' ? {
    customerAdd: "کسٹمر شامل کریں",
    customerAccount: "کسٹمر اکاؤنٹ",
    dailyPayment: "روزانہ کی انٹری",
    completeList: "مکمل فہرست",
    name: "نام",
    phone: "فون نمبر",
    address: "پتہ",
    rate: "ریٹ",
    save: "محفوظ کریں",
    edit: "ترمیم کریں",
    delete: "حذف کریں",
    cancel: "منسوخ کریں",
    date: "تاریخ",
    morning: "صبح (کلو)",
    evening: "شام (کلو)",
    totalMilk: "کل دودھ",
    totalAmount: "کل رقم",
    payment: "ادائیگی",
    arrears: "بقایا جات",
    selectCustomer: "کسٹمر منتخب کریں",
    month: "مہینہ",
    sendWhatsapp: "واٹس ایپ پر بھیجیں",
    print: "پرنٹ کریں",
    id: "آئی ڈی",
    confirmDelete: "کیا آپ واقعی حذف کرنا چاہتے ہیں؟",
    confirmDeleteCustomer: "کیا آپ واقعی اس کسٹمر اور اس کا تمام ریکارڈ حذف کرنا چاہتے ہیں؟",
    bulkEntry: "اکٹھی انٹری",
    searchCustomer: "کسٹمر تلاش کریں...",
    saveAll: "سب محفوظ کریں",
    day: "دن",
    year: "سال",
    yearlyRecord: "سالانہ ریکارڈ",
    dailyBreakdown: "روزانہ کی تفصیل",
    monthlyBulkEntry: "ماہانہ اکٹھی انٹری"
  } : {
    customerAdd: "Customer Add",
    customerAccount: "Customer Account",
    dailyPayment: "Daily Entry",
    completeList: "Complete List",
    name: "Name",
    phone: "Phone Number",
    address: "Address",
    rate: "Rate",
    save: "Save",
    edit: "Edit",
    delete: "Delete",
    cancel: "Cancel",
    date: "Date",
    morning: "Morning (KG)",
    evening: "Evening (KG)",
    totalMilk: "Total Milk",
    totalAmount: "Total Amount",
    payment: "Payment",
    arrears: "Arrears",
    selectCustomer: "Select Customer",
    month: "Month",
    sendWhatsapp: "Send WhatsApp",
    print: "Print",
    id: "ID",
    confirmDelete: "Are you sure you want to delete?",
    confirmDeleteCustomer: "Are you sure you want to delete this customer and all their records?",
    bulkEntry: "Bulk Entry",
    searchCustomer: "Search Customer...",
    saveAll: "Save All",
    day: "Day",
    year: "Year",
    yearlyRecord: "Yearly Record",
    dailyBreakdown: "Daily Breakdown",
    monthlyBulkEntry: "Monthly Bulk Entry"
  };

  const generateCustomerId = () => {
    const existingIds = state.milkCustomers.map(c => {
      const match = c.id.match(/^MDF(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    });
    let nextId = 1;
    while (existingIds.includes(nextId)) {
      nextId++;
    }
    return `MDF${nextId.toString().padStart(2, '0')}`;
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCustomer) {
      updateMilkCustomer(editingCustomer.id, {
        name, phone, address, rate: Number(rate)
      });
      setEditingCustomer(null);
    } else {
      const newId = generateCustomerId();
      addMilkCustomer({
        id: newId,
        name, phone, address, rate: Number(rate), createdAt: getLocalDateString()
      });

      const m = Number(initialMorning) || 0;
      const ev = Number(initialEvening) || 0;
      const pay = Number(initialPayment) || 0;
      const arr = Number(initialArrears) || 0;

      if (m > 0 || ev > 0 || pay > 0) {
        const start = new Date(autoGenStartDate);
        const end = new Date(autoGenEndDate);
        
        if (start <= end) {
          const dates: string[] = [];
          let current = new Date(start);
          while (current <= end) {
            dates.push(current.toISOString().split('T')[0]);
            current.setDate(current.getDate() + 1);
          }

          const totalM = m + ev;
          const amount = totalM * Number(rate);

          dates.forEach((dateStr, index) => {
            const dailyPay = index === dates.length - 1 ? pay : 0;
            const currentArrears = amount - dailyPay;

            addMilkSale({
              id: Math.random().toString(36).substr(2, 9),
              customerId: newId,
              date: dateStr,
              morning: m,
              evening: ev,
              totalMilk: totalM,
              amount,
              payment: dailyPay,
              arrears: currentArrears
            });
          });
        }
      }

      if (arr > 0) {
        const [year, month] = autoGenStartDate.split('-');
        let prevYear = parseInt(year);
        let prevMonth = parseInt(month) - 1;
        if (prevMonth === 0) {
          prevMonth = 12;
          prevYear -= 1;
        }
        const prevDateStr = `${prevYear}-${prevMonth.toString().padStart(2, '0')}-01`;
        
        addMilkSale({
          id: Math.random().toString(36).substr(2, 9),
          customerId: newId,
          date: prevDateStr,
          morning: 0,
          evening: 0,
          totalMilk: 0,
          amount: arr,
          payment: 0,
          arrears: arr
        });
      }
    }
    setName(''); setPhone(''); setAddress(''); setRate('');
    setInitialMorning(''); setInitialEvening(''); setInitialPayment(''); setInitialArrears('');
  };

  const handleEditCustomer = (c: MilkCustomer) => {
    setEditingCustomer(c);
    setName(c.name); setPhone(c.phone); setAddress(c.address); setRate(c.rate.toString());
    setActiveTab('add');
  };

  const handleSaveSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    const customer = state.milkCustomers.find(c => c.id === selectedCustomer);
    if (!customer) return;

    const m = Number(morning) || 0;
    const ev = Number(evening) || 0;
    const totalM = m + ev;
    const amount = totalM * customer.rate;
    const pay = Number(payment) || 0;
    
    // Calculate previous arrears
    const previousSales = state.milkSales.filter(s => s.customerId === selectedCustomer && s.date < saleDate);
    const prevArrears = previousSales.reduce((sum, s) => sum + s.arrears, 0);
    
    // Arrears for this transaction: (amount + previous arrears) - payment
    // Wait, arrears is usually calculated cumulatively. Let's just store arrears for this specific transaction as (amount - payment).
    // The total arrears will be the sum of all arrears.
    const currentArrears = amount - pay;

    if (editingSale) {
      updateMilkSale(editingSale.id, {
        date: saleDate, morning: m, evening: ev, totalMilk: totalM, amount, payment: pay, arrears: currentArrears
      });
      setEditingSale(null);
    } else {
      addMilkSale({
        id: Math.random().toString(36).substr(2, 9),
        customerId: selectedCustomer,
        date: saleDate,
        morning: m,
        evening: ev,
        totalMilk: totalM,
        amount,
        payment: pay,
        arrears: currentArrears
      });
    }
    setMorning(''); setEvening(''); setPayment('');
  };

  const handleEditSale = (s: MilkSale) => {
    setEditingSale(s);
    setSaleDate(s.date); setMorning(s.morning.toString()); setEvening(s.evening.toString()); setPayment(s.payment.toString());
  };

  const filteredCustomers = useMemo(() => {
    return state.milkCustomers.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.phone.includes(searchQuery) ||
      c.id.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [state.milkCustomers, searchQuery]);

  React.useEffect(() => {
    if (activeTab === 'bulk' && selectedCustomer && selectedMonth && bulkMode === 'daily') {
      const [year, month] = selectedMonth.split('-');
      const daysInMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
      
      setBulkData(prev => {
        const newBulkData: Record<string, any> = {};
        for (let i = 1; i <= daysInMonth; i++) {
          const dateStr = `${selectedMonth}-${i.toString().padStart(2, '0')}`;
          const existingSale = state.milkSales.find(s => s.customerId === selectedCustomer && s.date === dateStr);
          
          if (existingSale) {
            newBulkData[dateStr] = {
              morning: existingSale.morning.toString(),
              evening: existingSale.evening.toString(),
              payment: existingSale.payment.toString(),
              id: existingSale.id
            };
          } else {
            // Keep user input if it exists, otherwise initialize empty
            if (prev[dateStr] && prev[dateStr].id === null) {
              newBulkData[dateStr] = prev[dateStr];
            } else {
              newBulkData[dateStr] = { morning: '', evening: '', payment: '', id: null };
            }
          }
        }
        return newBulkData;
      });
    }
  }, [activeTab, selectedCustomer, selectedMonth, bulkMode, state.milkSales]);

  React.useEffect(() => {
    if (activeTab === 'bulk' && bulkMode === 'monthly') {
      const targetDate = bulkStartDate;
      setMonthlyBulkData(prev => {
        const newData: Record<string, any> = {};
        state.milkCustomers.forEach(c => {
          const existingSale = state.milkSales.find(s => s.customerId === c.id && s.date === targetDate);
          if (existingSale) {
            if (prev[c.id] && prev[c.id].id === existingSale.id) {
              newData[c.id] = prev[c.id];
            } else {
              newData[c.id] = {
                morning: existingSale.morning.toString(),
                evening: existingSale.evening.toString(),
                payment: existingSale.payment.toString(),
                id: existingSale.id
              };
            }
          } else {
            if (prev[c.id] && prev[c.id].id === null) {
              newData[c.id] = prev[c.id];
            } else {
              newData[c.id] = { morning: '', evening: '', payment: '', id: null };
            }
          }
        });
        return newData;
      });
    }
  }, [activeTab, bulkStartDate, bulkMode, state.milkSales, state.milkCustomers]);

  const handleSaveBulk = () => {
    const customer = state.milkCustomers.find(c => c.id === selectedCustomer);
    if (!customer) return;

    Object.entries(bulkData).forEach(([date, data]) => {
      const typedData = data as { morning: string, evening: string, payment: string, id: string | null };
      const m = Number(typedData.morning) || 0;
      const ev = Number(typedData.evening) || 0;
      const pay = Number(typedData.payment) || 0;
      
      if (m === 0 && ev === 0 && pay === 0) {
        if (typedData.id) {
          deleteMilkSale(typedData.id);
        }
        return;
      }

      const totalM = m + ev;
      const amount = totalM * customer.rate;
      const currentArrears = amount - pay;

      if (typedData.id) {
        updateMilkSale(typedData.id, { morning: m, evening: ev, totalMilk: totalM, amount, payment: pay, arrears: currentArrears });
      } else {
        addMilkSale({
          id: Math.random().toString(36).substr(2, 9),
          customerId: selectedCustomer,
          date,
          morning: m,
          evening: ev,
          totalMilk: totalM,
          amount,
          payment: pay,
          arrears: currentArrears
        });
      }
    });
    alert(state.language === 'ur' ? 'تمام ریکارڈ محفوظ ہو گئے' : 'Bulk entry saved successfully!');
  };

  const handleMonthlyBulkSave = () => {
    if (!bulkStartDate || !bulkEndDate) {
      alert(state.language === 'ur' ? 'براہ کرم شروع اور آخری تاریخ منتخب کریں' : 'Please select start and end dates');
      return;
    }
    const start = new Date(bulkStartDate);
    const end = new Date(bulkEndDate);
    if (start > end) {
      alert(state.language === 'ur' ? 'شروع کی تاریخ آخری تاریخ سے پہلے ہونی چاہیے' : 'Start date must be before end date');
      return;
    }

    const dates: string[] = [];
    let current = new Date(start);
    while (current <= end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }

    Object.entries(monthlyBulkData).forEach(([customerId, dataRaw]) => {
      const data = dataRaw as { morning: string, evening: string, payment: string, id: string | null };
      const m = Number(data.morning) || 0;
      const ev = Number(data.evening) || 0;
      const pay = Number(data.payment) || 0;
      const totalM = m + ev;

      if (m === 0 && ev === 0 && pay === 0) {
        return; // Skip empty entries
      }

      const customer = state.milkCustomers.find(c => c.id === customerId);
      if (!customer) return;
      const amount = totalM * customer.rate;

      dates.forEach((dateStr, index) => {
        // Apply payment only to the last day of the selected range to avoid duplicating payments
        const dailyPay = index === dates.length - 1 ? pay : 0;
        const currentArrears = amount - dailyPay;

        const existingSale = state.milkSales.find(s => s.customerId === customerId && s.date === dateStr);

        if (existingSale) {
          updateMilkSale(existingSale.id, { morning: m, evening: ev, totalMilk: totalM, amount, payment: dailyPay, arrears: currentArrears });
        } else {
          addMilkSale({
            id: Math.random().toString(36).substr(2, 9),
            customerId,
            date: dateStr,
            morning: m,
            evening: ev,
            totalMilk: totalM,
            amount,
            payment: dailyPay,
            arrears: currentArrears
          });
        }
      });
    });
    alert(state.language === 'ur' ? 'تمام ریکارڈ محفوظ ہو گئے' : 'Bulk entry saved successfully!');
  };

  const customerSales = useMemo(() => {
    return state.milkSales
      .filter(s => s.customerId === selectedCustomer && (viewMode === 'month' ? s.date.startsWith(selectedMonth) : s.date.startsWith(selectedMonth.slice(0, 4))))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [state.milkSales, selectedCustomer, selectedMonth, viewMode]);

  const dailyEntries = useMemo(() => {
    return state.milkSales
      .filter(s => s.date === selectedDate)
      .map(s => ({
        ...s,
        customerName: state.milkCustomers.find(c => c.id === s.customerId)?.name || 'Unknown'
      }));
  }, [state.milkSales, selectedDate, state.milkCustomers]);

  const customerSummary = useMemo(() => {
    return state.milkCustomers.map(c => {
      const allSales = state.milkSales.filter(s => s.customerId === c.id);
      const overallTotalAmount = allSales.reduce((sum, s) => sum + s.amount, 0);
      const overallTotalPayment = allSales.reduce((sum, s) => sum + s.payment, 0);
      const overallArrears = overallTotalAmount - overallTotalPayment;

      let filteredSales = allSales;
      if (listFilterType === 'day') {
        filteredSales = allSales.filter(s => s.date === listFilterDate);
      } else if (listFilterType === 'month') {
        filteredSales = allSales.filter(s => s.date.startsWith(listFilterDate.slice(0, 7)));
      } else if (listFilterType === 'year') {
        filteredSales = allSales.filter(s => s.date.startsWith(listFilterDate.slice(0, 4)));
      }

      const totalMilk = filteredSales.reduce((sum, s) => sum + s.totalMilk, 0);
      const totalAmount = filteredSales.reduce((sum, s) => sum + s.amount, 0);
      const totalPayment = filteredSales.reduce((sum, s) => sum + s.payment, 0);
      
      return { ...c, totalMilk, totalAmount, totalPayment, arrears: overallArrears };
    });
  }, [state.milkCustomers, state.milkSales, listFilterType, listFilterDate]);

  const sendWhatsApp = () => {
    const customer = state.milkCustomers.find(c => c.id === selectedCustomer);
    if (!customer) return;

    let message = `*Milk Sale Record - ${customer.name}*\n`;
    message += `Month: ${selectedMonth}\n\n`;
    
    let totalM = 0;
    let totalA = 0;
    let totalP = 0;

    customerSales.forEach(s => {
      message += `Date: ${formatDate(s.date)}\n`;
      message += `Morning: ${s.morning} KG, Evening: ${s.evening} KG\n`;
      message += `Total Milk: ${s.totalMilk} KG\n`;
      message += `Amount: ${s.amount} PKR\n`;
      if (s.payment > 0) message += `Payment: ${s.payment} PKR\n`;
      message += `-------------------\n`;
      totalM += s.totalMilk;
      totalA += s.amount;
      totalP += s.payment;
    });

    message += `\n*Summary*\n`;
    message += `Total Milk: ${totalM} KG\n`;
    message += `Total Amount: ${totalA} PKR\n`;
    message += `Total Payment: ${totalP} PKR\n`;
    message += `*Remaining Arrears: ${totalA - totalP} PKR*\n\n`;
    message += `Sent from: Iqbal Dairy Farm (03006760286)`;

    // Format phone number (remove leading 0 and add 92)
    let phoneStr = customer.phone.replace(/\D/g, '');
    if (phoneStr.startsWith('0')) {
      phoneStr = '92' + phoneStr.slice(1);
    }

    const url = `https://wa.me/${phoneStr}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handlePrint = (reportType: string) => {
    if (reportType === 'customer-account-report') {
      const customer = state.milkCustomers.find(c => c.id === selectedCustomer);
      setPrintConfig({
        title: `Customer Account - ${customer?.name} (${selectedMonth})`,
        columns: [
          { header: t.date, field: 'date', format: (val) => formatDate(val) },
          { header: t.morning, field: 'morning', align: 'right' },
          { header: t.evening, field: 'evening', align: 'right' },
          { header: t.totalMilk, field: 'totalMilk', align: 'right' },
          { header: t.totalAmount, field: 'amount', align: 'right' },
          { header: t.payment, field: 'payment', align: 'right' },
          { header: t.arrears, field: 'arrears', align: 'right' }
        ],
        data: customerSales,
        summary: [
          { label: 'Total Morning', value: customerSales.reduce((sum, s) => sum + s.morning, 0).toFixed(1) },
          { label: 'Total Evening', value: customerSales.reduce((sum, s) => sum + s.evening, 0).toFixed(1) },
          { label: 'Total Milk', value: customerSales.reduce((sum, s) => sum + s.totalMilk, 0).toFixed(1) },
          { label: 'Total Amount', value: customerSales.reduce((sum, s) => sum + s.amount, 0) },
          { label: 'Total Payment', value: customerSales.reduce((sum, s) => sum + s.payment, 0) },
          { label: 'Total Arrears', value: customerSales.reduce((sum, s) => sum + s.arrears, 0) }
        ]
      });
    } else if (reportType === 'daily-payment-report') {
      setPrintConfig({
        title: `Daily Entries - ${selectedDate}`,
        columns: [
          { header: t.id, field: 'customerId' },
          { header: t.name, field: 'customerName' },
          { header: t.morning, field: 'morning', align: 'right' },
          { header: t.evening, field: 'evening', align: 'right' },
          { header: t.totalMilk, field: 'totalMilk', align: 'right' },
          { header: t.totalAmount, field: 'amount', align: 'right' },
          { header: t.payment, field: 'payment', align: 'right' }
        ],
        data: dailyEntries,
        summary: [
          { label: 'Total Morning', value: dailyEntries.reduce((sum, s) => sum + s.morning, 0).toFixed(1) },
          { label: 'Total Evening', value: dailyEntries.reduce((sum, s) => sum + s.evening, 0).toFixed(1) },
          { label: 'Total Milk', value: dailyEntries.reduce((sum, s) => sum + s.totalMilk, 0).toFixed(1) },
          { label: 'Total Amount', value: dailyEntries.reduce((sum, s) => sum + s.amount, 0) },
          { label: 'Total Payment', value: dailyEntries.reduce((sum, s) => sum + s.payment, 0) }
        ]
      });
    } else if (reportType === 'customer-summary-report') {
      const filterText = listFilterType === 'day' ? listFilterDate : listFilterType === 'month' ? listFilterDate.slice(0, 7) : listFilterDate.slice(0, 4);
      const filteredData = customerSummary.filter(c => 
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        c.phone.includes(searchQuery) ||
        c.id.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setPrintConfig({
        title: `Customer Summary List (${filterText})`,
        columns: [
          { header: t.id, field: 'id' },
          { header: t.name, field: 'name' },
          { header: t.phone, field: 'phone' },
          { header: t.totalMilk, field: 'totalMilk', align: 'right', format: (val) => Number(val).toFixed(1) },
          { header: t.totalAmount, field: 'totalAmount', align: 'right' },
          { header: t.payment, field: 'totalPayment', align: 'right' },
          { header: t.arrears, field: 'arrears', align: 'right' }
        ],
        data: filteredData,
        summary: [
          { label: 'Grand Total Milk', value: filteredData.reduce((sum, c) => sum + c.totalMilk, 0).toFixed(1) },
          { label: 'Grand Total Amount', value: filteredData.reduce((sum, c) => sum + c.totalAmount, 0) },
          { label: 'Grand Total Payment', value: filteredData.reduce((sum, c) => sum + c.totalPayment, 0) },
          { label: 'Grand Total Arrears', value: filteredData.reduce((sum, c) => sum + c.arrears, 0) }
        ]
      });
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6 no-print">
        <h2 className="text-2xl font-bold text-white-force text-white-force text-white-force">
          {state.language === 'ur' ? 'دودھ کی فروخت کا ریکارڈ' : 'Milk Sale Record'}
        </h2>
      </div>

      <div className="flex space-x-2 mb-6 no-print overflow-x-auto">
        {(['add', 'account', 'bulk', 'daily', 'list'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg whitespace-nowrap ${
              activeTab === tab 
                ? 'bg-amber-600 text-white-force font-bold' 
                : 'border-gray-200 text-white-force font-bold hover:bg-blue-700/50'
            }`}
          >
            {tab === 'add' && t.customerAdd}
            {tab === 'account' && t.customerAccount}
            {tab === 'bulk' && t.bulkEntry}
            {tab === 'daily' && t.dailyPayment}
            {tab === 'list' && t.completeList}
          </button>
        ))}
      </div>

      {activeTab === 'add' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#0a192f]  p-6 rounded-xl shadow-sm border border-blue-800/50  text-white-force dark:text-white-force">
            <h3 className="text-lg font-bold mb-4 text-white-force">
              {editingCustomer ? t.edit : t.customerAdd}
            </h3>
            <form onSubmit={handleSaveCustomer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white-force mb-1">{t.id}</label>
                <input type="text" readOnly value={editingCustomer ? editingCustomer.id : generateCustomerId()} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force mb-1">{t.name}</label>
                <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force mb-1">{t.phone}</label>
                <input type="text" required value={phone} onChange={e => setPhone(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force mb-1">{t.address}</label>
                <input type="text" required value={address} onChange={e => setAddress(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force mb-1">{t.rate}</label>
                <input type="number" required value={rate} onChange={e => setRate(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>

              {!editingCustomer && (
                <div className="mt-6 pt-6 border-t border-gray-200 ">
                  <h4 className="text-md font-bold mb-4 text-white-force">
                    {state.language === 'ur' ? 'خودکار ماہانہ ریکارڈ (اختیاری)' : 'Auto Generate Monthly Record (Optional)'}
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-white-force mb-1">{state.language === 'ur' ? 'شروع کی تاریخ' : 'Start Date'}</label>
                      <input type="date" value={autoGenStartDate} onChange={e => setAutoGenStartDate(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-white-force mb-1">{state.language === 'ur' ? 'آخری تاریخ' : 'End Date'}</label>
                      <input type="date" value={autoGenEndDate} onChange={e => setAutoGenEndDate(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-white-force mb-1">{t.morning} (Daily)</label>
                      <input type="number" step="0.1" value={initialMorning} onChange={e => setInitialMorning(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} placeholder="e.g. 2" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-white-force mb-1">{t.evening} (Daily)</label>
                      <input type="number" step="0.1" value={initialEvening} onChange={e => setInitialEvening(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} placeholder="e.g. 3" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-white-force mb-1">{t.payment} (Total)</label>
                      <input type="number" value={initialPayment} onChange={e => setInitialPayment(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-white-force mb-1">{t.arrears} (Previous)</label>
                      <input type="number" value={initialArrears} onChange={e => setInitialArrears(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                    </div>
                  </div>
                  <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-sm text-white-force dark:text-white-force">
                    {state.language === 'ur' 
                      ? `یہ معلومات درج کرنے سے منتخب کردہ تاریخوں کے درمیان روزانہ کا ریکارڈ خودکار طور پر بن جائے گا۔` 
                      : `Entering this information will automatically generate daily records between the selected dates.`}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-amber-600 text-white-force py-2 rounded-lg hover:bg-amber-700">{t.save}</button>
                {editingCustomer && (
                  <button type="button" onClick={() => { setEditingCustomer(null); setName(''); setPhone(''); setAddress(''); setRate(''); }} className="flex-1 bg-[#112240]0 text-white-force py-2 rounded-lg hover:bg-gray-600 dark:text-white-force">{t.cancel}</button>
                )}
              </div>
            </form>
          </div>

          <div className="bg-[#112240]  p-6 rounded-xl shadow-sm border border-gray-200  overflow-x-auto text-white-force dark:text-white-force">
            <table className="w-full text-left border-collapse text-white-force ">
              <thead>
                <tr className="border-b ">
                  <th className="p-2">{t.id}</th>
                  <th className="p-2">{t.name}</th>
                  <th className="p-2">{t.phone}</th>
                  <th className="p-2">{t.rate}</th>
                  <th className="p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.milkCustomers.map(c => (
                  <tr key={c.id} className="border-b ">
                    <td className="p-2">{c.id}</td>
                    <td className="p-2">{c.name}</td>
                    <td className="p-2">{c.phone}</td>
                    <td className="p-2">{c.rate}</td>
                    <td className="p-2 flex gap-2">
                      <button onClick={() => handleEditCustomer(c)} className="text-white-force0 hover:text-blue-700">✏️</button>
                      <button onClick={() => confirmAction(t.confirmDeleteCustomer, () => deleteMilkCustomer(c.id))} className="text-red-500 hover:text-red-700">🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'account' && (
        <div className="space-y-6">
          <div className="bg-[#112240]  p-6 rounded-xl shadow-sm border border-gray-200  no-print text-white-force dark:text-white-force">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.searchCustomer} / {t.selectCustomer}</label>
                <CustomerSelect 
                  customers={state.milkCustomers} 
                  selectedId={selectedCustomer} 
                  onSelect={setSelectedCustomer} 
                  placeholder={t.searchCustomer} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force text-white-force mb-1">{viewMode === 'month' ? t.month : t.year}</label>
                <input type={viewMode === 'month' ? "month" : "number"} value={viewMode === 'month' ? selectedMonth : selectedMonth.slice(0, 4)} onChange={e => {
                  if (viewMode === 'month') {
                    setSelectedMonth(e.target.value);
                  } else {
                    setSelectedMonth(`${e.target.value}-01`);
                  }
                }} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" />
              </div>
              <div className="flex items-end">
                <button onClick={() => setViewMode(viewMode === 'month' ? 'year' : 'month')} className="w-full p-2 bg-gray-200 bg-[#112240] text-white-force rounded-lg font-medium dark:text-white-force">
                  {viewMode === 'month' ? t.yearlyRecord : t.month}
                </button>
              </div>
            </div>

            {selectedCustomer && (
              <form onSubmit={handleSaveSale} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end bg-[#0a192f]  p-4 rounded-lg">
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.date}</label>
                  <input type="date" required value={saleDate} onChange={e => setSaleDate(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.morning}</label>
                  <input type="number" step="0.1" value={morning} onChange={e => setMorning(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.evening}</label>
                  <input type="number" step="0.1" value={evening} onChange={e => setEvening(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.payment}</label>
                  <input type="number" value={payment} onChange={e => setPayment(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 bg-green-600 text-white-force py-2 rounded-lg hover:bg-green-700">{t.save}</button>
                  {editingSale && (
                    <button type="button" onClick={() => { setEditingSale(null); setMorning(''); setEvening(''); setPayment(''); }} className="bg-[#0a192f]0 text-white-force px-3 rounded-lg hover:bg-gray-600">X</button>
                  )}
                </div>
              </form>
            )}
          </div>

          {selectedCustomer && (
            <div id="customer-account-report" className="bg-[#0a192f]  p-6 rounded-xl shadow-sm border border-gray-200  print-section text-white-force dark:text-white-force">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-white-force">
                  {state.milkCustomers.find(c => c.id === selectedCustomer)?.name} - {selectedMonth}
                </h3>
                <div className="flex gap-2 no-print">
                  <button onClick={sendWhatsApp} className="bg-green-500 text-white-force px-4 py-2 rounded-lg hover:bg-green-600 flex items-center gap-2">
                    📱 {t.sendWhatsapp}
                  </button>
                  <button onClick={() => handlePrint('customer-account-report')} className="bg-blue-500 text-white-force px-4 py-2 rounded-lg hover:bg-blue-600 flex items-center gap-2 dark:text-white-force">
                    🖨️ {t.print}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-white-force ">
                  <thead>
                    <tr className="border-b-2 border-blue-700/50 ">
                      <th className="p-2">{t.date}</th>
                      <th className="p-2">{t.morning}</th>
                      <th className="p-2">{t.evening}</th>
                      <th className="p-2">{t.totalMilk}</th>
                      <th className="p-2">{t.totalAmount}</th>
                      <th className="p-2">{t.payment}</th>
                      <th className="p-2">{t.arrears}</th>
                      <th className="p-2 no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerSales.map(s => (
                      <tr key={s.id} className="border-b ">
                        <td className="p-2">{formatDate(s.date)}</td>
                        <td className="p-2">{s.morning}</td>
                        <td className="p-2">{s.evening}</td>
                        <td className="p-2 font-bold">{s.totalMilk}</td>
                        <td className="p-2">{s.amount}</td>
                        <td className="p-2 text-green-600">{s.payment}</td>
                        <td className="p-2 text-red-600">{s.arrears}</td>
                        <td className="p-2 flex gap-2 no-print">
                          <button onClick={() => handleEditSale(s)} className="text-white-force0 hover:text-blue-700">✏️</button>
                          <button onClick={() => confirmAction(t.confirmDelete, () => deleteMilkSale(s.id))} className="text-red-500 hover:text-red-700">🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="font-bold border-t-2 border-gray-300 ">
                    <tr>
                      <td className="p-2">Total</td>
                      <td className="p-2">{customerSales.reduce((sum, s) => sum + s.morning, 0)}</td>
                      <td className="p-2">{customerSales.reduce((sum, s) => sum + s.evening, 0)}</td>
                      <td className="p-2">{customerSales.reduce((sum, s) => sum + s.totalMilk, 0)}</td>
                      <td className="p-2">{customerSales.reduce((sum, s) => sum + s.amount, 0)}</td>
                      <td className="p-2 text-green-600">{customerSales.reduce((sum, s) => sum + s.payment, 0)}</td>
                      <td className="p-2 text-red-600">{customerSales.reduce((sum, s) => sum + s.arrears, 0)}</td>
                      <td className="no-print"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'bulk' && (
        <div className="bg-[#0a192f]  p-6 rounded-xl shadow-sm border border-gray-200  text-white-force dark:text-white-force">
          <div className="flex gap-4 mb-6 no-print">
            <button onClick={() => setBulkMode('daily')} className={`px-4 py-2 rounded-lg font-medium transition-colors ${bulkMode === 'daily' ? 'bg-blue-600 text-white-force' : 'bg-gray-100 text-gray-800 hover:bg-gray-200   dark:hover:bg-gray-600'}`}>
              {t.dailyBreakdown}
            </button>
            <button onClick={() => setBulkMode('monthly')} className={`px-4 py-2 rounded-lg font-medium transition-colors ${bulkMode === 'monthly' ? 'bg-blue-600 text-white-force' : 'bg-gray-100 text-gray-800 hover:bg-gray-200   dark:hover:bg-gray-600'}`}>
              {t.monthlyBulkEntry}
            </button>
          </div>

          {bulkMode === 'daily' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 no-print">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.searchCustomer} / {t.selectCustomer}</label>
                  <CustomerSelect 
                    customers={state.milkCustomers} 
                    selectedId={selectedCustomer} 
                    onSelect={setSelectedCustomer} 
                    placeholder={t.searchCustomer} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.month}</label>
                  <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
              </div>

              {selectedCustomer && (
                <div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-6 border border-blue-100 dark:border-blue-800 flex flex-col gap-4 text-white-force dark:text-white-force">
                    <div className="flex flex-wrap items-end gap-4">
                      <div>
                        <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.morning}</label>
                        <input type="number" step="0.1" value={autoFillMorning} onChange={e => setAutoFillMorning(e.target.value)} className="w-32 p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} placeholder="e.g. 2" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.evening}</label>
                        <input type="number" step="0.1" value={autoFillEvening} onChange={e => setAutoFillEvening(e.target.value)} className="w-32 p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} placeholder="e.g. 3" />
                      </div>
                      <button 
                        onClick={() => {
                          setBulkData(prev => {
                            const newData = { ...prev };
                            Object.keys(newData).forEach(date => {
                              newData[date] = {
                                ...newData[date],
                                morning: autoFillMorning,
                                evening: autoFillEvening
                              };
                            });
                            return newData;
                          });
                        }}
                        className="bg-blue-600 text-white-force px-4 py-2 rounded-lg hover:bg-blue-700 font-bold dark:text-white-force"
                      >
                        {state.language === 'ur' ? 'تمام دنوں پر لاگو کریں' : 'Apply to All Days'}
                      </button>
                    </div>
                    
                    <div className="flex flex-wrap items-end gap-4 pt-4 border-t border-blue-200 dark:border-blue-800">
                      <div>
                        <label className="block text-sm font-medium text-white-force text-white-force mb-1">From Date</label>
                        <input type="date" value={applyFromDate} onChange={e => setApplyFromDate(e.target.value)} className="w-40 p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-white-force text-white-force mb-1">To Date</label>
                        <input type="date" value={applyToDate} onChange={e => setApplyToDate(e.target.value)} className="w-40 p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                      </div>
                      <button 
                        onClick={() => {
                          if (!applyFromDate || !applyToDate) {
                            alert(state.language === 'ur' ? 'براہ کرم تاریخیں منتخب کریں' : 'Please select both dates');
                            return;
                          }
                          if (applyFromDate > applyToDate) {
                            alert(state.language === 'ur' ? 'شروع کی تاریخ آخری تاریخ سے پہلے ہونی چاہیے' : 'Start date must be before end date');
                            return;
                          }
                          setBulkData(prev => {
                            const newData = { ...prev };
                            Object.keys(newData).forEach(date => {
                              if (date >= applyFromDate && date <= applyToDate) {
                                newData[date] = {
                                  ...newData[date],
                                  morning: autoFillMorning,
                                  evening: autoFillEvening
                                };
                              }
                            });
                            return newData;
                          });
                        }}
                        className="bg-indigo-600 text-white-force px-4 py-2 rounded-lg hover:bg-indigo-700 font-bold dark:text-white-force"
                      >
                        {state.language === 'ur' ? 'منتخب تاریخوں پر لاگو کریں' : 'Apply to Date Range'}
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-white-force">
                      {state.milkCustomers.find(c => c.id === selectedCustomer)?.name} - {selectedMonth} ({t.bulkEntry})
                    </h3>
                    <button onClick={handleSaveBulk} className="bg-green-600 text-white-force px-6 py-2 rounded-lg hover:bg-green-700 font-bold">
                      {t.saveAll}
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-white-force ">
                      <thead>
                        <tr className="border-b-2 border-gray-300 ">
                          <th className="p-2">{t.date}</th>
                          <th className="p-2">{t.morning}</th>
                          <th className="p-2">{t.evening}</th>
                          <th className="p-2">{t.totalMilk}</th>
                          <th className="p-2">{t.totalAmount}</th>
                          <th className="p-2">{t.payment}</th>
                          <th className="p-2 no-print">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(bulkData).sort(([a], [b]) => a.localeCompare(b)).map(([date, data]) => {
                          const typedData = data as { morning: string, evening: string, payment: string, id: string | null };
                          const m = Number(typedData.morning) || 0;
                          const ev = Number(typedData.evening) || 0;
                          const totalMilk = m + ev;
                          const rate = state.milkCustomers.find(c => c.id === selectedCustomer)?.rate || 0;
                          const amount = totalMilk * rate;
                          return (
                          <tr key={date} className="border-b  hover:bg-[#112240] dark:hover:bg-gray-750 transition-colors text-white-force dark:text-white-force">
                            <td className="p-2">{formatDate(date)}</td>
                            <td className="p-2">
                              <input type="number" step="0.1" value={typedData.morning} onChange={e => setBulkData(prev => ({ ...prev, [date]: { ...prev[date], morning: e.target.value } }))} className="w-full p-1 border rounded bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                            </td>
                            <td className="p-2">
                              <input type="number" step="0.1" value={typedData.evening} onChange={e => setBulkData(prev => ({ ...prev, [date]: { ...prev[date], evening: e.target.value } }))} className="w-full p-1 border rounded bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                            </td>
                            <td className="p-2 font-bold">{totalMilk > 0 ? totalMilk.toFixed(1) : ''}</td>
                            <td className="p-2 font-bold">{amount > 0 ? amount : ''}</td>
                            <td className="p-2">
                              <input type="number" value={typedData.payment} onChange={e => setBulkData(prev => ({ ...prev, [date]: { ...prev[date], payment: e.target.value } }))} className="w-full p-1 border rounded bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                            </td>
                            <td className="p-2 no-print flex gap-2">
                              {typedData.id && (
                                <button onClick={() => {
                                  const sale = state.milkSales.find(s => s.id === typedData.id);
                                  if (sale) {
                                    setActiveTab('account');
                                    handleEditSale(sale);
                                  }
                                }} className="text-white-force0 hover:text-blue-700" title="Edit Sale">
                                  ✏️
                                </button>
                              )}
                              <button onClick={() => {
                                if (typedData.id) {
                                  confirmAction(t.confirmDelete, () => {
                                    deleteMilkSale(typedData.id!);
                                    setBulkData(prev => ({ ...prev, [date]: { morning: '', evening: '', payment: '', id: null } }));
                                  });
                                } else {
                                  setBulkData(prev => ({ ...prev, [date]: { morning: '', evening: '', payment: '', id: null } }));
                                }
                              }} className="text-red-500 hover:text-red-700" title="Delete Sale">
                                🗑️
                              </button>
                            </td>
                          </tr>
                        )})}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {bulkMode === 'monthly' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 no-print">
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.searchCustomer}</label>
                  <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder={t.searchCustomer} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{state.language === 'ur' ? 'شروع کی تاریخ' : 'Start Date'}</label>
                  <input type="date" value={bulkStartDate} onChange={e => setBulkStartDate(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white-force text-white-force mb-1">{state.language === 'ur' ? 'آخری تاریخ' : 'End Date'}</label>
                  <input type="date" value={bulkEndDate} onChange={e => setBulkEndDate(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-white-force">
                    {bulkStartDate} to {bulkEndDate} ({t.monthlyBulkEntry})
                  </h3>
                  <div className="flex gap-2">
                    <button onClick={() => setActiveTab('add')} className="bg-blue-600 text-white-force px-4 py-2 rounded-lg hover:bg-blue-700 font-bold dark:text-white-force">
                      + {t.customerAdd}
                    </button>
                    <button onClick={handleMonthlyBulkSave} className="bg-green-600 text-white-force px-6 py-2 rounded-lg hover:bg-green-700 font-bold">
                      {t.saveAll}
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-white-force ">
                    <thead>
                      <tr className="border-b-2 border-gray-300 ">
                        <th className="p-2">{t.name}</th>
                        <th className="p-2">{t.morning}</th>
                        <th className="p-2">{t.evening}</th>
                        <th className="p-2">{t.totalMilk}</th>
                        <th className="p-2">{t.totalAmount}</th>
                        <th className="p-2">{t.payment}</th>
                        <th className="p-2 no-print">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.map(c => {
                        const data = monthlyBulkData[c.id] || { morning: '', evening: '', payment: '', id: null };
                        const m = Number(data.morning) || 0;
                        const ev = Number(data.evening) || 0;
                        const totalMilk = m + ev;
                        const amount = totalMilk * c.rate;
                        return (
                          <tr key={c.id} className="border-b  hover:bg-[#0a192f] dark:hover:bg-gray-750 transition-colors">
                            <td className="p-2 font-medium">{c.name}</td>
                            <td className="p-2">
                              <input type="number" step="0.1" value={data.morning} onChange={e => setMonthlyBulkData(prev => ({ ...prev, [c.id]: { ...prev[c.id], morning: e.target.value } }))} className="w-full p-1 border rounded bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                            </td>
                            <td className="p-2">
                              <input type="number" step="0.1" value={data.evening} onChange={e => setMonthlyBulkData(prev => ({ ...prev, [c.id]: { ...prev[c.id], evening: e.target.value } }))} className="w-full p-1 border rounded bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                            </td>
                            <td className="p-2 font-bold">{totalMilk > 0 ? totalMilk.toFixed(1) : ''}</td>
                            <td className="p-2 font-bold">{amount > 0 ? amount : ''}</td>
                            <td className="p-2">
                              <input type="number" value={data.payment} onChange={e => setMonthlyBulkData(prev => ({ ...prev, [c.id]: { ...prev[c.id], payment: e.target.value } }))} className="w-full p-1 border rounded bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
                            </td>
                            <td className="p-2 no-print flex gap-2">
                              {data.id && (
                                <button onClick={() => {
                                  const sale = state.milkSales.find(s => s.id === data.id);
                                  if (sale) {
                                    setActiveTab('account');
                                    setSelectedCustomer(c.id);
                                    handleEditSale(sale);
                                  }
                                }} className="text-white-force0 hover:text-blue-700" title="Edit Sale">
                                  ✏️
                                </button>
                              )}
                              <button onClick={() => {
                                if (data.id) {
                                  confirmAction(t.confirmDelete, () => {
                                    deleteMilkSale(data.id!);
                                    setMonthlyBulkData(prev => ({ ...prev, [c.id]: { morning: '', evening: '', payment: '', id: null } }));
                                  });
                                } else {
                                  setMonthlyBulkData(prev => ({ ...prev, [c.id]: { morning: '', evening: '', payment: '', id: null } }));
                                }
                              }} className="text-red-500 hover:text-red-700" title="Delete Sale">
                                🗑️
                              </button>
                              <button onClick={() => {
                                handleEditCustomer(c);
                                setActiveTab('add');
                              }} className="text-white-force0 hover:text-blue-700" title="Edit Customer">
                                ✏️👤
                              </button>
                              <button onClick={() => confirmAction(t.confirmDeleteCustomer, () => deleteMilkCustomer(c.id))} className="text-red-500 hover:text-red-700" title="Delete Customer">
                                🗑️👤
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'daily' && (
        <div className="bg-[#0a192f]  p-6 rounded-xl shadow-sm border border-gray-200  text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6 no-print">
            <h3 className="text-xl font-bold text-white-force">{t.dailyPayment}</h3>
            <div className="flex items-center gap-4">
              <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              <button onClick={() => handlePrint('daily-payment-report')} className="bg-blue-500 text-white-force px-4 py-2 rounded-lg hover:bg-blue-600 dark:text-white-force">🖨️ {t.print}</button>
            </div>
          </div>

          <div className="mb-8 p-4 bg-[#0a192f]  rounded-lg border border-gray-200  no-print">
            <h4 className="text-lg font-bold mb-4 text-gray-800 text-white-force">{state.language === 'ur' ? 'نئی انٹری کریں' : 'New Entry'}</h4>
            <form onSubmit={(e) => {
              handleSaveSale(e);
              // After saving, update the table view to show the date we just saved
              setSelectedDate(saleDate);
            }} className="grid grid-cols-1 md:grid-cols-7 gap-4 items-end">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.searchCustomer} / {t.selectCustomer}</label>
                <CustomerSelect 
                  customers={state.milkCustomers} 
                  selectedId={selectedCustomer} 
                  onSelect={setSelectedCustomer} 
                  placeholder={t.searchCustomer} 
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.date}</label>
                <input type="date" required value={saleDate} onChange={e => setSaleDate(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.morning}</label>
                <input type="number" step="0.1" value={morning} onChange={e => setMorning(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.evening}</label>
                <input type="number" step="0.1" value={evening} onChange={e => setEvening(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-white-force text-white-force mb-1">{t.payment}</label>
                <input type="number" value={payment} onChange={e => setPayment(e.target.value)} className="w-full p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-green-600 text-white-force py-2 rounded-lg hover:bg-green-700 font-bold">{t.save}</button>
                {editingSale && (
                  <button type="button" onClick={() => { setEditingSale(null); setMorning(''); setEvening(''); setPayment(''); }} className="bg-[#0a192f]0 text-white-force px-3 rounded-lg hover:bg-gray-600">X</button>
                )}
              </div>
            </form>
          </div>
          
          <div id="daily-payment-report" className="print-section overflow-x-auto">
            <h2 className="hidden print:block text-2xl font-bold mb-4 text-center">Daily Entries - {selectedDate}</h2>
            <table className="w-full text-left border-collapse text-white-force ">
              <thead>
                <tr className="border-b-2 border-gray-300 ">
                  <th className="p-2">{t.id}</th>
                  <th className="p-2">{t.name}</th>
                  <th className="p-2">{t.morning}</th>
                  <th className="p-2">{t.evening}</th>
                  <th className="p-2">{t.totalMilk}</th>
                  <th className="p-2">{t.totalAmount}</th>
                  <th className="p-2">{t.payment}</th>
                  <th className="p-2 no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {dailyEntries.map(s => (
                  <tr key={s.id} className="border-b ">
                    <td className="p-2">{s.customerId}</td>
                    <td className="p-2">{s.customerName}</td>
                    <td className="p-2">{s.morning}</td>
                    <td className="p-2">{s.evening}</td>
                    <td className="p-2 font-bold">{s.totalMilk}</td>
                    <td className="p-2">{s.amount}</td>
                    <td className="p-2 font-bold text-green-600">{s.payment}</td>
                    <td className="p-2 flex gap-2 no-print">
                      <button onClick={() => {
                        setSelectedCustomer(s.customerId);
                        handleEditSale(s);
                      }} className="text-white-force0 hover:text-blue-700">✏️</button>
                      <button onClick={() => confirmAction(t.confirmDelete, () => deleteMilkSale(s.id))} className="text-red-500 hover:text-red-700">🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="font-bold border-t-2 border-gray-300 ">
                <tr>
                  <td colSpan={2} className="p-2 text-right">Total:</td>
                  <td className="p-2">{dailyEntries.reduce((sum, s) => sum + s.morning, 0)}</td>
                  <td className="p-2">{dailyEntries.reduce((sum, s) => sum + s.evening, 0)}</td>
                  <td className="p-2">{dailyEntries.reduce((sum, s) => sum + s.totalMilk, 0)}</td>
                  <td className="p-2">{dailyEntries.reduce((sum, s) => sum + s.amount, 0)}</td>
                  <td className="p-2 text-green-600">{dailyEntries.reduce((sum, s) => sum + s.payment, 0)}</td>
                  <td className="no-print"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'list' && (
        <div className="bg-[#0a192f]  p-6 rounded-xl shadow-sm border border-gray-200  text-white-force dark:text-white-force">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 no-print">
            <h3 className="text-xl font-bold text-white-force">{t.completeList}</h3>
            <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
              <div className="flex items-center gap-1 bg-white border border-gray-200 text-black p-1 rounded-lg">
                {(['day', 'month', 'year'] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setListFilterType(mode)}
                    className={`px-3 py-1 rounded-md text-sm transition-colors ${listFilterType === mode ? 'bg-blue-100 shadow-sm font-bold text-blue-800' : 'text-gray-700 hover:bg-gray-100'}`}
                  >
                    {t[mode as keyof typeof t]}
                  </button>
                ))}
              </div>
              
              {listFilterType === 'day' && (
      <input type="date" value={listFilterDate} onChange={e => setListFilterDate(e.target.value)} className="p-2 border rounded-lg bg-white text-black" style={{ color: "black", backgroundColor: "white" }} />
  )}
              {listFilterType === 'month' && (
      <input type="month" value={listFilterDate.slice(0, 7)} onChange={e => setListFilterDate(e.target.value + '-01')} className="p-2 border rounded-lg bg-white text-black" style={{ color: "black", backgroundColor: "white" }} />
  )}
              {listFilterType === 'year' && (
                <select value={listFilterDate.slice(0, 4)} onChange={e => setListFilterDate(e.target.value + '-01-01')} className="p-2 border rounded-lg bg-white text-black" style={{ color: 'black', backgroundColor: 'white' }}>
                  {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              )}

              <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder={t.searchCustomer} className="flex-1 md:w-48 p-2 border rounded-lg bg-[#112240] text-white-force dark:text-white-force" style={{ color: "black", backgroundColor: "white" }} />
              <button onClick={() => handlePrint('customer-summary-report')} className="bg-blue-500 text-white-force px-4 py-2 rounded-lg hover:bg-blue-600 whitespace-nowrap dark:text-white-force">🖨️ {t.print}</button>
            </div>
          </div>

          <div id="customer-summary-report" className="print-section overflow-x-auto">
            <h2 className="hidden print:block text-2xl font-bold mb-4 text-center">
              Customer Summary List ({listFilterType === 'day' ? listFilterDate : listFilterType === 'month' ? listFilterDate.slice(0, 7) : listFilterDate.slice(0, 4)})
            </h2>
            <table className="w-full text-left border-collapse text-white-force ">
              <thead>
                <tr className="border-b-2 border-gray-300 ">
                  <th className="p-2">{t.id}</th>
                  <th className="p-2">{t.name}</th>
                  <th className="p-2">{t.phone}</th>
                  <th className="p-2">{t.totalMilk}</th>
                  <th className="p-2">{t.totalAmount}</th>
                  <th className="p-2">{t.payment}</th>
                  <th className="p-2">{t.arrears}</th>
                  <th className="p-2 no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customerSummary.filter(c => 
                  c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                  c.phone.includes(searchQuery) ||
                  c.id.toLowerCase().includes(searchQuery.toLowerCase())
                ).map(c => (
                  <tr key={c.id} className="border-b ">
                    <td className="p-2">{c.id}</td>
                    <td className="p-2">{c.name}</td>
                    <td className="p-2">{c.phone}</td>
                    <td className="p-2 font-bold">{c.totalMilk.toFixed(1)}</td>
                    <td className="p-2">{c.totalAmount}</td>
                    <td className="p-2 text-green-600">{c.totalPayment}</td>
                    <td className="p-2 text-red-600 font-bold">{c.arrears}</td>
                    <td className="p-2 flex gap-2 no-print">
                      <button onClick={() => handleEditCustomer(c)} className="text-white-force0 hover:text-blue-700">✏️</button>
                      <button onClick={() => confirmAction(t.confirmDeleteCustomer, () => deleteMilkCustomer(c.id))} className="text-red-500 hover:text-red-700">🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="font-bold border-t-2 border-gray-300 ">
                <tr>
                  <td colSpan={3} className="p-2 text-right">Grand Total:</td>
                  <td className="p-2">{customerSummary.reduce((sum, c) => sum + c.totalMilk, 0).toFixed(1)}</td>
                  <td className="p-2">{customerSummary.reduce((sum, c) => sum + c.totalAmount, 0)}</td>
                  <td className="p-2 text-green-600">{customerSummary.reduce((sum, c) => sum + c.totalPayment, 0)}</td>
                  <td className="p-2 text-red-600">{customerSummary.reduce((sum, c) => sum + c.arrears, 0)}</td>
                  <td className="no-print"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Confirm Delete"
        message={confirmModal.message}
        onConfirm={() => { confirmModal.onConfirm(); setConfirmModal({ ...confirmModal, isOpen: false }); }}
        onCancel={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        confirmText={t.delete}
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
