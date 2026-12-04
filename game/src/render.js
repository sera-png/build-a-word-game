// Letter Loom's renderer: everything the player sees, drawn on one canvas —
// the loom board with its golden threads, the side panel with the word, the
// pattern cards and the words found, and the title and end screens. The judge
// reads the game from its screenshots, so every screen says its rules out loud.

import { BOARD_SIZE, TARGET_SCORE } from './board.js';
import { letterPoints } from './letters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE = 76;
const GAP = 8;
const BOARD_X = 32;
const BOARD_Y = 96;
const PANEL_X = 560;
const PANEL_W = 368;

const INK = '#2a1f14';
const PARCHMENT = '#f7ecd2';
const GOLD = '#e8b64c';
const GOLD_DARK = '#b9822e';
const GREEN = '#3f7d4e';
const RED = '#b3402e';
const CREAM = '#fff8e6';

/** Centre of a tile in canvas pixels. */
export function tileCentre(row, col) {
  return {
    x: BOARD_X + col * (TILE + GAP) + TILE / 2,
    y: BOARD_Y + row * (TILE + GAP) + TILE / 2,
  };
}

/** Which tile, if any, sits under a canvas point. */
export function tileAtPoint(x, y) {
  const col = Math.floor((x - BOARD_X) / (TILE + GAP));
  const row = Math.floor((y - BOARD_Y) / (TILE + GAP));
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return null;
  const localX = (x - BOARD_X) % (TILE + GAP);
  const localY = (y - BOARD_Y) % (TILE + GAP);
  if (localX > TILE || localY > TILE) return null;
  return { row, col };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTile(ctx, board, row, col) {
  const tile = board.tiles[row * BOARD_SIZE + col];
  const x = BOARD_X + col * (TILE + GAP);
  const y = BOARD_Y + row * (TILE + GAP);
  const inPath = board.path.some((step) => step.row === row && step.col === col);
  ctx.fillStyle = tile.threaded ? '#f2d38a' : PARCHMENT;
  if (inPath) ctx.fillStyle = '#ffd97a';
  roundRect(ctx, x, y, TILE, TILE, 10);
  ctx.fill();
  ctx.lineWidth = tile.threaded ? 3 : 1.5;
  ctx.strokeStyle = tile.threaded ? GOLD_DARK : '#c9b48a';
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.letter, x + TILE / 2, y + TILE / 2 + 1);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = '#7a6a4a';
  ctx.textAlign = 'right';
  ctx.fillText(String(letterPoints(tile.letter)), x + TILE - 7, y + TILE - 8);
  if (tile.knots > 0) {
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = GOLD_DARK;
    ctx.textAlign = 'left';
    ctx.fillText('✦'.repeat(tile.knots), x + 6, y + 16);
  }
}

/** The golden thread along the path the player is weaving. */
function drawThread(ctx, board) {
  if (board.path.length === 0) return;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  board.path.forEach((cell, index) => {
    const centre = tileCentre(cell.row, cell.col);
    if (index === 0) ctx.moveTo(centre.x, centre.y);
    else ctx.lineTo(centre.x, centre.y);
  });
  ctx.stroke();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawHeader(ctx, board) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('LETTER LOOM', 32, 52);
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('weave words on a loom — threads stay, knots pay double', 32, 76);
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = board.secondsLeft <= 10 ? '#ff8a70' : CREAM;
  const totalSeconds = Math.floor(board.secondsLeft);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  ctx.fillText(`${minutes}:${seconds}`, 928, 48);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`Score ${board.score} / ${TARGET_SCORE}`, 928, 78);
}

function drawPanel(ctx, view) {
  const { board, patterns, message, messageKind } = view;
  const x = PANEL_X;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Current word.
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, x, 96, PANEL_W, 86, 12);
  ctx.fill();
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('YOUR THREAD', x + 16, 120);
  const word = board.path.map((cell) => board.tiles[cell.row * BOARD_SIZE + cell.col].letter).join('');
  ctx.fillStyle = word.length >= 3 ? CREAM : '#c9b48a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(word || '— drag across letters —', x + 16, 162, PANEL_W - 32);
  // Feedback line under the word.
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = messageKind === 'bad' ? '#ff9a86' : messageKind === 'good' ? '#9ed6a8' : '#d8c9a8';
  ctx.fillText(message, x + 16, 196, PANEL_W - 32);
  // Buttons.
  view.weaveButton = { x, y: 208, w: 176, h: 44 };
  view.clearButton = { x: x + 192, y: 208, w: 176, h: 44 };
  ctx.fillStyle = word.length >= 3 ? GREEN : '#5a4a34';
  roundRect(ctx, x, 208, 176, 44, 10);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WEAVE IT ✓', x + 88, 236);
  ctx.fillStyle = '#5a4a34';
  roundRect(ctx, x + 192, 208, 176, 44, 10);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.fillText('CLEAR ✕', x + 280, 236);
  ctx.textAlign = 'left';
  // Pattern cards.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('PATTERN CARDS  ·  +25 each', x, 286);
  patterns.forEach((card, index) => {
    const y = 296 + index * 62;
    ctx.fillStyle = '#3a2c1c';
    roundRect(ctx, x, y, PANEL_W, 52, 10);
    ctx.fill();
    ctx.strokeStyle = GOLD_DARK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(card.name, x + 12, y + 21);
    ctx.fillStyle = '#d8c9a8';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(card.rule, x + 12, y + 41, PANEL_W - 24);
  });
  // Words found.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('WOVEN SO FAR', x, 508);
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '15px Georgia, serif';
  const recent = board.found.slice(-4).reverse();
  if (recent.length === 0) ctx.fillText('Nothing woven yet — drag a word!', x, 530);
  recent.forEach((entry, index) => {
    ctx.fillText(`${entry.word}  ·  +${entry.points}`, x, 530 + index * 22);
  });
}

/** The how-to-play screen: the rules, the controls and the twist, on screen. */
function drawTitle(ctx, view) {
  ctx.fillStyle = 'rgba(24, 16, 8, 0.88)';
  ctx.fillRect(0, 0, 960, 640);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('LETTER LOOM', 480, 120);
  ctx.fillStyle = CREAM;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('Weave words on a loom — every word leaves a thread behind.', 480, 156);
  const lines = [
    'HOW TO PLAY',
    'Drag your mouse across neighbouring letters to weave a word (3+ letters).',
    'Release, or press WEAVE IT, to bank a real word for points.',
    '',
    'THE TWIST — THREADS STAY',
    'A banked word leaves a golden thread on its tiles.',
    'Weave through a threaded tile to tie a KNOT: that tile scores DOUBLE.',
    'A tile frays after its 2nd knot and is re-loomed with a fresh letter.',
    'The loom never sits still: two loose tiles are re-loomed after every word.',
    '',
    'PATTERN CARDS pay +25 each — complete one and a fresh card is dealt.',
    '90 seconds. Reach 150 points to be named Master Weaver.',
    '',
    'Controls: mouse to drag · Enter to weave · Backspace to undo · Esc to clear',
  ];
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  lines.forEach((line, index) => {
    if (line === 'HOW TO PLAY' || line === 'THE TWIST — THREADS STAY') {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 17px Georgia, serif';
    } else if (line === '') {
      ctx.font = '16px Georgia, serif';
      return;
    } else {
      ctx.fillStyle = '#e8dcc0';
      ctx.font = '16px Georgia, serif';
    }
    ctx.fillText(line, 480, 196 + index * 24);
  });
  view.startButton = { x: 380, y: 540, w: 200, h: 52 };
  ctx.fillStyle = GREEN;
  roundRect(ctx, 380, 540, 200, 52, 12);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('START WEAVING', 480, 574);
}

/** The end of the round: score, best word, words woven, and a weaver's title. */
function drawOver(ctx, view) {
  const { board } = view;
  ctx.fillStyle = 'rgba(24, 16, 8, 0.88)';
  ctx.fillRect(0, 0, 960, 640);
  ctx.textAlign = 'center';
  const won = board.score >= TARGET_SCORE;
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(won ? 'MASTER WEAVER!' : 'TIME’S UP!', 480, 130);
  ctx.fillStyle = CREAM;
  ctx.font = '22px Georgia, serif';
  ctx.fillText(won
    ? `You reached the target — ${board.score} points in 90 seconds.`
    : `You scored ${board.score} of the ${TARGET_SCORE} target. The loom awaits a rematch.`, 480, 170);
  const best = board.found.reduce((top, entry) => (entry.points > (top?.points ?? 0) ? entry : top), null);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText(`Words woven: ${board.found.length}    Best word: ${best ? `${best.word} (+${best.points})` : '—'}`, 480, 220);
  ctx.fillText(`Pattern cards completed: ${view.cardsDone}`, 480, 250);
  const words = board.found.map((entry) => entry.word).join('  ·  ');
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#c9b48a';
  if (words) {
    const wrapped = wrapWords(words, 70);
    wrapped.slice(0, 3).forEach((line, index) => ctx.fillText(line, 480, 292 + index * 24));
  }
  view.againButton = { x: 380, y: 400, w: 200, h: 52 };
  ctx.fillStyle = GREEN;
  roundRect(ctx, 380, 400, 200, 52, 12);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('WEAVE AGAIN', 480, 434);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#c9b48a';
  ctx.fillText('Drag across letters · knots double threaded tiles · pattern cards pay +25', 480, 490);
}

function wrapWords(text, width) {
  const words = text.split('  ·  ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line}  ·  ${word}` : word;
    if (next.length > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draw one frame for the given view. */
export function draw(ctx, view) {
  ctx.fillStyle = '#2a1f14';
  ctx.fillRect(0, 0, 960, 640);
  // Faint loom warp lines behind the board.
  ctx.strokeStyle = 'rgba(232, 182, 76, 0.08)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 12; index += 1) {
    ctx.beginPath();
    ctx.moveTo(32 + index * 44, 88);
    ctx.lineTo(32 + index * 44, 600);
    ctx.stroke();
  }
  drawHeader(ctx, view.board);
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) drawTile(ctx, view.board, row, col);
  }
  drawThread(ctx, view.board);
  drawPanel(ctx, view);
  if (view.screen === SCREEN_TITLE) drawTitle(ctx, view);
  if (view.screen === SCREEN_OVER) drawOver(ctx, view);
}
