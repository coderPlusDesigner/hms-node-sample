// Board is a 9-char string, index 0-8, '-' for empty, 'X' or 'O' for filled.

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],           // diagonals
];

function checkWinner(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] !== '-' && board[a] === board[b] && board[b] === board[c]) {
      return board[a]; // 'X' or 'O'
    }
  }
  if (!board.includes('-')) {
    return 'draw';
  }
  return null; // game continues
}

function isValidMove(board, position) {
  return (
    Number.isInteger(position) &&
    position >= 0 &&
    position <= 8 &&
    board[position] === '-'
  );
}

function applyMove(board, position, mark) {
  return board.substring(0, position) + mark + board.substring(position + 1);
}

function generateGameCode() {
  // 6-character alphanumeric code, easy to share verbally or via link
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no O/0/I/1 ambiguity
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

module.exports = {
  checkWinner,
  isValidMove,
  applyMove,
  generateGameCode,
};
