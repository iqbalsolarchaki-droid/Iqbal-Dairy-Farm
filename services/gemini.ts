
import { GoogleGenAI } from "@google/genai";
import { AppState } from "../types";

export async function getFarmInsights(state: AppState) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const summary = `
    Farm status summary:
    - Total Animals: ${state.animals.length}
    - Recent milk production logs: ${state.milkLogs.length} entries
    - Expenses: ${state.expenses.reduce((sum, e) => sum + e.amount, 0)} total
    - Status counts: ${state.animals.reduce((acc, a) => { acc[a.status] = (acc[a.status] || 0) + 1; return acc; }, {} as Record<string, number>)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `As a dairy expert, provide 3 short bullet points of advice for this farm based on these stats: ${summary}. Keep it professional and practical. ${state.language === 'ur' ? 'Reply in Urdu.' : 'Reply in English.'}`,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Unable to load insights at this time.";
  }
}
