// Top 10 artists of the month.
// Consumed by assets/src/music-top-artists.js (/now).

import { handlePreflight, sendError } from "../_lib/http.js";
import { getProvider, withProvider } from "../_lib/music.js";

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    const provider = getProvider();
    try {
        const result = await provider.getTopArtists({ limit: 10 });

        // Monthly stats change slowly: 6 h edge cache, 1 day stale.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=21600, stale-while-revalidate=86400"
        );
        return res.status(200).json(withProvider(provider, result));
    } catch (error) {
        return sendError(res, error, "Error fetching top artists");
    }
}
