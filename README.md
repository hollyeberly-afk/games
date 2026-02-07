
Tap Bubbles — mobile HTML5 game

Simple touch-first bubble popping game. Files:

- `index.html` — game page (canvas + UI)
- `style.css` — styles
- `script.js` — game logic

Run locally (open `index.html` in a browser or serve over HTTP):

```bash
# quick static server (Python 3)
python3 -m http.server 8000

# then open http://localhost:8000 in your mobile browser or desktop
```

Backups of the original project are in `backup-before-reset/`.

Remote leaderboard server

This project includes a small Node.js Express server to share scores across devices.

1. Install dependencies and start the server:

```bash
npm install
npm run start-server
```

The server runs on `http://localhost:3000` by default and exposes:

- `GET /scores` — list of top scores
- `POST /scores` — submit a score (JSON body: `{name:string, score:number}`)
- `DELETE /scores` — clears leaderboard (for convenience)

The client will attempt to POST to `http://localhost:3000` when you submit a score. If the server is unavailable the client keeps a local `localStorage` leaderboard as a fallback.

Deploying publicly (recommended: Render)

I recommend deploying the server to a cloud host so it's available to everyone. Quick steps for Render (no Docker required):

1. Push your repo to GitHub.
2. Sign in to https://render.com, create a new Web Service and connect your GitHub repo.
3. Set the build command (optional): `npm install` and the start command: `npm start`.
4. Render will provide a public URL (e.g. `https://your-app.onrender.com`).
5. Update `script.js` in the client: set `SERVER_URL` to the public URL (for example `const SERVER_URL = 'https://your-app.onrender.com'`) or host your static site on the same domain.

Alternative: Railway

- Push to GitHub, create a new project on Railway and connect the repo. Use the start command `npm start`.

Optional: Deploy with Docker

- A `Dockerfile` is included if you prefer building a container image and deploying to services like Fly, Render (Docker), or any Kubernetes cluster.

Security & notes

- The server accepts requests from anywhere; consider adding moderation, rate-limiting, or simple auth if you expect abuse.
- Scores are stored in `leaderboard.json` on the server. Back this up or migrate to a real DB for production.
