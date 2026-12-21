import { useState } from "react";
import ArchivedItems from "./ArchivedItems.jsx";
import { cardArchiveAdapter } from "../cards/cardsService.js";
import "./BoardLists.css";

const workspaceAdapters = {
    cards: cardArchiveAdapter
};

export default function WorkspaceArchiveButton({ adapters = workspaceAdapters, onChanged }) {
    const [open, setOpen] = useState(false);
    return <>
        <button type="button" className="m3-archive-launch" onClick={() => setOpen(true)}>Archived items</button>
        {open && <ArchivedItems scope="workspace" adapters={adapters} onChanged={onChanged} onClose={() => setOpen(false)} />}
    </>;
}