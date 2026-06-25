const express = require('express');
const db = require('../db');
const {
  checkWinner,
  isValidMove,
  applyMove,
  generateGameCode,
} = require('../gameLogic');

const router = express.Router();

function sanitizeNickname(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().slice(0, 50);
  return trimmed.length > 0 ? trimmed : null;
}

async function recordResult(nickname, outcome) {
  // outcome: 'win' | 'loss' | 'draw'
  const existing = await db('leaderboard').where({ nickname }).first();
  const column = outcome === 'win' ? 'wins' : outcome === 'loss' ? 'losses' : 'draws';

  if (existing) {
    await db('leaderboard')
      .where({ nickname })
      .update({
        [column]: existing[column] + 1,
        updated_at: db.fn.now(),
      });
  } else {
    await db('leaderboard').insert({
      nickname,
      wins: outcome === 'win' ? 1 : 0,
      losses: outcome === 'loss' ? 1 : 0,
      draws: outcome === 'draw' ? 1 : 0,
    });
  }
}

// POST /api/games  { nickname } -> creates a game, returns code + game
router.post('/', async (req, res) => {
  const nickname = sanitizeNickname(req.body.nickname);
  if (!nickname) {
    return res.status(400).json({ error: 'A nickname is required.' });
  }

  let code;
  let attempts = 0;
  // Retry on the rare chance of a code collision
  while (attempts < 5) {
    code = generateGameCode();
    const clash = await db('games').where({ code }).first();
    if (!clash) break;
    attempts += 1;
  }

  const [id] = await db('games').insert({
    code,
    player_x: nickname,
    board: '---------',
    turn: 'X',
    status: 'waiting',
  });

  const game = await db('games').where({ id }).first();
  res.status(201).json({ game });
});

// POST /api/games/:code/join  { nickname } -> joins as player O
router.post('/:code/join', async (req, res) => {
  const nickname = sanitizeNickname(req.body.nickname);
  const { code } = req.params;

  if (!nickname) {
    return res.status(400).json({ error: 'A nickname is required.' });
  }

  const game = await db('games').where({ code }).first();
  if (!game) {
    return res.status(404).json({ error: 'Game not found.' });
  }
  if (game.status !== 'waiting') {
    return res.status(409).json({ error: 'This game already has two players or has finished.' });
  }
  if (game.player_x === nickname) {
    return res.status(400).json({ error: 'Choose a different nickname than the host.' });
  }

  await db('games')
    .where({ code })
    .update({
      player_o: nickname,
      status: 'active',
      updated_at: db.fn.now(),
    });

  const updated = await db('games').where({ code }).first();
  res.json({ game: updated });
});

// GET /api/games/:code -> current state (used for polling)
router.get('/:code', async (req, res) => {
  const game = await db('games').where({ code: req.params.code }).first();
  if (!game) {
    return res.status(404).json({ error: 'Game not found.' });
  }
  res.json({ game });
});

// POST /api/games/:code/move  { nickname, position } -> makes a move
router.post('/:code/move', async (req, res) => {
  const { code } = req.params;
  const nickname = sanitizeNickname(req.body.nickname);
  const position = Number(req.body.position);

  const game = await db('games').where({ code }).first();
  if (!game) {
    return res.status(404).json({ error: 'Game not found.' });
  }
  if (game.status !== 'active') {
    return res.status(409).json({ error: 'Game is not active.' });
  }

  const mark = nickname === game.player_x ? 'X' : nickname === game.player_o ? 'O' : null;
  if (!mark) {
    return res.status(403).json({ error: 'You are not a player in this game.' });
  }
  if (mark !== game.turn) {
    return res.status(409).json({ error: "It's not your turn." });
  }
  if (!isValidMove(game.board, position)) {
    return res.status(400).json({ error: 'Invalid move.' });
  }

  const newBoard = applyMove(game.board, position, mark);
  const result = checkWinner(newBoard);

  const updates = {
    board: newBoard,
    turn: mark === 'X' ? 'O' : 'X',
    updated_at: db.fn.now(),
  };

  if (result === 'X' || result === 'O') {
    const winnerNickname = result === 'X' ? game.player_x : game.player_o;
    const loserNickname = result === 'X' ? game.player_o : game.player_x;
    updates.status = 'finished';
    updates.winner = winnerNickname;
    await recordResult(winnerNickname, 'win');
    await recordResult(loserNickname, 'loss');
  } else if (result === 'draw') {
    updates.status = 'finished';
    updates.winner = 'draw';
    await recordResult(game.player_x, 'draw');
    await recordResult(game.player_o, 'draw');
  }

  await db('games').where({ code }).update(updates);
  const updated = await db('games').where({ code }).first();
  res.json({ game: updated });
});

module.exports = router;
