import { ArrowLeft, Clock, CheckCircle, XCircle } from 'lucide-react';
import { GameState } from '../types';
import { useEffect, useState } from 'react';

interface ExerciseLayoutProps {
  title: string;
  gameState: GameState;
  onBack: () => void;
  children: React.ReactNode;
  feedback?: 'correct' | 'incorrect' | null;
}

export function ExerciseLayout({
  title,
  gameState,
  onBack,
  children,
  feedback,
}: ExerciseLayoutProps) {
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    if (gameState.isComplete) return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - gameState.startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState.startTime, gameState.isComplete]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = (gameState.currentQuestion / gameState.totalQuestions) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Geri</span>
            </button>

            <h1 className="text-xl font-bold text-slate-800">{title}</h1>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-slate-600">
                <Clock className="w-5 h-5" />
                <span className="font-mono">{formatTime(elapsedTime)}</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle className="w-5 h-5" />
                <span className="font-bold">
                  {gameState.correctAnswers}/{gameState.currentQuestion}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-sm text-slate-600 mb-2">
              <span>
                Soru {Math.min(gameState.currentQuestion + 1, gameState.totalQuestions)} / {gameState.totalQuestions}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5">
              <div
                className="bg-gradient-to-r from-cyan-500 to-teal-500 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 relative">
        {feedback && (
          <div
            className={`fixed inset-0 flex items-center justify-center z-50 pointer-events-none animate-pulse`}
          >
            <div
              className={`p-8 rounded-full ${
                feedback === 'correct' ? 'bg-emerald-500' : 'bg-red-500'
              } shadow-2xl`}
            >
              {feedback === 'correct' ? (
                <CheckCircle className="w-24 h-24 text-white" />
              ) : (
                <XCircle className="w-24 h-24 text-white" />
              )}
            </div>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
