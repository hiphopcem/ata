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
import { RotateCw } from 'lucide-react';

interface RotationQuestion {
  id: string;
  originalShape: Shape;
  targetRotation: number;
  options: Shape[];
  correctIndex: number;
}

function generateRotationQuestion(difficulty: number): RotationQuestion {
  const rotationSteps = difficulty >= 3 ? [45, 90, 135, 180, 225, 270, 315] : [90, 180, 270];
  const targetRotation = rotationSteps[Math.floor(Math.random() * rotationSteps.length)];

  const originalShape = createRandomShape({
    rotation: 0,
    size: 'large',
    filled: true,
    type: shuffleArray(['triangle', 'star', 'heart', 'pentagon', 'hexagon'] as Shape['type'][])[0],
  });

  const correctShape: Shape = {
    ...originalShape,
    rotation: targetRotation,
  };

  const options: Shape[] = [correctShape];
  const wrongRotations = rotationSteps.filter((r) => r !== targetRotation);

  while (options.length < 4 && wrongRotations.length > 0) {
    const wrongRotation = wrongRotations.splice(
      Math.floor(Math.random() * wrongRotations.length),
      1
    )[0];
    options.push({
      ...originalShape,
      rotation: wrongRotation,
    });
  }

  while (options.length < 4) {
    options.push({
      ...originalShape,
      rotation: Math.floor(Math.random() * 8) * 45,
    });
  }

  const shuffledOptions = shuffleArray(options);
  const correctIndex = shuffledOptions.findIndex(
    (opt) => opt.rotation === targetRotation
  );

  return {
    id: generateUniqueId(),
    originalShape,
    targetRotation,
    options: shuffledOptions,
    correctIndex,
  };
}

interface RotationExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function RotationExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: RotationExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<RotationQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generateRotationQuestion(difficulty));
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
          exercise_type: 'rotation',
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

  const getRotationText = (degrees: number) => {
    if (degrees === 90) return 'Saat yonunde 90 derece';
    if (degrees === 180) return '180 derece';
    if (degrees === 270) return 'Saat yonunun tersine 90 derece';
    return `${degrees} derece`;
  };

  return (
    <ExerciseLayout
      title="Sekil Dondurme"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-rose-50 text-rose-700 px-4 py-2 rounded-full text-sm font-medium">
            <RotateCw className="w-4 h-4" />
            Bu sekil {getRotationText(currentQuestion.targetRotation)} dondurlurse nasil gorunur?
          </div>
        </div>

        <div className="flex flex-col items-center gap-6">
          <div className="bg-slate-50 rounded-xl p-8 md:p-12">
            <div className="w-24 h-24 md:w-32 md:h-32 flex items-center justify-center">
              <ShapeRenderer
                shape={{ ...currentQuestion.originalShape, size: 'large' }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-500">
            <RotateCw className="w-5 h-5" />
            <span className="font-medium">{getRotationText(currentQuestion.targetRotation)}</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-2xl">
            {currentQuestion.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswer(index)}
                disabled={selectedIndex !== null}
                className={`
                  flex items-center justify-center p-6 md:p-8 rounded-xl border-2 transition-all duration-200
                  ${
                    selectedIndex === index
                      ? index === currentQuestion.correctIndex
                        ? 'border-emerald-500 bg-emerald-50'
                        : 'border-red-500 bg-red-50'
                      : selectedIndex !== null && index === currentQuestion.correctIndex
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-white hover:border-rose-400 hover:shadow-md'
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
