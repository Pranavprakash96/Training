import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `px-4 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive ? 'bg-gold text-white' : 'text-gray-300 hover:bg-navy-light hover:text-white'
    }`;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-navy shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2">
                <span className="text-white font-bold text-lg">OneWelbeck</span>
                <span className="text-gold font-bold text-lg">Pricing</span>
              </div>
              <div className="flex items-center gap-2">
                {user?.role === 'centre' && (
                  <>
                    <NavLink to="/centre/raise" className={navLinkClass}>Raise Ticket</NavLink>
                    <NavLink to="/centre/tickets" className={navLinkClass}>My Tickets</NavLink>
                  </>
                )}
                {user?.role === 'pricing' && (
                  <>
                    <NavLink to="/pricing/dashboard" className={navLinkClass}>Dashboard</NavLink>
                    <NavLink to="/pricing/export" className={navLinkClass}>Export</NavLink>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-gray-300 text-sm">
                {user?.name}
                <span className="ml-2 text-xs bg-gold/20 text-gold-light px-2 py-0.5 rounded-full capitalize">
                  {user?.role}
                </span>
              </span>
              <button
                onClick={handleLogout}
                className="text-gray-300 hover:text-white text-sm px-3 py-1.5 rounded border border-gray-600 hover:border-gray-400 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
