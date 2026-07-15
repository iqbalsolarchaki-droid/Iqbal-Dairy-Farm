
import { GoogleGenAI, Type } from "@google/genai";
import { AppState } from "../types";

async function withRetry<T>(fn: () => Promise<T>, retries = 3, delayMs = 1000): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === retries - 1) throw error;
      console.warn(`Gemini API call failed, retrying in ${delayMs * (i + 1)}ms. Attempt ${i + 1}/${retries}`, error);
      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, delayMs * (i + 1)));
    }
  }
  throw new Error("Unreachable");
}

export async function generateAIFeedFormula(params: {
  category: string;
  targetCP: string;
  maxBudget: string;
  maxStarch: string;
  optionalIngredients: string;
}) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `
    You are an expert dairy nutritionist and feed formulator.
    Generate a highly optimized Wanda (feed) formula based on the latest NRC (National Research Council) standards for dairy cattle.
    
    Requirements:
    - Animal Category: ${params.category}
    - Target Crude Protein (CP): ${params.targetCP ? params.targetCP + '%' : 'Optimal for category'}
    - Maximum Budget (PKR per kg): ${params.maxBudget ? params.maxBudget : 'Cost-effective'}
    - Maximum Starch: ${params.maxStarch ? params.maxStarch + '%' : 'Safe limit for category'}
    - Optional/Preferred Ingredients: ${params.optionalIngredients ? params.optionalIngredients : 'Standard available ingredients'}
    
    Please provide:
    1. A detailed breakdown of ingredients (MUST BE exactly for a 100kg batch, showing kg per ingredient summing to 100).
    2. The nutritional profile of the final mix (CP, TDN, NDF, ADF, Starch, Calcium, Phosphorus, etc.).
    3. Feeding instructions (how much to feed per day based on milk yield or body weight).
    4. A brief explanation of why this formula is suitable for the selected category based on NRC guidelines.
    
    CRITICAL REQUIREMENT:
    You MUST provide the entire response in BOTH English and Urdu. Provide the English version first, followed by a clear divider, and then the complete Urdu translation.
    Format the output clearly using Markdown with headings, bullet points, and bold text for emphasis.
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: prompt,
    }));
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    throw new Error("Unable to generate formula at this time. Please check your connection or try again later.");
  }
}

export async function getFarmInsights(state: AppState) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const summary = `
    Farm status summary:
    - Total Animals: ${state.animals.length}
    - Recent milk production logs: ${state.milkLogs.length} entries
    - Expenses: ${state.expenses.reduce((sum, e) => sum + e.amount, 0)} total
    - Status counts: ${state.animals.reduce((acc, a) => { acc[a.status] = (acc[a.status] || 0) + 1; return acc; }, {} as Record<string, number>)}
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `As a dairy expert, provide 3 short bullet points of advice for this farm based on these stats: ${summary}. Keep it professional and practical. ${state.language === 'ur' ? 'Reply in Urdu.' : 'Reply in English.'}`,
      config: {
        // thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } // Removed invalid thinkingBudget
      }
    }));
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Unable to load insights at this time.";
  }
}

export async function searchBullOnline(query: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: `Use Google Search to find comprehensive, A-to-Z dairy bull information for '${query}'. It could be a NAAB code or a bull name. Look up official stud catalogs (like ABS, Semex, Alta, STgenetics, Select Sires, etc.) or CDCB data to get the most accurate and up-to-date real-world data.
      Return a highly detailed JSON object with the following structure. If you can't find exact data for a specific field after searching, provide the best known estimates or 0, but try your best to find the real data.
      {
        "bull_name": "Full registered name of the bull",
        "primary_naab": "Primary NAAB code",
        "secondary_naab": "Secondary/Alternative NAAB code if any",
        "breed": "Breed (e.g., Holstein, Jersey)",
        "company": "Company/Stud (e.g., ABS, Semex, Alta, STgenetics)",
        "history": {
          "release_year": 2020,
          "country": "USA",
          "genomic": true
        },
        "key_traits": {
          "milk": 1200,
          "fat": 45,
          "protein": 38,
          "type": 2.5,
          "udder": 2.8,
          "feet_legs": 1.9,
          "fertility": -0.5,
          "longevity": 3.2,
          "calving_ease": 2.1
        },
        "international_standard": {
          "milk": { "min": -500, "max": 2000 },
          "fat": { "min": -50, "max": 100 },
          "protein": { "min": -30, "max": 80 }
        },
        "special_features": [
          "High milk production",
          "Strong udder",
          "Good for commercial dairy"
        ],
        "indexes": { 
          "TPI / GTPI": 0, 
          "NM$ (Net Merit)": 0,
          "CM$ (Cheese Merit)": 0,
          "FM$ (Fluid Merit)": 0,
          "GM$ (Grazing Merit)": 0,
          "DWP$ (Dairy Wellness Profit)": 0
        },
        "cdcbs_summary": { 
          "Milk (lbs)": 0, 
          "Fat (lbs)": 0, 
          "Fat (%)": 0,
          "Protein (lbs)": 0,
          "Protein (%)": 0,
          "PL (Productive Life)": 0,
          "LIV (Livability)": 0,
          "DPR (Daughter Pregnancy Rate)": 0,
          "HCR (Heifer Conception Rate)": 0,
          "CCR (Cow Conception Rate)": 0,
          "SCS (Somatic Cell Score)": 0,
          "Mastitis": 0,
          "SCE (Sire Calving Ease %)": 0,
          "DCE (Daughter Calving Ease %)": 0,
          "SSB (Sire Stillbirth %)": 0,
          "DSB (Daughter Stillbirth %)": 0,
          "FS (Fertility Index)": 0,
          "Feed Saved": 0
        },
        "type_summary": { 
          "PTAT (Type)": 0, 
          "UDC (Udder Composite)": 0, 
          "FLC (Feet & Legs Composite)": 0,
          "BWC (Body Weight Composite)": 0,
          "DC (Dairy Composite)": 0
        },
        "traits": [
          { "name": "Stature", "value": 0, "min": -3, "max": 3, "status": "Tall/Short" },
          { "name": "Strength", "value": 0, "min": -3, "max": 3, "status": "Strong/Frail" },
          { "name": "Body Depth", "value": 0, "min": -3, "max": 3, "status": "Deep/Shallow" },
          { "name": "Dairy Form", "value": 0, "min": -3, "max": 3, "status": "Open/Tight" },
          { "name": "Rump Angle", "value": 0, "min": -3, "max": 3, "status": "Sloped/High" },
          { "name": "Thurl Width", "value": 0, "min": -3, "max": 3, "status": "Wide/Narrow" },
          { "name": "Rear Legs-Side View", "value": 0, "min": -3, "max": 3, "status": "Sickle/Posty" },
          { "name": "Rear Legs-Rear View", "value": 0, "min": -3, "max": 3, "status": "Straight/Hock-in" },
          { "name": "Foot Angle", "value": 0, "min": -3, "max": 3, "status": "Steep/Low" },
          { "name": "Feet & Legs Score", "value": 0, "min": -3, "max": 3, "status": "High/Low" },
          { "name": "Fore Udder Attachment", "value": 0, "min": -3, "max": 3, "status": "Strong/Loose" },
          { "name": "Rear Udder Height", "value": 0, "min": -3, "max": 3, "status": "High/Low" },
          { "name": "Rear Udder Width", "value": 0, "min": -3, "max": 3, "status": "Wide/Narrow" },
          { "name": "Udder Cleft", "value": 0, "min": -3, "max": 3, "status": "Strong/Weak" },
          { "name": "Udder Depth", "value": 0, "min": -3, "max": 3, "status": "Shallow/Deep" },
          { "name": "Front Teat Placement", "value": 0, "min": -3, "max": 3, "status": "Close/Wide" },
          { "name": "Rear Teat Placement", "value": 0, "min": -3, "max": 3, "status": "Close/Wide" },
          { "name": "Teat Length", "value": 0, "min": -3, "max": 3, "status": "Long/Short" }
        ],
        "st_traits": {
          "A2A2": "Yes/No",
          "Kappa Casein": "BB/AB/AA",
          "Beta Casein": "A1A2/A2A2"
        },
        "special_traits": {
          "Robot Ready": "Yes/No",
          "Grazing": "Yes/No",
          "Sexed Available": "Yes/No"
        },
        "price": { "normal_pkr": 0, "sexed_pkr": 0, "normal_semen_pkr": 0, "sexed_semen_pkr": 0 },
        "ai_analysis": { 
          "english": "Detailed summary of the bull's strengths, weaknesses, and ideal mating recommendations based on the search results.", 
          "urdu": "Detailed summary in Urdu." 
        }
      }`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bull_name: { type: Type.STRING },
            primary_naab: { type: Type.STRING },
            secondary_naab: { type: Type.STRING },
            breed: { type: Type.STRING },
            company: { type: Type.STRING },
            history: {
              type: Type.OBJECT,
              properties: {
                release_year: { type: Type.NUMBER },
                country: { type: Type.STRING },
                genomic: { type: Type.BOOLEAN }
              }
            },
            key_traits: {
              type: Type.OBJECT,
              properties: {
                milk: { type: Type.NUMBER },
                fat: { type: Type.NUMBER },
                protein: { type: Type.NUMBER },
                type: { type: Type.NUMBER },
                udder: { type: Type.NUMBER },
                feet_legs: { type: Type.NUMBER },
                fertility: { type: Type.NUMBER },
                longevity: { type: Type.NUMBER },
                calving_ease: { type: Type.NUMBER }
              }
            },
            international_standard: {
              type: Type.OBJECT,
              properties: {
                milk: { type: Type.OBJECT, properties: { min: { type: Type.NUMBER }, max: { type: Type.NUMBER } } },
                fat: { type: Type.OBJECT, properties: { min: { type: Type.NUMBER }, max: { type: Type.NUMBER } } },
                protein: { type: Type.OBJECT, properties: { min: { type: Type.NUMBER }, max: { type: Type.NUMBER } } }
              }
            },
            special_features: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            indexes: { type: Type.OBJECT },
            cdcbs_summary: { type: Type.OBJECT },
            type_summary: { type: Type.OBJECT },
            traits: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  value: { type: Type.NUMBER },
                  min: { type: Type.NUMBER },
                  max: { type: Type.NUMBER },
                  status: { type: Type.STRING }
                }
              } 
            },
            st_traits: { type: Type.OBJECT },
            special_traits: { type: Type.OBJECT },
            price: { 
              type: Type.OBJECT,
              properties: {
                normal_pkr: { type: Type.NUMBER },
                sexed_pkr: { type: Type.NUMBER },
                normal_semen_pkr: { type: Type.NUMBER },
                sexed_semen_pkr: { type: Type.NUMBER }
              }
            },
            ai_analysis: { 
              type: Type.OBJECT,
              properties: {
                english: { type: Type.STRING },
                urdu: { type: Type.STRING }
              }
            }
          }
        }
      }
    }));

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;
  } catch (error) {
    console.error("Gemini Online Search Error:", error);
    return null;
  }
}

export async function generateWandaFormulaAI(
  targetCp: number,
  budgetPerKg: number,
  maxStarch: number,
  optionalIngredients: string,
  availableIngredients: any[],
  animalCategory: string,
  milkVolume?: number,
  milkFat?: number,
  bodyWeight?: number
) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const ingredientsList = availableIngredients.map(i => 
    `- ${i.name} (Cost: PKR ${i.ratePerKg}/kg, CP: ${i.cp}%, Starch: ${i.starch}%)`
  ).join('\n');

  let animalDetails = `- Animal Category: ${animalCategory}\n`;
  if (milkVolume) animalDetails += `- Milk Production: ${milkVolume} Liters/day\n`;
  if (milkFat) animalDetails += `- Milk Fat: ${milkFat}%\n`;
  if (bodyWeight) animalDetails += `- Body Weight: ${bodyWeight} KG\n`;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: `You are an expert dairy nutritionist. Generate an optimized Wanda (concentrate) feed formula based on the latest NRC (National Research Council) guidelines for dairy cattle.
      
      Animal Requirements:
      ${animalDetails}
      
      Constraints:
      - Target Crude Protein (CP): ${targetCp}%
      - Maximum Budget per KG: PKR ${budgetPerKg}
      - Maximum Starch: ${maxStarch}%
      - Optional/Requested Ingredients to include if possible: ${optionalIngredients || 'None'}
      
      Here is the list of available ingredients in the user's inventory:
      ${ingredientsList}
      
      You may also suggest standard additives (like Salt, DCP, Limestone, Toxin Binder, Buffer, Yeast, Molasses, Bypass Fat, Premixes) even if they are not explicitly in the inventory list, but try to use the inventory items primarily.
      
      Return a JSON object representing the formula for a 100 KG batch.
      Ensure the total quantity is exactly 100 KG.
      Calculate the estimated total cost and cost per KG based on your suggested quantities and prices.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            formula_name: { type: Type.STRING },
            total_quantity_kg: { type: Type.NUMBER },
            estimated_cost_per_kg: { type: Type.NUMBER },
            total_cost: { type: Type.NUMBER },
            calculated_cp_percent: { type: Type.NUMBER },
            calculated_starch_percent: { type: Type.NUMBER },
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity_kg: { type: Type.NUMBER },
                  estimated_price_per_kg: { type: Type.NUMBER },
                  total_cost: { type: Type.NUMBER }
                }
              }
            },
            ai_notes: { type: Type.STRING }
          }
        }
      }
    }));

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;
  } catch (error) {
    console.error("Gemini Auto Formulation Error:", error);
    return null;
  }
}
