import React, { useState } from 'react';
import { AppState } from '../types';
import { generateAIFeedFormula } from '../services/gemini';

interface AIFeedFormulationProps {
  state: AppState;
}

export const AIFeedFormulation: React.FC<AIFeedFormulationProps> = ({ state }) => {
  const isRTL = state.language === 'ur';

  const [category, setCategory] = useState('20_liters');
  const [targetCP, setTargetCP] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [maxStarch, setMaxStarch] = useState('');
  const [optionalIngredients, setOptionalIngredients] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categories = [
    { id: '15_liters', label: '15 Liters Milking' },
    { id: '20_liters', label: '20 Liters Milking' },
    { id: '25_liters', label: '25 Liters Milking' },
    { id: '30_liters', label: '30 Liters Milking' },
    { id: 'dry_animal', label: 'Dry Animal' },
    { id: 'close_animal', label: 'Close Animal' },
    { id: 'calf_starter', label: 'Calf Starter' },
    { id: 'bred_heifer', label: 'Bred Heifer' },
    { id: 'pregnant_heifer', label: 'Pregnant Heifer' },
    { id: '150_days_to_9_months', label: '150 Days to 9 Months Heifer' },
    { id: '9_to_12_months', label: '9 to 12 Months Heifer' },
  ];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    const selectedCategory = categories.find(c => c.id === category)?.label || category;

    try {
      const formula = await generateAIFeedFormula({
        category: selectedCategory,
        targetCP,
        maxBudget,
        maxStarch,
        optionalIngredients
      });
      setResult(formula);
    } catch (err: any) {
      console.error("Error generating formula:", err);
      setError(err.message || "Failed to generate formula. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`p-6 max-w-4xl mx-auto ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900  mb-2">
          {isRTL ? 'اے آئی ونڈا فارمولا' : 'AI Feed Formulation'}
        </h2>
        <p className="text-gray-600 ">
          {isRTL 
            ? 'جدید ترین NRC معیار کے مطابق جانوروں کی ضرورت کے لحاظ سے ونڈا تیار کریں۔' 
            : 'Generate Wanda (feed) formulas based on the latest NRC standards using AI.'}
        </p>
      </div>

      <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 mb-8 text-white-force dark:text-white-force">
        <form onSubmit={handleGenerate} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700  mb-2">
                {isRTL ? 'جانور کی قسم' : 'Animal Category'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-3 border border-gray-300  rounded-xl bg-[#0a192f]  text-gray-900  focus:ring-2 focus:ring-purple-500"
                required
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700  mb-2">
                {isRTL ? 'ٹارگٹ CP (%)' : 'Target CP (%)'}
              </label>
              <input
                type="number"
                step="0.1"
                value={targetCP}
                onChange={(e) => setTargetCP(e.target.value)}
                placeholder="e.g., 18"
                className="w-full p-3 border border-gray-300  rounded-xl bg-[#0a192f]  text-gray-900  focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700  mb-2">
                {isRTL ? 'زیادہ سے زیادہ بجٹ فی کلو (PKR)' : 'Maximum Budget per Kg (PKR)'}
              </label>
              <input
                type="number"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                placeholder="e.g., 5000"
                className="w-full p-3 border border-gray-300  rounded-xl bg-[#0a192f]  text-gray-900  focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700  mb-2">
                {isRTL ? 'زیادہ سے زیادہ سٹارچ (%)' : 'Maximum Starch (%)'}
              </label>
              <input
                type="number"
                step="0.1"
                value={maxStarch}
                onChange={(e) => setMaxStarch(e.target.value)}
                placeholder="e.g., 25"
                className="w-full p-3 border border-gray-300  rounded-xl bg-[#0a192f]  text-gray-900  focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700  mb-2">
              {isRTL ? 'اختیاری اجزاء (کوما سے الگ کریں)' : 'Optional Ingredients (comma separated)'}
            </label>
            <input
              type="text"
              value={optionalIngredients}
              onChange={(e) => setOptionalIngredients(e.target.value)}
              placeholder="e.g., Maize, Soybean Meal, Canola Meal"
              className="w-full p-3 border border-gray-300  rounded-xl bg-[#0a192f]  text-gray-900  focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white-force rounded-xl font-bold text-lg shadow-lg shadow-purple-500/30 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <span className="animate-spin text-xl">⏳</span>
                  {isRTL ? 'تیار ہو رہا ہے...' : 'Generating...'}
                </>
              ) : (
                <>
                  <span className="text-xl">🤖</span>
                  {isRTL ? 'فارمولا تیار کریں' : 'Generate Formula'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 p-4 rounded-xl mb-8">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-[#112240]  rounded-2xl shadow-sm border border-gray-100  p-6 text-white-force dark:text-white-force">
          <div className="flex justify-between items-center mb-6 border-b pb-4 ">
            <h3 className="text-2xl font-bold text-white-force">
              {isRTL ? 'تیار شدہ فارمولا' : 'Generated Formula'}
            </h3>
            <button 
              onClick={() => window.print()} 
              className="px-4 py-2 bg-gray-100  text-gray-700  rounded-lg font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              {isRTL ? 'پرنٹ کریں' : 'Print'}
            </button>
          </div>
          <div className="prose dark:prose-invert max-w-none urdu-text">
            {/* Using a simple pre tag for now, but could use a markdown renderer if the AI returns markdown */}
            <div className="whitespace-pre-wrap text-white-force leading-relaxed" dangerouslySetInnerHTML={{__html: result.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}} />
          </div>
        </div>
      )}
    </div>
  );
};
