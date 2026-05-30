const express = require('express');
const { getDb } = require('../database');
const { authenticate, requirePricing } = require('../middleware/auth');

const router = express.Router();

function escapeCsv(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

router.get('/csv', authenticate, requirePricing, (req, res) => {
  const db = getDb();
  const { status, issueType, payor, assignedTo, includeNotes } = req.query;

  let query = 'SELECT * FROM tickets WHERE 1=1';
  const params = [];

  if (status) { query += ' AND status = ?'; params.push(status); }
  if (issueType) { query += ' AND issue_type = ?'; params.push(issueType); }
  if (payor) { query += ' AND payor = ?'; params.push(payor); }
  if (assignedTo) { query += ' AND assigned_to = ?'; params.push(assignedTo); }

  query += ' ORDER BY created_at DESC';

  try {
    const tickets = db.prepare(query).all(...params);

    const headers = [
      'Ticket ID', 'CCSD Code', 'Procedure Description', 'Issue Type', 'Payor',
      'Description', 'Expected Price', 'Actual Price', 'Priority', 'Status',
      'Assigned To', 'Resolution Summary', 'Compucare Action Taken', 'Compucare Action Notes',
      'Created By', 'Created At', 'Updated At', 'Resolved At', 'Prior Ticket ID',
    ];

    if (includeNotes === 'true') headers.push('Internal Notes');

    let csv = headers.map(escapeCsv).join(',') + '\n';

    for (const ticket of tickets) {
      const row = [
        ticket.ticket_id,
        ticket.ccsd_code,
        ticket.procedure_description,
        ticket.issue_type,
        ticket.payor,
        ticket.description,
        ticket.expected_price,
        ticket.actual_price,
        ticket.priority,
        ticket.status,
        ticket.assigned_to,
        ticket.resolution_summary,
        ticket.compucare_action_taken ? 'Yes' : 'No',
        ticket.compucare_action_notes,
        ticket.created_by,
        ticket.created_at,
        ticket.updated_at,
        ticket.resolved_at,
        ticket.prior_ticket_id,
      ];

      if (includeNotes === 'true') {
        const notes = db
          .prepare('SELECT author, note, created_at FROM internal_notes WHERE ticket_id = ? ORDER BY created_at ASC')
          .all(ticket.ticket_id);
        const notesStr = notes.map((n) => `[${n.author} @ ${n.created_at}]: ${n.note}`).join(' | ');
        row.push(notesStr);
      }

      csv += row.map(escapeCsv).join(',') + '\n';
    }

    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="onewelbeck-pricing-export-${date}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to export CSV' });
  }
});

// GET /api/export/count — returns count of filtered tickets
router.get('/count', authenticate, requirePricing, (req, res) => {
  const db = getDb();
  const { status, issueType, payor, assignedTo } = req.query;

  let query = 'SELECT COUNT(*) as count FROM tickets WHERE 1=1';
  const params = [];

  if (status) { query += ' AND status = ?'; params.push(status); }
  if (issueType) { query += ' AND issue_type = ?'; params.push(issueType); }
  if (payor) { query += ' AND payor = ?'; params.push(payor); }
  if (assignedTo) { query += ' AND assigned_to = ?'; params.push(assignedTo); }

  try {
    const result = db.prepare(query).get(...params);
    res.json({ count: result.count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get count' });
  }
});

module.exports = router;
