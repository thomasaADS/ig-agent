// The live connection behind "race a friend". The rules are in _rooms.js.
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { getCache } from '@vercel/functions';
import { No, PITS, apply, auto, cleanCode, hostOf, join, memberId, merge, newCode, newRoom, pitTo, placesIn, roomKey, running, sigsFor, soundTo, tidy, view } from './_rooms.js';
import { TASKS } from '../pit.js';

const rooms = new Map(); // code -> { room, socks: Map(socket -> member id), busy, next, active }
const IDLE = 12 * 60e3, name = roomKey;
let shared; const cache = () => shared ??= getCache();
const read = async code => { try { return (await cache().get(name(code))) || null; } catch (e) { console.error('room read failed', e); return null; } };

/* Instances meet in the shared cache: read what the others know, add our own, write it back. It outlives an empty room, so
   that a host who went off to send the invite finds the room again. */
async function sync(box) {
  if (box.busy) return; box.busy = true;
  try { merge(box.room, await read(box.room.code)); tidy(box.room, Date.now()); await cache().set(name(box.room.code), box.room, { ttl: box.room.open ? 900 : 2400 }); if (box.room.open && Date.now() - (box.offered || 0) > 3000) { box.offered = Date.now(); await offer(box.room, box.offered); } }
  catch (e) { console.error('room sync failed', e); }
  box.busy = false;
}
const send = (ws, data) => { if (ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(typeof data === 'string' ? data : JSON.stringify(data)); };
function tell(box) { const v = JSON.stringify(view(box.room, Date.now())); for (const [ws, id] of box.socks) { send(ws, v); for (const s of sigsFor(box.room, id, Date.now())) if (!ws.told.has(s.id)) { ws.told.add(s.id); send(ws, { t: 'sig', from: s.from, k: s.k, key: s.key, for: s.for, sdp: s.sdp }); } } }


/* Sound on its way to players on another instance goes through the shared cache, a few times a second. */
const soundName = (code, id) => `${name(code)}-snd-${id}`;
const deliver = (box, to, from, s) => { let found = false; for (const [ws, id] of box.socks) if (id === to) { found = true; send(ws, { t: 'snd', from, s }); } return found; };
function sound(box, from, msg, now) {
  const far = soundTo(box.room, from, msg).filter(to => !deliver(box, to, from, msg.s)); if (!far.length) return;
  const m = box.room.members[from], q = (box.out ??= new Map()).get(from) || []; m.far = now;
  q.push({ at: now, n: (box.n = (box.n || 0) + 1), to: far, s: msg.s }); box.out.set(from, q); box.fresh = true;
}
/* What happens in an arena goes straight to everybody else here, and with the sound to the other instances: only the newest
   places, but every shot. */
function pit(box, from, msg, now) {
  const p = pitTo(box.room, from, msg, now); if (!p) return; const text = JSON.stringify({ t: 'pit', from, ...p }), local = new Set(box.socks.values());
  for (const [ws, id] of box.socks) if (id !== from) send(ws, text);
  if (!Object.values(box.room.members).some(m => !m.left && now - m.seen < 9000 && !local.has(m.id))) return;
  const q = (box.out ??= new Map()).get(from) || []; for (const o of q) if (o.pit) delete o.pit.s;
  q.push({ at: now, n: (box.n = (box.n || 0) + 1), pit: p }); box.out.set(from, q); box.fresh = true;
}
async function farSound(box, now) {
  if (box.fetching) return; box.fetching = true;
  try {
    const jobs = [], local = new Set(box.socks.values()), code = box.room.code;
    if (box.fresh) { box.fresh = false; for (const [id, q] of box.out) { const keep = q.filter(p => now - p.at < 2500); box.out.set(id, keep); jobs.push(cache().set(soundName(code, id), keep, { ttl: 60 })); } }
    for (const m of Object.values(box.room.members)) if ((m.voice && now - (m.far || 0) < 6000 || box.room.played === 'pit' && now - m.seen < 9000 && running(box.room, now)) && !local.has(m.id)) jobs.push(cache().get(soundName(code, m.id)).then(q => {
      const seen = (box.got ??= new Map()).get(m.id) ?? 0; let last = seen;
      for (const p of Array.isArray(q) ? q : []) { const at = p.at + p.n % 1000 / 1000; if (at <= seen) continue; last = Math.max(last, at); if (p.pit) { if (now - p.at < 3000) for (const ws of box.socks.keys()) send(ws, { t: 'pit', from: m.id, s: [], ...p.pit }); } else if (now - p.at < 4000) for (const to of p.to) deliver(box, to, m.id, p.s); }
      box.got.set(m.id, last);
    }));
    await Promise.all(jobs);
  } catch (e) { console.error('sound failed', e); }
  box.fetching = false;
}

let timer, beat = 0;
function tick() {
  const now = Date.now(); beat++;
  for (const [code, box] of rooms) {
    if (!box.socks.size) { rooms.delete(code); continue; }
    if (beat % 4 === 0 && auto(box.room, [...box.socks.values()], now)) { tell(box); box.next = 0; }
    const on = running(box.room, now);
    if (now >= box.next) { box.next = now + (on || now < box.room.startAt + 1000 ? 900 : 1500); sync(box); }
    if (on && (box.room.played !== 'pit' || beat % 4 === 0) || beat % 8 === 0) tell(box); // an arena sends its own pictures
    if (beat % 2 === 0) farSound(box, now);
    if (on) box.active = now; else if (now - box.active > IDLE) for (const ws of box.socks.keys()) { send(ws, { t: 'no', why: 'idle' }); ws.close(); }
  }
  if (!rooms.size) { clearInterval(timer); timer = undefined; }
}

/* Open rooms, one short list shared by all instances. */
const openName = `race-open-${process.env.VERCEL_ENV || 'dev'}-rooms`, people = (room, now) => Object.values(room.members).filter(m => !m.left && now - m.seen < 9000).length;
const openList = async () => { try { const l = await cache().get(openName); return Array.isArray(l) ? l : []; } catch (e) { console.error('open rooms failed', e); return []; } };
const card = (room, now) => { const host = room.members[hostOf(room, now)]; return { code: room.code, n: people(room, now), max: placesIn(room), kind: room.open, task: room.task, bots: room.bots !== false, by: host?.name || '', on: running(room, now), at: now }; };
/* every open room with somebody in it, the fullest first */
async function openRooms(now) {
  const near = [...rooms.values()].filter(b => b.room.open).map(b => card(b.room, now)), known = new Set(near.map(r => r.code));
  return [...near, ...(await openList()).filter(r => !known.has(r.code) && now - r.at < 12000)].filter(r => r.n > 0).sort((a, b) => b.n - a.n);
}
async function offer(room, now) {
  try { const list = (await openList()).filter(r => r.code !== room.code && now - r.at < 12000); await cache().set(openName, [...list, card(room, now)].slice(-40), { ttl: 60 }); }
  catch (e) { console.error('open rooms failed', e); }
}
/* the fullest room that still has a place; undefined: open a new one */
const findOpen = async (kind, task, bots, now) => (await openRooms(now)).find(r => r.kind === kind && r.task === task && r.bots === bots && r.n < r.max)?.code;

async function enter(ws, msg) {
  const open = PITS.includes(msg.open) && !msg.code ? msg.open : '';
  if (open && !msg.fresh) { const code = await findOpen(open, TASKS.includes(msg.task) ? msg.task : 'free', msg.bots !== false, Date.now()); if (code) try { return await come(ws, { ...msg, code }); } catch (e) { if (!(e instanceof No)) throw e; } } // it has just filled up or closed
  return come(ws, { ...msg, open });
}
async function come(ws, msg) {
  const id = memberId(msg.key), wanted = cleanCode(msg.code), now = Date.now(); let code = wanted;
  if (msg.code && !wanted) throw new No('no_room');
  if (!code) do code = newCode(); while (rooms.has(code));
  let box = rooms.get(code);
  if (!box) {
    const known = wanted ? await read(code) : null; if (wanted && !known) throw new No('no_room');
    box = rooms.get(code) || { room: known ? { ...newRoom(code, null), ...known } : newRoom(code, msg.place, msg.open, msg.task, msg.bots), socks: new Map(), next: 0, active: now }; // someone may have come in while we were reading
    if (rooms.size > 400) throw new No('busy');
  }
  join(box.room, id, msg, Date.now()); rooms.set(code, box);
  for (const [old, who] of box.socks) if (who === id) { box.socks.delete(old); old.close(4001, 'replaced'); }
  if (ws.readyState !== 1) return; ws.box = box; ws.member = id; ws.told = new Set(); box.socks.set(ws, id); box.active = Date.now(); timer ??= setInterval(tick, 125);
  send(ws, { t: 'you', id, code }); tell(box); await sync(box); tell(box); if (box.room.open) await offer(box.room, Date.now());
}

const server = createServer((q, r) => { r.statusCode = 426; r.end('WebSocket only'); });
const wss = new WebSocketServer({ server, maxPayload: 12288 });
wss.on('connection', (ws, req) => {
  let host = ''; try { host = new URL(req.headers.origin).host; } catch {}
  if (host !== (req.headers['x-forwarded-host'] || req.headers.host)) return ws.close(4003, 'origin');
  let t = 0, n = 0, joining = false; const late = setTimeout(() => { if (!ws.box) ws.close(); }, 15000);
  ws.on('message', async raw => {
    const now = Date.now(); if (now - t > 1000) { t = now; n = 0; } if (++n > 45) return;
    try {
      let msg; try { msg = JSON.parse(raw); } catch { return; } if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'join') { if (!joining && !ws.box) { joining = true; try { await enter(ws, msg); } finally { joining = false; } } return; }
      if (msg.t === 'list') { if (!ws.box) send(ws, { t: 'rooms', list: (await openRooms(now)).slice(0, 30).map(({ at, ...r }) => r) }); return; }
      const box = ws.box; if (!box || box.socks.get(ws) !== ws.member) return;
      if (msg.t === 'snd') { sound(box, ws.member, msg, now); return; }
      if (msg.t === 'pit') { const m = box.room.members[ws.member]; if (m) m.seen = m.pitAt = now; pit(box, ws.member, msg, now); return; }
      if (msg.t !== 'hi' && msg.t !== 'pos') box.active = now;
      if (apply(box.room, ws.member, msg, now)) { tell(box); box.next = 0; }
      if (msg.t === 'bye') { box.socks.delete(ws); ws.close(); await sync(box); }
    } catch (e) { if (e instanceof No) send(ws, { t: 'no', why: e.message }); else { console.error('room message failed', e); send(ws, { t: 'no', why: 'busy' }); } }
  });
  ws.on('close', () => { clearTimeout(late); ws.box?.socks.delete(ws); });
  ws.on('error', () => {});
});
export default server;
