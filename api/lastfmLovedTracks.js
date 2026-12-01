// 100 most recent loved tracks from Last.fm, enriched with album art
// (track.getInfo) and an Apple Music link + audio preview (iTunes Search).
// Consumed by assets/src/lastfm-loved-tracks-fetch.js and api/loved-tracks.js (RSS).

import {
    LASTFM_USERNAME,
    handlePreflight,
    lastfmRequest,
    mapWithConcurrency,
    searchItunes,
    sendError,
} from "./_lib/lastfm.js";

// Each track costs 2 upstream calls. Keep bursts small: Last.fm asks for
// ~5 req/s per key and iTunes Search throttles aggressively.
const ENRICH_CONCURRENCY = 4;

async function getAlbumImages(track) {
    try {
        const info = await lastfmRequest("track.getInfo", {
            artist: track.artist.name,
            track: track.name,
        });
        return info.track?.album?.image ?? track.image;
    } catch (error) {
        console.error(
            `track.getInfo failed for ${track.name}:`,
            error.message
        );
        return track.image;
    }
}

export default async function handler(req, res) {
    if (handlePreflight(req, res)) return;

    try {
        const data = await lastfmRequest("user.getlovedtracks", {
            user: LASTFM_USERNAME,
            limit: 100,
        });

        const tracks = data.lovedtracks?.track ?? [];

        const enrichedTracks = await mapWithConcurrency(
            tracks,
            ENRICH_CONCURRENCY,
            async (track) => {
                const [image, itunes] = await Promise.all([
                    getAlbumImages(track),
                    searchItunes(`${track.artist.name} ${track.name}`, "song"),
                ]);

                return {
                    ...track,
                    image,
                    preview_url: itunes?.previewUrl ?? null,
                    apple_music_url: itunes?.trackViewUrl ?? null,
                };
            }
        );

        // Expensive to build (~200 upstream calls) and loves change rarely.
        // The RSS feed (api/loved-tracks.js) reads this cached response.
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=1800, stale-while-revalidate=86400"
        );
        return res.status(200).json({
            lovedtracks: {
                ...data.lovedtracks,
                track: enrichedTracks,
            },
        });
    } catch (error) {
        return sendError(res, error, "Error fetching Last.fm loved tracks");
    }
}
