import { useState, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const today = new Date().toISOString().split('T')[0];
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const MEAL_STYLE = {
  breakfast: { badge: 'bg-yellow-100 text-yellow-800', dot: 'bg-yellow-400' },
  lunch: { badge: 'bg-green-100 text-green-800', dot: 'bg-green-400' },
  dinner: { badge: 'bg-blue-100 text-blue-800', dot: 'bg-blue-400' },
  snack: { badge: 'bg-purple-100 text-purple-800', dot: 'bg-purple-400' },
};

export default function CalorieTracker() {
  const [entries, setEntries] = useState([]);
  const [foods, setFoods] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState(today);
  const [calorieGoal, setCalorieGoal] = useState(2000);
  const [weeklyData, setWeeklyData] = useState([]);
  const [form, setForm] = useState({ food_name: '', calories: '', quantity: 1, meal_type: 'breakfast' });
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(s => setCalorieGoal(s.daily_calorie_goal));
    loadEntries(today);
    loadWeekly();

    const handleClickOutside = e => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadEntries = async date => {
    const res = await fetch(`/api/calories?date=${date}`);
    setEntries(await res.json());
  };

  const loadWeekly = async () => {
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });
    const results = await Promise.all(dates.map(d => fetch(`/api/calories?date=${d}`).then(r => r.json())));
    setWeeklyData(dates.map((d, i) => ({
      date: d.slice(5),
      calories: results[i].reduce((s, e) => s + e.calories * e.quantity, 0),
    })));
  };

  const handleSearch = async val => {
    setSearch(val);
    if (val.length >= 1) {
      const res = await fetch(`/api/calories/foods?search=${encodeURIComponent(val)}`);
      setFoods(await res.json());
    } else {
      const res = await fetch('/api/calories/foods');
      setFoods(await res.json());
    }
    setShowDropdown(true);
  };

  const selectFood = food => {
    setForm(f => ({ ...f, food_name: food.name, calories: food.calories }));
    setSearch(food.name);
    setShowDropdown(false);
  };

  const handleAdd = async e => {
    e.preventDefault();
    if (!form.food_name || !form.calories) return;
    await fetch('/api/calories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: selectedDate,
        food_name: form.food_name,
        calories: parseInt(form.calories),
        quantity: parseFloat(form.quantity),
        meal_type: form.meal_type,
      }),
    });
    setForm(f => ({ food_name: '', calories: '', quantity: 1, meal_type: f.meal_type }));
    setSearch('');
    await loadEntries(selectedDate);
    await loadWeekly();
  };

  const handleDelete = async id => {
    await fetch(`/api/calories/${id}`, { method: 'DELETE' });
    await loadEntries(selectedDate);
    await loadWeekly();
  };

  const totalCalories = entries.reduce((s, e) => s + e.calories * e.quantity, 0);
  const remaining = calorieGoal - totalCalories;
  const byMeal = MEAL_TYPES.reduce((acc, m) => { acc[m] = entries.filter(e => e.meal_type === m); return acc; }, {});

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800">Calorie Tracker</h2>
        <p className="text-gray-500">Track your daily nutrition and stay within your goal</p>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="bg-orange-50 rounded-xl p-4 text-center">
          <p className="text-xs font-semibold text-orange-500 uppercase tracking-wide">Consumed</p>
          <p className="text-3xl font-bold text-orange-600 mt-1">{totalCalories}</p>
          <p className="text-xs text-orange-400 mt-0.5">kcal</p>
        </div>
        <div className="bg-green-50 rounded-xl p-4 text-center">
          <p className="text-xs font-semibold text-green-500 uppercase tracking-wide">Goal</p>
          <p className="text-3xl font-bold text-green-600 mt-1">{calorieGoal}</p>
          <p className="text-xs text-green-400 mt-0.5">kcal</p>
        </div>
        <div className={`${remaining >= 0 ? 'bg-blue-50' : 'bg-red-50'} rounded-xl p-4 text-center`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${remaining >= 0 ? 'text-blue-500' : 'text-red-500'}`}>
            {remaining >= 0 ? 'Remaining' : 'Over Goal'}
          </p>
          <p className={`text-3xl font-bold mt-1 ${remaining >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
            {Math.abs(remaining)}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">kcal</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Progress</p>
          <p className="text-3xl font-bold text-gray-700 mt-1">
            {Math.min(100, Math.round((totalCalories / calorieGoal) * 100))}%
          </p>
          <div className="mt-2 bg-gray-200 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full transition-all ${totalCalories > calorieGoal ? 'bg-red-500' : 'bg-orange-500'}`}
              style={{ width: `${Math.min(100, (totalCalories / calorieGoal) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Weekly Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-5">7-Day History</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData} margin={{ top: 0, right: 10, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: 'none' }}
                formatter={v => [`${v} kcal`, 'Calories']}
              />
              <ReferenceLine y={calorieGoal} stroke="#22c55e" strokeDasharray="4 4" />
              <Bar dataKey="calories" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Add Food Form */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-800">Log Food</h3>
            <input
              type="date"
              value={selectedDate}
              onChange={e => { setSelectedDate(e.target.value); loadEntries(e.target.value); }}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="relative" ref={dropdownRef}>
              <input
                type="text"
                value={search}
                onChange={e => handleSearch(e.target.value)}
                onFocus={() => {
                  if (foods.length === 0) fetch('/api/calories/foods').then(r => r.json()).then(setFoods);
                  setShowDropdown(true);
                }}
                placeholder="Search or type a food..."
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              {showDropdown && foods.length > 0 && (
                <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-xl shadow-lg mt-1 max-h-48 overflow-y-auto">
                  {foods.slice(0, 8).map((f, i) => (
                    <button
                      key={i}
                      type="button"
                      onMouseDown={() => selectFood(f)}
                      className="w-full px-4 py-2.5 text-sm text-left hover:bg-orange-50 flex justify-between items-center border-b border-gray-50 last:border-0"
                    >
                      <span className="text-gray-800">{f.name}</span>
                      <span className="text-orange-500 font-semibold text-xs">{f.calories} kcal</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Calories (kcal)</label>
                <input
                  type="number"
                  value={form.calories}
                  onChange={e => setForm({ ...form, calories: e.target.value })}
                  placeholder="0"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={form.quantity}
                  onChange={e => setForm({ ...form, quantity: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Meal</label>
              <div className="grid grid-cols-4 gap-1.5">
                {MEAL_TYPES.map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setForm({ ...form, meal_type: m })}
                    className={`py-1.5 text-xs rounded-lg font-medium capitalize transition-colors ${
                      form.meal_type === m ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-orange-500 text-white py-2.5 rounded-xl font-semibold hover:bg-orange-600 transition-colors disabled:opacity-50"
            >
              Add to Log
            </button>
          </form>
        </div>
      </div>

      {/* Food Log */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-5">
          Food Log — {selectedDate}
          {entries.length > 0 && (
            <span className="ml-2 text-sm font-normal text-gray-400">({entries.length} items)</span>
          )}
        </h3>
        {entries.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-3xl mb-2">🍽️</p>
            <p className="text-gray-400 text-sm">Nothing logged yet. Add your first meal!</p>
          </div>
        ) : (
          <div className="space-y-5">
            {MEAL_TYPES.filter(m => byMeal[m].length > 0).map(meal => (
              <div key={meal}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${MEAL_STYLE[meal].dot}`} />
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${MEAL_STYLE[meal].badge}`}>
                      {meal}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-gray-600">
                    {byMeal[meal].reduce((s, e) => s + e.calories * e.quantity, 0)} kcal
                  </span>
                </div>
                <div className="space-y-1.5">
                  {byMeal[meal].map(e => (
                    <div key={e.id} className="flex items-center justify-between px-4 py-2.5 bg-gray-50 rounded-xl">
                      <div>
                        <span className="text-sm font-medium text-gray-800">{e.food_name}</span>
                        {e.quantity !== 1 && (
                          <span className="text-xs text-gray-400 ml-1.5">× {e.quantity}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-orange-600">{e.calories * e.quantity} kcal</span>
                        <button onClick={() => handleDelete(e.id)} className="text-gray-300 hover:text-red-500 transition-colors text-sm">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
