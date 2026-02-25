
import React from 'react';
import { translations } from '../translations';
import { Language, Theme, User } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  currentUser: User | null;
  onLogout: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  activeTab, 
  setActiveTab, 
  language, 
  setLanguage, 
  theme, 
  setTheme,
  currentUser,
  onLogout
}) => {
  const t = translations[language];
  const isRTL = language === 'ur';

  const menuItems = [
    { id: 'dashboard', label: t.dashboard, icon: '📊' },
    { id: 'animals', label: t.animalMgmt, icon: '🐄' },
    { id: 'milk', label: t.milkRecords, icon: '🥛' },
    { id: 'health', label: t.healthBreeding, icon: '💉' },
    { id: 'feed', label: t.feedManagement, icon: '🌾' },
    { id: 'salary', label: t.salaryManagement, icon: '👷' },
    { id: 'expenses', label: t.expenses, icon: '💰' },
    { id: 'reports', label: t.reports, icon: '📄' },
  ];

  if (currentUser?.role === 'Admin') {
    menuItems.push({ id: 'users', label: 'Users', icon: '👥' });
  }

  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'} ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Sidebar */}
      <aside className={`w-full md:w-64 flex-shrink-0 border-e no-print ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-900 rounded-lg flex items-center justify-center text-white text-xl">🐄</div>
          <h1 className="text-lg font-bold tracking-tight leading-tight">iQBAL DAiRY FARM LAYYAH</h1>
        </div>
        
        <nav className="px-3 pb-4 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === item.id
                  ? 'bg-amber-900 text-white shadow-lg shadow-amber-200 dark:shadow-none'
                  : `hover:bg-gray-100 ${theme === 'dark' ? 'hover:bg-gray-700 text-gray-300' : 'text-gray-600'}`
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className={`font-medium ${isRTL ? 'urdu-font text-lg' : ''}`}>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <div className="flex justify-between items-center bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
            <button onClick={() => setLanguage('en')} className={`px-3 py-1 rounded ${language === 'en' ? 'bg-white dark:bg-gray-600 shadow' : ''}`}>EN</button>
            <button onClick={() => setLanguage('ur')} className={`px-3 py-1 rounded urdu-font ${language === 'ur' ? 'bg-white dark:bg-gray-600 shadow' : ''}`}>اردو</button>
          </div>
          <button 
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="w-full py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition"
          >
            {theme === 'light' ? '🌙 ' + t.dark : '☀️ ' + t.light}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <header className="mb-8 flex justify-between items-center no-print">
          <div>
            <h2 className={`text-2xl font-bold ${isRTL ? 'urdu-font' : ''}`}>
              {menuItems.find(i => i.id === activeTab)?.label}
            </h2>
            <p className={`text-gray-500 dark:text-gray-400 ${isRTL ? 'urdu-font' : ''}`}>
              {isRTL ? 'چک نمبر 148-بی/ٹی ڈی اے لیہ' : 'Chak No 148-B/TDA Layyah'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button className="bg-white dark:bg-gray-800 p-2 rounded-full shadow border border-gray-200 dark:border-gray-700">
              🔔
            </button>
            <div className="flex items-center gap-2">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold">{currentUser?.username}</p>
                <p className="text-[10px] text-gray-500 uppercase">{currentUser?.role}</p>
              </div>
              <img src="https://picsum.photos/40/40" className="w-10 h-10 rounded-full ring-2 ring-amber-900" alt="Profile" />
              <button 
                onClick={onLogout}
                className="ms-2 p-2 text-gray-400 hover:text-red-600 transition"
                title="Logout"
              >
                🚪
              </button>
            </div>
          </div>
        </header>
        
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
