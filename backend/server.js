const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/weight', require('./routes/weight'));
app.use('/api/calories', require('./routes/calories'));
app.use('/api/workouts', require('./routes/workouts'));
app.use('/api/settings', require('./routes/settings'));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`HealthTracker API running on http://localhost:${PORT}`));
