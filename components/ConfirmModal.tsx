
import React, { useState, useEffect } from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  confirmColor?: string;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ 
  isOpen, 
  title, 
  message, 
  onConfirm, 
  onCancel,
  confirmText = "Delete",
  confirmColor = "bg-red-600 hover:bg-red-700 shadow-red-200"
}) => {
  const [deleteInput, setDeleteInput] = useState("");
  const isDeleteAction = confirmText.toLowerCase().includes("delete") || confirmColor.includes("red");
  const canConfirm = !isDeleteAction || deleteInput === "DELETE";

  useEffect(() => {
    if (isOpen) {
      setDeleteInput("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0a192f] rounded-3xl shadow-2xl max-w-sm w-full p-6 border border-blue-800/50 animate-in zoom-in-95 duration-200 text-white-force dark:text-white-force">
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-blue-300 dark:text-blue-300 mb-6">{message}</p>
        
        {isDeleteAction && (
          <div className="mb-6">
            <label className="block text-sm text-blue-200 mb-2">
              Type <strong className="text-white-force">DELETE</strong> to confirm:
            </label>
            <input 
              type="text" 
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
              placeholder="DELETE"
              className="w-full p-3 rounded-xl bg-[#112240] border border-blue-800 text-white-force font-bold text-center"
            />
          </div>
        )}

        <div className="flex gap-3">
          <button 
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl bg-[#1a365d] font-bold hover:border-gray-200 transition text-white-force dark:text-white-force"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            disabled={!canConfirm}
            className={`flex-1 py-3 rounded-xl text-white-force font-bold transition shadow-lg dark:shadow-none ${canConfirm ? confirmColor : 'bg-gray-600 cursor-not-allowed opacity-50'}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

