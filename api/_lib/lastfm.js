// Last.fm provider.
//
// Since 2026-12-01 every non-scrobbling Last.fm API method requires the API
// key owner to have an active Last.fm Pro subscription (error 33). Kept so the
// site can switch back with MUSIC_PROVIDER=lastfm (see api/_lib/music.js).
//
// The lower-level exports (lastfmRequest, LASTFM_USERNAME and the re-exported
// HTTP helpers) are still used by the legacy api/lastfm*.js endpoints.

import { UpstreamError, mapWithConcurrency } from "./http.js";

export {
    handlePreflight,
    mapWithConcurrency,
    searchItunes,
    sendError,
} from "./http.js";

export const LASTFM_USERNAME = "luiscarlospando";

export const PROVIDER = {
    id: "lastfm",
    name: "Last.fm",
    profileUrl: `https://www.last.fm/user/${LASTFM_USERNAME}`,
};

const LINK = { name: "Last.fm", icon: "fa-brands fa-lastfm" };

const LASTFM_API_ROOT = "https://ws.audioscrobbler.com/2.0/";
const USER_AGENT = "luiscarlospando.com (Vercel Function)";

// Hash of Last.fm's grey star placeholder image (returned when there's no art)
const PLACEHOLDER_HASH = "2a96cbd8b46e442fc41c2b86b821562f";

// Calls a Last.fm API method and returns the parsed JSON body.
// Throws UpstreamError on missing key, HTTP errors and Last.fm-level errors
// (Last.fm sometimes reports errors in the JSON body as { error, message }).
export async function lastfmRequest(method, params = {}) {
    const apiKey = process.env.LASTFM_API_KEY;
    if (!apiKey) {
        throw new UpstreamError(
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
        throw new UpstreamError(
            "Failed to fetch data from Last.fm",
            response.ok ? 502 : response.status,
            data ?? text
        );
    }

    return data;
}

// ---------- Normalized API (same shape as listenbrainz.js) ----------

function toArray(value) {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
}

// Last.fm image arrays go small → extralarge; use extralarge (index 3).
function pickImage(images) {
    const url = images?.[3]?.["#text"];
    return url && !url.includes(PLACEHOLDER_HASH) ? url : null;
}

export async function getNowPlaying() {
    const data = await lastfmRequest("user.getrecenttracks", {
        user: LASTFM_USERNAME,
        limit: 1,
    });
    const track = toArray(data.recenttracks?.track)[0];
    if (!track) return { track: null, link: LINK };

    return {
        link: LINK,
        track: {
            title: track.name,
            artist: track.artist?.["#text"] ?? "",
            album: track.album?.["#text"] || null,
            url: track.url ?? null,
            image: pickImage(track.image),
            nowPlaying: track["@attr"]?.nowplaying === "true",
            playedAt: track.date?.uts ? Number(track.date.uts) : null,
        },
    };
}

export async function getTopArtists({ limit }) {
    const data = await lastfmRequest("user.gettopartists", {
        user: LASTFM_USERNAME,
        period: "1month",
        limit,
    });

    return {
        range: "last_30_days",
        link: LINK,
        items: toArray(data.topartists?.artist).map((artist) => ({
            name: artist.name,
            url: artist.url ?? null,
            playCount: Number(artist.playcount) || null,
            mbid: artist.mbid || null,
        })),
    };
}

export async function getTopAlbums({ limit }) {
    const data = await lastfmRequest("user.gettopalbums", {
        user: LASTFM_USERNAME,
        period: "1month",
        limit,
    });

    return {
        range: "last_30_days",
        link: LINK,
        items: toArray(data.topalbums?.album).map((album) => ({
            title: album.name,
            artist: album.artist?.name ?? "",
            url: album.url ?? null,
            image: pickImage(album.image),
            playCount: Number(album.playcount) || null,
            mbid: album.mbid || null,
        })),
    };
}

export async function getLovedTracks({ limit }) {
    const data = await lastfmRequest("user.getlovedtracks", {
        user: LASTFM_USERNAME,
        limit,
    });

    const tracks = toArray(data.lovedtracks?.track);

    // user.getlovedtracks has no album art; track.getInfo does.
    const items = await mapWithConcurrency(tracks, 4, async (track) => {
        let image = pickImage(track.image);
        let album = null;
        try {
            const info = await lastfmRequest("track.getInfo", {
                artist: track.artist.name,
                track: track.name,
            });
            image = pickImage(info.track?.album?.image) ?? image;
            album = info.track?.album?.title ?? null;
        } catch (error) {
            console.error(
                `track.getInfo failed for ${track.name}:`,
                error.message
            );
        }

        return {
            title: track.name,
            artist: track.artist?.name ?? "",
            album,
            url: track.url ?? null,
            image,
            lovedAt: track.date?.uts ? Number(track.date.uts) : null,
            mbid: track.mbid || null,
        };
    });

    return { link: LINK, items };
}
