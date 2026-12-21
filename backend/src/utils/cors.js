// Browsers allowed to call the API and to open the socket connection.
// CLIENT_URL is a comma separated list (set it when you deploy).
// Outside production, any localhost port is allowed so Vite can use 5173, 5174, ...
// Used by both Express (cors) and Socket.IO, so the two always agree.
export const allowOrigin = (origin, callback) => {
    if (!origin) return callback(null, true); // Postman, curl and servers send no Origin header

    const configured = (process.env.CLIENT_URL || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const allowed = configured.includes(origin) || (isLocalhost && process.env.NODE_ENV !== "production");

    return callback(null, allowed);
};
