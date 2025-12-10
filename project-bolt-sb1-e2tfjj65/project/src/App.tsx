import { useState } from 'react';
import { ExerciseType } from './types';
import { HomePage } from './components/HomePage';
import { PatternExercise } from './exercises/PatternExercise';
import { DifferentExercise } from './exercises/DifferentExercise';
import { MatrixExercise } from './exercises/MatrixExercise';
import { RotationExercise } from './exercises/RotationExercise';
import { MemoryExercise } from './exercises/MemoryExercise';
import { AnalogyExercise } from './exercises/AnalogyExercise';
import { NumberSequenceExercise } from './exercises/NumberSequenceExercise';
import { MissingPieceExercise } from './exercises/MissingPieceExercise';

interface ExerciseState {
  type: ExerciseType;
  difficulty: number;
}

function App() {
  const [currentExercise, setCurrentExercise] = useState<ExerciseState | null>(null);

  const handleSelectExercise = (type: ExerciseType, difficulty: number) => {
    setCurrentExercise({ type, difficulty });
  };

  const handleBack = () => {
    setCurrentExercise(null);
  };

  if (!currentExercise) {
    return <HomePage onSelectExercise={handleSelectExercise} />;
  }

  const exerciseProps = {
    onBack: handleBack,
    difficulty: currentExercise.difficulty,
    totalQuestions: 10,
  };

  switch (currentExercise.type) {
    case 'pattern':
      return <PatternExercise {...exerciseProps} />;
    case 'different':
      return <DifferentExercise {...exerciseProps} />;
    case 'matrix':
      return <MatrixExercise {...exerciseProps} />;
    case 'rotation':
      return <RotationExercise {...exerciseProps} />;
    case 'memory':
      return <MemoryExercise {...exerciseProps} />;
    case 'analogy':
      return <AnalogyExercise {...exerciseProps} />;
    case 'number-sequence':
      return <NumberSequenceExercise {...exerciseProps} />;
    case 'missing-piece':
      return <MissingPieceExercise {...exerciseProps} />;
    default:
      return <HomePage onSelectExercise={handleSelectExercise} />;
  }
}

export default App;
