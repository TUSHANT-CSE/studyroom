# StudyRoom Deployment Guide

The simplest capstone deployment is one Render web service plus a MongoDB Atlas database. Render builds the React client and serves it from the Express server, so the GitHub repository, API, Socket.IO connection, and live UI all work from one public URL.

## 1. Create the MongoDB database

1. Sign in to MongoDB Atlas and create a free cluster.
2. Create a database user with a strong password.
3. Under **Network Access**, allow the hosting provider's outbound addresses. For a short-lived capstone demo, `0.0.0.0/0` is the simplest option, but restrict it again after submission if possible.
4. Copy the driver connection string and replace the placeholder password.
5. Use a database name such as `studyroom`.

Never commit the connection string.

## 2. Deploy the web service

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint** and connect the GitHub repository.
3. Render detects `render.yaml`.
4. Set these environment variables when prompted:

   | Variable | Value |
   | --- | --- |
   | `MONGO_URI` | Your Atlas connection string |
   | `JWT_ACCESS_SECRET` | A long random secret |
   | `JWT_REFRESH_SECRET` | A different long random secret |
   | `CLIENT_URL` | The Render service URL, added after the first deploy |
   | `APP_TIMEZONE` | Optional IANA timezone; defaults to `Asia/Kolkata` |
   | `DEMO_PASSWORD` | Optional; required only if seeding production demo data |

5. Deploy and wait for the health check at `/api/health` to pass.
6. Open the generated `https://...onrender.com` URL.
7. Add that exact URL as `CLIENT_URL` and redeploy once if it was not available during the first deployment.

The included build command installs workspace dependencies and builds React. The start command launches Express, which serves `client/dist` and the Socket.IO endpoint.

## 3. Optional demo data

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
