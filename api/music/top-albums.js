// Top 18 albums of the month, enriched with Apple Music links.
// Consumed by assets/src/music-top-albums.js (/music).

import { handlePreflight, sendError } from "../_lib/http.js";
import { enrichWithItunes, getProvider, withProvider } from "../_lib/music.js";

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    const provider = getProvider();
    try {
        const result = await provider.getTopAlbums({ limit: 18 });
        result.items = await enrichWithItunes(result.items, "album");

        // Monthly stats change slowly: 6 h edge cache, 1 day stale.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=21600, stale-while-revalidate=86400"
        );
        return res.status(200).json(withProvider(provider, result));
    } catch (error) {
        return sendError(res, error, "Error fetching top albums");
    }
}
