import { useState, useEffect, useCallback } from 'react';
import { Shape, GameState } from '../types';
import { ExerciseLayout } from '../components/ExerciseLayout';
import { ResultScreen } from '../components/ResultScreen';
import {
  ShapeRenderer,
  createRandomShape,
  shuffleArray,
  generateUniqueId,
} from '../utils/shapes';
import { saveExerciseSession, updateDailyStats } from '../lib/supabase';
import { Brain, Eye } from 'lucide-react';

interface MemoryQuestion {
  id: string;
  shapesToRemember: Shape[];
  options: Shape[];
  correctIndices: number[];
}

type MemoryPhase = 'memorize' | 'answer';

function generateMemoryQuestion(difficulty: number): MemoryQuestion {
  const shapesToRememberCount = Math.min(2 + Math.floor(difficulty / 2), 5);
  const optionsCount = Math.min(4 + difficulty, 8);

  const shapesToRemember: Shape[] = [];
  for (let i = 0; i < shapesToRememberCount; i++) {
    let newShape: Shape;
    do {
      newShape = createRandomShape({ size: 'medium' });
    } while (
      shapesToRemember.some(
        (s) => s.type === newShape.type && s.color === newShape.color
      )
    );
    shapesToRemember.push(newShape);
  }

  const options: Shape[] = [...shapesToRemember];

  while (options.length < optionsCount) {
    let newShape: Shape;
    do {
      newShape = createRandomShape({ size: 'medium' });
    } while (
      options.some(
        (s) => s.type === newShape.type && s.color === newShape.color
      )
    );
    options.push(newShape);
  }

  const shuffledOptions = shuffleArray(options);

  const correctIndices = shapesToRemember.map((shape) =>
    shuffledOptions.findIndex(
      (opt) => opt.type === shape.type && opt.color === shape.color
    )
  );

  return {
    id: generateUniqueId(),
    shapesToRemember,
    options: shuffledOptions,
    correctIndices,
  };
}

interface MemoryExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function MemoryExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: MemoryExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<MemoryQuestion | null>(null);
  const [phase, setPhase] = useState<MemoryPhase>('memorize');
  const [countdown, setCountdown] = useState(3);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [showResult, setShowResult] = useState(false);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generateMemoryQuestion(difficulty));
    setSelectedIndices([]);
    setPhase('memorize');
    setCountdown(Math.min(3 + difficulty, 5));
    setShowResult(false);
  }, [difficulty]);

  useEffect(() => {
    generateNewQuestion();
  }, [generateNewQuestion]);

  useEffect(() => {
    if (phase !== 'memorize' || !currentQuestion) return;

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setPhase('answer');
    }
  }, [phase, countdown, currentQuestion]);

  const handleSelectShape = (index: number) => {
    if (phase !== 'answer' || showResult) return;

    if (selectedIndices.includes(index)) {
      setSelectedIndices(selectedIndices.filter((i) => i !== index));
    } else if (selectedIndices.length < currentQuestion!.shapesToRemember.length) {
      setSelectedIndices([...selectedIndices, index]);
    }
  };

  const handleSubmit = () => {
    if (!currentQuestion) return;

    const correctCount = selectedIndices.filter((i) =>
      currentQuestion.correctIndices.includes(i)
    ).length;

    const isAllCorrect =
      correctCount === currentQuestion.shapesToRemember.length &&
      selectedIndices.length === currentQuestion.shapesToRemember.length;

    setShowResult(true);
    setFeedback(isAllCorrect ? 'correct' : 'incorrect');

    setTimeout(() => {
      setFeedback(null);

      const newState = {
        ...gameState,
        currentQuestion: gameState.currentQuestion + 1,
        correctAnswers: gameState.correctAnswers + (isAllCorrect ? 1 : 0),
      };

      if (newState.currentQuestion >= totalQuestions) {
        newState.isComplete = true;
        const timeSpent = Math.floor((Date.now() - gameState.startTime) / 1000);

        saveExerciseSession({
          exercise_type: 'memory',
          difficulty,
          score: Math.round((newState.correctAnswers / totalQuestions) * 100),
          total_questions: totalQuestions,
          correct_answers: newState.correctAnswers,
          time_spent_seconds: timeSpent,
        });

        updateDailyStats(newState.correctAnswers, timeSpent);
      } else {
        generateNewQuestion();
      }

      setGameState(newState);
    }, 1500);
  };

  const handleRestart = () => {
    setGameState({
      currentQuestion: 0,
      totalQuestions,
      correctAnswers: 0,
      startTime: Date.now(),
      isComplete: false,
    });
    generateNewQuestion();
  };

  if (gameState.isComplete) {
    return (
      <ResultScreen
        correctAnswers={gameState.correctAnswers}
        totalQuestions={totalQuestions}
        timeSpent={Math.floor((Date.now() - gameState.startTime) / 1000)}
        onRestart={handleRestart}
        onHome={onBack}
      />
    );
  }

  if (!currentQuestion) return null;

  return (
    <ExerciseLayout
      title="Gorsel Hafiza"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        {phase === 'memorize' ? (
          <>
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-full text-sm font-medium">
                <Eye className="w-4 h-4" />
                Bu sekilleri iyi ezberle!
              </div>
              <div className="mt-4 text-4xl font-bold text-slate-700">{countdown}</div>
            </div>

            <div className="flex items-center justify-center gap-4 flex-wrap">
              {currentQuestion.shapesToRemember.map((shape, index) => (
                <div
                  key={index}
                  className="w-20 h-20 md:w-24 md:h-24 flex items-center justify-center bg-emerald-50 rounded-xl border-2 border-emerald-200 animate-pulse"
                >
                  <ShapeRenderer shape={shape} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 bg-sky-50 text-sky-700 px-4 py-2 rounded-full text-sm font-medium">
                <Brain className="w-4 h-4" />
                Ezberlediklerini sec ({selectedIndices.length}/{currentQuestion.shapesToRemember.length})
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 mb-6 max-w-lg mx-auto">
              {currentQuestion.options.map((option, index) => {
                const isSelected = selectedIndices.includes(index);
                const isCorrect = currentQuestion.correctIndices.includes(index);

                return (
                  <button
                    key={index}
                    onClick={() => handleSelectShape(index)}
                    disabled={showResult}
                    className={`
                      flex items-center justify-center p-3 md:p-4 rounded-xl border-2 transition-all duration-200 aspect-square
                      ${
                        showResult
                          ? isCorrect
                            ? 'border-emerald-500 bg-emerald-50'
                            : isSelected
                            ? 'border-red-500 bg-red-50'
                            : 'border-slate-200 bg-white'
                          : isSelected
                          ? 'border-sky-500 bg-sky-50 scale-105'
                          : 'border-slate-200 bg-white hover:border-sky-400 hover:shadow-md'
                      }
                    `}
                  >
                    <ShapeRenderer shape={option} />
                  </button>
                );
              })}
            </div>

            {!showResult && (
              <div className="text-center">
                <button
                  onClick={handleSubmit}
                  disabled={selectedIndices.length !== currentQuestion.shapesToRemember.length}
                  className={`
                    px-8 py-3 rounded-xl font-semibold transition-all duration-200
                    ${
                      selectedIndices.length === currentQuestion.shapesToRemember.length
                        ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white hover:from-sky-600 hover:to-cyan-600 shadow-lg'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }
                  `}
                >
                  Kontrol Et
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </ExerciseLayout>
  );
}
