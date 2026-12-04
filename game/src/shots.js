// Letter Loom's screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh board with a fixed seed, steered by a
// simple autopilot that weaves the best word it can find, so the frame is what
// a short game really looks like and the same seed always gives the same frame.

import { addToPath, bankPath, tileAt } from './board.js';
import { checkPatterns } from './patterns.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { isWord, WORD_LIST, WORD_PREFIXES } from './words.js';

const PLAY_WEAVES = 5;
const END_WEAVES = 14;

/** Every word the board can currently weave, longest first. */
function findWeaves(board) {
  const found = new Set();
  const size = 6;
  const walk = (row, col, path, word) => {
    if (word.length >= 3 && isWord(word)) found.add(word);
    if (word.length >= 8) return;
    if (!WORD_PREFIXES.has(word)) return;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nextRow = row + dr;
        const nextCol = col + dc;
        if (nextRow < 0 || nextRow >= size || nextCol < 0 || nextCol >= size) continue;
        if (path.some((step) => step.row === nextRow && step.col === nextCol)) continue;
        path.push({ row: nextRow, col: nextCol });
        walk(nextRow, nextCol, path, word + tileAt(board, nextRow, nextCol).letter);
        path.pop();
      }
    }
  };
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      walk(row, col, [{ row, col }], tileAt(board, row, col).letter);
    }
  }
  return [...found]
    .filter((word) => !board.found.some((entry) => entry.word === word))
    .sort((a, b) => b.length - a.length || a.localeCompare(b));
}

/** Weave one word on the board: find the path for it, bank it, pay its cards. */
function weaveWord(board, patterns, view, word) {
  const size = 6;
  const path = [];
  const search = (row, col, index) => {
    path.push({ row, col });
    if (index === word.length - 1) return true;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nextRow = row + dr;
        const nextCol = col + dc;
        if (nextRow < 0 || nextRow >= size || nextCol < 0 || nextCol >= size) continue;
        if (path.some((step) => step.row === nextRow && step.col === nextCol)) continue;
        if (tileAt(board, nextRow, nextCol).letter !== word[index + 1]) continue;
        if (search(nextRow, nextCol, index + 1)) return true;
      }
    }
    path.pop();
    return false;
  };
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (tileAt(board, row, col).letter !== word[0]) continue;
      path.length = 0;
      if (search(row, col, 0)) {
        board.path = [...path];
        const banked = bankPath(board);
        const { completed, bonus } = checkPatterns(patterns, word, board.random);
        if (bonus > 0) {
          board.score += bonus;
          view.cardsDone += completed.length;
        }
        view.message = `"${word}" woven! +${banked.points + bonus} points${bonus > 0 ? ` — pattern done: ${completed.map((card) => card.name).join(', ')} (+${bonus})` : ''}`;
        view.messageKind = 'good';
        return true;
      }
    }
  }
  return false;
}

/**
 * Set the board to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, board, patterns, view) {
  if (name !== 'play' && name !== 'end') {
    // Title screen over a fresh board, with one word half-woven for the cover.
    const weaves = findWeaves(board);
    if (weaves.length > 0) {
      const word = weaves[0];
      const size = 6;
      const path = [];
      const search = (row, col, index) => {
        path.push({ row, col });
        if (index === 2) return true;
        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            if (dr === 0 && dc === 0) continue;
            const nextRow = row + dr;
            const nextCol = col + dc;
            if (nextRow < 0 || nextRow >= size || nextCol < 0 || nextCol >= size) continue;
            if (path.some((step) => step.row === nextRow && step.col === nextCol)) continue;
            if (tileAt(board, nextRow, nextCol).letter !== word[index + 1]) continue;
            if (search(nextRow, nextCol, index + 1)) return true;
          }
        }
        path.pop();
        return false;
      };
      for (let row = 0; row < size && path.length < 3; row += 1) {
        for (let col = 0; col < size && path.length < 3; col += 1) {
          if (tileAt(board, row, col).letter !== word[0]) continue;
          path.length = 0;
          search(row, col, 0);
        }
      }
      board.path = path.slice(0, 3);
    }
    return { screen: SCREEN_TITLE };
  }
  const count = name === 'end' ? END_WEAVES : PLAY_WEAVES;
  for (let round = 0; round < count; round += 1) {
    const weaves = findWeaves(board);
    if (weaves.length === 0) break;
    // The autopilot prefers long words, and words that finish a pattern card.
    const scored = weaves.map((word) => {
      let bonus = 0;
      for (const card of patterns) if (card.test(word)) bonus += 25;
      return { word, value: word.length * 10 + bonus };
    });
    scored.sort((a, b) => b.value - a.value);
    if (!weaveWord(board, patterns, view, scored[0].word)) break;
  }
  if (name === 'end') {
    board.secondsLeft = 0;
    board.over = true;
    return { screen: SCREEN_OVER };
  }
  // Mid-play: a fresh weave is half-drawn so the thread shows in the frame.
  const weaves = findWeaves(board);
  if (weaves.length > 0) {
    const word = weaves[0];
    const size = 6;
    const path = [];
    const search = (row, col, index) => {
      path.push({ row, col });
      if (index === Math.min(3, word.length - 1)) return true;
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const nextRow = row + dr;
          const nextCol = col + dc;
          if (nextRow < 0 || nextRow >= size || nextCol < 0 || nextCol >= size) continue;
          if (path.some((step) => step.row === nextRow && step.col === nextCol)) continue;
          if (tileAt(board, nextRow, nextCol).letter !== word[index + 1]) continue;
          if (search(nextRow, nextCol, index + 1)) return true;
        }
      }
      path.pop();
      return false;
    };
    for (let row = 0; row < size && path.length < 4; row += 1) {
      for (let col = 0; col < size && path.length < 4; col += 1) {
        if (tileAt(board, row, col).letter !== word[0]) continue;
        path.length = 0;
        search(row, col, 0);
      }
    }
    board.path = path;
    view.message = `Weaving "${word.slice(0, path.length)}…" — release to bank it.`;
    view.messageKind = '';
  }
  return { screen: SCREEN_PLAY };
}

// Referenced so the word list stays part of the scene module's vocabulary.
export const SHOT_WORD_COUNT = WORD_LIST.length;
