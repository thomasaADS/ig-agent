import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { handle, shown, playerId } from '../game/api/_core.js';

function memory() {
  let rows = [], tag = 0;
  return { secret: async () => 's3cret', read: async () => ({ rows, tag }),
    write: async (next, was) => { await null; if (was !== tag) return false; rows = next; tag++; return true; }, get rows() { return rows; } };
}
const T = 1_800_000_000_000;
const race = async (s, key, name, dist, secs = 100, more = {}) => {
  const { token } = await handle(s, { action: 'start' }, T);
  return handle(s, { action: 'finish', token, key, name, run: { dist, kills: 3, stage: 1, ...more } }, T + secs * 1000);
};

test('keeps one row per player, with the best run', async () => {
  const s = memory(), a = randomUUID(), b = randomUUID();
  await race(s, a, 'דנה', 3000); await race(s, b, 'רון', 4000); await race(s, a, 'דנה', 2000);
  assert.deepEqual(s.rows.map(r => [r.name, r.dist]), [['רון', 4000], ['דנה', 3000]]);
  await race(s, a, 'דנה', 5000);
  assert.deepEqual(s.rows.map(r => r.dist), [5000, 4000]);
});

test('refuses impossible runs and forged tokens', async () => {
  const s = memory(), k = randomUUID();
  await assert.rejects(race(s, k, 'x', 50000, 10), { code: 'too_fast' });
  await assert.rejects(race(s, k, 'x', 1000, 100, { stage: 40 }), { code: 'not_possible' });
  await assert.rejects(race(s, k, 'x', 1000.5), { code: 'bad_run' });
  await assert.rejects(race(s, k, 'x', 1000, 4 * 3600), { code: 'run_expired' });
  const { token } = await handle(s, { action: 'start' }, T);
  await assert.rejects(handle(s, { action: 'finish', token: token + 'x', key: k, run: {} }, T), { code: 'bad_token' });
  await assert.rejects(handle(s, { action: 'name', key: k, name: 'x', receipt: token }, T), { code: 'bad_token' });
  await assert.rejects(race(s, 'short', 'x', 1000), { code: 'bad_player' });
  assert.equal(s.rows.length, 0);
});

test('a run finished without a nickname can be claimed later, only by its player', async () => {
  const s = memory(), k = randomUUID(), r = await race(s, k, '', 3000);
  assert.equal(s.rows.length, 0);
  await assert.rejects(handle(s, { action: 'name', key: randomUUID(), name: 'גנב', receipt: r.receipt }, T), { code: 'bad_token' });
  await handle(s, { action: 'name', key: k, name: '  דנה\n כהן ', receipt: r.receipt }, T);
  await handle(s, { action: 'name', key: k, name: 'דנה 2' }, T);
  assert.deepEqual(s.rows.map(x => [x.name, x.dist]), [['דנה 2', 3000]]);
});

test('players finishing together are all kept, and private keys are not shown', async () => {
  const s = memory(), keys = Array.from({ length: 5 }, () => randomUUID());
  await Promise.all(keys.map((k, i) => race(s, k, 'p' + i, 1000 + i)));
  assert.equal(s.rows.length, 5);
  const out = JSON.stringify(shown(s.rows));
  for (const k of keys) { assert.ok(!out.includes(k)); assert.ok(out.includes(playerId(k))); }
});
