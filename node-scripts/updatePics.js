const fs = require('fs');
const path = require('path');

const OMG_ADDRESS = 'mijo';
const SOURCE_URL = `https://api.omg.lol/address/${OMG_ADDRESS}/pics`;
const DATA_DIR = path.join(__dirname, '..', '_data');
const OUTPUT_PATH = path.join(DATA_DIR, 'pics.json');

// Pics migrated from WordPress carry the upload date on some.pics; this file
// remembers their original publish date. See originalDate() below.
const MIGRATION_PATH = path.join(DATA_DIR, 'pics_migration.json');
const migration = JSON.parse(fs.readFileSync(MIGRATION_PATH, 'utf8'));

// If the date was later edited on some.pics it no longer matches `uploaded`,
// and the edited date wins.
function originalDate(pic) {
    const migrated = migration[pic.id];
    return migrated && migrated.uploaded === pic.created ? migrated.created : pic.created;
}

// exiftool reports the stored size; pictures rotated via EXIF are displayed
// (and served by the CDN) with width and height swapped.
function dimensions(exif) {
    const match = /^(\d+)x(\d+)$/.exec(exif?.['Image Size'] ?? '');
    if (!match) return {};

    const [width, height] = [Number(match[1]), Number(match[2])];
    const rotated = /^(Rotate (90|270)|Mirror horizontal and rotate)/.test(exif.Orientation ?? '');
    return rotated ? { width: height, height: width } : { width, height };
}

function tootUrl(mastodon) {
    const url = typeof mastodon === 'string' ? mastodon : mastodon?.url;
    return /^https:\/\//.test(url ?? '') ? url : undefined;
}

// The rest of the EXIF is dropped on purpose: it's not displayed and may
// contain private details.
function pickFields(pic) {
    return {
        id: pic.id,
        created: originalDate(pic),
        url: pic.url,
        mime: pic.mime,
        description: (pic.description ?? '').replace(/\r\n?/g, '\n').trim(),
        alt: (pic.alt_text || pic.alt || '').trim(),
        // Toot URL, when the pic was cross-posted from some.pics
        toot_url: tootUrl(pic.mastodon),
        // Some tags come with their own "#", which the photo layout already adds
        tags: [...new Set((pic.tags ?? []).map((tag) => tag.replace(/^#+/, '')))].filter(Boolean),
        ...dimensions(pic.exif),
    };
}

async function updatePics() {
    const response = await fetch(SOURCE_URL);

    if (!response.ok) {
        throw new Error(`Failed to fetch ${SOURCE_URL}: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const pics = data?.response?.pics;

    if (!Array.isArray(pics) || pics.length === 0) {
        throw new Error('No pics were found in the omg.lol response, refusing to overwrite existing data.');
    }

    const trimmed = pics
        .filter((pic) => !pic.hide_from_public)
        .map(pickFields)
        .sort((a, b) => b.created - a.created);

    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(trimmed, null, 4) + '\n');
    console.log(`Wrote ${trimmed.length} pics to ${OUTPUT_PATH}`);
}

updatePics().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
