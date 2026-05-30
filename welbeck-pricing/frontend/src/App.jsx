import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './pages/Login';
import RaiseTicket from './pages/centre/RaiseTicket';
import MyTickets from './pages/centre/MyTickets';
import CentreTicketDetail from './pages/centre/TicketDetail';
import Dashboard from './pages/pricing/Dashboard';
import PricingTicketDetail from './pages/pricing/TicketDetail';
import Export from './pages/pricing/Export';
import Layout from './components/Layout';

function PrivateRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'pricing' ? '/pricing/dashboard' : '/centre/raise'} replace />;
  }
  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'pricing' ? '/pricing/dashboard' : '/centre/raise'} replace /> : <Login />} />

      {/* Centre routes */}
      <Route path="/centre" element={<PrivateRoute role="centre"><Layout /></PrivateRoute>}>
        <Route index element={<Navigate to="raise" replace />} />
        <Route path="raise" element={<RaiseTicket />} />
        <Route path="tickets" element={<MyTickets />} />
        <Route path="tickets/:id" element={<CentreTicketDetail />} />
      </Route>

      {/* Pricing routes */}
      <Route path="/pricing" element={<PrivateRoute role="pricing"><Layout /></PrivateRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tickets/:id" element={<PricingTicketDetail />} />
        <Route path="export" element={<Export />} />
      </Route>

      <Route path="/" element={
        user
          ? <Navigate to={user.role === 'pricing' ? '/pricing/dashboard' : '/centre/raise'} replace />
          : <Navigate to="/login" replace />
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
