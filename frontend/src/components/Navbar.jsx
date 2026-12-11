
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import BoardSearch from "../features/boards/BoardSearch.jsx";
import "./Navbar.css";

function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const getInitials = () => {
        const name = user?.fullName || user?.username || "User";

        return name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0].toUpperCase())
            .join("");
    };

    return (
        <nav className="navbar">
            {/* Application Logo */}
            <NavLink to="/board" className="navbar-brand">
                <span className="navbar-logo">T</span>
                <span className="navbar-title">TaskFlow</span>
            </NavLink>

            {/* Navigation Links */}
            <div className="navbar-links">
                <NavLink
                    to="/board"
                    end
                    className={({ isActive }) =>
                        isActive ? "navbar-link active" : "navbar-link"
                    }
                >
                    Dashboard
                </NavLink>

                <NavLink
                    to="/profile"
                    className={({ isActive }) =>
                        isActive ? "navbar-link active" : "navbar-link"
                    }
                >
                    Profile
                </NavLink>
            </div>

                {/* Board Search */}
                <BoardSearch />

            {/* User Information and Logout */}
            <div className="navbar-user">
                <NavLink
                    to="/profile"
                    className="navbar-user-profile"
                    title="View Profile"
                >
                    {user?.avatarUrl ? (
                        <img
                            src={user.avatarUrl}
                            alt="Profile"
                            className="navbar-avatar"
                        />
                    ) : (
                        <div className="navbar-avatar navbar-avatar-fallback">
                            {getInitials()}
                        </div>
                    )}

                    <span className="navbar-username">
                        {user?.fullName || user?.username || "User"}
                    </span>
                </NavLink>

                <button
                    type="button"
                    className="navbar-logout"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </div>
        </nav>
    );
}

export default Navbar;
