
import { useEffect, useState } from "react";

import { useAuth } from "../../context/AuthContext.jsx";

import { searchUsers } from "../../services/userService.js";

import {
    addBoardMember,
    removeBoardMember
} from "../../services/boardService.js";

import "./ManageMembersModal.css";


function ManageMembersModal({
    isOpen,
    onClose,
    board,
    onMembersChange
}) {
    // Get the authentication token from AuthContext
    const { token } = useAuth();


    // =========================
    // 1. State Variables
    // =========================

    const [searchTerm, setSearchTerm] = useState("");
    const [searchResults, setSearchResults] = useState([]);

    const [isSearching, setIsSearching] = useState(false);

    const [addingUserId, setAddingUserId] = useState(null);
    const [removingUserId, setRemovingUserId] = useState(null);

    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");


    // Only the board owner can manage members
    const canManageMembers = board?.isOwner === true;


    // =========================
    // 2. Helper Function
    // =========================

    // Get the user ID whether the value is a populated
    // user object or an ObjectId string.
    const getUserId = (user) => {
        if (!user) return "";

        return user._id || user.id || user;
    };


    // Get a user's display name safely
    const getUserName = (user) => {
        if (!user) return "Unknown user";

        if (typeof user === "string") {
            return "Board member";
        }

        return user.fullName || user.username || "Unknown user";
    };


    // =========================
    // 3. Search for Users
    // =========================

    useEffect(() => {
        if (!isOpen || !canManageMembers || !token) {
            setSearchResults([]);
            setIsSearching(false);
            return;
        }

        const trimmedTerm = searchTerm.trim();

        // Do not search if fewer than 2 characters were entered
        if (trimmedTerm.length < 2) {
            setSearchResults([]);
            setIsSearching(false);
            return;
        }

        let isActive = true;

        // Debounce the search request
        const timer = setTimeout(async () => {
            try {
                setIsSearching(true);
                setError("");

                // Your existing userService function requires token first
                const data = await searchUsers(token, trimmedTerm);

                if (isActive) {
                    setSearchResults(data.users || []);
                }

            } catch (err) {
                if (isActive) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Failed to search users"
                    );

                    setSearchResults([]);
                }

            } finally {
                if (isActive) {
                    setIsSearching(false);
                }
            }
        }, 300);

        // Cleanup function
        return () => {
            isActive = false;
            clearTimeout(timer);
        };

    }, [searchTerm, isOpen, canManageMembers, token]);


    // =========================
    // 4. Filter Search Results
    // =========================

    // Exclude the board owner and existing members
    const availableUsers = searchResults.filter((user) => {
        const userId = getUserId(user);
        const ownerId = getUserId(board?.owner);

        const alreadyMember = (board?.members || []).some(
            (member) => getUserId(member) === userId
        );

        return userId !== ownerId && !alreadyMember;
    });


    // =========================
    // 5. Add a Board Member
    // =========================

    const handleAddMember = async (user) => {
        const memberId = getUserId(user);

        // Prevent invalid or simultaneous operations
        if (
            !memberId ||
            addingUserId !== null ||
            removingUserId !== null
        ) {
            return;
        }

        try {
            setAddingUserId(memberId);
            setError("");
            setSuccessMessage("");

            // Send POST request to the backend
            await addBoardMember(board._id, memberId);

            // Update the members array locally
            const updatedMembers = [
                ...(board.members || []),
                user
            ];

            // Notify BoardPage about the updated members
            onMembersChange(updatedMembers);

            // Remove the added user from search results
            setSearchResults((previousResults) =>
                previousResults.filter(
                    (result) => getUserId(result) !== memberId
                )
            );

            setSuccessMessage(
                `${getUserName(user)} was added to the board.`
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to add member"
            );

        } finally {
            setAddingUserId(null);
        }
    };


    // =========================
    // 6. Remove a Board Member
    // =========================

    const handleRemoveMember = async (member) => {
        const memberId = getUserId(member);

        if (
            !memberId ||
            addingUserId !== null ||
            removingUserId !== null
        ) {
            return;
        }

        // Ask for confirmation before removing the member
        const confirmed = window.confirm(
            `Are you sure you want to remove ${getUserName(member)} from this board?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setRemovingUserId(memberId);
            setError("");
            setSuccessMessage("");

            // Send DELETE request to the backend
            await removeBoardMember(board._id, memberId);

            // Create a new array without the removed member
            const updatedMembers = (board.members || []).filter(
                (currentMember) =>
                    getUserId(currentMember) !== memberId
            );

            // Notify BoardPage about the updated members
            onMembersChange(updatedMembers);

            setSuccessMessage(
                `${getUserName(member)} was removed from the board.`
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to remove member"
            );

        } finally {
            setRemovingUserId(null);
        }
    };


    // =========================
    // 7. Close the Modal
    // =========================

    const handleClose = () => {
        if (
            addingUserId !== null ||
            removingUserId !== null
        ) {
            return;
        }

        setSearchTerm("");
        setSearchResults([]);
        setError("");
        setSuccessMessage("");

        onClose();
    };


    // Do not render the modal if it is closed
    // or if the board is not available
    if (!isOpen || !board) {
        return null;
    }


    // =========================
    // 8. Modal UI
    // =========================

    return (
        <div
            className="members-modal-overlay"
            onClick={handleClose}
        >

            <section
                className="members-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="members-modal-title"
                onClick={(event) => event.stopPropagation()}
            >

                {/* Modal Header */}
                <div className="members-modal-header">

                    <div>
                        <h2 id="members-modal-title">
                            Board Members
                        </h2>

                        <p>
                            Manage who can access this board.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="members-close-button"
                        onClick={handleClose}
                        aria-label="Close members modal"
                    >
                        &times;
                    </button>

                </div>


                {/* Error Message */}
                {error && (
                    <p className="members-error" role="alert">
                        {error}
                    </p>
                )}


                {/* Success Message */}
                {successMessage && (
                    <p className="members-success" role="status">
                        {successMessage}
                    </p>
                )}


                {/* Current Members Section */}
                <div className="members-list-section">

                    <h3>
                        Current Members

                        <span>
                            {(board.members || []).length + 1}
                        </span>
                    </h3>


                    {/* Board Owner */}
                    <div className="member-item">

                        <div className="member-avatar">

                            {board.owner?.avatarUrl ? (
                                <img
                                    src={board.owner.avatarUrl}
                                    alt={getUserName(board.owner)}
                                />
                            ) : (
                                getUserName(board.owner)
                                    .charAt(0)
                                    .toUpperCase()
                            )}

                        </div>

                        <div className="member-info">

                            <strong>
                                {getUserName(board.owner)}
                            </strong>

                            <span>
                                {board.owner?.username
                                    ? `@${board.owner.username}`
                                    : "Board owner"}
                            </span>

                        </div>

                        <span className="owner-badge">
                            Owner
                        </span>

                    </div>


                    {/* Other Board Members */}
                    {(board.members || []).map((member) => (

                        <div
                            className="member-item"
                            key={getUserId(member)}
                        >

                            <div className="member-avatar">

                                {member?.avatarUrl ? (
                                    <img
                                        src={member.avatarUrl}
                                        alt={getUserName(member)}
                                    />
                                ) : (
                                    getUserName(member)
                                        .charAt(0)
                                        .toUpperCase()
                                )}

                            </div>


                            <div className="member-info">

                                <strong>
                                    {getUserName(member)}
                                </strong>

                                <span>
                                    {member?.username
                                        ? `@${member.username}`
                                        : member?.email || ""}
                                </span>

                            </div>


                            {/* Only the owner can remove members */}
                            {canManageMembers && (
                                <button
                                    type="button"
                                    className="remove-member-button"
                                    onClick={() =>
                                        handleRemoveMember(member)
                                    }
                                    disabled={
                                        addingUserId !== null ||
                                        removingUserId !== null
                                    }
                                >

                                    {removingUserId === getUserId(member)
                                        ? "Removing..."
                                        : "Remove"}

                                </button>
                            )}

                        </div>

                    ))}


                    {/* Empty Members Message */}
                    {(board.members || []).length === 0 && (
                        <p className="no-members-message">
                            No other members have been added yet.
                        </p>
                    )}

                </div>


                {/* Add Members Section - Owner Only */}
                {canManageMembers && (

                    <div className="add-member-section">

                        <h3>
                            Add Members
                        </h3>


                        {/* Search Input */}
                        <input
                            type="text"
                            className="member-search-input"
                            placeholder="Search by name or username..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                        />


                        {/* Search Hint */}
                        {searchTerm.trim().length > 0 &&
                            searchTerm.trim().length < 2 && (

                                <p className="search-hint">
                                    Enter at least 2 characters.
                                </p>

                            )}


                        {/* Loading Message */}
                        {isSearching && (
                            <p className="search-status">
                                Searching users...
                            </p>
                        )}


                        {/* No Results Message */}
                        {!isSearching &&
                            searchTerm.trim().length >= 2 &&
                            availableUsers.length === 0 && (

                                <p className="search-status">
                                    No available users found.
                                </p>

                            )}


                        {/* Search Results */}
                        <div className="search-results">

                            {availableUsers.map((user) => (

                                <div
                                    className="search-result-item"
                                    key={getUserId(user)}
                                >

                                    <div className="member-avatar">

                                        {user.avatarUrl ? (
                                            <img
                                                src={user.avatarUrl}
                                                alt={getUserName(user)}
                                            />
                                        ) : (
                                            getUserName(user)
                                                .charAt(0)
                                                .toUpperCase()
                                        )}

                                    </div>


                                    <div className="member-info">

                                        <strong>
                                            {getUserName(user)}
                                        </strong>

                                        <span>
                                            {user.username
                                                ? `@${user.username}`
                                                : user.email || ""}
                                        </span>

                                    </div>


                                    {/* Add Button */}
                                    <button
                                        type="button"
                                        className="add-member-button"
                                        onClick={() =>
                                            handleAddMember(user)
                                        }
                                        disabled={
                                            addingUserId !== null ||
                                            removingUserId !== null
                                        }
                                    >

                                        {addingUserId === getUserId(user)
                                            ? "Adding..."
                                            : "Add"}

                                    </button>

                                </div>

                            ))}

                        </div>

                    </div>

                )}


                {/* Modal Footer */}
                <div className="members-modal-footer">

                    <button
                        type="button"
                        onClick={handleClose}
                    >
                        Done
                    </button>

                </div>

            </section>

        </div>
    );
}

export default ManageMembersModal;
