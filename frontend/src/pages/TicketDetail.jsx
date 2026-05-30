import { useState, useEffect } from 'react';
import ProposalThread from '../components/ProposalThread';
import StatusBadge from '../components/StatusBadge';

const API = 'http://localhost:3001';

export default function TicketDetail({ ticketId, adminToken, onBack }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showProposal, setShowProposal] = useState(false);
  const [price, setPrice] = useState('');
  const [justification, setJustification] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchTicket = async () => {
    const res = await fetch(`${API}/api/admin/tickets/${ticketId}`, {
      headers: { 'x-admin-token': adminToken },
    });
    const data = await res.json();
    setTicket(data);
    setLoading(false);
  };

  useEffect(() => { fetchTicket(); }, [ticketId]);

  const handleStatusChange = async (status) => {
    await fetch(`${API}/api/admin/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken },
      body: JSON.stringify({ status }),
    });
    fetchTicket();
  };

  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    const res = await fetch(`${API}/api/admin/tickets/${ticketId}/proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken },
      body: JSON.stringify({ price: parseFloat(price), justification }),
    });
    if (res.ok) {
      setShowProposal(false);
      setPrice('');
      setJustification('');
      fetchTicket();
    } else {
      const d = await res.json();
      setError(d.error);
    }
    setSubmitting(false);
  };

  const handleExport = () => {
    window.open(`${API}/api/admin/tickets/${ticketId}/export?token=${adminToken}`, '_blank');
  };

  const copyMagicLink = () => {
    const link = `${window.location.origin}/t/${ticket.magic_link_token}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400">Loading...</div>
  );

  const openingPrice = ticket.proposals[0]?.price;
  const currentPrice = ticket.proposals[ticket.proposals.length - 1]?.price;
  const delta = openingPrice && currentPrice ? currentPrice - openingPrice : null;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="text-slate-400 hover:text-slate-600 transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                  {ticket.ccsd_code}
                </span>
                <StatusBadge status={ticket.status} />
              </div>
              <p className="text-sm text-slate-500 mt-0.5">{ticket.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={copyMagicLink}
              className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-teal-700 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-800 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Opening Price" value={openingPrice ? `£${openingPrice.toFixed(2)}` : '—'} />
          <StatCard label="Current Price" value={currentPrice ? `£${currentPrice.toFixed(2)}` : '—'} accent />
          <StatCard
            label="Movement"
            value={delta !== null ? `${delta >= 0 ? '+' : ''}£${delta.toFixed(2)}` : '—'}
            color={delta === null ? '' : delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-500' : 'text-slate-600'}
          />
          <StatCard label="Rounds" value={ticket.proposals.length} />
        </div>

        {/* Status controls */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Update Status</p>
          <div className="flex flex-wrap gap-2">
            {['Draft', 'Sent to Insurer', 'Awaiting Response', 'In Review', 'Agreed', 'Closed'].map(s => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                  ticket.status === s
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'border-slate-200 text-slate-600 hover:border-teal-400 hover:text-teal-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Add proposal */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          {!showProposal ? (
            <button
              onClick={() => setShowProposal(true)}
              className="flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Submit New Proposal Round
            </button>
          ) : (
            <form onSubmit={handleSubmitProposal} className="space-y-3">
              <p className="text-sm font-medium text-slate-700">New Provider Proposal</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Proposed Price (£)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    placeholder="0.00"
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Justification</label>
                <textarea
                  value={justification}
                  onChange={e => setJustification(e.target.value)}
                  placeholder="Provide reasoning for this price..."
                  required
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                />
              </div>
              {error && <p className="text-red-500 text-xs">{error}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={submitting}
                  className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50">
                  {submitting ? 'Submitting...' : 'Submit Proposal'}
                </button>
                <button type="button" onClick={() => setShowProposal(false)}
                  className="text-slate-500 hover:text-slate-700 text-sm px-4 py-2 rounded-lg hover:bg-slate-100">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Proposal thread */}
        <ProposalThread proposals={ticket.proposals} openingPrice={openingPrice} />
      </div>
    </div>
  );
}

function StatCard({ label, value, accent, color }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">{label}</p>
      <p className={`text-xl font-bold mt-1 ${color || (accent ? 'text-teal-600' : 'text-slate-800')}`}>{value}</p>
    </div>
  );
}
