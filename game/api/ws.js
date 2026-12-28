// The live connection behind "race a friend". The rules are in _rooms.js.
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { getCache } from '@vercel/functions';
import { No, apply, cleanCode, join, memberId, merge, newCode, newRoom, running, sigsFor, tidy, view } from './_rooms.js';

const rooms = new Map(); // code -> { room, socks: Map(socket -> member id), busy, next, active }
const IDLE = 12 * 60e3, name = code => `race-room-${process.env.VERCEL_ENV || 'dev'}-${code}`;
let shared; const cache = () => shared ??= getCache();
const read = async code => { try { return (await cache().get(name(code))) || null; } catch (e) { console.error('room read failed', e); return null; } };

/* Instances meet in the shared cache: read what the others know, add our own, write it back. */
async function sync(box) {
  if (box.busy) return; box.busy = true;
  try { merge(box.room, await read(box.room.code)); tidy(box.room, Date.now()); await cache().set(name(box.room.code), box.room, { ttl: 900 }); }
  catch (e) { console.error('room sync failed', e); }
  box.busy = false;
}
const send = (ws, data) => { if (ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(typeof data === 'string' ? data : JSON.stringify(data)); };
function tell(box) { const v = JSON.stringify(view(box.room, Date.now())); for (const [ws, id] of box.socks) { send(ws, v); for (const s of sigsFor(box.room, id, Date.now())) if (!ws.told.has(s.id)) { ws.told.add(s.id); send(ws, { t: 'sig', from: s.from, k: s.k, key: s.key, for: s.for, sdp: s.sdp }); } } }

let timer, beat = 0;
function tick() {
  const now = Date.now(); beat++;
  for (const [code, box] of rooms) {
    if (!box.socks.size) { rooms.delete(code); continue; }
    const on = running(box.room, now);
    if (now >= box.next) { box.next = now + (on || now < box.room.startAt + 1000 ? 900 : 1500); sync(box); }
    if (on || beat % 8 === 0) tell(box);
    if (on) box.active = now; else if (now - box.active > IDLE) for (const ws of box.socks.keys()) { send(ws, { t: 'no', why: 'idle' }); ws.close(); }
  }
  if (!rooms.size) { clearInterval(timer); timer = undefined; }
}

async function enter(ws, msg) {
  const id = memberId(msg.key), wanted = cleanCode(msg.code), now = Date.now(); let code = wanted;
  if (msg.code && !wanted) throw new No('no_room');
  if (!code) do code = newCode(); while (rooms.has(code));
  let box = rooms.get(code);
  if (!box) {
    const known = wanted ? await read(code) : null; if (wanted && !known) throw new No('no_room');
    box = rooms.get(code) || { room: known ? { ...newRoom(code, null), ...known } : newRoom(code, msg.place), socks: new Map(), next: 0, active: now }; // someone may have come in while we were reading
    if (rooms.size > 400) throw new No('busy');
  }
  join(box.room, id, msg, Date.now()); rooms.set(code, box);
  for (const [old, who] of box.socks) if (who === id) { box.socks.delete(old); old.close(4001, 'replaced'); }
  if (ws.readyState !== 1) return; ws.box = box; ws.member = id; ws.told = new Set(); box.socks.set(ws, id); box.active = Date.now(); timer ??= setInterval(tick, 125);
  send(ws, { t: 'you', id, code }); tell(box); await sync(box); tell(box);
}

const server = createServer((q, r) => { r.statusCode = 426; r.end('WebSocket only'); });
const wss = new WebSocketServer({ server, maxPayload: 12288 });
wss.on('connection', (ws, req) => {
  let host = ''; try { host = new URL(req.headers.origin).host; } catch {}
  if (host !== (req.headers['x-forwarded-host'] || req.headers.host)) return ws.close(4003, 'origin');
  let t = 0, n = 0, joining = false; const late = setTimeout(() => { if (!ws.box) ws.close(); }, 15000);
  ws.on('message', async raw => {
    const now = Date.now(); if (now - t > 1000) { t = now; n = 0; } if (++n > 30) return;
    try {
      let msg; try { msg = JSON.parse(raw); } catch { return; } if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'join') { if (!joining && !ws.box) { joining = true; try { await enter(ws, msg); } finally { joining = false; } } return; }
      const box = ws.box; if (!box || box.socks.get(ws) !== ws.member) return;
      if (msg.t !== 'hi' && msg.t !== 'pos') box.active = now;
      if (apply(box.room, ws.member, msg, now)) { tell(box); box.next = 0; }
      if (msg.t === 'bye') { box.socks.delete(ws); ws.close(); await sync(box); }
    } catch (e) { if (e instanceof No) send(ws, { t: 'no', why: e.message }); else { console.error('room message failed', e); send(ws, { t: 'no', why: 'busy' }); } }
  });
  ws.on('close', () => { clearTimeout(late); ws.box?.socks.delete(ws); });
  ws.on('error', () => {});
});
export default server;
