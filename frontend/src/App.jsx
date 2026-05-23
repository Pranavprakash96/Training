import { useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import WeightTracker from './pages/WeightTracker';
import CalorieTracker from './pages/CalorieTracker';
import WorkoutPlans from './pages/WorkoutPlans';
import Settings from './pages/Settings';

export default function App() {
  const [page, setPage] = useState('dashboard');

  const pages = {
    dashboard: <Dashboard onNavigate={setPage} />,
    weight: <WeightTracker />,
    calories: <CalorieTracker />,
    workouts: <WorkoutPlans />,
    settings: <Settings />,
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Navbar current={page} onNavigate={setPage} />
      <main className="flex-1 ml-64 p-8 min-h-screen overflow-y-auto">
        {pages[page]}
      </main>
    </div>
  );
}
