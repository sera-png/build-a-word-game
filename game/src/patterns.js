// Letter Loom's pattern cards: the three open challenges on the side of the
// board. Each names a shape of word to weave; completing one pays a bonus and
// deals a fresh card, so a player always has a next target to chase.

export const PATTERN_BONUS = 25;

/** The pool of patterns, each with a short name, a one-line rule and a test. */
export const PATTERN_POOL = [
  {
    id: 'double',
    name: 'Double trouble',
    rule: 'Weave a word with a doubled letter (LL, EE, OO …)',
    test: (word) => /(.)\1/.test(word),
  },
  {
    id: 'long',
    name: 'Long thread',
    rule: 'Weave a word of 7 letters or more',
    test: (word) => word.length >= 7,
  },
  {
    id: 'rare',
    name: 'Rare catch',
    rule: 'Weave a word with J, Q, X or Z in it',
    test: (word) => /[JQXZ]/.test(word),
  },
  {
    id: 'starts-s',
    name: 'S is for…',
    rule: 'Weave a word that starts with S',
    test: (word) => word.startsWith('S'),
  },
  {
    id: 'ends-ing',
    name: 'In the doing',
    rule: 'Weave a word that ends in ING',
    test: (word) => word.endsWith('ING'),
  },
  {
    id: 'ends-er',
    name: 'The doer',
    rule: 'Weave a word that ends in ER',
    test: (word) => word.endsWith('ER'),
  },
  {
    id: 'vowel-start',
    name: 'Vowel first',
    rule: 'Weave a word that starts with a vowel',
    test: (word) => /^[AEIOU]/.test(word),
  },
  {
    id: 'no-e',
    name: 'No E allowed',
    rule: 'Weave a word with no E in it',
    test: (word) => !word.includes('E'),
  },
];

/** Deal three different pattern cards, drawn with the given random stream. */
export function dealPatterns(random) {
  const pool = [...PATTERN_POOL];
  const hand = [];
  while (hand.length < 3 && pool.length > 0) {
    hand.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return hand;
}

/**
 * Check a banked word against the open cards: every card it completes pays the
 * bonus and is replaced by a fresh card from the pool. Returns the completed
 * cards and the bonus earned.
 */
export function checkPatterns(hand, word, random) {
  const completed = [];
  let bonus = 0;
  const used = new Set(hand.map((card) => card.id));
  for (let index = 0; index < hand.length; index += 1) {
    const card = hand[index];
    if (!card.test(word)) continue;
    completed.push(card);
    bonus += PATTERN_BONUS;
    const rest = PATTERN_POOL.filter((candidate) => !used.has(candidate.id));
    if (rest.length > 0) {
      const fresh = rest.splice(Math.floor(random() * rest.length), 1)[0];
      hand[index] = fresh;
      used.add(fresh.id);
    }
  }
  return { completed, bonus };
}
