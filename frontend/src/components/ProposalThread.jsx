export default function ProposalThread({ proposals, openingPrice }) {
  if (!proposals || proposals.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-slate-400 text-sm">
        No proposals yet.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Negotiation History</h3>
      <div className="space-y-0">
        {proposals.map((p, i) => {
          const isProvider = p.submitted_by === 'Provider';
          const delta = i > 0 ? p.price - proposals[i - 1].price : null;
          const fromOpening = openingPrice ? p.price - openingPrice : null;

          return (
            <div key={p.id} className="relative flex gap-4">
              {/* Timeline line */}
              {i < proposals.length - 1 && (
                <div className="absolute left-4 top-8 bottom-0 w-0.5 bg-slate-100" />
              )}

              {/* Avatar */}
              <div className={`relative flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold z-10 ${
                isProvider ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {isProvider ? 'P' : 'I'}
              </div>

              {/* Content */}
              <div className="flex-1 pb-5">
                <div className={`rounded-xl p-4 border ${
                  isProvider
                    ? 'bg-teal-50 border-teal-100'
                    : 'bg-blue-50 border-blue-100'
                }`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className={`text-xs font-semibold ${isProvider ? 'text-teal-700' : 'text-blue-700'}`}>
                        {p.submitted_by} · Round {p.round}
                      </span>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {new Date(p.submitted_at).toLocaleString('en-GB', {
                          day: 'numeric', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold text-slate-800">£{p.price.toFixed(2)}</p>
                      {delta !== null && (
                        <p className={`text-xs font-medium ${delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-500' : 'text-slate-400'}`}>
                          {delta > 0 ? '+' : ''}{delta.toFixed(2)} from prev
                        </p>
                      )}
                      {i > 0 && fromOpening !== null && fromOpening !== 0 && (
                        <p className="text-xs text-slate-400">
                          {fromOpening > 0 ? '+' : ''}£{fromOpening.toFixed(2)} from opening
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{p.justification}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
