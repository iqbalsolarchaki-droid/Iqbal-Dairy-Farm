
import React, { useState } from 'react';

import { User } from '../types';

interface LoginProps {
  users: User[];
  onLogin: (user: User) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
}

export const Login: React.FC<LoginProps> = ({ users, onLogin, updateUser }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [view, setView] = useState<'login' | 'recovery' | 'reset'>('login');
  
  // Recovery state
  const [recoveryUser, setRecoveryUser] = useState<User | null>(null);
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      onLogin(user);
    } else {
      setError('Invalid username or password');
    }
  };

  const handleRecoverySearch = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find(u => u.username === username);
    if (user && user.recoveryQuestion) {
      setRecoveryUser(user);
      setView('recovery');
      setError('');
    } else {
      setError('User not found or recovery not set up');
    }
  };

  const handleRecoveryVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (recoveryUser && recoveryAnswer.toLowerCase() === recoveryUser.recoveryAnswer?.toLowerCase()) {
      setView('reset');
      setError('');
    } else {
      setError('Incorrect answer');
    }
  };

  const handlePasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (recoveryUser) {
      updateUser(recoveryUser.id, { password: newPassword });
      setView('login');
      setError('Password reset successful. Please login.');
      setUsername(recoveryUser.username);
      setPassword('');
    }
  };

  if (view === 'recovery') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 border border-gray-100 dark:border-gray-700">
          <h2 className="text-xl font-bold mb-4">Account Recovery</h2>
          <p className="text-sm text-gray-500 mb-6">Question: {recoveryUser?.recoveryQuestion}</p>
          <form onSubmit={handleRecoveryVerify} className="space-y-4">
            <input
              type="text"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 outline-none"
              value={recoveryAnswer}
              onChange={(e) => setRecoveryAnswer(e.target.value)}
              placeholder="Your answer"
              required
            />
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button type="submit" className="w-full py-3 bg-amber-900 text-white rounded-xl font-bold">Verify</button>
            <button type="button" onClick={() => setView('login')} className="w-full text-sm text-gray-500">Back to Login</button>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'reset') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 border border-gray-100 dark:border-gray-700">
          <h2 className="text-xl font-bold mb-6">Reset Password</h2>
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <input
              type="password"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 outline-none"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password"
              required
            />
            <button type="submit" className="w-full py-3 bg-amber-900 text-white rounded-xl font-bold">Update Password</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 border border-gray-100 dark:border-gray-700">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-amber-900 rounded-2xl flex items-center justify-center text-white text-3xl mx-auto mb-4 shadow-lg">🐄</div>
          <h1 className="text-2xl font-bold tracking-tight">iQBAL DAiRY FARM LAYYAH</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">Please login to access the management system</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Username</label>
            <input
              type="text"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 focus:ring-2 focus:ring-amber-900 outline-none transition"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Admin"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
            <input
              type="password"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 dark:bg-gray-900 focus:ring-2 focus:ring-amber-900 outline-none transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p className={`text-sm font-medium text-center ${error.includes('successful') ? 'text-green-600' : 'text-red-600'}`}>{error}</p>}

          <button
            type="submit"
            className="w-full py-4 bg-amber-900 text-white rounded-xl font-bold text-lg hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none"
          >
            Login
          </button>
          
          <button 
            type="button" 
            onClick={() => setView('login')} 
            className="w-full text-sm text-gray-400 hover:text-amber-900 transition"
            onDoubleClick={handleRecoverySearch}
          >
            Forgot Password? (Double click to start recovery)
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-gray-400">
          Chak No 148-B/TDA Layyah
        </div>
      </div>
    </div>
  );
};
