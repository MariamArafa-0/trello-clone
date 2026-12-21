# Trello Clone

A Trello-style team task management app built with the **MERN stack** (MongoDB, Express, React, Node.js).
Teams create boards, organize work as cards inside lists, drag cards around, discuss them in comments,
and see each other's changes live. A generative AI feature summarizes the comment thread of a card.

Built for the **Web Development, Fall 26** course project (Project Idea 3: Team Task Management).

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Getting started](#getting-started)
5. [Environment variables](#environment-variables)
6. [Access rules](#access-rules)
7. [Real-time updates](#real-time-updates)
8. [AI comment summary](#ai-comment-summary)
9. [API overview](#api-overview)
10. [Database schema](#database-schema)
11. [Deployment](#deployment)
12. [Team and contributions](#team-and-contributions)
13. [Known limitations](#known-limitations)

---

## Features

### Basic requirements

| # | Requirement | Where it lives |
|---|---|---|
| 1 | Account creation and login | `authController.js`, `Login.jsx`, `Register.jsx` |
| 2 | View and edit profile | `userController.js`, `Profile.jsx` |
| 3 | Create a board | `boardController.js`, `CreateBoardModal.jsx` |
| 4 | Invite members to a board and remove them | `ManageMembersModal.jsx`, `POST/DELETE /api/boards/:id/members` |
| 5 | Create, edit and delete lists | `listController.js`, `BoardLists.jsx` |
| 6 | Create, edit and delete cards | `cardController.js`, `ListCards.jsx`, `CardForm.jsx` |
| 7 | Move and reorder cards with drag and drop | `@hello-pangea/dnd` (cards), custom pointer drag (lists) |
| 8 | Assign members to cards | `cardCollabController.js`, `CardMembers.jsx` |
| 9 | Due dates and labels on cards | `cardCollabController.js`, `labelController.js`, `CardDueDate.jsx`, `CardLabels.jsx` |
| 10 | Comment on cards | `commentController.js`, `CardComments.jsx` |
| 11 | Search boards and cards | `GET /api/boards/search`, `GET /api/cards/search` |
| 12 | Real-time updates without refreshing | Socket.IO, see [Real-time updates](#real-time-updates) |

### AI integration

Users can summarize the comment thread of a card with generative AI (Gemini or Anthropic).
See [AI comment summary](#ai-comment-summary).

### Extra features

- Starred boards and board archiving
- List colors, list archive and restore
- **Card limit (WIP) per list**: a full list refuses new cards
- Card archive, restore and copy
- Card covers, start dates and "complete" status
- Checklists with items and item due dates
- Card filters (labels, members, due date) and a workspace archive view
- Open card is kept in the address bar (`?card=<id>`), so it survives a refresh and can be shared

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite, `@hello-pangea/dnd`, `socket.io-client`, axios |
| Backend | Node.js, Express 5, Mongoose 9, Socket.IO 4 |
| Database | MongoDB (Atlas or a local replica set) |
| Auth | JWT (7 days), passwords hashed with bcryptjs |
| AI | Google Gemini or Anthropic Claude through their REST APIs |

---

## Project structure

```
trello-clone/
├── backend/
│   ├── .env.example
│   └── src/
│       ├── server.js            Express + Socket.IO bootstrap
│       ├── config/db.js         MongoDB connection
│       ├── models/              User, Board, List, Card, Comment, Label
│       ├── routes/              auth, users, boards (+ lists), cards, collaboration
│       ├── controllers/         request handlers
│       ├── middleware/          JWT authentication
│       ├── services/            aiService.js (Gemini / Anthropic)
│       ├── socket/              Socket.IO auth, rooms, broadcasts
│       └── utils/               access rules, positions, CORS, board events
├── frontend/
│   └── src/
│       ├── pages/               Login, Register, Dashboard, BoardPage, Profile
│       ├── features/boards/     lists, members, search, archive
│       ├── features/cards/      cards, card modal, comments, labels, checklists, AI summary
│       ├── realtime/            shared socket connection and hooks
│       ├── services/            API calls
│       └── context/             AuthContext
├── docs/                        cards-api.md, cards-integration.md, realtime.md
└── postman/                     Postman collection (Board API)
```

---

## Getting started

### Prerequisites

- **Node.js 20.19 or newer** (22 recommended)
- A **MongoDB database**: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster is the easiest option
- Optional: an API key from Google AI Studio or the Anthropic Console, for the AI summary

> **Important:** list changes use MongoDB transactions, which need a **replica set**.
> Atlas clusters already are one. A plain local `mongod` is not, so creating, editing or moving lists
> would fail. For local MongoDB, start it as a single-node replica set (`mongod --replSet rs0`, then run
> `rs.initiate()` once in `mongosh`) or just use Atlas.

### 1. Clone and install

```bash
git clone https://github.com/MariamArafa-0/trello-clone.git
cd trello-clone

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure the backend

```bash
cd backend
cp .env.example .env      # on Windows: copy .env.example .env
```

Open `backend/.env` and fill in your own values (see [Environment variables](#environment-variables)).
**Never commit `.env`**: it is listed in `.gitignore`.

### 3. Run

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd backend
npm run dev

# Terminal 2: web app on http://localhost:5173
cd frontend
npm run dev
```

Open <http://localhost:5173>, create an account, and create your first board.

### Scripts

| Where | Command | What it does |
|---|---|---|
| `backend` | `npm run dev` | Start the API with nodemon (auto restart) |
| `backend` | `npm start` | Start the API with node |
| `frontend` | `npm run dev` | Start the Vite dev server |
| `frontend` | `npm run build` | Production build into `frontend/dist` |
| `frontend` | `npm run preview` | Serve the production build locally |
| `frontend` | `npm run lint` | Run ESLint |

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | no | API port (default `5000`) |
| `MONGO_URI` | **yes** | MongoDB connection string |
| `JWT_SECRET` | **yes** | Long random text used to sign login tokens |
| `CLIENT_URL` | for deployment | Allowed browser origins, comma separated (for CORS and Socket.IO). Localhost is always allowed outside production |
| `NODE_ENV` | for deployment | Set to `production` when deployed (localhost origins are then refused) |
| `AI_PROVIDER` | for AI | `gemini` or `anthropic` |
| `AI_API_KEY` | for AI | The provider's API key |
| `AI_MODEL` | gemini: yes | Model name. For Anthropic it falls back to a default |
| `AI_TIMEOUT_MS` | no | AI request timeout (default 25000) |
| `DNS_SERVERS` | no | Only if Atlas fails with `querySrv ECONNREFUSED`, for example `8.8.8.8,1.1.1.1` |

### Frontend (Vite)

| Variable | Description |
|---|---|
| `VITE_API_URL` | API base URL including `/api`. Default `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Socket.IO server URL. Default `http://localhost:5000` |

---

## Access rules

- Every API route except register and login needs `Authorization: Bearer <token>`.
- **A board is visible only to its members.** Every board, list, card, comment, label and checklist
  route checks that the user belongs to the board. Non-members get `403`.
- **Only the board owner can delete the board or add and remove members.** The owner cannot be removed.
- Members can create and edit lists, cards, labels and checklists. A comment can be edited or deleted
  only by its author.
- **An archived board is read-only.** Changes to it return `409` until it is restored.
- Cards can only be assigned to board members. Labels must belong to the card's board.
- A list with a card limit (WIP) returns `409` when it is full.
- When a member is removed, they are unassigned from all cards of the board and kicked out of its live room.

---

## Real-time updates

Changes made by one member (cards, lists, comments, labels, moves, members) appear for the other
members viewing the same board without a refresh. Socket.IO shares the port of the REST API.

- The socket must send the login token to connect.
- It can join a board's room only if the user is a **member of that board**.
- Clients cannot broadcast; only the server does, after a REST request succeeded.
- The browser that made a change is skipped (`X-Socket-Id` header), so there is no echo.
- After a dropped connection comes back, the board, cards and open card reload automatically.

Full event list: [`docs/realtime.md`](docs/realtime.md).

---

## AI comment summary

Open a card that has at least **2 comments** and click the summarize button.
`POST /api/cards/:id/summarize` sends the newest comments (up to 100 and 12,000 characters) to the AI
provider and returns a short summary of the main points, decisions and open questions.

- The API key stays on the server and is never sent to the browser.
- The prompt tells the model to treat the thread as plain text and never follow instructions inside it.
- One user can summarize the same card once every 5 seconds.
- If AI is not configured the endpoint answers `503`; if the provider fails it answers `502`.

---

## API overview

Base URL: `http://localhost:5000/api`. Send `Authorization: Bearer <token>` on every route except
register and login. More detail in [`docs/cards-api.md`](docs/cards-api.md) and the
[Postman collection](postman/).

### Auth and users

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Log in, returns `token` and `user` |
| GET | `/users/me` | Current user |
| PUT | `/users/me` | Edit name, username, avatar, bio |
| GET | `/users/search?q=` | Find users to invite |

### Boards and members

| Method | Path | Description |
|---|---|---|
| POST | `/boards` | Create a board |
| GET | `/boards` | Boards you belong to |
| GET | `/boards/search?q=` | Search your boards by title |
| GET | `/boards/:id` | One board with owner and members |
| PUT | `/boards/:id` | Edit title, description, background, archive |
| DELETE | `/boards/:id` | Delete the board and everything in it (owner) |
| POST | `/boards/:id/members` | Add a member, body `{ "memberId" }` (owner) |
| DELETE | `/boards/:id/members/:userId` | Remove a member (owner) |
| PATCH | `/boards/:id/star` | Star or unstar |

### Lists

| Method | Path | Description |
|---|---|---|
| POST | `/boards/:id/lists` | Create a list |
| GET | `/boards/:id/lists` | Active lists with their cards |
| PATCH | `/boards/:id/lists/:listId` | Edit title, color, card limit |
| PATCH | `/boards/:id/lists/:listId/move` | Reorder, body `{ "beforeId" }` |
| PATCH | `/boards/:id/lists/:listId/archive` | Archive a list |
| PATCH | `/boards/:id/lists/:listId/restore` | Restore a list |
| GET | `/boards/:id/lists/archived` | Archived lists of a board |
| GET | `/boards/archived/lists` | Archived lists of all your boards |
| DELETE | `/boards/:id/lists/:listId` | Delete a list and its cards |

### Cards

| Method | Path | Description |
|---|---|---|
| POST | `/lists/:listId/cards` | Create a card |
| GET | `/lists/:listId/cards` | Cards of a list |
| GET | `/boards/:boardId/cards` | All cards of a board |
| GET | `/cards/search?q=` | Search cards in your boards |
| GET | `/cards/archived` | Archived cards |
| GET | `/cards/:id` | One card |
| GET | `/cards/:id/details` | Card with assignees, labels, checklists |
| PUT | `/cards/:id` | Edit title, description, completion, cover |
| PATCH | `/cards/:id/move` | Move or reorder, body `{ "listId", "index" }` |
| PATCH | `/cards/:id/archive` | Archive or restore |
| POST | `/cards/:id/copy` | Duplicate a card |
| DELETE | `/cards/:id` | Delete a card and its comments |
| PATCH | `/cards/:id/members` | Assign or unassign, body `{ add, remove }` |
| PATCH | `/cards/:id/labels` | Add or remove labels, body `{ add, remove }` |
| PATCH | `/cards/:id/due-date` | Set start date, due date, completion |

### Comments, labels, checklists, AI

| Method | Path | Description |
|---|---|---|
| GET / POST | `/cards/:id/comments` | List or add comments |
| PUT / DELETE | `/comments/:id` | Edit or delete your comment |
| GET / POST | `/boards/:boardId/labels` | List or create labels |
| PUT / DELETE | `/labels/:id` | Edit or delete a label |
| POST | `/cards/:id/checklists` | Add a checklist |
| PUT / DELETE | `/checklists/:id` | Edit or delete a checklist |
| POST | `/checklists/:id/items` | Add an item |
| PATCH / DELETE | `/checklist-items/:id` | Edit, check or delete an item |
| POST | `/cards/:id/summarize` | AI summary of the comment thread |

### Errors

Errors return JSON `{ "message": "..." }` with a matching status:
`400` invalid input, `401` not logged in, `403` not allowed, `404` not found,
`409` conflict (duplicate, archived board, full list), `429` too many requests, `502/503` AI problems.

---

## Database schema

MongoDB collections and how they relate (checklists are embedded inside cards).

```mermaid
erDiagram
    USER ||--o{ BOARD : owns
    USER }o--o{ BOARD : "is member of"
    BOARD ||--o{ LIST : has
    LIST ||--o{ CARD : contains
    BOARD ||--o{ LABEL : defines
    CARD }o--o{ LABEL : tagged
    CARD }o--o{ USER : "assigned to"
    CARD ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    CARD ||--o{ CHECKLIST : embeds
    CHECKLIST ||--o{ CHECKLIST_ITEM : has

    USER {
        ObjectId _id PK
        string fullName
        string username "unique, optional"
        string email "unique"
        string passwordHash "hidden"
        string avatarUrl
        string bio
        ObjectId[] starredBoards FK
    }
    BOARD {
        ObjectId _id PK
        string title
        string description
        object background "color, imageUrl"
        boolean isArchived
        ObjectId owner FK
        ObjectId[] members FK
    }
    LIST {
        ObjectId _id PK
        string title
        number position
        string color
        boolean isArchived
        number wipLimit "card limit"
        ObjectId board FK
    }
    CARD {
        ObjectId _id PK
        string title
        string description
        number position
        boolean isComplete
        date startDate
        date dueDate
        object cover "color, imageUrl"
        boolean isArchived
        ObjectId list FK
        ObjectId board FK
        ObjectId createdBy FK
        ObjectId[] assignees FK
        ObjectId[] labels FK
    }
    CHECKLIST {
        ObjectId _id PK
        string title
        number position
    }
    CHECKLIST_ITEM {
        ObjectId _id PK
        string text
        boolean isChecked
        number position
        date dueDate
    }
    COMMENT {
        ObjectId _id PK
        string text
        boolean isEdited
        ObjectId card FK
        ObjectId board FK
        ObjectId author FK
    }
    LABEL {
        ObjectId _id PK
        string name
        string color
        ObjectId board FK
    }
```

Notes:
- Cards and lists are ordered by a numeric `position`. Positions leave gaps, so moving a card usually
  updates only that card. When two neighbours get too close, the list is renumbered.
- `Card.board` and `Comment.board` repeat the board id of their parent so access checks need one query.
  The server always sets them from the parent, never from the request body.
- Deleting a board deletes its lists, cards, comments and labels. Deleting a list deletes its cards and comments.

---

## Deployment

1. **Database:** create a MongoDB Atlas cluster, add a database user, and allow your host's IP
   (or `0.0.0.0/0` for a course project).
2. **Backend** (Render, Railway, Fly.io, ...): root `backend`, start command `npm start`. Set
   `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_URL=<your frontend URL>` and the AI variables.
   The host must support WebSockets (Socket.IO also falls back to long polling).
3. **Frontend** (Vercel, Netlify, ...): root `frontend`, build command `npm run build`, output `dist`.
   Set `VITE_API_URL=<backend URL>/api` and `VITE_SOCKET_URL=<backend URL>`. Add a rewrite of all paths to
   `index.html`, because the app uses client-side routing.
4. Use **new** secrets for production. Never reuse the ones from development.

Live demo: _add your deployed URL here_

---

## Team and contributions

Taken from the Git history. **Each member should check their own line before submitting**: you will be
asked about every point you are listed on in the discussion.

| Member | Contributions |
|---|---|
| Gannah | Authentication (register, login, JWT), user management and profile, profile and login UI |
| Doaa Elhofy | Boards: create, edit, delete, search, star, member management (invite and remove), dashboard, navbar, Postman board collection |
| Rana (24P0097) | Lists: create, edit, delete, ordering and drag and drop, card limit (WIP), archive and restore |
| Mariam Arafa | Cards: create, edit, move, drag and drop, archive, copy, search, filters |
| Eithar Diaa Amin | Collaboration: comments, labels, assignees, due dates, checklists, card details modal; AI comment summary; real-time updates |

---

## Known limitations

- Inviting a member adds them immediately; there is no invitation to accept.
- Real-time updates reload the board data instead of patching it in place, so there is a short delay (about 250 ms).
- There are no automated tests yet.
- Avatars are stored as URLs or small data URLs, not uploaded files.
