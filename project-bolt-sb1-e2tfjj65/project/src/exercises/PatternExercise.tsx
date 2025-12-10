import { useState, useEffect, useCallback } from 'react';
import { Shape, GameState } from '../types';
import { ExerciseLayout } from '../components/ExerciseLayout';
import { ResultScreen } from '../components/ResultScreen';
import {
  ShapeRenderer,
  createRandomShape,
  shuffleArray,
  generateUniqueId,
  COLORS,
  SHAPE_TYPES,
  SIZES,
} from '../utils/shapes';
import { saveExerciseSession, updateDailyStats } from '../lib/supabase';
import { HelpCircle } from 'lucide-react';

interface PatternQuestion {
  id: string;
  sequence: Shape[];
  options: Shape[];
  correctIndex: number;
}

type PatternType = 'color' | 'shape' | 'size' | 'rotation' | 'colorAndShape' | 'all';

function generatePatternQuestion(difficulty: number): PatternQuestion {
  const patternTypes: PatternType[] = ['color', 'shape', 'size'];
  if (difficulty >= 2) patternTypes.push('rotation');
  if (difficulty >= 3) patternTypes.push('colorAndShape');
  if (difficulty >= 4) patternTypes.push('all');

  const patternType = patternTypes[Math.floor(Math.random() * patternTypes.length)];
  const sequenceLength = Math.min(4 + Math.floor(difficulty / 2), 6);

  const sequence: Shape[] = [];
  let baseShape = createRandomShape();

  switch (patternType) {
    case 'color': {
      const colorPattern = shuffleArray([...COLORS]).slice(0, Math.min(2 + difficulty, 4));
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push({
          ...baseShape,
          color: colorPattern[i % colorPattern.length],
        });
      }
      break;
    }
    case 'shape': {
      const shapePattern = shuffleArray([...SHAPE_TYPES]).slice(0, Math.min(2 + difficulty, 4));
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push({
          ...baseShape,
          type: shapePattern[i % shapePattern.length],
        });
      }
      break;
    }
    case 'size': {
      const sizePattern: Shape['size'][] = ['small', 'medium', 'large'];
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push({
          ...baseShape,
          size: sizePattern[i % sizePattern.length],
        });
      }
      break;
    }
    case 'rotation': {
      const rotationPattern = [0, 45, 90, 135, 180].slice(0, Math.min(3 + difficulty, 5));
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push({
          ...baseShape,
          rotation: rotationPattern[i % rotationPattern.length],
        });
      }
      break;
    }
    case 'colorAndShape': {
      const colorPattern = shuffleArray([...COLORS]).slice(0, 2);
      const shapePattern = shuffleArray([...SHAPE_TYPES]).slice(0, 2);
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push({
          ...baseShape,
          color: colorPattern[i % colorPattern.length],
          type: shapePattern[Math.floor(i / colorPattern.length) % shapePattern.length],
        });
      }
      break;
    }
    case 'all': {
      const colorPattern = shuffleArray([...COLORS]).slice(0, 2);
      const shapePattern = shuffleArray([...SHAPE_TYPES]).slice(0, 2);
      const sizePattern: Shape['size'][] = shuffleArray([...SIZES]).slice(0, 2);
      for (let i = 0; i < sequenceLength; i++) {
        sequence.push({
          type: shapePattern[i % shapePattern.length],
          color: colorPattern[Math.floor(i / shapePattern.length) % colorPattern.length],
          size: sizePattern[Math.floor(i / (shapePattern.length * colorPattern.length)) % sizePattern.length],
          filled: true,
        });
      }
      break;
    }
  }

  const correctAnswer = { ...sequence[sequenceLength % (sequenceLength - 1) || 0] };
  if (patternType === 'color') {
    const colorPattern = shuffleArray([...COLORS]).slice(0, Math.min(2 + difficulty, 4));
    correctAnswer.color = colorPattern[sequenceLength % colorPattern.length];
  } else if (patternType === 'shape') {
    const shapePattern = shuffleArray([...SHAPE_TYPES]).slice(0, Math.min(2 + difficulty, 4));
    correctAnswer.type = shapePattern[sequenceLength % shapePattern.length];
  }

  Object.assign(correctAnswer, sequence[sequenceLength % sequence.length]);

  const options: Shape[] = [correctAnswer];
  while (options.length < 4) {
    const wrongOption = createRandomShape();
    const isDuplicate = options.some(
      (opt) =>
        opt.type === wrongOption.type &&
        opt.color === wrongOption.color &&
        opt.size === wrongOption.size
    );
    if (!isDuplicate) {
      options.push(wrongOption);
    }
  }

  const shuffledOptions = shuffleArray(options);
  const correctIndex = shuffledOptions.findIndex(
    (opt) =>
      opt.type === correctAnswer.type &&
      opt.color === correctAnswer.color &&
      opt.size === correctAnswer.size
  );

  return {
    id: generateUniqueId(),
    sequence,
    options: shuffledOptions,
    correctIndex,
  };
}

interface PatternExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function PatternExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: PatternExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<PatternQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generatePatternQuestion(difficulty));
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
          exercise_type: 'pattern',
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
      title="Oruntu Tamamlama"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-teal-50 text-teal-700 px-4 py-2 rounded-full text-sm font-medium">
            <HelpCircle className="w-4 h-4" />
            Sirayi takip et ve sonraki sekli bul
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 md:gap-4 mb-8 flex-wrap bg-slate-50 rounded-xl p-4 md:p-6">
          {currentQuestion.sequence.map((shape, index) => (
            <div
              key={index}
              className="flex items-center justify-center w-14 h-14 md:w-20 md:h-20 bg-white rounded-lg shadow-sm border border-slate-200"
            >
              <ShapeRenderer shape={shape} />
            </div>
          ))}
          <div className="flex items-center justify-center w-14 h-14 md:w-20 md:h-20 bg-amber-50 rounded-lg border-2 border-dashed border-amber-400">
            <span className="text-2xl text-amber-500 font-bold">?</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {currentQuestion.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswer(index)}
              disabled={selectedIndex !== null}
              className={`
                flex items-center justify-center p-4 md:p-6 rounded-xl border-2 transition-all duration-200
                ${
                  selectedIndex === index
                    ? index === currentQuestion.correctIndex
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-red-500 bg-red-50'
                    : selectedIndex !== null && index === currentQuestion.correctIndex
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-slate-200 bg-white hover:border-teal-400 hover:shadow-md'
                }
              `}
            >
              <ShapeRenderer shape={option} />
            </button>
          ))}
        </div>
      </div>
    </ExerciseLayout>
  );
}
