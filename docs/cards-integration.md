# How the cards module fits the other modules

Already merged on `main`:

- **Lists (Member 3)**: `BoardLists.jsx` loads the lists. It now also renders my `ListCards`
  inside each column and wraps the row in the card drag-and-drop context. The list header,
  menu, colours, card limit and list dragging are untouched. The count in each header and
  the "Over card limit" warning use live card counts.
- **Card window (Member 5)**: `CardDetailsModal.jsx` has one new optional prop, `renderHeader`.
  `BoardLists` passes `CardManage` (title, description, list/position, cover, copy, archive,
  delete) which replaces the plain heading. Members, labels, due date, checklists, comments and
  the AI summary are unchanged.
- **Archived items (Member 3's dialog)**: the "Cards" tab uses `cardArchiveAdapter`
  (`cardsService.js`). `WorkspaceArchiveButton` is not used anywhere yet; when someone adds it
  to the dashboard, pass `adapters={{ cards: cardArchiveAdapter }}`.
- **Open card in the address bar**: `/board/:id?card=<cardId>` opens that card (used by card search).

Still open for other members

- **Real-time (Member 2)**: create Socket.IO, put each user in a room named by the board id,
  call `app.set("io", io)`. The cards API already emits `card:created|updated|moved|archived|deleted`.
  On the client call `cardData.reload()` (in `BoardLists`) when one arrives.
- **Board deletion (Member 2)**: `deleteBoard` still leaves lists, cards, comments and labels in
  the database.
