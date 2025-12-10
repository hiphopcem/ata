import { Shape } from '../types';

const COLORS = [
  '#EF4444', '#F97316', '#EAB308', '#22C55E', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899'
];

const SHAPE_TYPES: Shape['type'][] = [
  'circle', 'square', 'triangle', 'star', 'hexagon', 'diamond', 'heart', 'pentagon'
];

const SIZES: Shape['size'][] = ['small', 'medium', 'large'];

export function getRandomColor(): string {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

export function getRandomShapeType(): Shape['type'] {
  return SHAPE_TYPES[Math.floor(Math.random() * SHAPE_TYPES.length)];
}

export function getRandomSize(): Shape['size'] {
  return SIZES[Math.floor(Math.random() * SIZES.length)];
}

export function createRandomShape(overrides?: Partial<Shape>): Shape {
  return {
    type: overrides?.type ?? getRandomShapeType(),
    color: overrides?.color ?? getRandomColor(),
    size: overrides?.size ?? getRandomSize(),
    rotation: overrides?.rotation ?? 0,
    filled: overrides?.filled ?? Math.random() > 0.3,
  };
}

export function getSizePixels(size: Shape['size']): number {
  switch (size) {
    case 'small': return 30;
    case 'medium': return 45;
    case 'large': return 60;
  }
}

interface ShapeRendererProps {
  shape: Shape;
  className?: string;
}

export function ShapeRenderer({ shape, className = '' }: ShapeRendererProps) {
  const size = getSizePixels(shape.size);
  const { type, color, rotation = 0, filled = true } = shape;

  const style: React.CSSProperties = {
    transform: `rotate(${rotation}deg)`,
    width: size,
    height: size,
  };

  const strokeWidth = 3;
  const fillColor = filled ? color : 'transparent';
  const strokeColor = color;

  const renderShape = () => {
    switch (type) {
      case 'circle':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <circle
              cx="50"
              cy="50"
              r="45"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth * 2}
            />
          </svg>
        );
      case 'square':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <rect
              x="5"
              y="5"
              width="90"
              height="90"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth * 2}
            />
          </svg>
        );
      case 'triangle':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <polygon
              points="50,5 95,95 5,95"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth * 2}
            />
          </svg>
        );
      case 'star':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <polygon
              points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
          </svg>
        );
      case 'hexagon':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <polygon
              points="50,5 93,27 93,73 50,95 7,73 7,27"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth * 2}
            />
          </svg>
        );
      case 'diamond':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <polygon
              points="50,5 95,50 50,95 5,50"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth * 2}
            />
          </svg>
        );
      case 'heart':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <path
              d="M50,88 C20,60 5,40 5,25 C5,10 20,5 35,5 C45,5 50,15 50,15 C50,15 55,5 65,5 C80,5 95,10 95,25 C95,40 80,60 50,88 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
          </svg>
        );
      case 'pentagon':
        return (
          <svg viewBox="0 0 100 100" style={style}>
            <polygon
              points="50,5 97,38 79,95 21,95 3,38"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth * 2}
            />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`inline-flex items-center justify-center ${className}`}>
      {renderShape()}
    </div>
  );
}

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function generateUniqueId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export { COLORS, SHAPE_TYPES, SIZES };
