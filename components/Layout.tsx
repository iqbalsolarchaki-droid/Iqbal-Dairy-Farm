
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
  wsStatus: 'connecting' | 'connected' | 'disconnected';
  syncState: () => boolean;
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
  onLogout,
  wsStatus,
  syncState
}) => {
  const t = translations[language];
  const isRTL = language === 'ur';
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);
  const [syncing, setSyncing] = React.useState(false);

  const handleSync = () => {
    setSyncing(true);
    const success = syncState();
    setTimeout(() => {
      setSyncing(false);
      if (!success) alert('Sync failed. Check connection.');
    }, 1000);
  };

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const menuItems = [
    { id: 'dashboard', label: t.dashboard, icon: '📊' },
    { id: 'animals', label: t.animalMgmt, icon: '🐄' },
    { id: 'animalCatalogue', label: t.animalCatalogue, icon: '📖' },
    { id: 'animalSales', label: language === 'ur' ? 'جانوروں کی فروخت' : 'Animal Sold Records', icon: '🏷️' },
    { id: 'milk', label: t.milkRecords, icon: '🥛' },
    { id: 'health', label: t.healthBreeding, icon: '💉' },
    { id: 'feed', label: t.feedManagement, icon: '🌾' },
    { id: 'heiferWeight', label: t.heiferWeight, icon: '⚖️' },
    { id: 'salary', label: t.salaryManagement, icon: '👷' },
    { id: 'milkSale', label: t.milkSaleRecord, icon: '🛒' },
    { id: 'wandaStock', label: isRTL ? 'ونڈا سٹاک' : 'Wanda Stock', icon: '🏭' },
    { id: 'wandaFormulas', label: isRTL ? 'ونڈا فارمولا' : 'Wanda Formulas', icon: '🧪' },
    { id: 'aiFeedFormulation', label: isRTL ? 'اے آئی ونڈا فارمولا' : 'AI Feed Formulation', icon: '🤖' },
    { id: 'protocols', label: isRTL ? 'پروٹوکول' : 'Protocol', icon: '📅' },
    { id: 'expenses', label: t.expenses, icon: '💰' },
    { id: 'reports', label: t.reports, icon: '📄' },
  ];

  if (currentUser?.role === 'Admin') {
    menuItems.push({ id: 'users', label: isRTL ? 'صارفین' : 'Users', icon: '👥' });
    menuItems.push({ id: 'backup', label: isRTL ? 'بیک اپ' : 'Backup', icon: '💾' });
  }

  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${theme === 'dark' ? 'bg-[#0a192f] text-white-force' : 'bg-[#0a192f] text-white-force'} ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Sidebar */}
      <aside className={`w-full md:w-64 flex-shrink-0 border-e no-print ${theme === 'dark' ? 'bg-[#112240] border-[#233554]' : 'bg-[#112240] border-[#233554]'}`}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-900 rounded-lg flex items-center justify-center text-white-force text-xl">🐄</div>
          <h1 className="text-lg font-bold tracking-tight leading-tight text-white-force">iQBAL DAiRY FARM LAYYAH</h1>
        </div>
        
        <nav className="px-3 pb-4 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                 activeTab === item.id
                    ? 'bg-amber-900 text-white-force shadow-lg shadow-amber-900/20 dark:shadow-none'
                    : `hover:bg-[#233554] ${theme === 'dark' ? 'hover:bg-gray-700 text-white-force' : 'text-white-force'}`
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className={`font-medium text-white-force ${isRTL ? 'urdu-font text-lg' : ''}`}>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto p-4 border-t border-[#233554]  space-y-4">
          <button 
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="w-full py-2 text-sm font-medium border border-blue-700/50  rounded-lg hover:bg-[#233554] dark:hover:bg-gray-600 transition text-white-force"
          >
            {theme === 'light' ? '🌙 ' + t.dark : '☀️ ' + t.light}
          </button>
          
          <button 
            onClick={onLogout}
            className="w-full py-2 flex items-center justify-center gap-2 text-sm font-bold bg-red-900/50 border border-red-700/50 text-white-force rounded-lg hover:bg-red-900 transition"
          >
            <span className="text-white-force">🚪</span> <span className="text-white-force">{isRTL ? 'لاگ آؤٹ' : 'Logout'}</span>
          </button>

          <div className="flex items-center justify-center gap-2 pt-2 border-t border-[#233554] ">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            <span className="text-xs font-bold text-white-force tracking-wider">Mukhtiar Iqbal</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <header className="mb-8 flex justify-between items-center no-print">
          <div>
            <h2 className={`text-2xl font-bold ${isRTL ? 'urdu-font' : ''}`}>
              {menuItems.find(i => i.id === activeTab)?.label}
            </h2>
            <p className={`text-blue-200 dark:text-blue-300 ${isRTL ? 'urdu-font' : ''}`}>
              {isRTL ? 'چک نمبر 148-بی/ٹی ڈی اے لیہ' : 'Chak No 148-B/TDA Layyah'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 bg-[#112240]  p-1 rounded-xl border border-[#233554]  text-white-force">
              <button onClick={() => setLanguage('en')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${language === 'en' ? 'bg-[#112240]  shadow-sm text-amber-500' : 'text-blue-200'}`}>EN</button>
              <button onClick={() => setLanguage('ur')} className={`px-3 py-1.5 rounded-lg text-sm urdu-font transition ${language === 'ur' ? 'bg-[#112240]  shadow-sm text-amber-500' : 'text-blue-200'}`}>اردو</button>
            </div>
            
            <div className="flex items-center gap-2">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                wsStatus === 'connected' ? 'bg-green-100 text-green-700' : 
                wsStatus === 'connecting' ? 'bg-amber-100 text-amber-700 animate-pulse' : 
                'bg-red-100 text-red-700'
              }`}>
                <span className={`w-2 h-2 rounded-full ${
                  wsStatus === 'connected' ? 'bg-green-500' : 
                  wsStatus === 'connecting' ? 'bg-amber-500' : 
                  'bg-red-500'
                }`}></span>
                {wsStatus === 'connected' ? 'Synced' : wsStatus === 'connecting' ? 'Connecting...' : 'Offline'}
              </div>
              <button 
                onClick={handleSync}
                disabled={syncing || wsStatus !== 'connected'}
                className={`p-2 rounded-full bg-[#112240]  shadow border border-[#233554]  hover:bg-[#233554] transition ${syncing ? 'animate-spin' : ''}`}
                title="Sync Now"
              >
                🔄
              </button>
            </div>

            <button className="bg-[#112240]  p-2 rounded-full shadow border border-[#233554]  text-white-force">
              🔔
            </button>
            <div className="flex items-center gap-2">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-white-force">{currentUser?.username}</p>
                <p className="text-[10px] text-blue-200 uppercase">{currentUser?.role}</p>
              </div>
              <div className="w-10 h-10 rounded-full ring-2 ring-amber-900 bg-amber-100 flex items-center justify-center text-xl">🐄</div>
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
