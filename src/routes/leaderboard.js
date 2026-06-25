const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /api/leaderboard -> top players sorted by wins
router.get('/', async (req, res) => {
  const rows = await db('leaderboard')
    .select('nickname', 'wins', 'losses', 'draws')
    .orderBy('wins', 'desc')
    .limit(20);

  res.json({ leaderboard: rows });
});

module.exports = router;
