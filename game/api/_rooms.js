// Races between friends: the rules of one room, kept apart from sockets and storage so they can be tested.
// Two friends can be connected to two server instances. Each instance keeps its own copy of the room and the copies
// are merged about once a second, so every rule here has to give the same answer on both sides.
import { createHash, randomInt } from 'node:crypto';

export const GOAL = 3000, MAX = 8, COUNTDOWN = 6000;
const LIMIT = 6 * 60e3, GONE = 9000, FORGET = 60e3, MAX_SPEED = 93, LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export class No extends Error {}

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
export const newRoom = (code, place) => ({ code, rev: 1, place: cleanPlace(place), race: 0, seed: 1, startAt: 0, bet: null, betRev: 0, stake: null, members: {} });
const here = (m, now) => !m.left && now - m.seen < GONE;
const present = (room, now) => Object.values(room.members).filter(m => here(m, now));
/** The host is whoever has been here longest, so the room goes on when somebody leaves. */
export const hostOf = (room, now) => present(room, now).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1))[0]?.id;
const racing = (room, m) => m.race === room.race && !m.end && !m.out;
/** A race is on until everyone who is still connected has finished or given up. */
export const running = (room, now) => room.race > 0 && now < room.startAt + LIMIT && (now < room.startAt || present(room, now).some(m => racing(room, m)));

export function join(room, id, msg, now) {
  const old = room.members[id];
  if (!old && present(room, now).length >= MAX) throw new No('room_full');
  const m = room.members[id] = old || { id, joined: now, race: -1, d: 0, x: 0, v: 0, end: 0, out: false };
  if (old && !here(old, now) && now - old.seen > FORGET) m.joined = now;
  m.left = false; about(m, msg); m.seen = now; return m;
}
const about = (m, msg) => { m.name = text(msg.name, 16) || 'Player'; m.car = text(msg.car, 12); m.paint = num(msg.paint | 0, 0, 20); };

/** Applies one message; returns true when everybody should hear about it at once. */
export function apply(room, id, msg, now) {
  const m = room.members[id]; if (!m) throw new No('no_room'); m.seen = now; m.left = false;
  switch (msg.t) {
    case 'pos': {
      if (msg.race !== room.race || !room.race || now < room.startAt || m.end || m.out) return false;
      if (m.race !== room.race) Object.assign(m, { race: room.race, d: 0 });
      m.d = Math.max(m.d, num(msg.d, 0, Math.min(GOAL, (now - room.startAt) / 1000 * MAX_SPEED + 30)));
      m.x = num(msg.x, -6, 6); m.v = num(msg.v, 0, MAX_SPEED);
      if (m.d >= GOAL) { m.end = now - room.startAt; m.v = 0; return true; }
      return false;
    }
    case 'me': about(m, msg); return true;
    case 'busy': m.busy = !!msg.busy; return true;
    case 'out': if (msg.race !== room.race || !racing(room, m)) return false; m.out = true; m.v = 0; return true;
    case 'bye': m.left = true; return true;
    case 'place': if (hostOf(room, now) !== id) throw new No('not_host'); if (running(room, now)) return false; room.place = cleanPlace(msg.place); room.rev++; return true;
    // Anyone may suggest a bet; a new one has to be accepted again. It holds for those who were in when the race began.
    case 'bet': if (running(room, now)) return false; room.bet = cleanBet(msg.bet); room.betRev++; m.deal = room.bet ? room.betRev : 0; return true;
    case 'deal': if (running(room, now) || !room.bet || msg.rev !== room.betRev) return false; m.deal = msg.yes ? room.betRev : 0; return true;
    case 'start': {
      if (hostOf(room, now) !== id) throw new No('not_host'); if (running(room, now)) return false;
      const all = present(room, now); if (all.length < 2) throw new No('alone');
      Object.assign(room, { race: room.race + 1, seed: randomInt(1, 2 ** 31), startAt: now + COUNTDOWN, rev: room.rev + 1 });
      const inBet = all.filter(p => room.bet && p.deal === room.betRev).map(p => p.id); room.stake = inBet.length > 1 ? { ...room.bet, ids: inBet } : null;
      for (const p of all) Object.assign(p, { race: room.race, d: 0, x: 0, v: 0, end: 0, out: false });
      return true;
    }
    default: return false; // 'hi' only says that the player is still here
  }
}

/** Takes in what another instance knows. Newer facts win; a finish or a give-up in the same race is never undone. */
export function merge(room, other) {
  if (!other) return room;
  if (other.rev > room.rev || other.rev === room.rev && other.seed > room.seed) for (const k of ['rev', 'place', 'race', 'seed', 'startAt', 'stake']) room[k] = other[k];
  if (other.betRev > room.betRev || other.betRev === room.betRev && JSON.stringify(other.bet) > JSON.stringify(room.bet)) { room.bet = other.bet; room.betRev = other.betRev; }
  for (const o of Object.values(other.members)) {
    const m = room.members[o.id]; if (!m) { room.members[o.id] = { ...o }; continue; }
    const [a, b] = o.seen > m.seen ? [o, m] : [m, o], both = a.race === b.race;
    room.members[o.id] = { ...a, joined: Math.min(a.joined, b.joined), end: both ? a.end || b.end : a.end, out: both ? a.out || b.out : a.out };
  }
  for (const m of Object.values(room.members)) if (m.race < room.race && room.startAt - m.seen < GONE && m.joined < room.startAt - COUNTDOWN) Object.assign(m, { race: room.race, d: 0, x: 0, v: 0, end: 0, out: false }); // was here when the race began
  return room;
}
export function tidy(room, now) { for (const m of Object.values(room.members)) if (now - m.seen > FORGET || m.left && !(room.race && m.race === room.race)) if (!running(room, now)) delete room.members[m.id]; return room; }

/** What the players get to see. */
export function view(room, now) {
  const members = Object.values(room.members).filter(m => here(m, now) || room.race > 0 && m.race === room.race && (m.end || running(room, now)));
  return { t: 'room', now, code: room.code, place: room.place, race: room.race, seed: room.seed, startAt: room.startAt, goal: GOAL, on: running(room, now), host: hostOf(room, now) ?? null, bet: room.bet, betRev: room.betRev, stake: room.stake,
    members: members.map(m => ({ id: m.id, name: m.name, car: m.car, paint: m.paint, here: here(m, now), busy: !!m.busy, deal: !!room.bet && m.deal === room.betRev, in: m.race === room.race && room.race > 0, d: Math.round(m.d * 10) / 10, x: Math.round(m.x * 100) / 100, v: Math.round(m.v * 10) / 10, end: m.end, out: m.out, at: m.seen })) };
}
