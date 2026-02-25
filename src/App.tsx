/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Users, 
  User, 
  Settings, 
  Play, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  RotateCcw,
  Loader2,
  Info
} from 'lucide-react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  QuizMode, 
  QuizType, 
  QuizDifficulty,
  QuizSettings, 
  Question, 
  Participant 
} from './types';
import { generateQuestions, generateSuddenDeathQuestion } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [step, setStep] = useState<'setup' | 'loading' | 'quiz' | 'results'>('setup');
  const [settings, setSettings] = useState<QuizSettings>({
    mode: QuizMode.SOLO,
    participantCount: 2,
    themes: '',
    questionCount: 5,
    type: QuizType.MCQ,
    difficulty: QuizDifficulty.MEDIUM,
  });
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Préparation du quiz...');
  const [isSuddenDeath, setIsSuddenDeath] = useState(false);
  const [tiedParticipantIds, setTiedParticipantIds] = useState<number[]>([]);

  const startQuiz = async () => {
    setStep('loading');
    setLoadingMessage('Génération des questions par l\'IA...');
    try {
      const generated = await generateQuestions(settings);
      setQuestions(generated);
      
      const initialParticipants = Array.from({ length: settings.participantCount }, (_, i) => ({
        id: i,
        name: settings.mode === QuizMode.SOLO ? `Joueur ${i + 1}` : `Équipe ${i + 1}`,
        score: 0,
      }));
      setParticipants(initialParticipants);
      
      setStep('quiz');
      setCurrentQuestionIndex(0);
      setShowAnswer(false);
    } catch (error) {
      console.error(error);
      alert('Erreur lors de la génération du quiz. Veuillez réessayer.');
      setStep('setup');
    }
  };

  const handleScoreUpdate = async (participantIds: number[]) => {
    const updatedParticipants = participants.map(p => 
      participantIds.includes(p.id) ? { ...p, score: p.score + 1 } : p
    );
    setParticipants(updatedParticipants);
    
    if (isSuddenDeath) {
      // In sudden death, we check if someone broke the tie
      const maxScore = Math.max(...updatedParticipants.map(p => p.score));
      const winners = updatedParticipants.filter(p => p.score === maxScore);
      
      if (winners.length === 1) {
        setStep('results');
      } else {
        // Still tied, generate another sudden death question
        setStep('loading');
        setLoadingMessage('Égalité ! Génération d\'une nouvelle question de mort subite...');
        try {
          const nextSd = await generateSuddenDeathQuestion(settings);
          setQuestions(prev => [...prev, nextSd]);
          setCurrentQuestionIndex(prev => prev + 1);
          setShowAnswer(false);
          setStep('quiz');
        } catch (error) {
          console.error(error);
          alert('Erreur mort subite. Fin du quiz.');
          setStep('results');
        }
      }
      return;
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setShowAnswer(false);
    } else {
      // End of regular quiz, check for ties
      const maxScore = Math.max(...updatedParticipants.map(p => p.score));
      const topScorers = updatedParticipants.filter(p => p.score === maxScore);
      
      if (topScorers.length > 1) {
        setIsSuddenDeath(true);
        setTiedParticipantIds(topScorers.map(p => p.id));
        setStep('loading');
        setLoadingMessage('ÉGALITÉ ! Préparation de la MORT SUBITE...');
        try {
          const sdQuestion = await generateSuddenDeathQuestion(settings);
          setQuestions(prev => [...prev, sdQuestion]);
          setCurrentQuestionIndex(prev => prev + 1);
          setShowAnswer(false);
          setStep('quiz');
        } catch (error) {
          console.error(error);
          setStep('results');
        }
      } else {
        setStep('results');
      }
    }
  };

  const resetQuiz = () => {
    setStep('setup');
    setQuestions([]);
    setParticipants([]);
    setIsSuddenDeath(false);
    setTiedParticipantIds([]);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center">
      <header className="w-full max-w-4xl mb-12 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <motion.div 
            whileHover={{ rotate: 15 }}
            className="bg-white/20 backdrop-blur-md p-3 rounded-2xl border border-white/30"
          >
            <Trophy className="text-yellow-300 w-8 h-8 drop-shadow-lg" />
          </motion.div>
          <div>
            <h1 className="text-3xl font-black tracking-tight font-display text-indigo-900 drop-shadow-sm">QUIZ MASTER</h1>
            <p className="text-indigo-900/40 text-xs font-bold uppercase tracking-widest">AI Powered Experience</p>
          </div>
        </div>
        {step !== 'setup' && (
          <button 
            onClick={resetQuiz}
            className="modern-btn secondary-btn text-sm px-4"
          >
            <RotateCcw className="w-4 h-4" />
            Quitter
          </button>
        )}
      </header>

      <main className="w-full max-w-4xl flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {step === 'setup' && (
            <SetupForm 
              settings={settings} 
              setSettings={setSettings} 
              onStart={startQuiz} 
            />
          )}

          {step === 'loading' && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="flex-1 flex flex-col items-center justify-center gap-8"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-purple-500 blur-3xl opacity-30 animate-pulse"></div>
                <Loader2 className="w-20 h-20 animate-spin text-white relative z-10" />
              </div>
              <p className="text-2xl font-bold font-display uppercase tracking-widest text-indigo-900 animate-pulse">{loadingMessage}</p>
            </motion.div>
          )}

          {step === 'quiz' && questions.length > 0 && (
            <QuizView 
              question={questions[currentQuestionIndex]}
              totalQuestions={questions.length}
              currentIndex={currentQuestionIndex}
              showAnswer={showAnswer}
              setShowAnswer={setShowAnswer}
              participants={participants}
              onScoreUpdate={handleScoreUpdate}
              settings={settings}
              isSuddenDeath={isSuddenDeath}
              tiedParticipantIds={tiedParticipantIds}
            />
          )}

          {step === 'results' && (
            <ResultsView 
              participants={participants} 
              onReset={resetQuiz} 
              settings={settings}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function SetupForm({ settings, setSettings, onStart }: { 
  settings: QuizSettings, 
  setSettings: React.Dispatch<React.SetStateAction<QuizSettings>>,
  onStart: () => void 
}) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -40 }}
      className="glass-card p-8 md:p-12 space-y-10"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-indigo-900/50 ml-1">Mode de jeu</label>
          <div className="flex gap-4 p-1 bg-indigo-50/50 rounded-2xl border border-indigo-100">
            <button 
              onClick={() => setSettings({ ...settings, mode: QuizMode.SOLO })}
              className={cn(
                "flex-1 modern-btn",
                settings.mode === QuizMode.SOLO ? "bg-white text-indigo-900 shadow-lg" : "text-indigo-900/60 hover:text-indigo-900"
              )}
            >
              <User className="w-4 h-4" /> Solo
            </button>
            <button 
              onClick={() => setSettings({ ...settings, mode: QuizMode.TEAM })}
              className={cn(
                "flex-1 modern-btn",
                settings.mode === QuizMode.TEAM ? "bg-white text-indigo-900 shadow-lg" : "text-indigo-900/60 hover:text-indigo-900"
              )}
            >
              <Users className="w-4 h-4" /> Équipe
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-indigo-900/50 ml-1">
            Nombre de {settings.mode === QuizMode.SOLO ? 'joueurs' : 'équipes'}
          </label>
          <input 
            type="number" 
            min="1" 
            max="20"
            value={settings.participantCount}
            onChange={(e) => setSettings({ ...settings, participantCount: parseInt(e.target.value) || 1 })}
            className="w-full pastel-input"
          />
        </div>

        <div className="space-y-4 md:col-span-2">
          <label className="block text-xs font-bold uppercase tracking-widest text-indigo-900/50 ml-1">Thèmes de prédilection</label>
          <input 
            type="text" 
            placeholder="ex: Histoire, Cinéma, Sciences..."
            value={settings.themes}
            onChange={(e) => setSettings({ ...settings, themes: e.target.value })}
            className="w-full pastel-input"
          />
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-indigo-900/50 ml-1">Niveau de difficulté</label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-indigo-50/50 rounded-2xl border border-indigo-100">
            {Object.values(QuizDifficulty).map((diff) => (
              <button
                key={diff}
                onClick={() => setSettings({ ...settings, difficulty: diff })}
                className={cn(
                  "modern-btn text-xs py-2",
                  settings.difficulty === diff ? "bg-white text-indigo-900 shadow-sm" : "text-indigo-900/60 hover:text-indigo-900"
                )}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-indigo-900/50 ml-1">Volume de questions</label>
          <select 
            value={settings.questionCount}
            onChange={(e) => setSettings({ ...settings, questionCount: parseInt(e.target.value) })}
            className="w-full pastel-input appearance-none cursor-pointer"
          >
            {[5, 10, 15, 20].map(n => <option key={n} value={n} className="bg-white">{n} questions</option>)}
          </select>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-indigo-900/50 ml-1">Format du quiz</label>
          <div className="flex gap-4 p-1 bg-indigo-50/50 rounded-2xl border border-indigo-100">
            <button 
              onClick={() => setSettings({ ...settings, type: QuizType.MCQ })}
              className={cn(
                "flex-1 modern-btn text-sm",
                settings.type === QuizType.MCQ ? "bg-white text-indigo-900 shadow-lg" : "text-indigo-900/60 hover:text-indigo-900"
              )}
            >
              QCM
            </button>
            <button 
              onClick={() => setSettings({ ...settings, type: QuizType.FREE })}
              className={cn(
                "flex-1 modern-btn text-sm",
                settings.type === QuizType.FREE ? "bg-white text-indigo-900 shadow-lg" : "text-indigo-900/60 hover:text-indigo-900"
              )}
            >
              Libre
            </button>
          </div>
        </div>
      </div>

      <motion.button 
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onStart}
        disabled={!settings.themes.trim()}
        className="w-full modern-btn primary-btn py-5 text-xl disabled:opacity-30 disabled:cursor-not-allowed"
      >
        <Play className="w-6 h-6 fill-current" />
        Lancer l'expérience
      </motion.button>
    </motion.div>
  );
}

function QuizView({ 
  question, 
  totalQuestions, 
  currentIndex, 
  showAnswer, 
  setShowAnswer,
  participants,
  onScoreUpdate,
  settings,
  isSuddenDeath,
  tiedParticipantIds
}: { 
  question: Question, 
  totalQuestions: number, 
  currentIndex: number,
  showAnswer: boolean,
  setShowAnswer: (v: boolean) => void,
  participants: Participant[],
  onScoreUpdate: (ids: number[]) => Promise<void>,
  settings: QuizSettings,
  isSuddenDeath: boolean,
  tiedParticipantIds: number[]
}) {
  const [selectedWinners, setSelectedWinners] = useState<number[]>([]);

  useEffect(() => {
    setSelectedWinners([]);
  }, [currentIndex]);

  const toggleWinner = (id: number) => {
    setSelectedWinners(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <motion.div 
      key={question.id}
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="flex-1 flex flex-col gap-8"
    >
      <div className="flex justify-between items-center px-6 py-3 glass-card rounded-2xl">
        <div className="flex items-center gap-2">
          <span className={cn("w-2 h-2 rounded-full animate-pulse", isSuddenDeath ? "bg-red-500" : "bg-green-500")}></span>
          <span className={cn("font-bold uppercase text-xs tracking-widest", isSuddenDeath ? "text-red-500" : "text-indigo-900/70")}>
            {isSuddenDeath ? "MORT SUBITE" : `Question ${currentIndex + 1} / ${totalQuestions}`}
          </span>
        </div>
        {!isSuddenDeath && (
          <span className="font-bold uppercase text-xs tracking-widest text-indigo-900/40">{totalQuestions - (currentIndex + 1)} restantes</span>
        )}
      </div>

      <div className={cn("glass-card p-10 flex-1 flex flex-col min-h-[400px]", isSuddenDeath && "border-red-500/30 shadow-red-500/10")}>
        <h2 className="text-3xl md:text-4xl font-bold font-display mb-10 leading-tight text-indigo-900">{question.text}</h2>
        
        {question.options && question.options.length > 0 && !showAnswer && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-auto">
            {question.options.map((opt, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.1 } }}
                className="bg-white/50 border border-indigo-100 p-5 rounded-2xl font-semibold text-indigo-900/90 flex items-center gap-4 shadow-sm"
              >
                <span className="flex-shrink-0 w-10 h-10 bg-indigo-500 text-white rounded-xl flex items-center justify-center text-lg font-black shadow-md shadow-indigo-500/20">
                  {String.fromCharCode(65 + i)}
                </span>
                {opt}
              </motion.div>
            ))}
          </div>
        )}

        {showAnswer && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-auto space-y-8"
          >
            <div className="bg-green-500/10 border border-green-500/20 p-8 rounded-3xl backdrop-blur-md">
              <div className="flex items-center gap-2 text-green-600 font-bold uppercase text-xs tracking-widest mb-3">
                <CheckCircle2 className="w-4 h-4" /> La Bonne Réponse
              </div>
              <p className="text-3xl font-black text-indigo-900">{question.correctAnswer}</p>
            </div>

            <div className="bg-indigo-500/5 border border-indigo-500/10 p-8 rounded-3xl backdrop-blur-md">
              <div className="flex items-center gap-2 text-indigo-600 font-bold uppercase text-xs tracking-widest mb-3">
                <Info className="w-4 h-4" /> Analyse de l'expert
              </div>
              <div className="prose prose-indigo prose-sm max-w-none text-indigo-900/80 font-medium leading-relaxed">
                <Markdown>{question.explanation}</Markdown>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div className="glass-card p-8">
        {!showAnswer ? (
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAnswer(true)}
            className="w-full modern-btn primary-btn py-5 text-lg"
          >
            Révéler la réponse <ArrowRight className="w-5 h-5" />
          </motion.button>
        ) : (
          <div className="space-y-6">
            <p className="text-center font-bold uppercase text-xs tracking-widest text-indigo-900/40">Qui a triomphé sur cette question ?</p>
            <div className="flex flex-wrap justify-center gap-3">
              {participants
                .filter(p => !isSuddenDeath || tiedParticipantIds.includes(p.id))
                .map(p => (
                <button 
                  key={p.id}
                  onClick={() => toggleWinner(p.id)}
                  className={cn(
                    "modern-btn py-2 px-6 text-sm border transition-all",
                    selectedWinners.includes(p.id) 
                      ? "bg-green-500 border-green-400 text-white shadow-lg shadow-green-500/40" 
                      : "bg-white/50 border-indigo-100 text-indigo-900/70 hover:bg-white/80"
                  )}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onScoreUpdate(selectedWinners)}
              className="w-full modern-btn primary-btn mt-6"
            >
              Passer à la suite
            </motion.button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {participants.map(p => (
          <div key={p.id} className="glass-card p-4 flex justify-between items-center border-indigo-50">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-900/40">{settings.mode === QuizMode.SOLO ? 'Joueur' : 'Équipe'}</span>
              <span className="text-sm font-bold text-indigo-900 truncate max-w-[100px]">{p.name}</span>
            </div>
            <span className="text-2xl font-black text-indigo-600 drop-shadow-sm">{p.score}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function ResultsView({ participants, onReset, settings }: { participants: Participant[], onReset: () => void, settings: QuizSettings }) {
  const sorted = [...participants].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card p-12 flex flex-col items-center text-center gap-10 overflow-hidden relative"
    >
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-400 animate-gradient-x"></div>
      
      <motion.div 
        animate={{ rotate: [0, -10, 10, -10, 0], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 4 }}
        className="bg-gradient-to-br from-yellow-300 to-orange-500 p-8 rounded-full shadow-2xl shadow-orange-500/20"
      >
        <Trophy className="w-20 h-20 text-white drop-shadow-lg" />
      </motion.div>
      
      <div>
        <h2 className="text-5xl font-black font-display text-indigo-900 uppercase mb-4 tracking-tighter">Victoire Éclatante !</h2>
        <p className="text-xl font-medium text-indigo-900/70 max-w-md mx-auto">
          {winner.score > 0 
            ? <span className="text-indigo-900 font-bold">{winner.name}</span>
            : "L'aventure s'achève ici."}
          {winner.score > 0 && ` s'impose magistralement avec ${winner.score} points !`}
        </p>
      </div>

      <div className="w-full max-w-md space-y-4">
        {sorted.map((p, i) => (
          <motion.div 
            key={p.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0, transition: { delay: i * 0.1 } }}
            className={cn(
              "glass-card p-5 flex justify-between items-center border-indigo-100",
              i === 0 ? "bg-white/40 border-indigo-200 scale-105 shadow-xl" : "bg-white/20"
            )}
          >
            <div className="flex items-center gap-4">
              <span className={cn(
                "font-black text-2xl w-10 h-10 flex items-center justify-center rounded-xl",
                i === 0 ? "bg-yellow-400 text-indigo-900 shadow-md" : "bg-indigo-50 text-indigo-300"
              )}>
                {i + 1}
              </span>
              <span className="font-bold text-indigo-900 text-lg">{p.name}</span>
            </div>
            <span className="font-black text-2xl text-indigo-900">{p.score} <span className="text-xs text-indigo-900/40 uppercase">pts</span></span>
          </motion.div>
        ))}
      </div>

      <motion.button 
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onReset}
        className="modern-btn secondary-btn w-full max-w-md py-5 text-xl"
      >
        <RotateCcw className="w-6 h-6" /> Nouvelle Session
      </motion.button>
    </motion.div>
  );
}
