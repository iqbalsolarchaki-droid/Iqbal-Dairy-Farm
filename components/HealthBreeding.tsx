
import React, { useState } from 'react';
import { AppState, BreedingRecord, HealthRecord, SemenStock, MedicineStock, MedicineLog } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { formatDate } from '../utils';
import { PrintPreview, PrintPreviewProps, PrintColumn, PrintSummaryItem } from './PrintPreview';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

export const HealthBreeding: React.FC<{ 
  state: AppState, 
  addBreeding: (b: BreedingRecord) => void,
  updateBreeding: (id: string, b: Partial<BreedingRecord>) => void,
  deleteBreeding: (id: string) => void,
  addHealth: (h: HealthRecord) => void,
  updateHealth: (id: string, h: Partial<HealthRecord>) => void,
  deleteHealth: (id: string) => void,
  addSemenStock: (s: SemenStock) => void,
  updateSemenStock: (id: string, s: Partial<SemenStock>) => void,
  deleteSemenStock: (id: string) => void,
  addMedicineStock: (s: MedicineStock) => void,
  updateMedicineStock: (id: string, s: Partial<MedicineStock>) => void,
  deleteMedicineStock: (id: string) => void,
  addMedicineLog: (l: MedicineLog) => void,
  updateMedicineLog: (id: string, l: Partial<MedicineLog>) => void,
  deleteMedicineLog: (id: string) => void,
  updateAnimal: (id: string, a: any) => void
}> = ({ state, addBreeding, updateBreeding, deleteBreeding, addHealth, updateHealth, deleteHealth, addSemenStock, updateSemenStock, deleteSemenStock, addMedicineStock, updateMedicineStock, deleteMedicineStock, addMedicineLog, updateMedicineLog, deleteMedicineLog, updateAnimal }) => {
  const t = translations[state.language];
  const [view, setView] = useState<'breeding' | 'health' | 'semen' | 'medicine'>('breeding');

  // Semen Form State
  const [editingSemenId, setEditingSemenId] = useState<string | null>(null);
  const [semenName, setSemenName] = useState('');
  const [semenPrice, setSemenPrice] = useState('');
  const [semenQty, setSemenQty] = useState('');
  const [semenType, setSemenType] = useState<'Sexed' | 'Conventional'>('Conventional');

  // Breeding Form State
  const [editingBreedingId, setEditingBreedingId] = useState<string | null>(null);
  const [breedingDate, setBreedingDate] = useState(getLocalDateString().split('T')[0]);
  const [breedingAnimalId, setBreedingAnimalId] = useState('');
  const [bullName, setBullName] = useState('');
  const [naabCode, setNaabCode] = useState('');
  const [breedingStatus, setBreedingStatus] = useState<BreedingRecord['status']>('Pending');
  const [breedingNotes, setBreedingNotes] = useState('');

  // Medicine Form State
  const [editingMedicineId, setEditingMedicineId] = useState<string | null>(null);
  const [medicineName, setMedicineName] = useState('');
  const [medicineUnit, setMedicineUnit] = useState<'ML' | 'Vial'>('ML');
  const [medicineQty, setMedicineQty] = useState('');
  const [medicinePrice, setMedicinePrice] = useState('');
  const [confirmDeleteMedicineId, setConfirmDeleteMedicineId] = useState<string | null>(null);

  // Medicine Log Form State
  const [editingMedicineLogId, setEditingMedicineLogId] = useState<string | null>(null);
  const [confirmDeleteMedicineLogId, setConfirmDeleteMedicineLogId] = useState<string | null>(null);
  const [logMedicineId, setLogMedicineId] = useState('');
  const [logType, setLogType] = useState<'IN' | 'OUT'>('OUT');
  const [logQty, setLogQty] = useState('');
  const [logAnimalId, setLogAnimalId] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [logDate, setLogDate] = useState(getLocalDateString().split('T')[0]);
  const [editingHealthId, setEditingHealthId] = useState<string | null>(null);
  const [confirmDeleteHealthId, setConfirmDeleteHealthId] = useState<string | null>(null);
  const [confirmDeleteBreedingId, setConfirmDeleteBreedingId] = useState<string | null>(null);
  const [confirmDeleteSemenId, setConfirmDeleteSemenId] = useState<string | null>(null);
  const [healthAnimalId, setHealthAnimalId] = useState('');
  const [healthType, setHealthType] = useState<HealthRecord['type']>('Vaccination');
  const [healthDisease, setHealthDisease] = useState('');
  const [healthMedicine, setHealthMedicine] = useState('');
  const [healthMedicineId, setHealthMedicineId] = useState('');
  const [healthMedicineQty, setHealthMedicineQty] = useState('');
  const [healthCost, setHealthCost] = useState('');
  const [healthDesc, setHealthDesc] = useState('');
  const [healthDate, setHealthDate] = useState(getLocalDateString().split('T')[0]);
  const [printConfig, setPrintConfig] = useState<Omit<PrintPreviewProps, 'onClose'> | null>(null);

  const handleBreedingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!breedingAnimalId || !breedingDate) return;

    // Check semen stock if bullName is selected from list
    const selectedSemen = state.semenStocks.find(s => s.name === bullName);
    if (selectedSemen && (selectedSemen.quantity - selectedSemen.usedQuantity) <= 0) {
      alert('Error: This semen is out of stock!');
      return;
    }

    const aiDate = breedingDate;
    const d = new Date(aiDate);
    
    // Auto Formulas
    const expectedCalving = new Date(d);
    expectedCalving.setDate(d.getDate() + 280);
    
    if (editingBreedingId) {
      updateBreeding(editingBreedingId, {
        animalId: breedingAnimalId,
        heatDate: breedingDate,
        aiDate: aiDate,
        bullName,
        naabCode,
        status: breedingStatus,
        expectedCalvingDate: expectedCalving.toISOString().split('T')[0],
        notes: breedingNotes,
      });
      setEditingBreedingId(null);
    } else {
      const record: BreedingRecord = {
        id: Math.random().toString(36).substr(2, 9),
        animalId: breedingAnimalId,
        heatDate: breedingDate,
        aiDate: aiDate,
        bullName,
        naabCode,
        status: breedingStatus,
        expectedCalvingDate: expectedCalving.toISOString().split('T')[0],
        notes: breedingNotes,
      };
      addBreeding(record);
    }

    setBreedingAnimalId('');
    setBullName('');
    setNaabCode('');
    setBreedingNotes('');
    setBreedingStatus('Pending');
  };

  const handleHealthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!healthAnimalId || !healthCost) return;

    if (editingHealthId) {
      updateHealth(editingHealthId, {
        animalId: healthAnimalId,
        date: healthDate,
        type: healthType,
        disease: healthDisease,
        medicineName: healthMedicine,
        description: healthDesc,
        cost: Number(healthCost),
      });
      setEditingHealthId(null);
    } else {
      if (healthMedicineId && healthMedicineQty) {
        const stock = state.medicineStocks?.find(s => s.id === healthMedicineId);
        if (stock) {
          if (stock.quantity < Number(healthMedicineQty)) {
            alert('Not enough medicine stock available!');
            return;
          }
          const log: MedicineLog = {
            id: Math.random().toString(36).substr(2, 9),
            medicineId: healthMedicineId,
            date: healthDate,
            type: 'OUT',
            quantity: Number(healthMedicineQty),
            totalPrice: Number(healthMedicineQty) * stock.pricePerUnit,
            animalId: healthAnimalId,
            notes: `Health Record: ${healthType} - ${healthDisease}`
          };
          addMedicineLog(log);
        }
      }

      const record: HealthRecord = {
        id: Math.random().toString(36).substr(2, 9),
        animalId: healthAnimalId,
        date: healthDate,
        type: healthType,
        disease: healthDisease,
        medicineName: healthMedicine,
        description: healthDesc,
        cost: Number(healthCost),
      };
      addHealth(record);
    }

    setHealthAnimalId('');
    setHealthCost('');
    setHealthDesc('');
    setHealthDisease('');
    setHealthMedicine('');
    setHealthMedicineId('');
    setHealthMedicineQty('');
  };

  const handleEditBreeding = (r: BreedingRecord) => {
    setEditingBreedingId(r.id);
    setBreedingDate(r.heatDate);
    setBreedingAnimalId(r.animalId);
    setBullName(r.bullName || '');
    setNaabCode(r.naabCode || '');
    setBreedingStatus(r.status);
    setBreedingNotes(r.notes || '');
  };

  const handleEditHealth = (h: HealthRecord) => {
    setEditingHealthId(h.id);
    setHealthAnimalId(h.animalId);
    setHealthDate(h.date);
    setHealthType(h.type);
    setHealthDisease(h.disease || '');
    setHealthMedicine(h.medicineName || '');
    setHealthMedicineId('');
    setHealthMedicineQty('');
    setHealthCost(h.cost.toString());
    setHealthDesc(h.description || '');
  };

  const handleSemenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!semenName || !semenQty) return;

    if (editingSemenId) {
      updateSemenStock(editingSemenId, {
        name: semenName,
        price: Number(semenPrice) || 0,
        quantity: Number(semenQty),
        type: semenType,
        lastUpdated: getLocalDateString().split('T')[0],
      });
      setEditingSemenId(null);
    } else {
      const stock: SemenStock = {
        id: Math.random().toString(36).substr(2, 9),
        name: semenName,
        price: Number(semenPrice) || 0,
        quantity: Number(semenQty),
        usedQuantity: 0,
        type: semenType,
        lastUpdated: getLocalDateString().split('T')[0],
      };
      addSemenStock(stock);
    }
    setSemenName('');
    setSemenPrice('');
    setSemenQty('');
  };

  const handleEditSemen = (s: SemenStock) => {
    setEditingSemenId(s.id);
    setSemenName(s.name);
    setSemenPrice(s.price.toString());
    setSemenQty(s.quantity.toString());
    setSemenType(s.type);
  };

  const handleMedicineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineName || !medicineQty || !medicinePrice) return;

    if (editingMedicineId) {
      updateMedicineStock(editingMedicineId, {
        name: medicineName,
        unit: medicineUnit,
        quantity: Number(medicineQty),
        pricePerUnit: Number(medicinePrice),
        lastUpdated: getLocalDateString().split('T')[0],
      });
      setEditingMedicineId(null);
    } else {
      const stock: MedicineStock = {
        id: Math.random().toString(36).substr(2, 9),
        name: medicineName,
        unit: medicineUnit,
        quantity: Number(medicineQty),
        pricePerUnit: Number(medicinePrice),
        lastUpdated: getLocalDateString().split('T')[0],
      };
      addMedicineStock(stock);
    }
    setMedicineName('');
    setMedicineQty('');
    setMedicinePrice('');
  };

  const handleEditMedicine = (s: MedicineStock) => {
    setEditingMedicineId(s.id);
    setMedicineName(s.name);
    setMedicineUnit(s.unit);
    setMedicineQty(s.quantity.toString());
    setMedicinePrice(s.pricePerUnit.toString());
  };

  const handleEditMedicineLog = (log: MedicineLog) => {
    setEditingMedicineLogId(log.id);
    setLogMedicineId(log.medicineId);
    setLogDate(log.date);
    setLogType(log.type);
    setLogQty(log.quantity.toString());
    setLogAnimalId(log.animalId || '');
    setLogNotes(log.notes || '');
  };

  const handleMedicineLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logMedicineId || !logQty) return;

    const stock = state.medicineStocks?.find(s => s.id === logMedicineId);
    if (!stock) return;

    if (editingMedicineLogId) {
      updateMedicineLog(editingMedicineLogId, {
        medicineId: logMedicineId,
        date: logDate,
        type: logType,
        quantity: Number(logQty),
        totalPrice: Number(logQty) * stock.pricePerUnit,
        animalId: logAnimalId || "",
        notes: logNotes || ""
      });
      setEditingMedicineLogId(null);
    } else {
      if (logType === 'OUT' && stock.quantity < Number(logQty)) {
        alert('Not enough stock available!');
        return;
      }

      const log: MedicineLog = {
        id: Math.random().toString(36).substr(2, 9),
        medicineId: logMedicineId,
        date: logDate,
        type: logType,
        quantity: Number(logQty),
        totalPrice: Number(logQty) * stock.pricePerUnit,
        animalId: logAnimalId || "",
        notes: logNotes || ""
      };

      addMedicineLog(log);
    }
    
    setLogQty('');
    setLogAnimalId('');
    setLogNotes('');
  };

  const getRepeatCount = (animalId: string) => {
    return state.breedingRecords.filter(r => r.animalId === animalId && (r.status === 'Repeat' || r.status === 'Pending')).length;
  };

  const getDaysSinceAI = (aiDate: string | undefined) => {
    if (!aiDate) return '-';
    const ai = new Date(aiDate);
    const today = new Date();
    const diffTime = today.getTime() - ai.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays : 0;
  };

  const [showAlertsReport, setShowAlertsReport] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [healthSearch, setHealthSearch] = useState('');
  const [showMultiPrintModal, setShowMultiPrintModal] = useState(false);
  const [selectedPrintAnimals, setSelectedPrintAnimals] = useState<string[]>([]);

  const [breedingSortField, setBreedingSortField] = useState<string>('aiDate');
  const [breedingSortDirection, setBreedingSortDirection] = useState<'asc' | 'desc'>('desc');
  const [breedingFilterStatus, setBreedingFilterStatus] = useState<string>('All');

  const confirmedPregnancies = state.breedingRecords.filter(r => r.status === 'Confirm');

  const filteredBreeding = state.breedingRecords.filter(r => {
    const animal = state.animals.find(a => a.id === r.animalId);
    let matchesSearch = true;
    if (historySearch) {
      const searchLower = historySearch.toLowerCase().trim();
      const tagLower = animal?.tagNumber.toLowerCase() || '';
      const nameLower = animal?.name.toLowerCase() || '';
      // Exact match first
      if (tagLower === searchLower || nameLower === searchLower) {
        matchesSearch = true;
      } else {
        // If not exact, check if there's ANY exact match in animals. If there is, and we aren't it, then we fail.
        const hasExactInDb = state.animals.some(a => a.tagNumber.toLowerCase() === searchLower || a.name.toLowerCase() === searchLower);
        if (hasExactInDb) {
          matchesSearch = false; // We didn't exact match, but someone did, so exclude us
        } else {
          matchesSearch = tagLower.includes(searchLower) || nameLower.includes(searchLower);
        }
      }
    }
    const matchesStatus = breedingFilterStatus === 'All' || r.status === breedingFilterStatus;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    let valA: any = '';
    let valB: any = '';

    const getCalculatedDate = (aiDateStr: string | undefined, days: number) => {
      if (!aiDateStr) return '';
      const d = new Date(aiDateStr);
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    };

    if (breedingSortField === 'aiDate') {
      valA = a.aiDate || '';
      valB = b.aiDate || '';
    } else if (breedingSortField === 'milkStopDate') {
      valA = getCalculatedDate(a.aiDate, 220);
      valB = getCalculatedDate(b.aiDate, 220);
    } else if (breedingSortField === 'closeUpDate') {
      valA = getCalculatedDate(a.aiDate, 250);
      valB = getCalculatedDate(b.aiDate, 250);
    } else if (breedingSortField === 'expCalDate') {
      valA = a.expectedCalvingDate || getCalculatedDate(a.aiDate, 280);
      valB = b.expectedCalvingDate || getCalculatedDate(b.aiDate, 280);
    } else if (breedingSortField === 'status') {
      valA = a.status;
      valB = b.status;
    }

    if (valA < valB) return breedingSortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return breedingSortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleBreedingSort = (field: string) => {
    if (breedingSortField === field) {
      setBreedingSortDirection(breedingSortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setBreedingSortField(field);
      setBreedingSortDirection('asc');
    }
  };

  const renderSortIcon = (field: string) => {
    if (breedingSortField !== field) return <span className="text-white-force text-[10px] ml-1">↕</span>;
    return <span className="text-amber-600 text-[10px] ml-1">{breedingSortDirection === 'asc' ? '▲' : '▼'}</span>;
  };

  const filteredHealth = state.healthRecords.filter(r => {
    const animal = state.animals.find(a => a.id === r.animalId);
    return animal?.tagNumber.includes(healthSearch) || 
           animal?.name.toLowerCase().includes(healthSearch.toLowerCase()) ||
           r.disease?.toLowerCase().includes(healthSearch.toLowerCase()) ||
           r.medicineName?.toLowerCase().includes(healthSearch.toLowerCase());
  });

  const getCalculatedDates = () => {
    if (!breedingDate) return null;
    const d = new Date(breedingDate);
    const milkStop = new Date(d);
    milkStop.setDate(d.getDate() + 220);
    const closeUp = new Date(d);
    closeUp.setDate(d.getDate() + 250);
    const expCalving = new Date(d);
    expCalving.setDate(d.getDate() + 280);

    return {
      milkStop: isNaN(milkStop.getTime()) ? "-" : milkStop.toISOString().split("T")[0],
      closeUp: isNaN(closeUp.getTime()) ? "-" : closeUp.toISOString().split("T")[0],
      expCalving: isNaN(expCalving.getTime()) ? "-" : expCalving.toISOString().split("T")[0]
    };
  };

  const printReport = (reportType: string, selectedAnimalId?: string | string[]) => {
    const calculateAgeYMD = (dob: string | undefined) => {
      if (!dob) return '-';
      const birthDate = new Date(dob);
      if (isNaN(birthDate.getTime())) return '-';
      const today = new Date();
      let years = today.getFullYear() - birthDate.getFullYear();
      let months = today.getMonth() - birthDate.getMonth();
      let days = today.getDate() - birthDate.getDate();

      if (days < 0) {
        months--;
        const lastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        days += lastMonth.getDate();
      }
      if (months < 0) {
        years--;
        months += 12;
      }
      return `${years}Y ${months}M ${days}D`;
    };
    if (reportType === 'breeding-alerts-report') {
      const alerts = state.breedingRecords.filter(b => b.status === 'Confirm').map(b => {
        const animal = state.animals.find(a => a.id === b.animalId);
        const d = new Date(b.aiDate || b.heatDate);
        const milkStop = new Date(d); milkStop.setDate(d.getDate() + 220);
        const closeUp = new Date(d); closeUp.setDate(d.getDate() + 250);
        const expCalving = new Date(d); expCalving.setDate(d.getDate() + 280);
        return {
          tagNumber: animal?.tagNumber || 'Unknown',
          aiDate: b.aiDate || b.heatDate,
          bullName: b.bullName || '-',
          status: 'Pregnant',
          milkStop: isNaN(milkStop.getTime()) ? "-" : milkStop.toISOString().split("T")[0],
          closeUp: isNaN(closeUp.getTime()) ? "-" : closeUp.toISOString().split("T")[0],
          expCalving: isNaN(expCalving.getTime()) ? "-" : expCalving.toISOString().split("T")[0],
          notes: b.notes || '-'
        };
      }).sort((a, b) => new Date(a.milkStop).getTime() - new Date(b.milkStop).getTime());
      setPrintConfig({
        title: state.language === 'ur' ? 'کنفرم پریگنینٹ جانور' : 'Confirmed Pregnant Animals',
        pdfFontSize: 7,
        columns: [
          { header: 'Tag Number', field: 'tagNumber' },
          { header: 'AI Date', field: 'aiDate', format: (val) => formatDate(val) },
          { header: 'Bull Name', field: 'bullName' },
          { header: 'Status', field: 'status' },
          { header: 'Milk Stop Date', field: 'milkStop', format: (val) => formatDate(val) },
          { header: 'Close Up Date', field: 'closeUp', format: (val) => formatDate(val) },
          { header: 'Exp. Calving', field: 'expCalving', format: (val) => formatDate(val) },
          { header: 'Notes', field: 'notes', format: (v) => v || '-' }
        ],
        data: alerts,
        summary: [
          { label: 'Total Pregnant Animals', value: alerts.length }
        ]
      });
    } else if (reportType === 'breeding-history-report') {
      const history = filteredBreeding.map(b => {
        const animal = state.animals.find(a => a.id === b.animalId);
        const d = new Date(b.aiDate || b.heatDate);
        const milkStop = new Date(d); milkStop.setDate(d.getDate() + 220);
        const closeUp = new Date(d); closeUp.setDate(d.getDate() + 250);
        const expCalving = new Date(d); expCalving.setDate(d.getDate() + 280);
        return { 
          ...b, 
          tag: animal?.tagNumber || 'Unknown', 
          name: animal?.name || 'Unknown',
          aiDate: b.aiDate || b.heatDate,
          milkStop: isNaN(milkStop.getTime()) ? "-" : milkStop.toISOString().split("T")[0],
          closeUp: isNaN(closeUp.getTime()) ? "-" : closeUp.toISOString().split("T")[0],
          expCalvingComputed: isNaN(expCalving.getTime()) ? "-" : expCalving.toISOString().split("T")[0]
        };
      });
      setPrintConfig({
        title: t.breedingHistory,
        columns: [
          { header: t.tag, field: 'tag' },
          { header: 'AI Date', field: 'aiDate', format: (val) => formatDate(val) },
          { header: t.bullName, field: 'bullName', format: (v) => v || '-' },
          { header: t.status, field: 'status' },
          { header: 'Milk Stop', field: 'milkStop', format: (val) => formatDate(val) },
          { header: 'Close Up', field: 'closeUp', format: (val) => formatDate(val) },
          { header: 'Exp. Calving', field: 'expCalvingComputed', format: (val) => formatDate(val) },
          { header: 'Notes', field: 'notes', format: (v) => v || '-' }
        ],
        data: history,
        summary: [
          { label: 'Total Records', value: history.length },
          { label: 'Pregnant', value: history.filter(h => h.status === 'Confirm').length }
        ]
      });
    } else if (reportType === 'animal-profile' && selectedAnimalId) {
      const ids = Array.isArray(selectedAnimalId) ? selectedAnimalId : [selectedAnimalId];
      if (ids.length === 0) return;
      
      const combined: any[] = [];
      let totalHealthCost = 0;

      ids.forEach(id => {
        const animal = state.animals.find(a => a.id === id);
        if (!animal) return;
        const tag = animal.tagNumber;
        const age = calculateAgeYMD(animal.dob);
        
        const bHistory = state.breedingRecords.filter(b => b.animalId === id).map(b => {
          const d = new Date(b.aiDate || b.heatDate);
          const milkStop = new Date(d); milkStop.setDate(d.getDate() + 220);
          const closeUp = new Date(d); closeUp.setDate(d.getDate() + 250);
          const expCalving = new Date(d); expCalving.setDate(d.getDate() + 280);
          return {
            tag,
            age,
            name: animal.name,
            date: b.heatDate || b.aiDate,
            type: animal.lactationNumber || 1,
            details: `Bull: ${b.bullName || '-'} ${b.naabCode ? '(' + b.naabCode + ')' : ''}`,
            status: b.status,
            cost: 0,
            milkStop: isNaN(milkStop.getTime()) ? "-" : milkStop.toISOString().split("T")[0],
            closeUp: isNaN(closeUp.getTime()) ? "-" : closeUp.toISOString().split("T")[0],
            expCalving: isNaN(expCalving.getTime()) ? "-" : expCalving.toISOString().split("T")[0],
            notes: b.notes || '-'
          };
        });
        
        const hHistory = state.healthRecords.filter(h => h.animalId === id).map(h => {
          totalHealthCost += (h.cost || 0);
          return {
            tag,
            age,
            name: animal.name,
            date: h.date,
            type: animal.lactationNumber || 1,
            details: `${h.disease} - ${h.medicineName || h.medicine || '-'}`,
            status: 'Treatment',
            cost: h.cost || 0,
            milkStop: '-',
            closeUp: '-',
            expCalving: '-',
            notes: h.description || h.notes || '-'
          };
        });

        if (bHistory.length === 0 && hHistory.length === 0) {
          combined.push({
            tag,
            age,
            name: animal.name,
            date: animal.dob || getLocalDateString().split('T')[0],
            type: animal.lactationNumber || 1,
            details: 'No health/breeding records',
            status: animal.status,
            cost: 0,
            milkStop: '-',
            closeUp: '-',
            expCalving: '-',
            notes: '-'
          });
        } else {
          combined.push(...bHistory, ...hHistory);
        }
      });
      
      combined.sort((a,b) => { const d1 = new Date(a.date).getTime(); const d2 = new Date(b.date).getTime(); return (isNaN(d2) ? 0 : d2) - (isNaN(d1) ? 0 : d1); });
      
      setPrintConfig({
        title: ids.length === 1 
          ? `Profile & History: ${combined[0]?.tag} - ${combined[0]?.name}`
          : 'Multiple Animals Full Report',
        orientation: 'landscape',
        compact: true,
        columns: [
          { header: 'Tag', field: 'tag' },
          { header: 'Age', field: 'age' },
          { header: 'AI Date', field: 'date', format: (val) => formatDate(val) },
          { header: 'Lactation', field: 'type' },
          { header: 'Details', field: 'details' },
          { header: 'Status', field: 'status' },
          { header: 'Milk Stop', field: 'milkStop', format: (val) => val === '-' ? '-' : formatDate(val) },
          { header: 'Close Up', field: 'closeUp', format: (val) => val === '-' ? '-' : formatDate(val) },
          { header: 'Exp.Calving', field: 'expCalving', format: (val) => val === '-' ? '-' : formatDate(val) },
          { header: 'Semen', field: 'notes' }
        ],
        data: combined,
        summary: [
          { label: 'Total Animals Selected', value: ids.length },
          { label: 'Total Events', value: combined.length }
        ]
      });
    } else if (reportType === 'health-history-report') {
      const history = filteredHealth.map(h => {
        const animal = state.animals.find(a => a.id === h.animalId);
        return { ...h, tag: animal?.tagNumber || 'Unknown', name: animal?.name || 'Unknown' };
      });
      setPrintConfig({
        title: t.healthHistory,
        columns: [
          { header: t.date, field: 'date', format: (val) => formatDate(val) },
          { header: t.tag, field: 'tag' },
          { header: t.name, field: 'name' },
          { header: t.type, field: 'type' },
          { header: t.disease, field: 'disease' },
          { header: t.medicine, field: 'medicine' },
          { header: t.cost, field: 'cost', align: 'right' }
        ],
        data: history,
        summary: [
          { label: 'Total Records', value: history.length },
          { label: 'Total Cost', value: history.reduce((sum, h) => sum + h.cost, 0) }
        ]
      });
    }
  };

  const calcDates = getCalculatedDates();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 no-print">
        <div className="flex bg-[#1a365d] p-1.5 rounded-2xl w-fit border border-blue-800/50 ">

        <button 
          onClick={() => setView('breeding')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'breeding' ? 'bg-[#0a192f]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-blue-300 hover:text-blue-100'}`}
        >
          <span className="text-xl">🐄</span> {t.breeding}
        </button>
        <button 
          onClick={() => setView('health')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'health' ? 'bg-[#112240]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-white-force hover:text-gray-700'}`}
        >
          <span className="text-xl">🏥</span> {t.health}
        </button>
        <button 
          onClick={() => setView('semen')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'semen' ? 'bg-[#112240]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-white-force hover:text-gray-700'}`}
        >
          <span className="text-xl">🧬</span> Semen Stock
        </button>
        <button 
          onClick={() => setView('medicine')}
          className={`px-8 py-3 rounded-xl font-bold transition-all duration-300 flex items-center gap-2 ${view === 'medicine' ? 'bg-[#112240]  shadow-md text-amber-900 dark:text-amber-100 scale-105' : 'text-white-force hover:text-gray-700'}`}
        >
          <span className="text-xl">💊</span> Medicine Stock
        </button>
      </div>

      <div className="flex items-center gap-2 bg-[#0a192f] p-2 rounded-xl border border-gray-700">
        <button 
          onClick={() => setShowMultiPrintModal(true)}
          className="flex items-center gap-2 bg-emerald-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-emerald-700 transition-colors"
        >
          🖨️ Full Profiles Report
        </button>
      </div>
    </div>

      {view === 'breeding' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Breeding Form */}
            <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-blue-800/50  h-fit no-print text-white-force dark:text-white-force">
              <h3 className="text-xl font-bold mb-4">{editingBreedingId ? 'Edit Breeding Record' : 'Add Breeding Record'}</h3>
              <form onSubmit={handleBreedingSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border rounded-lg  " 
                    value={breedingDate}
                    onChange={e => setBreedingDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Animal</label>
                  <select 
                    className="w-full p-2 border rounded-lg  "
                    value={breedingAnimalId}
                    onChange={e => setBreedingAnimalId(e.target.value)}
                    required
                  >
                    <option value="">Select Animal...</option>
                    {state.animals.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.tagNumber})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.bullName}</label>
                    <input 
                      type="text" 
                      list="semen-list"
                      className="w-full p-2 border rounded-lg  "
                      value={bullName}
                      onChange={e => setBullName(e.target.value)}
                    />
                    <datalist id="semen-list">
                      {state.semenStocks.map(s => (
                        <option key={s.id} value={s.name}>{s.name} ({s.quantity - s.usedQuantity} units left)</option>
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.naabCode}</label>
                    <input 
                      type="text" 
                      className="w-full p-2 border rounded-lg  "
                      value={naabCode}
                      onChange={e => setNaabCode(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t.status}</label>
                  <select 
                    className="w-full p-2 border rounded-lg  "
                    value={breedingStatus}
                    onChange={e => setBreedingStatus(e.target.value as any)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Repeat">{t.repeat}</option>
                    <option value="Matricure">{t.matricure}</option>
                    <option value="Protocol">{t.protocol}</option>
                    <option value="Confirm">{t.confirm}</option>
                    <option value="Success">Success (Calved)</option>
                    <option value="Expired">{t.statusExpire}</option>
                    <option value="Sold">{t.statusSold}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Notes</label>
                  <textarea 
                    className="w-full p-2 border rounded-lg   h-20"
                    value={breedingNotes}
                    onChange={e => setBreedingNotes(e.target.value)}
                  />
                </div>

                {calcDates && (
                  <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-100 dark:border-amber-800/30 text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-blue-200 dark:text-blue-300">Milk Stop (220d):</span>
                      <span className="font-bold text-amber-900 dark:text-amber-100">{calcDates.milkStop}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 ">Close Up (250d):</span>
                      <span className="font-bold text-amber-900 dark:text-amber-100">{calcDates.closeUp}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 ">Expected Calving (280d):</span>
                      <span className="font-bold text-amber-900 dark:text-amber-100">{calcDates.expCalving}</span>
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                    {editingBreedingId ? 'Update Record' : 'Save Record'}
                  </button>
                  {editingBreedingId && (
                    <button 
                      type="button" 
                      onClick={() => {
                        setEditingBreedingId(null);
                        setBreedingAnimalId('');
                        setBullName('');
                        setNaabCode('');
                        setBreedingNotes('');
                      }}
                      className="px-4 py-3 border-gray-200  rounded-xl font-bold text-white-force dark:text-white-force"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Reminders / Alerts */}
            <div className="lg:col-span-2 space-y-4 no-print">
              <div className="flex justify-between items-center">
                <h4 className="font-bold flex items-center gap-2">
                  <span className="text-xl">🔔</span> Breeding Alerts
                </h4>
                <div className="flex gap-2">
                  <button 
                    onClick={() => printReport('breeding-alerts-report')}
                    className="text-xs bg-blue-100 text-white-force px-3 py-1.5 rounded-lg font-bold hover:bg-blue-200 transition dark:text-white-force"
                  >
                    🖨️ Print Full Report
                  </button>
                  <button 
                    onClick={() => setShowAlertsReport(!showAlertsReport)}
                    className="text-xs bg-amber-100 text-amber-900 px-3 py-1.5 rounded-lg font-bold hover:bg-amber-200 transition"
                  >
                    {showAlertsReport ? 'Hide Full Report' : 'Show Full Report'}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {confirmedPregnancies.slice(0, 4).map(r => {
                  const animal = state.animals.find(a => a.id === r.animalId);
                  const aiDate = new Date(r.aiDate!);
                  
                  const milkStopDate = new Date(aiDate);
                  milkStopDate.setDate(aiDate.getDate() + 220);
                  
                  const closeDate = new Date(aiDate);
                  closeDate.setDate(aiDate.getDate() + 250);

                  const calvingDate = new Date(aiDate);
                  calvingDate.setDate(aiDate.getDate() + 280);

                  return (
                    <div key={r.id} className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30 text-white-force dark:text-white-force">
                      <div className="flex justify-between items-start mb-3">
                        <span className="font-bold text-lg">{animal?.tagNumber}</span>
                        <span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] rounded-full font-bold uppercase">Confirmed</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-white-force">{t.expectedMilkStop}:</span>
                          <span className="font-bold text-orange-600">{isNaN(milkStopDate.getTime()) ? "-" : milkStopDate.toISOString().split("T")[0]}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-white-force">{t.expectedCloseDate}:</span>
                          <span className="font-bold text-red-600">{isNaN(closeDate.getTime()) ? "-" : closeDate.toISOString().split("T")[0]}</span>
                        </div>
                        <div className="flex justify-between border-t pt-2 mt-2">
                          <span className="text-white-force">Exp. Calving (280d):</span>
                          <span className="font-bold text-amber-900">{isNaN(calvingDate.getTime()) ? "-" : calvingDate.toISOString().split("T")[0]}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {confirmedPregnancies.length === 0 && (
                  <div className="col-span-2 p-8 text-center text-white-force italic bg-[#112240] /20 rounded-2xl border border-dashed border-gray-200  dark:text-white-force">
                    No confirmed pregnancies to track alerts for.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Printable Breeding Alerts Report */}
          {showAlertsReport && (
            <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  animate-in fade-in slide-in-from-top-4 duration-500 text-white-force dark:text-white-force" id="breeding-alerts-report">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">{state.language === 'ur' ? 'کنفرم پریگنینٹ جانور کی رپورٹ' : 'Confirmed Pregnant Animals Report'}</h3>
                <button 
                  onClick={() => printReport('breeding-alerts-report')}
                  className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
                >
                  🖨️ {t.printReport}
                </button>
              </div>
              <div className="overflow-x-auto border rounded-xl ">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a192f]  border-b ">
                    <tr>
                      <th className="p-3 font-bold">Tag #</th>
                      <th className="p-3 font-bold">AI Date</th>
                      <th className="p-3 font-bold">{t.expectedMilkStop}</th>
                      <th className="p-3 font-bold">{t.expectedCloseDate}</th>
                      <th className="p-3 font-bold">Exp. Calving</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-gray-700">
                    {confirmedPregnancies.map(r => {
                      const animal = state.animals.find(a => a.id === r.animalId);
                      const aiDate = new Date(r.aiDate!);
                      const milkStop = new Date(aiDate); milkStop.setDate(aiDate.getDate() + 220);
                      const closeDate = new Date(aiDate); closeDate.setDate(aiDate.getDate() + 250);
                      const calving = new Date(aiDate); calving.setDate(aiDate.getDate() + 280);
                      
                      return (
                        <tr key={r.id} className="hover:bg-[#112240] dark:hover:bg-[#112240] transition text-white-force dark:text-white-force">
                          <td className="p-3 font-bold">{animal?.tagNumber}</td>
                          <td className="p-3 font-mono text-xs">{formatDate(r.aiDate)}</td>
                          <td className="p-3 font-bold text-orange-600">{formatDate(isNaN(milkStop.getTime()) ? "-" : milkStop.toISOString().split("T")[0])}</td>
                          <td className="p-3 font-bold text-red-600">{formatDate(isNaN(closeDate.getTime()) ? "-" : closeDate.toISOString().split("T")[0])}</td>
                          <td className="p-3 font-bold text-amber-900">{formatDate(isNaN(calving.getTime()) ? "-" : calving.toISOString().split("T")[0])}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Breeding History Table */}
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-xl font-bold">{t.breedingHistory}</h3>
              <div className="flex gap-2 w-full md:w-auto no-print">
                <select 
                  className="p-2 border rounded-lg   text-sm"
                  value={breedingFilterStatus}
                  onChange={e => setBreedingFilterStatus(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Repeat">{t.repeat}</option>
                  <option value="Matricure">{t.matricure}</option>
                  <option value="Protocol">{t.protocol}</option>
                  <option value="Confirm">{t.confirm}</option>
                  <option value="Success">Success</option>
                  <option value="Expired">{t.statusExpire}</option>
                  <option value="Sold">{t.statusSold}</option>
                </select>
                <input 
                  type="text" 
                  placeholder={t.searchPlaceholder}
                  className="p-2 border rounded-lg   text-sm"
                  value={historySearch}
                  onChange={e => setHistorySearch(e.target.value)}
                />
                <button 
                  onClick={() => printReport('breeding-history-report')}
                  className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition"
                >
                  🖨️ {t.printReport}
                </button>
              </div>
            </div>
            <div className="overflow-x-auto" id="breeding-history-report">
              {Array.from({ length: Math.ceil(filteredBreeding.length / 20) || 1 }).map((_, pageIndex) => {
                const pageData = filteredBreeding.slice(pageIndex * 20, (pageIndex + 1) * 20);
                return (
                  <div key={pageIndex} className="print-page mb-8">
                    <div className="hidden print:block text-center mb-4">
                      <h2 className="text-2xl font-bold">Breeding History Report</h2>
                      <p className="text-white-force">Page {pageIndex + 1} of {Math.ceil(filteredBreeding.length / 20) || 1}</p>
                    </div>
                    <table className="w-full text-left text-sm border-collapse">
                      <thead className="bg-[#0a192f]  border-b ">
                        <tr>
                          <th className="p-3 font-bold border ">Tag #</th>
                          <th className="p-3 font-bold border  cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleBreedingSort('aiDate')}>
                            AI Date {renderSortIcon('aiDate')}
                          </th>
                          <th className="p-3 font-bold border ">Days</th>
                          <th className="p-3 font-bold border ">{t.bullName}</th>
                          <th className="p-3 font-bold border  cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleBreedingSort('status')}>
                            {t.status} {renderSortIcon('status')}
                          </th>
                          <th className="p-3 font-bold text-center border ">{t.repeatCount}</th>
                          <th className="p-3 font-bold border  cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleBreedingSort('milkStopDate')}>
                            Milk Stop (220d) {renderSortIcon('milkStopDate')}
                          </th>
                          <th className="p-3 font-bold border  cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleBreedingSort('closeUpDate')}>
                            Close Up (250d) {renderSortIcon('closeUpDate')}
                          </th>
                          <th className="p-3 font-bold border  cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleBreedingSort('expCalDate')}>
                            Exp. Calving {renderSortIcon('expCalDate')}
                          </th>
                          <th className="p-3 font-bold border ">Notes</th>
                          <th className="p-3 font-bold no-print border ">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-gray-700">
                        {pageData.map(r => {
                          const animal = state.animals.find(a => a.id === r.animalId);
                          return (
                            <tr key={r.id} className="hover:bg-[#0a192f] dark:hover:bg-[#112240] transition">
                              <td className="p-3 font-bold border ">{animal?.tagNumber}</td>
                              <td className="p-3 font-mono text-xs border ">{formatDate(r.aiDate)}</td>
                              <td className="p-3 font-bold text-blue-600 border ">{getDaysSinceAI(r.aiDate)}</td>
                              <td className="p-3 border ">{r.bullName} <span className="text-[10px] text-white-force">({r.naabCode})</span></td>
                              <td className="p-3 border ">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  r.status === 'Confirm' ? 'bg-green-100 text-green-700' :
                                  r.status === 'Repeat' ? 'bg-red-100 text-red-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {r.status}
                                </span>
                              </td>
                              <td className="p-3 text-center font-bold text-orange-600 border ">{getRepeatCount(r.animalId)}</td>
                              <td className="p-3 font-mono text-xs text-blue-600 border ">
                                {r.aiDate ? (() => {
                                  const d = new Date(r.aiDate);
                                  d.setDate(d.getDate() + 220);
                                  return isNaN(d.getTime()) ? "-" : formatDate(d.toISOString().split("T")[0]);
                                })() : '-'}
                              </td>
                              <td className="p-3 font-mono text-xs text-purple-600 border ">
                                {r.aiDate ? (() => {
                                  const d = new Date(r.aiDate);
                                  d.setDate(d.getDate() + 250);
                                  return isNaN(d.getTime()) ? "-" : formatDate(d.toISOString().split("T")[0]);
                                })() : '-'}
                              </td>
                              <td className="p-3 font-mono text-xs text-amber-900 border ">{formatDate(r.expectedCalvingDate)}</td>
                              <td className="p-3 text-white-force italic max-w-xs truncate border ">{r.notes}</td>
                              <td className="p-3 no-print border ">
                                <div className="flex gap-2">
                                  <button onClick={() => handleEditBreeding(r)} className="text-blue-500 hover:text-blue-700">✏️</button>
                                  <button onClick={() => setConfirmDeleteBreedingId(r.id)} className="text-red-500 hover:text-red-700">🗑️</button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : view === 'health' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingHealthId ? 'Edit Health Record' : 'Add Health Record'}</h3>
            <form onSubmit={handleHealthSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input 
                  type="date" 
                  className="w-full p-2 border rounded-lg  " 
                  value={healthDate}
                  onChange={e => setHealthDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Animal</label>
                <select 
                  className="w-full p-2 border rounded-lg  "
                  value={healthAnimalId}
                  onChange={e => setHealthAnimalId(e.target.value)}
                  required
                >
                  <option value="">Select Animal...</option>
                  {state.animals.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.tagNumber})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t.status}</label>
                  <select 
                    className={`w-full p-2 border rounded-lg  `}
                    value={healthType}
                    onChange={e => setHealthType(e.target.value as any)}
                  >
                    <option value="Vaccination">{t.vaccination}</option>
                    <option value="Medicine">{t.medicineName}</option>
                    <option value="Treatment">{t.treatment}</option>
                    <option value="Doctor Visit">Doctor Visit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Cost (PKR)</label>
                  <input 
                    type="number" 
                    placeholder="Cost (PKR)" 
                    className="w-full p-2 border rounded-lg  " 
                    value={healthCost}
                    onChange={e => setHealthCost(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.disease}</label>
                <input 
                  type="text" 
                  placeholder="e.g. Mastitis, Fever" 
                  className="w-full p-2 border rounded-lg  " 
                  value={healthDisease}
                  onChange={e => setHealthDisease(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Select Medicine from Stock (Optional)</label>
                  <select 
                    className="w-full p-2 border rounded-lg  "
                    value={healthMedicineId}
                    onChange={e => {
                      setHealthMedicineId(e.target.value);
                      if (e.target.value) {
                        const stock = state.medicineStocks?.find(s => s.id === e.target.value);
                        if (stock) setHealthMedicine(stock.name);
                      }
                    }}
                  >
                    <option value="">None / Manual Entry</option>
                    {(state.medicineStocks || []).map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.quantity} {s.unit} available)</option>
                    ))}
                  </select>
                </div>
                {healthMedicineId ? (
                  <div>
                    <label className="block text-sm font-medium mb-1">Quantity Used</label>
                    <input 
                      type="number" 
                      className="w-full p-2 border rounded-lg  " 
                      value={healthMedicineQty}
                      onChange={e => {
                        setHealthMedicineQty(e.target.value);
                        const stock = state.medicineStocks?.find(s => s.id === healthMedicineId);
                        if (stock) {
                          setHealthCost((Number(e.target.value) * stock.pricePerUnit).toString());
                        }
                      }}
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.medicineName}</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Amoxicillin" 
                      className="w-full p-2 border rounded-lg  " 
                      value={healthMedicine}
                      onChange={e => setHealthMedicine(e.target.value)}
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea 
                  placeholder="Additional details..." 
                  className="w-full p-2 border rounded-lg   h-20" 
                  value={healthDesc}
                  onChange={e => setHealthDesc(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none">
                  {editingHealthId ? 'Update Record' : 'Save Record'}
                </button>
                {editingHealthId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingHealthId(null);
                      setHealthAnimalId('');
                      setHealthCost('');
                      setHealthDesc('');
                      setHealthDisease('');
                      setHealthMedicine('');
                    }}
                    className="px-4 py-3 bg-gray-200  rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-bold">{t.healthHistory}</h4>
              <div className="flex gap-2 no-print">
                <input 
                  type="text" 
                  placeholder="Search Tag / Disease..."
                  className="p-1.5 text-xs border rounded-lg   w-40"
                  value={healthSearch}
                  onChange={e => setHealthSearch(e.target.value)}
                />
                <button 
                  onClick={() => printReport('health-history-report')}
                  className="px-3 py-1.5 border border-amber-900 text-amber-900 rounded-lg text-xs font-bold hover:bg-amber-50 transition"
                >
                  🖨️
                </button>
              </div>
            </div>
            <div id="health-history-report">
              {filteredHealth.length === 0 && (
                <div className="text-white-force italic">No health records found.</div>
              )}
              {filteredHealth.slice().reverse().map(h => {
                const animal = state.animals.find(a => a.id === h.animalId);
                return (
                  <div key={h.id} className="p-4 bg-[#112240]  rounded-xl shadow-sm border border-gray-100  mb-4 text-white-force dark:text-white-force">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-bold text-amber-900">{animal?.tagNumber}</span>
                        <span className="ml-2 px-2 py-0.5 bg-gray-100  rounded text-[10px] uppercase font-bold">{h.type}</span>
                      </div>
                      <span className="text-amber-900 font-bold">PKR {h.cost}</span>
                      <div className="flex gap-2 no-print">
                        <button onClick={() => handleEditHealth(h)} className="text-blue-500 hover:text-blue-700 text-xs">✏️ Edit</button>
                        <button onClick={() => setConfirmDeleteHealthId(h.id)} className="text-red-500 hover:text-red-700 text-xs">🗑️ Delete</button>
                      </div>
                    </div>
                    {h.disease && (
                      <div className="mt-2 text-sm">
                        <span className="text-white-force">{t.disease}:</span> <span className="font-semibold">{h.disease}</span>
                      </div>
                    )}
                    {h.medicineName && (
                      <div className="mt-1 text-sm">
                        <span className="text-white-force">{t.medicineName}:</span> <span className="font-semibold">{h.medicineName}</span>
                      </div>
                    )}
                    <p className="text-sm text-white-force mt-2 italic">{h.description}</p>
                    <p className="text-[10px] text-white-force mt-2">{formatDate(h.date)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : view === 'semen' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit text-white-force dark:text-white-force">
            <h3 className="text-xl font-bold mb-4">{editingSemenId ? 'Edit Semen Stock' : 'Add Semen Stock'}</h3>
            <form onSubmit={handleSemenSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Semen Name</label>
                <input 
                  type="text" 
                  className="w-full p-2 border rounded-lg  " 
                  value={semenName}
                  onChange={e => setSemenName(e.target.value)}
                  placeholder="e.g. Bull #123"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Price (PKR)</label>
                  <input 
                    type="number" 
                    className="w-full p-2 border rounded-lg  " 
                    value={semenPrice}
                    onChange={e => setSemenPrice(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Quantity (Units)</label>
                  <input 
                    type="number" 
                    className="w-full p-2 border rounded-lg  " 
                    value={semenQty}
                    onChange={e => setSemenQty(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Type</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="semenType" value="Sexed" checked={semenType === 'Sexed'} onChange={() => setSemenType('Sexed')} />
                    Sexed
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" name="semenType" value="Conventional" checked={semenType === 'Conventional'} onChange={() => setSemenType('Conventional')} />
                    Conventional
                  </label>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingSemenId ? 'Update Semen' : 'Save Semen'}
                </button>
                {editingSemenId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingSemenId(null);
                      setSemenName('');
                      setSemenPrice('');
                      setSemenQty('');
                    }}
                    className="px-4 py-3 bg-gray-200  rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xl font-bold">Total Semen Stock</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.semenStocks.map(stock => {
                const available = stock.quantity - stock.usedQuantity;
                return (
                  <div key={stock.id} className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30 text-white-force dark:text-white-force">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex flex-col">
                        <span className="font-bold text-lg">{stock.name}</span>
                        <span className={`text-[10px] font-bold uppercase ${stock.type === 'Sexed' ? 'text-pink-600' : 'text-blue-600'}`}>{stock.type}</span>
                      </div>
                      <div className="flex gap-2 no-print">
                        <button onClick={() => handleEditSemen(stock)} className="text-blue-500 hover:text-blue-700 text-xs">✏️</button>
                        <button onClick={() => setConfirmDeleteSemenId(stock.id)} className="text-red-500 hover:text-red-700 text-xs">🗑️</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex flex-col">
                        <span className="text-white-force text-xs uppercase">Total</span>
                        <span className="font-bold">{stock.quantity} Units</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-white-force text-xs uppercase">Used</span>
                        <span className="font-bold text-red-600">{stock.usedQuantity} Units</span>
                      </div>
                      <div className="flex flex-col col-span-2 border-t pt-2">
                        <span className="text-white-force text-xs uppercase">Available</span>
                        <span className="font-bold text-amber-900 text-lg">{available} Units</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200  rounded-full h-2 mt-4">
                      <div 
                        className={`h-2 rounded-full ${available < 5 ? 'bg-red-500' : 'bg-amber-600'}`}
                        style={{ width: `${Math.max(0, Math.min(100, (available / stock.quantity) * 100))}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
              {state.semenStocks.length === 0 && (
                <div className="col-span-2 p-8 text-center text-white-force italic bg-[#0a192f] /20 rounded-2xl border border-dashed border-gray-200 ">
                  No semen stock records found.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : view === 'medicine' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit text-white-force dark:text-white-force">
              <h3 className="text-xl font-bold mb-4">{editingMedicineId ? 'Edit Medicine Stock' : 'Add Medicine Stock'}</h3>
              <form onSubmit={handleMedicineSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Medicine Name</label>
                  <input 
                    type="text" 
                    className="w-full p-2 border rounded-lg  " 
                    value={medicineName}
                    onChange={e => setMedicineName(e.target.value)}
                    placeholder="e.g. Amoxicillin"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Unit</label>
                    <select 
                      className="w-full p-2 border rounded-lg  "
                      value={medicineUnit}
                      onChange={e => setMedicineUnit(e.target.value as any)}
                    >
                      <option value="ML">ML</option>
                      <option value="Vial">Vial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Quantity</label>
                    <input 
                      type="number" 
                      className="w-full p-2 border rounded-lg  " 
                      value={medicineQty}
                      onChange={e => setMedicineQty(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Price per Unit (PKR)</label>
                  <input 
                    type="number" 
                    className="w-full p-2 border rounded-lg  " 
                    value={medicinePrice}
                    onChange={e => setMedicinePrice(e.target.value)}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                    {editingMedicineId ? 'Update Medicine' : 'Save Medicine'}
                  </button>
                  {editingMedicineId && (
                    <button 
                      type="button" 
                      onClick={() => {
                        setEditingMedicineId(null);
                        setMedicineName('');
                        setMedicineQty('');
                        setMedicinePrice('');
                      }}
                      className="px-4 py-3 bg-gray-200  rounded-xl font-bold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  h-fit text-white-force dark:text-white-force">
              <h3 className="text-xl font-bold mb-4">Log Medicine IN / OUT</h3>
              <form onSubmit={handleMedicineLogSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border rounded-lg  " 
                    value={logDate}
                    onChange={e => setLogDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Medicine</label>
                  <select 
                    className="w-full p-2 border rounded-lg  "
                    value={logMedicineId}
                    onChange={e => setLogMedicineId(e.target.value)}
                    required
                  >
                    <option value="">Select Medicine...</option>
                    {(state.medicineStocks || []).map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.quantity} {s.unit} available)</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Type</label>
                    <select 
                      className="w-full p-2 border rounded-lg  "
                      value={logType}
                      onChange={e => setLogType(e.target.value as any)}
                    >
                      <option value="OUT">Use (OUT)</option>
                      <option value="IN">Add (IN)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Quantity</label>
                    <input 
                      type="number" 
                      className="w-full p-2 border rounded-lg  " 
                      value={logQty}
                      onChange={e => setLogQty(e.target.value)}
                      required
                    />
                  </div>
                </div>
                {logType === 'OUT' && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Animal (Optional)</label>
                    <select 
                      className="w-full p-2 border rounded-lg  "
                      value={logAnimalId}
                      onChange={e => setLogAnimalId(e.target.value)}
                    >
                      <option value="">None</option>
                      {state.animals.map(a => (
                        <option key={a.id} value={a.id}>{a.name} ({a.tagNumber})</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1">Notes</label>
                  <input 
                    type="text" 
                    className="w-full p-2 border rounded-lg  " 
                    value={logNotes}
                    onChange={e => setLogNotes(e.target.value)}
                  />
                </div>
                <button type="submit" className="w-full py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                  {editingMedicineLogId ? 'Update Log' : 'Save Log'}
                </button>
                {editingMedicineLogId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingMedicineLogId(null);
                      setLogMedicineId('');
                      setLogQty('');
                      setLogAnimalId('');
                      setLogNotes('');
                    }}
                    className="w-full py-3 bg-gray-200  rounded-xl font-bold mt-2"
                  >
                    Cancel
                  </button>
                )}
                {logType === 'OUT' && <p className="text-xs text-white-force mt-2 italic">Note: Using medicine will automatically add the cost to General Expenses.</p>}
              </form>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xl font-bold">Medicine Stock Inventory</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(state.medicineStocks || []).map(stock => (
                <div key={stock.id} className="p-4 bg-[#112240]  rounded-2xl shadow-sm border border-amber-100 dark:border-amber-900/30 text-white-force dark:text-white-force">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex flex-col">
                      <span className="font-bold text-lg">{stock.name}</span>
                      <span className="text-[10px] font-bold uppercase text-blue-600">{stock.unit}</span>
                    </div>
                    <div className="flex gap-2 no-print">
                      <button onClick={() => handleEditMedicine(stock)} className="text-blue-500 hover:text-blue-700 text-xs">✏️</button>
                      <button onClick={() => setConfirmDeleteMedicineId(stock.id)} className="text-red-500 hover:text-red-700 text-xs">🗑️</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                    <div className="flex flex-col">
                      <span className="text-white-force text-xs uppercase">Available</span>
                      <span className="font-bold text-amber-900 text-lg">{stock.quantity} {stock.unit}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-white-force text-xs uppercase">Price / {stock.unit}</span>
                      <span className="font-bold">PKR {stock.pricePerUnit}</span>
                    </div>
                  </div>
                </div>
              ))}
              {(!state.medicineStocks || state.medicineStocks.length === 0) && (
                <div className="col-span-2 p-8 text-center text-white-force italic bg-[#0a192f] /20 rounded-2xl border border-dashed border-gray-200 ">
                  No medicine stock records found.
                </div>
              )}
            </div>

            <h3 className="text-xl font-bold mt-8">Recent Logs</h3>
            <div className="bg-blue-50  rounded-2xl shadow-sm border border-gray-100  overflow-hidden text-white-force dark:text-white-force">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0a192f]  border-b ">
                  <tr>
                    <th className="p-3 font-bold">Date</th>
                    <th className="p-3 font-bold">Medicine</th>
                    <th className="p-3 font-bold">Type</th>
                    <th className="p-3 font-bold">Qty</th>
                    <th className="p-3 font-bold">Total Price</th>
                    <th className="p-3 font-bold">Animal</th>
                    <th className="p-3 font-bold">Notes</th>
                    <th className="p-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {(state.medicineLogs || []).slice().reverse().map(log => {
                    const stock = state.medicineStocks?.find(s => s.id === log.medicineId);
                    const animal = state.animals.find(a => a.id === log.animalId);
                    return (
                      <tr key={log.id} className="hover:bg-[#0a192f] dark:hover:bg-[#112240] transition">
                        <td className="p-3 font-mono text-xs">{formatDate(log.date)}</td>
                        <td className="p-3 font-bold">{stock?.name || 'Unknown'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${log.type === 'IN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {log.type}
                          </span>
                        </td>
                        <td className="p-3 font-bold">{log.quantity} {stock?.unit}</td>
                        <td className="p-3">PKR {log.totalPrice}</td>
                        <td className="p-3">{animal ? animal.tagNumber : '-'}</td>
                        <td className="p-3 text-white-force italic max-w-xs truncate">{log.notes}</td>
                        <td className="p-3 text-right">
                          <button onClick={() => handleEditMedicineLog(log)} className="text-blue-500 hover:text-blue-700 text-xs mr-3">✏️</button>
                          <button onClick={() => setConfirmDeleteMedicineLogId(log.id)} className="text-red-500 hover:text-red-700 text-xs">🗑️</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="p-4 bg-[#0a192f]  border-t  flex justify-end">
                <div className="text-right">
                  <span className="text-white-force uppercase text-xs font-bold mr-4">Total Medicine Cost (OUT):</span>
                  <span className="text-xl font-black text-amber-900">
                    PKR {(state.medicineLogs || []).filter(l => l.type === 'OUT').reduce((sum, l) => sum + l.totalPrice, 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      <ConfirmModal 
        isOpen={!!confirmDeleteMedicineLogId}
        title="Delete Medicine Log"
        message="Are you sure you want to delete this medicine log? This action cannot be undone and will revert the stock changes."
        onConfirm={() => {
          if (confirmDeleteMedicineLogId) {
            try {
              deleteMedicineLog(confirmDeleteMedicineLogId);
              setConfirmDeleteMedicineLogId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteMedicineLogId(null)}
      />
      <ConfirmModal 
        isOpen={!!confirmDeleteHealthId}
        title="Delete Health Record"
        message="Are you sure you want to delete this health record? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteHealthId) {
            try {
              deleteHealth(confirmDeleteHealthId);
              setConfirmDeleteHealthId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteHealthId(null)}
      />
      <ConfirmModal 
        isOpen={!!confirmDeleteBreedingId}
        title="Delete Breeding Record"
        message="Are you sure you want to delete this breeding record? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteBreedingId) {
            try {
              deleteBreeding(confirmDeleteBreedingId);
              setConfirmDeleteBreedingId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteBreedingId(null)}
      />
      <ConfirmModal 
        isOpen={!!confirmDeleteSemenId}
        title="Delete Semen Stock"
        message="Are you sure you want to delete this semen stock? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteSemenId) {
            try {
              deleteSemenStock(confirmDeleteSemenId);
              setConfirmDeleteSemenId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteSemenId(null)}
      />
      <ConfirmModal 
        isOpen={!!confirmDeleteMedicineId}
        title="Delete Medicine Stock"
        message="Are you sure you want to delete this medicine stock? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteMedicineId) {
            try {
              deleteMedicineStock(confirmDeleteMedicineId);
              setConfirmDeleteMedicineId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteMedicineId(null)}
      />

      {showMultiPrintModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-[#112240] rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">Select Animals for Full Report</h2>
              <button 
                onClick={() => setShowMultiPrintModal(false)}
                className="text-gray-400 hover:text-white text-2xl leading-none"
              >×</button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 max-h-[400px]">
              <div className="flex justify-between mb-4">
                <button 
                  onClick={() => setSelectedPrintAnimals(state.animals.map(a => a.id))}
                  className="px-4 py-2 bg-[#1a365d] text-white rounded-lg text-sm font-bold hover:bg-[#0a192f] transition-colors"
                >
                  Select All
                </button>
                <button 
                  onClick={() => setSelectedPrintAnimals([])}
                  className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm font-bold hover:bg-gray-600 transition-colors"
                >
                  Clear All
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {state.animals.map(a => (
                  <label key={a.id} className="flex items-center gap-2 p-2 bg-[#0a192f] rounded border border-gray-800 cursor-pointer hover:bg-gray-800 transition-colors">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-gray-500 text-emerald-600"
                      checked={selectedPrintAnimals.includes(a.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedPrintAnimals([...selectedPrintAnimals, a.id]);
                        else setSelectedPrintAnimals(selectedPrintAnimals.filter(id => id !== a.id));
                      }}
                    />
                    <span className="text-white text-sm truncate">{a.tagNumber} - {a.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="p-4 border-t border-gray-700 flex justify-end gap-2">
              <button 
                className="px-4 py-2 bg-gray-700 rounded-lg text-white font-bold hover:bg-gray-600" 
                onClick={() => setShowMultiPrintModal(false)}
              >
                Cancel
              </button>
              <button 
                className="px-4 py-2 bg-emerald-600 rounded-lg text-white font-bold disabled:opacity-50 hover:bg-emerald-700" 
                disabled={selectedPrintAnimals.length === 0}
                onClick={() => {
                  printReport('animal-profile', selectedPrintAnimals);
                  setShowMultiPrintModal(false);
                }}
              >
                🖨️ Print Selected ({selectedPrintAnimals.length})
              </button>
            </div>
          </div>
        </div>
      )}
      
      {printConfig && (
        <PrintPreview
          title={printConfig.title}
          orientation={printConfig.orientation}
          compact={printConfig.compact}
          pdfFontSize={printConfig.pdfFontSize}
          columns={printConfig.columns}
          data={printConfig.data}
          summary={printConfig.summary}
          onClose={() => setPrintConfig(null)}
        />
      )}
    </div>
  );
};

