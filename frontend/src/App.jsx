import { useState, useEffect } from 'react';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import TicketDetail from './pages/TicketDetail';
import InsurerView from './pages/InsurerView';

export default function App() {
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem('adminToken'));
  const [view, setView] = useState(() => {
    // Check if URL has a magic link token
    const path = window.location.pathname;
    const match = path.match(/^\/t\/([a-f0-9-]{36})$/);
    if (match) return { type: 'insurer', token: match[1] };
    const adminMatch = path.match(/^\/admin\/ticket\/(\d+)$/);
    if (adminMatch) return { type: 'adminTicket', id: adminMatch[1] };
    return { type: 'admin' };
  });

  // Handle browser back/forward
  useEffect(() => {
    const handler = () => {
      const path = window.location.pathname;
      const match = path.match(/^\/t\/([a-f0-9-]{36})$/);
      if (match) { setView({ type: 'insurer', token: match[1] }); return; }
      const adminMatch = path.match(/^\/admin\/ticket\/(\d+)$/);
      if (adminMatch) { setView({ type: 'adminTicket', id: adminMatch[1] }); return; }
      setView({ type: 'admin' });
    };
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  const navigate = (newView) => {
    setView(newView);
    if (newView.type === 'insurer') window.history.pushState({}, '', `/t/${newView.token}`);
    else if (newView.type === 'adminTicket') window.history.pushState({}, '', `/admin/ticket/${newView.id}`);
    else window.history.pushState({}, '', '/');
  };

  const handleLogin = (token) => {
    sessionStorage.setItem('adminToken', token);
    setAdminToken(token);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminToken');
    setAdminToken(null);
  };

  if (view.type === 'insurer') {
    return <InsurerView token={view.token} />;
  }

  if (!adminToken) {
    return <AdminLogin onLogin={handleLogin} />;
  }

  if (view.type === 'adminTicket') {
    return (
      <TicketDetail
        ticketId={view.id}
        adminToken={adminToken}
        onBack={() => navigate({ type: 'admin' })}
      />
    );
  }

  return (
    <AdminDashboard
      adminToken={adminToken}
      onLogout={handleLogout}
      onOpenTicket={(id) => navigate({ type: 'adminTicket', id })}
    />
  );
}
