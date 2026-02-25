import { Type } from "@google/genai";

export enum QuizMode {
  SOLO = "SOLO",
  TEAM = "TEAM",
}

export enum QuizType {
  MCQ = "MCQ",
  FREE = "FREE",
}

export enum QuizDifficulty {
  EASY = "Facile",
  MEDIUM = "Moyen",
  HARD = "Difficile",
  GOD = "Divin",
}

export interface QuizSettings {
  mode: QuizMode;
  participantCount: number;
  themes: string;
  questionCount: number;
  type: QuizType;
  difficulty: QuizDifficulty;
}

export interface Question {
  id: string;
  text: string;
  options?: string[]; // Only for MCQ
  correctAnswer: string;
  explanation: string;
}

export interface Participant {
  id: number;
  name: string;
  score: number;
}

export const QUESTION_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      text: { type: Type.STRING, description: "The question text" },
      options: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: "Four options for multiple choice questions. Leave empty for free response."
      },
      correctAnswer: { type: Type.STRING, description: "The correct answer" },
      explanation: { type: Type.STRING, description: "A brief explanation of the answer" },
    },
    required: ["text", "correctAnswer", "explanation"],
  },
};
