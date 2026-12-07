# Neon Tide Cup

A complete 2D night soccer game, built for the make.fun "best soccer game"
bounty. Two 5-a-side teams — **Neon Tide** (cyan) against **Coral Surge**
(coral) — play a 90-minute match (two real minutes) under neon floodlights
in front of a reacting crowd.

## The twist: the Tide Meter

Every completed pass fills the Tide Meter. Fill it all the way and your
next shot becomes a **Tide Shot**: faster, glowing gold, and harder for the
keeper to stop. Pass to build the tide, then strike.

## How to play

Serve `game/` with any static server and open `index.html` in a desktop
browser, or just open the file. No network is needed; every script, style
and sound is local (sounds are synthesized with WebAudio).

- **Move:** WASD or arrow keys
- **Pass:** X, or click the pitch (passes toward the clicked spot's team-mate)
- **Shoot:** Space, or Shift+click
- **Sprint:** hold Shift — it drains stamina; walking recovers it
- **Switch player:** Tab (auto-switches to the player nearest the ball when defending)
- **Restart match:** R

## What the game has

- A marked pitch: boundary, halfway line, centre circle, penalty and
  six-yard boxes, penalty spots, corner arcs, and two neon goals with nets
- Two teams in readable kits with shirt numbers, plus a goalkeeper each
- A ball with a speed trail, a shadow, and real height: shots rise and fall
- Scoreboard with clock and half label, Tide Meter, stamina bar
- Passing, pressing AI, shooting, and stamina that shape every move
- A crowd that bounces and roars when the ball crosses the line
- Full time: the match ends at 90:00 and the winner lifts the Tide Cup

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `buildDossier`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html` — page shell, scoreboard and HUD
- `game/styles.css` — night-match page styling
- `game/audio.js` — synthesized WebAudio sounds and crowd bed
- `game/pitch.js` — field dimensions, markings, goals
- `game/teams.js` — squads, kits, formations, stamina
- `game/physics.js` — ball kicking, passing, shooting, bounces
- `game/ai.js` — pressing, support runs, goalkeeping, possession
- `game/match.js` — clock, score, Tide Meter, goals, full time
- `game/input.js` — keyboard and mouse controls
- `game/render.js` — canvas drawing, crowd, HUD sync
- `game/main.js` — game loop and wiring
- `screenshots/` — four renders of the game in the browser

## License

MIT — see `LICENSE`.
