import { useState, useEffect, useCallback } from 'react';
import { GameState } from '../types';
import { ExerciseLayout } from '../components/ExerciseLayout';
import { ResultScreen } from '../components/ResultScreen';
import { shuffleArray, generateUniqueId, COLORS } from '../utils/shapes';
import { saveExerciseSession, updateDailyStats } from '../lib/supabase';
import { Puzzle } from 'lucide-react';

interface PieceQuestion {
  id: string;
  grid: (string | null)[][];
  missingRow: number;
  missingCol: number;
  options: string[][];
  correctIndex: number;
  patternType: string;
}

type PatternType = 'stripes' | 'checkerboard' | 'diagonal' | 'gradient' | 'quarters';

function generatePiecePattern(type: PatternType, row: number, col: number, gridSize: number): string {
  const colors = shuffleArray([...COLORS]).slice(0, 4);

  switch (type) {
    case 'stripes':
      return colors[row % 2];
    case 'checkerboard':
      return colors[(row + col) % 2];
    case 'diagonal':
      return colors[(row + col) % colors.length];
    case 'gradient':
      return colors[Math.floor((row + col) / 2) % colors.length];
    case 'quarters':
      const quadrant = (row < gridSize / 2 ? 0 : 2) + (col < gridSize / 2 ? 0 : 1);
      return colors[quadrant];
    default:
      return colors[0];
  }
}

function generateGridPattern(type: PatternType, gridSize: number): string[][] {
  const grid: string[][] = [];
  const colors = shuffleArray([...COLORS]).slice(0, 4);

  for (let row = 0; row < gridSize; row++) {
    grid[row] = [];
    for (let col = 0; col < gridSize; col++) {
      switch (type) {
        case 'stripes':
          grid[row][col] = colors[row % 2];
          break;
        case 'checkerboard':
          grid[row][col] = colors[(row + col) % 2];
          break;
        case 'diagonal':
          grid[row][col] = colors[(row + col) % colors.length];
          break;
        case 'gradient':
          grid[row][col] = colors[Math.floor((row + col) / 2) % colors.length];
          break;
        case 'quarters':
          const quadrant = (row < gridSize / 2 ? 0 : 2) + (col < gridSize / 2 ? 0 : 1);
          grid[row][col] = colors[quadrant];
          break;
      }
    }
  }

  return grid;
}

function generateMissingPieceQuestion(difficulty: number): PieceQuestion {
  const patternTypes: PatternType[] = ['stripes', 'checkerboard'];
  if (difficulty >= 2) patternTypes.push('diagonal', 'quarters');
  if (difficulty >= 3) patternTypes.push('gradient');

  const patternType = patternTypes[Math.floor(Math.random() * patternTypes.length)];
  const gridSize = Math.min(3 + Math.floor(difficulty / 2), 5);

  const fullGrid = generateGridPattern(patternType, gridSize);
  const missingRow = Math.floor(Math.random() * gridSize);
  const missingCol = Math.floor(Math.random() * gridSize);
  const correctColor = fullGrid[missingRow][missingCol];

  const gridWithMissing: (string | null)[][] = fullGrid.map((row, r) =>
    row.map((cell, c) => (r === missingRow && c === missingCol ? null : cell))
  );

  const correctPiece = [[correctColor]];
  const options: string[][][] = [correctPiece];

  const availableColors = COLORS.filter((c) => c !== correctColor);
  while (options.length < 4) {
    const wrongColor = availableColors[Math.floor(Math.random() * availableColors.length)];
    const wrongPiece = [[wrongColor]];
    const isDuplicate = options.some((opt) => opt[0][0] === wrongPiece[0][0]);
    if (!isDuplicate) {
      options.push(wrongPiece);
    }
  }

  const shuffledOptions = shuffleArray(options);
  const correctIndex = shuffledOptions.findIndex((opt) => opt[0][0] === correctColor);

  return {
    id: generateUniqueId(),
    grid: gridWithMissing,
    missingRow,
    missingCol,
    options: shuffledOptions.map((opt) => opt[0]),
    correctIndex,
    patternType,
  };
}

interface MissingPieceExerciseProps {
  onBack: () => void;
  difficulty?: number;
  totalQuestions?: number;
}

export function MissingPieceExercise({
  onBack,
  difficulty = 1,
  totalQuestions = 10,
}: MissingPieceExerciseProps) {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: 0,
    totalQuestions,
    correctAnswers: 0,
    startTime: Date.now(),
    isComplete: false,
  });

  const [currentQuestion, setCurrentQuestion] = useState<PieceQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const generateNewQuestion = useCallback(() => {
    setCurrentQuestion(generateMissingPieceQuestion(difficulty));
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
          exercise_type: 'missing-piece',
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

  const gridSize = currentQuestion.grid.length;

  return (
    <ExerciseLayout
      title="Eksik Parca"
      gameState={gameState}
      onBack={onBack}
      feedback={feedback}
    >
      <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-rose-50 text-rose-700 px-4 py-2 rounded-full text-sm font-medium">
            <Puzzle className="w-4 h-4" />
            Desendeki eksik parcayi bul
          </div>
        </div>

        <div className="flex flex-col items-center gap-6">
          <div
            className="grid gap-1 bg-slate-100 p-3 rounded-xl"
            style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
          >
            {currentQuestion.grid.map((row, rowIndex) =>
              row.map((cell, colIndex) => (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={`
                    w-12 h-12 md:w-16 md:h-16 rounded-md transition-all duration-200
                    ${
                      cell === null
                        ? 'bg-white border-2 border-dashed border-amber-400 flex items-center justify-center'
                        : ''
                    }
                  `}
                  style={cell ? { backgroundColor: cell } : undefined}
                >
                  {cell === null && <span className="text-amber-500 text-xl font-bold">?</span>}
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {currentQuestion.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswer(index)}
                disabled={selectedIndex !== null}
                className={`
                  w-16 h-16 md:w-20 md:h-20 rounded-xl border-4 transition-all duration-200
                  ${
                    selectedIndex === index
                      ? index === currentQuestion.correctIndex
                        ? 'border-emerald-500 scale-110'
                        : 'border-red-500'
                      : selectedIndex !== null && index === currentQuestion.correctIndex
                      ? 'border-emerald-500 scale-110'
                      : 'border-slate-200 hover:border-rose-400 hover:scale-105'
                  }
                `}
                style={{ backgroundColor: option[0] }}
              />
            ))}
          </div>
        </div>
      </div>
    </ExerciseLayout>
  );
}
