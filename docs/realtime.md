# Real-time updates (Socket.IO)

Changes made by one member appear for the other members who have the same board open, without
refreshing. The Socket.IO server shares the port of the REST API (`http://localhost:5000`).

## Connecting
- The client sends its login token: `io(url, { auth: { token } })`. A missing, invalid or expired token,
  or an unknown user, is refused (`connect_error: unauthorized`).
- One shared connection per browser tab. It opens when the first board page opens and closes when the last
  one is left. It reconnects by itself and joins its boards again.

## Rooms and the access rule
- Each board has a room named after the board id.
- **A socket can join a board's room only if the user is a member of that board** (same rule as the REST API).
- Clients cannot send events to a room. Only the server broadcasts, after a REST request succeeded.
- When a member is removed, their sockets leave the room and receive `board:removed`.
  When a board is deleted, everyone receives `board:deleted` and the room is emptied.

## Client to server
| Event | Arguments | Answer (acknowledgement) |
|---|---|---|
| `board:join` | `boardId` | `{ ok: true }` or `{ ok: false, message }` (`Invalid board ID`, `Board not found`, `You are not allowed to access this board`) |
| `board:leave` | `boardId` | `{ ok: true }` |

## Server to client
Every payload contains `boardId` and `actorId` (the user who made the change).

| Event | Extra payload | Sent when |
|---|---|---|
| `card:created`, `card:updated`, `card:moved`, `card:archived`, `card:deleted` | `card` or `cardId` | cards are created, edited, moved, archived, copied or deleted |
| `card:updated` | `cardId`, `change`: `members`, `labels`, `dueDate` or `checklist` | assignees, labels, due date or a checklist changes |
| `comment:created`, `comment:updated`, `comment:deleted` | `cardId`, `commentId` | comments change |
| `label:created`, `label:updated`, `label:deleted` | `labelId` | board labels change |
| `list:changed` | `listId` | a list is created, edited, moved, archived, restored or deleted |
| `board:removed` | | you were removed from the board |
| `board:deleted` | | the board was deleted |

## Skipping the sender
The browser that made a change sends its socket id in the `X-Socket-Id` header of the REST request.
The server does not send that socket the event, so there is no echo. The same user's other tabs do receive it.

## Environment variables
- Backend `CLIENT_URL`: allowed browser origins (comma separated). Required for deployment.
- Frontend `VITE_SOCKET_URL`: the server URL if it is not `http://localhost:5000`.
