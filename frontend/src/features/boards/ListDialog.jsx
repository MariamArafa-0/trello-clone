import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./BoardLists.css";

export default function ListDialog({ title, onClose, busy = false, children }) {
    const ref = useRef(null);
    useEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        return () => dialog.close();
    }, []);
    return createPortal(
        <dialog ref={ref} className="m3-dialog" aria-label={title}
            onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
            onClick={e => { if (e.target === ref.current && !busy) onClose(); }}>
            <div className="m3-dialog-content">
                <div className="m3-dialog-heading"><h3>{title}</h3>
                    <button type="button" aria-label="Close" disabled={busy} onClick={onClose}>×</button>
                </div>
                {children}
            </div>
        </dialog>, document.body);
}
