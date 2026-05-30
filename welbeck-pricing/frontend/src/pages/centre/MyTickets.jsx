import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/tickets')
      .then((res) => setTickets(res.data))
      .catch(() => setError('Failed to load tickets'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><div className="text-gray-500">Loading tickets...</div></div>;
  if (error) return <div className="text-red-600 text-center py-8">{error}</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">My Tickets</h1>
          <p className="text-gray-500 text-sm mt-1">{tickets.length} ticket{tickets.length !== 1 ? 's' : ''} raised</p>
        </div>
        <Link to="/centre/raise" className="btn-primary">+ Raise New Ticket</Link>
      </div>

      {tickets.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 text-lg mb-2">No tickets yet</p>
          <p className="text-gray-400 text-sm mb-4">Raise a ticket to get started</p>
          <Link to="/centre/raise" className="btn-primary inline-block">Raise a Ticket</Link>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Ticket ID</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">CCSD Code</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Issue Type</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Priority</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Status</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Raised</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3">
                    <Link to={`/centre/tickets/${t.ticket_id}`} className="text-navy font-medium hover:text-gold">
                      {t.ticket_id}
                    </Link>
                  </td>
                  <td className="px-5 py-3 font-mono text-gray-700">{t.ccsd_code}</td>
                  <td className="px-5 py-3 text-gray-600 max-w-xs truncate">{t.issue_type}</td>
                  <td className="px-5 py-3"><PriorityBadge priority={t.priority} /></td>
                  <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-5 py-3 text-gray-500">
                    {new Date(t.created_at).toLocaleDateString('en-GB')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
