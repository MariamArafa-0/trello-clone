import { useState } from "react";
import { updateCardMembers } from "../../services/cardService.js";
import Avatar from "./Avatar.jsx";

// boardMembers: populated users of the board ({ _id, fullName, username, avatarUrl })
function CardMembers({ cardId, assignees, boardMembers, onChange }) {
    const [open, setOpen] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");

    const members = boardMembers.filter((member) => member && typeof member === "object");
    const assignedIds = new Set(assignees.map((user) => user._id));

    const toggle = async (userId) => {
        if (busyId) return;

        try {
            setBusyId(userId);
            setError("");
            const body = assignedIds.has(userId) ? { remove: [userId] } : { add: [userId] };
            const data = await updateCardMembers(cardId, body);
            onChange(data.assignees);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="cd-section">
            <div className="cd-section-head">
                <h3 className="cd-section-title">Members</h3>
                <button type="button" className="cd-btn" onClick={() => setOpen((value) => !value)}>
                    {open ? "Done" : "Assign"}
                </button>
            </div>

            {assignees.length === 0 ? (
                <p className="cd-muted">No one is assigned.</p>
            ) : (
                <ul className="cd-chip-row">
                    {assignees.map((user) => (
                        <li key={user._id} className="cd-person">
                            <Avatar user={user} size={28} />
                            <span>{user.fullName}</span>
                        </li>
                    ))}
                </ul>
            )}

            {open && (
                <div className="cd-panel">
                    <p className="cd-panel-title">Board members</p>
                    {members.length === 0 && <p className="cd-muted">No members to show.</p>}
                    <ul className="cd-pick-list">
                        {members.map((member) => (
                            <li key={member._id}>
                                <label className="cd-pick">
                                    <input
                                        type="checkbox"
                                        checked={assignedIds.has(member._id)}
                                        onChange={() => toggle(member._id)}
                                        disabled={busyId === member._id}
                                    />
                                    <Avatar user={member} size={24} />
                                    <span>{member.fullName}</span>
                                </label>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {error && <p className="cd-error" role="alert">{error}</p>}
        </section>
    );
}

export default CardMembers;
