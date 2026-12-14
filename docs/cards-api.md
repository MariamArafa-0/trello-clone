# Cards API (Member 4)

Base URL: `http://localhost:5000/api`. Every request needs `Authorization: Bearer <token>`.
Only members of the card's board may use these endpoints.

## Endpoints

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/lists/:listId/cards` | `{ "title": "Write report" }` | 201 `{ message, card }` |
| GET | `/lists/:listId/cards` | | 200 `{ cards }` |
| GET | `/cards/:id` | | 200 `{ card }` |
| PUT | `/cards/:id` | any of `title`, `description`, `isComplete`, `coverColor` | 200 `{ message, card }` |
| DELETE | `/cards/:id` | | 200 `{ message }` (also deletes its comments) |
| PATCH | `/cards/:id/move` | `{ "listId": "...", "index": 0 }` | 200 `{ message, card }` |
| PATCH | `/cards/:id/archive` | `{ "isArchived": true }` | 200 `{ message, card }` |

### Extras

| Method | Path | Purpose |
|---|---|---|
| GET | `/boards/:boardId/cards?archived=false` | All cards of a board in one request |
| GET | `/cards/search?q=text` | Search title and description in your boards (max 20) |
| GET | `/cards/archived?boardId=...` | Archived cards of one board (or of all your boards without `boardId`) |
| POST | `/cards/:id/copy` | Duplicate a card (comments are not copied) |

## Rules

- `title`: required, up to 500 characters. `description`: up to 10000.
- `coverColor`: `null` or green, yellow, orange, red, purple, blue, sky, lime, pink, black.
- `index`: 0 is the top. If left out, the card goes to the bottom.
- A card can only move to a list on the same board, and not to an archived list.
- Nothing on an archived board can be changed (409). Restoring a card needs its list to be visible (409 otherwise).
- Due dates, labels and assignees are changed through Member 5's endpoints.

## Card object

```json
{
  "_id": "...", "title": "Write report", "description": "", "position": 1000,
  "list": "...", "board": "...", "createdBy": "...",
  "isComplete": false, "isArchived": false, "cover": { "color": "blue" },
  "dueDate": "2026-12-20T00:00:00.000Z",
  "labels": [{ "_id": "...", "name": "Urgent", "color": "red" }],
  "assignees": [{ "_id": "...", "fullName": "..." }],
  "checklists": [], "commentCount": 0
}
```

## Errors

`{ "message": "..." }` with 400 (invalid input), 401 (not logged in), 403 (not a board member),
404 (not found) or 500.

## Real-time events (for Socket.IO)

After `app.set("io", io)` the API emits to the room named by the board id:
`card:created`, `card:updated`, `card:moved`, `card:archived` (payload `{ card, actorId }`)
and `card:deleted` (payload `{ cardId, actorId }`).
