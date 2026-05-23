import { useState, useEffect } from 'react';

const today = new Date().toISOString().split('T')[0];

export default function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [calRes, weightRes, settingsRes] = await Promise.all([
          fetch(`/api/calories?date=${today}`),
          fetch('/api/weight?limit=7'),
          fetch('/api/settings'),
        ]);
        const calories = await calRes.json();
        const weights = await weightRes.json();
        const settings = await settingsRes.json();

        const workoutRes = await fetch(`/api/workouts/today?plan_id=${settings.current_plan || 1}&date=${today}`);
        const workout = await workoutRes.json();

        const totalCalories = calories.reduce((s, e) => s + e.calories * e.quantity, 0);
        setStats({ calories: totalCalories, settings, weights, workout });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-sm">Loading your dashboard...</div>
      </div>
    );
  }

  const { calories, settings, weights, workout } = stats;
  const latest = weights[weights.length - 1];
  const calPercent = Math.min(100, Math.round((calories / settings.daily_calorie_goal) * 100));
  const weightDiff = latest && settings.target_weight
    ? (latest.weight - settings.target_weight).toFixed(1)
    : null;

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800">Good day! 👋</h2>
        <p className="text-gray-500 mt-1">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div
          onClick={() => onNavigate('calories')}
          className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-2xl">🍎</span>
            <span className="text-xs font-semibold text-orange-500 bg-orange-50 px-2 py-1 rounded-full">Today</span>
          </div>
          <p className="text-3xl font-bold text-gray-800">{calories}</p>
          <p className="text-sm text-gray-400 mt-1">of {settings.daily_calorie_goal} kcal</p>
          <div className="mt-3 bg-gray-100 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full transition-all ${calPercent > 100 ? 'bg-red-500' : calPercent > 75 ? 'bg-orange-500' : 'bg-green-500'}`}
              style={{ width: `${calPercent}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1.5">
            {settings.daily_calorie_goal - calories > 0
              ? `${settings.daily_calorie_goal - calories} kcal remaining`
              : `${calories - settings.daily_calorie_goal} kcal over goal`}
          </p>
        </div>

        <div
          onClick={() => onNavigate('weight')}
          className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-2xl">⚖️</span>
            <span className="text-xs font-semibold text-blue-500 bg-blue-50 px-2 py-1 rounded-full">Latest</span>
          </div>
          {latest ? (
            <>
              <p className="text-3xl font-bold text-gray-800">
                {latest.weight} <span className="text-lg font-normal text-gray-400">kg</span>
              </p>
              <p className="text-sm text-gray-400 mt-1">{latest.date}</p>
              {weightDiff !== null && (
                <p className={`text-sm mt-2 font-semibold ${parseFloat(weightDiff) > 0 ? 'text-red-500' : 'text-green-500'}`}>
                  {parseFloat(weightDiff) > 0 ? `+${weightDiff}` : weightDiff} kg from target
                </p>
              )}
            </>
          ) : (
            <p className="text-gray-400 mt-2 text-sm">No weight logged yet</p>
          )}
        </div>

        <div
          onClick={() => onNavigate('workouts')}
          className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-2xl">💪</span>
            {workout?.log?.completed ? (
              <span className="text-xs font-semibold text-green-500 bg-green-50 px-2 py-1 rounded-full">Done ✓</span>
            ) : (
              <span className="text-xs font-semibold text-purple-500 bg-purple-50 px-2 py-1 rounded-full">Pending</span>
            )}
          </div>
          {workout?.workout ? (
            <>
              <p className="text-lg font-bold text-gray-800">{workout.workout.name}</p>
              <p className="text-sm text-gray-400 mt-1">{workout.workout.exercises.length} exercises</p>
              <p className="text-xs text-gray-400 mt-0.5">{workout.plan.name}</p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold text-gray-800">Rest Day 😴</p>
              <p className="text-sm text-gray-400 mt-1">Recovery is progress too</p>
            </>
          )}
        </div>
      </div>

      {/* Today's Workout Preview */}
      {workout?.workout && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-bold text-gray-800">Today's Workout</h3>
              <p className="text-sm text-gray-400">{workout.workout.name} · {workout.plan.name}</p>
            </div>
            <button
              onClick={() => onNavigate('workouts')}
              className="text-sm text-green-600 font-medium hover:underline"
            >
              Go to workout →
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {workout.workout.exercises.map((ex, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                <span className="text-xs font-bold text-green-500 bg-green-50 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold text-gray-800 text-sm">{ex.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{ex.sets} sets × {ex.reps} · {ex.muscles}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Tips */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        {[
          { icon: '💧', tip: 'Drink 8 glasses of water today' },
          { icon: '😴', tip: 'Aim for 7-9 hours of sleep tonight' },
          { icon: '🧘', tip: 'Take 5 minutes to stretch and breathe' },
        ].map((t, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 flex items-center gap-3">
            <span className="text-xl">{t.icon}</span>
            <p className="text-xs text-gray-600">{t.tip}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
