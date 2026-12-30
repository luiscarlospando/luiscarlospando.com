import React from "react";
import { createRoot } from "react-dom/client";

function Navigation() {
    const siteButtons = [
        {
            id: "home",
            url: "https://luiscarlospando.com/",
            icon: "fa-solid fa-house",
            text: "Inicio",
            subButtons: [],
        },
        {
            id: "about-group",
            url: "",
            icon: "fa-solid fa-user",
            text: "Sobre mí",
            subButtons: [
                {
                    id: "about",
                    url: "https://luiscarlospando.com/about/",
                    icon: "fa-solid fa-circle-info",
                    text: "Acerca de",
                },
                {
                    id: "now",
                    url: "https://luiscarlospando.com/now/",
                    icon: "fa-solid fa-clock",
                    text: "Now",
                },
                {
                    id: "other-status",
                    url: "https://luiscarlospando.com/status/",
                    icon: "fa-solid fa-icons",
                    text: "Estatus",
                },
                {
                    id: "uses",
                    url: "https://luiscarlospando.com/uses/",
                    icon: "fa-solid fa-wrench",
                    text: "Uses",
                },
                {
                    id: "contact",
                    url: "https://luiscarlospando.com/contact/",
                    icon: "fa-solid fa-address-card",
                    text: "Contacto",
                },
            ],
        },
        {
            id: "content-group",
            url: "",
            icon: "fa-solid fa-pen",
            text: "Contenido",
            subButtons: [
                {
                    id: "blog",
                    url: "https://blog.luiscarlospando.com/",
                    icon: "fa-solid fa-message",
                    text: "Blog",
                },
                {
                    id: "photos",
                    url: "https://luiscarlospando.com/photos/",
                    icon: "fa-solid fa-camera",
                    text: "Fotos",
                },
                {
                    id: "music",
                    url: "https://luiscarlospando.com/music/",
                    icon: "fa-solid fa-headphones",
                    text: "Qué estoy escuchando",
                },
                {
                    id: "music-playlist",
                    url: "https://luiscarlospando.com/music/crucial-tracks/",
                    icon: "fa-solid fa-record-vinyl",
                    text: "Crucial Tracks",
                },
                {
                    id: "music-loved-tracks",
                    url: "https://luiscarlospando.com/music/loved-tracks/",
                    icon: "fa-solid fa-heart",
                    text: "Canciones favoritas",
                },
            ],
        },
        {
            id: "geek-games-group",
            url: "",
            icon: "fa-solid fa-gamepad",
            text: "Geek & Games",
            subButtons: [
                {
                    id: "games",
                    url: "https://luiscarlospando.com/games/",
                    icon: "fa-solid fa-gamepad",
                    text: "Games",
                },
                {
                    id: "games-favorites",
                    url: "https://luiscarlospando.com/games/favorites/",
                    icon: "fa-solid fa-star",
                    text: "Mis juegos favoritos",
                },
                {
                    id: "live",
                    url: "https://luiscarlospando.com/live/",
                    icon: "fa-solid fa-video",
                    text: "Live",
                },
                {
                    id: "development",
                    url: "https://luiscarlospando.com/developer/",
                    icon: "fa-solid fa-code",
                    text: "Development Stuff",
                },
                {
                    id: "pastebin",
                    url: "https://luiscarlospando.com/pastebin/",
                    icon: "fa-solid fa-clipboard",
                    text: "Pastebin",
                },
                {
                    id: "development-keys",
                    url: "https://luiscarlospando.com/keys/",
                    icon: "fa-solid fa-key",
                    text: "Llaves públicas",
                },
            ],
        },
        {
            id: "community-group",
            url: "",
            icon: "fa-solid fa-globe",
            text: "Web y Comunidad",
            subButtons: [
                {
                    id: "links",
                    url: "https://luiscarlospando.com/links/",
                    icon: "fa-solid fa-link",
                    text: "Links",
                },
                {
                    id: "blogroll",
                    url: "https://luiscarlospando.com/blogroll/",
                    icon: "fa-solid fa-bookmark",
                    text: "Blogroll",
                },
                {
                    id: "guestbook",
                    url: "https://luiscarlospando.com/guestbook/",
                    icon: "fa-solid fa-pen-nib",
                    text: "Guestbook",
                },
                {
                    id: "paintbook",
                    url: "https://luiscarlospando.com/paintbook/",
                    icon: "fa-solid fa-paintbrush",
                    text: "Paintbook",
                },
                {
                    id: "neatpet",
                    url: "https://luiscarlospando.com/neatpet/",
                    icon: "fa-solid fa-paw",
                    text: "NeatPet",
                },
                {
                    id: "chat",
                    url: "https://luiscarlospando.com/chat/",
                    icon: "fa-solid fa-comment-dots",
                    text: "Chat",
                },
            ],
        },
        {
            id: "subscribe-group",
            url: "https://luiscarlospando.com/subscribe/",
            icon: "fa-solid fa-square-rss",
            text: "Suscríbete",
            subButtons: [
                {
                    id: "subscribe-blog",
                    url: "https://subscribeopenly.net/subscribe/?url=https://blog.luiscarlospando.com/rss/",
                    icon: "fa-solid fa-square-rss",
                    text: "Blog",
                },
                {
                    id: "subscribe-photos",
                    url: "https://subscribeopenly.net/subscribe/?url=https://luiscarlospando.com/photos/feed.xml",
                    icon: "fa-solid fa-square-rss",
                    text: "Fotos",
                },
                {
                    id: "subscribe-status",
                    url: "https://subscribeopenly.net/subscribe/?url=https://mijo.status.lol/feed/rss",
                    icon: "fa-solid fa-square-rss",
                    text: "Estatus",
                },
                {
                    id: "subscribe-links",
                    url: "https://subscribeopenly.net/subscribe/?url=https://bg.raindrop.io/rss/public/50598757",
                    icon: "fa-solid fa-square-rss",
                    text: "Links",
                },
                {
                    id: "subscribe-crucial-tracks",
                    url: "https://subscribeopenly.net/subscribe/?url=https://www.crucialtracks.org/profile/mijo/feed",
                    icon: "fa-solid fa-square-rss",
                    text: "Playlist (Crucial Tracks)",
                },
                {
                    id: "subscribe-mastodon",
                    url: "https://hachyderm.io/@luiscarlospando",
                    icon: "fa-brands fa-mastodon",
                    text: "Mastodon",
                },
                {
                    id: "subscribe-newsletter",
                    url: "https://luiscarlospando.com/newsletter/",
                    icon: "fa-solid fa-envelope",
                    text: "Newsletter",
                },
            ],
        },
        {
            id: "other-group",
            url: "https://luiscarlospando.com/other/",
            icon: "fa-solid fa-ellipsis",
            text: "Otros",
            subButtons: [
                {
                    id: "other-top4",
                    url: "https://luiscarlospando.com/top4/",
                    icon: "fa-solid fa-trophy",
                    text: "Top 4",
                },
                {
                    id: "other-favoritos",
                    url: "https://luiscarlospando.com/favoritos/",
                    icon: "fa-solid fa-heart",
                    text: "Mis cosas favoritas",
                },
                {
                    id: "other-nope",
                    url: "https://luiscarlospando.com/nope/",
                    icon: "fa-solid fa-ban",
                    text: "Nope",
                },
                {
                    id: "other-twitter-archive",
                    url: "https://luiscarlospando.com/twitter/",
                    icon: "fa-brands fa-twitter",
                    text: "Twitter (Archivo de tweets)",
                },
            ],
        },
    ];

    return (
        <ul>
            {siteButtons.map((siteButton) => {
                const subButtons = siteButton.subButtons ?? [];
                if (subButtons.length === 0) {
                    return (
                        <li key={siteButton.id}>
                            <a href={siteButton.url}>
                                <i
                                    className={siteButton.icon}
                                    aria-hidden="true"
                                ></i>{" "}
                                {siteButton.text}
                            </a>
                        </li>
                    );
                } else {
                    return (
                        <li key={siteButton.id}>
                            {siteButton.url !== "" ? (
                                <a href={siteButton.url}>
                                    <i
                                        className={siteButton.icon}
                                        aria-hidden="true"
                                    ></i>{" "}
                                    {siteButton.text}
                                </a>
                            ) : (
                                <span>
                                    <i
                                        className={siteButton.icon}
                                        aria-hidden="true"
                                    ></i>{" "}
                                    {siteButton.text}
                                </span>
                            )}
                            <ul>
                                {subButtons.map((subButton) => (
                                    <li key={subButton.id}>
                                        <a href={subButton.url}>
                                            <i
                                                className={subButton.icon}
                                                aria-hidden="true"
                                            ></i>{" "}
                                            {subButton.text}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </li>
                    );
                }
            })}
        </ul>
    );
}

const container = document.querySelector("#navigation");
const root = createRoot(container);
root.render(<Navigation />);
