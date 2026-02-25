
import React, { useState, useEffect } from 'react';
import { useStore } from './store';
import { Layout } from './components/Layout';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { AnimalManager } from './components/AnimalManager';
import { MilkRecords } from './components/MilkRecords';
import { HealthBreeding } from './components/HealthBreeding';
import { Expenses } from './components/Expenses';
import { FeedManagement } from './components/FeedManagement';
import { SalaryManagement } from './components/SalaryManagement';
import { UserManagement } from './components/UserManagement';
import { Reports } from './components/Reports';

import { AppState, User } from './types';

const App: React.FC = () => {
  const { 
    state, 
    setLanguage, 
    setTheme, 
    addAnimal, 
    updateAnimal,
    deleteAnimal, 
    addMilkLog, 
    addExpense,
    addBreeding,
    addHealth,
    addFeedStock,
    updateFeedStock,
    deleteFeedStock,
    addFeedPlan,
    updateFeedPlan,
    deleteFeedPlan,
    addWorker,
    updateWorker,
    deleteWorker,
    addSalaryRecord,
    updateSalaryRecord,
    deleteSalaryRecord,
    updateMilkLog,
    deleteMilkLog,
    updateExpense,
    deleteExpense,
    updateBreeding,
    deleteBreeding,
    updateHealth,
    deleteHealth,
    setCurrentUser,
    addUser,
    updateUser,
    deleteUser,
    setState 
  } = useStore();
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!state.currentUser || localStorage.getItem('dairypro_auth_user') !== null;
  });

  // Re-hydrate currentUser if needed
  useEffect(() => {
    const savedUser = localStorage.getItem('dairypro_auth_user');
    if (savedUser && !state.currentUser) {
      const user = state.users.find(u => u.username === savedUser);
      if (user) setCurrentUser(user);
    }
  }, []);

  const handleLogin = (user: User) => {
    setIsAuthenticated(true);
    setCurrentUser(user);
    localStorage.setItem('dairypro_auth_user', user.username);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    localStorage.removeItem('dairypro_auth_user');
  };

  if (!isAuthenticated || !state.currentUser) {
    return <Login users={state.users} onLogin={handleLogin} updateUser={updateUser} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard state={state} deleteAnimal={deleteAnimal} />;
      case 'animals': return <AnimalManager state={state} addAnimal={addAnimal} updateAnimal={updateAnimal} deleteAnimal={deleteAnimal} />;
      case 'milk': return (
        <MilkRecords 
          state={state} 
          addMilkLog={addMilkLog} 
          updateMilkLog={updateMilkLog}
          deleteMilkLog={deleteMilkLog}
          updateAnimal={updateAnimal} 
          deleteAnimal={deleteAnimal}
        />
      );
      case 'health': return (
        <HealthBreeding 
          state={state} 
          addBreeding={addBreeding} 
          updateBreeding={updateBreeding}
          deleteBreeding={deleteBreeding}
          addHealth={addHealth} 
          updateHealth={updateHealth}
          deleteHealth={deleteHealth}
        />
      );
      case 'expenses': return (
        <Expenses 
          state={state} 
          addExpense={addExpense} 
          updateExpense={updateExpense}
          deleteExpense={deleteExpense}
        />
      );
      case 'feed': return (
        <FeedManagement 
          state={state} 
          addFeedStock={addFeedStock} 
          updateFeedStock={updateFeedStock} 
          deleteFeedStock={deleteFeedStock}
          addFeedPlan={addFeedPlan} 
          updateFeedPlan={updateFeedPlan} 
          deleteFeedPlan={deleteFeedPlan}
        />
      );
      case 'salary': return (
        <SalaryManagement 
          state={state} 
          addWorker={addWorker} 
          updateWorker={updateWorker}
          deleteWorker={deleteWorker}
          addSalaryRecord={addSalaryRecord} 
          updateSalaryRecord={updateSalaryRecord}
          deleteSalaryRecord={deleteSalaryRecord}
        />
      );
      case 'reports': return <Reports state={state} setState={setState} />;
      case 'users': return (
        <UserManagement 
          state={state} 
          addUser={addUser} 
          updateUser={updateUser} 
          deleteUser={deleteUser} 
        />
      );
      default: return <Dashboard state={state} deleteAnimal={deleteAnimal} />;
    }
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      language={state.language}
      setLanguage={setLanguage}
      theme={state.theme}
      setTheme={setTheme}
      currentUser={state.currentUser}
      onLogout={handleLogout}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;
