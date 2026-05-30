import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';

const TEAM = ['Pranav', 'Nicky', 'Colleague'];

function FieldRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 w-48 shrink-0 text-sm">{label}</span>
      <span className="text-gray-800 text-sm">{value}</span>
    </div>
  );
}

export default function PricingTicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Editable fields
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [compucareActionTaken, setCompucareActionTaken] = useState(false);
  const [compucareActionNotes, setCompucareActionNotes] = useState('');

  // Notes
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const fetchTicket = useCallback(async () => {
    try {
      const [ticketRes, notesRes] = await Promise.all([
        api.get(`/tickets/${id}`),
        api.get(`/tickets/${id}/notes`),
      ]);
      const t = ticketRes.data;
      setTicket(t);
      setNotes(notesRes.data);
      setStatus(t.status);
      setPriority(t.priority);
      setAssignedTo(t.assigned_to || '');
      setResolutionSummary(t.resolution_summary || '');
      setCompucareActionTaken(!!t.compucare_action_taken);
      setCompucareActionNotes(t.compucare_action_notes || '');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load ticket');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchTicket(); }, [fetchTicket]);

  const handleSave = async () => {
    setSaveError('');
    setSaveSuccess('');

    if (status === 'Resolved') {
      if (!resolutionSummary.trim()) {
        setSaveError('Resolution summary is required before resolving.');
        return;
      }
      if (!compucareActionTaken) {
        setSaveError('You must confirm Compucare Action Taken before resolving.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        status,
        priority,
        assigned_to: assignedTo || null,
        resolution_summary: resolutionSummary || null,
        compucare_action_taken: compucareActionTaken ? 1 : 0,
        compucare_action_notes: compucareActionNotes || null,
      };
      const res = await api.patch(`/tickets/${id}`, payload);
      setTicket(res.data);
      setSaveSuccess('Changes saved successfully.');
      setTimeout(() => setSaveSuccess(''), 3000);
    } catch (err) {
      setSaveError(err.response?.data?.error || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignSelf = () => {
    setAssignedTo(user.name);
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setAddingNote(true);
    try {
      const res = await api.post(`/tickets/${id}/notes`, { note: newNote });
      setNotes((prev) => [...prev, res.data]);
      setNewNote('');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) return <div className="flex justify-center py-16 text-gray-500">Loading...</div>;
  if (error) return (
    <div className="text-center py-12">
      <p className="text-red-600 mb-4">{error}</p>
      <Link to="/pricing/dashboard" className="text-navy hover:text-gold text-sm">← Back to Dashboard</Link>
    </div>
  );
  if (!ticket) return null;

  const isResolvingNow = status === 'Resolved';

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-2 mb-5 text-sm">
        <Link to="/pricing/dashboard" className="text-navy hover:text-gold">← Dashboard</Link>
        <span className="text-gray-400">/</span>
        <span className="text-gray-600">{ticket.ticket_id}</span>
      </div>

      {ticket.prior_ticket_id && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md text-blue-700 text-sm">
          ℹ This is a reopen of{' '}
          <Link to={`/pricing/tickets/${ticket.prior_ticket_id}`} className="font-semibold underline hover:text-blue-900">
            {ticket.prior_ticket_id}
          </Link>
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Main details */}
        <div className="col-span-2 space-y-4">
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-navy">{ticket.ticket_id}</h1>
                <p className="text-gray-500 text-sm mt-0.5">{ticket.procedure_description}</p>
              </div>
              <div className="flex gap-2">
                <PriorityBadge priority={ticket.priority} />
                <StatusBadge status={ticket.status} />
              </div>
            </div>

            <div className="space-y-2.5 border-t pt-4">
              <FieldRow label="CCSD Code" value={ticket.ccsd_code} />
              <FieldRow label="Issue Type" value={ticket.issue_type} />
              {ticket.payor && <FieldRow label="Payor" value={ticket.payor} />}
              <FieldRow label="Raised By" value={ticket.created_by} />
              <FieldRow label="Raised On" value={new Date(ticket.created_at).toLocaleString('en-GB')} />
              {ticket.resolved_at && (
                <FieldRow label="Resolved On" value={new Date(ticket.resolved_at).toLocaleString('en-GB')} />
              )}
              {ticket.expected_price != null && (
                <FieldRow label="Expected Price" value={`£${ticket.expected_price.toFixed(2)}`} />
              )}
              {ticket.actual_price != null && (
                <FieldRow label="Actual Price" value={`£${ticket.actual_price.toFixed(2)}`} />
              )}
            </div>

            <div className="mt-4 border-t pt-4">
              <p className="text-sm font-medium text-gray-600 mb-1">Description</p>
              <p className="text-gray-800 text-sm whitespace-pre-wrap">{ticket.description}</p>
            </div>

            {ticket.attachment_name && (
              <div className="mt-4 border-t pt-4">
                <p className="text-sm font-medium text-gray-600 mb-1">Attachment</p>
                <a
                  href={`/uploads/${ticket.attachment_path}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-navy hover:text-gold text-sm underline"
                >
                  📎 {ticket.attachment_name}
                </a>
              </div>
            )}
          </div>

          {/* Internal notes */}
          <div className="card">
            <h2 className="text-base font-semibold text-navy mb-4">Internal Notes
              <span className="ml-2 text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{notes.length}</span>
            </h2>

            {notes.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">No notes yet</p>
            ) : (
              <div className="space-y-3 mb-4">
                {notes.map((note) => (
                  <div key={note.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-navy">{note.author}</span>
                      <span className="text-xs text-gray-400">
                        {new Date(note.created_at).toLocaleString('en-GB')}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{note.note}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t pt-3">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add an internal note..."
                rows={3}
                className="input-field resize-none text-sm mb-2"
              />
              <button
                onClick={handleAddNote}
                disabled={addingNote || !newNote.trim()}
                className="btn-primary text-sm"
              >
                {addingNote ? 'Adding...' : 'Add Note'}
              </button>
            </div>
          </div>
        </div>

        {/* Right panel — actions */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-sm font-semibold text-navy mb-4">Ticket Actions</h2>

            {saveError && (
              <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded text-red-600 text-xs">
                {saveError}
              </div>
            )}
            {saveSuccess && (
              <div className="mb-3 p-2.5 bg-green-50 border border-green-200 rounded text-green-600 text-xs">
                ✓ {saveSuccess}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="label text-xs">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field text-sm">
                  <option>Open</option>
                  <option>In Progress</option>
                  <option>Resolved</option>
                </select>
              </div>

              <div>
                <label className="label text-xs">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input-field text-sm">
                  <option>Low</option>
                  <option>Medium</option>
                  <option>Urgent</option>
                </select>
              </div>

              <div>
                <label className="label text-xs">Assigned To</label>
                <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="input-field text-sm">
                  <option value="">Unassigned</option>
                  {TEAM.map((m) => <option key={m}>{m}</option>)}
                </select>
                <button
                  onClick={handleAssignSelf}
                  className="mt-1.5 text-xs text-navy hover:text-gold underline"
                >
                  Assign to me ({user.name})
                </button>
              </div>

              {/* Resolution section */}
              {isResolvingNow && (
                <div className="border-t pt-4 space-y-3">
                  <p className="text-xs font-semibold text-green-700">Resolution Details</p>
                  <div>
                    <label className="label text-xs">Resolution Summary <span className="text-red-500">*</span></label>
                    <textarea
                      value={resolutionSummary}
                      onChange={(e) => setResolutionSummary(e.target.value)}
                      rows={3}
                      className="input-field text-sm resize-none"
                      placeholder="Describe what was done to resolve..."
                    />
                  </div>
                  <div>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={compucareActionTaken}
                        onChange={(e) => setCompucareActionTaken(e.target.checked)}
                        className="mt-0.5 accent-navy"
                      />
                      <span className="text-xs text-gray-700 font-medium">
                        Compucare Action Taken <span className="text-red-500">*</span>
                      </span>
                    </label>
                  </div>
                  {compucareActionTaken && (
                    <div>
                      <label className="label text-xs">Compucare Action Notes</label>
                      <textarea
                        value={compucareActionNotes}
                        onChange={(e) => setCompucareActionNotes(e.target.value)}
                        rows={2}
                        className="input-field text-sm resize-none"
                        placeholder="Notes on Compucare change..."
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Show existing resolution if already resolved and not changing */}
              {ticket.status === 'Resolved' && status !== 'Resolved' && (
                <div className="border-t pt-3">
                  <p className="text-xs text-amber-600 font-medium">⚠ Re-opening a resolved ticket</p>
                </div>
              )}

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full btn-primary text-sm"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

          {/* Existing resolution summary display */}
          {ticket.status === 'Resolved' && ticket.resolution_summary && status !== 'Resolved' === false && (
            <div className="card bg-green-50 border-green-200">
              <p className="text-xs font-semibold text-green-800 mb-1">Resolution Summary</p>
              <p className="text-xs text-green-700">{ticket.resolution_summary}</p>
              {ticket.compucare_action_taken ? (
                <p className="text-xs text-green-700 mt-1.5 font-medium">✓ Compucare action taken</p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
