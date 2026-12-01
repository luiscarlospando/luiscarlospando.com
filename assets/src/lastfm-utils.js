// Shared helpers for the Last.fm widgets.

export const LASTFM_API_BASE = "https://luiscarlospando.com/api";

export const COVER_PLACEHOLDER_URL =
    "https://placehold.co/300x300?text=Portada+no+encontrada";

// Hash of Last.fm's grey star placeholder image (returned when there's no art)
const LASTFM_PLACEHOLDER_HASH = "2a96cbd8b46e442fc41c2b86b821562f";

// Escape text coming from Last.fm before interpolating it into HTML.
export function escapeHtml(value = "") {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// GET one of our /api/lastfm* endpoints. Rejects on HTTP errors so callers
// don't try to render an error payload as if it were data.
export async function fetchLastfm(endpoint) {
    const response = await fetch(`${LASTFM_API_BASE}/${endpoint}`);
    const data = await response.json().catch(() => null);

    if (!response.ok || !data || data.error) {
        const message = data?.details?.message || data?.error || "";
        throw new Error(
            `${endpoint} respondió ${response.status} ${message}`.trim()
        );
    }

    return data;
}

// Returns the URL of the image at `size` (Last.fm image array index:
// 0 small, 1 medium, 2 large, 3 extralarge) or null if missing/placeholder.
export function getLastfmImage(images, size = 3) {
    const url = images?.[size]?.["#text"];
    if (!url || url.includes(LASTFM_PLACEHOLDER_HASH)) return null;
    return url;
}
