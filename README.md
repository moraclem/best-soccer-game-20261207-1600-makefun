# Coastline Cup — Ember Coast Rovers vs Tidepool United

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/moraclem/best-soccer-game-20261207-1600-makefun/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/moraclem/best-soccer-game-20261207-1600-makefun/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 2D soccer game built for the [make.fun bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): **Make the best soccer game**. Play a full 2:30 five-a-side match — score more than the other side before the whistle. The badges above link to the live bounty page, the current leaderboard rank, and the prize for this entry.

## The game

Five-a-side on the coast. **Ember Coast Rovers** (red and gold) take on **Tidepool United** (teal) in a 2:30 match on a marked pitch with two goals, a live scoreboard and a match clock. When the clock hits zero, full time is shown with the result and a play-again button.

- **Move** — WASD or arrow keys (the gold-ringed Rover is yours; control switches to the Rover nearest the ball)
- **Pass** — Space, to the teammate best placed up the pitch
- **Sprint** — Shift, which drains stamina; tired legs run slower, so sprint wisely
- **Shoot** — K, or click anywhere on the pitch to shoot toward that spot. Shots rise off the grass and can clang off the woodwork
- **Restart** — R, or the button on the full-time screen

Depth that rewards shaping a move: teammates make supporting runs, opponents press the ball carrier and poke it away with tackles, goalkeepers hold their line and dive at close shots, and stamina decides who still has legs late in the match. Score, and the crowd jumps to its feet with a roar and a GOAL! banner.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No build step, no network requests, no libraries — plain canvas, plain files.

## Files

- `game/index.html` — page shell
- `game/style.css` — layout and overlays
- `game/src/config.js` — pitch, teams, formations and tuning
- `game/src/audio.js` — whistle, kicks and crowd, made with Web Audio
- `game/src/input.js` — keyboard + mouse
- `game/src/physics.js` — ball movement, bounces, goals
- `game/src/ai.js` — pressing, support runs, stamina, passing and shooting
- `game/src/render.js` — pitch, crowd, players, ball and scoreboard
- `game/src/game.js` — match state machine, clock, kickoffs, full time
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game running in a browser

All teams, players, art and sounds are original inventions for this game.
