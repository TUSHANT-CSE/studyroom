# Postman Quick Start

1. Import `docs/StudyRoom.postman_collection.json` into Postman.
2. Set the `baseUrl` collection variable to `http://localhost:5000` or your deployed API origin.
3. Use **Login** for the seeded demo accounts. Use **Register** only with a new 10-digit project ID; registering an existing ID correctly returns `409`.
4. Keep Postman's cookie handling enabled so `/api/auth/refresh` can rotate the HttpOnly refresh cookie.
5. Run **Create room**. The collection automatically stores `roomId` and `roomCode` from `body.data`.
6. Use the room, timer, chat-history, leaderboard, and study requests in order.
7. To test a second user, change the register/login body to another 10-digit project ID and join using `roomCode`.

The Socket.IO events are documented in [API.md](../server/docs/API.md) and are exercised by the automated integration suite.
