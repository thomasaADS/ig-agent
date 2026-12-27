import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { look, street, network, route, gap } from '../game/api/_street.js';

/* A town with one long street from west to east, a corner at its end and houses on both sides. */
function town() {
  const main = []; for (let x = -400; x <= 1600; x += 100) main.push([x, 0]);
  const roads = [{ kind: 'secondary', name: 'ראשי', latin: 'Main', pts: main }, { kind: 'secondary', name: 'צפון', latin: 'North', pts: [[1600, 0], [1600, -900]] }];
  for (let x = -300; x < 1600; x += 250) roads.push({ kind: 'minor', name: 'Side ' + x, latin: 'Side ' + x, pts: [[x, -200], [x, 0], [x, 200]] });
  const buildings = []; for (let x = -380; x < 1500; x += 40) for (const z of [9, -29]) buildings.push({ h: 12, look: x < 0 ? 'c08040' : 0, ring: [[x, z], [x + 25, z], [x + 25, z + 20], [x, z + 20]] });
  return { roads, buildings, shops: [{ x: 20, z: 12, name: 'Café' }], areas: [{ kind: 0, ring: [[100, 30], [200, 30], [200, 90], [100, 90]] }] };
}
const line = d => { const p = []; for (let i = 0; i < d.line.length; i += 2) p.push({ x: d.line[i] / 10, z: d.line[i + 1] / 10 }); return p; };

test('follows the chosen street and goes on around the corner', async () => {
  const d = await street({ lat: 32, lon: 34, name: 'Main' }, town), p = line(d);
  assert.deepEqual(d.names.map(n => n[2]).sort(), ['Main', 'North']);
  assert.equal(d.names.filter(n => n[0] <= d.start).at(-1)[2], 'Main');
  assert.ok(p.length * 4 > 2500);
  for (let i = 1; i < p.length; i++) assert.ok(Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z) < 5, 'no jumps');
});

test('no building stands on the road', async () => {
  const d = await street({ lat: 32, lon: 34, name: 'Main' }, town), p = line(d);
  assert.ok(d.buildings.length > 60);
  assert.equal(d.looks.length, d.buildings.length); assert.ok(d.looks.includes('c08040') && d.looks.includes(0));
  for (const b of d.buildings) { const ring = []; for (let i = 3; i < b.length; i += 2) ring.push([b[i] / 10, b[i + 1] / 10]); assert.ok(gap(ring, p).d > 9.4); }
});

test('a street can be asked for by its local name, and shops and parks come along', async () => {
  const far = () => { const t = town(), move = p => [p[0] - 1500, p[1]]; t.roads.forEach(r => { r.pts = r.pts.map(move); }); t.buildings.forEach(b => { b.ring = b.ring.map(move); }); t.areas[0].ring = t.areas[0].ring.map(move); t.shops[0].x -= 1500; return t; };
  const d = await street({ lat: 32, lon: 34, name: 'צפון' }, far);
  assert.ok(d.names.some(n => n[1] === 'צפון'));
  assert.equal(d.shops[0][2], 'Café'); assert.equal(d.areas.length, 1);
});

test('says so when there is no road', async () => {
  await assert.rejects(street({ lat: 0, lon: 0 }, () => ({ roads: [], buildings: [], shops: [], areas: [] })), { code: 'no_road' });
  assert.deepEqual(route(network([]), { x: 0, z: 0, name: '' }), []);
});

test('the list of places covers the world and every state', () => {
  const d = JSON.parse(readFileSync(new URL('../game/places.json', import.meta.url), 'utf8'));
  assert.ok(Object.keys(d.cities).length > 200); assert.equal(Object.keys(d.cities.US).length, 51);
  for (const l of Object.values(d.streets)) for (const s of l) assert.ok(Math.abs(s[1]) <= 90 && Math.abs(s[2]) <= 180 && s[3]);
});

test('reads the colours and materials that mappers write', () => {
  assert.deepEqual(['#5a81a0', '#bd8161', '#FFF', '#a57656', 'light_brown', 'orange;gray', 'firered', '4', undefined].map(look), ['glass', 'brick', 'ffffff', 'a57656', '6f4a35', 'cc7a3a', 0, 0, 0]);
});
