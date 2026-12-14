const PATHS = {
    plus: "M12 5v14M5 12h14",
    close: "M6 6l12 12M18 6 6 18",
    pencil: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z",
    clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    text: "M4 6h16M4 12h16M4 18h10",
    comment: "M5 5h14v11H9l-4 4V5Z",
    checklist: "M9 12l2 2 4-4M5 4h14v16H5z",
    archive: "M4 7h16M6 7v13h12V7M10 11h4M3 4h18v3H3z",
    copy: "M8 8h12v12H8zM4 16V4h12",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4",
    card: "M3 5h18v14H3zM3 10h18"
};

export default function Icon({ name, size = 16 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={PATHS[name]} />
        </svg>
    );
}
