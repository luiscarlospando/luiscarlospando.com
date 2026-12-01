// Most recent (or currently playing) track from Last.fm.
// Consumed by assets/src/lastfm-now-playing.js (footer + home).

import {
    LASTFM_USERNAME,
    handlePreflight,
    lastfmRequest,
    sendError,
} from "./_lib/lastfm.js";

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    try {
        const data = await lastfmRequest("user.getrecenttracks", {
            user: LASTFM_USERNAME,
            limit: 1,
        });

        // Short edge cache: "now playing" should feel live.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=30, stale-while-revalidate=60"
        );
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, "Error fetching Last.fm recent tracks");
    }
}
