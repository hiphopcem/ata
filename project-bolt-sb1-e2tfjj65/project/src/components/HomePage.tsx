import { useEffect, useState } from 'react';
import {
  Brain,
  Search,
  Grid3X3,
  RotateCw,
  Eye,
  Equal,
  Hash,
  Puzzle,
  TrendingUp,
  Clock,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import { ExerciseType, DailyStats } from '../types';
import { getDailyStats, getRecentSessions } from '../lib/supabase';

interface HomePageProps {
  onSelectExercise: (type: ExerciseType, difficulty: number) => void;
}

const exercises = [
  {
    type: 'pattern' as ExerciseType,
    title: 'Oruntu Tamamlama',
    description: 'Sekil ve renk oruntuleri',
    icon: TrendingUp,
    color: 'from-teal-500 to-cyan-500',
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-700',
  },
  {
    type: 'different' as ExerciseType,
    title: 'Farkli Olani Bul',
    description: 'Farkli sekli tespit et',
    icon: Search,
    color: 'from-orange-500 to-amber-500',
    bgColor: 'bg-orange-50',
    textColor: 'text-orange-700',
  },
  {
    type: 'matrix' as ExerciseType,
    title: 'Matris Mantigi',
    description: '3x3 matris cozumleme',
    icon: Grid3X3,
    color: 'from-cyan-500 to-blue-500',
    bgColor: 'bg-cyan-50',
    textColor: 'text-cyan-700',
  },
  {
    type: 'rotation' as ExerciseType,
    title: 'Sekil Dondurme',
    description: 'Dondurulen sekli bul',
    icon: RotateCw,
    color: 'from-rose-500 to-pink-500',
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-700',
  },
  {
    type: 'memory' as ExerciseType,
    title: 'Gorsel Hafiza',
    description: 'Sekilleri hatirla',
    icon: Eye,
    color: 'from-emerald-500 to-green-500',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
  },
  {
    type: 'analogy' as ExerciseType,
    title: 'Analoji',
    description: 'Iliskileri coz',
    icon: Equal,
    color: 'from-amber-500 to-yellow-500',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-700',
  },
  {
    type: 'number-sequence' as ExerciseType,
    title: 'Sayi Dizisi',
    description: 'Eksik sayiyi bul',
    icon: Hash,
    color: 'from-blue-500 to-sky-500',
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-700',
  },
  {
    type: 'missing-piece' as ExerciseType,
    title: 'Eksik Parca',
    description: 'Desendeki eksigi bul',
    icon: Puzzle,
    color: 'from-rose-500 to-red-500',
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-700',
  },
];

const difficulties = [
  { level: 1, label: 'Kolay', color: 'bg-emerald-500' },
  { level: 2, label: 'Orta', color: 'bg-amber-500' },
  { level: 3, label: 'Zor', color: 'bg-orange-500' },
  { level: 4, label: 'Cok Zor', color: 'bg-red-500' },
];

export function HomePage({ onSelectExercise }: HomePageProps) {
  const [dailyStats, setDailyStats] = useState<DailyStats | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState(1);

  useEffect(() => {
    getDailyStats().then(setDailyStats);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}d ${secs}s`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center shadow-lg">
                <Brain className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">BILSEM Hazirlik</h1>
                <p className="text-sm text-slate-500">Beyin Egzersizleri</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span className="text-sm font-medium text-slate-600">7 Yas Grubu</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {dailyStats && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Bugunki Ilerleme</h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-slate-50 rounded-xl p-4 text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-teal-100 text-teal-600 mb-2">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="text-2xl font-bold text-slate-800">{dailyStats.total_exercises}</div>
                <div className="text-sm text-slate-500">Egzersiz</div>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 mb-2">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div className="text-2xl font-bold text-slate-800">{dailyStats.total_correct}</div>
                <div className="text-sm text-slate-500">Dogru Cevap</div>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 text-blue-600 mb-2">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="text-2xl font-bold text-slate-800">
                  {formatTime(dailyStats.total_time_seconds)}
                </div>
                <div className="text-sm text-slate-500">Toplam Sure</div>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Zorluk Seviyesi</h2>
          <div className="flex gap-3">
            {difficulties.map((diff) => (
              <button
                key={diff.level}
                onClick={() => setSelectedDifficulty(diff.level)}
                className={`
                  flex-1 py-3 px-4 rounded-xl font-medium transition-all duration-200
                  ${
                    selectedDifficulty === diff.level
                      ? `${diff.color} text-white shadow-lg scale-105`
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }
                `}
              >
                {diff.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Egzersizler</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {exercises.map((exercise) => {
              const Icon = exercise.icon;
              return (
                <button
                  key={exercise.type}
                  onClick={() => onSelectExercise(exercise.type, selectedDifficulty)}
                  className="group bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden text-left"
                >
                  <div className={`h-2 bg-gradient-to-r ${exercise.color}`} />
                  <div className="p-5">
                    <div
                      className={`w-12 h-12 rounded-xl ${exercise.bgColor} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
                    >
                      <Icon className={`w-6 h-6 ${exercise.textColor}`} />
                    </div>
                    <h3 className="font-semibold text-slate-800 mb-1">{exercise.title}</h3>
                    <p className="text-sm text-slate-500">{exercise.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="text-center text-sm text-slate-400 mt-8">
          Her egzersiz binlerce farkli soru uretir
        </div>
      </main>
    </div>
  );
}
