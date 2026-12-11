import { useState } from "react";
import ArchivedItems from "./ArchivedItems.jsx";
import "./BoardLists.css";

export default function WorkspaceArchiveButton({ adapters, onChanged }) {
    const [open, setOpen] = useState(false);
    return <>
        <button type="button" className="m3-archive-launch" onClick={() => setOpen(true)}>Archived items</button>
        {open && <ArchivedItems scope="workspace" adapters={adapters} onChanged={onChanged} onClose={() => setOpen(false)} />}
    </>;
}
