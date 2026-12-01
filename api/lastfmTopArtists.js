// Top 10 artists from Last.fm in the past month.
// Consumed by assets/src/lastfm-fetch.js (/now).

import {
    LASTFM_USERNAME,
    handlePreflight,
    lastfmRequest,
    sendError,
} from "./_lib/lastfm.js";

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    try {
        const data = await lastfmRequest("user.gettopartists", {
            user: LASTFM_USERNAME,
            period: "1month",
            limit: 10,
        });

        // Monthly stats change slowly: 6 h edge cache, 1 day stale.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=21600, stale-while-revalidate=86400"
        );
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, "Error fetching Last.fm top artists");
    }
}
