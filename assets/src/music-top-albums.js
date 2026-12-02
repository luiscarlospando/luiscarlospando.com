// Top albums of the month (/music), data from /api/music/top-albums.
// The #lastfm-albums-grid ID is kept from the Last.fm era (SCSS + music.md).

import { COVER_PLACEHOLDER_URL, escapeHtml, fetchMusic } from "./music-utils";

let allAlbums = [];
let albumLink = null;

// Accessors used by modals.js to populate the album modal.
export function getAlbumByIndex(index) {
    return allAlbums[index];
}

// { name, icon } of the site item URLs point to (e.g. ListenBrainz)
export function getAlbumLink() {
    return albumLink;
}

// Function to display top albums
function displayTopAlbums() {
    const container = document.getElementById("lastfm-albums-grid");
    if (!container) {
        console.log("❌ #lastfm-albums-grid does not exist in DOM");
        return;
    }

    // Set loading state
    container.innerHTML = `
        <div class="col-12 text-center py-5">
            <i class="fas fa-spinner fa-spin"></i> Cargando álbumes...
        </div>`;

    fetchMusic("top-albums")
        .then((data) => {
            console.log(
                "✅ #lastfm-albums-grid exists in DOM. Loading albums..."
            );

            // Get the list of albums from the JSON response
            allAlbums = data.items ?? [];
            albumLink = data.link ?? null;

            // Clear container
            container.innerHTML = "";

            if (allAlbums.length === 0) {
                container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <p>Todavía no hay suficientes datos de este mes. Vuelve en unos días. 🎧</p>
                </div>`;
                return;
            }

            // Create a document fragment for better performance
            const fragment = document.createDocumentFragment();

            // Iterate over each album to build the HTML
            allAlbums.forEach((album, index) => {
                const fullTitle = escapeHtml(`${album.artist} - ${album.title}`);

                // Use placeholder if album art URL is empty
                const finalImageUrl = escapeHtml(
                    album.image || COVER_PLACEHOLDER_URL
                );

                // Load first 6 images immediately, lazy load the rest
                const loadingAttr =
                    index < 6 ? 'loading="eager"' : 'loading="lazy"';

                // Create container element for the grid column
                const columnDiv = document.createElement("div");
                // Add Bootstrap column classes
                columnDiv.className = "col-6 col-md-4";

                // Create inner HTML
                columnDiv.innerHTML = `
                      <a href="#" data-toggle="modal" data-target="#albumModal" data-album-index="${index}" role="button" aria-label="Ver opciones para escuchar: ${fullTitle}">
                        <figure class="figure">
                            <div class="album-cover-wrapper">
                                <img
                                    src="${finalImageUrl}"
                                    class="thumb-album rounded img-fluid"
                                    data-toggle="tooltip"
                                    data-placement="top"
                                    title="${fullTitle}"
                                    alt="${fullTitle}"
                                    ${loadingAttr}
                                    onerror="this.onerror=null; this.src='${COVER_PLACEHOLDER_URL}'"
                                />
                                <div class="album-cover-indicator"><i class="fa-solid fa-headphones" aria-hidden="true"></i></div>
                            </div>
                            <figcaption class="figure-caption text-center">
                                ${fullTitle}
                            </figcaption>
                        </figure>
                      </a>
                `;

                // Add the new column to the fragment
                fragment.appendChild(columnDiv);
            });

            // Append all elements at once (single DOM update)
            container.appendChild(fragment);

            // Let modals.js know the album triggers are in the DOM so it
            // can wire up the album modal (all modal logic lives there).
            document.dispatchEvent(new CustomEvent("musicAlbumsRendered"));

            // Use requestIdleCallback for tooltip initialization to not block rendering
            if ("requestIdleCallback" in window) {
                requestIdleCallback(() => {
                    initializeAlbumsTooltips();
                });
            } else {
                // Fallback for browsers that don't support requestIdleCallback
                setTimeout(() => {
                    initializeAlbumsTooltips();
                }, 100);
            }
        })
        .catch((error) => {
            console.error("Error al obtener top álbumes:", error);
            container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <p>No se pudieron cargar los álbumes. Por favor, actualiza la página.</p>
                </div>`;
        });
}

// Separate function for tooltip initialization
function initializeAlbumsTooltips() {
    if (typeof $ !== "undefined" && $.fn.tooltip) {
        $('[data-toggle="tooltip"]').tooltip();
    }
}

// Call the function when the DOM is ready
document.addEventListener("DOMContentLoaded", () => {
    // Only run if container exists
    if (document.getElementById("lastfm-albums-grid")) {
        displayTopAlbums();
    }
});
