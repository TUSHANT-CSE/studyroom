# StudyRoom API

Base URL: `/api`  
Project: StudyRoom  
Project ID: `2501730294`

All JSON success responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "message": "..." }` with an appropriate HTTP status. Validation errors may also include `details` outside production.

## Health

### GET `/api/health`

Public. Reports process uptime without requiring a database round trip.

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "project": "StudyRoom",
    "projectId": "2501730294",
    "uptime": 123.45
  }
}
```

## Authentication

Access tokens are JWTs valid for 15 minutes. Send them as `Authorization: Bearer <accessToken>`. Refresh tokens are rotating JWTs valid for 7 days; only their SHA-256 hashes are stored in MongoDB.

Registration and login set an HttpOnly cookie named `studyroom_refresh`:

- Path: `/api/auth`
- SameSite: `none` and Secure in production; `lax` and non-Secure otherwise
- Max age: 7 days
- Access tokens are returned in JSON for the client to send in the `Authorization` header; refresh tokens remain HttpOnly cookies

Production clients must use HTTPS and send credentials with cross-origin requests. Refresh requests need the cookie but do not need the access token. Each successful refresh deletes the old token and issues a new access/refresh pair, so replaying the old cookie returns `401`.

### POST `/api/auth/register`

```json
{
  "name": "Tushant Yadav",
  "projectId": "2501730294",
  "password": "StudyRoom@2026",
  "color": "#6366f1"
}
```

`name` is 2-40 characters, `projectId` is exactly 10 digits, `password` is 8-72 characters, and `color` is an optional six-digit hex color. Returns `201`:

```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Tushant Yadav",
      "projectId": "2501730294",
      "role": "member",
      "color": "#6366f1",
      "currentSubject": ""
    },
    "accessToken": "eyJhbGciOi..."
  }
}
```

The response also sets the refresh cookie. Passwords and token hashes are never serialized.

### POST `/api/auth/login`

```json
{ "projectId": "2501730294", "password": "StudyRoom@2026" }
```

Returns the same `user` and `accessToken` payload and rotates the login session by setting a new refresh cookie. Invalid credentials return `401`.

### POST `/api/auth/refresh`

No body is required. Reads `studyroom_refresh`, rotates it, and returns `{ "success": true, "data": { "user": ..., "accessToken": ... } }`. Missing, expired, revoked, or replayed tokens return `401`.

### POST `/api/auth/logout`

Reads and revokes the current refresh token, clears the cookie, and returns:

```json
{ "success": true, "data": { "message": "Logged out" } }
```

### GET `/api/auth/me`

Protected. Returns `{ "success": true, "data": { "user": ... } }`.

### PATCH `/api/auth/profile`

Protected. Accepts any non-empty subset of `name`, `color`, and `currentSubject` (maximum 60 characters):

```json
{ "name": "Tushant Yadav", "color": "#0ea5e9", "currentSubject": "MERN Capstone" }
```

Returns `{ "success": true, "data": { "user": ... } }`.

## Rooms

All room and study endpoints require a valid access token. Creating the first room promotes `User.role` to `host`; timer authorization still checks the actual `Room.host` on every request.

### GET `/api/rooms`

Lists public rooms and private rooms containing the current user. Each room includes populated `host`/`members` and an `onlineCount` derived from Socket.IO presence.

### POST `/api/rooms`

```json
{
  "name": "Late Night Legends",
  "description": "Focused capstone study sessions",
  "isPublic": true,
  "focusMinutes": 25,
  "breakMinutes": 5
}
```

`name` is 2-80 characters; description is optional up to 500 characters. Optional timer defaults are 5-120 focus minutes and 5-60 break minutes. The server generates a unique six-character uppercase code, adds the creator to `members`, and returns `201` with the room and `onlineCount`.

### POST `/api/rooms/join`

```json
{ "code": "FOCUS2" }
```

Codes are case-insensitive. A valid code adds the user idempotently and returns the populated room. A missing code returns `404`.

### GET `/api/rooms/:id`

Protected. Members receive the full room; signed-in nonmembers may preview public rooms. Returns the populated room, persisted timer, `onlineCount`, and `onlineMembers` (`_id`, `name`, `color`, `currentSubject`). Private rooms require membership.

### POST `/api/rooms/:id/leave`

Protected and membership-only. Removes a non-host member and finalizes any active focus session for that user. The current host receives `403` while still owning the room.

### GET `/api/rooms/:id/messages`

Protected and membership-only. Returns the latest 100 messages in chronological order.

### GET `/api/rooms/:id/leaderboard`

Protected. Members and signed-in previewers of public rooms may read the ranking; private rooms require membership. Aggregates completed and stopped sessions started between the current local Monday at 00:00 and the next local Monday. Returns entries sorted by minutes descending:

```json
{
  "success": true,
  "data": [
    { "userId": "507f1f77bcf86cd799439011", "name": "Tushant Yadav", "color": "#6366f1", "minutes": 125, "sessions": 4 }
  ]
}
```

### POST `/api/rooms/:id/timer/start`

Room host only.

```json
{ "mode": "focus", "minutes": 25 }
```

`mode` is `focus` or `break`; `minutes` is optional and must be an integer from 5 to 120. Defaults are 25 minutes for focus and 5 for break. The server calculates and persists `startedAt` and `endsAt`. Focus timers create active `StudySession` documents only for online room members. Starting while another timer is active returns `409`.

Response data contains `room` and `sessionsCreated`. The room also receives `timer:update`.

### POST `/api/rooms/:id/timer/stop`

Room host only. Stops the current timer and finalizes active sessions with elapsed whole minutes, with a minimum of one minute when any time elapsed. Manual stops use session status `stopped`; natural completion uses `completed`. Stopping an inactive timer is idempotent.

## Study

### GET `/api/study/history`

Returns the current user's 50 latest sessions, newest first, with each room populated as `{ "_id", "name", "code" }`.

### GET `/api/study/stats`

Returns authoritative totals for the signed-in user. Calendar windows and streaks use `APP_TIMEZONE` (default `Asia/Kolkata`), so the API, dashboard, history, and leaderboard agree regardless of the server's system timezone.

```json
{
  "success": true,
  "data": {
    "weeklyMinutes": 125,
    "allTimeMinutes": 890,
    "completedSessions": 24,
    "stoppedSessions": 7,
    "totalSessions": 31,
    "weeklySessions": 6,
    "weeklyCompletedSessions": 5,
    "weeklyStoppedSessions": 1,
    "averageSessionMinutes": 29,
    "currentStreak": 4,
    "longestStreak": 9,
    "weekStart": "2026-11-23T00:00:00.000Z",
    "weekEnd": "2026-11-30T00:00:00.000Z",
    "weekStartKey": "2026-11-23",
    "weekLastDayKey": "2026-11-29",
    "timeZone": "Asia/Kolkata",
    "weeklyDays": [
      {
        "date": "2026-11-23",
        "minutes": 50,
        "completedMinutes": 50,
        "stoppedMinutes": 0,
        "sessions": 2,
        "completedSessions": 2,
        "stoppedSessions": 0,
        "isToday": false
      }
    ]
  }
}
```

`weeklyDays` always contains seven Monday-to-Sunday entries, including zero-focus days. `weeklyMinutes` is the sum of those daily values. Completed and stopped sessions both contribute focus minutes; active sessions and zero-duration records do not. `completedSessions` counts only completed records, while `totalSessions` counts completed plus stopped records. Streaks use distinct local dates with positive duration and may begin yesterday when there is no session today.

## Socket.IO

Connect to the same origin with the access token in handshake auth:

```js
const socket = io('/', {
  auth: { token: accessToken },
  transports: ['websocket']
});
```

Invalid or missing tokens are rejected during the Socket.IO handshake. Event handlers support an optional acknowledgement callback. Acknowledgement failures use `{ "success": false, "message": "..." }`; failures are also emitted as `room:error` with `{ "event", "message" }`.

### Client events

| Event | Payload | Behavior |
| --- | --- | --- |
| `room:join` | `{ "roomId": "..." }` | Checks MongoDB membership, finalizes an expired timer, joins the socket room, and creates a remaining-time focus session when applicable. |
| `room:leave` | `{ "roomId": "..." }` | Removes only this socket; the user's session is finalized when their last tab leaves or disconnects. |
| `presence:update` | `{ "subject": "MERN Capstone" }` | Persists the subject and relays it to the user's joined rooms. |
| `chat:message` | `{ "roomId": "...", "text": "Hello", "clientId": "uuid" }` | Checks membership, persists before broadcasting, and deduplicates by `roomId` plus `clientId`. Text is 1-500 characters. |
| `chat:typing` | `{ "roomId": "...", "isTyping": true }` | Checks membership and relays typing state without persistence. Clients must expire their own typing indicator. |

### Server events

| Event | Payload |
| --- | --- |
| `room:presence` | `{ "roomId", "onlineCount", "onlineMembers": [...] }` |
| `presence:update` | `{ "roomId", "userId", "subject" }` |
| `chat:message` | Persisted message with room/user IDs, sender snapshot, text, clientId, and createdAt |
| `chat:typing` | `{ "roomId", "userId", "name", "isTyping" }` |
| `timer:update` | `{ "roomId", "timer": { "mode", "active", "durationMinutes", "endsAt", "startedAt", "startedBy", "sessionIds" } }` |
| `room:error` | `{ "event", "message" }` |

Presence is multi-tab safe: multiple sockets for one user count as one online member. Joining, leaving, and disconnecting emit refreshed presence. Disconnecting the last tab finalizes that user's active focus session early. Timer finalization jobs are de-duplicated in the process and restored for active persisted timers at server startup.

## Common errors

- `400`: malformed JSON, invalid fields, or invalid IDs
- `401`: missing/invalid/expired access token or invalid refresh session
- `403`: valid user without room membership or host permission
- `404`: unknown room, code, or route
- `409`: duplicate project ID, active timer, or duplicate unique record
- `413`: request body over 64 KB
- `429`: API or authentication rate limit exceeded
- `503`: database unavailable

## Production static hosting

When `NODE_ENV=production`, the server serves `../client/dist` after all `/api` routes. Client-side routes fall back to `index.html`; unknown `/api` routes continue to return JSON `404` responses.
