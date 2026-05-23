import { useState, useEffect } from 'react';

const today = new Date().toISOString().split('T')[0];

const LEVEL_STYLE = {
  Beginner: 'bg-green-100 text-green-700',
  Intermediate: 'bg-yellow-100 text-yellow-700',
  Advanced: 'bg-red-100 text-red-700',
  'All Levels': 'bg-blue-100 text-blue-700',
};

export default function WorkoutPlans() {
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [todayData, setTodayData] = useState(null);
  const [completed, setCompleted] = useState({});
  const [activePlanId, setActivePlanId] = useState(1);
  const [recentLog, setRecentLog] = useState([]);
  const [view, setView] = useState('today');

  useEffect(() => {
    Promise.all([
      fetch('/api/workouts/plans').then(r => r.json()),
      fetch('/api/settings').then(r => r.json()),
      fetch('/api/workouts/log?limit=10').then(r => r.json()),
    ]).then(([plansData, settings, log]) => {
      setPlans(plansData);
      setRecentLog(log);
      const planId = settings.current_plan || 1;
      setActivePlanId(planId);
      loadTodayData(planId);
    });
  }, []);

  const loadTodayData = async planId => {
    const res = await fetch(`/api/workouts/today?plan_id=${planId}&date=${today}`);
    const data = await res.json();
    setTodayData(data);
    if (data.log?.exercises_done) {
      try { setCompleted(JSON.parse(data.log.exercises_done)); } catch {}
    } else {
      setCompleted({});
    }
  };

  const loadPlanDetail = async id => {
    const res = await fetch(`/api/workouts/plans/${id}`);
    setSelectedPlan(await res.json());
    setView('plan-detail');
  };

  const toggleExercise = async name => {
    const updated = { ...completed, [name]: !completed[name] };
    setCompleted(updated);
    const allDone = todayData.workout?.exercises.every(ex => updated[ex.name]);
    await fetch('/api/workouts/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: today,
        plan_id: activePlanId,
        day_name: todayData.workout?.name || 'Rest',
        completed: allDone ? 1 : 0,
        exercises_done: updated,
      }),
    });
    if (allDone) {
      const fresh = await fetch(`/api/workouts/log?limit=10`).then(r => r.json());
      setRecentLog(fresh);
    }
  };

  const switchPlan = async id => {
    const current = await fetch('/api/settings').then(r => r.json());
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...current, current_plan: id }),
    });
    setActivePlanId(id);
    await loadTodayData(id);
    setView('today');
  };

  const doneCount = todayData?.workout ? Object.values(completed).filter(Boolean).length : 0;
  const totalCount = todayData?.workout?.exercises.length || 0;
  const allDone = doneCount === totalCount && totalCount > 0;

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Workout Plans</h2>
          <p className="text-gray-500">Follow a plan, log your sessions, build your streak</p>
        </div>
        <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
          {[['today', "Today's Workout"], ['plans', 'All Plans']].map(([v, label]) => (
            <button
              key={v}
              onClick={() => { setView(v); if (v === 'today') loadTodayData(activePlanId); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                view === v ? 'bg-white shadow-sm text-purple-700' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TODAY VIEW */}
      {view === 'today' && todayData && (
        <div>
          {todayData.workout ? (
            <>
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-purple-500 font-semibold mb-1">{todayData.day} · {todayData.plan.name}</p>
                    <h3 className="text-xl font-bold text-gray-800">{todayData.workout.name}</h3>
                    <p className="text-sm text-gray-400 mt-1">{totalCount} exercises</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-purple-600">{doneCount}<span className="text-gray-300">/{totalCount}</span></p>
                    <p className="text-xs text-gray-400">completed</p>
                  </div>
                </div>
                <div className="mt-4 bg-gray-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${allDone ? 'bg-green-500' : 'bg-purple-500'}`}
                    style={{ width: `${totalCount > 0 ? (doneCount / totalCount) * 100 : 0}%` }}
                  />
                </div>
                {allDone && (
                  <div className="mt-3 bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-3 text-sm font-semibold text-center">
                    🎉 Workout complete! You crushed it today!
                  </div>
                )}
              </div>

              <div className="space-y-3 mb-8">
                {todayData.workout.exercises.map((ex, i) => (
                  <div
                    key={i}
                    onClick={() => toggleExercise(ex.name)}
                    className={`bg-white rounded-xl p-4 shadow-sm border cursor-pointer transition-all select-none ${
                      completed[ex.name]
                        ? 'border-green-300 bg-green-50'
                        : 'border-gray-100 hover:border-purple-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 transition-all ${
                        completed[ex.name] ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {completed[ex.name] ? '✓' : i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold ${completed[ex.name] ? 'text-green-800 line-through decoration-green-400' : 'text-gray-800'}`}>
                          {ex.name}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {ex.sets} sets × {ex.reps} · Rest {ex.rest} · {ex.muscles}
                        </p>
                      </div>
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        completed[ex.name] ? 'border-green-500 bg-green-500' : 'border-gray-300'
                      }`}>
                        {completed[ex.name] && <span className="text-white text-xs leading-none">✓</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 text-center mb-8">
              <p className="text-5xl mb-4">😴</p>
              <h3 className="text-xl font-bold text-gray-800">Rest Day</h3>
              <p className="text-gray-400 mt-2 text-sm">
                {todayData.day} is not a workout day for <span className="font-medium">{todayData.plan.name}</span>.
              </p>
              <p className="text-gray-400 text-sm mt-1">Recover, eat well, and come back strong tomorrow!</p>
            </div>
          )}

          {recentLog.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Recent Sessions</h3>
              <div className="space-y-2">
                {recentLog.map(l => (
                  <div key={l.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{l.day_name}</p>
                      <p className="text-xs text-gray-400">{l.date}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      l.completed ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {l.completed ? '✓ Completed' : 'In Progress'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ALL PLANS VIEW */}
      {view === 'plans' && (
        <div className="grid grid-cols-3 gap-6">
          {plans.map(plan => (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl p-6 shadow-sm border-2 transition-all ${
                activePlanId === plan.id ? 'border-purple-400 shadow-purple-50 shadow-md' : 'border-gray-100'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${LEVEL_STYLE[plan.level] || 'bg-gray-100 text-gray-600'}`}>
                  {plan.level}
                </span>
                {activePlanId === plan.id && (
                  <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">Active</span>
                )}
              </div>
              <h3 className="text-lg font-bold text-gray-800 mt-2 mb-2">{plan.name}</h3>
              <p className="text-sm text-gray-500 mb-4 leading-relaxed">{plan.description}</p>
              <div className="flex flex-wrap gap-1.5 mb-5">
                {plan.days.map(d => (
                  <span key={d} className="text-xs bg-purple-50 text-purple-600 font-medium px-2 py-0.5 rounded-full">{d}</span>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => loadPlanDetail(plan.id)}
                  className="flex-1 py-2 text-sm font-semibold text-purple-600 border border-purple-200 rounded-xl hover:bg-purple-50 transition-colors"
                >
                  Details
                </button>
                {activePlanId !== plan.id ? (
                  <button
                    onClick={() => switchPlan(plan.id)}
                    className="flex-1 py-2 text-sm font-semibold text-white bg-purple-600 rounded-xl hover:bg-purple-700 transition-colors"
                  >
                    Start Plan
                  </button>
                ) : (
                  <button
                    onClick={() => setView('today')}
                    className="flex-1 py-2 text-sm font-semibold text-white bg-green-600 rounded-xl hover:bg-green-700 transition-colors"
                  >
                    Today →
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PLAN DETAIL VIEW */}
      {view === 'plan-detail' && selectedPlan && (
        <div>
          <button
            onClick={() => setView('plans')}
            className="mb-6 text-sm text-purple-600 font-medium hover:underline flex items-center gap-1"
          >
            ← Back to all plans
          </button>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-800">{selectedPlan.name}</h3>
                <p className="text-gray-500 mt-1 text-sm">{selectedPlan.description}</p>
              </div>
              <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${LEVEL_STYLE[selectedPlan.level]}`}>
                {selectedPlan.level}
              </span>
            </div>
            {activePlanId !== selectedPlan.id && (
              <button
                onClick={() => switchPlan(selectedPlan.id)}
                className="mt-4 px-6 py-2 text-sm font-semibold text-white bg-purple-600 rounded-xl hover:bg-purple-700 transition-colors"
              >
                Start This Plan
              </button>
            )}
          </div>
          <div className="space-y-5">
            {Object.entries(selectedPlan.schedule).map(([day, workout]) => (
              <div key={day} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-bold text-purple-600 bg-purple-50 px-3 py-1.5 rounded-full">{day}</span>
                  <h4 className="text-lg font-bold text-gray-800">{workout.name}</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                        <th className="text-left pb-3">Exercise</th>
                        <th className="text-center pb-3">Sets</th>
                        <th className="text-center pb-3">Reps</th>
                        <th className="text-center pb-3">Rest</th>
                        <th className="text-left pb-3">Muscles</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workout.exercises.map((ex, i) => (
                        <tr key={i} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                          <td className="py-3 font-medium text-gray-800">{ex.name}</td>
                          <td className="py-3 text-center text-gray-500">{ex.sets}</td>
                          <td className="py-3 text-center text-gray-500">{ex.reps}</td>
                          <td className="py-3 text-center text-gray-500">{ex.rest}</td>
                          <td className="py-3 text-gray-400 text-xs">{ex.muscles}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
