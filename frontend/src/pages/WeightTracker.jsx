import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const today = new Date().toISOString().split('T')[0];

export default function WeightTracker() {
  const [entries, setEntries] = useState([]);
  const [targetWeight, setTargetWeight] = useState(null);
  const [form, setForm] = useState({ date: today, weight: '', notes: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/weight?limit=30').then(r => r.json()),
      fetch('/api/settings').then(r => r.json()),
    ]).then(([data, settings]) => {
      setEntries(data);
      setTargetWeight(settings.target_weight);
      setLoading(false);
    });
  }, []);

  const handleAdd = async e => {
    e.preventDefault();
    const res = await fetch('/api/weight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, weight: parseFloat(form.weight) }),
    });
    const entry = await res.json();
    setEntries(prev => [...prev, entry].sort((a, b) => a.date.localeCompare(b.date)));
    setForm({ date: today, weight: '', notes: '' });
  };

  const handleDelete = async id => {
    await fetch(`/api/weight/${id}`, { method: 'DELETE' });
    setEntries(prev => prev.filter(e => e.id !== id));
  };

  const latest = entries[entries.length - 1];
  const first = entries[0];
  const totalChange = latest && first && latest.id !== first.id
    ? (latest.weight - first.weight).toFixed(1)
    : null;

  const chartData = entries.map(e => ({ date: e.date.slice(5), weight: e.weight }));

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800">Weight Tracker</h2>
        <p className="text-gray-500">Log your weight and monitor progress toward your goal</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="bg-blue-50 rounded-xl p-4">
          <p className="text-xs font-semibold text-blue-500 uppercase tracking-wide">Current</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">
            {latest ? `${latest.weight} kg` : '—'}
          </p>
          <p className="text-xs text-blue-400 mt-0.5">{latest?.date || 'Not logged yet'}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-4">
          <p className="text-xs font-semibold text-green-500 uppercase tracking-wide">Target</p>
          <p className="text-2xl font-bold text-green-700 mt-1">
            {targetWeight ? `${targetWeight} kg` : '—'}
          </p>
          <p className="text-xs text-green-400 mt-0.5">Set in settings</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Starting</p>
          <p className="text-2xl font-bold text-gray-700 mt-1">
            {first ? `${first.weight} kg` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{first?.date || '—'}</p>
        </div>
        <div className={`${totalChange !== null ? (parseFloat(totalChange) < 0 ? 'bg-green-50' : 'bg-red-50') : 'bg-gray-50'} rounded-xl p-4`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${totalChange !== null ? (parseFloat(totalChange) < 0 ? 'text-green-500' : 'text-red-500') : 'text-gray-500'}`}>
            Total Change
          </p>
          <p className={`text-2xl font-bold mt-1 ${totalChange !== null ? (parseFloat(totalChange) < 0 ? 'text-green-700' : 'text-red-700') : 'text-gray-700'}`}>
            {totalChange !== null ? `${parseFloat(totalChange) > 0 ? '+' : ''}${totalChange} kg` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{entries.length} entries</p>
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 1 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-8">
          <h3 className="text-lg font-bold text-gray-800 mb-5">Weight Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: 'none' }}
                formatter={v => [`${v} kg`, 'Weight']}
              />
              {targetWeight && (
                <ReferenceLine y={targetWeight} stroke="#22c55e" strokeDasharray="5 5" label={{ value: 'Target', fill: '#22c55e', fontSize: 11 }} />
              )}
              <Line type="monotone" dataKey="weight" stroke="#3b82f6" strokeWidth={2.5} dot={{ fill: '#3b82f6', r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        {/* Form */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-5">Log Weight</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min="20"
                max="500"
                value={form.weight}
                onChange={e => setForm({ ...form, weight: e.target.value })}
                placeholder="e.g. 75.5"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes (optional)</label>
              <input
                type="text"
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. Morning, after workout"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              Log Weight
            </button>
          </form>
        </div>

        {/* History */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-5">History</h3>
          {loading ? (
            <p className="text-gray-400 text-sm">Loading...</p>
          ) : entries.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-3xl mb-2">⚖️</p>
              <p className="text-gray-400 text-sm">No entries yet. Log your first weight!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {[...entries].reverse().map((e, i, arr) => {
                const prev = arr[i + 1];
                const diff = prev ? (e.weight - prev.weight).toFixed(1) : null;
                return (
                  <div key={e.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-gray-800">{e.weight} kg</p>
                        {diff !== null && (
                          <span className={`text-xs font-medium ${parseFloat(diff) > 0 ? 'text-red-500' : 'text-green-500'}`}>
                            {parseFloat(diff) > 0 ? `+${diff}` : diff}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{e.date}{e.notes ? ` · ${e.notes}` : ''}</p>
                    </div>
                    <button onClick={() => handleDelete(e.id)} className="text-gray-300 hover:text-red-500 transition-colors text-sm p-1">✕</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
