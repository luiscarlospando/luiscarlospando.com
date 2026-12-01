// Shared helpers for the Last.fm serverless functions.
// Files under api/_lib are not exposed as Vercel functions (underscore prefix).
//
// Note: since 2026-12-01 every non-scrobbling Last.fm API method requires the
// API key owner to have an active Last.fm Pro subscription (error 33).

export const LASTFM_USERNAME = "luiscarlospando";

const LASTFM_API_ROOT = "https://ws.audioscrobbler.com/2.0/";
const USER_AGENT = "luiscarlospando.com (Vercel Function)";

export class LastfmError extends Error {
    constructor(message, status = 502, details = null) {
        super(message);
        this.name = "LastfmError";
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

// Calls a Last.fm API method and returns the parsed JSON body.
// Throws LastfmError on missing key, HTTP errors and Last.fm-level errors
// (Last.fm sometimes reports errors in the JSON body as { error, message }).
export async function lastfmRequest(method, params = {}) {
    const apiKey = process.env.LASTFM_API_KEY;
    if (!apiKey) {
        throw new LastfmError(
            "Server misconfiguration: Missing Last.fm API key",
            500
        );
    }

    const url = new URL(LASTFM_API_ROOT);
    url.searchParams.set("method", method);
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("format", "json");
    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, String(value));
    }

    const response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
    });

    const text = await response.text();
    let data = null;
    try {
        data = JSON.parse(text);
    } catch {
        // Non-JSON body (e.g. an HTML error page); handled below.
    }

    if (!response.ok || !data || data.error) {
        throw new LastfmError(
            "Failed to fetch data from Last.fm",
            response.ok ? 502 : response.status,
            data ?? text
        );
    }

    return data;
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

// Like Promise.all(items.map(fn)) but with at most `limit` calls in flight,
// so enrichment doesn't burst hundreds of requests at Last.fm / iTunes.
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

// Sends a LastfmError (or any error) as JSON without caching it at the edge.
export function sendError(res, error, context) {
    console.error(`${context}:`, error);
    res.setHeader("Cache-Control", "no-store");

    if (error instanceof LastfmError) {
        return res
            .status(error.status)
            .json({ error: error.message, details: error.details });
    }

    return res
        .status(500)
        .json({ error: "Internal Server Error", details: error.message });
}
