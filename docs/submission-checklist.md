# StudyRoom Submission Checklist

**Student:** Tushant Yadav  
**Project ID:** 2501730294  
**Allotted project:** 15 — StudyRoom – Virtual Study Room

## Google Form links

- [x] GitHub repository link — https://github.com/TUSHANT-CSE/studyroom
- [x] Live deployment link — https://studyroom-gilt.vercel.app/login
- [ ] LinkedIn post link

Demo login: host `2501730294` or member `2501730001`, password `StudyRoom@2026`.

## Required repository deliverables

- [x] README with setup instructions and environment variables
- [x] API documentation
- [x] Postman collection for all APIs
- [x] Database schema / ER diagram
- [x] Screenshots of desktop and mobile UI
- [x] Regular Git commits
- [x] `.env.example` with no real secrets committed
- [x] 1080p cinematic intro video with poster frame
- [x] Corrected interactive light-beam HTML showcase
- [x] Product walkthrough video

## Demo verification

- [x] Register and log in with a 10-digit project ID
- [x] Access token and refresh token rotation work
- [x] Create a room and copy its invite code
- [x] Join from a second browser profile
- [x] Online presence updates in real time
- [x] Host starts the shared Pomodoro timer
- [x] Members see the same server-authoritative end time
- [x] Chat is saved and delivered live
- [x] Study history records focus sessions
- [x] Weekly focus-hours leaderboard uses aggregation
- [x] Member cannot call host-only timer routes
- [x] Mobile layout works without horizontal scrolling
- [x] Production build succeeds from a clean clone
- [x] Procedural rain, brown-noise, and hum soundscapes play and persist volume
- [x] Generative piano starts from a trusted click, persists mood/volume, continues across pages, and never autoplays after reload
- [x] Haptics default off, support opt-in and low/medium/high patterns, and provide visual test/completion feedback
- [x] Focus mode, session intentions, and keyboard shortcuts work with typing guards
- [x] Native fullscreen enters and exits in a focused desktop browser
- [x] Daily goal persists and updates from authoritative daily focus totals
- [x] History exports a UTF-8 BOM CSV that saves to disk with session data
- [x] Bento dashboard shows four KPI cards, featured room, daily goal, quick durations, rooms, and weekly chart
- [x] Split-screen room balances the timer stage and roster/chat rail, with working mobile tabs and command dock
- [x] Dedicated room nebula animates inside the focus stage and remains readable on desktop and mobile
- [x] Focus/Chat/People/Rankings tabs have distinct colors, animated active states, hover feedback, and keyboard focus
- [x] Capstone demo MP4 is 1280×720, approximately 28 seconds, and contains six real-interface scenes
- [x] Editorial history chart supports pointer and keyboard day exploration with completed and stopped series
- [x] Private reflection notes and one-click tags persist by completed session
- [x] Nova answers route-aware onboarding questions and its private-room quick action opens the correct flow
- [x] Nova remains browser-local, identifies itself as a built-in guide, closes with Escape, and restores launcher focus

## Verification record — 2026-11-29

- Final `npm test`: 14/14 date, seed, API, authentication, room, timer, chat, presence, and statistics tests passed.
- Final `npm run check`: backend checks and the production client build passed.
- Final clean temporary copy on 2026-11-29: `npm ci`, all 14 integration tests, backend syntax checks, and the production client build passed with 0 reported vulnerabilities; Vite transformed 1650 modules.
- Real-browser checks passed for login, dashboard, create-room modal, room presence, timer start/countdown/stop, subject updates, chat, rankings, history, and theme switching.
- Advanced-tool checks passed for sound selection and playback, volume persistence, focus mode, session-intention persistence, keyboard shortcuts, input guards, daily-goal persistence, native fullscreen entry/exit, and CSV generation plus disk download.
- Piano checks passed through a trusted browser click: Web Audio reached the running state, oscillator scheduling advanced, the equalizer activated, mood/volume persisted, playback continued across routes, and reload left music off.
- The `B` shortcut toggled the global music control in a real browser event. With reduced motion enabled, the equalizer animation became `none` and the bars stayed at a static scale.
- Haptic patterns were verified with a mocked Vibration API: default-off state, opt-in pulse, low/medium/high sensitivity, test pulse, timer-start pattern, and timer-completion pattern. The test-pulse status confirmed both an accepted `[28]` pulse and the visual fallback when the browser rejected it. Actual vibration still depends on supported hardware and browser/device settings.
- The toolkit was inspected at 1440px and 390px with no horizontal overflow; test pulses and completion toasts provide visual feedback when vibration is unavailable or suppressed.
- The final CSV contained a UTF-8 BOM, eight quoted headers, and 11 session rows.
- Dashboard, history, and leaderboard share authoritative weekly/all-time totals, Monday–Sunday boundaries, positive-duration streaks, and the configured application timezone.
- Home and New room no longer appear active together; the mobile create action has no overlapping negative-margin layout.
- Personal and room-wide totals were reconciled against the same finalized-session records so personal history and room rankings keep their correct scopes.
- Luxury-system checks confirmed the supplied emerald/gold dark surfaces, readable light theme, Emerald/Jade/Champagne accents, and champagne-gold timer stroke.
- The floating desktop header and mobile dock passed at 1440px and 390px; the measured active indicator uses a 420ms transform/width transition, and the canvas nebula plus 12 CSS particles render without horizontal overflow. A DPR 3 mobile check capped the canvas backing store at 1.5×.
- Reduced-motion checks keep the nebula canvas static and disable the surrounding artwork, particles, orbs, marquee, timer orbit, navigation transitions, chart reveal, and ranking-bar animation. Hidden-tab checks confirmed the render loop paused and resumed with tab visibility.
- Trusted `Space` key events toggled ambient sound, called `preventDefault`, and preserved `M` as an alternate. Space typed normally in chat, retained native button activation, and did not toggle audio while a dialog was open, while repeated, or with a modifier held.
- Bento dashboard geometry passed at 1440px and collapsed without horizontal overflow at 390px; the selected solo-focus duration carried into the private-room flow.
- Split-screen room panels measured equal height on desktop. Timer start/stop, selected mode, member status pills, chat submission, and mobile Focus/Chat/People/Rankings tabs passed in a real browser.
- The dedicated room nebula rendered a second animated canvas with changing pixels, no horizontal overflow, and readable content. Mobile tabs reported distinct emerald, sky, champagne, and orchid active borders/backgrounds, and each panel opened correctly.
- The demo video was rendered from the real interface at 1280×720 and validated at approximately 28 seconds with six scenes: dashboard, room, history, Nova, mobile dashboard, and mobile focus room.
- The editorial history chart rendered seven keyboard-focusable day targets, announced total/completed/stopped minutes, and updated its tooltip on pointer and keyboard focus. Reflection tags toggled and persisted at desktop and mobile widths.
- Nova's dashboard and room prompts returned route-aware guidance, the private-room action created the expected room draft, and Escape closed the panel with focus returned to the launcher. Its mobile room panel cleared the command dock without overlap.
- An expired access token and missing refresh cookie returned cleanly to the login page without triggering the fatal error boundary.
- Screenshots: [desktop dashboard](../docs/dashboard-desktop.png), [mobile dashboard](../docs/dashboard-mobile.png), [desktop room](../docs/room-desktop.png), [mobile room](../docs/room-mobile.png), [desktop history](../docs/history-desktop.png), [mobile history](../docs/history-mobile.png), [Nova onboarding guide](../docs/nova-assistant.png), [focus toolkit](../docs/focus-toolkit.png), [mobile focus toolkit](../docs/focus-toolkit-mobile.png), [haptic controls](../docs/focus-haptics.png), [mobile haptic controls](../docs/focus-haptics-mobile.png).

## Verification record — 2026-11-30

- Final `npm test`: 14/14 integration tests passed; `npm run check` and the production client build passed.
- The submitted Vercel alias `https://studyroom-gilt.vercel.app` points to the final Ready production deployment.
- Live `/api/health` returned 200; host and member logins returned 200 with the correct roles; refresh rotation returned 200 with a new access token and refresh cookie.
- Socket.IO returned a valid Engine.IO handshake, and browser polling requests with session IDs returned 200. The deployed room showed one member online, accepted a chat message, and reported no offline state.
- The deployed host timer started, counted down from the server-synchronized state, and stopped successfully.
- The live dashboard and room were checked at a 349px mobile viewport with no horizontal overflow after the compact header fix; the mobile music control measured 38×38.
- The GitHub README cinematic poster loaded at 1280×720 and linked to the 1080p MP4. The corrected light-beam HTML loaded all six screenshots, and canvas checksums changed across a 2.6-second interval, confirming the particle animation continued advancing.

## Viva preparation

Be ready to explain MVC structure, bcrypt password hashing, access/refresh tokens, protected and role-based routes, Mongoose relationships and indexes, the leaderboard aggregation, Socket.IO room membership checks, timer reconciliation, and centralized error handling.
