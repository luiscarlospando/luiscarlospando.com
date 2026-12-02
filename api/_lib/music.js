// Music data provider selection + shared enrichment.
//
// Both providers expose the same normalized API:
//   getNowPlaying()            → { track: Track|null, link }
//   getTopArtists({ limit })   → { items: Artist[], range, updatedAt?, link }
//   getTopAlbums({ limit })    → { items: Album[],  range, updatedAt?, link }
//   getLovedTracks({ limit })  → { items: Track[], link }
//
//   Track  = { title, artist, album, url, image, mbid,
//              nowPlaying?, playedAt? (unix s), lovedAt? (unix s),
//              previewUrl?, appleMusicUrl? }
//   Artist = { name, url, playCount, mbid }
//   Album  = { title, artist, url, image, playCount, mbid, appleMusicUrl? }
//   link   = { name, icon } label for item URLs ("Abrir en …")
//
// Pick the provider with the MUSIC_PROVIDER env var ("listenbrainz" default,
// "lastfm" requires a Last.fm Pro subscription since 2026-12-01).

import * as lastfm from "./lastfm.js";
import * as listenbrainz from "./listenbrainz.js";
import { itunesArtwork, mapWithConcurrency, searchItunes } from "./http.js";

const PROVIDERS = { lastfm, listenbrainz };

export function getProvider() {
    const id = (process.env.MUSIC_PROVIDER || "listenbrainz").toLowerCase();
    return PROVIDERS[id] ?? listenbrainz;
}

// Wraps a provider result with provider metadata for the frontend.
export function withProvider(provider, result) {
    return {
        provider: provider.PROVIDER,
        ...result,
    };
}

// iTunes Search throttles aggressively (~20 req/min); keep bursts small.
const ITUNES_CONCURRENCY = 4;

// Adds Apple Music links (+ audio previews for songs) and fills in missing
// cover art from iTunes. `entity` is "song" or "album".
export function enrichWithItunes(items, entity) {
    return mapWithConcurrency(items, ITUNES_CONCURRENCY, async (item) => {
        const result = await searchItunes(
            `${item.artist} ${item.title}`,
            entity
        );
        if (!result) return item;

        return {
            ...item,
            image: item.image ?? itunesArtwork(result),
            appleMusicUrl:
                (entity === "song"
                    ? result.trackViewUrl
                    : result.collectionViewUrl) ?? null,
            ...(entity === "song" && { previewUrl: result.previewUrl ?? null }),
        };
    });
}
