# StudyRoom

![StudyRoom — MERN Capstone Project 15](docs/studyroom-banner.svg)

**MERN Capstone Project 15 — Virtual Study Room**  
**Tushant Yadav · Project ID 2501730294 · KR Mangalam University**

[![Live demo](https://img.shields.io/badge/LIVE-Open%20StudyRoom-35a875?style=for-the-badge)](https://studyroom-gilt.vercel.app/login)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Real%20time-010101?logo=socket.io&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-14%20passing-c8a96b)

StudyRoom helps students focus together. Create a room, share its invite code, see who is online, follow a shared Pomodoro timer, chat briefly, and review weekly focus hours.

**[Open the live app](https://studyroom-gilt.vercel.app/login)** · [Cinematic intro](#cinematic-intro) · [Demo login](#demo-login) · [Run locally](#run-locally-in-vs-code) · [Documentation](#documentation)

## Cinematic intro

[![Watch the 28-second StudyRoom cinematic intro](docs/studyroom-light-hero-poster.webp)](docs/studyroom-light-hero.mp4)

[Watch the 28-second, 1080p cinematic intro](docs/studyroom-light-hero.mp4) and [view the corrected light-beam showcase source](docs/studyroom-light-beam-hero.html).

## Features

- Secure registration and login with bcrypt and JWT access/refresh tokens
- Host/member authorization and host-only timer controls
- Public or invite-only study rooms with collision-safe codes
- Multi-tab-safe real-time presence through Socket.IO
- Server-authoritative shared focus and break timers
- Real-time chat with persisted history, typing indicators, and message deduplication
- Personal study subjects and per-user session history
- Authoritative weekly, all-time, streak, and daily focus statistics with configurable timezone
- Weekly focus-hours leaderboard powered by MongoDB aggregation
- Browser-generated rain, brown-noise, and soft-hum soundscapes with persistent volume
- Original generative piano in Midnight, Cloud, and Sunrise moods with a global music button
- Optional haptic feedback with low, medium, and high sensitivity plus visual fallbacks
- Distraction-free focus mode, fullscreen mode, and keyboard shortcuts
- Optional session intention saved locally for each room
- Daily focus goal with live progress and a CSV study-history export
- Luxury emerald-and-champagne glass interface with a living canvas nebula and subtle artwork-backed ambient loop
- Floating glass navigation with a measured sliding active indicator and gentle hover feedback
- Animated SVG focus chart, champagne-gold timer ring, moving particles, and responsive mobile navigation
- Bento command dashboard with four KPI cards, featured room, daily goal, quick focus durations, and invite actions
- Split-screen study room with a focused timer stage, live roster and status pills, compact chat, and a mobile tab handoff
- Editorial focus-history timeline with an interactive completed-versus-stopped chart and private session reflections
- Nova, a built-in route-aware StudyRoom guide with quick actions for new users
- Dark, light, and system themes with Emerald, Jade, and Champagne accents plus reduced-motion support
- Centralized validation, error handling, rate limiting, and security headers

## Screenshots

[![StudyRoom 1080p screenshot overview: desktop dashboard, live focus room, and mobile controls](docs/showcase/studyroom-screenshot-overview.jpg)](docs/showcase/studyroom-screenshot-overview.jpg)

*Actual interface · 1920 × 1080 overview · Open the image for the full-resolution gallery.*

| Desktop dashboard | Mobile dashboard |
| --- | --- |
| ![StudyRoom desktop dashboard](docs/dashboard-desktop.webp) | ![StudyRoom mobile dashboard](docs/dashboard-mobile.webp) |

| Desktop study room | Mobile study room |
| --- | --- |
| ![StudyRoom desktop room](docs/room-desktop.webp) | ![StudyRoom mobile room](docs/room-mobile.webp) |

| Desktop history | Mobile history |
| --- | --- |
| ![StudyRoom desktop history](docs/history-desktop.webp) | ![StudyRoom mobile history](docs/history-mobile.webp) |

| Focus toolkit | Mobile focus toolkit |
| --- | --- |
| ![StudyRoom focus toolkit](docs/focus-toolkit.webp) | ![StudyRoom mobile focus toolkit](docs/focus-toolkit-mobile.webp) |

| Desktop haptic controls | Mobile haptic controls |
| --- | --- |
| ![StudyRoom haptic controls](docs/focus-haptics.webp) | ![StudyRoom mobile haptic controls](docs/focus-haptics-mobile.webp) |

| Nova onboarding guide | Mobile split-screen room |
| --- | --- |
| ![Nova, the built-in StudyRoom guide](docs/nova-assistant.webp) | ![StudyRoom mobile focus room](docs/room-mobile.webp) |

<details>
<summary><strong>Sign-in preview</strong></summary>

<br />

![StudyRoom sign-in screen](docs/login-preview.webp)

</details>

## Product walkthrough

[Watch the 28-second StudyRoom capstone walkthrough](docs/studyroom-demo.mp4) — dashboard, live focus room, editorial history, Nova onboarding, and mobile layouts.

## Live demo

- **Live app:** https://studyroom-gilt.vercel.app/login
- **API backend:** https://studyroom-capstone.onrender.com
- **GitHub:** https://github.com/TUSHANT-CSE/studyroom
- **Light-beam hero:** [View the corrected six-screen showcase source](docs/studyroom-light-beam-hero.html)

### Demo login

| Role | Login ID | Password |
| --- | --- | --- |
| Host | `2501730294` | `StudyRoom@2026` |
| Member | `2501730001` | `StudyRoom@2026` |

The included Render Blueprint is configured as a zero-credential capstone demo and uses MongoDB Memory Server. Demo data resets when the free service restarts or spins down. For persistent production data, set `NODE_ENV=production` and provide a MongoDB Atlas `MONGO_URI`, both JWT secrets, and the exact deployed `CLIENT_URL`.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, React Router, Vite, CSS |
| Backend | Node.js, Express, MVC architecture |
| Database | MongoDB with Mongoose schemas and indexes |
| Real time | Socket.IO |
| Authentication | bcryptjs, JWT access and refresh tokens |
| Testing | Node test runner, Supertest, MongoDB Memory Server, Socket.IO client |

## Project structure

```text
studyroom/
├── client/                 # React frontend
│   ├── api/                # Vercel same-origin proxy
│   ├── src/
│   │   ├── api/            # Fetch wrapper and auth refresh
│   │   ├── components/     # Reusable interface components
│   │   ├── context/        # Auth, socket, toast, and theme state
│   │   ├── pages/          # Auth, dashboard, room, and history pages
│   │   └── styles/         # Responsive visual system
│   └── vite.config.js
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/         # Environment and database configuration
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth, RBAC, validation, and errors
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # REST routes
│   │   ├── sockets/        # Socket.IO presence, chat, and timers
│   │   └── seed/           # Idempotent demo data
│   └── tests/              # API and Socket.IO integration tests
├── docs/                  # API, deployment, demo, and submission guides
│   ├── architecture.md
│   ├── deployment.md
│   ├── ER-diagram.md
│   ├── linkedin-post.md
│   ├── postman-guide.md
│   ├── submission-checklist.md
│   ├── studyroom-demo.mp4
│   ├── studyroom-light-hero.mp4
│   ├── studyroom-light-hero-poster.jpg
│   ├── studyroom-light-beam-hero.html
│   └── StudyRoom.postman_collection.json
├── server/docs/API.md     # Endpoint and socket documentation
├── render.yaml            # Backend deployment blueprint
└── package.json           # Workspace scripts
```

## Run locally in VS Code

### Requirements

- Node.js 20.19 or newer
- VS Code with its built-in terminal
- No local MongoDB installation required: development mode uses MongoDB Memory Server automatically

### Setup

1. Open the `studyroom` folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Install all workspace dependencies:

   ```bash
   npm install
   ```

4. Start the React app and Express API together:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:5173`.

The API runs on `http://localhost:5000`. Vite proxies API and Socket.IO requests during development. The first start creates a temporary in-memory database and seeds the demo room automatically; restarting the development server resets that temporary data.

To use a persistent database instead, copy `server/.env.example` to `server/.env` and replace `MONGO_URI=memory` with a MongoDB Atlas or local MongoDB connection string.

> Do not use VS Code Live Server for this project. The React and Express development servers must both run.

### Demo accounts

Development mode seeds these accounts automatically:

- **Tushant Yadav** — `2501730294` — room host
- **Demo Learner** — `2501730001` — room member
- **Late Night Legends** — public demo room with code `FOCUS2`
- Sample messages and completed sessions for the leaderboard

Both demo accounts use the password `StudyRoom@2026` when `DEMO_PASSWORD` is not set. To reseed a persistent database manually, set `DEMO_PASSWORD` in `server/.env` and run:

```bash
npm run seed
```

Production seeding requires an explicit `DEMO_PASSWORD`; the development fallback is never accepted in production.

## Production build

```bash
npm run build
npm start
```

The Express server serves the built React files from `client/dist` on port `5000` by default. Set `PORT` if the hosting platform supplies a different port.

## Environment variables

Create `server/.env` using this template:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=memory
JWT_ACCESS_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_a_different_long_random_secret
CLIENT_URL=http://localhost:5173
APP_TIMEZONE=Asia/Kolkata
BCRYPT_ROUNDS=12
DEMO_PASSWORD=
```

Never commit `.env` files or real credentials.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run React and Express together |
| `npm start` | Start the production Express server |
| `npm run build` | Build the React frontend |
| `npm test` | Run backend API and Socket.IO integration tests |
| `npm run check` | Run backend checks and build the production frontend |
| `npm run seed` | Create idempotent demo data |

## Multi-user demo

1. Register or sign in as Tushant using project ID `2501730294`.
2. Create a room and copy its six-character invite code.
3. Open a second browser or incognito window.
4. Register as the demo member or create another account.
5. Join with the invite code.
6. Start a focus timer as host, update study subjects, exchange messages, and view the weekly leaderboard.

## Nova onboarding guide

Select **Ask Nova** or the floating guide button to open the built-in StudyRoom assistant. Nova gives route-aware answers about creating rooms, joining with a code, timers, presence, shortcuts, sound, and statistics. Its quick actions can open the private-room flow with a chosen focus duration.

Nova is a deterministic product guide, not an external generative-AI service. It runs entirely in the browser, sends no questions to a third party, and clearly labels conversations as browser-local.

## Focus toolkit

Open **Soundscape** inside a room to choose procedural rain, brown noise, or a soft hum. Audio is generated locally in the browser, starts only after a user action, and remembers the selected sound and volume on that device.

The header music button starts or stops an original piano soundscape. Choose **Midnight**, **Cloud**, or **Sunrise** in the toolkit to change the pattern, and adjust music volume separately from ambience. Playback continues across pages, but never resumes automatically after a reload.

Haptics are off by default. Opt in to send gentle pulses when a timer starts or finishes, choose low/medium/high sensitivity, and use **Test pulse** for on-screen confirmation. Real vibration requires a supported device, most commonly Android Chrome; desktop browsers and iOS Safari may not expose the Vibration API. Timer state and completion toasts always provide a visual equivalent.

Set an optional session intention before starting the timer. **Focus mode** dims nonessential room controls, while the fullscreen action uses the browser's native fullscreen API when available.

History presents the week as an editorial rhythm chart. Hover or keyboard-focus a day to compare total, completed, and stopped minutes. The private reflection panel attaches short notes and one-click tags to completed sessions in browser local storage; these reflections are not sent to the server.

| Shortcut | Action |
| --- | --- |
| `F` | Toggle focus mode |
| `Space` | Toggle the soundscape (`M` also works) |
| `B` | Toggle focus music |
| `C` | Open room chat |
| `P` | Show people |
| `R` | Show rankings |
| `Shift+F` | Toggle fullscreen |
| `?` | Open the focus toolkit |
| `Esc` | Close the active dialog |

Shortcuts are disabled while typing in an input, textarea, select, or editable region, and while a button or link has keyboard focus. Session intentions, daily goals, sound and music preferences, haptic preferences, and volume stay in browser local storage; they are not sent to the server.

## Visual design

The final luxury theme uses deep emerald surfaces, champagne-gold details, warm ivory text, and a floating glass navbar. The active navigation pill measures its target and slides between routes; cards, buttons, inputs, and the Pomodoro ring share the same restrained hover and focus language. Emerald, Jade, and Champagne accents are available without changing the underlying surface system.

The ambient background layers an optimized WebP with a responsive Canvas 2D nebula: pre-rendered emerald and champagne sprites, harmonic curl motion, and 12 fine CSS particles. Particle density scales with the viewport, device pixel ratio is capped, hidden tabs pause the render loop, and `prefers-reduced-motion` keeps a still nebula while disabling the surrounding CSS motion. The light theme, system-theme support, and visible focus states preserve readability.

## Documentation

- [API and Socket.IO reference](server/docs/API.md)
- [Postman quick start](docs/postman-guide.md)
- [ER diagram and indexes](docs/ER-diagram.md)
- [Submission checklist](docs/submission-checklist.md)
- [LinkedIn post draft](docs/linkedin-post.md)
- [Deployment guide](docs/deployment.md)

## Deployment

The live capstone uses Vercel for the React client and Render for the Express API and Socket.IO backend. `client/vercel.json` proxies `/api` and `/socket.io` to Render so the browser stays on the submitted Vercel origin. The included Render Blueprint provides the zero-credential demo database and runtime JWT secrets; for persistent production, use MongoDB Atlas and set both JWT secrets plus the exact Vercel `CLIENT_URL` on the backend.

## Data and security notes

Rooms, messages, sessions, and refresh-token records are stored in MongoDB. Refresh tokens are hashed before storage and expire automatically. The server verifies room membership for every chat and timer mutation; the browser timer display never acts as the authority.

Ambient audio and piano music are synthesized with the Web Audio API instead of streaming or bundling audio files. Focus preferences, session intentions, haptic settings, and daily goals use browser local storage and can be cleared through the browser's site-data controls.
