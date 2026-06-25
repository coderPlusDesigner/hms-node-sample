(() => {
  'use strict';

  const POLL_INTERVAL_MS = 1500;

  const state = {
    nickname: null,
    code: null,
    mark: null, // 'X' or 'O' — which mark this browser is playing
    pollHandle: null,
  };

  // ---------- Element refs ----------
  const screens = {
    start: document.getElementById('screen-start'),
    waiting: document.getElementById('screen-waiting'),
    game: document.getElementById('screen-game'),
    leaderboard: document.getElementById('screen-leaderboard'),
  };

  const nicknameInput = document.getElementById('nickname-input');
  const joinCodeInput = document.getElementById('join-code-input');
  const startError = document.getElementById('start-error');

  const waitingCodeEl = document.getElementById('waiting-code');
  const copyConfirm = document.getElementById('copy-confirm');

  const boardEl = document.getElementById('board');
  const turnBanner = document.getElementById('turn-banner');
  const resultBanner = document.getElementById('result-banner');
  const postGameActions = document.getElementById('post-game-actions');
  const playerXLabel = document.getElementById('player-x-label');
  const playerOLabel = document.getElementById('player-o-label');

  const leaderboardBody = document.getElementById('leaderboard-body');
  const leaderboardEmpty = document.getElementById('leaderboard-empty');

  const connStatus = document.getElementById('conn-status');

  // ---------- Helpers ----------
  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      el.hidden = key !== name;
    });
  }

  function setError(msg) {
    if (msg) {
      startError.textContent = msg;
      startError.hidden = false;
    } else {
      startError.hidden = true;
    }
  }

  async function api(path, options = {}) {
    const res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.error || 'Something went wrong.');
      err.status = res.status;
      throw err;
    }
    connStatus.classList.remove('is-offline');
    return body;
  }

  function xSvg() {
    return `<svg viewBox="0 0 100 100" class="cell-mark"><path d="M20 20 L80 80"/><path d="M80 20 L20 80"/></svg>`;
  }
  function oSvg() {
    return `<svg viewBox="0 0 100 100" class="cell-mark"><circle cx="50" cy="50" r="32"/></svg>`;
  }

  // ---------- Rendering ----------
  function renderBoard(game) {
    boardEl.innerHTML = '';
    const board = game.board.split('');

    board.forEach((mark, idx) => {
      const cell = document.createElement('button');
      cell.className = 'cell';
      cell.type = 'button';
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', `Cell ${idx + 1}`);

      if (mark === 'X') {
        cell.classList.add('cell--x', 'is-filled');
        cell.innerHTML = xSvg();
        cell.disabled = true;
      } else if (mark === 'O') {
        cell.classList.add('cell--o', 'is-filled');
        cell.innerHTML = oSvg();
        cell.disabled = true;
      } else {
        const canPlay =
          game.status === 'active' &&
          game.turn === state.mark;
        cell.disabled = !canPlay;
        if (canPlay) {
          cell.addEventListener('click', () => makeMove(idx));
        }
      }
      boardEl.appendChild(cell);
    });
  }

  function renderHeader(game) {
    playerXLabel.querySelector('.scoreline__name').textContent = game.player_x || '—';
    playerOLabel.querySelector('.scoreline__name').textContent = game.player_o || 'waiting…';

    playerXLabel.classList.toggle('is-active', game.status === 'active' && game.turn === 'X');
    playerOLabel.classList.toggle('is-active', game.status === 'active' && game.turn === 'O');

    if (game.status === 'active') {
      const whoseTurn = game.turn === state.mark ? 'Your move' : `Waiting on ${game.turn === 'X' ? game.player_x : game.player_o}`;
      turnBanner.textContent = whoseTurn;
    } else if (game.status === 'waiting') {
      turnBanner.textContent = 'Waiting for an opponent to join…';
    } else {
      turnBanner.textContent = '';
    }
  }

  function renderResult(game) {
    if (game.status !== 'finished') {
      resultBanner.hidden = true;
      postGameActions.hidden = true;
      return;
    }
    resultBanner.hidden = false;
    postGameActions.hidden = false;

    if (game.winner === 'draw') {
      resultBanner.textContent = "It's a draw.";
      resultBanner.className = 'result-banner is-draw';
    } else {
      const youWon = game.winner === state.nickname;
      resultBanner.textContent = youWon ? 'You win! 🎉' : `${game.winner} wins.`;
      resultBanner.className = 'result-banner is-win';
    }
  }

  function renderGame(game) {
    renderHeader(game);
    renderBoard(game);
    renderResult(game);
  }

  // ---------- Polling ----------
  function startPolling() {
    stopPolling();
    state.pollHandle = setInterval(async () => {
      try {
        const { game } = await api(`/games/${state.code}`);
        handleGameUpdate(game);
      } catch (err) {
        connStatus.classList.add('is-offline');
      }
    }, POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (state.pollHandle) {
      clearInterval(state.pollHandle);
      state.pollHandle = null;
    }
  }

  function handleGameUpdate(game) {
    if (game.status === 'waiting') {
      showScreen('waiting');
      waitingCodeEl.textContent = game.code;
    } else {
      showScreen('game');
      renderGame(game);
      if (game.status === 'finished') {
        stopPolling();
      }
    }
  }

  // ---------- Actions ----------
  async function createGame() {
    setError(null);
    const nickname = nicknameInput.value.trim();
    if (!nickname) {
      setError('Enter a name to start.');
      return;
    }
    try {
      const { game } = await api('/games', {
        method: 'POST',
        body: JSON.stringify({ nickname }),
      });
      state.nickname = nickname;
      state.code = game.code;
      state.mark = 'X';
      handleGameUpdate(game);
      startPolling();
    } catch (err) {
      setError(err.message);
    }
  }

  async function joinGame() {
    setError(null);
    const nickname = nicknameInput.value.trim();
    const code = joinCodeInput.value.trim().toUpperCase();
    if (!nickname) {
      setError('Enter a name to join.');
      return;
    }
    if (!code) {
      setError('Enter a game code to join.');
      return;
    }
    try {
      const { game } = await api(`/games/${code}/join`, {
        method: 'POST',
        body: JSON.stringify({ nickname }),
      });
      state.nickname = nickname;
      state.code = code;
      state.mark = 'O';
      handleGameUpdate(game);
      startPolling();
    } catch (err) {
      setError(err.message);
    }
  }

  async function makeMove(position) {
    try {
      const { game } = await api(`/games/${state.code}/move`, {
        method: 'POST',
        body: JSON.stringify({ nickname: state.nickname, position }),
      });
      handleGameUpdate(game);
    } catch (err) {
      // A failed move (e.g. stale turn) just gets corrected on next poll
      console.warn(err.message);
    }
  }

  async function loadLeaderboard() {
    try {
      const { leaderboard } = await api('/leaderboard');
      leaderboardBody.innerHTML = '';
      if (leaderboard.length === 0) {
        leaderboardEmpty.hidden = false;
      } else {
        leaderboardEmpty.hidden = true;
        leaderboard.forEach((row) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `<td>${escapeHtml(row.nickname)}</td><td>${row.wins}</td><td>${row.losses}</td><td>${row.draws}</td>`;
          leaderboardBody.appendChild(tr);
        });
      }
    } catch (err) {
      leaderboardEmpty.hidden = false;
      leaderboardEmpty.textContent = 'Could not load the leaderboard right now.';
    }
    showScreen('leaderboard');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function resetToStart() {
    stopPolling();
    state.code = null;
    state.mark = null;
    setError(null);
    showScreen('start');
  }

  function buildInviteLink(code) {
    const url = new URL(window.location.href);
    url.search = `?join=${code}`;
    return url.toString();
  }

  // ---------- Wire up events ----------
  document.getElementById('btn-create').addEventListener('click', createGame);
  document.getElementById('btn-join').addEventListener('click', joinGame);
  document.getElementById('btn-play-again').addEventListener('click', resetToStart);
  document.getElementById('btn-show-leaderboard').addEventListener('click', loadLeaderboard);
  document.getElementById('btn-back-from-leaderboard').addEventListener('click', () => showScreen('start'));

  document.getElementById('btn-copy-link').addEventListener('click', async () => {
    const link = buildInviteLink(state.code);
    try {
      await navigator.clipboard.writeText(link);
      copyConfirm.hidden = false;
      setTimeout(() => { copyConfirm.hidden = true; }, 2000);
    } catch {
      // Clipboard API may be unavailable (e.g. non-HTTPS); fail silently.
    }
  });

  joinCodeInput.addEventListener('input', () => {
    joinCodeInput.value = joinCodeInput.value.toUpperCase();
  });

  // Auto-fill join code from ?join=CODE in URL (from shared invite link)
  const params = new URLSearchParams(window.location.search);
  const joinParam = params.get('join');
  if (joinParam) {
    joinCodeInput.value = joinParam.toUpperCase();
  }

  showScreen('start');
})();
