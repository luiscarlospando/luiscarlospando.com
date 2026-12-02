// ListenBrainz provider (default since 2026-12, replacing Last.fm).
// API docs: https://listenbrainz.readthedocs.io/en/latest/users/api/
//
// Public reads need no token; LISTENBRAINZ_TOKEN (optional) raises the rate
// limit. ListenBrainz requires an identifying User-Agent.

import { UpstreamError } from "./http.js";

export const LISTENBRAINZ_USERNAME = "luiscarlospando";

export const PROVIDER = {
    id: "listenbrainz",
    name: "ListenBrainz",
    profileUrl: `https://listenbrainz.org/user/${LISTENBRAINZ_USERNAME}/`,
};

const API_ROOT = "https://api.listenbrainz.org/1";
const USER_AGENT = "luiscarlospando.com/1.0 ( https://luiscarlospando.com )";

// ListenBrainz is only the data source: Last.fm is still the main public
// scrobbling profile, so tracks, artists and albums all link to Last.fm
// (its pages need no API key).
const LASTFM_LINK = { name: "Last.fm", icon: "fa-brands fa-lastfm" };

const COVER_SIZE = 500; // Cover Art Archive thumbnails: 250, 500 or 1200

// GET a ListenBrainz endpoint. Resolves to null on 204 (e.g. stats not
// calculated yet) and throws UpstreamError on any other non-2xx.
async function lbRequest(path, params = {}) {
    const url = new URL(`${API_ROOT}${path}`);
    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, String(value));
    }

    const headers = { "User-Agent": USER_AGENT };
    if (process.env.LISTENBRAINZ_TOKEN) {
        headers.Authorization = `Token ${process.env.LISTENBRAINZ_TOKEN}`;
    }

    const response = await fetch(url, { headers });
    if (response.status === 204) return null;

    const text = await response.text();
    let data = null;
    try {
        data = JSON.parse(text);
    } catch {
        // Non-JSON body; handled below.
    }

    if (!response.ok || !data) {
        throw new UpstreamError(
            "Failed to fetch data from ListenBrainz",
            response.ok ? 502 : response.status,
            data ?? text
        );
    }

    return data;
}

function coverUrl(caaReleaseMbid, caaId) {
    if (!caaReleaseMbid || !caaId) return null;
    return `https://coverartarchive.org/release/${caaReleaseMbid}/${caaId}-${COVER_SIZE}.jpg`;
}

// Last.fm URL slug: URI-encoded with spaces as "+" ("+" itself → %2B).
function lastfmSlug(value) {
    return encodeURIComponent(value).replace(/%20/g, "+");
}

function lastfmArtistUrl(artist) {
    return artist ? `https://www.last.fm/music/${lastfmSlug(artist)}` : null;
}

function lastfmAlbumUrl(artist, album) {
    if (!artist || !album) return null;
    return `${lastfmArtistUrl(artist)}/${lastfmSlug(album)}`;
}

function lastfmTrackUrl(artist, title) {
    if (!artist || !title) return null;
    return `${lastfmArtistUrl(artist)}/_/${lastfmSlug(title)}`;
}

// Normalizes a listen / feedback track_metadata object.
function trackFromMetadata(meta = {}, recordingMbid = null) {
    const mapping = meta.mbid_mapping ?? {};
    const mbid =
        recordingMbid ||
        mapping.recording_mbid ||
        meta.additional_info?.recording_mbid ||
        null;

    return {
        title: meta.track_name ?? "",
        artist: meta.artist_name ?? "",
        album: meta.release_name || null,
        url: lastfmTrackUrl(meta.artist_name, meta.track_name),
        image: coverUrl(mapping.caa_release_mbid, mapping.caa_id),
        mbid,
    };
}

export async function getNowPlaying() {
    const playing = await lbRequest(
        `/user/${LISTENBRAINZ_USERNAME}/playing-now`
    );
    // Note: payload.playing_now is true even when nothing is playing;
    // only the presence of a listen means something is playing.
    const current = playing?.payload?.listens?.[0];
    if (current) {
        return {
            link: LASTFM_LINK,
            track: {
                ...trackFromMetadata(current.track_metadata),
                nowPlaying: true,
                playedAt: null,
            },
        };
    }

    const recent = await lbRequest(`/user/${LISTENBRAINZ_USERNAME}/listens`, {
        count: 1,
    });
    const last = recent?.payload?.listens?.[0];
    if (!last) return { link: LASTFM_LINK, track: null };

    return {
        link: LASTFM_LINK,
        track: {
            ...trackFromMetadata(last.track_metadata),
            nowPlaying: false,
            playedAt: last.listened_at ?? null,
        },
    };
}

// ListenBrainz has no rolling 30-day window: "this_month" is the current
// calendar month and "month" the previous one. Stats are recalculated about
// once a day and return 204 until calculated. Prefer this month and fall back
// to last month while this month is still too thin (e.g. its first days).
async function getMonthlyStats(entity, key, limit) {
    const path = `/stats/user/${LISTENBRAINZ_USERNAME}/${entity}`;

    const thisMonth = await lbRequest(path, {
        range: "this_month",
        count: limit,
    });
    const thisMonthItems = thisMonth?.payload?.[key] ?? [];
    if (thisMonthItems.length >= limit) {
        return { range: "this_month", payload: thisMonth.payload };
    }

    const lastMonth = await lbRequest(path, { range: "month", count: limit });
    const lastMonthItems = lastMonth?.payload?.[key] ?? [];
    if (lastMonthItems.length > thisMonthItems.length) {
        return { range: "month", payload: lastMonth.payload };
    }

    return { range: "this_month", payload: thisMonth?.payload ?? null };
}

export async function getTopArtists({ limit }) {
    const { range, payload } = await getMonthlyStats(
        "artists",
        "artists",
        limit
    );

    return {
        range,
        updatedAt: payload?.last_updated ?? null,
        link: LASTFM_LINK,
        items: (payload?.artists ?? []).map((artist) => ({
            name: artist.artist_name,
            url: lastfmArtistUrl(artist.artist_name),
            playCount: artist.listen_count ?? null,
            mbid: artist.artist_mbid ?? null,
        })),
    };
}

export async function getTopAlbums({ limit }) {
    const { range, payload } = await getMonthlyStats(
        "release-groups",
        "release_groups",
        limit
    );

    return {
        range,
        updatedAt: payload?.last_updated ?? null,
        link: LASTFM_LINK,
        items: (payload?.release_groups ?? []).map((group) => ({
            title: group.release_group_name,
            artist: group.artist_name,
            url: lastfmAlbumUrl(group.artist_name, group.release_group_name),
            image: coverUrl(group.caa_release_mbid, group.caa_id),
            playCount: group.listen_count ?? null,
            mbid: group.release_group_mbid ?? null,
        })),
    };
}

export async function getLovedTracks({ limit }) {
    // A few loves come back without metadata (recordings ListenBrainz can't
    // resolve); over-fetch a little so we can still return `limit` items.
    const data = await lbRequest(
        `/feedback/user/${LISTENBRAINZ_USERNAME}/get-feedback`,
        { score: 1, count: limit + 20, metadata: "true" }
    );

    const items = (data?.feedback ?? [])
        .filter((entry) => entry.track_metadata?.track_name)
        .slice(0, limit)
        .map((entry) => ({
            ...trackFromMetadata(entry.track_metadata, entry.recording_mbid),
            lovedAt: entry.created ?? null,
        }));

    return { link: LASTFM_LINK, items };
}
