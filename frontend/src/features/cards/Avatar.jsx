// Small round avatar: the picture if there is one, otherwise the initials
function Avatar({ user, size = 32 }) {
    const name = user?.fullName || user?.username || "?";
    const initials = name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");

    const style = { width: size, height: size, fontSize: Math.round(size * 0.4) };

    if (user?.avatarUrl) {
        return <img className="cd-avatar" style={style} src={user.avatarUrl} alt={name} title={name} />;
    }

    return (
        <span className="cd-avatar cd-avatar-initials" style={style} title={name}>
            {initials}
        </span>
    );
}

export default Avatar;
