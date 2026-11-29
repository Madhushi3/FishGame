# Fish Game — Swim, Count & Collect

CIS045-3 Distributed Service Architectures — Assignment 1 (code accompanying the video)
Author: Ishfaq Zanhar

A browser game built on the University "Fish Game" API. Each round starts with a puzzle image
from the Fish API ("How many fish do you see?"). The answer sets the round's target: the player
then swims across three lanes collecting that many fish and treasure chests while dodging
obstacles, against a 45-second round timer. There are 4 rounds with increasing speed and
obstacle density, 3 lives, ghost-mode potions, a leaderboard and a game history.

When the player runs out of lives for the first time in a game, a **Second Chance** question from
the **Open Trivia Database** (Animals category) appears: answer correctly to get one life back.

Every player also gets an avatar from the **DiceBear** avatar API. New players get one generated from
their name, and clicking the avatar on the Dashboard opens a picker with six styles to choose from.

---

## How to run

Requirements: Node.js 18+ (uses built-in `fetch`). MongoDB is optional: if it can't connect, the
backend falls back to a JSON file store (`fishback/src/data/database.json`).

1. Create `fishback/.env` (copy `fishback/.env.example` and fill in your values).
2. Windows: double-click `start-game.bat` (installs packages on first run, starts both servers,
   opens http://localhost:5173).
3. Or manually:
   ```bash
   cd fishback && npm install && npm run dev      # API on http://localhost:5000
   cd fish     && npm install && npm run dev      # UI  on http://localhost:5173
   ```

Vite proxies every `/api/...` request from the frontend to the backend on port 5000.

---

## Architecture

```
 Browser (React + Vite, port 5173)                 Node.js / Express API (port 5000)            External systems
 ─────────────────────────────────                 ───────────────────────────────────          ────────────────
 pages/        Login, Dashboard, Play,             routes/       URL -> controller             marcconrad.com Fish API
               Leaderboard, GameHistory            middleware/   JWT check, errors               (image + fish/chest count)
 components/   GameEngine (loop), modals, HUD      controllers/  auth, puzzle, trivia,         opentdb.com Open Trivia DB
 context/      GameContext (player state)    HTTP                leaderboard, history, sounds    (Second Chance questions)
 services/     authService, fishApiService,  JSON  models/       Mongoose schemas              MongoDB Atlas (users,
               triviaService, leaderboard-  ─────► data/store.js JSON fallback store             scores, history)
               Service, soundService               utils/        escapeRegex                   freesound.org (sound
                                                                                                 search, optional key)
```

### Backend API

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | – | Health check |
| POST | `/api/auth/register` | – | Create account (bcrypt-hashed password), returns JWT |
| POST | `/api/auth/login` | – | Log in with name or email, returns JWT (7 days) |
| GET | `/api/auth/me` | JWT | Current player profile |
| PUT | `/api/auth/profile` | JWT | Update name / title / avatar (avatar must be a DiceBear URL or game image) |
| GET | `/api/puzzle` | – | Proxy to the Fish API (falls back to a sample puzzle if offline) |
| GET | `/api/trivia` | JWT | Second Chance question (proxy to Open Trivia DB, local backup bank) |
| POST | `/api/trivia/answer` | JWT | Check an answer; answer is only revealed after one attempt |
| GET | `/api/leaderboard` | – | Ranked high scores |
| POST | `/api/leaderboard` | JWT | Submit a score (player name taken from the token) |
| GET | `/api/history` | – | Recent games for a player |
| POST | `/api/history` | JWT | Record a finished game (player name taken from the token) |
| GET | `/api/sounds`, `/api/sounds/stream/:key` | – | Sound catalogue and audio streaming |

---

## Where the four themes live in the code

**Low coupling / high cohesion**
- Frontend layers: `pages/` (screens), `components/game/` (gameplay UI), `context/GameContext.jsx`
  (shared player state), `services/` (all network calls). Components call services, not URLs.
- Backend layers: `routes/` → `middleware/` → `controllers/` → `models/` / `data/store.js`.
- Each external system sits behind one module: `puzzleController.js` (Fish API),
  `triviaController.js` (Open Trivia DB), `config/db.js` (MongoDB).
- Known weak spot: `GameEngine.jsx` is large (game loop, spawning, collisions, timers and rendering
  together). Splitting the loop/collision logic into its own module would raise cohesion. The
  controllers also repeat a "MongoDB or JSON store" branch that a repository layer could remove.

**Event-driven programming**
- Keyboard: `keydown` listeners in `GameEngine.jsx` (arrows/A/D/Space), `FishPuzzleModal.jsx`
  (0–9, Enter) and `SecondChanceModal.jsx` (1–4).
- Timers: `setInterval` round timer and puzzle countdown; `requestAnimationFrame` game loop.
- Game events: fish/treasure/obstacle collisions, "lives reached 0" (`handleOutOfLives`), round won.
- Callback props between components: `onSolveCorrect`, `onTimeOut`, `onRevive`, `onGiveUp`, `onNextRound`.
- React `useEffect` reacting to state changes; Express route handlers reacting to HTTP requests;
  Mongoose `pre('save')` hook hashing passwords.

**Interoperability**
- Fish API (`https://marcconrad.com/uob/fish/api.php?out=json&base64=yes`): HTTP GET, JSON with a
  base64 PNG plus `fish` and `chest` counts. Called server-to-server from `puzzleController.js`,
  with fallbacks in `fishApiService.js` (Vite proxy → direct JSON → CSV → bundled sample).
- Open Trivia DB (`https://opentdb.com/api.php?amount=1&category=27&encode=base64`): HTTP GET,
  JSON with base64-encoded fields, numeric `response_code`, session tokens and a 1-request-per-5s
  rate limit. Handled in `triviaController.js`.
- DiceBear avatar API (`https://api.dicebear.com/9.x/<style>/svg?seed=<text>`): the whole request is
  in the URL and the reply is an SVG image, so the browser loads it straight into an `<img>` tag with no
  backend proxy (no key to hide, images are not blocked by CORS). Same seed = same avatar, so only the
  URL is stored. Code: `services/avatarService.js`, `components/profile/AvatarPickerModal.jsx`,
  `fishback/src/utils/avatar.js`.
- Our own REST/JSON API between the React client and the Express server; MongoDB Atlas via Mongoose.
- The tutor's Java reference client (`FishGame26 (1)/`) consumes the same Fish API in CSV format.

**Virtual identity**
- Passwords hashed with bcrypt (`models/User.js` pre-save hook, `authController.js`).
- On login/register the server signs a JWT (`jsonwebtoken`, 7-day expiry). The client stores it in
  `localStorage` and also sets a `fish_escape_session` cookie (`authService.js`).
- `middleware/authMiddleware.js` verifies the `Authorization: Bearer <token>` header and loads the
  user. Score submission, game history writes and Second Chance all require it, and take the player
  identity from the verified token rather than from the request body.
- Client-side route guard (`ProtectedRoute` in `App.jsx`) and `sessionStorage` for the active session.
- The avatar is part of the player's online identity: it is saved on the server with the account, and
  `utils/avatar.js` only accepts DiceBear URLs or the game's own images, so a client can't save any URL.
- Known weaknesses / alternatives: the offline fallback in `authService.js` keeps registered users
  (including plain-text passwords) in `localStorage`; the JWT is readable by JavaScript (an
  HttpOnly cookie set by the server would protect it from XSS); `JWT_SECRET` has a hard-coded
  default in `config.js`; CORS allows any origin.

---

## References and acknowledgements

- Fish Game API and Java example client — Dr Marc Conrad, University of Bedfordshire
  (https://marcconrad.com/uob/fish/). The folder `FishGame26 (1)/` is the unmodified example from BREO.
- Open Trivia Database — https://opentdb.com (questions licensed CC BY-SA 4.0).
- DiceBear avatar API — https://www.dicebear.com. Styles used: Adventurer, Fun Emoji and Big Smile
  (CC BY 4.0), Bottts (free for personal and commercial use), Pixel Art and Thumbs (CC0 1.0).
  See https://www.dicebear.com/licenses/ for each style's creator.
- Libraries: React, React Router, Vite, Tailwind CSS, lucide-react, canvas-confetti (frontend);
  Express, Mongoose, bcryptjs, jsonwebtoken, cors, dotenv, nodemon (backend).
- Sound metadata references Freesound.org sound IDs (see `fishback/src/routes/soundRoutes.js`).
- Generative AI (permitted for code in this unit):
  - Google Antigravity was used to generate much of the frontend and backend code, which I then
    tested and adjusted.
  - Claude (Anthropic) was used to add the Open Trivia DB "Second Chance" feature
    (`triviaController.js`, `triviaRoutes.js`, `triviaService.js`, `SecondChanceModal.jsx`), to require
    JWT for score/history writes, to escape user input in database regexes (`utils/escapeRegex.js`),
    to fix the timer callbacks that could cost two lives per timeout, to add DiceBear avatars
    (`avatarService.js`, `AvatarPickerModal.jsx`, `utils/avatar.js`), and to write this README.
- [Add where the images in `fish/public/game-assets/` and the `.wav` files came from.]
