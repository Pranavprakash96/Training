const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'pricing.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id TEXT UNIQUE NOT NULL,
      ccsd_code TEXT NOT NULL,
      procedure_description TEXT NOT NULL,
      issue_type TEXT NOT NULL,
      payor TEXT,
      description TEXT NOT NULL,
      expected_price REAL,
      actual_price REAL,
      attachment_path TEXT,
      attachment_name TEXT,
      priority TEXT DEFAULT 'Medium',
      status TEXT DEFAULT 'Open',
      assigned_to TEXT,
      resolution_summary TEXT,
      compucare_action_taken INTEGER DEFAULT 0,
      compucare_action_notes TEXT,
      created_by TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      prior_ticket_id TEXT
    );

    CREATE TABLE IF NOT EXISTS internal_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id TEXT NOT NULL,
      author TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function getNextTicketId() {
  const db = getDb();
  const row = db.prepare('SELECT MAX(id) as max_id FROM tickets').get();
  const nextNum = (row.max_id || 0) + 1;
  return `OW-${String(nextNum).padStart(4, '0')}`;
}

module.exports = { getDb, getNextTicketId };
