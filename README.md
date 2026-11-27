# PlayVerse

**Every game. One universe.**

PlayVerse is a responsive games hub for classic board, card, and arcade games.

## Implemented games

- **Classic Snake** — arrow/WASD movement, touch controls, Space to pause, R to restart, food collection, collision detection, score, and locally saved personal best.
- **Tic Tac Toe** — two-player local pass-and-play, win/draw detection, round reset and match score. Use 1–9, arrow keys + Enter, or tap/click.
- **Ludo Royale** — premium tabletop board UI; play solo against computer opponents (2 or 4 seats) or pass-and-play. Includes four tokens per player, six-to-enter, safe squares, captures, home lanes, exact finish, extra turns, and per-seat dice history.
- **Snakes & Ladders** — premium adventure-board UI; play solo against computer opponents (2–4 seats) or pass-and-play. Includes classic snakes/ladders, exact finish, turn-by-turn dice history, and CPU turns.
- **UNO** — local 2–6 player card game with colour/number matching, skip, reverse, draw-two, wild and wild-draw-four cards, colour selection, drawing, UNO call and missed-call penalty.
- **Plus Minus 50** — local 2–6 player arithmetic card game. Aces are 1, 6 is 0, J/Q/K are 10; add while the running total is below 50 and subtract while it is above 50. Hit exactly 50 to win.
- **3–2–5 (Teen Do Paanch)** — three-player trick-taking with a 30-card pack, rotating 5/3/2 quotas, trump selection, follow-suit rules, trick scoring and blind card pulls/returns between deals. A match rotates the dealer through three deals.
- **Call Break** — four-player trick-taking against three computer opponents, 52-card deck, 13 cards per seat, spades as permanent trump, 1–13 trick calls, follow-suit play and five-round scoring.
- **Player Hub** — editable local player name, session count, level milestones, recently played games, favourite games and a saved reduced-motion preference. Data is stored in this browser and is not cloud-synchronised.

The board games and Call Break support solo play against computer opponents. Other games support local pass-and-play or solo play as their rules allow. **Online private rooms currently support Tic Tac Toe (1 host + 1 guest)**; the other games remain local until their turn/state logic is adapted for network play.

## Keyboard controls

| Game | Keys |
|---|---|
| Classic Snake | Arrow keys or WASD to steer, Space to pause/resume, R to restart |
| Tic Tac Toe | 1–9 to place a mark, arrow keys to select a square, Enter/Space to play, R to restart the round |
| Ludo Royale | Space to roll, arrow keys to select a legal token, Enter to move it, R to restart |
| Snakes & Ladders | Space/Enter to roll, R to restart |
| UNO | Arrow keys select, Enter plays, D draws, U calls UNO, R restarts |
| Plus Minus 50 | Arrow keys select, Enter plays, 1–4 quick play, R restarts |
| 3–2–5 | Arrow keys select, Enter plays/confirms, R restarts |
| Call Break | Arrow keys select, Enter plays, 1–13 selects your bid, R starts a new match |

Mouse and touch controls are also available where the game UI provides them.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Online private rooms

- Open **Play with friends** in the sidebar or choose **Create a room** on the home page.
- The host creates a private 8-character room code and shares the invite link with one friend.
- The guest opens the invite link (or enters the code) and joins the room.
- Tic Tac Toe runs as a synchronized 1-vs-1 match: host is X, guest is O; moves and round scores are synchronized, and either player can request a rematch.
- Keep the host tab open while playing. Closing the room or losing the host connection ends the session; rooms are not saved or listed publicly.

The game uses PeerJS for signalling and WebRTC for the direct peer connection. Match moves are exchanged directly between the two browsers; no game database is provisioned. Both players need a modern browser and internet access. Some campus, office or restrictive networks can block peer-to-peer WebRTC connections, so a room may fail to connect on those networks.

## Current limitations

- Tic Tac Toe is the first online game. Ludo, Snakes & Ladders, UNO, Plus Minus 50, 3–2–5, Call Break and Snake are still local/CPU games; they are not yet synchronized between remote devices.
- Room codes are private invitations, not an account-based access-control system. Share them only with the intended guest.
- There is no account sign-in, global matchmaking, chat, cloud player profile, persistent room history or cross-device stats yet.
- The Player Hub stores the profile name, sessions, recent games, favourites and motion preference in this browser only.

## Deployment

The app is a static Vite site.

- Build command: `npm install && npm run build`
- Publish directory: `dist`

Vercel and Render are connected to this GitHub repository and automatically deploy updates from `main`.

## Next phases

1. Add authenticated player accounts and reconnect/rejoin support for private rooms.
2. Adapt Ludo, Snakes & Ladders and card games to authoritative synchronized multiplayer.
3. Add matchmaking, chat, online rankings, verified match history and cloud-synced player profiles.
4. Expand gameplay tests, accessibility checks, sound design and win/capture animations.

## Stack

React, TypeScript, Vite, PeerJS (WebRTC signalling/data connections), Lucide icons, and custom responsive CSS.
