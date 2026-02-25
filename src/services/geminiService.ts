import { GoogleGenAI } from "@google/genai";
import { Question, QuizSettings, QuizType, QUESTION_SCHEMA } from "../types";

export async function generateQuestions(settings: QuizSettings): Promise<Question[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `Génère un quiz de ${settings.questionCount} questions sur les thèmes suivants : ${settings.themes}.
  Le type de quiz est : ${settings.type === QuizType.MCQ ? "Choix multiples (MCQ)" : "Réponse libre"}.
  Niveau de difficulté : ${settings.difficulty}.
  Langue : Français.
  ${settings.type === QuizType.MCQ ? "Pour chaque question MCQ, fournis exactement 4 options." : "Pour les réponses libres, fournis une réponse courte et précise."}
  Inclus une explication intéressante pour chaque réponse.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: QUESTION_SCHEMA,
    },
  });

  const rawQuestions = JSON.parse(response.text || "[]");
  return rawQuestions.map((q: any, index: number) => ({
    ...q,
    id: `q-${index}`,
  }));
}

export async function generateSuddenDeathQuestion(settings: QuizSettings): Promise<Question> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `Génère UNE SEULE question de MORT SUBITE (très discriminante) sur les thèmes suivants : ${settings.themes}.
  Le type de quiz est : ${settings.type === QuizType.MCQ ? "Choix multiples (MCQ)" : "Réponse libre"}.
  Niveau de difficulté : ${settings.difficulty} (ou plus difficile si possible).
  Langue : Français.
  ${settings.type === QuizType.MCQ ? "Fournis exactement 4 options." : "Fournis une réponse courte et précise."}
  Inclus une explication intéressante.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: QUESTION_SCHEMA.items.type,
        properties: QUESTION_SCHEMA.items.properties,
        required: QUESTION_SCHEMA.items.required,
      },
    },
  });

  const q = JSON.parse(response.text || "{}");
  return {
    ...q,
    id: `sd-${Date.now()}`,
  };
}
