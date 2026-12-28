import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { daily, dayOf, handle, sign } from '../game/api/_core.js';
import { beatPage, cleanGhostCode, makeGhost } from '../game/api/_ghost.js';

const T = Date.parse('2026-12-28T22:00:00Z'), H = 3600e3;
function memory() {
  const all = {}, tags = {};
  return { all, secret: async () => 's', read: async (d = '') => ({ rows: all[d] ?? [], tag: tags[d] ?? 0 }), write: async (rows, tag, d = '') => { all[d] = rows; tags[d] = tag + 1; return true; } };
}

test('the same road for everybody all day, another one tomorrow', () => {
  const a = daily(T), b = daily(T + 1.9 * H), c = daily(T + 2 * H);
  assert.deepEqual([a.day, a.track, a.seed], [b.day, b.track, b.seed]); assert.equal(a.left, 2 * H);
  assert.equal(c.day, '2026-12-29'); assert.equal(c.before, a.day); assert.notEqual(c.track, a.track); assert.notEqual(c.seed, a.seed);
  assert.equal(new Set(Array.from({ length: 7 }, (_, i) => daily(T + i * 24 * H).track)).size, 7);
});

test('a daily race goes to the table of the day it began, and only there', async () => {
  const s = memory(), key = randomUUID(), day = dayOf(T);
  await assert.rejects(handle(s, { action: 'start', daily: '2026-12-27' }, T), { code: 'day_over' });
  const { token } = await handle(s, { action: 'start', daily: day }, T + 1.99 * H), run = { dist: 3000, kills: 2, stage: 1 };
  const r = await handle(s, { action: 'finish', token, key, name: '', run }, T + 2.1 * H); assert.equal(r.day, day);
  await handle(s, { action: 'name', key, name: 'Dana', receipt: r.receipt }, T + 2.2 * H);
  assert.deepEqual(s.all[day].map(x => [x.name, x.dist]), [['Dana', 3000]]); assert.equal(s.all[''], undefined);
});

const path = (n, step = 100) => Buffer.from(Array.from({ length: n * 3 }, (_, i) => i % 3 ? 100 : step)).toString('base64');
const ghost = more => ({ receipt: sign('s', { kind: 'receipt', id: 'x', run: { dist: 2000, kills: 1, stage: 1 } }), name: 'Dana', path: path(100), seed: 5, place: { lat: 0, lon: 3, street: '~air' }, car: 'jet', weapon: 'plasma', paint: 1, up: [1, 2, 3, 4], sk: 1, ...more });
test('a challenge takes its distance from the signed race and refuses anything odd', () => {
  const g = makeGhost('s', ghost({ dist: 99999 })); assert.equal(g.dist, 2000); assert.equal(g.place.street, '~air'); assert.equal(g.receipt, undefined);
  for (const bad of [{ receipt: 'x.y' }, { path: path(200) }, { path: path(10) }, { path: '<a>b' }, { up: [9, 0, 0, 0] }, { seed: 1.5 }, { sk: 9 }]) assert.throws(() => makeGhost('s', ghost(bad)));
  assert.equal(cleanGhostCode('../secrets'), ''); assert.equal(cleanGhostCode('abcDEF2345'), 'abcDEF2345');
});

test('the preview page names the friend, safely, and leads into the game', () => {
  const p = beatPage('https://x.app', 'abcDEF2345', { name: '<b>"$&', dist: 4200 }, 'he');
  assert.ok(p.includes('4,200')); assert.ok(!p.includes('<b>')); assert.ok(p.includes('&#60;b&#62;&#34;$&#38;')); assert.match(p, /url=\/\?beat=abcDEF2345&#38;lang=he&#38;utm_source=challenge/);
  assert.ok(beatPage('https://x.app', '', null, 'xx').includes('Sunset Chase'));
});
