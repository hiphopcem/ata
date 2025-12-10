import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function saveExerciseSession(data: {
  exercise_type: string;
  difficulty: number;
  score: number;
  total_questions: number;
  correct_answers: number;
  time_spent_seconds: number;
}) {
  const { error } = await supabase.from('exercise_sessions').insert(data);
  if (error) console.error('Error saving session:', error);
}

export async function updateDailyStats(correct: number, timeSeconds: number) {
  const today = new Date().toISOString().split('T')[0];

  const { data: existing } = await supabase
    .from('daily_stats')
    .select('*')
    .eq('date', today)
    .maybeSingle();

  if (existing) {
    await supabase
      .from('daily_stats')
      .update({
        total_exercises: existing.total_exercises + 1,
        total_correct: existing.total_correct + correct,
        total_time_seconds: existing.total_time_seconds + timeSeconds,
      })
      .eq('date', today);
  } else {
    await supabase.from('daily_stats').insert({
      date: today,
      total_exercises: 1,
      total_correct: correct,
      total_time_seconds: timeSeconds,
    });
  }
}

export async function getDailyStats() {
  const today = new Date().toISOString().split('T')[0];
  const { data } = await supabase
    .from('daily_stats')
    .select('*')
    .eq('date', today)
    .maybeSingle();
  return data;
}

export async function getRecentSessions(limit = 10) {
  const { data } = await supabase
    .from('exercise_sessions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return data || [];
}
