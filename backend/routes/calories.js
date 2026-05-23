const express = require('express');
const router = express.Router();
const db = require('../db');

const FOOD_DB = [
  { name: 'Oatmeal (100g)', calories: 71, category: 'breakfast' },
  { name: 'Scrambled Eggs (2 eggs)', calories: 182, category: 'breakfast' },
  { name: 'Banana', calories: 89, category: 'breakfast' },
  { name: 'Greek Yogurt (150g)', calories: 88, category: 'breakfast' },
  { name: 'Whole Wheat Toast (1 slice)', calories: 69, category: 'breakfast' },
  { name: 'Orange Juice (250ml)', calories: 112, category: 'breakfast' },
  { name: 'Avocado Toast', calories: 250, category: 'breakfast' },
  { name: 'Blueberry Muffin', calories: 265, category: 'breakfast' },
  { name: 'Protein Pancakes (3)', calories: 280, category: 'breakfast' },
  { name: 'Grilled Chicken Breast (150g)', calories: 248, category: 'lunch' },
  { name: 'Brown Rice (100g cooked)', calories: 111, category: 'lunch' },
  { name: 'Mixed Salad', calories: 35, category: 'lunch' },
  { name: 'Tuna Sandwich', calories: 310, category: 'lunch' },
  { name: 'Lentil Soup (300ml)', calories: 165, category: 'lunch' },
  { name: 'Quinoa (100g cooked)', calories: 120, category: 'lunch' },
  { name: 'Caesar Salad with Chicken', calories: 420, category: 'lunch' },
  { name: 'Turkey Wrap', calories: 340, category: 'lunch' },
  { name: 'Salmon Fillet (150g)', calories: 280, category: 'dinner' },
  { name: 'Pasta (100g dry)', calories: 371, category: 'dinner' },
  { name: 'Sirloin Steak (200g)', calories: 480, category: 'dinner' },
  { name: 'Stir-fry Vegetables', calories: 120, category: 'dinner' },
  { name: 'Chicken Curry with Rice', calories: 520, category: 'dinner' },
  { name: 'Veggie Burger', calories: 290, category: 'dinner' },
  { name: 'Grilled Salmon + Veggies', calories: 380, category: 'dinner' },
  { name: 'Spaghetti Bolognese', calories: 490, category: 'dinner' },
  { name: 'Apple', calories: 95, category: 'snack' },
  { name: 'Almonds (30g)', calories: 173, category: 'snack' },
  { name: 'Protein Bar', calories: 200, category: 'snack' },
  { name: 'Cottage Cheese (100g)', calories: 98, category: 'snack' },
  { name: 'Rice Cakes (2)', calories: 70, category: 'snack' },
  { name: 'Peanut Butter (2 tbsp)', calories: 188, category: 'snack' },
  { name: 'Mixed Nuts (30g)', calories: 180, category: 'snack' },
  { name: 'Whole Milk (250ml)', calories: 152, category: 'drink' },
  { name: 'Protein Shake', calories: 150, category: 'drink' },
  { name: 'Black Coffee', calories: 2, category: 'drink' },
  { name: 'Green Tea', calories: 2, category: 'drink' },
  { name: 'Sports Drink (500ml)', calories: 135, category: 'drink' },
  { name: 'Banana Smoothie', calories: 210, category: 'drink' },
  { name: 'Orange Juice (250ml)', calories: 112, category: 'drink' },
];

router.get('/foods', (req, res) => {
  const { search } = req.query;
  if (search) {
    return res.json(FOOD_DB.filter(f => f.name.toLowerCase().includes(search.toLowerCase())));
  }
  res.json(FOOD_DB);
});

router.get('/', (req, res) => {
  const { date } = req.query;
  if (date) {
    return res.json(db.prepare('SELECT * FROM calorie_entries WHERE date = ? ORDER BY id ASC').all(date));
  }
  res.json(db.prepare('SELECT * FROM calorie_entries ORDER BY date DESC, id ASC LIMIT 100').all());
});

router.post('/', (req, res) => {
  const { date, food_name, calories, quantity = 1, meal_type = 'snack' } = req.body;
  const result = db.prepare(
    'INSERT INTO calorie_entries (date, food_name, calories, quantity, meal_type) VALUES (?, ?, ?, ?, ?)'
  ).run(date, food_name, parseInt(calories), parseFloat(quantity), meal_type);
  res.json({ id: result.lastInsertRowid, date, food_name, calories: parseInt(calories), quantity: parseFloat(quantity), meal_type });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM calorie_entries WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
