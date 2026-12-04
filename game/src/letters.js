// Letter Loom's letter engine: a seeded random stream and the loom's letter bag.
// The bag is weighted like a word game should be: common letters turn up often,
// rare letters rarely, so the board stays playable and the odd J, Q, X or Z feels
// like a find. A seed from the page's ?seed= makes a board reproducible.

/** A small deterministic random stream (mulberry32) from an integer seed. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Letter, weight and points: points reward rarity, so a Z is worth chasing. */
export const LETTER_BAG = [
  ['E', 12, 1], ['A', 9, 1], ['I', 9, 1], ['O', 8, 1], ['N', 7, 1],
  ['R', 7, 1], ['T', 7, 1], ['L', 6, 1], ['S', 6, 1], ['U', 5, 1],
  ['D', 5, 2], ['G', 4, 2], ['B', 3, 2], ['C', 3, 2], ['M', 3, 2],
  ['P', 3, 2], ['F', 2, 3], ['H', 2, 3], ['V', 2, 3], ['W', 2, 3],
  ['Y', 2, 3], ['K', 2, 4], ['J', 1, 5], ['X', 1, 5], ['Q', 1, 5],
  ['Z', 1, 5],
];

const BAG_TOTAL = LETTER_BAG.reduce((sum, entry) => sum + entry[1], 0);

/** Draw one letter from the bag with the given random stream. */
export function drawLetter(random) {
  let roll = random() * BAG_TOTAL;
  for (const [letter, weight] of LETTER_BAG) {
    roll -= weight;
    if (roll <= 0) return letter;
  }
  return 'E';
}

/** The points a single letter tile is worth. */
export function letterPoints(letter) {
  const entry = LETTER_BAG.find((row) => row[0] === letter);
  return entry ? entry[2] : 1;
}

/** Read the page's ?seed=, or fall back to a fresh random seed. */
export function readSeed() {
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : Math.floor(Math.random() * 2147483647) + 1;
}
