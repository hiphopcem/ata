import { useState, useEffect, useCallback } from 'react';
import { GameState } from '../types';
import { ExerciseLayout } from '../components/ExerciseLayout';
import { ResultScreen } from '../components/ResultScreen';
import { shuffleArray, generateUniqueId } from '../utils/shapes';
import { saveExerciseSession, updateDailyStats } from '../lib/supabase';
import { Hash } from 'lucide-react';

interface NumberQuestion {
  id: string;
  sequence: (number | null)[];
  options: number[];
  correctIndex: number;
  missingIndex: number;
}

type SequenceType = 'add' | 'subtract' | 'multiply' | 'alternate' | 'fibonacci' | 'square';

function generateNumberQuestion(difficulty: number): NumberQuestion {
  const sequenceTypes: SequenceType[] = ['add', 'subtract'];
  if (difficulty >= 2) sequenceTypes.push('alternate', 'multiply');
  if (difficulty >= 3) sequenceTypes.push('fibonacci');
  if (difficulty >= 4) sequenceTypes.push('square');

  const sequenceType = sequenceTypes[Math.floor(Math.random() * sequenceTypes.length)];
  const sequenceLength = Math.min(5 + Math.floor(difficulty / 2), 7);
  const sequence: number[] = [];

  switch (sequenceType) {
    case 'add': {
      const start = Math.floor(Math.random() * 10) + 1;
      const step = Math.floor(Math.random() * 5) + 1;
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push(start + i * step);
      }
      break;
    }
    case 'subtract': {
      const start = Math.floor(Math.random() * 20) + 30;
      const step = Math.floor(Math.random() * 4) + 2;
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push(start - i * step);
      }
      break;
    }
    case 'multiply': {
      const start = Math.floor(Math.random() * 3) + 1;
      const multiplier = Math.floor(Math.random() * 2) + 2;
      let current = start;
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push(current);
        current *= multiplier;
      }
      break;
    }
    case 'alternate': {
      const start1 = Math.floor(Math.random() * 10) + 1;
      const start2 = Math.floor(Math.random() * 10) + 11;
      const step1 = Math.floor(Math.random() * 3) + 1;
      const step2 = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < sequenceLength; i++) {
        if (i % 2 === 0) {
          sequence.push(start1 + Math.floor(i / 2) * step1);
        } else {
          sequence.push(start2 + Math.floor(i / 2) * step2);
        }
      }
      break;
    }
    case 'fibonacci': {
      const a = Math.floor(Math.random() * 3) + 1;
      const b = Math.floor(Math.random() * 3) + 1;
      sequence.push(a, b);
      for (let i = 2; i < sequenceLength; i++) {
        sequence.push(sequence[i - 1] + sequence[i - 2]);
      }
      break;
    }
    case 'square': {
      const start = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push((start + i) * (start + i));
      }
      break;
    }
  }

  const missingIndex = Math.floor(Math.random() * (sequenceLength - 2)) + 1;
  const correctAnswer = sequence[missingIndex];

  const sequenceWithMissing: (number | null)[] = sequence.map((n, i) =>
    i === missingIndex ? null : n
  );

  const options: number[] = [correctAnswer];
  while (options.length < 4) {
    const offset = Math.floor(Math.random() * 10) - 5;
    const wrongAnswer = correctAnswer + (offset === 0 ? 1 : offset);
    if (!options.includes(wrongAnswer) && wrongAnswer > 0) {
      options.push(wrongAnswer);
    }
  }

  const shuffledOptions = shuffleArray(options);
  const correctIndex = shuffledOptions.indexOf(correctAnswer);

  return {
    id: generateUniqueId(),
    sequence: sequenceWithMissing,
    options: shuffledOptions,
    correctIndex,
    missingIndex,
  };
}

interface NumberSequenceExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function NumberSequenceExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: NumberSequenceExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<NumberQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generateNumberQuestion(difficulty));
    setSelectedIndex(null);
  }, [difficulty]);

  useEffect(() => {
    generateNewQuestion();
  }, [generateNewQuestion]);

  const handleAnswer = async (index: number) => {
    if (feedback || selectedIndex !== null) return;

    setSelectedIndex(index);
    const isCorrect = index === currentQuestion?.correctIndex;

    setFeedback(isCorrect ? 'correct' : 'incorrect');

    setTimeout(() => {
      setFeedback(null);

      const newState = {
        ...gameState,
        currentQuestion: gameState.currentQuestion + 1,
        correctAnswers: gameState.correctAnswers + (isCorrect ? 1 : 0),
      };

      if (newState.currentQuestion >= totalQuestions) {
        newState.isComplete = true;
        const timeSpent = Math.floor((Date.now() - gameState.startTime) / 1000);

        saveExerciseSession({
          exercise_type: 'number-sequence',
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
    }, 800);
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
      title="Sayi Dizisi"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-medium">
            <Hash className="w-4 h-4" />
            Eksik sayiyi bul
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 md:gap-4 mb-8 flex-wrap">
          {currentQuestion.sequence.map((num, index) => (
            <div
              key={index}
              className={`
                w-12 h-12 md:w-16 md:h-16 flex items-center justify-center rounded-lg font-bold text-lg md:text-xl
                ${
                  num === null
                    ? 'bg-amber-50 border-2 border-dashed border-amber-400 text-amber-500'
                    : 'bg-slate-100 border border-slate-200 text-slate-700'
                }
              `}
            >
              {num === null ? '?' : num}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-md mx-auto">
          {currentQuestion.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswer(index)}
              disabled={selectedIndex !== null}
              className={`
                flex items-center justify-center p-4 md:p-6 rounded-xl border-2 transition-all duration-200 text-xl font-bold
                ${
                  selectedIndex === index
                    ? index === currentQuestion.correctIndex
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-red-500 bg-red-50 text-red-700'
                    : selectedIndex !== null && index === currentQuestion.correctIndex
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:shadow-md'
                }
              `}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </ExerciseLayout>
  );
}
