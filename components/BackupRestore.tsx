import React, { useRef, useState } from 'react';
import { AppState } from '../types';

const getLocalDateString = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString();
};

interface BackupRestoreProps {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}

export const BackupRestore: React.FC<BackupRestoreProps> = ({ state, setState }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleDownloadBackup = () => {
    try {
      const dataStr = JSON.stringify(state, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const date = getLocalDateString().split('T')[0];
      const filename = `iqbal_dairy_backup_${date}.json`;
      
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setMessage({ type: 'success', text: 'Backup downloaded successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Backup failed:', error);
      setMessage({ type: 'error', text: 'Failed to create backup.' });
    }
  };

  const handleRestoreClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = JSON.parse(content) as AppState;
        
        // Basic validation
        if (!parsedData || typeof parsedData !== 'object' || !Array.isArray(parsedData.animals)) {
          throw new Error('Invalid backup file format');
        }

        // Confirm before restoring
        if (window.confirm('Are you sure you want to restore this backup? Current data will be replaced.')) {
          setState(parsedData);
          setMessage({ type: 'success', text: 'Data restored successfully!' });
          setTimeout(() => setMessage(null), 3000);
        }
      } catch (error) {
        console.error('Restore failed:', error);
        setMessage({ type: 'error', text: 'Invalid backup file. Restore failed.' });
      }
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-[#0a192f]  rounded-3xl p-6 md:p-8 shadow-sm border border-blue-800/50  text-white-force dark:text-white-force">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 text-amber-600 rounded-2xl flex items-center justify-center text-2xl shadow-inner">
            💾
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white-force ">Backup & Restore</h2>
            <p className="text-blue-300 dark:text-blue-300">Download your data to keep it safe or restore from a previous backup.</p>
          </div>
        </div>

        {message && (
          <div className={`p-4 rounded-xl mb-6 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Download Backup Card */}
          <div className="border border-blue-800/50  rounded-2xl p-6 flex flex-col items-center text-center hover:shadow-md transition-shadow bg-[#112240] /50 text-white-force dark:text-white-force">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-white-force rounded-full flex items-center justify-center text-3xl mb-4 dark:text-white-force">
              ⬇️
            </div>
            <h3 className="text-xl font-bold mb-2 text-gray-900 ">Download Backup</h3>
            <p className="text-white-force  mb-6 text-sm">
              Save a copy of all your current farm data (animals, milk records, expenses, etc.) to your device.
            </p>
            <button
              onClick={handleDownloadBackup}
              className="mt-auto w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white-force font-bold rounded-xl transition-colors shadow-lg shadow-blue-200 dark:shadow-none flex items-center justify-center gap-2 dark:text-white-force"
            >
              <span>Download Data (.json)</span>
            </button>
          </div>

          {/* Restore Backup Card */}
          <div className="border border-gray-200  rounded-2xl p-6 flex flex-col items-center text-center hover:shadow-md transition-shadow bg-[#0a192f] /50">
            <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 text-amber-600 rounded-full flex items-center justify-center text-3xl mb-4">
              ⬆️
            </div>
            <h3 className="text-xl font-bold mb-2 text-gray-900 ">Restore Backup</h3>
            <p className="text-white-force  mb-6 text-sm">
              Upload a previously downloaded backup file to restore your data. <br/>
              <span className="text-red-500 font-medium">Warning: This will replace current data.</span>
            </p>
            <input
              type="file"
              accept=".json"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={handleRestoreClick}
              className="mt-auto w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white-force font-bold rounded-xl transition-colors shadow-lg shadow-amber-200 dark:shadow-none flex items-center justify-center gap-2"
            >
              <span>Upload Backup File</span>
            </button>
          </div>
        </div>

        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800 text-white-force dark:text-white-force">
          <h4 className="font-bold text-blue-800 dark:text-blue-300 mb-2 flex items-center gap-2">
            <span>ℹ️</span> About Auto-Backup
          </h4>
          <p className="text-sm text-blue-700 dark:text-blue-400">
            Your data is automatically synced and backed up to the secure cloud server in real-time whenever you have an internet connection. The manual download option above is provided for your own peace of mind and offline record-keeping. It is recommended to download a manual backup weekly.
          </p>
        </div>
      </div>
    </div>
  );
};
