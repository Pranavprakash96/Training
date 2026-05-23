const express = require('express');
const router = express.Router();
const db = require('../db');

const WORKOUT_PLANS = [
  {
    id: 1,
    name: 'Beginner Full Body',
    level: 'Beginner',
    description: '3 days per week. Build strength and muscle with fundamental compound movements. Perfect for those just starting out.',
    daysPerWeek: 3,
    schedule: {
      Monday: {
        name: 'Full Body A',
        exercises: [
          { name: 'Bodyweight Squat', sets: 3, reps: '12-15', rest: '60s', muscles: 'Quads, Glutes' },
          { name: 'Push-Ups', sets: 3, reps: '8-12', rest: '60s', muscles: 'Chest, Triceps, Shoulders' },
          { name: 'Dumbbell Row', sets: 3, reps: '10-12', rest: '60s', muscles: 'Back, Biceps' },
          { name: 'Glute Bridge', sets: 3, reps: '15', rest: '45s', muscles: 'Glutes, Hamstrings' },
          { name: 'Plank Hold', sets: 3, reps: '30s', rest: '45s', muscles: 'Core' },
        ],
      },
      Wednesday: {
        name: 'Active Recovery / Light Cardio',
        exercises: [
          { name: 'Brisk Walk or Light Jog', sets: 1, reps: '30 min', rest: '-', muscles: 'Cardiovascular' },
          { name: 'Full Body Stretching', sets: 1, reps: '15 min', rest: '-', muscles: 'Flexibility' },
        ],
      },
      Friday: {
        name: 'Full Body B',
        exercises: [
          { name: 'Goblet Squat (Dumbbell)', sets: 3, reps: '12', rest: '60s', muscles: 'Quads, Glutes, Core' },
          { name: 'Incline Push-Up', sets: 3, reps: '10-15', rest: '60s', muscles: 'Upper Chest, Shoulders' },
          { name: 'Resistance Band Row', sets: 3, reps: '12-15', rest: '60s', muscles: 'Back' },
          { name: 'Romanian Deadlift', sets: 3, reps: '10-12', rest: '75s', muscles: 'Hamstrings, Glutes' },
          { name: 'Bicycle Crunches', sets: 3, reps: '20', rest: '30s', muscles: 'Core, Obliques' },
        ],
      },
    },
  },
  {
    id: 2,
    name: 'Intermediate Upper/Lower Split',
    level: 'Intermediate',
    description: '4 days per week. Dedicated upper and lower body days for balanced strength and hypertrophy development.',
    daysPerWeek: 4,
    schedule: {
      Monday: {
        name: 'Upper Body — Strength',
        exercises: [
          { name: 'Barbell Bench Press', sets: 4, reps: '6-8', rest: '90s', muscles: 'Chest, Triceps, Shoulders' },
          { name: 'Bent-Over Barbell Row', sets: 4, reps: '6-8', rest: '90s', muscles: 'Back, Biceps' },
          { name: 'Overhead Press', sets: 3, reps: '8-10', rest: '75s', muscles: 'Shoulders, Triceps' },
          { name: 'Pull-Ups / Lat Pulldown', sets: 3, reps: '8-10', rest: '75s', muscles: 'Back, Biceps' },
          { name: 'Tricep Dips', sets: 3, reps: '10-12', rest: '60s', muscles: 'Triceps, Chest' },
        ],
      },
      Tuesday: {
        name: 'Lower Body — Strength',
        exercises: [
          { name: 'Barbell Back Squat', sets: 4, reps: '6-8', rest: '2min', muscles: 'Quads, Glutes, Core' },
          { name: 'Romanian Deadlift', sets: 4, reps: '8-10', rest: '90s', muscles: 'Hamstrings, Glutes' },
          { name: 'Leg Press', sets: 3, reps: '10-12', rest: '90s', muscles: 'Quads' },
          { name: 'Walking Lunges', sets: 3, reps: '12 each leg', rest: '60s', muscles: 'Quads, Glutes' },
          { name: 'Calf Raises', sets: 4, reps: '15-20', rest: '45s', muscles: 'Calves' },
        ],
      },
      Thursday: {
        name: 'Upper Body — Hypertrophy',
        exercises: [
          { name: 'Incline Dumbbell Press', sets: 4, reps: '10-12', rest: '75s', muscles: 'Upper Chest' },
          { name: 'Cable Row', sets: 4, reps: '10-12', rest: '75s', muscles: 'Back' },
          { name: 'Lateral Raises', sets: 4, reps: '12-15', rest: '45s', muscles: 'Side Delts' },
          { name: 'Barbell Curl', sets: 3, reps: '10-12', rest: '60s', muscles: 'Biceps' },
          { name: 'Skull Crushers', sets: 3, reps: '10-12', rest: '60s', muscles: 'Triceps' },
        ],
      },
      Saturday: {
        name: 'Lower Body — Hypertrophy',
        exercises: [
          { name: 'Leg Press', sets: 4, reps: '12-15', rest: '75s', muscles: 'Quads' },
          { name: 'Leg Curl', sets: 4, reps: '12-15', rest: '60s', muscles: 'Hamstrings' },
          { name: 'Bulgarian Split Squat', sets: 3, reps: '12 each', rest: '90s', muscles: 'Quads, Glutes' },
          { name: 'Hip Thrust', sets: 4, reps: '15', rest: '60s', muscles: 'Glutes' },
          { name: 'Ab Wheel Rollout', sets: 3, reps: '10-12', rest: '60s', muscles: 'Core' },
        ],
      },
    },
  },
  {
    id: 3,
    name: 'Cardio & Core Focus',
    level: 'All Levels',
    description: '5 days per week. Mix of HIIT, steady-state cardio, and core work. Ideal for weight loss and endurance.',
    daysPerWeek: 5,
    schedule: {
      Monday: {
        name: 'HIIT Cardio',
        exercises: [
          { name: 'Jump Rope', sets: 5, reps: '1min on / 30s off', rest: '30s', muscles: 'Full Body' },
          { name: 'Burpees', sets: 4, reps: '10', rest: '45s', muscles: 'Full Body' },
          { name: 'High Knees', sets: 4, reps: '30s', rest: '15s', muscles: 'Cardio, Core' },
          { name: 'Mountain Climbers', sets: 4, reps: '30s', rest: '15s', muscles: 'Core, Shoulders' },
          { name: 'Box Jumps / Step-Ups', sets: 3, reps: '10', rest: '45s', muscles: 'Legs, Power' },
        ],
      },
      Tuesday: {
        name: 'Core Strength',
        exercises: [
          { name: 'Plank Hold', sets: 4, reps: '45-60s', rest: '30s', muscles: 'Core' },
          { name: 'Dead Bug', sets: 3, reps: '10 each side', rest: '30s', muscles: 'Deep Core' },
          { name: 'Russian Twists', sets: 3, reps: '20', rest: '30s', muscles: 'Obliques' },
          { name: 'Hanging Leg Raises', sets: 3, reps: '12', rest: '45s', muscles: 'Lower Abs' },
          { name: 'Side Plank', sets: 3, reps: '30s each side', rest: '30s', muscles: 'Obliques' },
        ],
      },
      Wednesday: {
        name: 'Steady State Cardio',
        exercises: [
          { name: '30-45 min Run / Cycle / Swim', sets: 1, reps: '30-45 min', rest: '-', muscles: 'Cardiovascular' },
          { name: 'Cool-Down Stretch', sets: 1, reps: '10 min', rest: '-', muscles: 'Flexibility' },
        ],
      },
      Thursday: {
        name: 'Core + Upper Body',
        exercises: [
          { name: 'Push-Ups (Wide Grip)', sets: 4, reps: '12-15', rest: '45s', muscles: 'Chest, Triceps' },
          { name: 'Pike Push-Ups', sets: 3, reps: '10', rest: '45s', muscles: 'Shoulders' },
          { name: 'V-Ups', sets: 3, reps: '15', rest: '30s', muscles: 'Core' },
          { name: 'Superman Hold', sets: 3, reps: '12', rest: '30s', muscles: 'Lower Back' },
          { name: 'Hollow Body Hold', sets: 3, reps: '30s', rest: '30s', muscles: 'Core' },
        ],
      },
      Saturday: {
        name: 'Full Body Circuit',
        exercises: [
          { name: 'Squat to Press', sets: 4, reps: '12', rest: '45s', muscles: 'Full Body' },
          { name: 'Renegade Row', sets: 3, reps: '8 each side', rest: '60s', muscles: 'Back, Core' },
          { name: 'Jumping Jacks', sets: 3, reps: '30s', rest: '15s', muscles: 'Cardio' },
          { name: 'Plank to Push-Up', sets: 3, reps: '10', rest: '30s', muscles: 'Core, Chest' },
          { name: 'Lateral Squat Walk', sets: 3, reps: '10 each direction', rest: '30s', muscles: 'Glutes, Quads' },
        ],
      },
    },
  },
];

router.get('/plans', (req, res) => {
  res.json(WORKOUT_PLANS.map(p => ({
    id: p.id,
    name: p.name,
    level: p.level,
    description: p.description,
    daysPerWeek: p.daysPerWeek,
    days: Object.keys(p.schedule),
  })));
});

router.get('/plans/:id', (req, res) => {
  const plan = WORKOUT_PLANS.find(p => p.id === parseInt(req.params.id));
  if (!plan) return res.status(404).json({ error: 'Plan not found' });
  res.json(plan);
});

router.get('/today', (req, res) => {
  const planId = parseInt(req.query.plan_id) || 1;
  const date = req.query.date || new Date().toISOString().split('T')[0];
  const dayOfWeek = new Date(date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });

  const plan = WORKOUT_PLANS.find(p => p.id === planId);
  if (!plan) return res.status(404).json({ error: 'Plan not found' });

  const workout = plan.schedule[dayOfWeek] || null;
  const log = db.prepare('SELECT * FROM workout_logs WHERE date = ? AND plan_id = ?').get(date, planId);

  res.json({
    date,
    day: dayOfWeek,
    plan: { id: plan.id, name: plan.name, level: plan.level },
    workout,
    log: log || null,
  });
});

router.get('/log', (req, res) => {
  const limit = parseInt(req.query.limit) || 30;
  res.json(db.prepare('SELECT * FROM workout_logs ORDER BY date DESC LIMIT ?').all(limit));
});

router.post('/log', (req, res) => {
  const { date, plan_id, day_name, completed, exercises_done } = req.body;
  const existing = db.prepare('SELECT id FROM workout_logs WHERE date = ? AND plan_id = ?').get(date, plan_id);

  if (existing) {
    db.prepare('UPDATE workout_logs SET completed = ?, exercises_done = ?, day_name = ? WHERE id = ?')
      .run(completed ? 1 : 0, JSON.stringify(exercises_done), day_name, existing.id);
    return res.json({ id: existing.id, date, plan_id, day_name, completed, exercises_done });
  }

  const result = db.prepare(
    'INSERT INTO workout_logs (date, plan_id, day_name, completed, exercises_done) VALUES (?, ?, ?, ?, ?)'
  ).run(date, plan_id, day_name, completed ? 1 : 0, JSON.stringify(exercises_done));
  res.json({ id: result.lastInsertRowid, date, plan_id, day_name, completed, exercises_done });
});

module.exports = router;
