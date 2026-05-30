const express = require('express');
const router = express.Router();
const db = require('../db');

// Public: get ticket by magic link token
router.get('/:token', (req, res) => {
  const ticket = db.prepare('SELECT * FROM tickets WHERE magic_link_token = ?').get(req.params.token);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const proposals = db.prepare('SELECT * FROM proposals WHERE ticket_id = ? ORDER BY round ASC').all(ticket.id);
  res.json({ ...ticket, proposals });
});

// Public: insurer submits counter-proposal
router.post('/:token/respond', (req, res) => {
  const { price, justification } = req.body;
  if (!price || !justification) return res.status(400).json({ error: 'Missing fields' });

  const ticket = db.prepare('SELECT * FROM tickets WHERE magic_link_token = ?').get(req.params.token);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  if (['Agreed', 'Closed'].includes(ticket.status)) {
    return res.status(400).json({ error: 'Ticket is no longer accepting responses' });
  }

  const lastRound = db.prepare('SELECT MAX(round) as r FROM proposals WHERE ticket_id = ?').get(ticket.id);
  const round = (lastRound.r || 0) + 1;

  db.prepare(`
    INSERT INTO proposals (ticket_id, round, submitted_by, price, justification)
    VALUES (?, ?, 'Insurer', ?, ?)
  `).run(ticket.id, round, price, justification);

  db.prepare(`UPDATE tickets SET status = 'In Review' WHERE id = ?`).run(ticket.id);
  res.json({ success: true });
});

module.exports = router;
