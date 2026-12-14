// Cards are ordered by a number called "position". We leave big gaps between
// numbers so that moving one card usually updates only that card.
export const POSITION_GAP = 1000;
const MIN_GAP = 0.001;

// siblings: the other cards of the target list, already sorted by position.
// index: where the card should land (0 = top).
// Returns null when the two neighbours are too close and the list must be renumbered.
export const positionForIndex = (siblings, index) => {
    const previous = index > 0 ? siblings[index - 1].position : 0;
    const next = siblings[index]?.position;

    if (next === undefined) return previous + POSITION_GAP;
    if (next - previous < MIN_GAP) return null;
    return (previous + next) / 2;
};
