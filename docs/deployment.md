# StudyRoom Deployment Guide

The repository includes two deployment modes:

- **Zero-credential capstone demo:** the included `render.yaml` runs Express in production mode through `scripts/start-render.mjs`, which starts MongoDB Memory Server and seeds the demo accounts. Data resets when the free service restarts or spins down.
- **Persistent production:** use MongoDB Atlas, keep `NODE_ENV=production`, provide the database and JWT secrets described below, and use the normal `npm start` command.

Render builds the React client and serves it from the Express server, so the GitHub repository, API, Socket.IO connection, and live UI all work from one public URL.

## 1. Included live demo

The approved capstone deployment is available at:

- Live app: https://studyroom-capstone.onrender.com
- GitHub: https://github.com/TUSHANT-CSE/studyroom

The Blueprint installs development dependencies for the Vite build, caches the MongoDB Memory Server binary, and starts the production Express server through the demo launcher. The launcher seeds the documented demo accounts and serves the built React app. The health check is `/api/health`.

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
   | `CLIENT_URL` | The exact Render service URL |
   | `APP_TIMEZONE` | Optional IANA timezone; defaults to `Asia/Kolkata` |
   | `DEMO_PASSWORD` | Optional; required only if seeding production demo data |

5. Deploy and wait for the health check at `/api/health` to pass.
6. Open the generated `https://...onrender.com` URL.
7. Add that exact URL as `CLIENT_URL` and redeploy once if it was not available during the first deployment.

The build command installs workspace development dependencies for Vite and builds React. The start command launches Express, which serves `client/dist` and the Socket.IO endpoint.

## 4. Optional demo data

Run the seed locally against the same MongoDB database with `MONGO_URI` and `DEMO_PASSWORD` set in `server/.env`:

```bash
npm run seed
```

This creates the two documented demo users, the public **Late Night Legends** room, sample chat, and completed sessions. Do not use the local fallback demo password in production.

## 4. Verify the live submission

- [ ] `/api/health` returns `status: ok`
- [ ] Registration and login work
- [ ] Refresh-token cookie works after the access token expires
- [ ] A second browser can join by room code
- [ ] Presence and chat update without refreshing
- [ ] Host timer controls update for every member
- [ ] Study history and the weekly leaderboard update
- [ ] Mobile navigation and chat remain usable
- [ ] No secrets appear in the GitHub repository

## Optional split deployment

A separate Vercel frontend is supported by `client/vercel.json`. If used, set the Vercel project's root directory to `client`, set `VITE_API_URL` to the deployed Express origin without a trailing slash, set `CLIENT_URL` on the backend to the exact Vercel URL, and redeploy both services.
