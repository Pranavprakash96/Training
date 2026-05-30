const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'welbeck2024';

// Auth check
router.post('/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    res.json({ success: true, token: 'admin-session' });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

// Middleware: verify admin token
function requireAdmin(req, res, next) {
  const auth = req.headers['x-admin-token'];
  if (auth !== 'admin-session') return res.status(401).json({ error: 'Unauthorized' });
  next();
}

// Get all tickets (with latest proposal price)
router.get('/tickets', requireAdmin, (req, res) => {
  const tickets = db.prepare(`
    SELECT t.*,
      (SELECT price FROM proposals WHERE ticket_id = t.id ORDER BY round DESC LIMIT 1) as current_price,
      (SELECT price FROM proposals WHERE ticket_id = t.id ORDER BY round ASC LIMIT 1) as opening_price,
      (SELECT COUNT(*) FROM proposals WHERE ticket_id = t.id) as proposal_count
    FROM tickets t
    ORDER BY t.created_at DESC
  `).all();
  res.json(tickets);
});

// Create ticket
router.post('/tickets', requireAdmin, (req, res) => {
  const { ccsd_code, description, price, justification } = req.body;
  if (!ccsd_code || !description || !price || !justification) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const token = uuidv4();
  const stmt = db.prepare(`
    INSERT INTO tickets (ccsd_code, description, status, magic_link_token)
    VALUES (?, ?, 'Draft', ?)
  `);
  const result = stmt.run(ccsd_code, description, token);
  const ticketId = result.lastInsertRowid;

  db.prepare(`
    INSERT INTO proposals (ticket_id, round, submitted_by, price, justification)
    VALUES (?, 1, 'Provider', ?, ?)
  `).run(ticketId, price, justification);

  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(ticketId);
  res.json(ticket);
});

// Add proposal round (admin)
router.post('/tickets/:id/proposals', requireAdmin, (req, res) => {
  const { price, justification } = req.body;
  const ticketId = parseInt(req.params.id);
  if (!price || !justification) return res.status(400).json({ error: 'Missing fields' });

  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(ticketId);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

  const lastRound = db.prepare('SELECT MAX(round) as r FROM proposals WHERE ticket_id = ?').get(ticketId);
  const round = (lastRound.r || 0) + 1;

  db.prepare(`
    INSERT INTO proposals (ticket_id, round, submitted_by, price, justification)
    VALUES (?, ?, 'Provider', ?, ?)
  `).run(ticketId, round, price, justification);

  db.prepare(`UPDATE tickets SET status = 'Sent to Insurer' WHERE id = ?`).run(ticketId);
  res.json({ success: true });
});

// Update ticket status
router.patch('/tickets/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  const allowed = ['Draft', 'Sent to Insurer', 'Awaiting Response', 'In Review', 'Agreed', 'Closed'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE tickets SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// Get single ticket with proposals
router.get('/tickets/:id', requireAdmin, (req, res) => {
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Not found' });
  const proposals = db.prepare('SELECT * FROM proposals WHERE ticket_id = ? ORDER BY round ASC').all(req.params.id);
  res.json({ ...ticket, proposals });
});

// Export CSV
router.get('/tickets/:id/export', requireAdmin, (req, res) => {
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Not found' });
  const proposals = db.prepare('SELECT * FROM proposals WHERE ticket_id = ? ORDER BY round ASC').all(req.params.id);

  const rows = [
    ['CCSD Code', 'Description', 'Status', 'Created At'],
    [ticket.ccsd_code, ticket.description, ticket.status, ticket.created_at],
    [],
    ['Round', 'Submitted By', 'Price (£)', 'Justification', 'Date'],
    ...proposals.map(p => [p.round, p.submitted_by, p.price, `"${p.justification.replace(/"/g, '""')}"`, p.submitted_at])
  ];

  const csv = rows.map(r => r.join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="ticket-${ticket.ccsd_code}-${ticket.id}.csv"`);
  res.send(csv);
});

module.exports = router;
