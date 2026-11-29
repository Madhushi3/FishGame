# Fish Game — Frontend (React + Vite)

See the main `README.md` in the project root for the full description, architecture,
the four assignment themes and references.

```bash
npm install
npm run dev      # http://localhost:5173  (proxies /api to the backend on :5000)
npm run build    # production build in dist/
```

Folders:
- `src/pages/` — Login, Dashboard, Play, Leaderboard, GameHistory screens
- `src/components/game/` — GameEngine (game loop), FishPuzzleModal, SecondChanceModal, HUD and other modals
- `src/context/GameContext.jsx` — shared player state (name, stats, recent games)
- `src/services/` — authService, fishApiService, triviaService, leaderboardService, soundService
