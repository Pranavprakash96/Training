const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

const USERS = [
  { id: 'centre', username: 'centre', password: 'welbeck2024', role: 'centre', name: 'Clinical Centre' },
  { id: 'pranav', username: 'pranav', password: 'pricing2024', role: 'pricing', name: 'Pranav' },
  { id: 'nicky', username: 'nicky', password: 'pricing2024', role: 'pricing', name: 'Nicky' },
  { id: 'colleague', username: 'colleague', password: 'pricing2024', role: 'pricing', name: 'Colleague' },
];

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const user = USERS.find(
    (u) => u.username === username && u.password === password
  );

  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const payload = { id: user.id, username: user.username, role: user.role, name: user.name };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '12h' });

  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role, name: user.name },
  });
});

module.exports = router;
module.exports.USERS = USERS;
