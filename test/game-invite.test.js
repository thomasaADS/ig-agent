import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { invitePage, picture, sceneOf } from '../game/api/_invite.js';
import { GET } from '../game/api/invite.js';
import { KINDS } from '../game/pit.js';
import { newRoom } from '../game/api/_rooms.js';

const at = street => ({ lat: 0, lon: 1, cc: '', city: '', street }), file = n => new URL('../game/' + n, import.meta.url), T = { en: { pitNite: 'Neon district', neon: 'Neon city (rain)' }, he: { pitNite: 'רובע' } };

test('every arena and every world has its own picture, for any code', () => {
  const seen = new Set();
  for (const s of [...KINDS.map(k => k + '-pit'), 'coast', 'city', 'dirt', 'sea', 'air', 'ice', 'space', 'lava', 'jungle', 'neon', 'canyon', 'fleet', 'thunder', 'skyline']) for (const c of ['AAAAA', 'AAAAB', 'AAAAC']) { const p = picture(s, c); assert.ok(existsSync(file(p)), p); seen.add(p); }
  assert.ok(seen.size >= 30); assert.ok(existsSync(file(picture('', 'AAAAA'))));
});
test('the picture follows the room', () => {
  const r = newRoom('ABCDE', at('~neon')); assert.equal(sceneOf(r), 'neon');
  assert.equal(sceneOf({ ...r, mode: 'pit', place: at('~nite') }), 'nite-pit'); assert.equal(sceneOf({ ...r, mode: 'pit', place: at('~mix') }), 'mix-pit'); assert.equal(sceneOf({ ...r, mode: 'pit', place: null }), 'land-pit');
  assert.equal(sceneOf({ ...r, place: null }), 'coast'); assert.equal(sceneOf({ ...r, place: at('Main') }), 'city'); assert.equal(sceneOf(newRoom('ABCDE', null, 'snow')), 'snow-pit');
});
test('names in the page are harmless, a wrong scene or code does no damage', () => {
  const now = 1e12, r = { ...newRoom('ABCDE', at('~nite')), mode: 'pit', members: { a: { id: 'a', name: '<b>"$&', joined: 1, seen: now } } }, p = invitePage('https://x.app', 'ABCDE', r, 'coast', 'en', T, now);
  assert.ok(p.includes('https://x.app/og/nite-pit.jpg') && p.includes('Neon district') && !p.includes('<b>') && p.includes('/?room=ABCDE'));
  const q = invitePage('https://x.app', '"><script>', undefined, '../x', 'zz', T); assert.ok(q.includes('https://x.app/og/coast-1.jpg') && !q.includes('<script'));
});
test('the route answers with the words of the game and leaves no traces', async () => {
  const r = await GET(new Request('http://h/r/ABCDE?p=neon&l=he', { headers: { host: 'h' } })), t = await r.text();
  assert.equal(r.status, 200); assert.ok(t.includes('עיר הניאון') && t.includes('/og/neon')); assert.equal(typeof document, 'undefined');
});
