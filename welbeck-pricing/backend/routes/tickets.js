const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getDb, getNextTicketId } = require('../database');
const { authenticate, requirePricing } = require('../middleware/auth');

const router = express.Router();

// Multer setup
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|csv|txt/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    if (allowed.test(ext)) cb(null, true);
    else cb(new Error('File type not allowed'));
  },
});

// Teams webhook helper
async function sendTeamsNotification(webhookUrl, ticket, isResolved = false) {
  if (!webhookUrl) return;
  try {
    const fetch = require('node-fetch');
    const color = isResolved ? '00CC00' : 'FF6600';
    const title = isResolved
      ? `✅ Ticket Resolved: ${ticket.ticket_id}`
      : `🎫 New Pricing Ticket: ${ticket.ticket_id}`;

    const body = {
      '@type': 'MessageCard',
      '@context': 'http://schema.org/extensions',
      themeColor: color,
      summary: title,
      sections: [
        {
          activityTitle: title,
          facts: [
            { name: 'CCSD Code', value: ticket.ccsd_code },
            { name: 'Procedure', value: ticket.procedure_description },
            { name: 'Issue Type', value: ticket.issue_type },
            { name: 'Priority', value: ticket.priority },
            { name: 'Status', value: ticket.status },
            { name: 'Raised By', value: ticket.created_by },
          ],
        },
      ],
    };

    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error('Teams webhook error:', err.message);
  }
}

// GET /api/tickets?status=&issueType=&payor=&assignedTo=
router.get('/', authenticate, (req, res) => {
  const db = getDb();
  const { status, issueType, payor, assignedTo } = req.query;

  let query = 'SELECT * FROM tickets WHERE 1=1';
  const params = [];

  // Centre users only see their own tickets
  if (req.user.role === 'centre') {
    query += ' AND created_by = ?';
    params.push(req.user.username);
  }

  if (status) { query += ' AND status = ?'; params.push(status); }
  if (issueType) { query += ' AND issue_type = ?'; params.push(issueType); }
  if (payor) { query += ' AND payor = ?'; params.push(payor); }
  if (assignedTo) { query += ' AND assigned_to = ?'; params.push(assignedTo); }

  query += ' ORDER BY created_at DESC';

  try {
    const tickets = db.prepare(query).all(...params);
    res.json(tickets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch tickets' });
  }
});

// GET /api/tickets/check-duplicate?ccsd_code=XX
router.get('/check-duplicate', authenticate, (req, res) => {
  const db = getDb();
  const { ccsd_code } = req.query;

  if (!ccsd_code) return res.status(400).json({ error: 'ccsd_code is required' });

  try {
    const openTicket = db
      .prepare("SELECT * FROM tickets WHERE ccsd_code = ? AND status IN ('Open', 'In Progress') ORDER BY created_at DESC LIMIT 1")
      .get(ccsd_code);

    const resolvedTicket = db
      .prepare("SELECT * FROM tickets WHERE ccsd_code = ? AND status = 'Resolved' ORDER BY resolved_at DESC LIMIT 1")
      .get(ccsd_code);

    res.json({ openTicket: openTicket || null, resolvedTicket: resolvedTicket || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to check duplicates' });
  }
});

// GET /api/tickets/:id
router.get('/:id', authenticate, (req, res) => {
  const db = getDb();
  try {
    let query = 'SELECT * FROM tickets WHERE ticket_id = ?';
    const params = [req.params.id];

    if (req.user.role === 'centre') {
      query += ' AND created_by = ?';
      params.push(req.user.username);
    }

    const ticket = db.prepare(query).get(...params);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    res.json(ticket);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch ticket' });
  }
});

// POST /api/tickets
router.post('/', authenticate, upload.single('attachment'), (req, res) => {
  const db = getDb();
  const {
    ccsd_code,
    procedure_description,
    issue_type,
    payor,
    description,
    expected_price,
    actual_price,
    priority,
    prior_ticket_id,
  } = req.body;

  if (!ccsd_code || !procedure_description || !issue_type || !description) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const ticket_id = getNextTicketId();
    const attachment_path = req.file ? req.file.filename : null;
    const attachment_name = req.file ? req.file.originalname : null;

    const stmt = db.prepare(`
      INSERT INTO tickets (
        ticket_id, ccsd_code, procedure_description, issue_type, payor,
        description, expected_price, actual_price, attachment_path, attachment_name,
        priority, status, created_by, prior_ticket_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?, ?)
    `);

    stmt.run(
      ticket_id,
      ccsd_code.trim(),
      procedure_description.trim(),
      issue_type,
      payor || null,
      description.trim(),
      expected_price ? parseFloat(expected_price) : null,
      actual_price ? parseFloat(actual_price) : null,
      attachment_path,
      attachment_name,
      priority || 'Medium',
      req.user.username,
      prior_ticket_id || null
    );

    const newTicket = db.prepare('SELECT * FROM tickets WHERE ticket_id = ?').get(ticket_id);

    // Send Teams notification
    const webhookUrl = process.env.TEAMS_WEBHOOK_URL;
    sendTeamsNotification(webhookUrl, newTicket, false);

    res.status(201).json(newTicket);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create ticket' });
  }
});

// PATCH /api/tickets/:id
router.patch('/:id', authenticate, requirePricing, (req, res) => {
  const db = getDb();
  const ticket = db.prepare('SELECT * FROM tickets WHERE ticket_id = ?').get(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

  const allowedFields = [
    'status', 'priority', 'assigned_to', 'resolution_summary',
    'compucare_action_taken', 'compucare_action_notes',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  // Validate resolution
  if (updates.status === 'Resolved') {
    if (!updates.resolution_summary && !ticket.resolution_summary) {
      return res.status(400).json({ error: 'Resolution summary is required to resolve a ticket' });
    }
    const compucareChecked =
      updates.compucare_action_taken !== undefined
        ? updates.compucare_action_taken
        : ticket.compucare_action_taken;
    if (!compucareChecked) {
      return res.status(400).json({ error: 'Compucare Action Taken must be confirmed before resolving' });
    }
  }

  updates.updated_at = new Date().toISOString();
  if (updates.status === 'Resolved' && ticket.status !== 'Resolved') {
    updates.resolved_at = new Date().toISOString();
  }

  const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
  const values = [...Object.values(updates), req.params.id];

  try {
    db.prepare(`UPDATE tickets SET ${setClauses} WHERE ticket_id = ?`).run(...values);
    const updated = db.prepare('SELECT * FROM tickets WHERE ticket_id = ?').get(req.params.id);

    if (updates.status === 'Resolved') {
      const resolvedUrl = process.env.TEAMS_WEBHOOK_URL_RESOLVED || process.env.TEAMS_WEBHOOK_URL;
      sendTeamsNotification(resolvedUrl, updated, true);
    }

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update ticket' });
  }
});

// GET /api/tickets/:id/notes
router.get('/:id/notes', authenticate, requirePricing, (req, res) => {
  const db = getDb();
  try {
    const notes = db
      .prepare('SELECT * FROM internal_notes WHERE ticket_id = ? ORDER BY created_at ASC')
      .all(req.params.id);
    res.json(notes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// POST /api/tickets/:id/notes
router.post('/:id/notes', authenticate, requirePricing, (req, res) => {
  const db = getDb();
  const { note } = req.body;

  if (!note || !note.trim()) {
    return res.status(400).json({ error: 'Note text is required' });
  }

  const ticket = db.prepare('SELECT id FROM tickets WHERE ticket_id = ?').get(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

  try {
    const result = db
      .prepare('INSERT INTO internal_notes (ticket_id, author, note) VALUES (?, ?, ?)')
      .run(req.params.id, req.user.name, note.trim());

    const newNote = db.prepare('SELECT * FROM internal_notes WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newNote);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add note' });
  }
});

module.exports = router;
