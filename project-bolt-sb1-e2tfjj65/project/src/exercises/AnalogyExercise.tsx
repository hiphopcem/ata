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
import { ArrowRight, Equal } from 'lucide-react';

interface AnalogyQuestion {
  id: string;
  shapeA: Shape;
  shapeB: Shape;
  shapeC: Shape;
  options: Shape[];
  correctIndex: number;
  relationship: string;
}

type RelationshipType = 'color' | 'shape' | 'size' | 'filled';

function generateAnalogyQuestion(difficulty: number): AnalogyQuestion {
  const relationships: RelationshipType[] = ['color', 'shape', 'size'];
  if (difficulty >= 2) relationships.push('filled');

  const relationship = relationships[Math.floor(Math.random() * relationships.length)];

  let shapeA: Shape, shapeB: Shape, shapeC: Shape, correctAnswer: Shape;

  switch (relationship) {
    case 'color': {
      const colors = shuffleArray([...COLORS]).slice(0, 4);
      const types = shuffleArray([...SHAPE_TYPES]).slice(0, 2);
      const baseSize = shuffleArray([...SIZES])[0];

      shapeA = createRandomShape({ type: types[0], color: colors[0], size: baseSize });
      shapeB = createRandomShape({ type: types[0], color: colors[1], size: baseSize });
      shapeC = createRandomShape({ type: types[1], color: colors[0], size: baseSize });
      correctAnswer = createRandomShape({ type: types[1], color: colors[1], size: baseSize });
      break;
    }
    case 'shape': {
      const types = shuffleArray([...SHAPE_TYPES]).slice(0, 4);
      const colors = shuffleArray([...COLORS]).slice(0, 2);
      const baseSize = shuffleArray([...SIZES])[0];

      shapeA = createRandomShape({ type: types[0], color: colors[0], size: baseSize });
      shapeB = createRandomShape({ type: types[1], color: colors[0], size: baseSize });
      shapeC = createRandomShape({ type: types[0], color: colors[1], size: baseSize });
      correctAnswer = createRandomShape({ type: types[1], color: colors[1], size: baseSize });
      break;
    }
    case 'size': {
      const sizes: Shape['size'][] = ['small', 'large'];
      const type = shuffleArray([...SHAPE_TYPES])[0];
      const colors = shuffleArray([...COLORS]).slice(0, 2);

      shapeA = createRandomShape({ type, color: colors[0], size: sizes[0] });
      shapeB = createRandomShape({ type, color: colors[0], size: sizes[1] });
      shapeC = createRandomShape({ type, color: colors[1], size: sizes[0] });
      correctAnswer = createRandomShape({ type, color: colors[1], size: sizes[1] });
      break;
    }
    case 'filled': {
      const type = shuffleArray([...SHAPE_TYPES])[0];
      const colors = shuffleArray([...COLORS]).slice(0, 2);
      const baseSize = shuffleArray([...SIZES])[0];

      shapeA = createRandomShape({ type, color: colors[0], size: baseSize, filled: true });
      shapeB = createRandomShape({ type, color: colors[0], size: baseSize, filled: false });
      shapeC = createRandomShape({ type, color: colors[1], size: baseSize, filled: true });
      correctAnswer = createRandomShape({ type, color: colors[1], size: baseSize, filled: false });
      break;
    }
    default:
      shapeA = createRandomShape();
      shapeB = createRandomShape();
      shapeC = createRandomShape();
      correctAnswer = createRandomShape();
  }

  const options: Shape[] = [correctAnswer];
  while (options.length < 4) {
    const wrongOption = createRandomShape({ size: correctAnswer.size });
    const isDuplicate = options.some(
      (opt) =>
        opt.type === wrongOption.type &&
        opt.color === wrongOption.color &&
        opt.filled === wrongOption.filled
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
      opt.size === correctAnswer.size &&
      opt.filled === correctAnswer.filled
  );

  return {
    id: generateUniqueId(),
    shapeA,
    shapeB,
    shapeC,
    options: shuffledOptions,
    correctIndex,
    relationship,
  };
}

interface AnalogyExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function AnalogyExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: AnalogyExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<AnalogyQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generateAnalogyQuestion(difficulty));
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
          exercise_type: 'analogy',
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
      title="Analoji"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-2 rounded-full text-sm font-medium">
            <Equal className="w-4 h-4" />
            Iliskiyi bul: A, B'ye nasil bagliysa, C de ?'ya oyle baglidir
          </div>
        </div>

        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-2 md:gap-4 flex-wrap justify-center bg-slate-50 p-4 md:p-6 rounded-xl">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="w-16 h-16 md:w-20 md:h-20 flex items-center justify-center bg-white rounded-lg shadow-sm border border-slate-200">
                <ShapeRenderer shape={currentQuestion.shapeA} />
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400" />
              <div className="w-16 h-16 md:w-20 md:h-20 flex items-center justify-center bg-white rounded-lg shadow-sm border border-slate-200">
                <ShapeRenderer shape={currentQuestion.shapeB} />
              </div>
            </div>

            <div className="text-2xl font-bold text-slate-400">=</div>

            <div className="flex items-center gap-2 md:gap-3">
              <div className="w-16 h-16 md:w-20 md:h-20 flex items-center justify-center bg-white rounded-lg shadow-sm border border-slate-200">
                <ShapeRenderer shape={currentQuestion.shapeC} />
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400" />
              <div className="w-16 h-16 md:w-20 md:h-20 flex items-center justify-center bg-amber-50 rounded-lg border-2 border-dashed border-amber-400">
                <span className="text-2xl text-amber-500 font-bold">?</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-lg">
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
                      : 'border-slate-200 bg-white hover:border-amber-400 hover:shadow-md'
                  }
                `}
              >
                <ShapeRenderer shape={option} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </ExerciseLayout>
  );
}
