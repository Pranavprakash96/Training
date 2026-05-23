const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'weight', label: 'Weight', icon: '⚖️' },
  { id: 'calories', label: 'Calories', icon: '🍎' },
  { id: 'workouts', label: 'Workouts', icon: '💪' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function Navbar({ current, onNavigate }) {
  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-gray-900 text-white flex flex-col z-10">
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-xl font-bold text-green-400">HealthTracker</h1>
        <p className="text-xs text-gray-400 mt-1">Your personal fitness companion</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
              current === item.id
                ? 'bg-green-600 text-white shadow-sm'
                : 'text-gray-300 hover:bg-gray-800 hover:text-white'
            }`}
          >
            <span className="text-lg">{item.icon}</span>
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">Stay consistent. Results follow.</p>
      </div>
    </div>
  );
}
