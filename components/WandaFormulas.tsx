import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ConfirmModal } from './ConfirmModal';
import { AppState, WandaFormula, WandaFormulaIngredient, IngredientNutrition, WandaFeedPlan, WandaAnimalGroup } from '../types';
import { translations } from '../translations';
import { PrintPreview } from './PrintPreview';
import { generateWandaFormulaAI } from '../services/gemini';
import CalfFeedingPlanView from './CalfFeedingPlan';

interface WandaFormulasProps {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  addWandaFormula: (formula: WandaFormula) => void;
  updateWandaFormula: (id: string, updates: Partial<WandaFormula>) => void;
  deleteWandaFormula: (id: string) => void;
  addIngredientNutrition: (nutrition: IngredientNutrition) => void;
  updateIngredientNutrition: (id: string, updates: Partial<IngredientNutrition>) => void;
  deleteIngredientNutrition: (id: string) => void;
  addWandaFeedPlan: (plan: WandaFeedPlan) => void;
  updateWandaFeedPlan: (id: string, updates: Partial<WandaFeedPlan>) => void;
  deleteWandaFeedPlan: (id: string) => void;
  addWandaAnimalGroup: (group: WandaAnimalGroup) => void;
  updateWandaAnimalGroup: (id: string, updates: Partial<WandaAnimalGroup>) => void;
  deleteWandaAnimalGroup: (id: string) => void;
}

const animalCategories = [
  'Milking', 'Dry', 'Heifer', 'Pregnant', 'Bred', 'Calf', 'Goat', 'Fattening'
];

const defaultNutrition: Omit<IngredientNutrition, 'id' | 'ingredientId'> = {
  cp: 0, starch: 0, fiber: 0, tdn: 0, ash: 0, fat: 0, ndf: 0, adf: 0,
  me: 0, nem: 0, neg: 0, nel: 0, de: 0, calcium: 0, phosphorus: 0, magnesium: 0, potassium: 0
};

const defaultNRCValues: Record<string, Partial<IngredientNutrition>> = {
  'maize': { cp: 8.5, tdn: 88, me: 3.1, nel: 2.1, nem: 2.2, neg: 1.5, ndf: 9, fat: 3.5, calcium: 0.02, phosphorus: 0.3, starch: 72 },
  'corn': { cp: 8.5, tdn: 88, me: 3.1, nel: 2.1, nem: 2.2, neg: 1.5, ndf: 9, fat: 3.5, calcium: 0.02, phosphorus: 0.3, starch: 72 },
  'wheat bran': { cp: 15.5, tdn: 70, me: 2.5, nel: 1.6, nem: 1.6, neg: 1.0, ndf: 42, fat: 4, calcium: 0.1, phosphorus: 1.0, starch: 20 },
  'wheat barne': { cp: 15.5, tdn: 70, me: 2.5, nel: 1.6, nem: 1.6, neg: 1.0, ndf: 42, fat: 4, calcium: 0.1, phosphorus: 1.0, starch: 20 },
  'chokar': { cp: 15.5, tdn: 70, me: 2.5, nel: 1.6, nem: 1.6, neg: 1.0, ndf: 42, fat: 4, calcium: 0.1, phosphorus: 1.0, starch: 20 },
  'cotton seed cake': { cp: 24, tdn: 75, me: 2.6, nel: 1.8, nem: 1.8, neg: 1.2, ndf: 40, fat: 6, calcium: 0.2, phosphorus: 0.6, starch: 5 },
  'khal binola': { cp: 24, tdn: 75, me: 2.6, nel: 1.8, nem: 1.8, neg: 1.2, ndf: 40, fat: 6, calcium: 0.2, phosphorus: 0.6, starch: 5 },
  'mustard seed cake': { cp: 35, tdn: 72, me: 2.5, nel: 1.7, nem: 1.7, neg: 1.1, ndf: 25, fat: 8, calcium: 0.6, phosphorus: 1.0, starch: 5 },
  'khal sarson': { cp: 35, tdn: 72, me: 2.5, nel: 1.7, nem: 1.7, neg: 1.1, ndf: 25, fat: 8, calcium: 0.6, phosphorus: 1.0, starch: 5 },
  'canola meal': { cp: 36, tdn: 75, me: 2.6, nel: 1.8, nem: 1.8, neg: 1.2, ndf: 30, fat: 3, calcium: 0.6, phosphorus: 1.0, starch: 5 },
  'soybean meal': { cp: 44, tdn: 80, me: 2.9, nel: 2.0, nem: 2.1, neg: 1.4, ndf: 15, fat: 1.5, calcium: 0.3, phosphorus: 0.6, starch: 5 },
  'soyabean meal': { cp: 44, tdn: 80, me: 2.9, nel: 2.0, nem: 2.1, neg: 1.4, ndf: 15, fat: 1.5, calcium: 0.3, phosphorus: 0.6, starch: 5 },
  'rapeseed meal': { cp: 36, tdn: 73, me: 2.6, nel: 1.7, nem: 1.7, neg: 1.1, ndf: 29, fat: 2.5, calcium: 0.6, phosphorus: 1.0, starch: 5 },
  'rice polish': { cp: 12, tdn: 80, me: 2.9, nel: 2.0, nem: 2.1, neg: 1.4, ndf: 20, fat: 12, calcium: 0.1, phosphorus: 1.5, starch: 40 },
  'molasses': { cp: 4, tdn: 72, me: 2.5, nel: 1.7, nem: 1.7, neg: 1.1, ndf: 0, fat: 0, calcium: 0.8, phosphorus: 0.1, starch: 0 },
  'sheera': { cp: 4, tdn: 72, me: 2.5, nel: 1.7, nem: 1.7, neg: 1.1, ndf: 0, fat: 0, calcium: 0.8, phosphorus: 0.1, starch: 0 },
  'urea': { cp: 281, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'dcp': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 22, phosphorus: 18, starch: 0 },
  'cdp': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 22, phosphorus: 18, starch: 0 },
  'limestone': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 38, phosphorus: 0, starch: 0 },
  'calcium carbonate': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 38, phosphorus: 0, starch: 0 },
  'salt': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'mineral mixture': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 20, phosphorus: 10, starch: 0 },
  'mineral': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 20, phosphorus: 10, starch: 0 },
  'trace mineral': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 10, phosphorus: 5, starch: 0 },
  'micro mineral': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 10, phosphorus: 5, starch: 0 },
  'bypass fat': { cp: 0, tdn: 150, me: 5.5, nel: 3.8, nem: 3.8, neg: 2.9, ndf: 0, fat: 84, calcium: 9, phosphorus: 0, starch: 0 },
  'bypass fat 84%': { cp: 0, tdn: 150, me: 5.5, nel: 3.8, nem: 3.8, neg: 2.9, ndf: 0, fat: 84, calcium: 9, phosphorus: 0, starch: 0 },
  'bypass fat84%': { cp: 0, tdn: 150, me: 5.5, nel: 3.8, nem: 3.8, neg: 2.9, ndf: 0, fat: 84, calcium: 9, phosphorus: 0, starch: 0 },
  'bypass fat 99%': { cp: 0, tdn: 175, me: 6.5, nel: 4.5, nem: 4.5, neg: 3.5, ndf: 0, fat: 99, calcium: 0, phosphorus: 0, starch: 0 },
  'maize gluten 30%': { cp: 30, tdn: 80, me: 2.9, nel: 2.0, nem: 2.0, neg: 1.3, ndf: 35, fat: 3, calcium: 0.1, phosphorus: 0.5, starch: 20 },
  'maize gluten 60%': { cp: 60, tdn: 85, me: 3.1, nel: 2.1, nem: 2.2, neg: 1.5, ndf: 15, fat: 2, calcium: 0.1, phosphorus: 0.5, starch: 15 },
  'wheat': { cp: 12, tdn: 85, me: 3.1, nel: 2.1, nem: 2.2, neg: 1.5, ndf: 12, fat: 2, calcium: 0.05, phosphorus: 0.4, starch: 65 },
  'gandum': { cp: 12, tdn: 85, me: 3.1, nel: 2.1, nem: 2.2, neg: 1.5, ndf: 12, fat: 2, calcium: 0.05, phosphorus: 0.4, starch: 65 },
  'toxin binder': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'yeast': { cp: 40, tdn: 80, me: 2.8, nel: 1.9, nem: 1.9, neg: 1.3, ndf: 0, fat: 0, calcium: 0.1, phosphorus: 0.5, starch: 0 },
  'buffer': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'metha soth': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'meetha soda': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'sodium bicarbonate': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'glucoline': { cp: 0, tdn: 100, me: 3.5, nel: 2.4, nem: 2.4, neg: 1.6, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'mineral blucoline': { cp: 0, tdn: 100, me: 3.5, nel: 2.4, nem: 2.4, neg: 1.6, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'heifer premix': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 15, phosphorus: 5, starch: 0 },
  'heifer premix trace mineral': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 15, phosphorus: 5, starch: 0 },
  'closeup premix': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 10, phosphorus: 2, magnesium: 5, starch: 0 },
  'close up mint premix': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 10, phosphorus: 2, magnesium: 5, starch: 0 },
  'super decade': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 10, phosphorus: 2, magnesium: 5, starch: 0 },
  'lucerne': { cp: 18, tdn: 60, me: 2.0, nel: 1.3, nem: 1.3, neg: 0.7, ndf: 45, fat: 2, calcium: 1.5, phosphorus: 0.3, starch: 0 },
  'alfa alfa hay': { cp: 18, tdn: 60, me: 2.0, nel: 1.3, nem: 1.3, neg: 0.7, ndf: 45, fat: 2, calcium: 1.5, phosphorus: 0.3, starch: 0 },
  'losin': { cp: 18, tdn: 60, me: 2.0, nel: 1.3, nem: 1.3, neg: 0.7, ndf: 45, fat: 2, calcium: 1.5, phosphorus: 0.3, starch: 0 },
  'progut': { cp: 20, tdn: 60, me: 2.0, nel: 1.3, nem: 1.3, neg: 0.7, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'choline chloride': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, starch: 0 },
  'magnesium oxide': { cp: 0, tdn: 0, me: 0, nel: 0, nem: 0, neg: 0, ndf: 0, fat: 0, calcium: 0, phosphorus: 0, magnesium: 54, starch: 0 },
};

export const WandaFormulas: React.FC<WandaFormulasProps> = ({
  state, setState, addWandaFormula, updateWandaFormula, deleteWandaFormula,
  addIngredientNutrition, updateIngredientNutrition, deleteIngredientNutrition,
  addWandaFeedPlan, updateWandaFeedPlan, deleteWandaFeedPlan,
  addWandaAnimalGroup, updateWandaAnimalGroup, deleteWandaAnimalGroup
}) => {
  const t = translations[state.language];
  const [activeTab, setActiveTab] = useState<'builder' | 'nutrition' | 'plans' | 'dmi' | 'calf'>('builder');

  const ingredients = state.wandaIngredients || [];
  const formulas = state.wandaFormulas || [];
  const nutritions = state.ingredientNutrition || [];

  // Builder State
  const [editingFormulaId, setEditingFormulaId] = useState<string | null>(null);
  const [formulaName, setFormulaName] = useState('');
  const [formulaCategory, setFormulaCategory] = useState(animalCategories[0]);
  const [formulaIngredients, setFormulaIngredients] = useState<WandaFormulaIngredient[]>([]);
  const [laborCost, setLaborCost] = useState<number>(0);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printFormula, setPrintFormula] = useState<WandaFormula | null>(null);
  const [printUrduNames, setPrintUrduNames] = useState<Record<string, string>>({});

  // Auto Formulation State
  const [targetCp, setTargetCp] = useState<number>(18);
  const [budgetPerKg, setBudgetPerKg] = useState<number>(100);
  const [maxStarch, setMaxStarch] = useState<number>(30);
  const [optionalIngredients, setOptionalIngredients] = useState<string>('');
  const [isFormulating, setIsFormulating] = useState<boolean>(false);
  const [aiAnimalCategory, setAiAnimalCategory] = useState<string>('Milking (20 Liters)');
  const [aiMilkVolume, setAiMilkVolume] = useState<number>(20);
  const [aiMilkFat, setAiMilkFat] = useState<number>(3.5);
  const [aiBodyWeight, setAiBodyWeight] = useState<number>(600);

  // DMI Calculator State
  const [dmiWeight, setDmiWeight] = useState<number>(600);
  const [dmiMilk, setDmiMilk] = useState<number>(30);
  const [dmiFat, setDmiFat] = useState<number>(3.5);
  const [dmiResult, setDmiResult] = useState<{ wanda: number, silage: number, straw: number, total: number } | null>(null);

  // Nutrition DB State
  const [editingNutrition, setEditingNutrition] = useState<IngredientNutrition | null>(null);
  const [deletingNutritionId, setDeletingNutritionId] = useState<string | null>(null);

  // Feed Plans State
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planName, setPlanName] = useState('');
  const [planCategory, setPlanCategory] = useState(animalCategories[0]);
  const [planFormulaId, setPlanFormulaId] = useState('');
  const [planNotes, setPlanNotes] = useState('');
  const [planAnimalCount, setPlanAnimalCount] = useState<number>(1);
  const [planBodyWeight, setPlanBodyWeight] = useState<number>(600);
  const [planMilkProduction, setPlanMilkProduction] = useState<number>(30);
  const [planMilkFat, setPlanMilkFat] = useState<number>(3.5);
  const [planFeedingsPerDay, setPlanFeedingsPerDay] = useState<number>(3);
  const [planWandaPerAnimal, setPlanWandaPerAnimal] = useState<number>(0);
  const [planSilagePerAnimal, setPlanSilagePerAnimal] = useState<number>(0);
  const [planStrawPerAnimal, setPlanStrawPerAnimal] = useState<number>(0);
  const [planWandaDM, setPlanWandaDM] = useState<number>(90);
  const [planSilageDM, setPlanSilageDM] = useState<number>(30);
  const [planStrawDM, setPlanStrawDM] = useState<number>(90);
  const [planGreenFodderName, setPlanGreenFodderName] = useState<string>('Lucerne (Losin)');
  const [planGreenFodderPerAnimal, setPlanGreenFodderPerAnimal] = useState<number>(0);
  const [planGreenFodderDM, setPlanGreenFodderDM] = useState<number>(20);
  
  const [showPrintPlanModal, setShowPrintPlanModal] = useState(false);
  const [printPlan, setPrintPlan] = useState<WandaFeedPlan | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<{
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const calculateTotalQuantity = (ings: WandaFormulaIngredient[]) => ings.reduce((sum, i) => sum + i.quantity, 0);
  
  const calculateTotalCost = (ings: WandaFormulaIngredient[]) => {
    return ings.reduce((sum, i) => {
      const ing = ingredients.find(ing => ing.id === i.ingredientId);
      const rate = i.estimatedPricePerKg !== undefined ? i.estimatedPricePerKg : (ing ? ing.ratePerKg : 0);
      return sum + (rate * i.quantity);
    }, 0);
  };

  const getIngredientNutrition = (ingredientId: string) => {
    const savedNut = nutritions.find(n => n.ingredientId === ingredientId);
    if (savedNut) return { ...defaultNutrition, ...savedNut };
    
    const ing = ingredients.find(i => i.id === ingredientId);
    if (!ing) return { ...defaultNutrition };
    
    const nameLower = ing.name.toLowerCase();
    const defaultNrc = Object.keys(defaultNRCValues).find(key => nameLower.includes(key));
    
    if (defaultNrc) {
      return { ...defaultNutrition, ...defaultNRCValues[defaultNrc] };
    }
    
    return { ...defaultNutrition };
  };

  const calculateNutrition = (ings: WandaFormulaIngredient[]) => {
    const totalQty = calculateTotalQuantity(ings);
    if (totalQty === 0) return { ...defaultNutrition };

    const result = { ...defaultNutrition };
    ings.forEach(i => {
      const nut = getIngredientNutrition(i.ingredientId);
      const ratio = i.quantity / totalQty;
      (Object.keys(result) as Array<keyof typeof result>).forEach(key => {
        result[key] += (nut[key] as number) * ratio;
      });
    });
    return result;
  };

  const handleSaveNutrition = () => {
    if (editingNutrition) {
      if (editingNutrition.id) {
        updateIngredientNutrition(editingNutrition.id, editingNutrition);
      } else {
        addIngredientNutrition(editingNutrition);
      }
      setEditingNutrition(null);
    }
  };

  const handleAddIngredient = () => {
    if (ingredients.length > 0) {
      setFormulaIngredients([...formulaIngredients, { ingredientId: ingredients[0].id, quantity: 0 }]);
    } else {
      alert('Please add ingredients to the inventory first.');
    }
  };

  const handleSaveFormula = () => {
    if (!formulaName) {
      alert('Please enter a formula name.');
      return;
    }
    const totalQty = calculateTotalQuantity(formulaIngredients);
    if (totalQty === 0) {
      alert('Please add at least one ingredient with a quantity greater than 0.');
      return;
    }

    if (editingFormulaId) {
      updateWandaFormula(editingFormulaId, {
        name: formulaName,
        animalCategory: formulaCategory,
        ingredients: formulaIngredients,
        laborCost,
        baseUnit: totalQty
      });
      setEditingFormulaId(null);
      alert('Formula updated successfully!');
    } else {
      addWandaFormula({
        id: Date.now().toString(),
        formulaNumber: `F-${Date.now().toString().slice(-4)}`,
        name: formulaName,
        animalCategory: formulaCategory,
        ingredients: formulaIngredients,
        laborCost,
        baseUnit: totalQty
      });
      alert('Formula saved successfully!');
    }
    setFormulaName('');
    setFormulaIngredients([]);
    setLaborCost(0);
  };

  const handleCreateNewCalculation = () => {
    setEditingFormulaId(null);
    setFormulaName('');
    setFormulaIngredients([]);
    setLaborCost(0);
  };

  const handleEditFormula = (formula: WandaFormula) => {
    setEditingFormulaId(formula.id);
    setFormulaName(formula.name);
    setFormulaCategory(formula.animalCategory || animalCategories[0]);
    setFormulaIngredients(formula.ingredients);
    setLaborCost(formula.laborCost || 0);
    setActiveTab('builder');
  };

  const handleAutoFormulate = async () => {
    if (ingredients.length === 0) {
      alert('Please add ingredients to the inventory first.');
      return;
    }

    setIsFormulating(true);
    
    // Prepare available ingredients with their nutrition
    const availableIngredients = ingredients.map(ing => {
      const nut = getIngredientNutrition(ing.id);
      return {
        id: ing.id,
        name: ing.name,
        ratePerKg: ing.ratePerKg,
        cp: nut.cp,
        starch: nut.starch
      };
    });

    try {
      const aiResult = await generateWandaFormulaAI(
        targetCp,
        budgetPerKg,
        maxStarch,
        optionalIngredients,
        availableIngredients,
        aiAnimalCategory,
        aiAnimalCategory.includes('Milking') ? aiMilkVolume : undefined,
        aiAnimalCategory.includes('Milking') ? aiMilkFat : undefined,
        aiBodyWeight
      );

      if (aiResult && aiResult.ingredients) {
        const newFormula: WandaFormulaIngredient[] = [];
        
        // Map AI ingredients back to our inventory
        aiResult.ingredients.forEach((aiIng: any) => {
          // Try to find exact match or partial match
          const matchedIng = ingredients.find(i => 
            i.name.toLowerCase() === aiIng.name.toLowerCase() || 
            aiIng.name.toLowerCase().includes(i.name.toLowerCase()) ||
            i.name.toLowerCase().includes(aiIng.name.toLowerCase())
          );

          if (matchedIng) {
            newFormula.push({
              ingredientId: matchedIng.id,
              quantity: aiIng.quantity_kg,
              estimatedPricePerKg: aiIng.estimated_price_per_kg
            });
          } else {
            // If AI suggested something not in inventory, we could either ignore it, 
            // or we need a way to add it. For now, we'll alert the user.
            console.warn(`AI suggested ingredient not in inventory: ${aiIng.name}`);
            // We can't add it to the formula directly without an ID, so we skip or create a dummy.
            // Let's just alert for now.
          }
        });

        if (newFormula.length > 0) {
          setFormulaIngredients(newFormula);
          setFormulaName(aiResult.formula_name || `AI Formula ${targetCp}% CP`);
          
          if (aiResult.estimated_cost_per_kg > budgetPerKg) {
            alert(`Formula generated! Note: The estimated cost (PKR ${aiResult.estimated_cost_per_kg.toFixed(2)}/KG) exceeds your budget of PKR ${budgetPerKg}/KG.\n\nAI Notes: ${aiResult.ai_notes}`);
          } else {
            alert(`Formula generated successfully! Cost: PKR ${aiResult.estimated_cost_per_kg.toFixed(2)}/KG\n\nAI Notes: ${aiResult.ai_notes}`);
          }
        } else {
          alert('AI generated a formula, but none of the ingredients matched your inventory. Please check the optional ingredients or add more items to your stock.');
        }
      } else {
        alert('Failed to generate formula. Please try again.');
      }
    } catch (error) {
      console.error(error);
      alert('An error occurred during formulation.');
    } finally {
      setIsFormulating(false);
    }
  };

  const handleCalculateDMI = () => {
    // 4% FCM (Fat Corrected Milk) = 0.4 * Milk + 15 * (Fat/100) * Milk
    const fcm = (0.4 * dmiMilk) + (15 * (dmiFat / 100) * dmiMilk);
    // DMI = 0.025 * BW + 0.1 * fcm
    const totalDmi = (0.025 * dmiWeight) + (0.1 * fcm);
    
    // Rough distribution: 40% concentrate (Wanda), 50% Silage, 10% Straw (Dry matter basis)
    // Assuming Wanda is 90% DM, Silage is 30% DM, Straw is 90% DM
    // As fed = DM required / (DM%/100)
    const wandaDM = totalDmi * 0.4;
    const silageDM = totalDmi * 0.5;
    const strawDM = totalDmi * 0.1;

    const wandaAsFed = wandaDM / 0.9;
    const silageAsFed = silageDM / 0.3;
    const strawAsFed = strawDM / 0.9;

    setDmiResult({
      wanda: wandaAsFed,
      silage: silageAsFed,
      straw: strawAsFed,
      total: totalDmi
    });
  };

  const calculateRequiredDMI = () => {
    let totalDmi = 0;
    const cat = planCategory.toLowerCase();
    
    if (cat === 'milking') {
      const fcm = (0.4 * planMilkProduction) + (15 * (planMilkFat / 100) * planMilkProduction);
      totalDmi = (0.025 * planBodyWeight) + (0.1 * fcm);
    } else if (cat === 'dry' || cat === 'pregnant') {
      totalDmi = planBodyWeight * 0.02;
    } else if (cat === 'heifer' || cat === 'bred' || cat === 'calf') {
      totalDmi = planBodyWeight * 0.025;
    } else if (cat === 'fattening') {
      totalDmi = planBodyWeight * 0.03;
    } else if (cat === 'goat') {
      totalDmi = planBodyWeight * 0.04;
    } else {
      totalDmi = planBodyWeight * 0.025;
    }
    return totalDmi;
  };

  const handleAutoCalculateFeed = () => {
    const totalDmi = calculateRequiredDMI();
    let wandaRatio = 0;
    let silageRatio = 0;
    let strawRatio = 0;

    const cat = planCategory.toLowerCase();
    
    if (cat === 'milking') {
      wandaRatio = 0.4; silageRatio = 0.5; strawRatio = 0.1;
    } else if (cat === 'dry' || cat === 'pregnant') {
      wandaRatio = 0.2; silageRatio = 0.6; strawRatio = 0.2;
    } else if (cat === 'heifer' || cat === 'bred' || cat === 'calf') {
      wandaRatio = 0.3; silageRatio = 0.5; strawRatio = 0.2;
    } else if (cat === 'fattening') {
      wandaRatio = 0.5; silageRatio = 0.4; strawRatio = 0.1;
    } else if (cat === 'goat') {
      wandaRatio = 0.4; silageRatio = 0.4; strawRatio = 0.2;
    } else {
      wandaRatio = 0.3; silageRatio = 0.5; strawRatio = 0.2;
    }

    setPlanWandaPerAnimal(Number(((totalDmi * wandaRatio) / (planWandaDM / 100)).toFixed(2)));
    setPlanSilagePerAnimal(Number(((totalDmi * silageRatio) / (planSilageDM / 100)).toFixed(2)));
    setPlanStrawPerAnimal(Number(((totalDmi * strawRatio) / (planStrawDM / 100)).toFixed(2)));
  };

  const handleSaveFeedPlan = () => {
    if (!planName || !planFormulaId) {
      alert('Please enter a plan name and select a formula.');
      return;
    }

    const planData = {
      name: planName,
      animalCategory: planCategory,
      formulaId: planFormulaId,
      notes: planNotes,
      animalCount: planAnimalCount,
      bodyWeight: planBodyWeight,
      milkProduction: planMilkProduction,
      milkFat: planMilkFat,
      feedingsPerDay: planFeedingsPerDay,
      wandaPerAnimal: planWandaPerAnimal,
      silagePerAnimal: planSilagePerAnimal,
      strawPerAnimal: planStrawPerAnimal,
      greenFodderName: planGreenFodderName,
      greenFodderPerAnimal: planGreenFodderPerAnimal,
      wandaDM: planWandaDM,
      silageDM: planSilageDM,
      strawDM: planStrawDM,
      greenFodderDM: planGreenFodderDM
    };

    if (editingPlanId) {
      updateWandaFeedPlan(editingPlanId, planData);
      setEditingPlanId(null);
      alert('Feed plan updated successfully!');
    } else {
      const today = new Date();
      const formattedDate = today.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
      addWandaFeedPlan({
        id: Date.now().toString(),
        date: formattedDate,
        ...planData
      });
      alert('Feed plan saved successfully!');
    }

    // Reset form
    setPlanName('');
    setPlanFormulaId('');
    setPlanNotes('');
    setPlanWandaPerAnimal(0);
    setPlanSilagePerAnimal(0);
    setPlanStrawPerAnimal(0);
    setPlanGreenFodderPerAnimal(0);
    setPlanWandaDM(90);
    setPlanSilageDM(30);
    setPlanStrawDM(90);
    setPlanGreenFodderDM(20);
  };

  const handleEditFeedPlan = (plan: WandaFeedPlan) => {
    setEditingPlanId(plan.id);
    setPlanName(plan.name);
    setPlanCategory(plan.animalCategory);
    setPlanFormulaId(plan.formulaId);
    setPlanNotes(plan.notes || '');
    setPlanAnimalCount(plan.animalCount || 1);
    setPlanBodyWeight(plan.bodyWeight || 600);
    setPlanMilkProduction(plan.milkProduction || 30);
    setPlanMilkFat(plan.milkFat || 3.5);
    setPlanFeedingsPerDay(plan.feedingsPerDay || 3);
    setPlanWandaPerAnimal(plan.wandaPerAnimal || 0);
    setPlanSilagePerAnimal(plan.silagePerAnimal || 0);
    setPlanStrawPerAnimal(plan.strawPerAnimal || 0);
    setPlanGreenFodderName(plan.greenFodderName || 'Lucerne (Losin)');
    setPlanGreenFodderPerAnimal(plan.greenFodderPerAnimal || 0);
    setPlanWandaDM(plan.wandaDM || 90);
    setPlanSilageDM(plan.silageDM || 30);
    setPlanStrawDM(plan.strawDM || 90);
    setPlanGreenFodderDM(plan.greenFodderDM || 20);
    setActiveTab('plans');
  };

  const renderPrintPlanModal = () => {
    if (!printPlan) return null;
    const formula = formulas.find(f => f.id === printPlan.formulaId);
    
    const count = printPlan.animalCount || 1;
    const feedings = printPlan.feedingsPerDay || 1;
    
    const wandaPerAnimal = printPlan.wandaPerAnimal || 0;
    const silagePerAnimal = printPlan.silagePerAnimal || 0;
    const strawPerAnimal = printPlan.strawPerAnimal || 0;
    const greenFodderName = printPlan.greenFodderName || 'Lucerne (Losin)';
    const greenFodderPerAnimal = printPlan.greenFodderPerAnimal || 0;
    
    const wandaDM = printPlan.wandaDM || 90;
    const silageDM = printPlan.silageDM || 30;
    const strawDM = printPlan.strawDM || 90;
    const greenFodderDM = printPlan.greenFodderDM || 20;

    const handleDownloadFeedPlanPdf = async () => {
      const element = document.getElementById('printable-plan');
      if (!element) return;
      
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      const originalOverflow = element.style.overflow;
      element.style.overflow = 'visible';

      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      
      element.style.overflow = originalOverflow;

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      
      const maxContentWidth = pdfWidth - (margin * 2);
      const maxContentHeight = pageHeight - (margin * 2);
      
      const imgData = canvas.toDataURL('image/png');
      let imgWidth = maxContentWidth;
      let imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      if (imgHeight > maxContentHeight) {
        const ratio = maxContentHeight / imgHeight;
        imgHeight = maxContentHeight;
        imgWidth = imgWidth * ratio;
      }
      
      const xOffset = margin + (maxContentWidth - imgWidth) / 2;
      pdf.addImage(imgData, 'PNG', xOffset, margin, imgWidth, imgHeight);
      
      pdf.save(`${printPlan.name.replace(/\s+/g, '_')}_FeedPlan.pdf`);
    };

    const content = (
      <div className="fixed inset-0 bg-black/50 flex flex-col items-center z-[9999] p-4 print-preview-overlay overflow-y-auto">
        <div className="bg-[#112240]  rounded-2xl w-full max-w-3xl print-container my-auto text-white-force dark:text-white-force">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-[#112240] rounded-t-2xl no-print text-white-force dark:text-white-force">
            <h2 className="text-2xl font-bold">Feed Plan Report</h2>
            <div className="flex gap-2">
              <button onClick={handleDownloadFeedPlanPdf} className="px-4 py-2 bg-green-600 text-white-force rounded font-bold hover:bg-green-700">Save as PDF</button>
              <button onClick={() => { setTimeout(() => window.print(), 100); }} className="px-4 py-2 bg-blue-600 text-white-force rounded font-bold hover:bg-blue-700 dark:text-white-force">Print</button>
              <button onClick={() => setShowPrintPlanModal(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded font-bold hover:bg-gray-300">Close</button>
            </div>
          </div>
          
          <div className="p-8 bg-white text-black print:bg-white print:text-black print:p-0" id="printable-plan">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-2 urdu-font">IQBAL DAIRY FARM LAYYAH</h1>
              <p>Generated on {new Date().toLocaleDateString()}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Plan Details</h3>
                <p><strong>Name:</strong> {printPlan.name}</p>
                <p><strong>Category:</strong> {printPlan.animalCategory}</p>
                <p><strong>Formula:</strong> {formula?.name || 'Unknown'}</p>
                <p><strong>Number of Animals:</strong> {count}</p>
                <p><strong>Feedings Per Day:</strong> {feedings}</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Animal Specs</h3>
                <p><strong>Body Weight:</strong> {printPlan.bodyWeight} KG</p>
                {printPlan.animalCategory.toLowerCase() === 'milking' && (
                  <>
                    <p><strong>Milk Production:</strong> {printPlan.milkProduction} Liters</p>
                    <p><strong>Milk Fat:</strong> {printPlan.milkFat}%</p>
                  </>
                )}
              </div>
            </div>

            <div className="mb-6">
              <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Dry Matter (DM) Analysis</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p>Required DM / Animal</p>
                  <p className="font-bold">
                    {(() => {
                      const cat = printPlan.animalCategory.toLowerCase();
                      const bw = printPlan.bodyWeight || 600;
                      if (cat === 'milking') {
                        const fcm = (0.4 * (printPlan.milkProduction || 30)) + (15 * ((printPlan.milkFat || 3.5) / 100) * (printPlan.milkProduction || 30));
                        return ((0.025 * bw) + (0.1 * fcm)).toFixed(2);
                      } else if (cat === 'dry' || cat === 'pregnant') return (bw * 0.02).toFixed(2);
                      else if (cat === 'heifer' || cat === 'bred' || cat === 'calf') return (bw * 0.025).toFixed(2);
                      else if (cat === 'fattening') return (bw * 0.03).toFixed(2);
                      else if (cat === 'goat') return (bw * 0.04).toFixed(2);
                      else return (bw * 0.025).toFixed(2);
                    })()} KG
                  </p>
                </div>
                <div>
                  <p>Provided DM / Animal</p>
                  <p className="font-bold">
                    {((wandaPerAnimal * (wandaDM / 100)) + (silagePerAnimal * (silageDM / 100)) + (strawPerAnimal * (strawDM / 100)) + (greenFodderPerAnimal * (greenFodderDM / 100))).toFixed(2)} KG
                  </p>
                </div>
                <div>
                  <p>Status</p>
                  {(() => {
                    const provided = (wandaPerAnimal * (wandaDM / 100)) + (silagePerAnimal * (silageDM / 100)) + (strawPerAnimal * (strawDM / 100)) + (greenFodderPerAnimal * (greenFodderDM / 100));
                    let required = 0;
                    const cat = printPlan.animalCategory.toLowerCase();
                    const bw = printPlan.bodyWeight || 600;
                    if (cat === 'milking') {
                      const fcm = (0.4 * (printPlan.milkProduction || 30)) + (15 * ((printPlan.milkFat || 3.5) / 100) * (printPlan.milkProduction || 30));
                      required = (0.025 * bw) + (0.1 * fcm);
                    } else if (cat === 'dry' || cat === 'pregnant') required = bw * 0.02;
                    else if (cat === 'heifer' || cat === 'bred' || cat === 'calf') required = bw * 0.025;
                    else if (cat === 'fattening') required = bw * 0.03;
                    else if (cat === 'goat') required = bw * 0.04;
                    else required = bw * 0.025;

                    if (provided >= required * 0.95 && provided <= required * 1.05) {
                      return <p className="font-bold text-green-600">✅ Complete</p>;
                    } else if (provided < required * 0.95) {
                      return <p className="font-bold text-red-600">⚠️ Deficient</p>;
                    } else {
                      return <p className="font-bold text-amber-600">⚠️ Excess</p>;
                    }
                  })()}
                </div>
              </div>
            </div>

            <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Daily Feed Requirements (As Fed)</h3>
            <table className="w-full text-left text-sm mb-6 border print-table border-collapse">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-2 border border-gray-300 font-bold">Feed Type</th>
                  <th className="p-2 border border-gray-300 font-bold">Per Animal / Day</th>
                  <th className="p-2 border border-gray-300 font-bold">Total ({count} Animals) / Day</th>
                  <th className="p-2 border border-gray-300 font-bold">Per Feeding ({feedings}x/Day) / Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border border-gray-300 font-bold urdu-font text-xl">ونڈا</td>
                  <td className="p-2 border border-gray-300">{wandaPerAnimal.toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300 font-bold text-blue-600">{(wandaPerAnimal * count).toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300">{((wandaPerAnimal * count) / feedings).toFixed(2)} KG</td>
                </tr>
                <tr>
                  <td className="p-2 border border-gray-300 font-bold urdu-font text-xl">سائیلج</td>
                  <td className="p-2 border border-gray-300">{silagePerAnimal.toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300 font-bold text-green-600">{(silagePerAnimal * count).toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300">{((silagePerAnimal * count) / feedings).toFixed(2)} KG</td>
                </tr>
                <tr>
                  <td className="p-2 border border-gray-300 font-bold urdu-font text-xl">گندم کی توڑی</td>
                  <td className="p-2 border border-gray-300">{strawPerAnimal.toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300 font-bold text-amber-600">{(strawPerAnimal * count).toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300">{((strawPerAnimal * count) / feedings).toFixed(2)} KG</td>
                </tr>
                {greenFodderPerAnimal > 0 && (
                  <tr>
                    <td className="p-2 border border-gray-300 font-bold urdu-font text-xl">
                      {greenFodderName.includes('Lucerne') || greenFodderName.includes('Losin') ? 'سبز چارہ (لوسن)' : 
                       greenFodderName.includes('Maize') ? 'سبز چارہ (مکئی)' : 
                       greenFodderName.includes('Bajra') ? 'سبز چارہ (باجرہ)' : 
                       greenFodderName.includes('Jodal') ? 'سبز چارہ (جوار)' : 
                       `سبز چارہ (${greenFodderName})`}
                    </td>
                    <td className="p-2 border border-gray-300">{greenFodderPerAnimal.toFixed(2)} KG</td>
                    <td className="p-2 border border-gray-300 font-bold text-green-700">{(greenFodderPerAnimal * count).toFixed(2)} KG</td>
                    <td className="p-2 border border-gray-300">{((greenFodderPerAnimal * count) / feedings).toFixed(2)} KG</td>
                  </tr>
                )}
                <tr className="bg-gray-100 font-bold">
                  <td className="p-2 border border-gray-300 urdu-font text-xl">ٹوٹل خوراک</td>
                  <td className="p-2 border border-gray-300">{(wandaPerAnimal + silagePerAnimal + strawPerAnimal + greenFodderPerAnimal).toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300">{((wandaPerAnimal + silagePerAnimal + strawPerAnimal + greenFodderPerAnimal) * count).toFixed(2)} KG</td>
                  <td className="p-2 border border-gray-300">{(((wandaPerAnimal + silagePerAnimal + strawPerAnimal + greenFodderPerAnimal) * count) / feedings).toFixed(2)} KG</td>
                </tr>
              </tbody>
            </table>

            {printPlan.notes && (
              <div className="mt-6 p-4 bg-[#0a192f] rounded-lg border border-gray-300 break-inside-avoid">
                <h4 className="font-bold mb-2">Notes:</h4>
                <p>{printPlan.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
    return createPortal(content, document.body);
  };

  const renderPrintModal = () => {
    if (!printFormula) return null;
    const totalQty = calculateTotalQuantity(printFormula.ingredients) || 1;
    const totalCost = calculateTotalCost(printFormula.ingredients) + (printFormula.laborCost || 0);
    const costPerKg = totalCost / totalQty;
    const nutrition = calculateNutrition(printFormula.ingredients);

    const handleDownloadPdf = async () => {
      const page1 = document.getElementById('printable-page-1');
      const page2 = document.getElementById('printable-page-2');
      if (!page1 || !page2) return;
      
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      const originalOverflow1 = page1.style.overflow;
      const originalOverflow2 = page2.style.overflow;
      page1.style.overflow = 'visible';
      page2.style.overflow = 'visible';

      const canvas1 = await html2canvas(page1, { scale: 2, useCORS: true });
      const canvas2 = await html2canvas(page2, { scale: 2, useCORS: true });
      
      page1.style.overflow = originalOverflow1;
      page2.style.overflow = originalOverflow2;

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      
      const maxContentWidth = pdfWidth - (margin * 2);
      const maxContentHeight = pageHeight - (margin * 2);
      
      const addFittedImage = (canvas: HTMLCanvasElement) => {
        const imgData = canvas.toDataURL('image/png');
        let imgWidth = maxContentWidth;
        let imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        if (imgHeight > maxContentHeight) {
          const ratio = maxContentHeight / imgHeight;
          imgHeight = maxContentHeight;
          imgWidth = imgWidth * ratio;
        }
        
        const xOffset = margin + (maxContentWidth - imgWidth) / 2;
        pdf.addImage(imgData, 'PNG', xOffset, margin, imgWidth, imgHeight);
      };
      
      // Add Page 1
      addFittedImage(canvas1);
      
      // Add Page 2
      pdf.addPage();
      addFittedImage(canvas2);
      
      pdf.save(`${printFormula.name.replace(/\s+/g, '_')}_Formula.pdf`);
    };

    const content = (
      <div className="fixed inset-0 bg-black/50 flex flex-col items-center z-[9999] p-4 print-preview-overlay overflow-y-auto">
        <div className="bg-[#112240]  rounded-2xl p-6 max-w-4xl w-full print-container my-auto text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6 border-b pb-4 no-print border-gray-200">
            <h2 className="text-2xl font-bold">Print Formula: {printFormula.name}</h2>
            <div className="flex gap-2">
              <button onClick={handleDownloadPdf} className="px-4 py-2 bg-green-600 text-white-force rounded font-bold hover:bg-green-700">Save as PDF</button>
              <button onClick={() => { setTimeout(() => window.print(), 100); }} className="px-4 py-2 bg-blue-600 text-white-force rounded font-bold hover:bg-blue-700 dark:text-white-force">Print</button>
              <button onClick={() => setShowPrintModal(false)} className="px-4 py-2 bg-gray-300 text-white-force rounded hover:bg-gray-400">Close</button>
            </div>
          </div>
          
          <div id="printable-formula-content" className="p-4 bg-white text-black print:bg-white print:text-black print:p-0">
            <div id="printable-page-1">
              <div className="text-center mb-6">
                <h1 className="text-3xl font-bold mb-2">Formula: {printFormula.name}</h1>
                <p>Generated on {new Date().toLocaleDateString()}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 break-inside-avoid">
                <div className="p-4 border border-gray-300 rounded-lg">
                  <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Formula Details</h3>
                  <p><strong>Category:</strong> {printFormula.animalCategory}</p>
                  <p><strong>Base Unit:</strong> {(calculateTotalQuantity(printFormula.ingredients) || 1).toFixed(2)} KG</p>
                  <p><strong>Total Cost:</strong> PKR {totalCost.toFixed(2)}</p>
                  <p><strong>Cost per KG:</strong> PKR {costPerKg.toFixed(2)}</p>
                  <p><strong>40 KG Bag Cost:</strong> PKR {(costPerKg * 40).toFixed(2)}</p>
                </div>
                <div className="p-4 border border-gray-300 rounded-lg">
                  <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Nutrition Profile</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p><strong>CP:</strong> {nutrition.cp.toFixed(2)}%</p>
                    <p><strong>TDN:</strong> {nutrition.tdn.toFixed(2)}%</p>
                    <p><strong>ME:</strong> {nutrition.me.toFixed(2)} Mcal/kg</p>
                    <p><strong>NDF:</strong> {nutrition.ndf.toFixed(2)}%</p>
                    <p><strong>Starch:</strong> {nutrition.starch.toFixed(2)}%</p>
                    <p><strong>Ca%:</strong> {(nutrition.calcium || 0).toFixed(2)}%</p>
                    <p><strong>P%:</strong> {(nutrition.phosphorus || 0).toFixed(2)}%</p>
                    <p><strong>NEL:</strong> {nutrition.nel.toFixed(2)} Mcal/kg</p>
                    <p><strong>NEM:</strong> {nutrition.nem.toFixed(2)} Mcal/kg</p>
                    <p><strong>NEG:</strong> {nutrition.neg.toFixed(2)} Mcal/kg</p>
                  </div>
                </div>
              </div>

              <div className="break-inside-avoid mb-8">
                <h3 className="font-bold text-lg mb-2 border-b border-black pb-2 mt-8">Ingredients ({(calculateTotalQuantity(printFormula.ingredients) || 1).toFixed(2)} KG Batch)</h3>
                <table className="w-full text-left text-sm print-table border-collapse text-black">
                  <thead className="bg-gray-100 text-black">
                    <tr>
                      <th className="p-3 border border-gray-300 font-bold">Ingredient</th>
                      <th className="p-3 border border-gray-300 text-center font-bold">Quantity (KG)</th>
                      <th className="p-3 border border-gray-300 text-center font-bold">Rate (PKR)</th>
                      <th className="p-3 border border-gray-300 text-center font-bold">Cost (PKR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printFormula.ingredients.map((ing, idx) => {
                      const ingredient = ingredients.find(i => i.id === ing.ingredientId);
                      const name = ingredient?.name || 'Unknown';
                      const rate = ing.estimatedPricePerKg !== undefined ? ing.estimatedPricePerKg : (ingredient?.ratePerKg || 0);
                      return (
                        <tr key={idx}>
                          <td className="p-3 border border-gray-300">{name}</td>
                          <td className="p-3 border border-gray-300 text-center font-semibold">{ing.quantity.toFixed(2)}</td>
                          <td className="p-3 border border-gray-300 text-center">{rate.toFixed(2)}</td>
                          <td className="p-3 border border-gray-300 text-center font-semibold">{(ing.quantity * rate).toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div id="printable-page-2" className="print:break-before-page break-inside-avoid" style={{ pageBreakBefore: 'always', breakBefore: 'page' }}>
              <div className="text-center mb-6 print:mt-10">
                <h1 className="text-3xl font-bold mb-2">Formula: {printFormula.name}</h1>
                <p>Generated on {new Date().toLocaleDateString()}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 break-inside-avoid">
                <div className="p-4 border border-gray-300 rounded-lg h-fit">
                  <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Formula Details</h3>
                  <p><strong>Milking Category:</strong> {printFormula.animalCategory}</p>
                  <p><strong>Base Unit:</strong> {(calculateTotalQuantity(printFormula.ingredients) || 1).toFixed(2)} KG</p>
                </div>
                <div className="p-4 border border-gray-300 rounded-lg h-fit">
                  <h3 className="font-bold text-lg mb-2 border-b border-black pb-2">Nutrition Profile</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p><strong>CP:</strong> {nutrition.cp.toFixed(2)}%</p>
                    <p><strong>TDN:</strong> {nutrition.tdn.toFixed(2)}%</p>
                    <p><strong>ME:</strong> {nutrition.me.toFixed(2)} Mcal/kg</p>
                    <p><strong>NDF:</strong> {nutrition.ndf.toFixed(2)}%</p>
                    <p><strong>Starch:</strong> {nutrition.starch.toFixed(2)}%</p>
                    <p><strong>Ca%:</strong> {(nutrition.calcium || 0).toFixed(2)}%</p>
                    <p><strong>P%:</strong> {(nutrition.phosphorus || 0).toFixed(2)}%</p>
                    <p><strong>NEL:</strong> {nutrition.nel.toFixed(2)} Mcal/kg</p>
                    <p><strong>NEM:</strong> {nutrition.nem.toFixed(2)} Mcal/kg</p>
                    <p><strong>NEG:</strong> {nutrition.neg.toFixed(2)} Mcal/kg</p>
                  </div>
                </div>
              </div>

              {(() => {
                const isSmallBatchCategory = ['Goats/Sheep', 'Calf Starter', 'Close Up'].includes(printFormula.animalCategory);
                const batchSizes = isSmallBatchCategory ? [50, 100, 150, 200] : [100, 150, 200, 300];
                
                return (
                  <table className="w-full text-left text-sm print-table border-collapse text-black mt-4">
                    <thead className="bg-gray-100 text-black">
                      <tr>
                        <th className="p-3 border border-gray-300 font-bold">Ingredient (Edit in Urdu)</th>
                        {batchSizes.map(size => (
                          <th key={size} className={`p-3 border border-gray-300 ${size === 200 ? 'font-extrabold text-base print:text-[11pt]' : 'font-bold'} text-center`}>{size} KG</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {printFormula.ingredients.map((ing, idx) => {
                        const ingredient = ingredients.find(i => i.id === ing.ingredientId);
                        const name = ingredient?.name || 'Unknown';
                        return (
                          <tr key={idx}>
                            <td className="p-1 border border-gray-300">
                              <input
                                type="text"
                                placeholder={name}
                                value={printUrduNames[ing.ingredientId] !== undefined ? printUrduNames[ing.ingredientId] : name}
                                onChange={(e) => setPrintUrduNames(prev => ({ ...prev, [ing.ingredientId]: e.target.value }))}
                                className="w-full bg-transparent border-none focus:outline-none urdu-font text-[16pt] text-right text-black print:text-black"
                                dir="rtl"
                              />
                            </td>
                            {batchSizes.map(size => (
                              <td key={size} className={`p-3 border border-gray-300 text-center ${size === 200 ? 'font-bold text-base print:text-[11pt]' : ''}`}>
                                {((ing.quantity / totalQty) * size).toFixed(2)}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                      <tr className="bg-gray-200">
                        <td className="p-3 border border-gray-300 font-bold text-right" colSpan={1}>Total Weight (KG)</td>
                        {batchSizes.map(size => (
                          <td key={size} className={`p-3 border border-gray-300 ${size === 200 ? 'font-extrabold text-base print:text-[11pt]' : 'font-bold'} text-center`}>
                            {size.toFixed(2)}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    );
    return createPortal(content, document.body);
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6 bg-[#3e2723] p-4 rounded-xl shadow-sm text-white-force">
        <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
          <span className="text-3xl">🧪</span> <span>Wanda Formulas</span>
        </h2>
      </div>

      <div className="flex overflow-x-auto gap-2 mb-6 p-2 bg-[#4e342e] rounded-xl">
        <button onClick={() => setActiveTab('builder')} className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-colors ${activeTab === 'builder' ? 'bg-[#3e2723] text-white-force shadow-inner' : 'bg-transparent text-[#d7ccc8] hover:bg-[#5d4037] hover:text-white-force'}`}>Formula Builder</button>
        <button onClick={() => setActiveTab('nutrition')} className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-colors ${activeTab === 'nutrition' ? 'bg-[#3e2723] text-white-force shadow-inner' : 'bg-transparent text-[#d7ccc8] hover:bg-[#5d4037] hover:text-white-force'}`}>Nutrition DB</button>
        <button onClick={() => setActiveTab('plans')} className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-colors ${activeTab === 'plans' ? 'bg-[#3e2723] text-white-force shadow-inner' : 'bg-transparent text-[#d7ccc8] hover:bg-[#5d4037] hover:text-white-force'}`}>Feed Plans</button>
        <button onClick={() => setActiveTab('dmi')} className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-colors ${activeTab === 'dmi' ? 'bg-[#3e2723] text-white-force shadow-inner' : 'bg-transparent text-[#d7ccc8] hover:bg-[#5d4037] hover:text-white-force'}`}>DMI Calculator</button>
        <button onClick={() => setActiveTab('calf')} className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-colors ${activeTab === 'calf' ? 'bg-[#3e2723] text-white-force shadow-inner' : 'bg-transparent text-[#d7ccc8] hover:bg-[#5d4037] hover:text-white-force'}`}>Calf Milk Plan</button>
      </div>

      {activeTab === 'builder' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#112240] text-white-force p-6 rounded-2xl shadow-sm border border-blue-900 dark:border-blue-800 dark:text-white-force">
              <h3 className="text-lg font-bold mb-4">{editingFormulaId ? 'Edit Formula' : 'Create New Formula'}</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-bold mb-1">Formula Name</label>
                  <input type="text" value={formulaName} onChange={e => setFormulaName(e.target.value)} className="w-full p-2 border rounded-lg  " placeholder="e.g., High Yield Milking" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Animal Category</label>
                  <select value={formulaCategory} onChange={e => setFormulaCategory(e.target.value)} className="w-full p-2 border rounded-lg  ">
                    {animalCategories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold">Ingredients</label>
                  <button onClick={handleAddIngredient} className="text-sm bg-blue-100 text-white-force px-2 py-1 rounded font-bold dark:text-white-force">+ Add Ingredient</button>
                </div>
                
                {formulaIngredients.map((ing, idx) => (
                  <div key={idx} className="flex gap-2 mb-2 items-center">
                    <select 
                      value={ing.ingredientId}
                      onChange={e => {
                        const newIngs = [...formulaIngredients];
                        newIngs[idx].ingredientId = e.target.value;
                        newIngs[idx].estimatedPricePerKg = undefined;
                        setFormulaIngredients(newIngs);
                      }}
                      className="flex-1 p-2 border rounded-lg   text-white-force "
                    >
                      {ingredients.map(i => <option key={i.id} value={i.id}>{i.name} (PKR {i.ratePerKg}/kg)</option>)}
                    </select>
                    <input 
                      type="number" 
                      value={ing.quantity || ''}
                      onChange={e => {
                        const newIngs = [...formulaIngredients];
                        newIngs[idx].quantity = Number(e.target.value);
                        setFormulaIngredients(newIngs);
                      }}
                      className="w-24 p-2 border rounded-lg   text-white-force "
                      placeholder="KG"
                    />
                    <button onClick={() => {
                      const newIngs = [...formulaIngredients];
                      newIngs.splice(idx, 1);
                      setFormulaIngredients(newIngs);
                    }} className="text-red-500 font-bold px-2">✕</button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-bold mb-1">Labor Cost (PKR per Batch)</label>
                  <input type="number" value={laborCost || ''} onChange={e => setLaborCost(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                </div>
              </div>

              <div className="flex gap-2">
                <button onClick={handleSaveFormula} className="px-6 py-2 bg-green-600 text-white-force rounded-lg font-bold hover:bg-green-700">Save Formula</button>
                <button onClick={handleCreateNewCalculation} className="px-6 py-2 bg-blue-600 text-white-force rounded-lg font-bold hover:bg-blue-700 dark:text-white-force">Create New Calculation</button>
                {editingFormulaId && <button onClick={() => { setEditingFormulaId(null); setFormulaIngredients([]); setFormulaName(''); }} className="px-6 py-2 bg-[#0a192f]0 text-white-force rounded-lg font-bold hover:bg-gray-600">Cancel</button>}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-[#112240] text-white-force p-6 rounded-2xl shadow-sm border border-blue-900 dark:border-blue-800 dark:text-white-force">
                <h3 className="text-lg font-bold mb-4">Formula Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>Total Quantity:</span> <span className="font-bold text-green-600">{calculateTotalQuantity(formulaIngredients).toFixed(2)} KG</span></div>
                  <div className="flex justify-between"><span>Ingredients Cost:</span> <span>PKR {calculateTotalCost(formulaIngredients).toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>Labor Cost:</span> <span>PKR {laborCost.toFixed(2)}</span></div>
                  <div className="flex justify-between border-t pt-2 font-bold text-lg"><span>Total Cost:</span> <span>PKR {(calculateTotalCost(formulaIngredients) + laborCost).toFixed(2)}</span></div>
                  <div className="flex justify-between text-blue-600"><span>Cost per KG:</span> <span>PKR {calculateTotalQuantity(formulaIngredients) > 0 ? ((calculateTotalCost(formulaIngredients) + laborCost) / calculateTotalQuantity(formulaIngredients)).toFixed(2) : '0.00'}</span></div>
                  <div className="flex justify-between text-amber-600"><span>40 KG Bag Cost:</span> <span>PKR {calculateTotalQuantity(formulaIngredients) > 0 ? (((calculateTotalCost(formulaIngredients) + laborCost) / calculateTotalQuantity(formulaIngredients)) * 40).toFixed(2) : '0.00'}</span></div>
                </div>
              </div>

              <div className="bg-[#112240] text-white-force p-6 rounded-2xl shadow-sm border border-blue-900 dark:border-blue-800 dark:text-white-force">
                <h3 className="text-lg font-bold mb-4">Nutrition Profile (NRC)</h3>
                {(() => {
                  const nut = calculateNutrition(formulaIngredients);
                  return (
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>CP:</span> <strong>{nut.cp.toFixed(2)}%</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>TDN:</span> <strong>{nut.tdn.toFixed(2)}%</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>ME:</span> <strong>{nut.me.toFixed(2)} Mcal</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>NDF:</span> <strong>{nut.ndf.toFixed(2)}%</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>Starch:</span> <strong>{nut.starch.toFixed(2)}%</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>Fat:</span> <strong>{nut.fat.toFixed(2)}%</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>Ca%:</span> <strong>{(nut.calcium || 0).toFixed(2)}%</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>P%:</span> <strong>{(nut.phosphorus || 0).toFixed(2)}%</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>NEL:</span> <strong>{nut.nel.toFixed(2)} Mcal</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>NEM:</span> <strong>{nut.nem.toFixed(2)} Mcal</strong></div>
                      <div className="flex justify-between bg-[#0a192f] p-1 rounded text-white-force dark:text-white-force"><span>NEG:</span> <strong>{nut.neg.toFixed(2)} Mcal</strong></div>
                    </div>
                  );
                })()}
              </div>

              <div className="bg-[#112240] text-white-force p-6 rounded-2xl shadow-sm border border-blue-900 dark:border-blue-800 dark:text-white-force">
                <h3 className="text-lg font-bold mb-4">Auto Formulation (AI)</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Animal Category</label>
                    <select value={aiAnimalCategory} onChange={e => setAiAnimalCategory(e.target.value)} className="w-full p-2 border rounded ">
                      <option value="Milking (15 Liters)">Milking (15 Liters)</option>
                      <option value="Milking (20 Liters)">Milking (20 Liters)</option>
                      <option value="Milking (25 Liters)">Milking (25 Liters)</option>
                      <option value="Milking (30 Liters)">Milking (30 Liters)</option>
                      <option value="Dry Animal">Dry Animal</option>
                      <option value="Close-up Animal">Close-up Animal</option>
                      <option value="Calf Starter">Calf Starter</option>
                      <option value="Bred / Pregnant">Bred / Pregnant</option>
                      <option value="Heifer (150 days to 9 months)">Heifer (150 days to 9 months)</option>
                      <option value="Heifer (9 to 12 months)">Heifer (9 to 12 months)</option>
                    </select>
                  </div>
                  
                  {aiAnimalCategory.includes('Milking') && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-bold mb-1">Milk Vol (L)</label>
                        <input type="number" value={aiMilkVolume} onChange={e => setAiMilkVolume(Number(e.target.value))} className="w-full p-2 border rounded " />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Milk Fat %</label>
                        <input type="number" step="0.1" value={aiMilkFat} onChange={e => setAiMilkFat(Number(e.target.value))} className="w-full p-2 border rounded " />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold mb-1">Body Wt (KG)</label>
                      <input type="number" value={aiBodyWeight} onChange={e => setAiBodyWeight(Number(e.target.value))} className="w-full p-2 border rounded " />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Target CP %</label>
                      <input type="number" value={targetCp} onChange={e => setTargetCp(Number(e.target.value))} className="w-full p-2 border rounded " />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold mb-1">Max Budget (PKR/KG)</label>
                      <input type="number" value={budgetPerKg} onChange={e => setBudgetPerKg(Number(e.target.value))} className="w-full p-2 border rounded " />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Max Starch %</label>
                      <input type="number" value={maxStarch} onChange={e => setMaxStarch(Number(e.target.value))} className="w-full p-2 border rounded " />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Optional Ingredients (Comma separated)</label>
                    <input type="text" value={optionalIngredients} onChange={e => setOptionalIngredients(e.target.value)} placeholder="e.g., Molasses, Yeast" className="w-full p-2 border rounded " />
                  </div>
                  <button onClick={handleAutoFormulate} disabled={isFormulating} className="w-full py-2 bg-blue-600 text-white-force rounded font-bold hover:bg-blue-700 disabled:opacity-50 dark:text-white-force">
                    {isFormulating ? 'Generating...' : 'Generate Optimized Formula'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#112240] text-white-force p-6 rounded-2xl shadow-sm border border-blue-900 dark:border-blue-800 dark:text-white-force">
            <h3 className="text-lg font-bold mb-4">Saved Formulas</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0a192f] text-white-force dark:text-white-force">
                  <tr>
                    <th className="p-3">Formula No</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Cost/KG</th>
                    <th className="p-3">CP %</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-gray-700">
                  {formulas.map(f => {
                    const totalQty = calculateTotalQuantity(f.ingredients) || 1;
                    const cost = (calculateTotalCost(f.ingredients) + (f.laborCost || 0)) / totalQty;
                    const cp = calculateNutrition(f.ingredients).cp;
                    return (
                      <tr key={f.id} className="hover:bg-[#0a192f] dark:hover:bg-gray-200 bg-[#112240] dark:bg-[#112240] text-white-force dark:text-white-force">
                        <td className="p-3 font-mono text-white-force dark:text-white-force">{f.formulaNumber}</td>
                        <td className="p-3 font-bold text-white-force dark:text-white-force">{f.name}</td>
                        <td className="p-3 text-white-force dark:text-white-force">{f.animalCategory}</td>
                        <td className="p-3 text-white-force dark:text-white-force">PKR {cost.toFixed(2)}</td>
                        <td className="p-3 text-white-force dark:text-white-force">{cp.toFixed(2)}%</td>
                        <td className="p-3 text-right space-x-2">
                          <button onClick={() => { setPrintFormula(f); setPrintUrduNames({}); setShowPrintModal(true); }} className="text-green-600 hover:underline">Print</button>
                          <button onClick={() => handleEditFormula(f)} className="text-blue-600 hover:underline">Edit</button>
                          <button onClick={() => setConfirmDialog({
                            message: 'Are you sure you want to delete this formula?',
                            onConfirm: () => {
                              deleteWandaFormula(f.id);
                              setConfirmDialog(null);
                            }
                          })} className="text-red-600 hover:underline">Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                  {formulas.length === 0 && (
                    <tr><td colSpan={6} className="p-4 text-center text-white-force">No formulas saved yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'nutrition' && (
        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="text-lg font-bold mb-4">Ingredient Nutrition Database (NRC)</h3>
          <p className="text-sm text-white-force mb-4">Manage nutritional values for each ingredient. These values are used to calculate the overall formula nutrition.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0a192f] ">
                <tr>
                  <th className="p-2">Ingredient</th>
                  <th className="p-2">CP %</th>
                  <th className="p-2">Starch %</th>
                  <th className="p-2">TDN %</th>
                  <th className="p-2">ME (Mcal)</th>
                  <th className="p-2">NEL (Mcal)</th>
                  <th className="p-2">NEM (Mcal)</th>
                  <th className="p-2">NEG (Mcal)</th>
                  <th className="p-2">NDF %</th>
                  <th className="p-2">Fat %</th>
                  <th className="p-2">Ca %</th>
                  <th className="p-2">P %</th>
                  <th className="p-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-gray-700">
                {ingredients.map(ing => {
                  const nut = getIngredientNutrition(ing.id);
                  return (
                    <tr key={ing.id}>
                      <td className="p-2 font-bold">{ing.name}</td>
                      <td className="p-2">{nut.cp.toFixed(1)}</td>
                      <td className="p-2">{nut.starch.toFixed(1)}</td>
                      <td className="p-2">{nut.tdn.toFixed(1)}</td>
                      <td className="p-2">{nut.me.toFixed(2)}</td>
                      <td className="p-2">{nut.nel.toFixed(2)}</td>
                      <td className="p-2">{nut.nem.toFixed(2)}</td>
                      <td className="p-2">{nut.neg.toFixed(2)}</td>
                      <td className="p-2">{nut.ndf.toFixed(1)}</td>
                      <td className="p-2">{nut.fat.toFixed(1)}</td>
                      <td className="p-2">{nut.calcium.toFixed(2)}</td>
                      <td className="p-2">{nut.phosphorus.toFixed(2)}</td>
                      <td className="p-2 text-right space-x-2">
                        <button onClick={() => setEditingNutrition({ ...nut, ingredientId: ing.id })} className="text-blue-600 hover:underline">Edit</button>
                        {nut.id && (
                          <button onClick={() => setDeletingNutritionId(nut.id!)} className="text-red-600 hover:underline">Delete</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'dmi' && (
        <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
          <h3 className="text-lg font-bold mb-4">Dry Matter Intake (DMI) Calculator</h3>
          <p className="text-sm text-white-force mb-6">Calculate required feed intake based on NRC guidelines.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Body Weight (KG)</label>
                <input type="number" value={dmiWeight} onChange={e => setDmiWeight(Number(e.target.value))} className="w-full p-2 border rounded-lg " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Milk Production (Liters)</label>
                <input type="number" value={dmiMilk} onChange={e => setDmiMilk(Number(e.target.value))} className="w-full p-2 border rounded-lg " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Milk Fat %</label>
                <input type="number" value={dmiFat} onChange={e => setDmiFat(Number(e.target.value))} className="w-full p-2 border rounded-lg " />
              </div>
              <button onClick={handleCalculateDMI} className="w-full py-2 bg-amber-900 text-white-force rounded-lg font-bold">Calculate DMI</button>
            </div>
            
            <div className="md:col-span-2 bg-[#0a192f]  p-6 rounded-xl">
              <h4 className="font-bold text-lg mb-4 text-center">Recommended Daily Intake</h4>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-[#112240]  p-4 rounded-lg shadow-sm text-white-force dark:text-white-force">
                  <p className="text-sm text-white-force">Wanda (Concentrate)</p>
                  <p className="text-2xl font-bold text-amber-900">{dmiResult ? dmiResult.wanda.toFixed(1) : '12.5'} KG</p>
                </div>
                <div className="bg-[#112240]  p-4 rounded-lg shadow-sm text-white-force dark:text-white-force">
                  <p className="text-sm text-white-force">Silage</p>
                  <p className="text-2xl font-bold text-green-600">{dmiResult ? dmiResult.silage.toFixed(1) : '25.0'} KG</p>
                </div>
                <div className="bg-[#112240]  p-4 rounded-lg shadow-sm text-white-force dark:text-white-force">
                  <p className="text-sm text-white-force">Wheat Straw</p>
                  <p className="text-2xl font-bold text-yellow-600">{dmiResult ? dmiResult.straw.toFixed(1) : '2.0'} KG</p>
                </div>
              </div>
              <p className="text-center text-sm text-white-force mt-4">Total Dry Matter Intake: ~{dmiResult ? dmiResult.total.toFixed(1) : '22.5'} KG / day</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'plans' && (
        <div className="space-y-6">
          <div className="bg-[#112240]  p-6 rounded-2xl shadow-sm border border-gray-100  text-white-force dark:text-white-force">
            <h3 className="text-lg font-bold mb-4">{editingPlanId ? 'Edit Feed Plan' : 'Create New Feed Plan'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-bold mb-1">Plan Name</label>
                <input type="text" value={planName} onChange={e => setPlanName(e.target.value)} className="w-full p-2 border rounded-lg  " placeholder="e.g., Summer High Yield" />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Animal Category</label>
                <select value={planCategory} onChange={e => setPlanCategory(e.target.value)} className="w-full p-2 border rounded-lg  ">
                  {animalCategories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Select Wanda Formula</label>
                <select value={planFormulaId} onChange={e => setPlanFormulaId(e.target.value)} className="w-full p-2 border rounded-lg  ">
                  <option value="">-- Select Formula --</option>
                  {formulas.map(f => <option key={f.id} value={f.id}>{f.name} ({f.formulaNumber})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Number of Animals</label>
                <input type="number" min="1" value={planAnimalCount} onChange={e => setPlanAnimalCount(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">Body Weight (KG)</label>
                <input type="number" value={planBodyWeight} onChange={e => setPlanBodyWeight(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
              </div>
              {planCategory.toLowerCase() === 'milking' && (
                <>
                  <div>
                    <label className="block text-sm font-bold mb-1">Milk Production (Liters)</label>
                    <input type="number" value={planMilkProduction} onChange={e => setPlanMilkProduction(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Milk Fat (%)</label>
                    <input type="number" step="0.1" value={planMilkFat} onChange={e => setPlanMilkFat(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                </>
              )}
              <div>
                <label className="block text-sm font-bold mb-1">Feedings Per Day</label>
                <select value={planFeedingsPerDay} onChange={e => setPlanFeedingsPerDay(Number(e.target.value))} className="w-full p-2 border rounded-lg  ">
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} Time{n > 1 ? 's' : ''}</option>)}
                </select>
              </div>
              
              <div className="lg:col-span-3 mt-4 border-t pt-4 ">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-bold text-md text-amber-900 dark:text-amber-500">Manual Feed Allocation (Per Animal / Day)</h4>
                  <button type="button" onClick={handleAutoCalculateFeed} className="px-4 py-1.5 bg-blue-100 text-white-force rounded-lg text-sm font-bold hover:bg-blue-200 dark:text-white-force">
                    Auto Calculate
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-bold mb-1">Wanda Quantity (KG)</label>
                    <input type="number" step="0.1" value={planWandaPerAnimal} onChange={e => setPlanWandaPerAnimal(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Silage Quantity (KG)</label>
                    <input type="number" step="0.1" value={planSilagePerAnimal} onChange={e => setPlanSilagePerAnimal(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Wheat Straw Quantity (KG)</label>
                    <input type="number" step="0.1" value={planStrawPerAnimal} onChange={e => setPlanStrawPerAnimal(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Green Fodder (KG)</label>
                    <input type="number" step="0.1" value={planGreenFodderPerAnimal} onChange={e => setPlanGreenFodderPerAnimal(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-sm font-bold mb-1">Wanda DM (%)</label>
                    <input type="number" step="1" value={planWandaDM} onChange={e => setPlanWandaDM(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Silage DM (%)</label>
                    <input type="number" step="1" value={planSilageDM} onChange={e => setPlanSilageDM(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Wheat Straw DM (%)</label>
                    <input type="number" step="1" value={planStrawDM} onChange={e => setPlanStrawDM(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Fodder Name</label>
                    <select value={planGreenFodderName} onChange={e => setPlanGreenFodderName(e.target.value)} className="w-full p-2 border rounded-lg  ">
                      <option value="Lucerne (Losin)">Lucerne (Losin)</option>
                      <option value="Maize">Maize</option>
                      <option value="Bajra">Bajra</option>
                      <option value="Jodal">Jodal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold mb-1">Green Fodder DM (%)</label>
                    <input type="number" step="1" value={planGreenFodderDM} onChange={e => setPlanGreenFodderDM(Number(e.target.value))} className="w-full p-2 border rounded-lg  " />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3 mb-4">
                <div className="bg-[#0a192f]  p-4 rounded-xl border border-gray-200 ">
                  <h4 className="font-bold text-md mb-2">Dry Matter (DM) Analysis</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-6">
                    <div>
                      <p className="text-white-force">Required DM / Animal</p>
                      <p className="font-bold text-lg">{calculateRequiredDMI().toFixed(2)} KG</p>
                    </div>
                    <div>
                      <p className="text-white-force">Provided DM / Animal</p>
                      <p className="font-bold text-lg">
                        {((planWandaPerAnimal * (planWandaDM / 100)) + (planSilagePerAnimal * (planSilageDM / 100)) + (planStrawPerAnimal * (planStrawDM / 100)) + (planGreenFodderPerAnimal * (planGreenFodderDM / 100))).toFixed(2)} KG
                      </p>
                    </div>
                    <div>
                      <p className="text-white-force">Status</p>
                      {(((planWandaPerAnimal * (planWandaDM / 100)) + (planSilagePerAnimal * (planSilageDM / 100)) + (planStrawPerAnimal * (planStrawDM / 100)) + (planGreenFodderPerAnimal * (planGreenFodderDM / 100))) >= calculateRequiredDMI() * 0.95 && ((planWandaPerAnimal * (planWandaDM / 100)) + (planSilagePerAnimal * (planSilageDM / 100)) + (planStrawPerAnimal * (planStrawDM / 100)) + (planGreenFodderPerAnimal * (planGreenFodderDM / 100))) <= calculateRequiredDMI() * 1.05) ? (
                        <p className="font-bold text-lg text-green-600">✅ Complete</p>
                      ) : (((planWandaPerAnimal * (planWandaDM / 100)) + (planSilagePerAnimal * (planSilageDM / 100)) + (planStrawPerAnimal * (planStrawDM / 100)) + (planGreenFodderPerAnimal * (planGreenFodderDM / 100))) < calculateRequiredDMI() * 0.95) ? (
                        <p className="font-bold text-lg text-red-600">⚠️ Deficient</p>
                      ) : (
                        <p className="font-bold text-lg text-amber-600">⚠️ Excess</p>
                      )}
                    </div>
                  </div>

                  <h4 className="font-bold text-md mb-2 border-t pt-4 text-white-force">Live Feed Plan Summary (As Fed)</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border border-gray-700">
                      <thead className="bg-[#0a192f] text-white-force border-b border-gray-700">
                        <tr>
                          <th className="p-2 border border-gray-700">Feed Type</th>
                          <th className="p-2 border border-gray-700">Per Animal / Day</th>
                          <th className="p-2 border border-gray-700">Total ({planAnimalCount} Animals) / Day</th>
                          <th className="p-2 border border-gray-700">Per Feeding ({planFeedingsPerDay}x/Day) / Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700 bg-[#112240] text-white-force">
                        <tr>
                          <td className="p-2 border border-gray-700 font-bold">Wanda</td>
                          <td className="p-2 border border-gray-700">{planWandaPerAnimal.toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700 font-bold text-blue-400">{(planWandaPerAnimal * planAnimalCount).toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700">{((planWandaPerAnimal * planAnimalCount) / planFeedingsPerDay).toFixed(2)} KG</td>
                        </tr>
                        <tr>
                          <td className="p-2 border border-gray-700 font-bold">Silage</td>
                          <td className="p-2 border border-gray-700">{planSilagePerAnimal.toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700 font-bold text-green-400">{(planSilagePerAnimal * planAnimalCount).toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700">{((planSilagePerAnimal * planAnimalCount) / planFeedingsPerDay).toFixed(2)} KG</td>
                        </tr>
                        <tr>
                          <td className="p-2 border border-gray-700 font-bold">Wheat Straw</td>
                          <td className="p-2 border border-gray-700">{planStrawPerAnimal.toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700 font-bold text-amber-400">{(planStrawPerAnimal * planAnimalCount).toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700">{((planStrawPerAnimal * planAnimalCount) / planFeedingsPerDay).toFixed(2)} KG</td>
                        </tr>
                        {planGreenFodderPerAnimal > 0 && (
                          <tr>
                            <td className="p-2 border border-gray-700 font-bold">Green Fodder ({planGreenFodderName})</td>
                            <td className="p-2 border border-gray-700">{planGreenFodderPerAnimal.toFixed(2)} KG</td>
                            <td className="p-2 border border-gray-700 font-bold text-green-500">{(planGreenFodderPerAnimal * planAnimalCount).toFixed(2)} KG</td>
                            <td className="p-2 border border-gray-700">{((planGreenFodderPerAnimal * planAnimalCount) / planFeedingsPerDay).toFixed(2)} KG</td>
                          </tr>
                        )}
                        <tr className="bg-[#0a192f] font-bold text-white-force">
                          <td className="p-2 border border-gray-700">Total Feed</td>
                          <td className="p-2 border border-gray-700">{(planWandaPerAnimal + planSilagePerAnimal + planStrawPerAnimal + planGreenFodderPerAnimal).toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700">{((planWandaPerAnimal + planSilagePerAnimal + planStrawPerAnimal + planGreenFodderPerAnimal) * planAnimalCount).toFixed(2)} KG</td>
                          <td className="p-2 border border-gray-700">{(((planWandaPerAnimal + planSilagePerAnimal + planStrawPerAnimal + planGreenFodderPerAnimal) * planAnimalCount) / planFeedingsPerDay).toFixed(2)} KG</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3">
                <label className="block text-sm font-bold mb-1">Notes (Optional)</label>
                <input type="text" value={planNotes} onChange={e => setPlanNotes(e.target.value)} className="w-full p-2 border rounded-lg  " />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleSaveFeedPlan} className="px-6 py-2 bg-green-600 text-white-force rounded-lg font-bold hover:bg-green-700">Save Feed Plan</button>
              {editingPlanId && <button onClick={() => { setEditingPlanId(null); setPlanName(''); setPlanFormulaId(''); setPlanNotes(''); setPlanWandaPerAnimal(0); setPlanSilagePerAnimal(0); setPlanStrawPerAnimal(0); }} className="px-6 py-2 bg-[#0a192f]0 text-white-force rounded-lg font-bold hover:bg-gray-600">Cancel</button>}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-black">
            <h3 className="text-lg font-bold mb-4">Saved Feed Plans</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-black">
                  <tr>
                    <th className="p-3 font-bold">Plan/Category</th>
                    <th className="p-3 text-center font-bold">Animals (Qty)</th>
                    <th className="p-3 text-center font-bold">Wanda Group Total (D/W/M)</th>
                    <th className="p-3 text-center font-bold">Silage Group Total (D/W/M)</th>
                    <th className="p-3 text-center font-bold">Straw Group Total (D/W/M)</th>
                    <th className="p-3 text-center font-bold">GF Group Total (D/W/M)</th>
                    <th className="p-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(() => {
                    let grandAnimals = 0;
                    let grandWandaD = 0, grandSilageD = 0, grandStrawD = 0, grandGfD = 0;

                    const rows = (state.wandaFeedPlans || []).map(plan => {
                      const count = plan.animalCount || 0;
                      
                      const wpA = plan.wandaPerAnimal || 0;
                      const silA = plan.silagePerAnimal || 0;
                      const strA = plan.strawPerAnimal || 0;
                      const gfA = plan.greenFodderPerAnimal || 0;

                      const wpG = wpA * count;
                      const silG = silA * count;
                      const strG = strA * count;
                      const gfG = gfA * count;

                      grandAnimals += count;
                      grandWandaD += wpG;
                      grandSilageD += silG;
                      grandStrawD += strG;
                      grandGfD += gfG;

                      const renderBreakdown = (daily: number, colorStart: string = 'gray') => (
                        <div className="flex flex-col gap-1 text-[11px]">
                          <div className={`bg-${colorStart}-100 p-1 rounded font-bold text-black`}>
                            D: {daily.toFixed(1)} KG
                          </div>
                          <div className={`bg-${colorStart}-200 p-1 rounded font-medium text-black`}>
                            W: {(daily * 7).toFixed(1)} KG
                          </div>
                          <div className={`bg-${colorStart}-300 p-1 rounded font-medium text-black`}>
                            M: {(daily * 30).toFixed(1)} KG
                          </div>
                        </div>
                      );

                      return (
                        <tr key={plan.id} className="hover:bg-gray-50 text-black">
                          <td className="p-3 align-top text-black">
                            <div className="font-bold text-black">{plan.name}</div>
                            <div className="text-xs text-gray-800">{plan.animalCategory}</div>
                            <div className="text-xs text-blue-800">{plan.date}</div>
                            <div className="text-[10px] text-gray-900 mt-2">
                              Per Animal: W:{wpA} S:{silA} St:{strA} GF:{gfA}
                            </div>
                          </td>
                          <td className="p-3 text-center align-top text-black">
                            <span className="text-lg font-bold bg-blue-50 text-black px-3 py-1 rounded-lg border border-blue-200">{count}</span>
                          </td>
                          <td className="p-3 text-center align-top text-black">{renderBreakdown(wpG, 'amber')}</td>
                          <td className="p-3 text-center align-top text-black">{renderBreakdown(silG, 'emerald')}</td>
                          <td className="p-3 text-center align-top text-black">{renderBreakdown(strG, 'blue')}</td>
                          <td className="p-3 text-center align-top text-black">{renderBreakdown(gfG, 'green')}</td>
                          <td className="p-3 text-right space-x-2 align-top text-black">
                            <button onClick={() => { setPrintPlan(plan); setShowPrintPlanModal(true); }} className="text-blue-600 hover:underline">Print</button>
                            <button onClick={() => handleEditFeedPlan(plan)} className="text-blue-600 hover:underline">Edit</button>
                            <button onClick={() => setConfirmDialog({
                              message: 'Are you sure you want to delete this feed plan?',
                              onConfirm: () => {
                                deleteWandaFeedPlan(plan.id);
                                setConfirmDialog(null);
                              }
                            })} className="text-red-600 hover:underline">Delete</button>
                          </td>
                        </tr>
                      );
                    });

                    if (rows.length > 0) {
                      const renderTotalBreakdown = (daily: number) => (
                        <div className="flex flex-col gap-1 text-[11px]">
                          <div className="bg-gray-200 p-1 rounded font-black text-black">
                            D: {daily.toFixed(1)} KG
                          </div>
                          <div className="bg-gray-300 p-1 rounded font-bold text-black">
                            W: {(daily * 7).toFixed(1)} KG
                          </div>
                          <div className="bg-gray-400 p-1 rounded font-bold text-black">
                            M: {(daily * 30).toFixed(1)} KG
                          </div>
                        </div>
                      );
                      
                      rows.push(
                        <tr key="grand-totals" className="bg-gray-100 border-t-2 border-gray-300 text-black">
                          <td className="p-3 align-top font-black text-lg text-black uppercase tracking-wider">
                            Grand Total
                          </td>
                          <td className="p-3 text-center align-top">
                            <span className="text-xl font-black bg-gray-200 text-black border border-gray-300 px-4 py-2 rounded-lg shadow-sm">{grandAnimals}</span>
                          </td>
                          <td className="p-3 text-center align-top">{renderTotalBreakdown(grandWandaD)}</td>
                          <td className="p-3 text-center align-top">{renderTotalBreakdown(grandSilageD)}</td>
                          <td className="p-3 text-center align-top">{renderTotalBreakdown(grandStrawD)}</td>
                          <td className="p-3 text-center align-top">{renderTotalBreakdown(grandGfD)}</td>
                          <td className="p-3"></td>
                        </tr>
                      );
                    }

                    return rows;
                  })()}
                  {(!state.wandaFeedPlans || state.wandaFeedPlans.length === 0) && (
                    <tr><td colSpan={7} className="p-4 text-center text-black">No feed plans created yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'calf' && (
        <CalfFeedingPlanView state={state} updateState={(newState) => setState({ ...state, ...newState })} />
      )}

      {showPrintModal && renderPrintModal()}
      {showPrintPlanModal && renderPrintPlanModal()}

      {editingNutrition && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#112240]  rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-white-force dark:text-white-force">
            <div className="p-6 border-b border-gray-100  flex justify-between items-center sticky top-0 bg-[#112240]  z-10 text-white-force dark:text-white-force">
              <h2 className="text-xl font-bold">Edit Nutrition Values</h2>
              <button onClick={() => setEditingNutrition(null)} className="text-white-force hover:text-gray-700">&times;</button>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-4">
              {Object.keys(editingNutrition).filter(k => k !== 'id' && k !== 'ingredientId').map(key => (
                <div key={key}>
                  <label className="block text-sm font-bold mb-1 uppercase">{key}</label>
                  <input
                    type="number"
                    value={(editingNutrition as any)[key]}
                    onChange={e => setEditingNutrition({ ...editingNutrition, [key]: Number(e.target.value) })}
                    className="w-full p-2 border rounded-lg  "
                  />
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-gray-100  flex justify-end gap-2 sticky bottom-0 bg-[#112240]  z-10 text-white-force dark:text-white-force">
              <button onClick={() => setEditingNutrition(null)} className="px-4 py-2 border rounded-lg hover:bg-[#0a192f] dark:hover:bg-gray-700">Cancel</button>
              <button onClick={handleSaveNutrition} className="px-4 py-2 bg-blue-600 text-white-force rounded-lg hover:bg-blue-700 dark:text-white-force">Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {deletingNutritionId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#112240]  rounded-2xl shadow-xl w-full max-w-md text-white-force dark:text-white-force">
            <div className="p-6 border-b border-gray-100  flex justify-between items-center">
              <h2 className="text-xl font-bold text-red-600">Delete Nutrition Data</h2>
              <button onClick={() => setDeletingNutritionId(null)} className="text-white-force hover:text-gray-700">&times;</button>
            </div>
            <div className="p-6">
              <p className="text-gray-700 ">Are you sure you want to delete this custom nutrition data? It will revert to the default NRC values.</p>
            </div>
            <div className="p-6 border-t border-gray-100  flex justify-end gap-2">
              <button onClick={() => setDeletingNutritionId(null)} className="px-4 py-2 border rounded-lg hover:bg-[#0a192f] dark:hover:bg-gray-700">Cancel</button>
              <button onClick={() => {
                deleteIngredientNutrition(deletingNutritionId);
                setDeletingNutritionId(null);
              }} className="px-4 py-2 bg-red-600 text-white-force rounded-lg hover:bg-red-700">Delete</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmDialog}
        title="Confirm Deletion"
        message={confirmDialog?.message || ""}
        onConfirm={() => { if (confirmDialog) confirmDialog.onConfirm(); }}
        onCancel={() => setConfirmDialog(null)}
        confirmText="Delete"
      />
    </div>
  );
};
