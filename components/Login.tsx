
import React, { useState } from 'react';

import { User } from '../types';

interface LoginProps {
  users: User[];
  onLogin: (user: User) => boolean | void;
  updateUser: (id: string, updates: Partial<User>) => void;
}

export const Login: React.FC<LoginProps> = ({ users, onLogin, updateUser }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [view, setView] = useState<'login' | 'recovery' | 'reset'>('login');
  const [lang, setLang] = useState<'en' | 'ur'>('en');
  
  // Recovery state
  const [recoveryUser, setRecoveryUser] = useState<User | null>(null);
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const success = onLogin({ username, password } as User);
    if (success === false) {
      setError(lang === 'ur' ? 'غلط یوزر نیم یا پاس ورڈ' : 'Invalid username or password');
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
      <div className="min-h-screen flex items-center justify-center bg-[#0a192f]  p-4 text-white-force">
        <div className="max-w-md w-full bg-[#112240]  rounded-3xl shadow-xl p-8 border border-[#233554]  text-white-force">
          <h2 className="text-xl font-bold mb-4">Account Recovery</h2>
          <p className="text-sm text-blue-300 mb-6">Question: {recoveryUser?.recoveryQuestion}</p>
          <form onSubmit={handleRecoveryVerify} className="space-y-4">
            <input
              type="text"
              className="w-full px-4 py-3 rounded-xl border border-[#233554]   outline-none"
              value={recoveryAnswer}
              onChange={(e) => setRecoveryAnswer(e.target.value)}
              placeholder="Your answer"
              required
            />
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button type="submit" className="w-full py-3 bg-amber-900 text-white-force rounded-xl font-bold">Verify</button>
            <button type="button" onClick={() => setView('login')} className="w-full text-sm text-white-force">Back to Login</button>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'reset') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#112240]  p-4">
        <div className="max-w-md w-full bg-[#0a192f]  rounded-3xl shadow-xl p-8 border border-[#233554]  text-white-force">
          <h2 className="text-xl font-bold mb-6">Reset Password</h2>
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <input
              type="password"
              className="w-full px-4 py-3 rounded-xl border border-gray-200   outline-none"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password"
              required
            />
            <button type="submit" className="w-full py-3 bg-amber-900 text-white-force rounded-xl font-bold">Update Password</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex items-center justify-center bg-[#0a192f]  p-4 ${lang === 'ur' ? 'rtl' : 'ltr'}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
      <div className="absolute top-4 right-4 flex gap-2 bg-[#112240]  p-1 rounded-xl border border-[#233554]  shadow-sm text-white-force">
        <button onClick={() => setLang('en')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${lang === 'en' ? 'bg-amber-900 text-white-force' : 'text-blue-200'}`}>EN</button>
        <button onClick={() => setLang('ur')} className={`px-3 py-1.5 rounded-lg text-sm urdu-font transition ${lang === 'ur' ? 'bg-amber-900 text-white-force' : 'text-blue-200'}`}>اردو</button>
      </div>
      <div className="max-w-md w-full bg-[#112240]  rounded-3xl shadow-xl p-8 border border-[#233554]  text-white-force">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-amber-900 rounded-2xl flex items-center justify-center text-white-force text-3xl mx-auto mb-4 shadow-lg">🐄</div>
          <h1 className="text-2xl font-bold tracking-tight text-white-force">{lang === 'ur' ? 'اقبال ڈیری فارم لیہ' : 'iQBAL DAiRY FARM LAYYAH'}</h1>
          <p className="text-blue-200 dark:text-blue-300 text-sm mt-2">{lang === 'ur' ? 'براہ کرم سسٹم تک رسائی کے لیے لاگ ان کریں' : 'Please login to access the management system'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-blue-100  mb-1">Username</label>
            <input
              type="text"
              className="w-full px-4 py-3 rounded-xl border border-[#233554]  bg-[#0a192f] text-white-force  focus:ring-2 focus:ring-amber-900 outline-none transition dark:text-white-force"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Iqbal Dairy Farm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-blue-100  mb-1">Password</label>
            <input
              type="password"
              className="w-full px-4 py-3 rounded-xl border border-[#233554]  bg-[#0a192f] text-white-force  focus:ring-2 focus:ring-amber-900 outline-none transition dark:text-white-force"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p className={`text-sm font-medium text-center ${error.includes('successful') ? 'text-green-600' : 'text-red-600'}`}>{error}</p>}

          <button
            type="submit"
            className="w-full py-4 bg-amber-900 text-white-force rounded-xl font-bold text-lg hover:bg-amber-800 transition shadow-lg shadow-amber-200 dark:shadow-none"
          >
            {lang === 'ur' ? 'لاگ ان کریں' : 'Login'}
          </button>
          
          <div className="p-4 bg-[#0a192f] dark:bg-amber-900/10 rounded-2xl border border-[#233554] dark:border-amber-900/30 text-white-force">
            <p className="text-[10px] font-bold text-amber-500 uppercase mb-2">Demo Credentials</p>
            <div className="flex justify-between text-xs text-blue-200">
              <span>User: <b className="text-white-force">Iqbal Dairy Farm</b></span>
              <span>Pass: <b className="text-white-force">idfl2021</b></span>
            </div>
          </div>
          
          <button 
            type="button" 
            onClick={() => setView('login')} 
            className="w-full text-sm text-blue-300 hover:text-amber-500 transition"
            onDoubleClick={handleRecoverySearch}
          >
            Forgot Password? (Double click to start recovery)
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-blue-300">
          Chak No 148-B/TDA Layyah
        </div>
      </div>
    </div>
  );
};
