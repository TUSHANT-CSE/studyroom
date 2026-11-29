# StudyRoom ER Diagram

```mermaid
erDiagram
    USER ||--o{ REFRESH_TOKEN : owns
    USER ||--o{ ROOM : hosts
    USER }o--o{ ROOM : joins
    USER ||--o{ STUDY_SESSION : completes
    ROOM ||--o{ STUDY_SESSION : tracks
    USER ||--o{ MESSAGE : sends
    ROOM ||--o{ MESSAGE : contains

    USER {
        ObjectId _id PK
        string name
        string projectId UK
        string password
        string role
        string color
        string currentSubject
        date createdAt
    }

    REFRESH_TOKEN {
        ObjectId _id PK
        ObjectId user FK
        string tokenHash UK
        date expiresAt
        date createdAt
    }

    ROOM {
        ObjectId _id PK
        string name
        string description
        string code UK
        ObjectId host FK
        ObjectId[] members
        boolean isPublic
        object timer
        date createdAt
    }

    STUDY_SESSION {
        ObjectId _id PK
        ObjectId user FK
        ObjectId room FK
        string subject
        date startedAt
        date endedAt
        number durationMinutes
        string status
    }

    MESSAGE {
        ObjectId _id PK
        ObjectId room FK
        ObjectId user FK
        string senderName
        string senderColor
        string text
        string clientId
        date createdAt
    }
```

## Important indexes

- `User.projectId`: unique
- `Room.code`: unique
- `Room.members`: indexed for room discovery
- `StudySession`: compound indexes on `{ user, startedAt }` and `{ room, startedAt }`
- `Message`: compound index on `{ room, createdAt }` and a text index on `text`
- `RefreshToken.tokenHash`: unique
- `RefreshToken.expiresAt`: TTL index for automatic cleanup

## Aggregation use case

The weekly leaderboard matches completed or stopped study sessions from the current Monday, groups minutes and session counts by user, looks up the user's profile, and sorts by total focus minutes descending.
