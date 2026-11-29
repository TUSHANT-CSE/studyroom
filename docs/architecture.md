# StudyRoom Architecture

## Request flow

1. React sends REST requests to Express through the shared `api` client.
2. Protected routes validate the JWT access token and attach the user to the request.
3. Controllers enforce room membership or host ownership before touching data.
4. Mongoose models validate and persist application data.
5. Centralized error middleware converts failures into consistent JSON responses.

## Authentication flow

1. Passwords are hashed with bcrypt before storage.
2. Login returns a short-lived JWT access token.
3. A random refresh token is stored as a SHA-256 hash in MongoDB and sent as an HttpOnly cookie.
4. The frontend calls `/api/auth/refresh` when the access token expires.
5. Refresh rotates both tokens and revokes the previous refresh-token record.
6. Logout revokes the current refresh token and clears the cookie.

## Real-time flow

1. The browser opens a Socket.IO connection with its access token.
2. The server verifies the token and room membership before joining a socket room.
3. Presence is tracked as `roomId → userId → socketIds`, so multiple tabs do not create false offline events.
4. Chat mutations are validated and persisted before broadcast.
5. Typing indicators are transient and are never stored.
6. Disconnect removes only the affected socket and finalizes that user's active focus session early.

## Shared timer

The host's start request creates an authoritative timer record containing the mode, duration, start time, and end time. Online members receive active study-session records for focus mode. A server timeout finalizes the timer when the end time arrives; host stop, member leave, and server recovery can also finalize or reconcile elapsed sessions. The browser calculates the countdown from the server's end time but cannot change timer state unless it is the host.

## Browser-local focus tools

The focus toolkit uses the Web Audio API to synthesize rain, brown noise, and a soft hum without streaming or bundling audio files. A second scheduler creates original piano patterns from oscillator voices, envelopes, filtering, delay, and compression. The shared focus-tools context keeps music available across routes, persists mood and volume, and never autoplays after reload. Audio starts only after a user gesture and is cleaned up when the hook unmounts. Session intentions, daily goals, selected soundscapes, music settings, and volume are stored in browser local storage rather than MongoDB.

Haptics feature-detect `navigator.vibrate`, default to off, and store the opt-in and sensitivity locally. Timer start and completion requests use different patterns, while the interface always provides visual state and toast feedback. Vibration is best-effort: Android Chrome commonly supports it, while desktop browsers and iOS Safari may not, and device settings can suppress it.

Focus mode and fullscreen change only the presentation layer. Keyboard shortcuts are ignored while the user is typing, a button or link has keyboard focus, or a dialog is open. History export creates a UTF-8 BOM CSV in the browser, quotes every field, and prefixes spreadsheet-formula characters to prevent CSV injection.

Session reflections attach notes and one-click tags to completed-session IDs in browser local storage. The history chart reads the same authoritative weekly statistics as the dashboard and exposes total, completed, and stopped minutes through pointer and keyboard interactions. Reflection content remains private to the browser and does not alter server-side study records.

## Nova onboarding guide

Nova is a deterministic, browser-only product guide rather than an external generative-AI integration. It matches route-aware intents, returns authored StudyRoom help, and exposes safe quick actions such as opening the private-room flow or selecting a solo-focus duration. Conversation text stays in browser memory, no third-party model or API is called, and the interface identifies Nova as the built-in StudyRoom guide.

## Presentation structure

The dashboard uses a four-card KPI row above an asymmetric featured-room and daily-goal bento. The room route places the timer stage beside a translucent roster/chat rail on desktop and hands the same panels to a tabbed layout on mobile. History uses an editorial summary and interactive rhythm chart above focus-insight and private-reflection panels. Loading skeletons mirror each structure to avoid layout shifts.

## Visual system

The final dark theme maps the supplied luxury palette into shared CSS custom properties: `#080B09` main background, `#0B100D` page background, `#0D120F` navbar, `#111B15` cards, `#16241B` elevated cards, emerald/jade accents, champagne/antique-gold accents, `#F4EBDD` primary text, `#A9ADA5` muted text, and `#29372D` borders. Emerald, Jade, and Champagne accent variants reuse the same surfaces and accessible text colors; a separate light theme preserves contrast.

The desktop header and mobile dock use translucent glass surfaces. `AppShell` measures the active navigation link with `getBoundingClientRect` and moves a single indicator with transform and width transitions, updating on route changes and container resize. The ambient layer combines a subtle WebP underlay with a responsive Canvas 2D nebula built from pre-rendered radial sprites, an 18-second harmonic curl field, emerald/jade color, and champagne highlights. Particle counts scale with viewport area, canvas DPR is capped at 2, pointer influence is limited to fine pointers, hidden tabs stop rendering, and all listeners and animation frames are cleaned up on unmount. The room focus stage mounts a lower-density local nebula so the motion remains visible through the glass surface without reducing text contrast. Mobile room tabs use distinct emerald, sky, champagne, and orchid states with animated active fills, icon pulses, hover lift, and visible keyboard focus. `prefers-reduced-motion` renders a static nebula and disables the surrounding CSS, indicator, chart, tab, and ranking animations.

## Weekly leaderboard

The aggregation starts at Monday 00:00 in the configured `APP_TIMEZONE`, matches completed or stopped sessions, groups by user, sums focus minutes, counts sessions, looks up each user's display profile, and sorts by minutes descending. Compound indexes support the user and room history queries.

## Security boundaries

- `.env` files are ignored by Git.
- Passwords and refresh tokens are never stored in plaintext.
- API input is validated before controller logic.
- Authentication, membership, and host-only authorization are separate middleware concerns.
- Helmet, CORS, rate limits, message length limits, and centralized errors are enabled.
- React renders API text as text, not raw HTML.
