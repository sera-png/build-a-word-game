// Letter Loom's board: the 6x6 grid of letter tiles, the thread a player weaves
// through it, and the loom's memory — banked words leave their thread on the
// board, and weaving through a threaded tile ties a knot worth double.

import { drawLetter, makeRandom } from './letters.js';
import { scoreWord } from './words.js';

export const BOARD_SIZE = 6;
export const ROUND_SECONDS = 90;
export const TARGET_SCORE = 150;
export const PATTERN_BONUS = 25;
export const MAX_KNOTS = 2;

/** One tile: its letter, its thread, and how many knots it has tied. */
export function makeTile(letter) {
  return { letter, threaded: false, knots: 0 };
}

/** A fresh board of random letters from the given seed. */
export function makeBoard(seed) {
  const random = makeRandom(seed);
  const tiles = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      tiles.push(makeTile(drawLetter(random)));
    }
  }
  return { tiles, random, path: [], found: [], score: 0, secondsLeft: ROUND_SECONDS, over: false };
}

export function tileAt(board, row, col) {
  return board.tiles[row * BOARD_SIZE + col];
}

/** Are two tiles neighbours on the board (including diagonally)? */
export function isNeighbour(a, b) {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr <= 1 && dc <= 1 && !(dr === 0 && dc === 0);
}

/** The word the current path spells, in weave order. */
export function pathWord(board) {
  return board.path.map((cell) => tileAt(board, cell.row, cell.col).letter).join('');
}

/** Try to add a tile to the path: it must neighbour the last tile and be unused. */
export function addToPath(board, row, col) {
  const cell = { row, col };
  if (board.path.some((step) => step.row === row && step.col === col)) return false;
  const last = board.path[board.path.length - 1];
  if (last && !isNeighbour(last, cell)) return false;
  board.path.push(cell);
  return true;
}

/** Drop the last tile from the path (Backspace / undo). */
export function undoPath(board) {
  board.path.pop();
}

/** Clear the current path without banking it. */
export function clearPath(board) {
  board.path = [];
}

/**
 * Bank the current path as a word: score it (knots double their tiles), leave
 * the thread on its tiles, fray any tile that just tied its second knot, and
 * re-loom two random unthreaded tiles so the board never sits still. Returns
 * the banked word and its points, or null when the path is too short.
 */
export function bankPath(board) {
  if (board.path.length < 3) return null;
  const word = pathWord(board);
  const tiles = board.path.map((cell) => tileAt(board, cell.row, cell.col));
  // Thread the tiles first: a tile already threaded ties a knot on this weave,
  // and the knot doubles that tile's points right away.
  for (const tile of tiles) {
    if (tile.threaded) tile.knots += 1;
    tile.threaded = true;
  }
  const points = scoreWord(tiles);
  board.score += points;
  board.found.push({ word, points });
  // Frayed tiles (two knots) are re-loomed with a fresh letter.
  for (const tile of tiles) {
    if (tile.knots >= MAX_KNOTS) {
      tile.letter = drawLetter(board.random);
      tile.threaded = false;
      tile.knots = 0;
    }
  }
  // The loom never sits still: re-loom two random unthreaded tiles.
  const loose = board.tiles.filter((tile) => !tile.threaded);
  for (let count = 0; count < 2 && loose.length > 0; count += 1) {
    const pick = loose.splice(Math.floor(board.random() * loose.length), 1)[0];
    pick.letter = drawLetter(board.random);
  }
  board.path = [];
  return { word, points };
}

/** Seconds left, ticking down; the round ends at zero. */
export function tick(board, seconds) {
  if (board.over) return;
  board.secondsLeft = Math.max(0, board.secondsLeft - seconds);
  if (board.secondsLeft === 0) board.over = true;
}
