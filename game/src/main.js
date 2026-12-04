// Letter Loom's main loop: the screens, the mouse and keyboard, the 90-second
// clock, and the moment a weave is banked — word check, knots, pattern cards,
// and the feedback line that tells the player what just happened.

import { addToPath, bankPath, clearPath, makeBoard, pathWord, tick, undoPath, ROUND_SECONDS } from './board.js';
import { readSeed } from './letters.js';
import { checkPatterns, dealPatterns } from './patterns.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, tileAtPoint } from './render.js';
import { isWord } from './words.js';

const canvas = document.getElementById('loom');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = readSeed();
const board = makeBoard(seed);
const patterns = dealPatterns(board.random);

const view = {
  board,
  patterns,
  screen: SCREEN_TITLE,
  message: 'Drag across neighbouring letters to weave a word.',
  messageKind: '',
  cardsDone: 0,
  weaveButton: null,
  clearButton: null,
  startButton: null,
  againButton: null,
};

let dragging = false;
let lastTick = performance.now();

/** Bank the current path, or explain why it cannot be banked. */
function submitPath() {
  if (board.path.length < 3) {
    view.message = 'A weave needs at least 3 letters.';
    view.messageKind = 'bad';
    clearPath(board);
    return;
  }
  const word = pathWord(board);
  if (!isWord(word)) {
    view.message = `"${word}" is not a word the loom knows — try another weave.`;
    view.messageKind = 'bad';
    status.textContent = `${word} is not a word.`;
    clearPath(board);
    return;
  }
  if (board.found.some((entry) => entry.word === word)) {
    view.message = `"${word}" is already woven — find a fresh word.`;
    view.messageKind = 'bad';
    status.textContent = `${word} is already woven.`;
    clearPath(board);
    return;
  }
  const banked = bankPath(board);
  const { completed, bonus } = checkPatterns(patterns, word, board.random);
  let points = banked.points;
  if (bonus > 0) {
    board.score += bonus;
    points += bonus;
    view.cardsDone += completed.length;
  }
  const cardNames = completed.map((card) => card.name).join(', ');
  view.message = `"${word}" woven! +${points} points${bonus > 0 ? ` — pattern done: ${cardNames} (+${bonus})` : ''}`;
  view.messageKind = 'good';
  status.textContent = `${word} woven for ${points} points. Score ${board.score}.`;
  if (board.score >= 150 && !board.over) {
    view.message += '  Target reached — Master Weaver!';
  }
}

function inside(point, box) {
  return box && point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const point = canvasPoint(event);
  if (view.screen === SCREEN_TITLE) {
    if (inside(point, view.startButton)) {
      view.screen = SCREEN_PLAY;
      view.message = 'Drag across neighbouring letters to weave a word.';
      view.messageKind = '';
    }
    return;
  }
  if (view.screen === SCREEN_OVER) {
    if (inside(point, view.againButton)) restart();
    return;
  }
  if (inside(point, view.weaveButton)) {
    submitPath();
    return;
  }
  if (inside(point, view.clearButton)) {
    clearPath(board);
    view.message = 'Thread cleared — start a new weave.';
    view.messageKind = '';
    return;
  }
  const tile = tileAtPoint(point.x, point.y);
  if (tile) {
    dragging = true;
    addToPath(board, tile.row, tile.col);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging || view.screen !== SCREEN_PLAY) return;
  const point = canvasPoint(event);
  const tile = tileAtPoint(point.x, point.y);
  if (tile) addToPath(board, tile.row, tile.col);
});

canvas.addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  if (view.screen === SCREEN_PLAY && board.path.length > 0) submitPath();
});

window.addEventListener('keydown', (event) => {
  if (view.screen === SCREEN_TITLE && (event.key === 'Enter' || event.key === ' ')) {
    view.screen = SCREEN_PLAY;
    return;
  }
  if (view.screen === SCREEN_OVER && event.key === 'Enter') {
    restart();
    return;
  }
  if (view.screen !== SCREEN_PLAY) return;
  if (event.key === 'Enter') submitPath();
  if (event.key === 'Backspace') undoPath(board);
  if (event.key === 'Escape') {
    clearPath(board);
    view.message = 'Thread cleared — start a new weave.';
    view.messageKind = '';
  }
});

/** A fresh round on the same loom: new board, new cards, clock reset. */
function restart() {
  const fresh = makeBoard(Math.floor(Math.random() * 2147483647) + 1);
  board.tiles = fresh.tiles;
  board.random = fresh.random;
  board.path = [];
  board.found = [];
  board.score = 0;
  board.secondsLeft = ROUND_SECONDS;
  board.over = false;
  patterns.splice(0, patterns.length, ...dealPatterns(board.random));
  view.cardsDone = 0;
  view.screen = SCREEN_PLAY;
  view.message = 'A fresh loom — drag across letters to weave a word.';
  view.messageKind = '';
}

function frame(now) {
  const elapsed = (now - lastTick) / 1000;
  lastTick = now;
  if (view.screen === SCREEN_PLAY && !board.over) {
    tick(board, elapsed);
    if (board.over) view.screen = SCREEN_OVER;
  }
  draw(ctx, view);
  requestAnimationFrame(frame);
}

// A ?shot= scene (start, play or end) stages itself before the first frame,
// so a screenshot is a real game in a real state. See shots.js.
import { stageShot } from './shots.js';
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, board, patterns, view);
  view.screen = staged.screen;
}

requestAnimationFrame(frame);
