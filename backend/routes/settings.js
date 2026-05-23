const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const settings = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
  res.json(settings);
});

router.put('/', (req, res) => {
  const current = db.prepare('SELECT * FROM user_settings WHERE id = 1').get();
  const target_weight = req.body.target_weight !== undefined ? req.body.target_weight : current.target_weight;
  const daily_calorie_goal = req.body.daily_calorie_goal !== undefined ? req.body.daily_calorie_goal : current.daily_calorie_goal;
  const current_plan = req.body.current_plan !== undefined ? req.body.current_plan : current.current_plan;
  db.prepare('UPDATE user_settings SET target_weight = ?, daily_calorie_goal = ?, current_plan = ? WHERE id = 1')
    .run(target_weight, daily_calorie_goal, current_plan);
  res.json({ target_weight, daily_calorie_goal, current_plan });
});

module.exports = router;
