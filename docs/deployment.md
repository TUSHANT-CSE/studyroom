# StudyRoom Deployment Guide

The repository includes two deployment modes:

- **Zero-credential capstone demo:** the included `render.yaml` runs Express in production mode through `scripts/start-render.mjs`, which starts MongoDB Memory Server and seeds the demo accounts. Data resets when the free service restarts or spins down.
- **Persistent production:** use MongoDB Atlas, keep `NODE_ENV=production`, provide the database and JWT secrets described below, and use the normal `npm start` command.

The submitted capstone uses **Vercel for the React client** and **Render for the Express API and Socket.IO backend**. `client/vercel.json` proxies `/api` and `/socket.io` requests to Render, so the browser stays on the submitted Vercel origin. Render can still serve the built React client when a single-service deployment is preferred.

## 1. Included live demo

The approved capstone deployment is available at:

- Live app: https://studyroom-gilt.vercel.app/login
- API backend: https://studyroom-capstone.onrender.com
- GitHub: https://github.com/TUSHANT-CSE/studyroom

The Vercel project deploys from the `client` directory. The Blueprint installs development dependencies for the Vite build, caches the MongoDB Memory Server binary, and starts the production Express server through the demo launcher. The launcher seeds the documented demo accounts. The health check is `/api/health`, available directly on Render or through the Vercel proxy.

## 2. Create a persistent MongoDB database

1. Sign in to MongoDB Atlas and create a free cluster.
2. Create a database user with a strong password.
3. Under **Network Access**, allow the hosting provider's outbound addresses. For a short-lived capstone demo, `0.0.0.0/0` is the simplest option, but restrict it again after submission if possible.
4. Copy the driver connection string and replace the placeholder password.
5. Use a database name such as `studyroom`.

Never commit the connection string.

## 3. Deploy persistent production

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint** and connect the GitHub repository.
3. Render detects `render.yaml`.
4. Set the service start command to `npm start`, keep `NODE_ENV=production`, and set these environment variables:

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | Your Atlas connection string |
   | `JWT_ACCESS_SECRET` | A long random secret |
   | `JWT_REFRESH_SECRET` | A different long random secret |
   | `CLIENT_URL` | `https://studyroom-gilt.vercel.app` |
   | `APP_TIMEZONE` | Optional IANA timezone; defaults to `Asia/Kolkata` |
   | `DEMO_PASSWORD` | Optional; required only if seeding production demo data |

5. Deploy and wait for the health check at `/api/health` to pass.
6. In Vercel, import the same GitHub repository with `client` as the root directory and keep the included `client/vercel.json`.
7. Confirm `/api/health` works through the Vercel domain, then verify login and Socket.IO from the live app.

The build command installs workspace development dependencies for Vite and builds React. The start command launches Express, which exposes the API and Socket.IO endpoint; the included Render wrapper can also serve `client/dist` for a single-service fallback.

## 4. Optional demo data

Run the seed locally against the same MongoDB database with `MONGO_URI` and `DEMO_PASSWORD` set in `server/.env`:

```bash
npm run seed
```

This creates the two documented demo users, the public **Late Night Legends** room, sample chat, and completed sessions. Do not use the local fallback demo password in production.

## 5. Verify the live submission

- [ ] `/api/health` returns `status: ok`
- [ ] Registration and login work
- [ ] Refresh-token cookie works after the access token expires
- [ ] A second browser can join by room code
- [ ] Presence and chat update without refreshing
- [ ] Host timer controls update for every member
- [ ] Study history and the weekly leaderboard update
- [ ] Mobile navigation and chat remain usable
- [ ] No secrets appear in the GitHub repository

## 6. Vercel and Render routing

The committed Vercel configuration keeps API and Socket.IO traffic on the same public origin:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "/api/proxy?path=api/:path*" },
    { "source": "/socket.io", "destination": "/api/proxy?path=socket.io/" },
    { "source": "/socket.io/", "destination": "/api/proxy?path=socket.io/" },
    { "source": "/socket.io/:path*", "destination": "/api/proxy?path=socket.io/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

`client/api/proxy.js` forwards only `/api` and `/socket.io` paths to the fixed Render origin, removes the browser `Origin` header so the backend accepts the trusted server-to-server request, preserves refresh cookies, and returns the upstream status and body. Socket.IO starts with polling on Vercel and can upgrade to WebSocket when the platform supports it.

Do not set `VITE_API_URL` for this deployment. The client intentionally uses same-origin requests so refresh cookies remain on the Vercel domain. If the backend origin changes, update the proxy constant and the backend `CLIENT_URL`, then redeploy.
