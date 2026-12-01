// Top 10 artists from Last.fm in the past month (/now)
//
// On /now, <ul id="lastfm-top-artists"> lives inside the omg.lol content that
// now.js injects asynchronously, so we render both on DOM ready and when
// now.js dispatches "nowContentRendered" (whichever finds the list first).

import { escapeHtml, fetchLastfm } from "./lastfm-utils";

let artistsPromise = null;

function getTopArtists() {
    artistsPromise ??= fetchLastfm("lastfmTopArtists").then(
        (data) => data.topartists?.artist ?? []
    );
    return artistsPromise;
}

async function displayLastFmTopArtists() {
    const list = document.getElementById("lastfm-top-artists");
    if (!list || list.dataset.rendered) return;
    list.dataset.rendered = "true";

    try {
        const artists = await getTopArtists();
        list.innerHTML = artists
            .map(
                (artist) =>
                    `<li><a href="${escapeHtml(artist.url)}" target="_blank" rel="noopener">${escapeHtml(artist.name)}</a></li>`
            )
            .join("");
    } catch (error) {
        console.error("Error al obtener top artistas de Last.fm:", error);
    }
}

document.addEventListener("nowContentRendered", displayLastFmTopArtists);

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", displayLastFmTopArtists);
} else {
    displayLastFmTopArtists();
}
