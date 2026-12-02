// 100 most recent loved tracks, enriched with Apple Music links, audio
// previews and fallback cover art (iTunes Search).
// Consumed by assets/src/music-loved-tracks.js and api/loved-tracks.js (RSS).

import { handlePreflight, sendError } from "../_lib/http.js";
import { enrichWithItunes, getProvider, withProvider } from "../_lib/music.js";

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    const provider = getProvider();
    try {
        const result = await provider.getLovedTracks({ limit: 100 });
        result.items = await enrichWithItunes(result.items, "song");

        // Expensive to build (~100 iTunes lookups) and loves change rarely.
        // The RSS feed (api/loved-tracks.js) reads this cached response.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=1800, stale-while-revalidate=86400"
        );
        return res.status(200).json(withProvider(provider, result));
    } catch (error) {
        return sendError(res, error, "Error fetching loved tracks");
    }
}
