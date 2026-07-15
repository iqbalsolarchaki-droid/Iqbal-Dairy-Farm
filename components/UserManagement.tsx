
import React, { useState } from 'react';
import { AppState, User, UserRole } from '../types';
import { translations } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { PrintPreview, PrintColumn, PrintSummaryItem } from './PrintPreview';

interface UserManagementProps {
  state: AppState;
  addUser: (u: User) => void;
  updateUser: (id: string, u: Partial<User>) => void;
  deleteUser: (id: string) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ state, addUser, updateUser, deleteUser }) => {
  const t = translations[state.language];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Staff');
  const [recoveryQuestion, setRecoveryQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [printConfig, setPrintConfig] = useState<{ title: string, columns: PrintColumn[], data: any[], summary: PrintSummaryItem[] } | null>(null);

  const handlePrint = () => {
    setPrintConfig({
      title: 'System Users',
      columns: [
        { header: 'Username', field: 'username' },
        { header: 'Role', field: 'role' },
        { header: 'Permissions', field: 'permissions', format: (val) => val?.join(', ') || 'None' }
      ],
      data: state.users,
      summary: [
        { label: 'Total Users', value: state.users.length },
        { label: 'Admins', value: state.users.filter(u => u.role === 'Admin').length },
        { label: 'Managers', value: state.users.filter(u => u.role === 'Manager').length },
        { label: 'Staff', value: state.users.filter(u => u.role === 'Staff').length }
      ]
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      const updates: Partial<User> = {
        username,
        role,
        recoveryQuestion,
        recoveryAnswer
      };
      if (password) {
        updates.password = password;
      }
      updateUser(editingId, updates);
      setEditingId(null);
    } else {
      const newUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        username,
        password,
        role,
        recoveryQuestion,
        recoveryAnswer,
        permissions: role === 'Admin' ? ['all'] : role === 'Manager' ? ['read', 'write'] : ['read']
      };
      addUser(newUser);
    }
    resetForm();
  };

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setRole('Staff');
    setRecoveryQuestion('');
    setRecoveryAnswer('');
    setEditingId(null);
  };

  const handleEdit = (user: User) => {
    setEditingId(user.id);
    setUsername(user.username);
    setPassword(''); // Don't show old password
    setRole(user.role);
    setRecoveryQuestion(user.recoveryQuestion || '');
    setRecoveryAnswer(user.recoveryAnswer || '');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#0a192f]  p-6 rounded-2xl shadow-sm border border-blue-800/50  h-fit text-white-force dark:text-white-force">
          <h3 className="text-xl font-bold mb-6">{editingId ? 'Edit User' : 'Add New User'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Username</label>
              <input 
                type="text" 
                className="w-full p-2.5 rounded-xl border text-white-force   "
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{editingId ? 'New Password (leave blank to keep)' : 'Password'}</label>
              <input 
                type="password" 
                className="w-full p-2.5 rounded-xl border text-white-force   "
                value={password}
                onChange={e => setPassword(e.target.value)}
                required={!editingId}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Role</label>
              <select 
                className="w-full p-2.5 rounded-xl border text-white-force   "
                value={role}
                onChange={e => setRole(e.target.value as UserRole)}
              >
                <option value="Staff">Staff (View Only)</option>
                <option value="Manager">Manager (Edit Access)</option>
                <option value="Admin">Admin (Full Access)</option>
              </select>
            </div>
            <div className="pt-4 border-t ">
              <p className="text-xs font-bold text-blue-300 uppercase mb-2">Recovery Options</p>
              <div className="space-y-3">
                <input 
                  type="text" 
                  placeholder="Recovery Question (e.g. Favorite Color?)"
                  className="w-full p-2.5 rounded-xl border text-white-force  text-sm  "
                  value={recoveryQuestion}
                  onChange={e => setRecoveryQuestion(e.target.value)}
                />
                <input 
                  type="text" 
                  placeholder="Recovery Answer"
                  className="w-full p-2.5 rounded-xl border text-white-force  text-sm  "
                  value={recoveryAnswer}
                  onChange={e => setRecoveryAnswer(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <button type="submit" className="flex-1 py-3 bg-amber-900 text-white-force rounded-xl font-bold hover:bg-amber-800 transition">
                {editingId ? 'Update' : 'Create'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="px-4 py-3 bg-[#1a365d]  rounded-xl">Cancel</button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold">System Users</h3>
            <button 
              onClick={handlePrint}
              className="px-4 py-2 border border-amber-900 text-amber-900 rounded-lg text-sm font-bold hover:bg-amber-50 transition no-print"
            >
              🖨️ Print
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.users.map(user => (
              <div key={user.id} className="p-4 bg-[#112240]  rounded-2xl border border-gray-100  shadow-sm text-white-force dark:text-white-force">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-lg">{user.username}</h4>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      user.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                      user.role === 'Manager' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-blue-100'
                    }`}>
                      {user.role}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(user)} className="text-blue-500 hover:text-blue-700">✏️</button>
                    {user.username !== 'Admin' && (
                      <button onClick={() => setConfirmDeleteId(user.id)} className="text-red-500 hover:text-red-700">🗑️</button>
                    )}
                  </div>
                </div>
                <div className="mt-4 text-xs text-white-force">
                  {user.recoveryQuestion ? (
                    <p>✅ Recovery set up</p>
                  ) : (
                    <p className="text-amber-600">⚠️ No recovery set up</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <ConfirmModal 
        isOpen={!!confirmDeleteId}
        title="Delete User"
        message="Are you sure you want to delete this user? This action cannot be undone."
        onConfirm={() => {
          if (confirmDeleteId) {
            try {
              deleteUser(confirmDeleteId);
              setConfirmDeleteId(null);
              alert("Deleted successfully");
            } catch (e) {
              console.error(e);
              alert("Delete failed");
            }
          }
        }}
        onCancel={() => setConfirmDeleteId(null)}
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
