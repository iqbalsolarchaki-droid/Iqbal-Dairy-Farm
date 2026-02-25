
import React, { useState } from 'react';
import { AppState, User, UserRole } from '../types';
import { translations } from '../translations';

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateUser(editingId, {
        username,
        password: password || undefined,
        role,
        recoveryQuestion,
        recoveryAnswer
      });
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
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-fit">
          <h3 className="text-xl font-bold mb-6">{editingId ? 'Edit User' : 'Add New User'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Username</label>
              <input 
                type="text" 
                className="w-full p-2.5 rounded-xl border dark:bg-gray-900 dark:border-gray-700"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{editingId ? 'New Password (leave blank to keep)' : 'Password'}</label>
              <input 
                type="password" 
                className="w-full p-2.5 rounded-xl border dark:bg-gray-900 dark:border-gray-700"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required={!editingId}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Role</label>
              <select 
                className="w-full p-2.5 rounded-xl border dark:bg-gray-900 dark:border-gray-700"
                value={role}
                onChange={e => setRole(e.target.value as UserRole)}
              >
                <option value="Staff">Staff (View Only)</option>
                <option value="Manager">Manager (Edit Access)</option>
                <option value="Admin">Admin (Full Access)</option>
              </select>
            </div>
            <div className="pt-4 border-t dark:border-gray-700">
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">Recovery Options</p>
              <div className="space-y-3">
                <input 
                  type="text" 
                  placeholder="Recovery Question (e.g. Favorite Color?)"
                  className="w-full p-2.5 rounded-xl border text-sm dark:bg-gray-900 dark:border-gray-700"
                  value={recoveryQuestion}
                  onChange={e => setRecoveryQuestion(e.target.value)}
                />
                <input 
                  type="text" 
                  placeholder="Recovery Answer"
                  className="w-full p-2.5 rounded-xl border text-sm dark:bg-gray-900 dark:border-gray-700"
                  value={recoveryAnswer}
                  onChange={e => setRecoveryAnswer(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <button type="submit" className="flex-1 py-3 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition">
                {editingId ? 'Update' : 'Create'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="px-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-xl">Cancel</button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xl font-bold">System Users</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.users.map(user => (
              <div key={user.id} className="p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-lg">{user.username}</h4>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      user.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                      user.role === 'Manager' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {user.role}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(user)} className="text-blue-500 hover:text-blue-700">✏️</button>
                    {user.username !== 'Admin' && (
                      <button onClick={() => { if(confirm('Delete user?')) deleteUser(user.id); }} className="text-red-500 hover:text-red-700">🗑️</button>
                    )}
                  </div>
                </div>
                <div className="mt-4 text-xs text-gray-400">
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
    </div>
  );
};
