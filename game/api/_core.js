// Leaderboard rules, kept apart from storage so they can be tested without a network.
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export const MAX_ROWS = 500;
const MAX_SPEED = 93; // fastest the car can go, in metres per second, with turbo held
const MAX_RUN_MS = 3 * 60 * 60 * 1000;

export class Refused extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export const cleanName = v => typeof v === 'string' ? v.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16).trim() : '';
export const playerId = key => {
  if (typeof key !== 'string' || !/^[0-9a-f-]{36}$/.test(key)) throw new Refused(400, 'bad_player');
  return createHash('sha256').update(key).digest('hex').slice(0, 20); // the key itself is never stored or shown
};

const mac = (secret, body) => createHmac('sha256', secret).update(body).digest('base64url');
export function sign(secret, data) {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return body + '.' + mac(secret, body);
}
export function open(secret, token, kind) {
  const [body, sig] = typeof token === 'string' && token.length < 1000 ? token.split('.') : [];
  const want = Buffer.from(mac(secret, body ?? ''));
  const got = Buffer.from(sig ?? '');
  if (!body || got.length !== want.length || !timingSafeEqual(got, want)) throw new Refused(400, 'bad_token');
  const data = JSON.parse(Buffer.from(body, 'base64url'));
  if (data.kind !== kind) throw new Refused(400, 'bad_token');
  return data;
}

const whole = v => Number.isSafeInteger(v) && v >= 0;
export function checkRun(start, run, now) {
  const ms = now - start.at;
  const { dist, kills, stage } = run ?? {};
  if (!whole(dist) || !whole(kills) || !whole(stage) || dist < 1 || stage < 1) throw new Refused(400, 'bad_run');
  if (ms < 0 || ms > MAX_RUN_MS) throw new Refused(400, 'run_expired');
  if (dist > (ms / 1000) * MAX_SPEED + 60) throw new Refused(422, 'too_fast');
  // Every stage takes 11 places and a helicopter; both cost road.
  if ((stage - 1) * 300 > dist || kills > dist / 5 + 20) throw new Refused(422, 'not_possible');
  return { dist, kills, stage };
}

/** Returns the new rows, or null when nothing changes. */
export function place(rows, id, name, run, now) {
  const old = rows.find(r => r.id === id);
  if (!old && !run) return null;
  const better = run && !(old?.dist >= run.dist);
  if (old && !better && old.name === name) return null;
  const row = better ? { id, name, ...run, at: new Date(now).toISOString() } : { ...old, name };
  return [...rows.filter(r => r.id !== id), row].sort((a, b) => b.dist - a.dist).slice(0, MAX_ROWS);
}

/* The daily challenge: one track, one road and one table for everybody, from midnight to midnight UTC. */
const DAY = 864e5, ROTA = ['air', 'coast', 'lava', 'sea', 'space', 'jungle', 'dirt', 'neon', 'ice', 'canyon', 'fleet', 'thunder', 'skyline'];
export const dayOf = now => new Date(now).toISOString().slice(0, 10);
export function daily(now) {
  const day = dayOf(now), n = Math.floor(now / DAY);
  return { day, track: ROTA[n % ROTA.length], seed: createHash('sha256').update('sunset ' + day).digest().readUInt32BE(0) >>> 1, left: (n + 1) * DAY - now, before: dayOf(now - DAY) };
}

/** store: { secret(), read(day) -> {rows, tag}, write(rows, tag, day) -> true, or false when someone else wrote first }
    day is the table of one daily challenge; without it, the table of all time */
export async function handle(store, body, now = Date.now()) {
  if (body?.action === 'start') {
    if (body.daily && body.daily !== dayOf(now)) throw new Refused(409, 'day_over');
    return { token: sign(await store.secret(), { kind: 'start', at: now, n: randomUUID(), ...(body.daily ? { day: body.daily } : {}) }) };
  }
  const id = playerId(body?.key), name = cleanName(body?.name), secret = await store.secret();
  let run = null, receipt, day;
  if (body.action === 'finish') {
    const start = open(secret, body.token, 'start'); day = start.day; // a race counts for the day it began
    run = checkRun(start, body.run, now);
    receipt = sign(secret, { kind: 'receipt', id, run, ...(day ? { day } : {}) });
  } else if (body.action === 'name') {
    if (body.receipt) { const r = open(secret, body.receipt, 'receipt'); if (r.id !== id) throw new Refused(400, 'bad_token'); run = r.run; day = r.day; }
    if (!name) throw new Refused(400, 'no_name');
  } else throw new Refused(400, 'bad_action');
  if (!name) return { id, receipt, day };
  for (let i = 0; i < 8; i++) {
    const { rows, tag } = await store.read(day), next = place(rows, id, name, run, now);
    if (!next || await store.write(next, tag, day)) return { id, receipt, day, rows: next ?? rows };
    await new Promise(r => setTimeout(r, 40 + Math.random() * 120 * (i + 1)));
  }
  throw new Refused(503, 'busy');
}
export const shown = rows => rows.map(({ id, name, dist, stage }) => ({ id, name, dist, stage }));
