import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEARTS, clocks, heartsFor, makeFriends, payer, standings } from '../game/friends.js';
import { BIG, auto, pitTo, soundTo, GOAL, COUNTDOWN, KO_TIME, MAX, No, apply, cleanCode, cleanPlace, hostOf, join, merge, newCode, newRoom, running, sigsFor, tidy, view } from '../game/api/_rooms.js';

const T = 1e12, me = name => ({ name, car: 'coupe', paint: 2 });
function pair() { const r = newRoom('ABCDE', { lat: 32, lon: 34, cc: 'IL', street: 'Allenby', city: 'Tel Aviv' }); join(r, 'a', me('Dana'), T); join(r, 'b', me('Ben'), T + 10); return r; }

test('codes are easy to read out, and written ones are forgiven', () => {
  const c = newCode(); assert.match(c, /^[A-HJKMNP-Z2-9]{5}$/); assert.equal(cleanCode(` ${c.toLowerCase().slice(0, 2)}-${c.slice(2)} `), c); assert.equal(cleanCode('ABC'), ''); assert.equal(cleanCode('ABCD0'), '');
});

test('only the host starts, and not alone; anybody may pick the map between races', () => {
  const r = newRoom('ABCDE', null); join(r, 'a', me('Dana'), T);
  assert.throws(() => apply(r, 'a', { t: 'start' }, T), { message: 'alone' });
  join(r, 'b', me('Ben'), T + 10); assert.equal(hostOf(r, T + 20), 'a');
  assert.throws(() => apply(r, 'b', { t: 'start' }, T + 20), No);
  assert.equal(apply(r, 'b', { t: 'place', place: { lat: 0, lon: 3, street: '~air' } }, T + 20), true); assert.equal(r.place.street, '~air');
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

test('a race holds eight, and forgets who left', () => {
  const r = newRoom('ABCDE', null); for (let i = 0; i < MAX; i++) join(r, 'p' + i, me('P' + i), T + i);
  assert.throws(() => join(r, 'x', me('X'), T + 20), { message: 'room_full' });
  join(r, 'p3', me('Again'), T + 30); assert.equal(r.members.p3.name, 'Again');
  apply(r, 'p0', { t: 'bye' }, T + 40); tidy(r, T + 50); assert.equal(Object.keys(r.members).length, MAX - 1);
});

/* a race that has been on for some seconds, both cars side by side */
function onRoad(mode = 'fight') { const r = pair(); apply(r, 'a', { t: 'mode', mode }, T + 50); apply(r, 'a', { t: 'start' }, T + 100); const t = r.startAt + 10000; for (const id of ['a', 'b']) apply(r, id, { t: 'pos', race: 1, d: 400, x: 0, v: 40, hp: 3, max: 4 }, t); return [r, t]; }

test('an attack reaches the other one, once, and only when it was possible', () => {
  const [r, t] = onRoad(), hit = (k, to, now, id = 'a') => apply(r, id, { t: 'hit', race: 1, k, to }, now);
  assert.equal(hit('shell', ['b'], t), true); assert.equal(hit('shell', ['b'], t + 1000), false); assert.equal(hit('shell', ['b'], t + 4100), true); // reloading
  for (const [k, to] of [['bomb', ['b']], ['toString', ['b']], ['gun', 'b'], ['gun', ['a']], ['gun', ['zz', '__proto__', 7, null]]]) assert.equal(hit(k, to, t + 5000), false, k);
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

test('above the clouds everybody sees how high a plane and a mine are', () => {
  const [r, t] = onRoad(), h = id => view(r, t).members.find(m => m.id === id).h; assert.equal(h('a'), 0);
  apply(r, 'a', { t: 'pos', race: 1, d: 401, x: 1, v: 50, h: 3.456 }, t); assert.equal(h('a'), 3.46); apply(r, 'a', { t: 'pos', race: 1, d: 402, x: 1, v: 50, h: 99 }, t); assert.equal(h('a'), 6);
  assert.equal(apply(r, 'a', { t: 'mine', race: 1, d: 396, x: 1, h: 2 }, t), true); assert.equal(view(r, t).mines[0].h, 2);
  assert.equal(apply(r, 'a', { t: 'hit', race: 1, k: 'plasma', to: ['b'] }, t), true);
});

test('two maps picked at once on two servers end up as one', () => {
  const a = pair(), b = structuredClone(a); apply(a, 'a', { t: 'place', place: { lat: 0, lon: 3, street: '~air' } }, T + 20); apply(b, 'b', { t: 'place', place: { lat: 0, lon: 4, street: '~ice' } }, T + 20);
  const a0 = structuredClone(a); merge(a, structuredClone(b)); merge(b, a0); assert.deepEqual(a.place, b.place);
  apply(a, 'a', { t: 'start' }, T + 30); assert.equal(apply(a, 'b', { t: 'place', place: null }, T + 40), false);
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
  for (const alone of [2, 3, 9]) { assert.equal(heartsFor(true, alone), HEARTS); assert.equal(heartsFor(undefined, alone), alone); }
  assert.ok(HEARTS > 2); // one shell takes two
});

test('slow motion does not hold up your own car against friends', () => {
  const drive = (rate, friends) => { let d = 0; for (let i = 0; i < 600; i++) d += 45 * clocks(1 / 60, rate, friends).own; return Math.round(d); };
  assert.equal(drive(.42, true), drive(1, true)); assert.equal(drive(1, true), 450); assert.equal(drive(.42, false), 189); // alone it stays as it was
  assert.ok(clocks(1 / 60, .42, true).dt < 1 / 60); // what comes at you still slows down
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

test('in an open room, where strangers come and go, a place is gone after a minute', () => {
  const r = newRoom('ABCDE', null, 'land'); join(r, 'a', me('Dana'), T); join(r, 'b', me('Ben'), T + 10); r.startAt = 0; r.race = 0; const late = T + 61e3; join(r, 'a', me('Dana'), late); assert.equal(r.members.a.joined, late);
});

test('a sprint is over after 1 km, and has no weapons', () => {
  const [r, t] = onRoad('sprint'); assert.equal(view(r, t).goal, 1000); assert.equal(apply(r, 'a', { t: 'hit', race: 1, k: 'gun', to: ['b'] }, t), false);
  apply(r, 'a', { t: 'pos', race: 1, d: 1000, x: 0, v: 40 }, t + 15000); assert.equal(r.members.a.end, 25000);
});

test('coins and jumps are counted, but not faster than anybody could collect them', () => {
  for (const mode of ['coins', 'stunt']) {
    const [r, t] = onRoad(mode); assert.equal(view(r, t).until, r.startAt + 90e3);
    apply(r, 'a', { t: 'pos', race: 1, d: 410, x: 0, v: 40, pts: 55 }, t); apply(r, 'a', { t: 'pos', race: 1, d: 420, x: 0, v: 40, pts: 12 }, t); apply(r, 'b', { t: 'pos', race: 1, d: 410, x: 0, v: 40, pts: 1e9 }, t);
    const v = view(r, t).members; assert.equal(v.find(m => m.id === 'a').pts, 55); assert.ok(v.find(m => m.id === 'b').pts <= 290);
    apply(r, 'a', { t: 'pos', race: 1, d: 500, x: 0, v: 40 }, r.startAt + 90e3); apply(r, 'b', { t: 'pos', race: 1, d: 500, x: 0, v: 40 }, r.startAt + 90e3); assert.equal(r.members.a.end, 90e3); assert.deepEqual(standings(view(r, r.startAt + 90e3).members, undefined, undefined, mode).map(m => m.id), ['b', 'a']);
  }
});

test('in the last one standing, three wrecks and you are out; the one who is left wins', () => {
  const [r, t] = onRoad('last'); for (let i = 0; i < 3; i++) { assert.equal(running(r, t + i * 2000), true); apply(r, 'a', { t: 'wreck', race: 1, by: '' }, t + i * 2000); }
  assert.equal(running(r, t + 4001), false); assert.ok(r.members.a.end); assert.deepEqual(standings(view(r, t + 4001).members, undefined, undefined, 'last').map(m => m.id), ['b', 'a']);
});

test('voice greetings reach only the one they are for', () => {
  const r = pair(), sig = { t: 'sig', to: 'b', k: 'offer', for: 'kb', sdp: 'v=0' }; assert.equal(apply(r, 'a', sig, T + 60), false); // nobody is in the chat yet
  apply(r, 'a', { t: 'voice', on: 'ka' }, T + 60); apply(r, 'b', { t: 'voice', on: 'kb' }, T + 60); assert.equal(apply(r, 'a', sig, T + 70), true);
  assert.equal(sigsFor(r, 'b', T + 80).length, 1); assert.equal(sigsFor(r, 'a', T + 80).length, 0); assert.ok(!JSON.stringify(view(r, T + 80)).includes('v=0'));
  assert.equal(apply(r, 'a', { ...sig, sdp: 'x'.repeat(9001) }, T + 90), false); const other = structuredClone(r); merge(r, other); assert.equal(r.sigs.length, 1);
  tidy(r, T + 60000); assert.equal(r.sigs.length, 0); apply(r, 'a', { t: 'voice', on: '' }, T + 100); assert.equal(view(r, T + 110).members.find(m => m.id === 'a')?.voice, '');
});

/* one race of a series: speeds by player; 0 gives up */
function drive(r, speeds, t0) {
  apply(r, 'a', { t: 'start' }, t0); const go = r.startAt; let t = go;
  for (const [id, v] of Object.entries(speeds)) if (!v) apply(r, id, { t: 'out', race: r.race }, go + 1000);
  for (let s = 1000; s <= 90000 && running(r, t = go + s); s += 1000) for (const [id, v] of Object.entries(speeds)) if (v) apply(r, id, { t: 'pos', race: r.race, d: s / 1000 * v, x: 0, v }, t);
  return t;
}

test('a series is three races, points add up, and the final table settles the bet', () => {
  const r = pair(); join(r, 'c', me('Noa'), T + 20); assert.throws(() => apply(r, 'b', { t: 'series', on: true }, T + 30), No);
  apply(r, 'a', { t: 'series', on: true }, T + 30); apply(r, 'a', { t: 'bet', bet: { what: 'meal', who: 'last' } }, T + 31); apply(r, 'b', { t: 'deal', rev: r.betRev, yes: true }, T + 32);
  let t = drive(r, { a: 45, b: 41, c: 38 }, T + 100), v = view(r, t);
  assert.deepEqual([v.cup.n, v.cup.done, v.cup.rows.map(x => [x.id, x.sum])], [1, false, [['a', 10], ['b', 6], ['c', 4]]]); assert.equal(payer(v), null); // not decided yet
  assert.equal(apply(r, 'c', { t: 'bet', bet: { what: 'song' } }, t), false); assert.equal(apply(r, 'c', { t: 'deal', rev: r.betRev, yes: true }, t), false); // the bet stands for the whole series
  t = drive(r, { a: 0, b: 45, c: 41 }, t + 100); assert.deepEqual(view(r, t).cup.rows.map(x => [x.id, x.races]), [['b', [6, 10]], ['a', [10, 0]], ['c', [4, 6]]]);
  apply(r, 'a', { t: 'start' }, t + 100); assert.deepEqual([view(r, t + 200).cup.n, view(r, t + 200).cup.rows[0].sum], [3, 16]); // while driving: the points so far
  apply(r, 'a', { t: 'out', race: 3 }, t + 200); apply(r, 'b', { t: 'out', race: 3 }, t + 200); const go = r.startAt; for (let s = 1000; s <= 70000; s += 1000) for (const id of ['a', 'b']) apply(r, id, { t: 'hi' }, go + s), apply(r, 'c', { t: 'pos', race: 3, d: s / 1000 * 45, x: 0, v: 45 }, go + s);
  t = go + 70000; v = view(r, t); assert.equal(v.cup.done, true); assert.deepEqual(v.cup.rows.map(x => [x.name, x.sum]), [['Noa', 20], ['Ben', 16], ['Dana', 10]]);
  assert.equal(payer(v).name, 'Dana'); // Noa won, but was not in the bet
  const later = t + 100e3; for (const id of ['a', 'b']) apply(r, id, { t: 'hi' }, later); tidy(r, later); assert.deepEqual(view(r, later).cup.rows.map(x => x.sum), [20, 16, 10]); // the winner has gone, the table stays
  apply(r, 'a', { t: 'start' }, later + 10); assert.deepEqual([r.race, view(r, later + 20).cup.n, view(r, later + 20).cup.rows.every(x => !x.sum)], [4, 1, true]); // a new series
});

test('going back to one race ends the series and its bet, and two servers agree on the table', () => {
  const r = pair(); apply(r, 'a', { t: 'series', on: true }, T + 30); apply(r, 'a', { t: 'bet', bet: { what: 'meal' } }, T + 31); apply(r, 'b', { t: 'deal', rev: r.betRev, yes: true }, T + 32);
  let t = drive(r, { a: 45, b: 41 }, T + 100); const old = structuredClone(r); t = drive(r, { a: 41, b: 45 }, t + 100); merge(old, structuredClone(r)); assert.deepEqual(view(old, t).cup, view(r, t).cup); assert.deepEqual(old.cup.log, [{ a: 10, b: 6 }]);
  apply(r, 'a', { t: 'series', on: false }, t); assert.deepEqual([view(r, t).cup, r.stake], [null, null]); apply(r, 'a', { t: 'start' }, t + 10); assert.equal(r.cup, null);
});

test('the last one standing gets the points, also when the other one is gone', () => {
  const r = pair(); apply(r, 'a', { t: 'series', on: true }, T + 30); apply(r, 'a', { t: 'mode', mode: 'last' }, T + 31); apply(r, 'a', { t: 'start' }, T + 100); const go = r.startAt;
  for (const id of ['a', 'b']) apply(r, id, { t: 'pos', race: 1, d: 40, x: 0, v: 40 }, go + 2000); for (let i = 0; i < 2; i++) apply(r, 'a', { t: 'wreck', race: 1, by: '' }, go + 3000 + i * 2000);
  apply(r, 'a', { t: 'hi' }, go + 20000); assert.deepEqual(view(r, go + 20000).cup.rows.map(x => [x.id, x.sum]), [['a', 10], ['b', 0]]);
});

test('the room counts who won how many races and series, once each', () => {
  const r = pair(), sum = t => view(r, t).tally.map(x => [x.name, x.races, x.wins, x.sets]);
  assert.deepEqual(sum(T + 50), []); let t = drive(r, { a: 41, b: 45 }, T + 100); assert.deepEqual(sum(t), [['Ben', 1, 1, 0], ['Dana', 1, 0, 0]]);
  apply(r, 'a', { t: 'series', on: true }, t + 1); for (let i = 0; i < 3; i++) t = drive(r, { a: 45, b: 41 }, t + 100);
  assert.deepEqual(sum(t), [['Dana', 4, 3, 1], ['Ben', 4, 1, 0]]); apply(r, 'a', { t: 'series', on: false }, t + 1); apply(r, 'a', { t: 'series', on: true }, t + 2); assert.deepEqual(sum(t + 3), [['Dana', 4, 3, 1], ['Ben', 4, 1, 0]]);
  const other = pair(); merge(other, structuredClone(r)); assert.deepEqual(view(other, t + 3).tally, view(r, t + 3).tally);
  apply(r, 'b', { t: 'bye' }, t + 4); join(r, 'z', me('Ben'), t + 5); t = drive(r, { a: 41, z: 45 }, t + 100); assert.deepEqual(sum(t), [['Dana', 5, 3, 1], ['Ben', 5, 2, 0]]); // back in a new tab, same row
});

test('sound without a direct line goes only to friends who are in the call', () => {
  const r = pair(), s = btoa('abc'); assert.deepEqual(soundTo(r, 'a', { to: ['b'], s }), []); // nobody has joined the call
  apply(r, 'a', { t: 'voice', on: 'k1' }, T); assert.deepEqual(soundTo(r, 'a', { to: ['b'], s }), []); apply(r, 'b', { t: 'voice', on: 'k2' }, T);
  assert.deepEqual(soundTo(r, 'a', { to: ['b', 'b', 'a', 'x', '__proto__', 5], s }), ['b']); assert.deepEqual(soundTo(r, 'a', { to: ['b'], s: '' }), ['b']);
  for (const bad of ['<b>', 'A'.repeat(2401), 7]) assert.deepEqual(soundTo(r, 'a', { to: ['b'], s: bad }), []); assert.deepEqual(soundTo(r, 'x', { to: ['b'], s }), []);
});

test('a sound comes out of the packing as it went in', async () => {
  const { pack, unpack } = await import('../game/relay.js'); const f = Float32Array.from({ length: 1600 }, (_, i) => Math.sin(i / 9) * i / 1600), g = unpack(pack(f));
  assert.equal(pack(f).length <= 2400, true); assert.equal(g.length, 1600); assert.ok(f.every((v, i) => Math.abs(v - g[i]) < .03));
});

test('an arena starts with one player, others can come in later, and the takedowns decide', () => {
  const r = newRoom('ABCDE', null); join(r, 'a', me('Dana'), T); assert.throws(() => apply(r, 'a', { t: 'start' }, T + 1), No);
  apply(r, 'a', { t: 'mode', mode: 'pit' }, T + 2); apply(r, 'a', { t: 'start' }, T + 3); const go = r.startAt; join(r, 'b', me('Ben'), go + 5000);
  assert.equal(view(r, go + 5001).members.find(m => m.id === 'b').in, false); apply(r, 'b', { t: 'pos', race: 1, pts: 0 }, go + 5100); assert.equal(view(r, go + 5200).members.find(m => m.id === 'b').in, true);
  for (let s = 6; s < 180; s += 2) { apply(r, 'a', { t: 'pos', race: 1, pts: 3 }, go + s * 1000); apply(r, 'b', { t: 'pos', race: 1, pts: 5 }, go + s * 1000); }
  assert.equal(running(r, go + 179e3), true); for (const id of ['a', 'b']) apply(r, id, { t: 'pos', race: 1, pts: 5 - (id === 'a') * 2 }, go + 180e3); assert.equal(running(r, go + 180001), false);
  assert.deepEqual(standings(view(r, go + 180001).members, undefined, undefined, 'pit').map(m => [m.name, m.pts]), [['Ben', 5], ['Dana', 3]]);
});

test('what happens in an arena is passed on, but nobody speaks for others and only the host for the bots', () => {
  const r = pair(); apply(r, 'a', { t: 'mode', mode: 'pit' }, T + 20); apply(r, 'a', { t: 'start' }, T + 30); const t = r.startAt + 100, s = [['a', 1, 2], ['b', 1, 2], ['b0', 1, 2]], e = [['h', 'b', 5, 'gun', 'a', 0]];
  assert.deepEqual(pitTo(r, 'a', { race: 1, s, e }, t), { s: [s[0], s[2]], e, h: true }); assert.deepEqual(pitTo(r, 'b', { race: 1, s, e }, t).s, [s[1]]);
  for (const bad of [{ race: 2, s, e }, { race: 1, s: 'x', e }, { race: 1, s: [[{}]], e }, { race: 1, s, e: [['h', 'x'.repeat(41)]] }, { race: 1, s: Array(19).fill(['a']), e }]) assert.equal(pitTo(r, 'a', bad, t), null); assert.equal(pitTo(r, 'x', { race: 1, s, e }, t), null);
});

test('an open room runs by itself, on one server only, without calls or changes', () => {
  const r = newRoom('OPENS', null, 'sea'); join(r, 'a', me('Dana'), T); assert.equal(auto(r, ['b'], T + 10), false); assert.equal(auto(r, ['a'], T + 10), true); assert.deepEqual([r.race, r.played, view(r, T + 20).open], [1, 'pit', 'sea']); assert.equal(auto(r, ['a'], T + 20), false);
  for (const msg of [{ t: 'voice', on: 'k' }, { t: 'mode', mode: 'race' }, { t: 'place', place: null }, { t: 'start' }]) assert.equal(apply(r, 'a', msg, T + 30), false); assert.equal(r.members.a.voice, undefined);
  const end = r.startAt + 180e3; for (let t = T + 1000; t <= end; t += 2000) apply(r, 'a', { t: 'pos', race: 1, pts: 1 }, t); apply(r, 'a', { t: 'pos', race: 1, pts: 1 }, end); assert.equal(running(r, end + 1), false); assert.equal(auto(r, ['a'], end + 1000), false); apply(r, 'a', { t: 'hi' }, end + 9001); assert.equal(auto(r, ['a'], end + 9001), true); assert.equal(newRoom('XXXXX', null, 'moon').open, '');
});

/* a room for two teams, with n people in it */
function squad(n, task = 'flag') { const r = newRoom('TEAMS', null); join(r, 'p0', me('P0'), T); apply(r, 'p0', { t: 'mode', mode: 'pit' }, T); apply(r, 'p0', { t: 'task', task }, T); for (let i = 1; i < n; i++) join(r, 'p' + i, me('P' + i), T + i); return r; }
test('the host can play without bots', () => {
  const r = squad(2); assert.equal(view(r, T).bots, true); assert.throws(() => apply(r, 'p1', { t: 'bots', on: false }, T + 5), { message: 'not_host' });
  assert.equal(apply(r, 'p0', { t: 'bots', on: 'no' }, T + 5), false); apply(r, 'p0', { t: 'bots', on: false }, T + 5); assert.equal(view(r, T + 6).bots, false); assert.equal(view(newRoom('OPENS', null, 'tlv', 'flag', false), T).bots, false);
});
test('an arena has room for two teams of eight, a race for eight', () => {
  const r = squad(BIG), side = t => Object.values(r.members).filter(m => m.team === t).length; assert.deepEqual([side(0), side(1)], [8, 8]); assert.throws(() => join(r, 'late', me('Late'), T + 50), { message: 'room_full' });
  assert.equal(apply(r, 'p0', { t: 'team', team: 1 }, T + 60), false); // that team is full
  assert.throws(() => apply(r, 'p0', { t: 'mode', mode: 'race' }, T + 60), { message: 'many' }); assert.throws(() => apply(r, 'p1', { t: 'task', task: 'zone' }, T + 60), { message: 'not_host' }); assert.equal(apply(r, 'p0', { t: 'task', task: 'nonsense' }, T + 60), false);
  const s = pair(); assert.equal(view(s, T + 20).places, 8); for (const k of 'cdfghi') join(s, k, me(k), T); assert.throws(() => join(s, 'e', me('E'), T + 20), { message: 'room_full' });
});
test('everybody picks a team between rounds, and only the own team is heard', () => {
  const r = squad(4); for (const id of ['p0', 'p1', 'p2', 'p3']) apply(r, id, { t: 'voice', on: 'k' + id }, T + 10); const all = { to: ['p1', 'p2', 'p3'], s: 'AAAA' };
  assert.deepEqual(soundTo(r, 'p0', all), ['p2']); assert.equal(apply(r, 'p0', { t: 'sig', to: 'p1', k: 'offer', sdp: 'x', for: 'k' }, T + 20), false); assert.equal(apply(r, 'p0', { t: 'sig', to: 'p2', k: 'offer', sdp: 'x', for: 'k' }, T + 20), true);
  assert.equal(apply(r, 'p0', { t: 'team', team: 1 }, T + 30), true); assert.deepEqual(soundTo(r, 'p0', all), ['p1', 'p3']);
  apply(r, 'p0', { t: 'task', task: 'free' }, T + 40); assert.deepEqual(soundTo(r, 'p0', all), ['p1', 'p2', 'p3']); // no teams: everybody
  apply(r, 'p0', { t: 'task', task: 'flag' }, T + 40); apply(r, 'p0', { t: 'start' }, T + 50); assert.equal(apply(r, 'p0', { t: 'team', team: 0 }, T + 60), false);
});
test('the host says which team has won: the round is over for everybody, on both servers', () => {
  const r = squad(4), at = T + 50; apply(r, 'p0', { t: 'start' }, at); const b = structuredClone(r), t = r.startAt + 60e3; assert.equal(view(r, t).until, r.startAt + 300e3); for (const q of [r, b]) for (const id of ['p0', 'p1', 'p2', 'p3']) for (let k = r.startAt; k <= t; k += 5000) apply(q, id, { t: 'pos', race: 1, pts: 2 }, k);
  assert.equal(apply(r, 'p1', { t: 'won', race: 1, team: 1 }, t), false); assert.equal(apply(r, 'p0', { t: 'won', race: 1, team: 7 }, t), false); assert.equal(running(r, t), true); assert.equal(apply(r, 'p0', { t: 'won', race: 1, team: 1 }, t), true); assert.equal(running(r, t), false);
  const v = view(r, t); assert.equal(v.wonBy, 1); assert.equal(v.until, t); assert.deepEqual(v.tally.filter(x => x.wins).map(x => x.name).sort(), ['P1', 'P3']); assert.equal(running(merge(b, r), t), false); assert.equal(b.wonBy, 1);
  apply(r, 'p0', { t: 'start' }, t + 100); assert.equal(running(merge(b, r), t + 200), true); assert.equal(view(b, t + 200).wonBy, null);
});
test('an open room keeps its mission and lets people choose their side between rounds', () => {
  const r = newRoom('OPENS', null, 'tlv', 'zone'); join(r, 'a', me('A'), T); assert.equal(apply(r, 'a', { t: 'team', team: 1 }, T + 1), true); assert.equal(apply(r, 'a', { t: 'task', task: 'free' }, T + 1), false); auto(r, ['a'], T + 10); assert.deepEqual([r.ran, view(r, T + 11).places], ['zone', 16]);
});
