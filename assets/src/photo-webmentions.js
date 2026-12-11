// Likes, boosts y respuestas (webmentions) en las páginas de /photos/<id>/.
// Mismo diseño que el de los posts del blog (footer.php del tema de WP).
import DOMPurify from "dompurify";
import dayjs from "dayjs";
import "dayjs/locale/es-mx";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.locale("es-mx");
dayjs.extend(relativeTime);

const API_URL = "https://webmention.io/api/mentions.jf2";
const DEFAULT_AVATAR = "https://www.gravatar.com/avatar/?d=mp&s=100";
const LINK_ATTRS = 'target="_blank" rel="ugc nofollow noopener noreferrer"';

// Todo lo que viene en una webmention lo escribió alguien más: los textos se
// escapan, las URLs deben ser http(s) y el HTML de las respuestas se sanea.
const escapeHtml = (text) =>
    String(text ?? "").replace(
        /[&<>"']/g,
        (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]
    );

const safeUrl = (url, fallback = "#") => (/^https?:\/\//i.test(url ?? "") ? escapeHtml(url) : fallback);

function cleanContent(content) {
    const template = document.createElement("template");
    template.innerHTML = DOMPurify.sanitize(content?.html || escapeHtml(content?.text), {
        FORBID_TAGS: ["style", "form", "input", "button", "img", "video", "audio"],
        FORBID_ATTR: ["style", "class", "id"],
    });
    template.content.querySelectorAll("a").forEach((link) => {
        link.rel = "ugc nofollow noopener noreferrer";
        link.target = "_blank";
    });
    return template.innerHTML.trim();
}

const toArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);
const mediaUrl = (media) => (typeof media === "string" ? media : media?.value);

function attachments(mention) {
    const images = toArray(mention.photo).map(
        (photo) =>
            `<img src="${safeUrl(mediaUrl(photo))}" alt="Imagen adjunta" class="img-fluid rounded mb-2 reply-attachment-img" style="max-height: 300px; cursor: pointer;" loading="lazy">`
    );
    const videos = toArray(mention.video).map(
        (video) =>
            `<video class="img-fluid rounded mb-2" style="max-height: 300px;" autoplay muted loop playsinline controls><source src="${safeUrl(mediaUrl(video))}"></video>`
    );
    const all = [...images, ...videos].join("");
    return all && `<div class="reply-attachments mb-2">${all}</div>`;
}

function avatarItem({ author }) {
    return `
        <li class="list-inline-item">
            <a href="${safeUrl(author.url)}" ${LINK_ATTRS}>
                <img class="user-thumbnail rounded-circle" src="${safeUrl(author.photo, DEFAULT_AVATAR)}" alt="Avatar de ${escapeHtml(author.name)}" loading="lazy" width="48" height="48">
            </a>
        </li>`;
}

function replyCard(mention) {
    const { author } = mention;
    const content = cleanContent(mention.content);
    const media = attachments(mention);
    if (!content && !media) return "";

    const name = escapeHtml(author.name || "Usuario anónimo");
    const url = safeUrl(author.url);
    const handle = (author.url ?? "").replace(/^https?:\/\//, "").split("/").filter(Boolean).pop();
    const published = mention.published || mention["wm-received"];

    return `
        <article class="card mb-4">
            <div class="card-body">
                <div class="row">
                    <div class="col-3 col-md-2 my-md-auto text-center">
                        <a href="${url}" ${LINK_ATTRS}>
                            <img src="${safeUrl(author.photo, DEFAULT_AVATAR)}" alt="Avatar de ${name}" class="rounded-circle img-fluid" style="max-width: 48px;" loading="lazy">
                        </a>
                    </div>
                    <div class="col-9 col-md-10">
                        <div class="reply-content">
                            <div class="reply-header mb-2">
                                <strong><a href="${url}" ${LINK_ATTRS}>${name}</a></strong>
                                <span class="text-muted">${handle ? escapeHtml(`@${handle.replace(/^@/, "")}`) : ""}</span>
                            </div>
                            <div class="reply-text mb-2">
                                ${media}
                                <div style="white-space: pre-wrap;">${content}</div>
                            </div>
                            <div class="reply-footer">
                                <small class="text-muted">
                                    <time datetime="${escapeHtml(published)}"><em><i class="fa-solid fa-clock"></i> ${dayjs().to(dayjs(published))}</em></time>
                                    ·
                                    <a href="${safeUrl(mention.url)}" ${LINK_ATTRS}><em><i class="fa-solid fa-reply"></i> Responder</em></a>
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </article>`;
}

function show(id, icon, title, mentions, render) {
    const html = mentions.map(render).join("");
    if (!html) return;

    document.getElementById(`${id}-subtitle`).innerHTML = `
        <ul class="list-inline mb-0">
            <li class="list-inline-item">
                <h3><i class="fa-solid ${icon}"></i> ${title} (desde <i class="fa-brands fa-mastodon"></i> Mastodon)</h3>
            </li>
        </ul>`;
    document.getElementById(id).innerHTML = html;
}

document.addEventListener("DOMContentLoaded", async () => {
    // Solo existe en el layout de fotos; el blog usa su propio script
    const { targets } = document.getElementById("webmentions-comments")?.dataset ?? {};
    if (!targets) return;

    const query = new URLSearchParams({ "per-page": 200 });
    JSON.parse(targets).forEach((target) => query.append("target[]", target));

    try {
        const response = await fetch(`${API_URL}?${query}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const { children = [] } = await response.json();
        const byType = (type) => children.filter((item) => item["wm-property"] === type && item.author);

        show("webmentions-likes", "fa-star", "Favs", byType("like-of"), avatarItem);
        show("webmentions-boosts", "fa-rocket", "Boosts", byType("repost-of"), avatarItem);
        show("webmentions-comments", "fa-reply", "Replies", byType("in-reply-to"), replyCard);
    } catch (error) {
        console.error("Error al cargar webmentions:", error);
    }
});
