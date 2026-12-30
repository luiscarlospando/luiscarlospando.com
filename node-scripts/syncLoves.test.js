// Run with: node --test node-scripts/syncLoves.test.js
const test = require('node:test');
const assert = require('node:assert');
const { initialSeen, pickPending } = require('./syncLoves');

const favorites = [
    { id: 'new', added: '2026-12-28T17:19:57.000Z' },
    { id: 'old', added: '2026-11-28T21:12:38.000Z' },
    { id: 'mid', added: '2026-12-01T20:42:28.000Z' },
];

test('first run skips old favorites and sends the rest oldest first', () => {
    const pending = pickPending(favorites, new Set(initialSeen(favorites)));
    assert.deepStrictEqual(pending.map((t) => t.id), ['mid', 'new']);
});

test('later runs send an old library track once it is favorited', () => {
    const pending = pickPending(favorites, new Set(['new', 'mid']));
    assert.deepStrictEqual(pending.map((t) => t.id), ['old']);
});
