# StudyRoom Demo Script

A five-minute walkthrough for the capstone presentation.

## 1. Introduction — 30 seconds

“This is StudyRoom, my MERN capstone project 15 for project ID 2501730294. It gives students a shared virtual room with live presence, a synchronized focus timer, chat, weekly focus analytics, and a built-in guide called Nova.”

## 2. Authentication — 35 seconds

- Show the registration page and explain the 10-digit project ID.
- Log in as Tushant Yadav (`2501730294`) with the development demo password `StudyRoom@2026`.
- Note that development mode uses a temporary in-memory database and resets when the development server restarts.
- Open browser developer tools and show that the refresh token is an HttpOnly cookie while API requests use a bearer access token.
- Show the profile page and update the current study subject.
- Open **Ask Nova**, choose **How do I create a study room?**, and show that the answer offers a working **Create a private room** action.
- Explain that Nova is an honest built-in guide: it answers from StudyRoom's own feature rules and does not send questions to an external AI service.

## 3. Room creation and multi-user presence — 55 seconds

- Open **Late Night Legends** or create **Operating Systems Sprint**.
- Copy the invite code.
- In a second browser or incognito window, log in as Demo Learner and join by code.
- Return to the host window and point out the live member list, status pills, online count, room-wide weekly focus, and current subject.
- Explain the split-screen layout: the timer remains the primary stage while the translucent right rail keeps people and chat visible without clutter.
- Set a session intention such as “Finish the timer and chat demo” and explain that it is saved locally for that room.

## 4. Shared timer, focus tools, and chat — 110 seconds

- Open **Soundscape**, play soft rain, switch to brown noise, and adjust the volume.
- Explain that the Web Audio API generates these sounds locally; no audio files are downloaded and preferences stay on the device.
- Use the header music button to play the original piano, then show the Midnight, Cloud, and Sunrise moods and the separate music volume.
- Mention `B` as the music shortcut and demonstrate that playback continues across pages but does not autoplay after reload.
- On an Android device, opt into haptics, choose a sensitivity, and press **Test pulse**. On desktop, explain the unsupported-device guidance and the visual timer feedback.
- Start a 25-minute focus timer as host.
- Show that both browsers display the same server-provided end time.
- Explain that the server stores the end time and finalizes study sessions; the UI does not control the authoritative timer.
- Enable **Focus mode** and show the keyboard shortcut helper with `?`.
- Exchange chat messages and show the typing indicator and persisted history.
- Point out that shortcuts stop working while typing in a form field.

## 5. History, daily goal, and export — 45 seconds

- Open the study history page.
- Show session duration, subject, status, weekly chart, current streak, and all-time focus.
- Hover or keyboard-focus a day on **This week's rhythm** and compare completed versus stopped minutes.
- Open a completed session in **Session reflections**, add a short note, and toggle a tag such as **Deep work**; explain that reflections stay in browser local storage.
- Explain the Monday–Sunday, timezone-aware statistics and why completed and stopped sessions count while active sessions do not.
- Change the daily focus goal on the dashboard and show that progress updates from authoritative daily totals.
- Return to history and click **Export CSV** to download the filtered session list.

## 6. Architecture and close — 15 seconds

Show the repository structure and highlight:

- Express MVC folders
- Mongoose relationships, validation, indexes, and TTL index
- bcrypt and rotating JWT refresh tokens
- Protected routes and host-only RBAC
- Centralized error handling
- Socket.IO membership checks
- MongoDB aggregation for the weekly leaderboard
- Web Audio soundscapes, generative piano music, and browser-local focus preferences
- Optional best-effort haptics with sensitivity controls and visual feedback
- Nova's route-aware onboarding help and private-room quick action
- Automated integration tests, Postman collection, and ER diagram

End with the GitHub and live deployment links.
