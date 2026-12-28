import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, R, SIZE, landAt, makePit, turnTo } from '../game/pit.js';
import { seeded } from '../game/friends.js';

function battle(kind, seed, seconds) {
  const log = [], P = makePit({ kind, seed, dice: seeded(seed), fx: (k, o) => log.push([k, o.k]) }), still = {}, far = {};
  for (let i = 0; i < SIZE; i++) P.add({ id: 'b' + i, bot: true, name: 'b' + i });
  for (let s = 0; s < seconds * 30; s++) { P.step(1 / 30); for (const f of P.all.values()) {
    assert.ok([f.x, f.y, f.z, f.a, f.hp].every(Number.isFinite), kind); assert.ok(f.dead > 0 || Math.hypot(f.x, f.z) < R[kind] + 20, 'inside');
    if (kind === 'land' && !(f.dead > 0)) assert.ok(f.y >= landAt(f.x, f.z) - .05, 'above the ground');
    if (f.dead > 0) continue; far[f.id] = (far[f.id] || 0) + 1; if (Math.abs(f.v) < 2) still[f.id] = (still[f.id] || 0) + 1;
  } }
  return { P, log, still, far };
}
for (const kind of KINDS) test(`bots fight in the ${kind} arena: they move, collect, shoot and take each other down`, () => {
  const { P, log, still, far } = battle(kind, 7, 120), n = k => log.filter(e => e[0] === k).length, all = [...P.all.values()], kills = all.reduce((s, f) => s + f.kills, 0), deaths = all.reduce((s, f) => s + f.deaths, 0);
  if (process.env.SHOW) console.log(kind, { kills, deaths, got: n('got'), use: n('use'), bump: n('bump'), ram: n('ram') }, all.map(f => [f.kills, f.deaths, Math.round((still[f.id] || 0) / far[f.id] * 100) + '%']).join(' '), Object.entries(log.filter(e => e[0] === 'use').reduce((o, e) => (o[e[1]] = (o[e[1]] || 0) + 1, o), {})).join(' '));
  assert.ok(kills >= 8, 'takedowns ' + kills); assert.ok(deaths >= kills); assert.ok(n('got') > 25); assert.ok(n('use') > 20);
  for (const f of all) assert.ok((still[f.id] || 0) / far[f.id] < .2, f.id + ' stands still');
});

test('a car drives, jumps off a ramp and is stopped by a wall', () => {
  const P = makePit({ kind: 'land', seed: 1, dice: seeded(3) }), f = P.add({ id: 'me' }), o = P.ramps[0]; Object.assign(f, { x: o.x, z: o.z + 22, a: o.a }); f.y = P.ground(f.x, f.z); f.ctl.gas = 1; let high = 0;
  for (let i = 0; i < 75; i++) { P.step(1 / 30); high = Math.max(high, f.y - P.ground(f.x, f.z)); } assert.ok(high > 1.2, 'air ' + high);
  Object.assign(f, { x: 40, z: 20, a: Math.PI / 2, vx: 0, vz: 0 }); f.y = P.ground(40, 20); for (let i = 0; i < 60; i++) P.step(1 / 30); assert.ok(Math.hypot(f.x, f.z) > 27, 'the edge of the fort is too steep'); assert.ok(f.y < 5.5, 'y ' + f.y);
});

test('only the owner loses life, the shooter gets the takedown, and strangers cannot speak for others', () => {
  const sent = { a: [], b: [] }, mk = me => makePit({ kind: 'sea', seed: 2, dice: seeded(1), owns: f => f.id === me, out: e => sent[me].push(e) }), A = mk('a'), B = mk('b');
  for (const P of [A, B]) for (const id of ['a', 'b']) { const f = P.add({ id }); Object.assign(f, { x: 0, z: id === 'a' ? 30 : 10, y: 0, a: 0, safe: 0 }); }
  Object.assign(A.all.get('a'), { arm: 'laser', ammo: 3 }); for (let i = 0; i < 4; i++) { A.all.get('a').load = 0; A.all.get('a').arm = 'laser'; A.all.get('a').ammo = 3; A.use(A.all.get('a')); }
  assert.equal(A.all.get('b').hp, 100); const h = sent.a.filter(e => e[0] === 'h'); assert.equal(h.length, 4);
  B.take(['h', 'b', 60, 'laser', 'a'], 'c', false); assert.equal(B.all.get('b').hp, 100); // c is not a
  for (const e of h) B.take(e, 'a', false); assert.ok(B.all.get('b').dead > 0); const d = sent.b.find(e => e[0] === 'd'); assert.deepEqual(d, ['d', 'b', 'a']);
  A.take(d, 'b', false); assert.equal(A.all.get('a').kills, 1); assert.equal(A.all.get('b').deaths, 1); assert.equal(B.all.get('b').deaths, 1);
});

test('crates give a weapon once and come back', () => {
  const P = makePit({ kind: 'land', seed: 5, dice: seeded(2) }), f = P.add({ id: 'me' }), p = P.pads.find(p => !P.gold(p) && ['missile', 'shell', 'laser', 'plasma', 'mine', 'swarm', 'flame', 'shock'].includes(P.what(p))), k = P.what(p);
  Object.assign(f, { x: p.x, z: p.z }); f.y = P.ground(p.x, p.z); P.step(1 / 30); assert.equal(f.arm, k); assert.equal(P.free(p), false); const n = f.ammo; P.step(1 / 30); assert.equal(f.ammo, n);
  Object.assign(f, { x: p.x + 20 }); for (let i = 0; i < 12 * 30; i++) P.step(1 / 30); assert.equal(P.free(p), true); assert.ok(Math.abs(turnTo(3, -3)) < .3);
});

test('getting stronger: the same weapon again is better, a wreck leaves a part, and being taken down costs one', () => {
  const P = makePit({ kind: 'land', seed: 5, dice: seeded(2) }), a = P.add({ id: 'a' }), b = P.add({ id: 'b' }); a.safe = b.safe = 0; Object.assign(b, { x: 70, z: 0 }); b.y = P.ground(70, 0); Object.assign(a, { x: 90, z: 0, a: Math.PI / 2 }); a.y = P.ground(90, 0);
  P.give(a, 'missile'); assert.equal(a.lvl, 1); P.give(a, 'missile'); P.give(a, 'missile'); P.give(a, 'missile'); assert.equal(a.lvl, 3); a.load = 0; assert.equal(P.use(a), true); assert.equal(P.shots.length, 3); P.give(a, 'mine'); assert.equal(a.lvl, 1);
  P.better(b, 'plate'); assert.equal(b.max, 120); assert.equal(b.hp, 120); P.shots.length = 0; P.hurt(b, 500, 'a', 'x'); assert.equal(a.kills, 1); assert.equal(b.up.plate, 0); assert.equal(P.parts.size, 1);
  const p = [...P.parts.values()][0]; p.t = 5; a.arm = ''; Object.assign(a, { x: p.x, z: p.z, vx: 0, vz: 0 }); a.y = P.ground(a.x, a.z); P.step(1 / 30); assert.equal(P.parts.size, 0); assert.equal(a.up[p.k], 1);
});
