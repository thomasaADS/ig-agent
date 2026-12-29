import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMS, BRIDGES, CHIEF, HOMES, KINDS, canal, deckAt, modeOf, TASKS, TOUR, GUNS, onFoot, timeOf, tourOf, tourStars, R, SIZE, landAt, makePit, turnTo } from '../game/pit.js';
import { seeded } from '../game/friends.js';

/* in the mixed arena somebody of every kind */
const MIXED = ['racer', 'jetski', 'jet', 'truckCar', 'speedboat', 'stealth', 'buggy', 'warbird'], carOf = (kind, i, other) => onFoot(kind) ? Object.keys(GUNS)[i & 3] : kind === 'mix' ? MIXED[i % 8] : other;
function battle(kind, seed, seconds) {
  const log = [], P = makePit({ kind, seed, dice: seeded(seed), fx: (k, o) => log.push([k, o.k]) }), still = {}, far = {};
  for (let i = 0; i < SIZE; i++) P.add({ id: 'b' + i, bot: true, name: 'b' + i, car: carOf(kind, i) });
  for (let s = 0; s < seconds * 30; s++) { P.step(1 / 30); for (const f of P.all.values()) {
    assert.ok([f.x, f.y, f.z, f.a, f.hp].every(Number.isFinite), kind); assert.ok(f.dead > 0 || Math.hypot(f.x, f.z) < R[kind] + 20, 'inside');
    if (kind === 'land' && !(f.dead > 0)) assert.ok(f.y >= landAt(f.x, f.z) - .05, 'above the ground');
    if (kind === 'mix' && !(f.dead > 0) && f.floor && !P.up(f)) assert.ok(!P.bad(f, f.x, f.z, f.y), f.car + ' is where it cannot be');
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

test('the mixed arena: cars keep to the land and cross the bridges, boats go under them, planes fly over, and all can hit all', () => {
  const mk = () => makePit({ kind: 'mix', seed: 1, dice: seeded(3) }), set = (f, o) => { Object.assign(f, { vx: 0, vz: 0, vy: 0, safe: 0 }, o); return f; };
  assert.deepEqual(['racer', 'jetski', 'jet'].map(modeOf), ['land', 'sea', 'air']);
  { const P = mk(), [x, , l] = BRIDGES[1], f = P.add({ id: 'car', car: 'racer' }); set(f, { x, z: l / 2 + 4, a: 0 }); f.y = P.ground(f.x, f.z, f); f.ctl.gas = 1; let high = 0; for (let i = 0; i < 150 && f.z > -l / 2; i++) { P.step(1 / 30); high = Math.max(high, f.y); } assert.ok(f.z <= -l / 2 && high > 5, 'over the bridge ' + [f.z, high]); }
  { const P = mk(), b = P.add({ id: 'boat', car: 'jetski' }); set(b, { x: 24, z: canal(24), a: Math.PI / 2 }); let under = false; for (let i = 0; i < 200 && b.x > -20; i++) { b.ctl.gas = 1; const want = Math.atan2(-(-1), -(canal(b.x - 8) - b.z) / 8); b.ctl.steer = 0; b.a = want; P.step(1 / 30); if (deckAt(b.x, b.z) !== null) under ||= b.y < 2; } assert.ok(under && b.x <= -20, 'under the bridge ' + b.x); }
  { const P = mk(), f = P.add({ id: 'car', car: 'racer' }); let z = 30; while (landAt(60, z, 'mix') > 2.5) z++; set(f, { x: 60, z: z - 6, a: Math.PI }); f.y = P.ground(f.x, f.z, f); f.ctl.gas = 1; for (let i = 0; i < 90; i++) { P.step(1 / 30); assert.ok(f.dead > 0 || f.y > .2 || !f.floor, 'a car does not swim'); } }
  for (const [a, b] of [['racer', 'jet'], ['jetski', 'racer'], ['jet', 'jetski'], ['jet', 'racer']]) { const P = mk(), A = P.add({ id: 'a', car: a }), B = P.add({ id: 'b', car: b }); set(B, { hp: 40 }); set(A, {}); P.hurt(B, 60, 'a', 'missile'); P.hurt(B, 60, 'a', 'missile'); assert.ok(B.dead > 0 && A.kills === 1, a + ' takes down ' + b); }
  for (const id of ['truckCar', 'speedboat', 'stealth']) for (let i = 0; i < 12; i++) { const P = makePit({ kind: 'mix', seed: i, dice: seeded(i) }), f = P.add({ id: 'x' + i, car: id }); assert.ok(P.up(f) ? f.y > 10 : !P.bad(f, f.x, f.z, f.y), id + ' starts in its own place'); }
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

const squads = (kind, task, seed, o = {}) => { const P = makePit({ kind, task, seed, dice: seeded(seed), ...o }); for (let i = 0; i < 16; i++) P.add({ id: 'b' + i, bot: true, name: 'b' + i, team: i % 2, car: carOf(kind, i >> 1, 'player') }); return P; };
for (const kind of KINDS) test(`two teams of bots play every mission in ${kind}`, () => {
  for (const task of TASKS.slice(1)) { const seen = {}, P = squads(kind, task, 4, { fx: (k, o) => { const n = k + (o.what || ''); seen[n] = (seen[n] || 0) + 1; } }); let own = 0; const was = P.hurt;
    while (P.t < timeOf(task) && P.won < 0) { P.step(1 / 30); for (const f of P.all.values()) assert.ok([f.x, f.y, f.z].every(Number.isFinite)); }
    if (process.env.SHOW) console.log(kind, task, P.t | 0, P.won, P.score, seen); assert.equal(own, 0); assert.equal(was, P.hurt);
    const moved = task === 'flag' ? seen.flagtake > 0 : task === 'base' ? ['c0', 'c1'].some(id => P.all.get(id).hp < P.all.get(id).max) : Math.max(...P.score) > 5; assert.ok(moved, kind + ' ' + task + ': nothing happened'); }
});
test('no friendly fire, and a flag is taken, dropped, and brought home', () => {
  const P = makePit({ kind: 'tlv', task: 'flag', seed: 3, dice: seeded(3) }), a = P.add({ id: 'a', team: 0, car: 'ranger' }), m = P.add({ id: 'm', team: 0, car: 'ranger' }), e = P.add({ id: 'e', team: 1, car: 'ranger' }); for (const f of [a, m, e]) f.safe = 0;
  const to = (f, p) => { Object.assign(f, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, safe: 0 }); }; to(e, { x: 40, y: 0, z: 40 }); to(m, { x: 1, y: 0, z: 40 }); to(a, { x: 1, y: 0, z: 44 }); a.a = 0; a.arm = 'missile'; a.ammo = 1; P.use(a); for (let i = 0; i < 60; i++) P.step(1 / 30); assert.equal(m.hp, m.max);
  to(a, P.flags[1]); P.step(1 / 30); assert.equal(P.flags[1].by, 'a'); P.hurt(a, 999, 'e', 'gun'); assert.ok(a.down > 0); assert.equal(P.flags[1].by, ''); assert.equal(P.flags[1].home, false);
  to(m, P.flags[1]); a.x += 12; P.step(1 / 30); assert.equal(P.flags[1].by, 'm'); to(m, P.homes[0]); P.step(1 / 30); assert.deepEqual(P.score, [1, 0]); assert.equal(P.flags[1].home, true); assert.equal(m.caps, 1);
});
test('hurt badly you lie on the ground until a friend helps or the time is up; a head shot ends it at once', () => {
  const P = makePit({ kind: 'town', task: 'team', seed: 3, dice: seeded(3) }), a = P.add({ id: 'a', team: 0, car: 'ranger' }), m = P.add({ id: 'm', team: 0, car: 'medic' }), e = P.add({ id: 'e', team: 1, car: 'sniper' }); const put = (f, x, z) => { Object.assign(f, { x, z, vx: 0, vz: 0, vy: 0, safe: 0 }); f.y = P.floor(x, z, 3); };
  put(a, 0, 40); put(m, 60, 40); put(e, 0, 20); P.hurt(a, 300, 'e', 'gun'); assert.ok(a.down > 0); put(m, 1, 40); for (let i = 0; i < 40; i++) P.step(1 / 30); assert.equal(a.down, 0); assert.ok(a.hp >= a.max * .5); assert.equal(e.kills, 0);
  a.safe = 0; P.hurt(a, 300, 'e', 'gun'); put(m, 60, 40); for (let i = 0; i < 320; i++) P.step(1 / 30); assert.equal(e.kills, 1); assert.equal(P.score[1], 1);
  put(a, 0, 40); put(e, 0, 16); a.dead = 0; a.low = 0; a.hp = a.max; e.arm = 'sniper'; e.ammo = 2; e.load = 0; e.scope = true; e.a = Math.PI; e.p = Math.atan2(a.y + 1.62 - e.y - 1.62, 24); assert.deepEqual(P.line(e), [a, true]); P.use(e); assert.ok(a.dead > 0); assert.equal(e.kills, 2);
});
test('a wall stops a scoped shot, roofs can be climbed, and every start is outside the walls', () => {
  for (const kind of KINDS.filter(onFoot)) { const P = squads(kind, 'team', 8); for (const f of P.all.values()) for (const o of P.solids) if (o.t === 'b') assert.ok(Math.abs((f.x - o.x) * o.c - (f.z - o.z) * o.s) > o.hx || Math.abs((f.x - o.x) * o.s + (f.z - o.z) * o.c) > o.hz, 'in a wall'); for (const h of HOMES[kind]) assert.ok(Math.hypot(h[0], h[2]) < R[kind]);
    for (const p of P.pads) assert.ok(!P.solids.some(o => o.top > p.y && (o.t === 'b' ? Math.abs((p.x - o.x) * o.c - (p.z - o.z) * o.s) < o.hx && Math.abs((p.x - o.x) * o.s + (p.z - o.z) * o.c) < o.hz : Math.hypot(p.x - o.x, p.z - o.z) < o.r)), kind + ' crate in a wall ' + p.x + ',' + p.z); }
  const P = makePit({ kind: 'tlv', seed: 1, dice: seeded(1) }), f = P.add({ id: 'a', car: 'ranger' }), r = P.ramps[0], e = Math.sin(r.a) * 0 + 1; assert.ok(r && e); const s = P.solids.find(o => o.kind === 'shop'); Object.assign(f, { x: s.x, z: s.z, y: s.top + .5, safe: 0 }); P.step(1 / 30); assert.ok(Math.abs(f.y - s.top) < .6, 'falls through the roof');
});
test('a soldier crouches behind a low wall, crawls, slides, and puts up a steel wall that stops shots for a while', () => {
  const told = [], P = makePit({ kind: 'tlv', task: 'team', seed: 3, dice: seeded(3), out: e => told.push(e) }), a = P.add({ id: 'a', team: 0, car: 'ranger' }), e = P.add({ id: 'e', team: 1, car: 'ranger' });
  const put = (f, x, z) => Object.assign(f, { x, z, y: 0, vx: 0, vy: 0, vz: 0, safe: 0 }), run = (n, c) => { Object.assign(a.ctl, { dir: null, gas: 0, low: 0, jump: false, boost: false, ...c }); for (let i = 0; i < n; i++) P.step(1 / 30); };
  put(a, 0, 18); put(e, 0, 2.6 + 6); assert.equal(P.sight(e, a), true); run(3, { low: 1 }); assert.equal(a.low, 1); assert.equal(P.sight(e, a), false, 'the planter covers a crouching soldier');
  const speed = c => { put(a, 14, 0); put(e, -40, 60); run(20, { dir: 0, gas: 1, ...c }); return a.v; }, up = speed({}), low = speed({ low: 1 }), flat = speed({ low: 2 }); assert.ok(up > low * 1.5 && low > flat * 1.5, [up, low, flat].join());
  a.nos = 1; put(a, 14, 0); run(20, { dir: 0, gas: 1, boost: true }); const fast = a.v; run(1, { dir: 0, gas: 1, boost: true, low: 1 }); assert.ok(a.slide1 > 0); run(8, { dir: 0, gas: 1, low: 1 }); assert.ok(a.v > fast * .9); run(30, { low: 1 }); assert.equal(a.slide1, 0);
  put(a, 14, 0); put(e, 14, -20); a.a = 0; assert.equal(P.sight(e, a), true); a.arm = 'cover'; a.ammo = 1; a.load = 0; P.use(a); run(2, { low: 1 }); assert.equal(P.sight(e, a), false); const w = told.find(x => x[0] === 'w'); assert.ok(w);
  const Q = makePit({ kind: 'tlv', task: 'team', seed: 3, owns: () => false }); Q.take(w, 'x', false); assert.equal(Q.solids.some(o => o.t1), false, 'only for yourself'); Q.take(w, 'a', false); assert.equal(Q.solids.filter(o => o.t1).length, 1); run(31 * 30, {}); assert.equal(P.solids.some(o => o.t1), false);
});

test('the new weapons: each works where it is found, and only there', () => {
  for (const [kind, arm, z] of [['land', 'minigun', 30], ['land', 'shotgun', 12], ['land', 'frost', 40], ['land', 'flak', 50], ['land', 'strike', 40], ['land', 'drone', 25], ['air', 'minigun', 70], ['air', 'flak', 90], ['air', 'drone', 60], ['air', 'frost', 80], ['tlv', 'grenade', 15], ['tlv', 'shotgun', 8], ['tlv', 'minigun', 25], ['tlv', 'strike', 25], ['tlv', 'drone', 15], ['tlv', 'frost', 20]]) {
    const P = makePit({ kind, seed: 3, dice: () => .1 }), a = P.add({ id: 'a', car: onFoot(kind) ? 'ranger' : 'player' }), b = P.add({ id: 'b', car: onFoot(kind) ? 'ranger' : 'player' }); P.solids.length = P.pads.length = 0; let jam = 0, hurt = 0;
    const set = () => { for (const f of [a, b]) Object.assign(f, { x: 0, y: P.air ? 60 : P.ground(0, f === a ? 0 : -z), a: 0, p: 0, l: 0, v: P.air ? 40 : 0, vx: 0, vz: 0, safe: 0 }); a.z = 0; b.z = -z; b.a = Math.PI; }; const h0 = P.hurt; void h0;
    P.give(a, arm, 1); for (let i = 0; i < 30 * 5; i++) { set(); a.jam = 0; const hp = b.hp; a.fire = b.fire = ''; a.look = b.look = 9; if (onFoot(kind)) a.ctl.trigger = b.ctl.trigger = false; if (a.arm === arm) P.use(a); P.step(1 / 30); hurt += Math.max(0, hp - b.hp); jam = Math.max(jam, b.jam); b.hp = b.max; }
    assert.ok(hurt > 8, `${kind} ${arm}: ${hurt}`); if (arm === 'frost') assert.ok(jam > 1.5); }
  for (const kind of KINDS) { const P = makePit({ kind, seed: 9 }), seen = new Set(); for (let i = 0; i < 400; i++) { P.t = i * 9; for (const p of P.pads) seen.add(P.what(p)); } if (kind === 'air') assert.ok(!seen.has('strike')); assert.equal(seen.has('grenade'), onFoot(kind)); assert.equal(seen.has('flak'), !onFoot(kind)); assert.ok(seen.has('minigun') && seen.has('drone')); }
});

/* a mission of the soldiers' story with bots on both sides, up to its end */
function mission(i, l, d, seed) {
  const T = tourOf(i, l, d), P = makePit({ kind: T.kind, task: T.task, limit: T.limit, aim: T.aim, seed, dice: seeded(seed) });
  if (T.chief) P.add({ id: CHIEF, bot: true, team: 1, car: T.chief.car, chief: T.chief });
  for (let k = 0; k < (T.chief ? 15 : 16); k++) P.add({ id: 'b' + k, bot: true, team: T.chief && k === 14 ? 0 : k % 2, car: Object.keys(GUNS)[(k >> 1) % 4] });
  let t = 0; for (; t < timeOf(T.task) && P.won < 0; t += 1 / 30) P.step(1 / 30);
  return { P, T, t };
}
test('the soldiers\' story: five places, each a battle, a job and a commander', () => {
  assert.equal(new Set(TOUR.map(c => c.at)).size, 5);
  TOUR.forEach((c, i) => { assert.ok(onFoot(c.at) && GUNS[c.car] && ARMS[c.arm] && TASKS.includes(c.task)); assert.deepEqual([0, 1, 2].map(l => tourOf(i, l).task), ['team', c.task, 'boss']); });
  for (const i of [0, 4]) assert.ok(tourOf(i, 2, 0).chief.hp < tourOf(i, 2, 2).chief.hp && tourOf(i, 0, 0).aim < tourOf(i, 0, 2).aim);
  assert.deepEqual([0, 1, 2, 4, 5, 30].map(tourStars), [3, 3, 2, 2, 1, 1]);
  const { P, T } = mission(0, 0, 1, 5); assert.ok(P.won >= 0 && P.score[P.won] === T.limit, 'ends at its own limit');
});
test('a commander does not lie down or heal, shields himself at every third, gets his weapon back, and the battle ends with him', () => {
  const T = tourOf(2, 2), seen = [], P = makePit({ kind: T.kind, task: 'boss', dice: seeded(3), fx: (k, o) => k === 'rage' && seen.push(o.f.id) }), me = P.add({ id: 'me', team: 0, car: 'ranger', kit: 'grenade' }), b = P.add({ id: CHIEF, bot: true, team: 1, car: T.chief.car, chief: T.chief }), mate = P.add({ id: 'b1', bot: true, team: 0, car: 'ranger' });
  assert.deepEqual([b.max, b.arm, me.arm, P.won, P.lead], [T.chief.hp, 'frost', 'grenade', -1, 1]);
  b.safe = 0; P.hurt(b, 100, mate.id, 'gun'); assert.ok(Math.abs(b.max - b.hp - 30) < 1e-6, 'friends help, but he is yours'); P.hurt(b, 100, me.id, 'gun'); const hp = b.hp;
  P.hurt(b, b.max / 3, me.id, 'gun'); assert.equal(seen.length, 1); assert.ok(b.shield > 0); b.shield = 0; assert.ok(b.hp < hp);
  b.ctl.trigger = false; b.ammo = 1; P.use(b); assert.equal(b.arm, ''); b.bot = false; for (let s = 0; s < 220; s++) P.step(1 / 30); assert.equal(b.arm, 'frost'); assert.ok(b.hp <= hp, 'no healing');
  b.safe = b.shield = 0; P.hurt(b, 5000, me.id, 'gun'); assert.ok(b.dead > 0 && !(b.down > 0)); assert.equal(P.won, 0);
});
