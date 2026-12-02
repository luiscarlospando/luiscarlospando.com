// Shared helpers for the music widgets (data from /api/music/*, which is
// backed by ListenBrainz or Last.fm — see api/_lib/music.js).

export const MUSIC_API_BASE = "https://luiscarlospando.com/api/music";

export const COVER_PLACEHOLDER_URL =
    "https://placehold.co/300x300?text=Portada+no+encontrada";

// Escape text coming from the API before interpolating it into HTML.
export function escapeHtml(value = "") {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// GET one of the /api/music/* endpoints. Rejects on HTTP errors so callers
// don't try to render an error payload as if it were data.
export async function fetchMusic(endpoint) {
    const response = await fetch(`${MUSIC_API_BASE}/${endpoint}`);
    const data = await response.json().catch(() => null);

    if (!response.ok || !data || data.error) {
        const message = data?.details?.message || data?.error || "";
        throw new Error(
            `${endpoint} respondió ${response.status} ${message}`.trim()
        );
    }

    return data;
}

// "Abrir en …" button for an item URL, labeled after its source
// (e.g. Last.fm, ListenBrainz, MusicBrainz). Empty string if no URL.
export function sourceLinkHTML(url, link, className = "btn btn-primary btn-sm") {
    if (!url || !link) return "";
    return `<a class="${className}" href="${escapeHtml(url)}" target="_blank" rel="noopener"><i class="${escapeHtml(link.icon)}" aria-hidden="true"></i> Abrir en ${escapeHtml(link.name)}</a>`;
}
