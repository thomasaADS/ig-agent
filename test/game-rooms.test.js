import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIVES, clocks, livesFor, makeFriends, payer, standings } from '../game/friends.js';
import { GOAL, COUNTDOWN, KO_TIME, MAX, No, apply, cleanCode, cleanPlace, hostOf, join, merge, newCode, newRoom, running, tidy, view } from '../game/api/_rooms.js';

const T = 1e12, me = name => ({ name, car: 'coupe', paint: 2 });
function pair() { const r = newRoom('ABCDE', { lat: 32, lon: 34, cc: 'IL', street: 'Allenby', city: 'Tel Aviv' }); join(r, 'a', me('Dana'), T); join(r, 'b', me('Ben'), T + 10); return r; }

test('codes are easy to read out, and written ones are forgiven', () => {
  const c = newCode(); assert.match(c, /^[A-HJKMNP-Z2-9]{5}$/); assert.equal(cleanCode(` ${c.toLowerCase().slice(0, 2)}-${c.slice(2)} `), c); assert.equal(cleanCode('ABC'), ''); assert.equal(cleanCode('ABCD0'), '');
});

test('only the host picks the map and starts, and not alone', () => {
  const r = newRoom('ABCDE', null); join(r, 'a', me('Dana'), T);
  assert.throws(() => apply(r, 'a', { t: 'start' }, T), { message: 'alone' });
  join(r, 'b', me('Ben'), T + 10); assert.equal(hostOf(r, T + 20), 'a');
  assert.throws(() => apply(r, 'b', { t: 'start' }, T + 20), No); assert.throws(() => apply(r, 'b', { t: 'place', place: null }, T + 20), No);
  apply(r, 'a', { t: 'place', place: { lat: 1, lon: 2, cc: 'xx', street: '<b>\n', city: 7 } }, T + 20); assert.deepEqual(r.place, { lat: 1, lon: 2, cc: '', street: '<b>', city: '' });
  assert.equal(cleanPlace({ lat: 91, lon: 0 }), null);
  apply(r, 'a', { t: 'bye' }, T + 30); assert.equal(hostOf(r, T + 40), 'b');
});

test('a race runs from the countdown until everyone is in or out', () => {
  const r = pair(); apply(r, 'a', { t: 'start' }, T + 100); const go = r.startAt; assert.equal(go, T + 100 + COUNTDOWN);
  apply(r, 'a', { t: 'pos', race: 1, d: 50, x: 0, v: 40 }, go - 100); assert.equal(r.members.a.d, 0); // no early start
  apply(r, 'a', { t: 'pos', race: 1, d: 2900, x: 99, v: 40 }, go + 1000); assert.ok(r.members.a.d <= 123); assert.equal(r.members.a.x, 6); // not faster than the car
  for (let s = 5000; s <= 70000; s += 5000) for (const id of ['a', 'b']) apply(r, id, { t: 'pos', race: 1, d: s / 1000 * (id === 'a' ? 45 : 41), x: 0, v: 45 }, go + s);
  assert.equal(r.members.a.end, 70000); assert.equal(r.members.b.end, 0); assert.ok(running(r, go + 70000));
  assert.equal(apply(r, 'a', { t: 'start' }, go + 70000), false);
  apply(r, 'b', { t: 'out', race: 1 }, go + 71000); assert.equal(running(r, go + 71000), false);
  const v = view(r, go + 71000); assert.equal(v.members.find(m => m.id === 'a').end, 70000); assert.equal(v.members.find(m => m.id === 'b').out, true); assert.equal(v.goal, GOAL);
  apply(r, 'a', { t: 'start' }, go + 72000); assert.equal(r.race, 2); assert.equal(r.members.a.end, 0);
});

test('a player who loses the connection does not hold up the others', () => {
  const r = pair(); apply(r, 'a', { t: 'start' }, T + 100); const late = r.startAt + 20000;
  apply(r, 'a', { t: 'out', race: 1 }, late); assert.equal(running(r, late), false);
});

test('two servers with half of the room each come to the same picture', () => {
  const a = pair(), b = structuredClone(a); apply(a, 'a', { t: 'start' }, T + 100); const go = a.startAt;
  join(b, 'c', me('Noa'), T + 90); apply(b, 'b', { t: 'hi' }, T + 200);
  merge(b, structuredClone(a)); merge(a, structuredClone(b));
  assert.equal(b.race, 1); assert.equal(b.startAt, go); assert.equal(b.members.b.race, 1); assert.equal(b.members.c.race, 1);
  for (let s = 5000; s <= 80000; s += 5000) apply(b, 'b', { t: 'pos', race: 1, d: s / 1000 * 45, x: 1, v: 45 }, go + s);
  apply(a, 'a', { t: 'pos', race: 1, d: 700, x: 0, v: 40 }, go + 80000);
  merge(a, structuredClone(b)); merge(b, structuredClone(a));
  assert.equal(a.members.b.end, 70000); assert.deepEqual(view(a, go + 80000), view(b, go + 80000));
});

test('a bet holds for those who accepted it, and the right one pays', () => {
  const r = pair(); join(r, 'c', me('Noa'), T + 20);
  apply(r, 'b', { t: 'bet', bet: { what: 'own', own: '  ' } }, T + 30); assert.equal(r.bet, null);
  apply(r, 'b', { t: 'bet', bet: { what: 'meal', who: 'last' } }, T + 30); const rev = r.betRev;
  assert.equal(apply(r, 'a', { t: 'deal', rev: rev - 1, yes: true }, T + 40), false); // the bet changed in between
  apply(r, 'a', { t: 'deal', rev, yes: true }, T + 40); apply(r, 'a', { t: 'start' }, T + 100); const go = r.startAt;
  assert.deepEqual(r.stake, { what: 'meal', own: '', who: 'last', ids: ['a', 'b'] });
  assert.equal(apply(r, 'c', { t: 'bet', bet: { what: 'song' } }, go + 1000), false); // not during the race
  for (let s = 5000; s <= 75000; s += 5000) for (const [id, v] of [['a', 45], ['b', 41], ['c', 20]]) apply(r, id, { t: 'pos', race: 1, d: s / 1000 * v, x: 0, v }, go + s);
  assert.equal(payer(view(r, go + 75000)), null); // b and c are still driving
  apply(r, 'c', { t: 'out', race: 1 }, go + 75100); const v = view(r, go + 75100); assert.equal(v.on, false);
  assert.equal(payer(v).name, 'Ben'); assert.equal(payer({ ...v, stake: { ...v.stake, who: 'first' } }).name, 'Dana'); // Noa was last, but not in the bet
  apply(r, 'a', { t: 'bet', bet: { what: 'coffee', who: 'first' } }, go + 76000); assert.equal(r.stake.what, 'meal'); assert.equal(view(r, go + 76000).members.find(m => m.id === 'b').deal, false);
});

test('a room holds eight, and forgets who left', () => {
  const r = newRoom('ABCDE', null); for (let i = 0; i < MAX; i++) join(r, 'p' + i, me('P' + i), T + i);
  assert.throws(() => join(r, 'x', me('X'), T + 20), { message: 'room_full' });
  join(r, 'p3', me('Again'), T + 30); assert.equal(r.members.p3.name, 'Again');
  apply(r, 'p0', { t: 'bye' }, T + 40); tidy(r, T + 50); assert.equal(Object.keys(r.members).length, 7);
});

/* a race that has been on for some seconds, both cars side by side */
function onRoad(mode = 'fight') { const r = pair(); apply(r, 'a', { t: 'mode', mode }, T + 50); apply(r, 'a', { t: 'start' }, T + 100); const t = r.startAt + 10000; for (const id of ['a', 'b']) apply(r, id, { t: 'pos', race: 1, d: 400, x: 0, v: 40, hp: 3, max: 4 }, t); return [r, t]; }

test('an attack reaches the other one, once, and only when it was possible', () => {
  const [r, t] = onRoad(), hit = (k, to, now, id = 'a') => apply(r, id, { t: 'hit', race: 1, k, to }, now);
  assert.equal(hit('shell', ['b'], t), true); assert.equal(hit('shell', ['b'], t + 1000), false); assert.equal(hit('shell', ['b'], t + 4100), true); // reloading
  for (const [k, to] of [['laser', ['b']], ['toString', ['b']], ['gun', 'b'], ['gun', ['a']], ['gun', ['zz', '__proto__', 7, null]]]) assert.equal(hit(k, to, t + 5000), false, k);
  const v = view(r, t + 4200); assert.deepEqual(v.acts.map(a => [a.k, a.from, a.to]), [['shell', 'a', 'b']]); // the first one is old news
  assert.equal(v.members.find(m => m.id === 'b').hp, 3);
  apply(r, 'b', { t: 'pos', race: 1, d: 900, x: 0, v: 40 }, t + 6000); assert.equal(hit('rocket', ['b'], t + 6000), false); // too far away
  apply(r, 'b', { t: 'out', race: 1 }, t + 7000); assert.equal(hit('ram', ['b'], t + 7000), false);
});

test('a takedown counts for the one who hit last, not for whoever is named', () => {
  const [r, t] = onRoad(); apply(r, 'a', { t: 'hit', race: 1, k: 'gun', to: ['b'] }, t);
  apply(r, 'b', { t: 'wreck', race: 1, by: 'a' }, t + 100); assert.equal(apply(r, 'b', { t: 'wreck', race: 1, by: 'a' }, t + 200), false);
  apply(r, 'a', { t: 'wreck', race: 1, by: 'b' }, t + 300); // b never touched a
  const m = Object.fromEntries(view(r, t + 400).members.map(m => [m.id, [m.kos, m.lost]])); assert.deepEqual(m, { a: [1, 1], b: [0, 1] });
});

test('a mine lies on the road until somebody else drives over it', () => {
  const [r, t] = onRoad(); assert.equal(apply(r, 'a', { t: 'mine', race: 1, d: 396, x: 1 }, t), true); const [m] = view(r, t).mines;
  assert.equal(apply(r, 'a', { t: 'boom', race: 1, id: m.id }, t + 100), false); assert.equal(apply(r, 'b', { t: 'boom', race: 1, id: m.id }, t + 200), true); assert.equal(view(r, t + 200).mines.length, 0);
  apply(r, 'b', { t: 'wreck', race: 1, by: 'a' }, t + 300); assert.equal(view(r, t + 300).members.find(m => m.id === 'a').kos, 1);
});

test('without weapons only the cars themselves can touch', () => {
  const [r, t] = onRoad('race'); assert.equal(apply(r, 'a', { t: 'hit', race: 1, k: 'rocket', to: ['b'] }, t), false); assert.equal(apply(r, 'a', { t: 'mine', race: 1, d: 400, x: 0 }, t), false); assert.equal(apply(r, 'a', { t: 'hit', race: 1, k: 'ram', to: ['b'], x: 9 }, t), true); assert.equal(r.acts[0].x, 1);
  assert.throws(() => apply(r, 'b', { t: 'mode', mode: 'ko' }, t), { message: 'not_host' }); assert.equal(apply(r, 'a', { t: 'mode', mode: 'ko' }, t), false);
});

test('a takedown battle ends on time, and most takedowns win', () => {
  const [r, t] = onRoad('ko'), go = r.startAt; apply(r, 'b', { t: 'hit', race: 1, k: 'gun', to: ['a'] }, t); apply(r, 'a', { t: 'wreck', race: 1, by: 'b' }, t + 50);
  for (let s = 15000; s < KO_TIME; s += 5000) for (const id of ['a', 'b']) apply(r, id, { t: 'pos', race: 1, d: s / 1000 * (id === 'a' ? 50 : 40), x: 0, v: 40 }, go + s);
  assert.ok(r.members.a.d > GOAL); assert.equal(r.members.a.end, 0); assert.ok(running(r, go + KO_TIME - 1));
  for (const id of ['a', 'b']) apply(r, id, { t: 'pos', race: 1, d: 6000, x: 0, v: 40 }, go + KO_TIME + 50);
  const v = view(r, go + KO_TIME + 60); assert.equal(v.on, false); assert.deepEqual(standings(v.members, undefined, undefined, v.played).map(m => m.id), ['b', 'a']);
  apply(r, 'a', { t: 'mode', mode: 'race' }, go + KO_TIME + 100); assert.equal(view(r, go + KO_TIME + 100).played, 'ko'); // the result stays as it was played
});

test('two servers agree on attacks, mines and takedowns', () => {
  const [a, t] = onRoad(), b = structuredClone(a); apply(a, 'a', { t: 'mine', race: 1, d: 396, x: 1 }, t); apply(a, 'a', { t: 'hit', race: 1, k: 'gun', to: ['b'] }, t); merge(b, structuredClone(a));
  apply(b, 'b', { t: 'wreck', race: 1, by: 'a' }, t + 500); apply(b, 'b', { t: 'boom', race: 1, id: b.mines[0].id }, t + 600);
  merge(a, structuredClone(b)); merge(a, structuredClone(b)); merge(b, structuredClone(a)); assert.deepEqual(view(a, t + 700), view(b, t + 700)); assert.equal(a.kos.length, 1); assert.equal(view(a, t + 700).mines.length, 0); assert.equal(view(a, t + 700).members.find(m => m.id === 'a').kos, 1);
});

test('a host who goes off to send the invite is the host again on coming back', () => {
  const r = newRoom('ABCDE', null); join(r, 'a', me('Dana'), T); let now = T;
  for (; now < T + 5 * 60e3; now += 1500) tidy(r, now); // nobody is connected
  join(r, 'b', me('Ben'), now); assert.equal(hostOf(r, now), 'b'); // the friend can go on alone
  for (const end = now + 5 * 60e3; now < end; now += 1500) { apply(r, 'b', { t: 'hi' }, now); tidy(r, now); }
  assert.equal(view(r, now).members.length, 1); join(r, 'a', me('Dana'), now); assert.equal(hostOf(r, now), 'a');
  assert.equal(apply(r, 'a', { t: 'start' }, now), true); assert.equal(r.race, 1);
});

test('after half an hour the place is gone, and on purpose at once', () => {
  const r = pair(), late = T + 31 * 60e3; apply(r, 'b', { t: 'hi' }, late); tidy(r, late); assert.deepEqual(Object.keys(r.members), ['b']);
  join(r, 'a', me('Dana'), late); assert.equal(hostOf(r, late + 1), 'b');
  const q = pair(); apply(q, 'a', { t: 'bye' }, T + 20); tidy(q, T + 30); join(q, 'a', me('Dana'), T + 40); assert.equal(hostOf(q, T + 50), 'b');
});

test('a room does not fill up with people who are gone', () => {
  const r = newRoom('ABCDE', null); for (let i = 0; i < 100; i++) { const t = T + i * 10e3; join(r, 'p' + i, me('P' + i), t); tidy(r, t); }
  assert.ok(Object.keys(r.members).length <= 3 * MAX); assert.ok(r.members.p99);
});

test('among friends everybody has the same lives, alone the upgrades count', () => {
  for (const armor of [0, 1, 2, 3, 4]) for (const car of [-1, 0, 2]) { assert.equal(livesFor(true, armor, car), LIVES); assert.equal(livesFor(undefined, armor, car), 3 + armor + car); }
  assert.ok(LIVES > 2); // one shell takes two
});

test('slow motion does not hold up your own car against friends', () => {
  const drive = (slow, friends) => { let d = 0; for (let i = 0; i < 600; i++) d += 45 * clocks(1 / 60, slow, friends).own; return Math.round(d); };
  assert.equal(drive(true, true), drive(false, true)); assert.equal(drive(false, true), 450); assert.equal(drive(true, false), 189); // alone it stays as it was
  assert.ok(clocks(1 / 60, true, true).dt < 1 / 60); // what comes at you still slows down
});

test('coming back from another app opens the connection again at once', () => {
  const socks = [], listeners = {}, old = {}, tab = {}; let time = T, f;
  class Sock { constructor() { this.readyState = 0; this.out = []; socks.push(this); } send(m) { this.out.push(JSON.parse(m)); } close() { this.readyState = 3; this.onclose?.({ code: 1000 }); } says(m) { this.onmessage({ data: JSON.stringify(m) }); } live() { this.readyState = 1; this.onopen(); this.says({ t: 'you', id: 'a', code: 'ABCDE' }); } }
  const fake = { WebSocket: Sock, sessionStorage: { getItem: k => tab[k] ?? null, setItem: (k, v) => { tab[k] = v; } }, location: { origin: 'https://game.test' }, document: { hidden: false, addEventListener: (k, f) => { listeners[k] = f; } } };
  for (const k in fake) { old[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: fake[k], configurable: true, writable: true }); }
  const now = Date.now; Date.now = () => time;
  try {
    f = makeFriends({ onRoom() {}, onNo() {}, onLink() {} }); const look = (hidden, later) => { time += later; fake.document.hidden = hidden; listeners.visibilitychange(); };
    look(false, 0); assert.equal(socks.length, 0); // not in a room
    f.enter('', me('Dana'), null); socks[0].live(); look(true, 0); look(false, 1000); assert.equal(socks.length, 1); // only a glance away
    look(true, 0); look(false, 120e3); assert.equal(socks.length, 2); assert.equal(socks[0].readyState, 3); // silent for two minutes
    socks[1].live(); assert.equal(socks[1].out[0].code, 'ABCDE'); assert.equal(socks[1].out[0].key, socks[0].out[0].key); // the same player, in the same room
    f.leave(); look(true, 0); look(false, 120e3); assert.equal(socks.length, 2);
  } finally { f?.leave(); Date.now = now; for (const k in old) old[k] ? Object.defineProperty(globalThis, k, old[k]) : delete globalThis[k]; }
});
