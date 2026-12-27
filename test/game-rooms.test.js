import { test } from 'node:test';
import assert from 'node:assert/strict';
import { payer } from '../game/friends.js';
import { GOAL, COUNTDOWN, MAX, No, apply, cleanCode, cleanPlace, hostOf, join, merge, newCode, newRoom, running, tidy, view } from '../game/api/_rooms.js';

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
