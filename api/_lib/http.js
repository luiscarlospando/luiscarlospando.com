// Shared HTTP helpers for the serverless functions.
// Files under api/_lib are not exposed as Vercel functions (underscore prefix).

export class UpstreamError extends Error {
    constructor(message, status = 502, details = null) {
        super(message);
        this.name = "UpstreamError";
        this.status = status;
        this.details = details;
    }
}

// Handles CORS + preflight and restricts methods to GET.
// Returns true when the request was fully handled and the caller must stop.
export function handlePreflight(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.status(204).end();
        return true;
    }

    if (req.method !== "GET") {
        res.status(405).json({ error: "Method Not Allowed" });
        return true;
    }

    return false;
}

// Sends an error as JSON without caching it at the edge.
export function sendError(res, error, context) {
    console.error(`${context}:`, error);
    res.setHeader("Cache-Control", "no-store");

    if (error instanceof UpstreamError) {
        return res
            .status(error.status)
            .json({ error: error.message, details: error.details });
    }

    return res
        .status(500)
        .json({ error: "Internal Server Error", details: error.message });
}

// Like Promise.all(items.map(fn)) but with at most `limit` calls in flight,
// so enrichment doesn't burst dozens of requests at an upstream API.
export async function mapWithConcurrency(items, limit, fn) {
    const results = new Array(items.length);
    let next = 0;

    async function worker() {
        while (next < items.length) {
            const index = next++;
            results[index] = await fn(items[index], index);
        }
    }

    const workers = Array.from(
        { length: Math.min(limit, items.length) },
        worker
    );
    await Promise.all(workers);
    return results;
}

// Looks up a song/album on the iTunes Search API.
// Returns the first result or null. Never throws.
export async function searchItunes(term, entity) {
    try {
        const url = new URL("https://itunes.apple.com/search");
        url.searchParams.set("term", term);
        url.searchParams.set("entity", entity);
        url.searchParams.set("limit", "1");

        const response = await fetch(url);
        if (!response.ok) return null;

        const data = await response.json();
        return data.results?.[0] ?? null;
    } catch (error) {
        console.error(`iTunes lookup failed for "${term}":`, error.message);
        return null;
    }
}

// iTunes returns 100x100 artwork; the CDN serves other sizes by rewriting
// the size segment of the URL.
export function itunesArtwork(result, size = 600) {
    const url = result?.artworkUrl100;
    return url ? url.replace(/\/\d+x\d+bb\./, `/${size}x${size}bb.`) : null;
}
