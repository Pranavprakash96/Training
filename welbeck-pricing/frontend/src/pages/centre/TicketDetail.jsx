import React, { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import api from '../../utils/api';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';

function FieldRow({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 w-40 shrink-0 text-sm">{label}</span>
      <span className="text-gray-800 text-sm">{value}</span>
    </div>
  );
}

export default function CentreTicketDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const successMsg = location.state?.success;

  useEffect(() => {
    api.get(`/tickets/${id}`)
      .then((res) => setTicket(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load ticket'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex justify-center py-16"><div className="text-gray-500">Loading...</div></div>;
  if (error) return (
    <div className="text-center py-12">
      <p className="text-red-600 mb-4">{error}</p>
      <Link to="/centre/tickets" className="text-navy hover:text-gold text-sm">← Back to My Tickets</Link>
    </div>
  );
  if (!ticket) return null;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-5 text-sm">
        <Link to="/centre/tickets" className="text-navy hover:text-gold">← My Tickets</Link>
        <span className="text-gray-400">/</span>
        <span className="text-gray-600">{ticket.ticket_id}</span>
      </div>

      {successMsg && (
        <div className="mb-5 p-3 bg-green-50 border border-green-200 rounded-md text-green-700 text-sm">
          ✓ {successMsg}
        </div>
      )}

      {ticket.prior_ticket_id && (
        <div className="mb-5 p-3 bg-blue-50 border border-blue-200 rounded-md text-blue-700 text-sm">
          ℹ This ticket is a reopen of <strong>{ticket.prior_ticket_id}</strong>
        </div>
      )}

      <div className="card space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy">{ticket.ticket_id}</h1>
            <p className="text-gray-500 text-sm mt-0.5">{ticket.procedure_description}</p>
          </div>
          <div className="flex gap-2">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
        </div>

        <div className="space-y-3 border-t pt-4">
          <FieldRow label="CCSD Code" value={ticket.ccsd_code} />
          <FieldRow label="Issue Type" value={ticket.issue_type} />
          {ticket.payor && <FieldRow label="Payor" value={ticket.payor} />}
          <FieldRow label="Assigned To" value={ticket.assigned_to || 'Unassigned'} />
          <FieldRow label="Raised" value={new Date(ticket.created_at).toLocaleString('en-GB')} />
          {ticket.resolved_at && (
            <FieldRow label="Resolved" value={new Date(ticket.resolved_at).toLocaleString('en-GB')} />
          )}
          {ticket.expected_price != null && (
            <FieldRow label="Expected Price" value={`£${ticket.expected_price.toFixed(2)}`} />
          )}
          {ticket.actual_price != null && (
            <FieldRow label="Actual Price" value={`£${ticket.actual_price.toFixed(2)}`} />
          )}
        </div>

        <div className="border-t pt-4">
          <p className="text-sm font-medium text-gray-600 mb-1">Description</p>
          <p className="text-gray-800 text-sm whitespace-pre-wrap">{ticket.description}</p>
        </div>

        {ticket.attachment_name && (
          <div className="border-t pt-4">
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

        {ticket.status === 'Resolved' && ticket.resolution_summary && (
          <div className="border-t pt-4 bg-green-50 -mx-6 px-6 pb-0 rounded-b-lg">
            <p className="text-sm font-semibold text-green-800 mb-2">✓ Resolution</p>
            <p className="text-green-700 text-sm whitespace-pre-wrap">{ticket.resolution_summary}</p>
            {ticket.compucare_action_taken ? (
              <p className="text-green-700 text-sm mt-2">
                <strong>Compucare Action Taken</strong>
                {ticket.compucare_action_notes && `: ${ticket.compucare_action_notes}`}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
