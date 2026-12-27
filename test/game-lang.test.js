import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL(`../game/${f}`, import.meta.url), 'utf8');
function load(search = '', saved = {}) {
  const document = { documentElement: {}, querySelectorAll: () => [] };
  const ctx = { document, location: { search }, URLSearchParams, localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } } };
  ctx.window = ctx; vm.runInNewContext(read('lang.js'), ctx); return { ...ctx, Lang: ctx.Lang, saved };
}

test('English is the default; a link or an earlier choice overrides it', () => {
  assert.equal(load().Lang.code, 'en');
  assert.equal(load('?lang=xx').Lang.code, 'en');
  const he = load('?lang=he'); assert.equal(he.Lang.code, 'he'); assert.equal(he.document.documentElement.dir, 'rtl');
  assert.equal(load('', he.saved).Lang.code, 'he');
});

test('every language has every line, with the same placeholders', () => {
  const { NAMES, TEXT } = load().Lang, marks = s => (s.match(/\{\w+\}/g) || []).sort().join();
  assert.deepEqual(Object.keys(NAMES), Object.keys(TEXT));
  for (const [l, lines] of Object.entries(TEXT)) {
    assert.deepEqual(Object.keys(lines), Object.keys(TEXT.en), l);
    for (const k in lines) { assert.ok(lines[k], `${l}.${k}`); assert.equal(marks(lines[k]), marks(TEXT.en[k]), `${l}.${k}`); }
  }
});

test('the page only asks for lines that exist', () => {
  const page = read('index.html'), { TEXT } = load().Lang;
  const used = [...page.matchAll(/data-(?:t|label)="(\w+)"|\btr\('(\w+)'/g)].map(m => m[1] || m[2]);
  assert.ok(used.length > 40);
  for (const k of used) assert.ok(k in TEXT.en, k);
});
