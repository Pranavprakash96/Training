import React, { useState, useEffect } from 'react';
import api from '../../utils/api';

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

export default function Export() {
  const [filters, setFilters] = useState({ status: '', issueType: '', payor: '', assignedTo: '' });
  const [includeNotes, setIncludeNotes] = useState(false);
  const [count, setCount] = useState(null);
  const [loadingCount, setLoadingCount] = useState(false);
  const [exporting, setExporting] = useState(false);

  const buildParams = () => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.issueType) params.set('issueType', filters.issueType);
    if (filters.payor) params.set('payor', filters.payor);
    if (filters.assignedTo) params.set('assignedTo', filters.assignedTo);
    return params;
  };

  useEffect(() => {
    setLoadingCount(true);
    const params = buildParams();
    api.get(`/export/count?${params.toString()}`)
      .then((res) => setCount(res.data.count))
      .catch(() => setCount(null))
      .finally(() => setLoadingCount(false));
  }, [filters]); // eslint-disable-line

  const handleFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = buildParams();
      if (includeNotes) params.set('includeNotes', 'true');

      const token = localStorage.getItem('token');
      const response = await fetch(`/api/export/csv?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const date = new Date().toISOString().split('T')[0];
      a.download = `onewelbeck-pricing-export-${date}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy">Export Tickets</h1>
        <p className="text-gray-500 text-sm mt-1">Export ticket data to CSV with optional filters</p>
      </div>

      <div className="card space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Status</label>
            <select value={filters.status} onChange={(e) => handleFilter('status', e.target.value)} className="input-field">
              <option value="">All Status</option>
              <option>Open</option>
              <option>In Progress</option>
              <option>Resolved</option>
            </select>
          </div>

          <div>
            <label className="label">Issue Type</label>
            <select value={filters.issueType} onChange={(e) => handleFilter('issueType', e.target.value)} className="input-field">
              <option value="">All Types</option>
              {ISSUE_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Payor</label>
            <select value={filters.payor} onChange={(e) => handleFilter('payor', e.target.value)} className="input-field">
              <option value="">All Payors</option>
              {PAYORS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Assigned To</label>
            <select value={filters.assignedTo} onChange={(e) => handleFilter('assignedTo', e.target.value)} className="input-field">
              <option value="">Anyone</option>
              {TEAM.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
        </div>

        <div className="border-t pt-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
              className="accent-navy w-4 h-4"
            />
            <span className="text-sm text-gray-700 font-medium">Include internal notes in export</span>
          </label>
          <p className="text-xs text-gray-400 mt-1 ml-7">Notes will be concatenated in the final column</p>
        </div>

        <div className="border-t pt-4 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {loadingCount ? (
              <span className="text-gray-400">Counting...</span>
            ) : count !== null ? (
              <span>
                <strong className="text-navy text-lg">{count}</strong>{' '}
                ticket{count !== 1 ? 's' : ''} will be exported
              </span>
            ) : null}
          </div>

          <button
            onClick={handleExport}
            disabled={exporting || count === 0}
            className="btn-gold flex items-center gap-2"
          >
            {exporting ? (
              <>⏳ Exporting...</>
            ) : (
              <>⬇ Export to CSV</>
            )}
          </button>
        </div>
      </div>

      <div className="mt-5 p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-xs font-semibold text-gray-600 mb-2">Export includes the following columns:</p>
        <p className="text-xs text-gray-500 leading-relaxed">
          Ticket ID · CCSD Code · Procedure Description · Issue Type · Payor · Description ·
          Expected Price · Actual Price · Priority · Status · Assigned To · Resolution Summary ·
          Compucare Action Taken · Compucare Action Notes · Created By · Created At · Updated At ·
          Resolved At · Prior Ticket ID{includeNotes ? ' · Internal Notes' : ''}
        </p>
      </div>
    </div>
  );
}
