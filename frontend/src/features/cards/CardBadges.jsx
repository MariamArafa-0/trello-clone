import Icon from "./icons.jsx";
import { checklistProgress, dueStatus, formatDate } from "./cardUtils.js";

export const Avatar = ({ user }) => {
    const name = user.fullName || user.username || "?";
    if (user.avatarUrl) {
        return <img className="tc-avatar" src={user.avatarUrl} alt={name} title={name} />;
    }
    const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("");
    return <span className="tc-avatar" title={name}>{initials.toUpperCase()}</span>;
};

// The small icons under a card title.
export default function CardBadges({ card }) {
    const { done, total } = checklistProgress(card);
    const hasBadges = card.dueDate || card.description || card.commentCount || total;
    if (!hasBadges && !card.assignees.length) return null;

    return (
        <div className="tc-badges">
            {card.dueDate && (
                <span className={`tc-badge tc-due-${dueStatus(card)}`} title={`Due date: ${dueStatus(card)}`}>
                    <Icon name="clock" size={14} />{formatDate(card.dueDate)}
                </span>
            )}
            {card.description && (
                <span className="tc-badge" title="This card has a description"><Icon name="text" size={14} /></span>
            )}
            {card.commentCount > 0 && (
                <span className="tc-badge" title="Comments">
                    <Icon name="comment" size={14} />{card.commentCount}
                </span>
            )}
            {total > 0 && (
                <span className={`tc-badge ${done === total ? "tc-due-complete" : ""}`} title="Checklist items">
                    <Icon name="checklist" size={14} />{done}/{total}
                </span>
            )}
            <span className="tc-members">
                {card.assignees.map((user) => <Avatar key={user._id} user={user} />)}
            </span>
        </div>
    );
}
