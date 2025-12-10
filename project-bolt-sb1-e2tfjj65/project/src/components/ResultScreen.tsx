import { Trophy, RotateCcw, Home, Star } from 'lucide-react';

interface ResultScreenProps {
  correctAnswers: number;
  totalQuestions: number;
  timeSpent: number;
  onRestart: () => void;
  onHome: () => void;
}

export function ResultScreen({
  correctAnswers,
  totalQuestions,
  timeSpent,
  onRestart,
  onHome,
}: ResultScreenProps) {
  const percentage = Math.round((correctAnswers / totalQuestions) * 100);
  const minutes = Math.floor(timeSpent / 60);
  const seconds = timeSpent % 60;

  const getStars = () => {
    if (percentage >= 90) return 3;
    if (percentage >= 70) return 2;
    if (percentage >= 50) return 1;
    return 0;
  };

  const getMessage = () => {
    if (percentage >= 90) return 'Muhteşem! Harika bir performans!';
    if (percentage >= 70) return 'Çok iyi! Devam et!';
    if (percentage >= 50) return 'İyi gidiyorsun, biraz daha pratik yap!';
    return 'Pratik yapmaya devam et, gelişeceksin!';
  };

  const stars = getStars();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center">
        <div className="mb-6">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg mb-4">
            <Trophy className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Tebrikler!</h2>
          <p className="text-slate-600">{getMessage()}</p>
        </div>

        <div className="flex justify-center gap-2 mb-6">
          {[1, 2, 3].map((i) => (
            <Star
              key={i}
              className={`w-10 h-10 ${
                i <= stars
                  ? 'text-amber-400 fill-amber-400'
                  : 'text-slate-300'
              } transition-all duration-300`}
              style={{
                animationDelay: `${i * 200}ms`,
              }}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-slate-50 rounded-2xl p-4">
            <div className="text-3xl font-bold text-teal-600">{percentage}%</div>
            <div className="text-sm text-slate-600">Basari Orani</div>
          </div>
          <div className="bg-slate-50 rounded-2xl p-4">
            <div className="text-3xl font-bold text-cyan-600">
              {correctAnswers}/{totalQuestions}
            </div>
            <div className="text-sm text-slate-600">Dogru Cevap</div>
          </div>
          <div className="col-span-2 bg-slate-50 rounded-2xl p-4">
            <div className="text-3xl font-bold text-slate-700">
              {minutes}:{seconds.toString().padStart(2, '0')}
            </div>
            <div className="text-sm text-slate-600">Gecen Sure</div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onHome}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 font-semibold py-3 px-6 rounded-xl hover:bg-slate-200 transition-colors"
          >
            <Home className="w-5 h-5" />
            Ana Sayfa
          </button>
          <button
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold py-3 px-6 rounded-xl hover:from-teal-600 hover:to-cyan-600 transition-colors shadow-lg"
          >
            <RotateCcw className="w-5 h-5" />
            Tekrar
          </button>
        </div>
      </div>
    </div>
  );
}
