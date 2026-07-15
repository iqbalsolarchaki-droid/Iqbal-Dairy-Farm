
import React, { useRef } from 'react';
import * as XLSX from 'xlsx';
import { Animal, MilkLog } from '../types';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

interface ExcelImportProps {
  onImportAnimals?: (animals: Animal[]) => void;
  onImportMilkLogs?: (logs: MilkLog[]) => void;
  type: 'animals' | 'milk';
}

export const ExcelImport: React.FC<ExcelImportProps> = ({ onImportAnimals, onImportMilkLogs, type }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json<any>(ws);
      const dataWithColumns = XLSX.utils.sheet_to_json<any>(ws, { header: "A" }).slice(1);

      if (type === 'animals' && onImportAnimals) {
        const animals: Animal[] = data.map((row: any, index: number) => {
          const colRow = dataWithColumns[index] || {};
          return {
            id: Math.random().toString(36).substr(2, 9),
            tagNumber: String(row.TagNumber || row.tag || row['Tag No.'] || row['Tag No'] || colRow.A || ''),
            name: row.Name || row.name || 'Unnamed',
            breed: row.Breed || row.breed || 'Unknown',
            gender: (row.Gender || row.gender || 'Female') as any,
            dob: row.DOB || row.dob || getLocalDateString().split('T')[0],
            purchaseDate: row.PurchaseDate || row.purchase_date || getLocalDateString().split('T')[0],
            lactationNumber: Number(row.Lactation || row.lactation || 1),
            status: String(row.Status || row.status || row['Status'] || colRow.F || 'Milking').trim().replace(/\s*\+\s*/g, ' + ') as any,
            calvingDate: row.CalvingDate || row.calving_date,
            milkStopDate: row.MilkStopDate || row.milk_stop_date,
          };
        });
        onImportAnimals(animals);
      } else if (type === 'milk' && onImportMilkLogs) {
        const logs: MilkLog[] = data.map((row: any) => ({
          id: Math.random().toString(36).substr(2, 9),
          animalId: String(row.AnimalId || row.animal_id || ''),
          date: row.Date || row.date || getLocalDateString().split('T')[0],
          morning: Number(row.Morning || row.morning || 0),
          afternoon: Number(row.Afternoon || row.afternoon || 0),
          evening: Number(row.Evening || row.evening || 0),
          ratePerKg: Number(row.Rate || row.rate || 180),
        }));
        onImportMilkLogs(logs);
      }
      
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="inline-block">
      <input 
        type="file" 
        accept=".xlsx, .xls, .csv" 
        onChange={handleFileUpload} 
        className="hidden" 
        ref={fileInputRef}
      />
      <button 
        onClick={() => fileInputRef.current?.click()}
        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white-force rounded-xl font-bold hover:bg-green-700 transition shadow-lg shadow-green-100 dark:shadow-none text-sm"
      >
        📥 Bulk Excel Upload
      </button>
    </div>
  );
};
