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
} from '../utils/shapes';
import { saveExerciseSession, updateDailyStats } from '../lib/supabase';
import { Grid3X3 } from 'lucide-react';

interface MatrixQuestion {
  id: string;
  matrix: (Shape | null)[][];
  options: Shape[];
  correctIndex: number;
}

type MatrixPattern = 'rowColor' | 'rowShape' | 'columnColor' | 'columnShape' | 'diagonal';

function generateMatrixQuestion(difficulty: number): MatrixQuestion {
  const patterns: MatrixPattern[] = ['rowColor', 'rowShape', 'columnColor', 'columnShape'];
  if (difficulty >= 3) patterns.push('diagonal');

  const pattern = patterns[Math.floor(Math.random() * patterns.length)];
  const matrix: (Shape | null)[][] = [];
  const size = 3;

  const rowColors = shuffleArray([...COLORS]).slice(0, size);
  const rowShapes = shuffleArray([...SHAPE_TYPES]).slice(0, size);
  const colColors = shuffleArray([...COLORS]).slice(0, size);
  const colShapes = shuffleArray([...SHAPE_TYPES]).slice(0, size);

  for (let row = 0; row < size; row++) {
    matrix[row] = [];
    for (let col = 0; col < size; col++) {
      let shape: Shape;

      switch (pattern) {
        case 'rowColor':
          shape = createRandomShape({
            color: rowColors[row],
            type: colShapes[col],
            size: 'medium',
          });
          break;
        case 'rowShape':
          shape = createRandomShape({
            type: rowShapes[row],
            color: colColors[col],
            size: 'medium',
          });
          break;
        case 'columnColor':
          shape = createRandomShape({
            color: colColors[col],
            type: rowShapes[row],
            size: 'medium',
          });
          break;
        case 'columnShape':
          shape = createRandomShape({
            type: colShapes[col],
            color: rowColors[row],
            size: 'medium',
          });
          break;
        case 'diagonal':
          shape = createRandomShape({
            color: rowColors[(row + col) % size],
            type: colShapes[(row + col) % size],
            size: 'medium',
          });
          break;
        default:
          shape = createRandomShape({ size: 'medium' });
      }

      matrix[row][col] = shape;
    }
  }

  const correctAnswer = matrix[size - 1][size - 1]!;
  matrix[size - 1][size - 1] = null;

  const options: Shape[] = [correctAnswer];
  while (options.length < 4) {
    const wrongOption = createRandomShape({ size: 'medium' });
    const isDuplicate = options.some(
      (opt) =>
        opt.type === wrongOption.type &&
        opt.color === wrongOption.color
    );
    if (!isDuplicate) {
      options.push(wrongOption);
    }
  }

  const shuffledOptions = shuffleArray(options);
  const correctIndex = shuffledOptions.findIndex(
    (opt) =>
      opt.type === correctAnswer.type &&
      opt.color === correctAnswer.color
  );

  return {
    id: generateUniqueId(),
    matrix,
    options: shuffledOptions,
    correctIndex,
  };
}

interface MatrixExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function MatrixExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: MatrixExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<MatrixQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generateMatrixQuestion(difficulty));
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
          exercise_type: 'matrix',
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
      title="Matris Mantigi"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-cyan-50 text-cyan-700 px-4 py-2 rounded-full text-sm font-medium">
            <Grid3X3 className="w-4 h-4" />
            Satirlardaki ve sutunlardaki mantigi bul
          </div>
        </div>

        <div className="flex flex-col items-center gap-6">
          <div className="grid grid-cols-3 gap-2 bg-slate-100 p-4 rounded-xl">
            {currentQuestion.matrix.map((row, rowIndex) =>
              row.map((cell, colIndex) => (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={`
                    w-16 h-16 md:w-20 md:h-20 flex items-center justify-center rounded-lg
                    ${cell ? 'bg-white shadow-sm border border-slate-200' : 'bg-amber-50 border-2 border-dashed border-amber-400'}
                  `}
                >
                  {cell ? (
                    <ShapeRenderer shape={cell} />
                  ) : (
                    <span className="text-2xl text-amber-500 font-bold">?</span>
                  )}
                </div>
              ))
            )}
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
                      : 'border-slate-200 bg-white hover:border-cyan-400 hover:shadow-md'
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
