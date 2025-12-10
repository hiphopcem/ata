export type ExerciseType =
  | 'pattern'
  | 'different'
  | 'matrix'
  | 'rotation'
  | 'memory'
  | 'analogy'
  | 'number-sequence'
  | 'missing-piece';

export interface ExerciseConfig {
  type: ExerciseType;
  title: string;
  description: string;
  icon: string;
  color: string;
}

export interface Question {
  id: string;
  options: Shape[][];
  correctIndex: number;
  sequence?: Shape[];
}

export interface Shape {
  type: 'circle' | 'square' | 'triangle' | 'star' | 'hexagon' | 'diamond' | 'heart' | 'pentagon';
  color: string;
  size: 'small' | 'medium' | 'large';
  rotation?: number;
  filled?: boolean;
}

export interface GameState {
  currentQuestion: number;
  totalQuestions: number;
  correctAnswers: number;
  startTime: number;
  isComplete: boolean;
}

export interface DailyStats {
  total_exercises: number;
  total_correct: number;
  total_time_seconds: number;
}
