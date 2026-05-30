import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';

const ISSUE_TYPES = [
  'Missing price for a code',
  'Wrong price pulled by Compucare',
  'Payor-specific pricing issue',
  'Other',
];

const PAYORS = [
  'Aviva', 'AXA Health', 'Bupa', 'Cigna', 'Freedom Health',
  'Healix', 'Simplyhealth', 'Vitality', 'WPA', 'Other',
];

const TEAM = ['Pranav', 'Nicky', 'Colleague'];

function ageHours(created_at) {
  return (Date.now() - new Date(created_at).getTime()) / 3600000;
}

function TicketCard({ ticket }) {
  const stale = ticket.status === 'Open' && !ticket.assigned_to && ageHours(ticket.created_at) > 48;

  return (
    <Link
      to={`/pricing/tickets/${ticket.ticket_id}`}
      className={`block bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow border ${
        stale ? 'border-red-400 border-2' : 'border-gray-200'
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="text-navy font-semibold text-sm">{ticket.ticket_id}</span>
        <PriorityBadge priority={ticket.priority} />
      </div>
      <p className="text-gray-600 text-xs font-mono mb-1">{ticket.ccsd_code}</p>
      <p className="text-gray-700 text-xs mb-2 line-clamp-2">{ticket.issue_type}</p>
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>{ticket.assigned_to ? `→ ${ticket.assigned_to}` : <span className="text-amber-500">Unassigned</span>}</span>
        <span>{Math.floor(ageHours(ticket.created_at))}h ago</span>
      </div>
      {stale && (
        <div className="mt-2 text-xs text-red-600 font-medium">⚠ Unassigned &gt;48h</div>
      )}
    </Link>
  );
}

const SORT_OPTIONS = [
  { value: 'created_at_desc', label: 'Newest first' },
  { value: 'created_at_asc', label: 'Oldest first' },
  { value: 'priority_desc', label: 'Priority: Urgent first' },
];

const PRIORITY_ORDER = { Urgent: 0, Medium: 1, Low: 2 };

export default function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('kanban'); // 'kanban' | 'list'
  const [filters, setFilters] = useState({ status: '', issueType: '', payor: '', assignedTo: '' });
  const [sort, setSort] = useState('created_at_desc');

  const fetchTickets = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.issueType) params.set('issueType', filters.issueType);
    if (filters.payor) params.set('payor', filters.payor);
    if (filters.assignedTo) params.set('assignedTo', filters.assignedTo);

    api.get(`/tickets?${params.toString()}`)
      .then((res) => setTickets(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const sortedTickets = [...tickets].sort((a, b) => {
    if (sort === 'created_at_desc') return new Date(b.created_at) - new Date(a.created_at);
    if (sort === 'created_at_asc') return new Date(a.created_at) - new Date(b.created_at);
    if (sort === 'priority_desc') return (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99);
    return 0;
  });

  const handleFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => setFilters({ status: '', issueType: '', payor: '', assignedTo: '' });

  const openTickets = sortedTickets.filter((t) => t.status === 'Open');
  const inProgressTickets = sortedTickets.filter((t) => t.status === 'In Progress');
  const resolvedTickets = sortedTickets.filter((t) => t.status === 'Resolved');

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-navy">Pricing Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">{tickets.length} ticket{tickets.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setView('kanban')}
            className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${view === 'kanban' ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600 border-gray-300 hover:border-navy'}`}
          >
            Kanban
          </button>
          <button
            onClick={() => setView('list')}
            className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${view === 'list' ? 'bg-navy text-white border-navy' : 'bg-white text-gray-600 border-gray-300 hover:border-navy'}`}
          >
            List
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          {view === 'list' && (
            <div>
              <label className="label text-xs">Status</label>
              <select value={filters.status} onChange={(e) => handleFilter('status', e.target.value)} className="input-field text-sm py-1.5 w-36">
                <option value="">All Status</option>
                <option>Open</option>
                <option>In Progress</option>
                <option>Resolved</option>
              </select>
            </div>
          )}
          <div>
            <label className="label text-xs">Issue Type</label>
            <select value={filters.issueType} onChange={(e) => handleFilter('issueType', e.target.value)} className="input-field text-sm py-1.5 w-52">
              <option value="">All Types</option>
              {ISSUE_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">Payor</label>
            <select value={filters.payor} onChange={(e) => handleFilter('payor', e.target.value)} className="input-field text-sm py-1.5 w-36">
              <option value="">All Payors</option>
              {PAYORS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">Assigned To</label>
            <select value={filters.assignedTo} onChange={(e) => handleFilter('assignedTo', e.target.value)} className="input-field text-sm py-1.5 w-36">
              <option value="">Anyone</option>
              {TEAM.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          {view === 'list' && (
            <div>
              <label className="label text-xs">Sort</label>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field text-sm py-1.5 w-44">
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          )}
          {hasFilters && (
            <button onClick={clearFilters} className="text-sm text-gray-500 hover:text-red-500 self-end pb-1.5">
              Clear filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-gray-500">Loading...</div>
      ) : view === 'kanban' ? (
        <KanbanView open={openTickets} inProgress={inProgressTickets} resolved={resolvedTickets} />
      ) : (
        <ListView tickets={sortedTickets} />
      )}
    </div>
  );
}

function KanbanView({ open, inProgress, resolved }) {
  const columns = [
    { key: 'open', label: 'Open', tickets: open, color: 'text-amber-700 bg-amber-50 border-amber-200' },
    { key: 'inProgress', label: 'In Progress', tickets: inProgress, color: 'text-blue-700 bg-blue-50 border-blue-200' },
    { key: 'resolved', label: 'Resolved', tickets: resolved, color: 'text-green-700 bg-green-50 border-green-200' },
  ];

  return (
    <div className="grid grid-cols-3 gap-5">
      {columns.map((col) => (
        <div key={col.key}>
          <div className={`flex items-center justify-between px-3 py-2 rounded-t-lg border ${col.color} mb-2`}>
            <span className="font-semibold text-sm">{col.label}</span>
            <span className="text-xs font-medium px-1.5 py-0.5 rounded-full bg-white/60">{col.tickets.length}</span>
          </div>
          <div className="space-y-3">
            {col.tickets.length === 0 ? (
              <div className="text-center py-6 text-gray-400 text-sm bg-gray-50 rounded-lg border border-dashed border-gray-200">
                No tickets
              </div>
            ) : (
              col.tickets.map((t) => <TicketCard key={t.id} ticket={t} />)
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function ListView({ tickets }) {
  if (tickets.length === 0) {
    return (
      <div className="card text-center py-12 text-gray-500">
        No tickets match the current filters
      </div>
    );
  }

  return (
    <div className="card p-0 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">Ticket ID</th>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">CCSD</th>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">Issue Type</th>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">Payor</th>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">Priority</th>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">Status</th>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">Assigned</th>
            <th className="text-left px-5 py-3 font-semibold text-gray-600">Created</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {tickets.map((t) => {
            const stale = t.status === 'Open' && !t.assigned_to && ageHours(t.created_at) > 48;
            return (
              <tr key={t.id} className={`hover:bg-gray-50 transition-colors ${stale ? 'bg-red-50' : ''}`}>
                <td className="px-5 py-3">
                  <Link to={`/pricing/tickets/${t.ticket_id}`} className="text-navy font-medium hover:text-gold">
                    {t.ticket_id}
                  </Link>
                  {stale && <span className="ml-1 text-red-500 text-xs">⚠</span>}
                </td>
                <td className="px-5 py-3 font-mono text-gray-700">{t.ccsd_code}</td>
                <td className="px-5 py-3 text-gray-600 max-w-xs truncate">{t.issue_type}</td>
                <td className="px-5 py-3 text-gray-500">{t.payor || '—'}</td>
                <td className="px-5 py-3"><PriorityBadge priority={t.priority} /></td>
                <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
                <td className="px-5 py-3 text-gray-500">{t.assigned_to || '—'}</td>
                <td className="px-5 py-3 text-gray-500">
                  {new Date(t.created_at).toLocaleDateString('en-GB')}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
