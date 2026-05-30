import { useState, useEffect } from 'react';
import ProposalThread from '../components/ProposalThread';
import StatusBadge from '../components/StatusBadge';

const API = 'http://localhost:3001';

export default function InsurerView({ token }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [price, setPrice] = useState('');
  const [justification, setJustification] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    fetch(`${API}/api/tickets/${token}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) setError(data.error);
        else setTicket(data);
        setLoading(false);
      })
      .catch(() => { setError('Failed to load ticket'); setLoading(false); });
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    const res = await fetch(`${API}/api/tickets/${token}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: parseFloat(price), justification }),
    });
    const data = await res.json();
    if (res.ok) {
      setSubmitted(true);
      // Refresh ticket
      const r2 = await fetch(`${API}/api/tickets/${token}`);
      setTicket(await r2.json());
    } else {
      setSubmitError(data.error);
    }
    setSubmitting(false);
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400">Loading...</div>
  );

  if (error) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <p className="text-slate-600 font-medium">Ticket not found</p>
        <p className="text-slate-400 text-sm mt-1">This link may be invalid or expired.</p>
      </div>
    </div>
  );

  const canRespond = !['Agreed', 'Closed'].includes(ticket.status);
  const openingPrice = ticket.proposals[0]?.price;
  const currentPrice = ticket.proposals[ticket.proposals.length - 1]?.price;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-800">CCSD Negotiation Portal</h1>
              <p className="text-xs text-slate-400">Insurer Response View</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Ticket header */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-sm font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                  {ticket.ccsd_code}
                </span>
                <StatusBadge status={ticket.status} />
              </div>
              <h2 className="text-base font-medium text-slate-800">{ticket.description}</h2>
              <p className="text-xs text-slate-400 mt-1">Opened {new Date(ticket.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Current Price</p>
              <p className="text-xl font-bold text-teal-600">{currentPrice ? `£${currentPrice.toFixed(2)}` : '—'}</p>
              {openingPrice && currentPrice !== openingPrice && (
                <p className="text-xs text-slate-400">from £{openingPrice.toFixed(2)}</p>
              )}
            </div>
          </div>
        </div>

        {/* Proposal history */}
        <ProposalThread proposals={ticket.proposals} openingPrice={openingPrice} />

        {/* Response form */}
        {canRespond && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            {submitted ? (
              <div className="text-center py-4">
                <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="font-medium text-slate-700">Response submitted</p>
                <p className="text-sm text-slate-400 mt-1">The provider has been notified of your counter-proposal.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-medium text-slate-700">Submit Counter-Proposal</h3>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Your Proposed Price (£)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    placeholder="0.00"
                    required
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Justification</label>
                  <textarea
                    value={justification}
                    onChange={e => setJustification(e.target.value)}
                    placeholder="Provide your reasoning for this proposed price..."
                    required
                    rows={4}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  />
                </div>
                {submitError && <p className="text-red-500 text-xs">{submitError}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Response'}
                </button>
              </form>
            )}
          </div>
        )}

        {!canRespond && (
          <div className="bg-slate-100 rounded-xl p-4 text-center text-sm text-slate-500">
            This ticket is <strong>{ticket.status}</strong> and no longer accepting responses.
          </div>
        )}
      </div>
    </div>
  );
}
