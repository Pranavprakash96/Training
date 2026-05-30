const STATUS_STYLES = {
  'Draft': 'bg-slate-100 text-slate-600',
  'Sent to Insurer': 'bg-blue-50 text-blue-700',
  'Awaiting Response': 'bg-amber-50 text-amber-700',
  'In Review': 'bg-purple-50 text-purple-700',
  'Agreed': 'bg-teal-50 text-teal-700',
  'Closed': 'bg-slate-100 text-slate-500',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-600';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {status}
    </span>
  );
}
