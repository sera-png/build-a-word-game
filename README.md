# Letter Loom

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sera-png/build-a-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sera-png/build-a-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for make.fun's [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty: **Letter Loom**, an original word game you play in a desktop browser with no install and no network.

## The game

Weave words on a loom. Drag your mouse across neighbouring letters on a 6×6 board to weave a word of 3 letters or more, then release (or press **WEAVE IT**) to bank it for points.

**The twist — threads stay.** A banked word leaves a golden thread on its tiles. Weave through a threaded tile to tie a **knot**: that tile scores **double**. A tile frays after its 2nd knot and is re-loomed with a fresh letter. The loom never sits still: two loose tiles are re-loomed after every word, so the board keeps changing under you.

**Pattern cards** pay +25 each: complete one (a doubled letter, a 7-letter word, a rare J/Q/X/Z, a word ending in ING…) and a fresh card is dealt.

90 seconds a round. Reach 150 points to be named **Master Weaver**.

## Controls

- Mouse: drag across letters to weave · click **WEAVE IT** to bank · **CLEAR** to drop the thread
- Keyboard: **Enter** to weave · **Backspace** to undo a tile · **Esc** to clear

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

`game/` is plain static files — serve it with any static HTTP server and open `game/index.html`. No build step, no network, no libraries.

## Layout

- `game/index.html` — the page and canvas
- `game/style.css` — page styling
- `game/src/letters.js` — seeded random stream and the weighted letter bag
- `game/src/words.js` — the word list, word checks and word scoring
- `game/src/board.js` — the board, the weaving path, threads, knots and re-looming
- `game/src/patterns.js` — the pattern cards and their bonuses
- `game/src/render.js` — everything drawn on the canvas
- `game/src/shots.js` — the `?shot=start|play|end` screenshot scenes
- `game/src/main.js` — the screens, the input, the clock and banking a weave
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — three screenshots of the game (title, mid-play, end of round)

---

<sub>Entered on [make.fun](https://make.fun/?ref=9j1qmfj0&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
