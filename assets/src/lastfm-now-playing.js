// "Now playing" / "last played" from Last.fm.
//
// One poller feeds two widgets:
//   - Footer (#lastfm, every page): floating "En este momento estoy escuchando"
//     card, only visible while something is playing.
//   - Home (#last-played): "Última reproducción: Artista — Canción · hace X".
//
// Markup and classes match the old jQuery plugin so the existing SCSS
// (_sass/footer.scss, media-queries.scss, styles.scss) and the scroll
// handlers in other.js (.nowplaying / .nowplaying-scrolled) keep working.

import dayjs from "dayjs";
import "dayjs/locale/es-mx";
import relativeTime from "dayjs/plugin/relativeTime";
import { escapeHtml, fetchLastfm } from "./lastfm-utils";

dayjs.locale("es-mx");
dayjs.extend(relativeTime);

const POLL_INTERVAL_MS = 30000;
const RELATIVE_TIME_REFRESH_MS = 60000;

let pollTimer = null;
let lastTrack = null;

function isNowPlaying(track) {
    return track?.["@attr"]?.nowplaying === "true";
}

// ---------- Footer (#lastfm) ----------

function renderFooter(track) {
    const container = document.getElementById("lastfm");
    if (!container) return;

    if (!isNowPlaying(track)) {
        container.innerHTML = "";
        return;
    }

    const album = track.album?.["#text"];
    const albumHTML = album
        ? `<div class="from"><span> del álbum </span></div><div class="album">${escapeHtml(album)}</div>`
        : "";

    container.innerHTML = `
        <ul>
            <li class="nowplaying">
                <div class="this-moment"><h5 class="latest-post text-center zero-margin"><i class="fa-solid fa-headphones"></i> En este momento estoy escuchando:</h5></div>
                <div class="track">${escapeHtml(track.name)}</div>
                <div class="by"><span> por </span></div>
                <div class="artist">${escapeHtml(track.artist?.["#text"])}</div>
                ${albumHTML}
            </li>
        </ul>`;
}

// ---------- Home (#last-played) ----------

function renderLastPlayed(track) {
    const songEl = document.getElementById("last-played-song");
    const agoEl = document.getElementById("last-played-ago");
    if (!songEl || !agoEl) return;

    if (!track) {
        songEl.textContent = "Sin canciones recientes.";
        agoEl.innerHTML = "";
        return;
    }

    const label = `${track.artist?.["#text"]} — ${track.name}`;
    songEl.innerHTML = `<a href="${escapeHtml(track.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;

    if (isNowPlaying(track)) {
        agoEl.innerHTML = `
      <small class="text-muted">
        <em><i class="fa-solid fa-headphones"></i> reproduciendo ahora</em>
      </small>`;
    } else if (track.date?.uts) {
        const playedAt = dayjs.unix(Number(track.date.uts));
        agoEl.innerHTML = `
      <small class="text-muted">
        <time datetime="${playedAt.toISOString()}">
          <em><i class="fa-solid fa-clock"></i> ${playedAt.fromNow()}</em>
        </time>
      </small>`;
    } else {
        agoEl.innerHTML = "";
    }
}

function renderLastPlayedError() {
    const songEl = document.getElementById("last-played-song");
    if (songEl) {
        songEl.innerHTML = `<small class="text-muted"><em>No se pudo cargar la información</em></small>`;
    }
}

// ---------- Polling ----------

async function refresh() {
    try {
        const data = await fetchLastfm("lastfmStatus");
        const tracks = data.recenttracks?.track;
        // Last.fm returns an object instead of an array when there's 1 item
        const track = Array.isArray(tracks) ? tracks[0] : tracks;

        lastTrack = track ?? null;
        renderFooter(lastTrack);
        renderLastPlayed(lastTrack);
    } catch (error) {
        console.error("Error al obtener la canción actual de Last.fm:", error);
        // Keep showing the last known state; only show an error if we never
        // got data. The footer card just stays hidden.
        if (!lastTrack) {
            renderFooter(null);
            renderLastPlayedError();
        }
    }
}

function schedulePoll() {
    clearTimeout(pollTimer);
    pollTimer = setTimeout(async () => {
        if (!document.hidden) {
            await refresh();
        }
        schedulePoll();
    }, POLL_INTERVAL_MS);
}

function init() {
    const hasFooter = document.getElementById("lastfm");
    const hasHome = document.getElementById("last-played");
    if (!hasFooter && !hasHome) return;

    refresh().then(schedulePoll);

    // Refresh immediately when the tab becomes visible again
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
            refresh().then(schedulePoll);
        }
    });

    // Keep "hace X minutos" accurate between polls
    if (hasHome) {
        setInterval(() => {
            if (lastTrack && !isNowPlaying(lastTrack)) {
                renderLastPlayed(lastTrack);
            }
        }, RELATIVE_TIME_REFRESH_MS);
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
