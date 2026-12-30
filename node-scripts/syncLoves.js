// Sends new Apple Music favorites to ListenBrainz as loves (macOS only).
//
//   npm run sync-loves -- --dry-run   show what would be sent
//   npm run sync-loves                send it
//   npm run sync-loves -- --install   run it every 30 min with launchd
//
// The token (https://listenbrainz.org/settings/) is read from the Keychain:
//   security add-generic-password -s listenbrainz -a luiscarlospando -w

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const API_ROOT = 'https://api.listenbrainz.org/1';
const LABEL = 'com.luiscarlospando.sync-loves';
const DATA_DIR = path.join(os.homedir(), 'Library', 'Application Support', 'sync-loves');
const STATE_PATH = path.join(DATA_DIR, 'seen.json');

// Last.fm loves stopped reaching ListenBrainz after 2026-11-28. On the first
// run, favorites added before this date count as already sent.
const FIRST_RUN_SINCE = '2026-11-29';

// Returns null when Music is closed, so the scheduled run never opens it.
const READ_FAVORITES = `
    const music = Application("Music");
    let result = null;
    if (music.running()) {
        const tracks = music.libraryPlaylists[0].tracks.whose({ favorited: true });
        const [ids, titles, artists, added] = [
            tracks.persistentID(), tracks.name(), tracks.artist(), tracks.dateAdded(),
        ];
        result = ids.map((id, i) => ({
            id, title: titles[i], artist: artists[i], added: added[i],
        }));
    }
    JSON.stringify(result);`;

function initialSeen(favorites) {
    return favorites.filter((track) => track.added < FIRST_RUN_SINCE).map((track) => track.id);
}

// Oldest first, so the newest favorite ends up as the most recent love.
function pickPending(favorites, seen) {
    return favorites
        .filter((track) => !seen.has(track.id))
        .sort((a, b) => a.added.localeCompare(b.added));
}

function saveSeen(seen) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(`${STATE_PATH}.tmp`, JSON.stringify([...seen]));
    fs.renameSync(`${STATE_PATH}.tmp`, STATE_PATH);
}

function readToken() {
    try {
        return execFileSync('security', ['find-generic-password', '-s', 'listenbrainz', '-w'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
    } catch {
        throw new Error('No ListenBrainz token in the Keychain (see the top of this script).');
    }
}

async function lbRequest(token, pathname, options = {}) {
    const response = await fetch(`${API_ROOT}${pathname}`, {
        ...options,
        headers: { Authorization: `Token ${token}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
        throw new Error(`ListenBrainz ${response.status}: ${await response.text()}`);
    }
    return response.json();
}

async function syncLoves({ dryRun }) {
    const favorites = JSON.parse(
        execFileSync('osascript', ['-l', 'JavaScript', '-e', READ_FAVORITES], {
            encoding: 'utf8',
            maxBuffer: 64 * 1024 * 1024,
        })
    );
    if (!favorites) {
        console.log('Music is closed, nothing to do.');
        return;
    }
    // An empty first run would make every old favorite look new later.
    if (favorites.length === 0) throw new Error('Music returned no favorites.');

    const seen = new Set(
        fs.existsSync(STATE_PATH)
            ? JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'))
            : initialSeen(favorites)
    );
    if (!dryRun) saveSeen(seen);

    const pending = pickPending(favorites, seen);
    if (pending.length === 0) return;

    const token = readToken();
    for (const track of pending) {
        const label = `${track.artist} - ${track.title}`;
        try {
            const query = new URLSearchParams({
                artist_name: track.artist,
                recording_name: track.title,
            });
            const match = await lbRequest(token, `/metadata/lookup/?${query}`);

            if (!match.recording_mbid) {
                // shortcut: unmatched tracks are retried every run, skip them if they pile up
                console.log(`No match: ${label}`);
            } else {
                if (!dryRun) {
                    await lbRequest(token, '/feedback/recording-feedback', {
                        method: 'POST',
                        body: JSON.stringify({ recording_mbid: match.recording_mbid, score: 1 }),
                    });
                    seen.add(track.id);
                    saveSeen(seen);
                }
                console.log(
                    `${dryRun ? 'Would love' : 'Loved'}: ${label} → ${match.artist_credit_name} - ${match.recording_name}`
                );
            }
        } catch (error) {
            console.error(`Failed: ${label}: ${error.message}`);
            process.exitCode = 1;
        }
        // Loves are dated by the second: keeps their order and the rate limit.
        await new Promise((resolve) => setTimeout(resolve, 1100));
    }
}

// Runs a copy outside ~/Documents, which macOS blocks for background jobs.
// Run again after editing this script or changing the Node version.
function install() {
    const scriptPath = path.join(DATA_DIR, 'syncLoves.js');
    const logPath = path.join(DATA_DIR, 'sync.log');
    const plistPath = path.join(os.homedir(), 'Library', 'LaunchAgents', `${LABEL}.plist`);
    const domain = `gui/${process.getuid()}`;

    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(plistPath), { recursive: true });
    fs.copyFileSync(__filename, scriptPath);
    fs.writeFileSync(
        plistPath,
        `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key><string>${LABEL}</string>
    <key>ProgramArguments</key>
    <array><string>${process.execPath}</string><string>${scriptPath}</string></array>
    <key>StartInterval</key><integer>1800</integer>
    <key>RunAtLoad</key><true/>
    <key>StandardOutPath</key><string>${logPath}</string>
    <key>StandardErrorPath</key><string>${logPath}</string>
</dict>
</plist>
`
    );
    try {
        execFileSync('launchctl', ['bootout', `${domain}/${LABEL}`], { stdio: 'ignore' });
    } catch {
        // Not installed yet.
    }
    execFileSync('launchctl', ['bootstrap', domain, plistPath], { stdio: 'inherit' });
    console.log(`Installed. Log: ${logPath}`);
}

if (require.main === module) {
    if (process.argv.includes('--install')) {
        install();
    } else {
        syncLoves({ dryRun: process.argv.includes('--dry-run') }).catch((error) => {
            console.error(error.message);
            process.exit(1);
        });
    }
}

module.exports = { initialSeen, pickPending };
