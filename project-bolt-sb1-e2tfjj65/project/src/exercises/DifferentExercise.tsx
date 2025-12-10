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
import { Search } from 'lucide-react';

interface DifferentQuestion {
  id: string;
  shapes: Shape[];
  correctIndex: number;
  differenceType: string;
}

type DifferenceType = 'color' | 'shape' | 'size' | 'rotation' | 'filled';

function generateDifferentQuestion(difficulty: number): DifferentQuestion {
  const gridSize = Math.min(4 + Math.floor(difficulty / 2), 9);
  const differenceTypes: DifferenceType[] = ['color', 'shape', 'size'];

  if (difficulty >= 2) differenceTypes.push('rotation');
  if (difficulty >= 3) differenceTypes.push('filled');

  const differenceType = differenceTypes[Math.floor(Math.random() * differenceTypes.length)];
  const baseShape = createRandomShape({ filled: true, rotation: 0 });
  const shapes: Shape[] = [];

  for (let i = 0; i < gridSize; i++) {
    shapes.push({ ...baseShape });
  }

  const correctIndex = Math.floor(Math.random() * gridSize);

  switch (differenceType) {
    case 'color': {
      const availableColors = COLORS.filter((c) => c !== baseShape.color);
      shapes[correctIndex].color = availableColors[Math.floor(Math.random() * availableColors.length)];
      break;
    }
    case 'shape': {
      const availableShapes = SHAPE_TYPES.filter((s) => s !== baseShape.type);
      shapes[correctIndex].type = availableShapes[Math.floor(Math.random() * availableShapes.length)];
      break;
    }
    case 'size': {
      const availableSizes = SIZES.filter((s) => s !== baseShape.size);
      shapes[correctIndex].size = availableSizes[Math.floor(Math.random() * availableSizes.length)];
      break;
    }
    case 'rotation': {
      const rotations = [0, 45, 90, 135, 180, 225, 270, 315];
      const availableRotations = rotations.filter((r) => r !== (baseShape.rotation || 0));
      shapes[correctIndex].rotation = availableRotations[Math.floor(Math.random() * availableRotations.length)];
      break;
    }
    case 'filled': {
      shapes[correctIndex].filled = !baseShape.filled;
      break;
    }
  }

  return {
    id: generateUniqueId(),
    shapes,
    correctIndex,
    differenceType,
  };
}

interface DifferentExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function DifferentExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: DifferentExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<DifferentQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generateDifferentQuestion(difficulty));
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
          exercise_type: 'different',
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

  const gridCols = currentQuestion.shapes.length <= 4 ? 2 : currentQuestion.shapes.length <= 6 ? 3 : 3;

  return (
    <ExerciseLayout
      title="Farkli Olani Bul"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-orange-50 text-orange-700 px-4 py-2 rounded-full text-sm font-medium">
            <Search className="w-4 h-4" />
            Digerlerinden farkli olan sekli bul
          </div>
        </div>

        <div
          className={`grid gap-4 justify-center max-w-lg mx-auto`}
          style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
        >
          {currentQuestion.shapes.map((shape, index) => (
            <button
              key={index}
              onClick={() => handleAnswer(index)}
              disabled={selectedIndex !== null}
              className={`
                flex items-center justify-center p-6 md:p-8 rounded-xl border-2 transition-all duration-200 aspect-square
                ${
                  selectedIndex === index
                    ? index === currentQuestion.correctIndex
                      ? 'border-emerald-500 bg-emerald-50 scale-105'
                      : 'border-red-500 bg-red-50'
                    : selectedIndex !== null && index === currentQuestion.correctIndex
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-slate-200 bg-white hover:border-orange-400 hover:shadow-md hover:scale-105'
                }
              `}
            >
              <ShapeRenderer shape={shape} />
            </button>
          ))}
        </div>
      </div>
    </ExerciseLayout>
  );
}
