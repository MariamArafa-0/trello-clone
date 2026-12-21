import { useEffect, useState } from "react";
import { getArchivedLists, restoreBoardList, deleteBoardList } from "../../services/listService.js";
import ListDialog from "./ListDialog.jsx";

// Other member integrations can supply adapters with load/restore methods.
// Adapter load(boardId, signal) returns [{ _id, title, boardTitle, ... }].
export default function ArchivedItems({ scope = "board", boardId, onClose, onChanged, adapters = {} }) {
    const [tab, setTab] = useState("lists");
    const [items, setItems] = useState([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(null);
    const [revision, setRevision] = useState(0);
    const adapter = adapters[tab];
    useEffect(() => {
        const c = new AbortController();
        setItems([]); setError(""); setLoading(true);
        const load = tab === "lists" ? getArchivedLists(scope === "board" ? boardId : null, c.signal).then(r => r.lists)
            : adapter ? Promise.resolve().then(() => adapter.load(scope === "board" ? boardId : null, c.signal)) : Promise.resolve([]);
        load.then(data => { if (!c.signal.aborted) setItems(data); })
            .catch(e => { if (!c.signal.aborted) setError(e.message); })
            .finally(() => { if (!c.signal.aborted) setLoading(false); });
        return () => c.abort();
    }, [tab, scope, boardId, revision, adapter]);
    async function act(operation) {
        setBusy(true); setError("");
        try { await operation(); setDeleting(null); setRevision(r => r + 1); onChanged?.(); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }
    const filtered = items.filter(item => `${item.title} ${item.boardTitle ?? ""}`.toLowerCase().includes(query.toLowerCase()));
    return <ListDialog title="Archived items" onClose={onClose} busy={busy}>
        <div className="m3-archive-tabs" role="group" aria-label="Archived item type">
            {(scope === "workspace" ? ["boards", "lists", "cards"] : ["lists", "cards"]).filter(t => t === "lists" || adapters[t]).map(t =>
                <button key={t} type="button" aria-pressed={tab === t} disabled={busy} onClick={() => { if (tab === t) return; setTab(t); setItems([]); setLoading(true); setQuery(""); setDeleting(null); }}>{t}</button>)}
        </div>
        <input aria-label="Search archived items" placeholder={`Search archived ${tab}...`} value={query} onChange={e => setQuery(e.target.value)} />
        {error && <p role="alert" className="m3-error">{error}</p>}
        {tab !== "lists" && !adapter ? <p>Integration with the {tab} module is pending.</p> : loading ? <p>Loading…</p> : !filtered.length ? <p>No archived {tab} found.</p> : filtered.map(item =>
            <div className="m3-archive-item" key={item._id}>
                <strong>{item.title}</strong><small>{item.boardTitle}</small>
                {item.boardArchived && <small>Restore the parent board first.</small>}
                <div className="m3-actions">
                    <button disabled={busy || item.boardArchived} onClick={() => act(() => tab === "lists" ? restoreBoardList(item.board, item._id) : adapter.restore(item))}>Restore</button>
                    {tab === "lists" && <button className="m3-danger" disabled={busy || item.boardArchived} onClick={() => setDeleting(item)}>Delete</button>}
                </div>
            </div>)}
        {deleting && <div className="m3-confirm-inline" role="alert">
            <strong>Permanently delete “{deleting.title}”?</strong><p>All its cards and comments will be deleted. This cannot be undone.</p>
            <div className="m3-actions"><button disabled={busy} onClick={() => setDeleting(null)}>Cancel</button><button className="m3-danger" disabled={busy} onClick={() => act(() => deleteBoardList(deleting.board, deleting._id))}>Delete list</button></div>
        </div>}
    </ListDialog>;
}
