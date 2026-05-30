import { useState, useEffect } from 'react';
import KanbanBoard from '../components/KanbanBoard';
import CreateTicketModal from '../components/CreateTicketModal';

const API = 'http://localhost:3001';

const STATUSES = ['Draft', 'Sent to Insurer', 'Awaiting Response', 'In Review', 'Agreed', 'Closed'];

export default function AdminDashboard({ adminToken, onLogout, onOpenTicket }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchTickets = async () => {
    try {
      const res = await fetch(`${API}/api/admin/tickets`, {
        headers: { 'x-admin-token': adminToken },
      });
      const data = await res.json();
      setTickets(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { fetchTickets(); }, []);

  const handleCreated = () => {
    setShowCreate(false);
    fetchTickets();
  };

  const grouped = STATUSES.reduce((acc, s) => {
    acc[s] = tickets.filter(t => t.status === s);
    return acc;
  }, {});

  const activeCount = tickets.filter(t => !['Agreed', 'Closed'].includes(t.status)).length;
  const agreedCount = tickets.filter(t => t.status === 'Agreed').length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-screen-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-800">CCSD Negotiation Portal</h1>
              <p className="text-xs text-slate-400">Provider Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-4 text-sm text-slate-500 mr-4">
              <span><span className="font-semibold text-slate-700">{activeCount}</span> active</span>
              <span><span className="font-semibold text-teal-600">{agreedCount}</span> agreed</span>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Ticket
            </button>
            <button
              onClick={onLogout}
              className="text-sm text-slate-400 hover:text-slate-600 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Board */}
      <div className="max-w-screen-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-400">Loading tickets...</div>
        ) : (
          <KanbanBoard grouped={grouped} statuses={STATUSES} onOpenTicket={onOpenTicket} />
        )}
      </div>

      {showCreate && (
        <CreateTicketModal
          adminToken={adminToken}
          onCreated={handleCreated}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}
