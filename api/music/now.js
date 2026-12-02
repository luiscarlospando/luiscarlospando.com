// Currently playing (or most recent) track.
// Consumed by assets/src/music-now-playing.js (footer + home).

import { handlePreflight, sendError } from "../_lib/http.js";
import { getProvider, withProvider } from "../_lib/music.js";

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    const provider = getProvider();
    try {
        const result = await provider.getNowPlaying();

        // Short edge cache: "now playing" should feel live.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=30, stale-while-revalidate=60"
        );
        return res.status(200).json(withProvider(provider, result));
    } catch (error) {
        return sendError(res, error, "Error fetching now playing");
    }
}
