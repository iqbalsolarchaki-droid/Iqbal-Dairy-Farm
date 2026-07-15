
import React, { useState, useEffect } from 'react';
import { useStore } from './store';
import { Layout } from './components/Layout';
import { useLocalStorageState } from './utils';
import { Dashboard } from './components/Dashboard';
import { AnimalManager } from './components/AnimalManager';
import { MilkRecords } from './components/MilkRecords';
import { HealthBreeding } from './components/HealthBreeding';
import { Expenses } from './components/Expenses';
import { FeedManagement } from './components/FeedManagement';
import { SalaryManagement } from './components/SalaryManagement';
import { MilkSaleRecord } from './components/MilkSaleRecord';
import { UserManagement } from './components/UserManagement';
import { BackupRestore } from './components/BackupRestore';
import { Reports } from './components/Reports';
import { Login } from './components/Login';
import { HeiferWeight } from './components/HeiferWeight';
import { WandaStockManagement } from './components/WandaStockManagement';
import { WandaFormulas } from './components/WandaFormulas';
import { AIFeedFormulation } from './components/AIFeedFormulation';
import { AnimalCatalogue } from './components/AnimalCatalogue';
import { AnimalSalesManagement } from './components/AnimalSalesManagement';
import { ProtocolManagement } from './components/ProtocolManagement';

import { AppState, User } from './types';

const App: React.FC = () => {
  const { 
    state, 
    setLanguage, 
    setTheme,
    addProtocol,
    updateProtocol,
    deleteProtocol,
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
    addSemenStock,
    updateSemenStock,
    deleteSemenStock,
    addMedicineStock,
    updateMedicineStock,
    deleteMedicineStock,
    addMedicineLog,
    updateMedicineLog,
    deleteMedicineLog,
    addAccountTransaction,
    updateAccountTransaction,
    deleteAccountTransaction,
    addFeedPlan,
    updateFeedPlan,
    deleteFeedPlan,
    addWorker,
    updateWorker,
    deleteWorker,
    addSalaryRecord,
    updateSalaryRecord,
    deleteSalaryRecord,
    addMilkCustomer,
    updateMilkCustomer,
    deleteMilkCustomer,
    addMilkSale,
    updateMilkSale,
    deleteMilkSale,
    updateMilkLog,
    deleteMilkLog,
    updateExpense,
    deleteExpense,
    updateBreeding,
    deleteBreeding,
    updateHealth,
    deleteHealth,
    addHeiferWeight,
    updateHeiferWeight,
    deleteHeiferWeight,
    addWandaIngredient,
    updateWandaIngredient,
    deleteWandaIngredient,
    addWandaStockEntry,
    updateWandaStockEntry,
    deleteWandaStockEntry,
    addWandaRateHistory,
    addWandaFormula,
    updateWandaFormula,
    deleteWandaFormula,
    addWandaProduction,
    updateWandaProduction,
    deleteWandaProduction,
    addIngredientNutrition,
    updateIngredientNutrition,
    deleteIngredientNutrition,
    addWandaFeedPlan,
    updateWandaFeedPlan,
    deleteWandaFeedPlan,
    addWandaAnimalGroup,
    updateWandaAnimalGroup,
    deleteWandaAnimalGroup,
    addAnimalSale,
    updateAnimalSale,
    deleteAnimalSale,
    addAnimalPurchase,
    updateAnimalPurchase,
    deleteAnimalPurchase,
    updateFeedCosts,
    setCurrentUser,
    addUser,
    updateUser,
    deleteUser,
    updateAccounts,
    processDailyFeed,
    processMonthlyFeed,
    dismissNotification,
    dismissAllNotifications,
    setState,
    wsStatus,
    isInitialized,
    syncState
  } = useStore();
  
  const [activeTab, setActiveTab] = useLocalStorageState('app_activeTab', 'dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const handleLogin = (user: User): boolean => {
    const foundUser = state.users.find(u => u.username === user.username && u.password === user.password);
    if (foundUser) {
      setCurrentUser(foundUser);
      setIsAuthenticated(true);
      return true;
    } else {
      return false;
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-[#0a192f] flex flex-col items-center justify-center p-4 text-black dark:text-black">
        <div className="w-20 h-20 bg-[#112240] border border-blue-800/50 rounded-2xl flex items-center justify-center text-black text-4xl mb-6 shadow-xl animate-bounce dark:text-black">🐄</div>
        <h1 className="text-2xl font-bold text-white mb-2">iQBAL DAiRY FARM</h1>
        <div className="flex items-center gap-3 text-blue-200">
          <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
          <p className="font-medium">Connecting to Central Server...</p>
        </div>
        <p className="text-blue-300 mt-8 text-sm">Synchronizing your farm data across all devices</p>
      </div>
    );
  }

  if (!state.currentUser) {
    return <Login users={state.users} onLogin={handleLogin} updateUser={updateUser} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard state={state} deleteAnimal={deleteAnimal} updateAccounts={updateAccounts} processDailyFeed={processDailyFeed} processMonthlyFeed={processMonthlyFeed} dismissNotification={dismissNotification} dismissAllNotifications={dismissAllNotifications} />;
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
          addSemenStock={addSemenStock}
          updateSemenStock={updateSemenStock}
          deleteSemenStock={deleteSemenStock}
          addMedicineStock={addMedicineStock}
          updateMedicineStock={updateMedicineStock}
          deleteMedicineStock={deleteMedicineStock}
          addMedicineLog={addMedicineLog}
          updateMedicineLog={updateMedicineLog}
          deleteMedicineLog={deleteMedicineLog}
          updateAnimal={updateAnimal}
        />
      );
      case 'expenses': return (
        <Expenses 
          state={state} 
          addExpense={addExpense} 
          updateExpense={updateExpense}
          deleteExpense={deleteExpense}
          updateAccounts={updateAccounts}
          addAccountTransaction={addAccountTransaction}
          updateAccountTransaction={updateAccountTransaction}
          deleteAccountTransaction={deleteAccountTransaction}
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
          processDailyFeed={processDailyFeed}
          processMonthlyFeed={processMonthlyFeed}
          updateFeedCosts={updateFeedCosts}
          updateWandaFeedPlan={updateWandaFeedPlan}
          deleteWandaFeedPlan={deleteWandaFeedPlan}
          updateWandaAnimalGroup={updateWandaAnimalGroup}
          deleteWandaAnimalGroup={deleteWandaAnimalGroup}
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
      case 'milkSale': return (
        <MilkSaleRecord
          state={state}
          addMilkCustomer={addMilkCustomer}
          updateMilkCustomer={updateMilkCustomer}
          deleteMilkCustomer={deleteMilkCustomer}
          addMilkSale={addMilkSale}
          updateMilkSale={updateMilkSale}
          deleteMilkSale={deleteMilkSale}
        />
      );
      case 'heiferWeight': return (
        <HeiferWeight
          state={state}
          addHeiferWeight={addHeiferWeight}
          updateHeiferWeight={updateHeiferWeight}
          deleteHeiferWeight={deleteHeiferWeight}
        />
      );
      case 'wandaStock': return (
        <WandaStockManagement
          state={state}
          setState={setState}
          addWandaIngredient={addWandaIngredient}
          updateWandaIngredient={updateWandaIngredient}
          deleteWandaIngredient={deleteWandaIngredient}
          addWandaStockEntry={addWandaStockEntry}
          updateWandaStockEntry={updateWandaStockEntry}
          deleteWandaStockEntry={deleteWandaStockEntry}
          addWandaRateHistory={addWandaRateHistory}
          addWandaFormula={addWandaFormula}
          updateWandaFormula={updateWandaFormula}
          deleteWandaFormula={deleteWandaFormula}
          addWandaProduction={addWandaProduction}
          updateWandaProduction={updateWandaProduction}
          deleteWandaProduction={deleteWandaProduction}
        />
      );
      case 'wandaFormulas': return (
        <WandaFormulas
          state={state}
          setState={setState}
          addWandaFormula={addWandaFormula}
          updateWandaFormula={updateWandaFormula}
          deleteWandaFormula={deleteWandaFormula}
          addIngredientNutrition={addIngredientNutrition}
          updateIngredientNutrition={updateIngredientNutrition}
          deleteIngredientNutrition={deleteIngredientNutrition}
          addWandaFeedPlan={addWandaFeedPlan}
          updateWandaFeedPlan={updateWandaFeedPlan}
          deleteWandaFeedPlan={deleteWandaFeedPlan}
          addWandaAnimalGroup={addWandaAnimalGroup}
          updateWandaAnimalGroup={updateWandaAnimalGroup}
          deleteWandaAnimalGroup={deleteWandaAnimalGroup}
        />
      );
      case 'aiFeedFormulation': return <AIFeedFormulation state={state} />;
      case 'animalCatalogue': return <AnimalCatalogue state={state} />;
      case 'animalSales': return <AnimalSalesManagement 
        state={state} 
        addAnimalSale={addAnimalSale} 
        updateAnimalSale={updateAnimalSale} 
        deleteAnimalSale={deleteAnimalSale} 
        addAnimalPurchase={addAnimalPurchase}
        updateAnimalPurchase={updateAnimalPurchase}
        deleteAnimalPurchase={deleteAnimalPurchase}
        addAnimal={addAnimal}
      />;
      case 'protocols': return (
        <ProtocolManagement
          state={state}
          addProtocol={addProtocol}
          updateProtocol={updateProtocol}
          deleteProtocol={deleteProtocol}
          updateAnimal={updateAnimal}
        />
      );
      case 'reports': return (
        <Reports 
          state={state} 
          setState={setState} 
          addAccountTransaction={addAccountTransaction}
          updateAccountTransaction={updateAccountTransaction}
          deleteAccountTransaction={deleteAccountTransaction}
        />
      );
      case 'users': return (
        <UserManagement 
          state={state} 
          addUser={addUser} 
          updateUser={updateUser} 
          deleteUser={deleteUser} 
        />
      );
      case 'backup': return (
        <BackupRestore 
          state={state} 
          setState={setState} 
        />
      );
      default: return <Dashboard state={state} deleteAnimal={deleteAnimal} updateAccounts={updateAccounts} processDailyFeed={processDailyFeed} processMonthlyFeed={processMonthlyFeed} dismissNotification={dismissNotification} dismissAllNotifications={dismissAllNotifications} />;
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
      wsStatus={wsStatus}
      syncState={syncState}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;
