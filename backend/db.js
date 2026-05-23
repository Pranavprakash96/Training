const Database = require('better-sqlite3');

const db = new Database('./health.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS weight_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    weight REAL NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS calorie_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    food_name TEXT NOT NULL,
    calories INTEGER NOT NULL,
    quantity REAL DEFAULT 1,
    meal_type TEXT DEFAULT 'snack'
  );

  CREATE TABLE IF NOT EXISTS workout_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    plan_id INTEGER NOT NULL,
    day_name TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    exercises_done TEXT
  );

  CREATE TABLE IF NOT EXISTS user_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    target_weight REAL,
    daily_calorie_goal INTEGER DEFAULT 2000,
    current_plan INTEGER DEFAULT 1
  );
`);

const existing = db.prepare('SELECT id FROM user_settings WHERE id = 1').get();
if (!existing) {
  db.prepare('INSERT INTO user_settings (id, target_weight, daily_calorie_goal, current_plan) VALUES (1, 70, 2000, 1)').run();
}

module.exports = db;
