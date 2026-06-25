require('dotenv').config();

const express = require('express');
const path = require('path');

const gamesRouter = require('./src/routes/games');
const leaderboardRouter = require('./src/routes/leaderboard');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'src/public')));

app.use('/api/games', gamesRouter);
app.use('/api/leaderboard', leaderboardRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// cPanel's "Setup Node.js App" injects PORT via env automatically when using
// Phusion Passenger — locally we fall back to 3000.
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Tic-tac-toe server running on port ${PORT}`);
});

module.exports = app;
