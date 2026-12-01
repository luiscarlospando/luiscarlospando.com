// Top 18 albums from Last.fm in the past month, enriched with Apple Music links.
// Consumed by assets/src/lastfm-albums-fetch.js (/music).

import {
    LASTFM_USERNAME,
    handlePreflight,
    lastfmRequest,
    mapWithConcurrency,
    searchItunes,
    sendError,
} from "./_lib/lastfm.js";

const ITUNES_CONCURRENCY = 4;

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    try {
        const data = await lastfmRequest("user.gettopalbums", {
            user: LASTFM_USERNAME,
            period: "1month",
            limit: 18,
        });

        const albums = data.topalbums?.album ?? [];

        const enrichedAlbums = await mapWithConcurrency(
            albums,
            ITUNES_CONCURRENCY,
            async (album) => {
                const result = await searchItunes(
                    `${album.artist.name} ${album.name}`,
                    "album"
                );
                return {
                    ...album,
                    apple_music_url: result?.collectionViewUrl ?? null,
                };
            }
        );

        // Monthly stats change slowly: 6 h edge cache, 1 day stale.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=21600, stale-while-revalidate=86400"
        );
        return res.status(200).json({
            topalbums: {
                ...data.topalbums,
                album: enrichedAlbums,
            },
        });
    } catch (error) {
        return sendError(res, error, "Error fetching Last.fm top albums");
    }
}
