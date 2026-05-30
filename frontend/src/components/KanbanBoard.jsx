import StatusBadge from './StatusBadge';

const STATUS_COLORS = {
  'Draft': 'border-t-slate-400',
  'Sent to Insurer': 'border-t-blue-500',
  'Awaiting Response': 'border-t-amber-500',
  'In Review': 'border-t-purple-500',
  'Agreed': 'border-t-teal-500',
  'Closed': 'border-t-slate-300',
};

export default function KanbanBoard({ grouped, statuses, onOpenTicket }) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {statuses.map(status => (
        <div key={status} className="flex-shrink-0 w-64">
          <div className={`bg-white rounded-xl border-2 border-t-4 border-slate-200 ${STATUS_COLORS[status]} min-h-48`}>
            <div className="px-3 py-2.5 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">{status}</span>
                <span className="text-xs bg-slate-100 text-slate-500 rounded-full px-2 py-0.5 font-medium">
                  {grouped[status]?.length || 0}
                </span>
              </div>
            </div>
            <div className="p-2 space-y-2">
              {(grouped[status] || []).map(ticket => (
                <TicketCard key={ticket.id} ticket={ticket} onClick={() => onOpenTicket(ticket.id)} />
              ))}
              {(grouped[status] || []).length === 0 && (
                <p className="text-xs text-slate-300 text-center py-4">No tickets</p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TicketCard({ ticket, onClick }) {
  const delta = ticket.opening_price && ticket.current_price
    ? ticket.current_price - ticket.opening_price
    : null;

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white hover:bg-slate-50 border border-slate-200 rounded-lg p-3 transition-colors shadow-sm hover:shadow group"
    >
      <div className="flex items-start justify-between gap-1 mb-1.5">
        <span className="font-mono text-xs font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
          {ticket.ccsd_code}
        </span>
        {ticket.proposal_count > 0 && (
          <span className="text-xs text-slate-400">{ticket.proposal_count}r</span>
        )}
      </div>
      <p className="text-xs text-slate-600 line-clamp-2 mb-2">{ticket.description}</p>
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-slate-800">
          {ticket.current_price ? `£${parseFloat(ticket.current_price).toFixed(2)}` : '—'}
        </span>
        {delta !== null && delta !== 0 && (
          <span className={`text-xs font-medium ${delta > 0 ? 'text-green-600' : 'text-red-500'}`}>
            {delta > 0 ? '+' : ''}£{delta.toFixed(2)}
          </span>
        )}
      </div>
      <p className="text-xs text-slate-300 mt-1">
        {new Date(ticket.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
      </p>
    </button>
  );
}
