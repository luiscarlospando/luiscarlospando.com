// Línea de tiempo de /photos: un solo "Cargar más" al final, títulos por año
// que aparecen al llegar a sus fotos, y atajos para saltar a un año.
// Las fotos restantes ya vienen en un <template>, así que no hay peticiones.
// (load-more-photos.js es la versión del blog de WP, que carga este mismo bundle.)
import $ from "jquery";
import Masonry from "masonry-layout";
import imagesLoaded from "imagesloaded";

const STORAGE_KEY = "photos-position";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// "hace 3 semanas", con los mismos cortes que human_time_diff() de WordPress
// para que se lea igual que en los posts del blog. Sin JS queda la fecha.
const RELATIVE_UNITS = [
    ["year", 365 * 86400],
    ["month", 30 * 86400],
    ["week", 7 * 86400],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 0],
];

function relativeTime(date) {
    const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
    const [unit, size] = RELATIVE_UNITS.find(([, min]) => seconds >= min);
    const amount = Math.max(1, Math.round(seconds / (size || 60)));
    return new Intl.RelativeTimeFormat("es-MX").format(-amount, unit);
}

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("time[data-relative-time]").forEach((time) => {
        time.textContent = relativeTime(new Date(time.dateTime));
    });

    const timeline = document.querySelector("#photos-timeline");
    if (!timeline) return;

    const perPage = Number(timeline.dataset.perPage);
    const rest = document.querySelector("#photos-rest")?.content;
    const button = document.querySelector("#photos-more");

    const findGrid = (year) => timeline.querySelector(`.photos-grid[data-year="${year}"]`);
    const findCard = (id) => timeline.querySelector(`.grid-item[data-photo-id="${id}"]`);
    const loadedCount = () => timeline.querySelectorAll(".grid-item").length;

    // Las imágenes traen width/height, así que Masonry puede acomodarlas sin
    // esperar a que carguen; el relayout es solo por si alguna no los trae.
    function watchImages(grid, items) {
        imagesLoaded(items).on("progress", () => Masonry.data(grid).layout());
    }

    function initGrid(grid) {
        new Masonry(grid, {
            itemSelector: ".grid-item",
            columnWidth: ".grid-sizer",
            percentPosition: true,
        });
        watchImages(grid, [...grid.querySelectorAll(".grid-item")]);
    }

    function createYear(year) {
        const heading = document.createElement("h2");
        heading.className = "year-heading mb-3";
        heading.id = year;
        heading.textContent = year;

        const grid = document.createElement("div");
        grid.className = "photos-grid";
        grid.dataset.year = year;
        const sizer = document.createElement("div");
        sizer.className = "grid-sizer col-6 col-md-4";
        grid.append(sizer);

        timeline.append(heading, grid);
        initGrid(grid);
        return grid;
    }

    function loadMore(amount) {
        const cards = [...(rest?.querySelectorAll(".grid-item") ?? [])].slice(0, amount);
        const byYear = new Map();
        cards.forEach((card) => {
            const { year } = card.dataset;
            byYear.set(year, [...(byYear.get(year) ?? []), card]);
        });

        byYear.forEach((items, year) => {
            const grid = findGrid(year) ?? createYear(year);
            grid.append(...items);
            const masonry = Masonry.data(grid);
            masonry.appended(items);
            masonry.layout();
            watchImages(grid, items);
        });

        $(cards).find('[data-toggle="tooltip"]').tooltip();

        if (button && !rest?.querySelector(".grid-item")) {
            button.disabled = true;
            button.textContent = "No hay más fotos";
        }
    }

    // Carga, en bloques completos, hasta incluir la primera tarjeta que coincida.
    function loadUntil(selector) {
        const cards = [...(rest?.querySelectorAll(".grid-item") ?? [])];
        const index = cards.findIndex((card) => card.matches(selector));
        if (index >= 0) loadMore(Math.ceil((index + 1) / perPage) * perPage);
    }

    function goToYear(year, behavior) {
        loadUntil(`[data-year="${year}"]`);
        document.getElementById(year)?.scrollIntoView({ behavior });
    }

    // Al volver de una foto (botón atrás o "Regresar a Fotos") se recupera lo
    // que ya estaba cargado y se deja a la vista la foto de la que se viene.
    function restorePosition() {
        let saved = null;
        try {
            saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
        } catch {
            // sessionStorage no disponible o dañado: se empieza desde arriba
        }

        const navigation = performance.getEntriesByType("navigation")[0]?.type;
        const referrer = document.referrer ? new URL(document.referrer) : null;
        const referrerId =
            referrer?.origin === location.origin &&
            referrer.pathname.match(/^\/photos\/([0-9a-f]+)\/?$/)?.[1];
        const id = { back_forward: saved?.id, navigate: referrerId }[navigation];
        if (!id || !/^[0-9a-f]+$/.test(id)) return false;

        if (saved?.count > loadedCount()) loadMore(saved.count - loadedCount());
        loadUntil(`[data-photo-id="${id}"]`);
        if (!findCard(id)) return false;

        history.scrollRestoration = "manual";
        const show = () => findCard(id).scrollIntoView({ block: "center", behavior: "instant" });
        show();
        // Arriba hay contenido que llega después (estatus, clima…) y lo mueve todo,
        // así que se reajusta al terminar, salvo que ya se haya hecho scroll.
        let moved = false;
        ["wheel", "touchstart", "keydown", "pointerdown"].forEach((type) =>
            addEventListener(type, () => (moved = true), { once: true, passive: true })
        );
        addEventListener("load", () => setTimeout(() => moved || show(), 300), { once: true });
        return true;
    }

    timeline.querySelectorAll(".photos-grid").forEach(initGrid);

    button?.addEventListener("click", () => loadMore(perPage));

    document.querySelectorAll(".photos-years a").forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            history.replaceState(null, "", link.hash);
            goToYear(link.dataset.year, reducedMotion.matches ? "instant" : "smooth");
        });
    });

    timeline.addEventListener("click", (event) => {
        const card = event.target.closest(".grid-item");
        if (!card) return;
        try {
            const position = { id: card.dataset.photoId, count: loadedCount() };
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(position));
        } catch {
            // Sin sessionStorage solo se pierde la posición al volver
        }
    });

    if (!restorePosition() && /^#\d{4}$/.test(location.hash)) {
        goToYear(location.hash.slice(1), "instant");
    }
});
