const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const limit = parseInt(req.query.limit) || 30;
  const entries = db.prepare('SELECT * FROM weight_entries ORDER BY date DESC LIMIT ?').all(limit);
  res.json(entries.reverse());
});

router.post('/', (req, res) => {
  const { date, weight, notes = '' } = req.body;
  const result = db.prepare('INSERT INTO weight_entries (date, weight, notes) VALUES (?, ?, ?)').run(date, weight, notes);
  res.json({ id: result.lastInsertRowid, date, weight, notes });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM weight_entries WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
