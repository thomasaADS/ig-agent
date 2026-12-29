// Races between friends: the rules of one room, kept apart from sockets and storage so they can be tested.
// Two friends can be connected to two server instances. Each instance keeps its own copy of the room and the copies
// are merged about once a second, so every rule here has to give the same answer on both sides.
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { standings } from '../friends.js';
import { KINDS, TASKS, timeOf } from '../pit.js';

export const GOAL = 3000, SPRINT = 1000, MAX = 8, BIG = 16, COUNTDOWN = 6000;
/* fight: first over the line, weapons on. ko: most takedowns before the time is up. race: no weapons. sprint: 1 km, no weapons, endless turbo.
   coins: most coins. stunt: most points for jumps, no weapons. last: three cars each, the last one driving wins.
   pit: an open arena with bots, most takedowns; what happens there is only passed on (see pitTo). */
export const MODES = ['fight', 'ko', 'race', 'sprint', 'coins', 'stunt', 'last', 'pit'], KO_TIME = 120e3, TIMES = { ko: KO_TIME, coins: 90e3, stunt: 90e3, last: 180e3, pit: 180e3 }, LIVES = 3;
/* a series: three races, points by place, nothing for whoever did not make it to the end */
export const SERIES = 3, POINTS = [10, 6, 4, 2];
const PEACE = ['race', 'sprint', 'stunt'];
/* reach: metres between the two cars, every: shortest time between two of the same kind, in ms */
const HITS = { gun: { reach: 70, every: 900 }, rocket: { reach: 160, every: 1000 }, shell: { reach: 130, every: 4000 }, shock: { reach: 50, every: 7000 }, flame: { reach: 35, every: 5000 }, laser: { reach: 150, every: 4500 }, swarm: { reach: 160, every: 6000 }, plasma: { reach: 150, every: 5000 }, minigun: { reach: 90, every: 4000 }, frost: { reach: 160, every: 5500 }, strike: { reach: 160, every: 7500 }, blast: { reach: 70, every: 9000 }, ram: { reach: 10, every: 500 } };
const SLACK = 70, MEMORY = 8000, FRESH = 3000, MINE_LIFE = 45e3, MINES = 6; // SLACK: how far two pictures of the same race can be apart
const SIGS = 25e3, LIMIT = 6 * 60e3, GONE = 9000, KEEP = 30 * 60e3, MAX_SPEED = 93, LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/* how long somebody's place is kept: long among friends, short in an open room, where strangers come and go */
const kept = room => room.open ? 60e3 : KEEP;
export class No extends Error {}

/* under this name all instances find a room in the shared cache */
export const roomKey = code => `race-room-${process.env.VERCEL_ENV || 'dev'}-${code}`;
export const newCode = () => Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
export const cleanCode = v => { const c = String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 5 && [...c].every(l => LETTERS.includes(l)) ? c : ''; };
export const memberId = key => { if (typeof key !== 'string' || !/^[0-9a-f-]{36}$/.test(key)) throw new No('bad_player'); return createHash('sha256').update('room' + key).digest('hex').slice(0, 12); };
const text = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, n).trim() : '';
const num = (v, lo, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
export function cleanPlace(p) {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 80 || Math.abs(p.lon) > 180) return null; // the coast
  return { lat: p.lat, lon: p.lon, cc: /^[A-Z]{2}$/.test(p.cc) ? p.cc : '', street: text(p.street, 80), city: text(p.city, 60) };
}

/** What friends race for. Only words: the game knows no money. who: the one that has to pay, last or first over the line. */
export const BETS = ['meal', 'coffee', 'ice', 'dishes', 'song', 'own'];
export function cleanBet(b) {
  if (!b || !BETS.includes(b.what)) return null; const own = b.what === 'own' ? text(b.own, 60) : '';
  return b.what === 'own' && !own ? null : { what: b.what, own, who: b.who === 'first' ? 'first' : 'last' };
}
/* open: a room for everybody, found by the kind of arena. It starts by itself, again and again. */
export const PITS = KINDS, BREAK = 9000;
/* a race has room for eight, an arena for two teams of eight */
export const placesIn = room => room.mode === 'pit' ? BIG : MAX;
const teams = room => room.mode === 'pit' && !!room.task && room.task !== 'free', length = room => room.played === 'pit' ? timeOf(room.ran || 'free') * 1000 : TIMES[room.played];
/* In a game of teams only your own team hears you. */
const hears = (room, a, b) => !teams(room) || a.team === b.team;
export const newRoom = (code, place, open = '', task = 'free', bots = true) => ({ code, bots: bots !== false, open: PITS.includes(open) ? open : '', task: TASKS.includes(task) ? task : 'free', ran: 'free', wonAt: 0, wonBy: -1, rev: 1, place: cleanPlace(place), race: 0, seed: 1, startAt: 0, bet: null, betRev: 0, stake: null, mode: open ? 'pit' : 'fight', played: open ? 'pit' : 'fight', series: false, cup: null, tally: {}, counted: 0, acts: [], mines: [], kos: [], sigs: [], members: {} });
const here = (m, now) => !m.left && now - m.seen < GONE;
const present = (room, now) => Object.values(room.members).filter(m => here(m, now));
/** The host is whoever has been here longest, so the room goes on when somebody leaves. Whoever only looked away, to send
    the invite for example, has their place kept for KEEP and is the host again on coming back. */
export const hostOf = (room, now) => present(room, now).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1))[0]?.id;
const racing = (room, m) => m.race === room.race && !m.end && !m.out;
/** A race is on until everyone who is still connected has finished or given up. */
export const running = (room, now) => room.race > 0 && !room.wonAt && now < room.startAt + (length(room) ? length(room) + 3000 : LIMIT) && (now < room.startAt || present(room, now).filter(m => racing(room, m)).length > (room.played === 'last' ? 1 : 0));

export function join(room, id, msg, now) {
  const old = room.members[id];
  const all = present(room, now).filter(m => m.id !== id); if ((!old || !here(old, now)) && all.length >= placesIn(room)) throw new No('room_full');
  const m = room.members[id] = old || { id, joined: now, race: -1, d: 0, x: 0, v: 0, end: 0, out: false };
  if (old && !here(old, now) && now - old.seen > kept(room)) m.joined = now;
  if (!old || !here(old, now)) { const n = [0, 1].map(t => all.filter(m => m.team === t).length); if (!old || n[m.team] >= BIG / 2) m.team = n[1] < n[0] ? 1 : 0; }
  m.left = false; about(m, msg); m.seen = now; return m;
}
const about = (m, msg) => { m.name = text(msg.name, 16) || 'Player'; m.car = text(msg.car, 12); m.weapon = text(msg.weapon, 12); m.paint = num(msg.paint | 0, 0, 20); };

const kosOf = (room, m) => ({ kos: room.kos.filter(k => k.by === m.id).length, lost: room.kos.filter(k => k.to === m.id).length });
/** Points of the race that has just been driven: { id: points }. */
function points(room) {
  if (room.played === 'pit' && room.ran !== 'free' && room.wonAt) return Object.fromEntries(Object.values(room.members).filter(m => m.race === room.race && !m.out).map(m => [m.id, room.wonBy < 0 ? POINTS[2] : m.team === room.wonBy ? POINTS[0] : 0]));
  const all = standings(Object.values(room.members).filter(m => m.race === room.race && m.end && !m.out).map(m => ({ ...m, in: true, pts: m.pts | 0, ...kosOf(room, m) })), undefined, undefined, room.played);
  return Object.fromEntries(all.map((m, i) => [m.id, POINTS[i] || 0]));
}
/* Everything played in this room, by name, so that whoever comes back in a new tab goes on in the same row. */
function tallyNow(room, now) {
  const all = structuredClone(room.tally || {}); if (!room.race || room.counted >= room.race || running(room, now)) return all;
  const drove = Object.values(room.members).filter(m => m.race === room.race), pts = points(room), cup = cupView(room, now), champ = cup?.done && cup.rows[0].sum ? cup.rows[0].name : null;
  const key = name => 'n:' + name.toLowerCase(), row = (name, paint) => { const r = all[key(name)] ??= { name, paint, races: 0, wins: 0, sets: 0 }; if (paint !== undefined) r.paint = paint; return r; };
  for (const m of drove) { const x = row(m.name, m.paint); x.races++; if (pts[m.id] === POINTS[0]) x.wins++; }
  if (champ) row(champ).sets++; return all;
}
const count = (room, now) => { room.tally = tallyNow(room, now); room.counted = room.race; };
const tallyView = (room, now) => Object.values(tallyNow(room, now)).sort((a, b) => b.wins - a.wins || b.sets - a.sets || a.races - b.races || (a.name < b.name ? -1 : 1)).slice(0, 8);
/* A series is open from its first start until the third race is over. */
const inCup = (room, now) => !!room.cup && (room.cup.log.length < SERIES - 1 || running(room, now));
/** The table of the series. The last race counts as soon as it is over. */
export function cupView(room, now) {
  if (!room.cup) return null; const over = !running(room, now), log = over ? [...room.cup.log, points(room)] : room.cup.log, names = { ...room.cup.names };
  for (const m of Object.values(room.members)) if (m.race === room.race) names[m.id] = { name: m.name, paint: m.paint };
  const rows = Object.entries(names).map(([id, who]) => ({ id, ...who, races: log.map(l => l[id] || 0), sum: log.reduce((s, l) => s + (l[id] || 0), 0) }));
  const wins = x => x.races.filter(p => p === POINTS[0]).length, latest = x => x.races.at(-1) || 0; // level on points: more wins, then the better last race
  rows.sort((a, b) => b.sum - a.sum || wins(b) - wins(a) || latest(b) - latest(a) || (a.id < b.id ? -1 : 1));
  return { n: room.cup.log.length + 1, of: SERIES, done: over && log.length >= SERIES, rows };
}

const goalOf = room => length(room) ? 1e6 : room.played === 'sprint' ? SPRINT : GOAL;
const live = (room, m, msg, now) => msg.race === room.race && now >= room.startAt && racing(room, m) && !(now >= room.startAt + (length(room) || Infinity));
const at = (m, now) => m.d + m.v * Math.min(2, (now - m.seen) / 1000);
const ready = (m, k, every, now) => { const l = m.last ??= {}; if (now - (l[k] || 0) < every) return false; l[k] = now; return true; };
const act = (room, k, from, to, now, x = 0) => { if (room.acts.length > 80) room.acts.shift(); room.acts.push({ id: randomUUID().slice(0, 8), race: room.race, k, from, to, x, at: now }); };

const done = room => { if (room.wonAt) for (const m of Object.values(room.members)) if (racing(room, m)) { m.end = Math.max(1, room.wonAt - room.startAt); m.v = 0; } };
function go(room, now) {
  const all = present(room, now); count(room, now); const goes = inCup(room, now); // the next race of a series: keep the points so far, and the bet
  if (goes) room.cup = { log: [...room.cup.log, points(room)], names: Object.fromEntries(cupView(room, now).rows.map(x => [x.id, { name: x.name, paint: x.paint }])) }; else room.cup = room.series ? { log: [], names: {} } : null;
  Object.assign(room, { race: room.race + 1, seed: randomInt(1, 2 ** 31), startAt: now + COUNTDOWN, rev: room.rev + 1, played: room.mode, ran: room.task || 'free', wonAt: 0, wonBy: -1, acts: [], mines: [], kos: [] });
  if (!goes) { const inBet = all.filter(p => room.bet && p.deal === room.betRev).map(p => p.id); room.stake = inBet.length > 1 ? { ...room.bet, ids: inBet } : null; }
  for (const p of all) Object.assign(p, { race: room.race, d: 0, x: 0, v: 0, end: 0, out: false, last: {}, hp: 0, fire: false, pts: 0 });
  return true;
}
/** An open room starts its next round by itself, on the server where the host is, so that two servers don't start one each. */
export function auto(room, ids, now) {
  if (!room.open || running(room, now) || !ids.includes(hostOf(room, now)) || room.race && now < (room.wonAt || room.startAt + length(room)) + BREAK) return false;
  return go(room, now);
}
/** Who works out the bots in an arena: the first who is really in it and heard from (somebody whose game is in the background is not). */
export function pitHost(room, now) {
  const all = present(room, now).filter(m => m.race === room.race && !m.out).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1)); return (all.find(m => now - (m.pitAt || 0) < 2500) || all[0])?.id || '';
}
/** What happens in an arena is only passed on: where the vehicles are and who shot whom. Bots may only be told about by the host. */
export function pitTo(room, id, msg, now) {
  const m = room.members[id]; if (!m || room.played !== 'pit' || !running(room, now) || msg.race !== room.race || m.out) return null;
  const host = pitHost(room, now) === id, may = who => who === id || host && /^(b\d{1,2}|c[01])$/.test(who), plain = v => v === null || typeof v === 'boolean' || Number.isFinite(v) || typeof v === 'string' && v.length <= 40, list = (v, n, k) => Array.isArray(v) && v.length <= n && v.every(x => Array.isArray(x) && x.length <= k && x.every(plain));
  if (!list(msg.s, BIG + 2, 20) || !list(msg.e, 60, 8)) return null; return { s: msg.s.filter(x => may(x[0])), e: msg.e, h: host };
}

/** Applies one message; returns true when everybody should hear about it at once. */
export function apply(room, id, msg, now) {
  const m = room.members[id]; if (!m) throw new No('no_room'); m.seen = now; m.left = false;
  if (room.played === 'last' && room.race && now > room.startAt) { const all = Object.values(room.members).filter(o => o.race === room.race), left = all.filter(o => racing(room, o) && now - Math.max(o.seen, room.startAt) < GONE * 1.5); if (all.length > 1 && left.length === 1) left[0].end = now - room.startAt; } // the survivor made it
  if (room.open && ['mode', 'task', 'bots', 'series', 'place', 'bet', 'deal', 'start', 'voice', 'sig'].includes(msg.t)) return false; // among strangers there is nothing to arrange, and no calls: a call would show them your network address
  switch (msg.t) {
    case 'pos': {
      if (msg.race !== room.race || !room.race || now < room.startAt || m.end || m.out) return false;
      if (m.race !== room.race) Object.assign(m, { race: room.race, d: 0, pts: 0 });
      m.d = Math.max(m.d, num(msg.d, 0, Math.min(goalOf(room), (now - room.startAt) / 1000 * MAX_SPEED + 30)));
      m.x = num(msg.x, -6, 6); m.v = num(msg.v, 0, MAX_SPEED); m.h = num(msg.h, 0, 6); // h: how high, above the clouds
      m.max = num(msg.max | 0, 1, 12); m.hp = num(msg.hp | 0, 0, m.max); m.fire = !!msg.fire;
      m.pts = Math.max(m.pts || 0, num(msg.pts | 0, 0, (now - room.startAt) / 1000 * 25 + 40) | 0);
      const time = length(room); if (time ? now >= room.startAt + time : m.d >= goalOf(room)) { m.end = time || now - room.startAt; m.v = 0; m.fire = false; return true; }
      return false;
    }
    // An attack is only passed on when it was possible. The one who is hit works out the damage: only they know their shield.
    case 'hit': {
      const kind = Object.hasOwn(HITS, msg.k) && HITS[msg.k]; if (!kind || !live(room, m, msg, now) || PEACE.includes(room.played) && msg.k !== 'ram' || !Array.isArray(msg.to)) return false;
      if (!ready(m, msg.k, kind.every, now)) return false; let any = false;
      for (const to of new Set(msg.to.slice(0, MAX))) {
        const o = typeof to === 'string' && Object.hasOwn(room.members, to) && room.members[to]; if (!o || o === m || !racing(room, o) || !here(o, now) || Math.abs(at(o, now) - at(m, now)) > kind.reach + SLACK) continue;
        act(room, msg.k, id, to, now, num(msg.x, -1, 1)); any = true;
      }
      return any;
    }
    case 'mine': {
      if (!live(room, m, msg, now) || PEACE.includes(room.played) || !ready(m, 'mine', 3000, now)) return false;
      const own = room.mines.filter(x => x.from === id && !x.gone); if (own.length >= MINES) own[0].gone = true;
      room.mines.push({ id: randomUUID().slice(0, 8), race: room.race, from: id, d: num(msg.d, m.d - 40, m.d + SLACK), x: num(msg.x, -6, 6), h: num(msg.h, 0, 6), at: now, gone: false }); return true;
    }
    case 'boom': {
      const x = live(room, m, msg, now) && room.mines.find(x => x.id === msg.id && !x.gone); if (!x || x.from === id || Math.abs(x.d - at(m, now)) > SLACK) return false;
      x.gone = true; act(room, 'mine', x.from, id, now); return true;
    }
    case 'wreck': { // told by the one who was wrecked; it counts for somebody who really hit them just before
      if (!live(room, m, msg, now) || !ready(m, 'wreck', 1500, now)) return false;
      const by = room.acts.some(a => a.to === id && a.from === msg.by && now - a.at < MEMORY) ? msg.by : '';
      room.kos.push({ id: randomUUID().slice(0, 8), race: room.race, by, to: id, at: now });
      if (room.played === 'last' && room.kos.filter(k => k.to === id).length >= LIVES) { m.end = Math.max(1, now - room.startAt); m.v = 0; m.fire = false; } return true;
    }
    case 'mode': if (hostOf(room, now) !== id) throw new No('not_host'); if (running(room, now) || !MODES.includes(msg.mode)) return false; if (msg.mode !== 'pit' && present(room, now).length > MAX) throw new No('many'); room.mode = msg.mode; room.rev++; return true;
    case 'task': if (hostOf(room, now) !== id) throw new No('not_host'); if (running(room, now) || !TASKS.includes(msg.task)) return false; room.task = msg.task; room.rev++; return true;
    // Everybody picks a team; nobody changes sides in the middle of a round.
    case 'bots': if (hostOf(room, now) !== id) throw new No('not_host'); if (running(room, now) || typeof msg.on !== 'boolean') return false; room.bots = msg.on; room.rev++; return true;
    case 'team': if (![0, 1].includes(msg.team) || msg.team === m.team || running(room, now) && racing(room, m) || present(room, now).filter(o => o.team === msg.team).length >= BIG / 2) return false; m.team = msg.team; return true;
    // The one who works out the bots tells which team has won: -1 is a draw.
    case 'won': if (msg.race !== room.race || !room.race || room.played !== 'pit' || room.ran === 'free' || room.wonAt || now < room.startAt + 5000 || now > room.startAt + length(room) + 3000 || pitHost(room, now) !== id || ![-1, 0, 1].includes(msg.team)) return false; room.wonAt = now; room.wonBy = msg.team; done(room); return true;
    // One race or a series. Going back to one race ends a series that is still open, and its bet.
    case 'series': if (hostOf(room, now) !== id) throw new No('not_host'); if (running(room, now)) return false; count(room, now); room.series = !!msg.on; if (!room.series && room.cup) { if (inCup(room, now)) room.stake = null; room.cup = null; } room.rev++; return true;
    case 'me': about(m, msg); return true;
    // Voice chat: the sound goes straight from player to player where their networks allow it (see soundTo for the rest).
    // The room only says who is in and hands over their greetings.
    case 'voice': m.voice = typeof msg.on === 'string' ? msg.on.replace(/[^a-z0-9]/g, '').slice(0, 12) : ''; return true;
    case 'sig': {
      const o = typeof msg.to === 'string' && Object.hasOwn(room.members, msg.to) && room.members[msg.to];
      if (!o || o === m || !m.voice || !o.voice || !hears(room, m, o) || !['offer', 'answer'].includes(msg.k) || typeof msg.sdp !== 'string' || msg.sdp.length > 9000 || room.sigs.filter(s => s.from === id && now - s.at < SIGS).length >= 24) return false;
      room.sigs.push({ id: randomUUID().slice(0, 8), from: id, to: o.id, k: msg.k, key: m.voice, for: text(msg.for, 12), sdp: msg.sdp, at: now }); return true;
    }
    case 'busy': m.busy = !!msg.busy; return true;
    case 'out': if (msg.race !== room.race || !racing(room, m)) return false; m.out = true; m.v = 0; return true;
    case 'bye': m.left = true; m.voice = ''; return true;
    // Anyone in the room may pick where to race, as long as nobody is racing.
    case 'place': if (running(room, now)) return false; room.place = cleanPlace(msg.place); room.rev++; return true;
    // Anyone may suggest a bet; a new one has to be accepted again. It holds for those who were in when the race began.
    case 'bet': if (running(room, now) || inCup(room, now)) return false; room.bet = cleanBet(msg.bet); room.betRev++; m.deal = room.bet ? room.betRev : 0; return true;
    case 'deal': if (running(room, now) || inCup(room, now) || !room.bet || msg.rev !== room.betRev) return false; m.deal = msg.yes ? room.betRev : 0; return true;
    case 'start': {
      if (hostOf(room, now) !== id) throw new No('not_host'); if (running(room, now)) return false;
      const all = present(room, now); if (all.length < 2 && room.mode !== 'pit') throw new No('alone');
      return go(room, now);
    }
    default: return false; // 'hi' only says that the player is still here
  }
}

/** Takes in what another instance knows. Newer facts win; a finish or a give-up in the same race is never undone. */
export function merge(room, other) {
  if (!other) return room;
  const rank = r => [r.rev, r.race, r.seed], [mine, theirs] = [rank(room), rank(other)], i = mine.findIndex((v, k) => v !== theirs[k]);
  if (i < 0 ? JSON.stringify(other.place) > JSON.stringify(room.place) : theirs[i] > mine[i]) for (const k of ['rev', 'place', 'race', 'seed', 'startAt', 'stake', 'mode', 'task', 'played', 'ran', 'wonAt', 'wonBy', 'series', 'cup', 'tally', 'counted']) room[k] = other[k];
  if (other.race === room.race && other.wonAt && (!room.wonAt || other.wonAt < room.wonAt)) { room.wonAt = other.wonAt; room.wonBy = other.wonBy; }
  if (other.betRev > room.betRev || other.betRev === room.betRev && JSON.stringify(other.bet) > JSON.stringify(room.bet)) { room.bet = other.bet; room.betRev = other.betRev; }
  for (const o of Object.values(other.members)) {
    const m = room.members[o.id]; if (!m) { room.members[o.id] = { ...o }; continue; }
    const [a, b] = o.seen > m.seen ? [o, m] : [m, o], both = a.race === b.race;
    room.members[o.id] = { ...a, joined: Math.min(a.joined, b.joined), end: both ? a.end || b.end : a.end, out: both ? a.out || b.out : a.out };
  }
  for (const k of ['acts', 'mines', 'kos']) { // things that happened: everybody's together, once each
    const all = new Map(room[k].map(e => [e.id, e])); for (const e of other[k] || []) { const own = all.get(e.id); if (!own) all.set(e.id, { ...e }); else if (e.gone) own.gone = true; }
    room[k] = [...all.values()].filter(e => e.race === room.race).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  }
  room.sigs = [...new Map([...room.sigs, ...other.sigs || []].map(s => [s.id, s])).values()].sort((a, b) => a.at - b.at);
  for (const m of Object.values(room.members)) if (m.race < room.race && room.startAt - m.seen < GONE && m.joined < room.startAt - COUNTDOWN) Object.assign(m, { race: room.race, d: 0, x: 0, v: 0, end: 0, out: false, last: {}, hp: 0, fire: false, pts: 0 }); // was here when the race began
  done(room);
  return room;
}
export function tidy(room, now) {
  room.acts = room.acts.filter(a => now - a.at < MEMORY); room.mines = room.mines.filter(x => now - x.at < MINE_LIFE); room.sigs = room.sigs.filter(s => now - s.at < SIGS);
  for (const m of Object.values(room.members)) if (room.race && m.race === room.race) continue; else if (now - m.seen > kept(room) || m.left) if (!running(room, now)) delete room.members[m.id];
  if (!running(room, now)) { const away = Object.values(room.members).filter(m => !here(m, now) && !(room.race && m.race === room.race)).sort((a, b) => b.seen - a.seen); for (const m of away.slice(2 * MAX)) delete room.members[m.id]; } // the room stays small
  return room;
}

/** What the players get to see. */
export function view(room, now) {
  const members = Object.values(room.members).filter(m => here(m, now) || room.race > 0 && m.race === room.race && (m.end || running(room, now)));
  return { t: 'room', now, code: room.code, place: room.place, open: room.open || '', race: room.race, seed: room.seed, startAt: room.startAt, goal: goalOf(room), mode: room.mode, played: room.played, until: room.wonAt || (length(room) ? room.startAt + length(room) : 0), task: room.task || 'free', bots: room.bots !== false, ran: room.ran || 'free', wonBy: room.wonAt ? room.wonBy : null, places: placesIn(room), on: running(room, now), pitHost: room.played === 'pit' ? pitHost(room, now) : '', host: hostOf(room, now) ?? null, bet: room.bet, betRev: room.betRev, stake: room.stake, series: !!room.series, cup: cupView(room, now), tally: tallyView(room, now),
    acts: room.acts.filter(a => now - a.at < FRESH), mines: room.mines.filter(x => !x.gone && now - x.at < MINE_LIFE).map(x => ({ id: x.id, from: x.from, d: x.d, x: x.x, h: x.h || 0 })), kos: room.kos,
    members: members.map(m => ({ id: m.id, name: m.name, team: m.team | 0, car: m.car, paint: m.paint, weapon: m.weapon || '', voice: m.voice || '', pts: m.pts | 0, hp: m.hp | 0, max: m.max || 1, fire: !!m.fire, ...kosOf(room, m), here: here(m, now), busy: !!m.busy, deal: !!room.bet && m.deal === room.betRev, in: m.race === room.race && room.race > 0, d: Math.round(m.d * 10) / 10, x: Math.round(m.x * 100) / 100, h: Math.round((m.h || 0) * 100) / 100, v: Math.round(m.v * 10) / 10, end: m.end, out: m.out, at: m.seen })) };
}
/** Sound of somebody without a direct line, for the players named in it: never stored in the room, only passed on. */
export function soundTo(room, id, msg) {
  const m = room.members[id]; if (!m?.voice || !Array.isArray(msg.to) || typeof msg.s !== 'string' || msg.s.length > 2400 || !/^[A-Za-z0-9+/]*={0,2}$/.test(msg.s)) return [];
  return [...new Set(msg.to.slice(0, BIG))].filter(to => typeof to === 'string' && to !== id && Object.hasOwn(room.members, to) && room.members[to].voice && hears(room, m, room.members[to]));
}
/** The greetings of the voice chat hold network addresses, so only the one they are for gets them. */
export const sigsFor = (room, id, now) => room.sigs.filter(s => s.to === id && now - s.at < SIGS);
