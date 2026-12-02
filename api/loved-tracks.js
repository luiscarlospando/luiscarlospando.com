// RSS feed of loved tracks, built on top of the already-enriched (and
// edge-cached) /api/music/loved response (cover art + iTunes preview).
// Public URL — keep it stable, it has subscribers.

function escapeXml(value = "") {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function toRfc822(unixSeconds) {
    return new Date(Number(unixSeconds) * 1000).toUTCString();
}

export default async function handler(req, res) {
    const SITE_URL = "https://luiscarlospando.com";
    const FEED_URL = `${SITE_URL}/api/loved-tracks`;
    const PAGE_URL = `${SITE_URL}/music/loved-tracks/`;

    try {
        const response = await fetch(`${SITE_URL}/api/music/loved`);
        if (!response.ok) {
            throw new Error(`Upstream error: ${response.status}`);
        }

        const data = await response.json();
        const tracks = data.items || [];
        const providerName = data.provider?.name || "ListenBrainz";

        const items = tracks
            .map((track) => {
                const label = `${track.artist} — ${track.title}`;
                const link = track.url || PAGE_URL;
                const guid = `${track.mbid || link}${track.lovedAt ? `#${track.lovedAt}` : ""}`;

                const descriptionParts = [];
                if (track.image) {
                    descriptionParts.push(
                        `<img src="${escapeXml(track.image)}" alt="${escapeXml(label)}" />`
                    );
                }
                descriptionParts.push(escapeXml(label));

                const enclosure = track.previewUrl
                    ? `\n      <enclosure url="${escapeXml(track.previewUrl)}" type="audio/mp4" />`
                    : "";

                return `
    <item>
      <title>${escapeXml(label)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${escapeXml(guid)}</guid>${track.lovedAt ? `\n      <pubDate>${toRfc822(track.lovedAt)}</pubDate>` : ""}
      <description><![CDATA[${descriptionParts.join("<br/>")}]]></description>${enclosure}
    </item>`;
            })
            .join("");

        const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Luis Carlos Pando - Canciones favoritas</title>
    <link>${PAGE_URL}</link>
    <atom:link href="${FEED_URL}" rel="self" type="application/rss+xml" />
    <description>Canciones que le he dado &quot;love&quot; en ${escapeXml(providerName)}.</description>
    <language>es</language>
    <ttl>60</ttl>${items}
  </channel>
</rss>`;

        res.setHeader("Content-Type", "application/rss+xml; charset=UTF-8");
        res.setHeader(
            "Cache-Control",
            "public, s-maxage=1800, stale-while-revalidate=3600"
        );
        return res.status(200).send(rss);
    } catch (error) {
        console.error("Error generating loved tracks RSS feed:", error);
        res.setHeader("Cache-Control", "no-store");
        return res.status(500).send("Error generating RSS feed");
    }
}
