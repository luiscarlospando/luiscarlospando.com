// Top 10 artists of the month (/now), data from /api/music/top-artists.
//
// On /now, <ul id="lastfm-top-artists"> lives inside the omg.lol content that
// now.js injects asynchronously, so we render both on DOM ready and when
// now.js dispatches "nowContentRendered" (whichever finds the list first).
// The element ID is kept from the Last.fm era: it's hardcoded in /now posts.

import { escapeHtml, fetchMusic } from "./music-utils";

let artistsPromise = null;

function getTopArtists() {
    artistsPromise ??= fetchMusic("top-artists").then(
        (data) => data.items ?? []
    );
    return artistsPromise;
}

function artistHTML(artist) {
    const name = escapeHtml(artist.name);
    return artist.url
        ? `<li><a href="${escapeHtml(artist.url)}" target="_blank" rel="noopener">${name}</a></li>`
        : `<li>${name}</li>`;
}

async function displayTopArtists() {
    const list = document.getElementById("lastfm-top-artists");
    if (!list || list.dataset.rendered) return;
    list.dataset.rendered = "true";

    try {
        const artists = await getTopArtists();
        list.innerHTML = artists.length
            ? artists.map(artistHTML).join("")
            : `<li class="text-muted"><em>Todavía no hay suficientes datos de este mes. Vuelve en unos días. 🎧</em></li>`;
    } catch (error) {
        console.error("Error al obtener top artistas:", error);
        list.innerHTML = `<li class="text-muted"><em>No se pudo cargar la información.</em></li>`;
    }
}

document.addEventListener("nowContentRendered", displayTopArtists);

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", displayTopArtists);
} else {
    displayTopArtists();
}
