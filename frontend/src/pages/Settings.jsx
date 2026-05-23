import { useState, useEffect } from 'react';

const PLAN_NAMES = {
  1: 'Beginner Full Body (3 days/week)',
  2: 'Intermediate Upper/Lower Split (4 days/week)',
  3: 'Cardio & Core Focus (5 days/week)',
};

export default function Settings() {
  const [form, setForm] = useState({ target_weight: '', daily_calorie_goal: 2000, current_plan: 1 });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(s => {
        setForm({ target_weight: s.target_weight || '', daily_calorie_goal: s.daily_calorie_goal || 2000, current_plan: s.current_plan || 1 });
        setLoading(false);
      });
  }, []);

  const handleSave = async e => {
    e.preventDefault();
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_weight: form.target_weight ? parseFloat(form.target_weight) : null,
        daily_calorie_goal: parseInt(form.daily_calorie_goal),
        current_plan: parseInt(form.current_plan),
      }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (loading) return <div className="text-gray-400 text-sm">Loading settings...</div>;

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
        <p className="text-gray-500">Customize your health goals and active workout plan</p>
      </div>

      <div className="max-w-lg">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <form onSubmit={handleSave} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min="30"
                max="300"
                value={form.target_weight}
                onChange={e => setForm({ ...form, target_weight: e.target.value })}
                placeholder="e.g. 70"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <p className="text-xs text-gray-400 mt-1.5">Shown as a reference line on your weight chart and on the dashboard</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Daily Calorie Goal</label>
              <input
                type="number"
                min="800"
                max="6000"
                value={form.daily_calorie_goal}
                onChange={e => setForm({ ...form, daily_calorie_goal: e.target.value })}
                placeholder="e.g. 2000"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
              <div className="mt-2 flex gap-2">
                {[['1500', 'Cut (1500)'], ['2000', 'Maintain (2000)'], ['2500', 'Bulk (2500)']].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setForm({ ...form, daily_calorie_goal: val })}
                    className={`flex-1 text-xs py-1.5 rounded-lg font-medium transition-colors ${
                      String(form.daily_calorie_goal) === val
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Active Workout Plan</label>
              <select
                value={form.current_plan}
                onChange={e => setForm({ ...form, current_plan: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              >
                {Object.entries(PLAN_NAMES).map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
              <p className="text-xs text-gray-400 mt-1.5">This determines which workout shows on Today's Workout</p>
            </div>

            <button
              type="submit"
              className={`w-full py-3 rounded-xl font-semibold transition-all ${
                saved ? 'bg-green-500 text-white' : 'bg-gray-900 text-white hover:bg-gray-700'
              }`}
            >
              {saved ? '✓ Settings Saved!' : 'Save Settings'}
            </button>
          </form>
        </div>

        <div className="mt-6 bg-blue-50 rounded-2xl p-5 border border-blue-100">
          <h4 className="text-sm font-bold text-blue-800 mb-2">💡 Calorie Guide</h4>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• <strong>Cut (lose weight):</strong> ~1400–1600 kcal/day</li>
            <li>• <strong>Maintain:</strong> ~1800–2200 kcal/day (varies by weight & activity)</li>
            <li>• <strong>Bulk (gain muscle):</strong> ~2400–3000+ kcal/day</li>
            <li>• For a precise goal, multiply your bodyweight (kg) × 22–25 for maintenance</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
