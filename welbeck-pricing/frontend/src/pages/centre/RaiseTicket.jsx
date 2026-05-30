import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import Modal from '../../components/Modal';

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

export default function RaiseTicket() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    ccsd_code: '',
    procedure_description: '',
    issue_type: '',
    payor: '',
    description: '',
    expected_price: '',
    actual_price: '',
    priority: 'Medium',
  });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Duplicate / reopen detection
  const [duplicateModal, setDuplicateModal] = useState(null); // { openTicket, resolvedTicket }
  const [proceedWithDuplicate, setProceedWithDuplicate] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const checkDuplicate = async () => {
    if (!form.ccsd_code.trim()) return;
    try {
      const res = await api.get(`/tickets/check-duplicate?ccsd_code=${encodeURIComponent(form.ccsd_code.trim())}`);
      const { openTicket, resolvedTicket } = res.data;
      if (openTicket || resolvedTicket) {
        setDuplicateModal({ openTicket, resolvedTicket });
        setProceedWithDuplicate(false);
      }
    } catch (err) {
      console.error('Duplicate check failed', err);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.ccsd_code.trim()) e.ccsd_code = 'CCSD Code is required';
    if (!form.procedure_description.trim()) e.procedure_description = 'Procedure description is required';
    if (!form.issue_type) e.issue_type = 'Issue type is required';
    if (form.issue_type === 'Payor-specific pricing issue' && !form.payor) e.payor = 'Payor is required for this issue type';
    if (!form.description.trim()) e.description = 'Description is required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Soft warning for wrong price with no prices
    if (
      form.issue_type === 'Wrong price pulled by Compucare' &&
      !form.expected_price &&
      !form.actual_price
    ) {
      const ok = window.confirm(
        'You have selected "Wrong price pulled by Compucare" but have not entered expected or actual price. Continue anyway?'
      );
      if (!ok) return;
    }

    setSubmitting(true);
    setSubmitError('');

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '') formData.append(k, v);
      });
      if (file) formData.append('attachment', file);

      // Pass prior_ticket_id if this is a reopen
      if (duplicateModal?.resolvedTicket && !duplicateModal?.openTicket) {
        formData.append('prior_ticket_id', duplicateModal.resolvedTicket.ticket_id);
      }

      const res = await api.post('/tickets', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      navigate(`/centre/tickets/${res.data.ticket_id}`, {
        state: { success: `Ticket ${res.data.ticket_id} raised successfully!` },
      });
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Failed to submit ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const isPayorSpecific = form.issue_type === 'Payor-specific pricing issue';

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-navy">Raise a Pricing Ticket</h1>
        <p className="text-gray-500 text-sm mt-1">Submit a new pricing issue to the Pricing Team</p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-6">
        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
            {submitError}
          </div>
        )}

        {/* CCSD Code */}
        <div>
          <label className="label">CCSD Code <span className="text-red-500">*</span></label>
          <input
            type="text"
            name="ccsd_code"
            value={form.ccsd_code}
            onChange={handleChange}
            onBlur={checkDuplicate}
            className={`input-field ${errors.ccsd_code ? 'border-red-400' : ''}`}
            placeholder="e.g. 0101"
          />
          {errors.ccsd_code && <p className="text-red-500 text-xs mt-1">{errors.ccsd_code}</p>}
          {proceedWithDuplicate && (
            <p className="text-amber-600 text-xs mt-1">⚠ Proceeding despite existing ticket for this code.</p>
          )}
        </div>

        {/* Procedure Description */}
        <div>
          <label className="label">Procedure Description <span className="text-red-500">*</span></label>
          <input
            type="text"
            name="procedure_description"
            value={form.procedure_description}
            onChange={handleChange}
            className={`input-field ${errors.procedure_description ? 'border-red-400' : ''}`}
            placeholder="e.g. Total Hip Replacement"
          />
          {errors.procedure_description && <p className="text-red-500 text-xs mt-1">{errors.procedure_description}</p>}
        </div>

        {/* Issue Type */}
        <div>
          <label className="label">Issue Type <span className="text-red-500">*</span></label>
          <select
            name="issue_type"
            value={form.issue_type}
            onChange={handleChange}
            className={`input-field ${errors.issue_type ? 'border-red-400' : ''}`}
          >
            <option value="">Select issue type...</option>
            {ISSUE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          {errors.issue_type && <p className="text-red-500 text-xs mt-1">{errors.issue_type}</p>}
        </div>

        {/* Payor (conditional) */}
        {isPayorSpecific && (
          <div>
            <label className="label">Payor <span className="text-red-500">*</span></label>
            <select
              name="payor"
              value={form.payor}
              onChange={handleChange}
              className={`input-field ${errors.payor ? 'border-red-400' : ''}`}
            >
              <option value="">Select payor...</option>
              {PAYORS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            {errors.payor && <p className="text-red-500 text-xs mt-1">{errors.payor}</p>}
          </div>
        )}

        {/* Description */}
        <div>
          <label className="label">Description of Issue <span className="text-red-500">*</span></label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={4}
            className={`input-field resize-none ${errors.description ? 'border-red-400' : ''}`}
            placeholder="Describe the pricing issue in detail..."
          />
          {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
        </div>

        {/* Price fields */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Expected Price (£)</label>
            <input
              type="number"
              name="expected_price"
              value={form.expected_price}
              onChange={handleChange}
              className="input-field"
              placeholder="0.00"
              min="0"
              step="0.01"
            />
          </div>
          <div>
            <label className="label">Actual Price Pulled (£)</label>
            <input
              type="number"
              name="actual_price"
              value={form.actual_price}
              onChange={handleChange}
              className="input-field"
              placeholder="0.00"
              min="0"
              step="0.01"
            />
          </div>
        </div>

        {/* Priority */}
        <div>
          <label className="label">Priority</label>
          <select
            name="priority"
            value={form.priority}
            onChange={handleChange}
            className="input-field"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>

        {/* File upload */}
        <div>
          <label className="label">Attachment (optional)</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary text-sm"
          >
            {file ? `📎 ${file.name}` : 'Choose file...'}
          </button>
          {file && (
            <button
              type="button"
              onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
              className="ml-2 text-red-500 text-xs hover:text-red-700"
            >
              Remove
            </button>
          )}
          <p className="text-gray-400 text-xs mt-1">Max 10MB · PDF, Word, Excel, images</p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/centre/tickets')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </div>
      </form>

      {/* Duplicate warning modal */}
      <Modal
        isOpen={!!duplicateModal && !proceedWithDuplicate}
        onClose={() => setDuplicateModal(null)}
        title="Existing Ticket Found"
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setDuplicateModal(null)}
            >
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                setProceedWithDuplicate(true);
                setDuplicateModal(null);
              }}
            >
              Proceed Anyway
            </button>
          </>
        }
      >
        {duplicateModal?.openTicket && (
          <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-md">
            <p className="font-medium text-amber-800 mb-1">⚠ Open ticket already exists for this code</p>
            <p className="text-sm text-amber-700">
              <strong>{duplicateModal.openTicket.ticket_id}</strong> —{' '}
              {duplicateModal.openTicket.issue_type} · Status: {duplicateModal.openTicket.status}
            </p>
            <p className="text-sm text-amber-600 mt-1">
              Raised: {new Date(duplicateModal.openTicket.created_at).toLocaleDateString('en-GB')}
            </p>
          </div>
        )}
        {duplicateModal?.resolvedTicket && !duplicateModal?.openTicket && (
          <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="font-medium text-blue-800 mb-1">ℹ Previously resolved ticket found</p>
            <p className="text-sm text-blue-700">
              <strong>{duplicateModal.resolvedTicket.ticket_id}</strong> was resolved on{' '}
              {new Date(duplicateModal.resolvedTicket.resolved_at).toLocaleDateString('en-GB')}.
            </p>
            <p className="text-sm text-blue-600 mt-1">
              If you proceed, this new ticket will be linked as a reopen of {duplicateModal.resolvedTicket.ticket_id}.
            </p>
          </div>
        )}
        <p className="text-gray-600 text-sm mt-2">Do you want to proceed with creating a new ticket?</p>
      </Modal>
    </div>
  );
}
