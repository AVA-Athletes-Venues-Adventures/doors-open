// node --test tests/game.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/more.js');
const root = path.join(__dirname, '..');

const play = (level, answers) => {
  let s = G.step(G.start(), { type: 'open', level });
  while (!s.done) {
    const c = G.card(s), at = s.at;
    if (c.type === 'ask') s = G.step(s, { type: 'pick', v: answers[c.id] });
    if (c.type === 'tables') (answers.tables || []).forEach((n) => { s = G.step(s, { type: 'table', n }); });
    if (c.type === 'seat') s = G.step(s, { type: 'table', n: answers.mine });
    s = G.step(s, { type: 'use' });
    if (!s.done && s.at === at) throw new Error(`stuck at ${level}/${c.id}: ${s.stop}`);
  }
  return s;
};
const end = (level, a) => G.ending(play(level, a)).join(' ');

// Every path through every level.
const ends = {};
let paths = 0;
for (const l of G.LEVELS) {
  ends[l.id] = new Set();
  const go = (s) => {
    if (s.done) { ends[l.id].add(G.ending(s).join(' ')); paths += 1; return; }
    const c = G.card(s);
    if (c.type === 'review') { go(G.step(s, { type: 'use' })); return; }
    if (c.type === 'tables') { for (const off of [[], [8], [1, 2, 8]]) go(G.step(off.reduce((x, n) => G.step(x, { type: 'table', n }), s), { type: 'use' })); return; }
    if (c.type === 'seat') { const t = G.floor(G.answers(s)).open.find((x) => x.s >= c.size); go(G.step(G.step(s, { type: 'table', n: t.n }), { type: 'use' })); return; }
    for (const x of G.options(s)) { const u = G.step(G.step(s, { type: 'pick', v: x.v }), { type: 'use' }); if (x.stop) assert.strictEqual(u.stop, x.stop); else go(u); }
  };
  go(G.step(G.start(), { type: 'open', level: l.id }));
}

test('every level can be finished, well and badly', () => {
  for (const l of G.LEVELS) { const all = [...ends[l.id]]; assert(all.some((e) => e.startsWith('good')), l.id); assert(all.some((e) => e.startsWith('warn')), l.id); }
  assert(paths > 100);
});
test('the best answers give the best endings', () => {
  assert.strictEqual(end('open', { what: 'event', kind: 'pick', city: 'list' }), 'good good');
  assert.strictEqual(end('paid', { country: 'th', price: 590, card: 'now' }), 'good good');
  assert.strictEqual(end('publish', { time: 19, cap: 60, tell: 'link', moved: 'edit', save: 'save' }), 'good full');
  assert.strictEqual(end('team', { how: 'invite', email: 'own', role: 'staff' }), 'good good');
  assert.strictEqual(end('door', { phone: 'search', again: 'ok', wrong: 'ask', walkin: 'qr' }), 'good good');
  assert.strictEqual(end('venue', { spaces: 'both', price: 3000, evening: 'package', times: 'every' }), 'good good');
  assert.strictEqual(end('answer', { friday: 'founders', studio: 'accept', pay: 'request' }), 'good founders');
  assert.strictEqual(end('floor', { layout: 'mixed', tables: [8], rule: 'deposit', mine: 5 }), 'good good');
});
test('AVA refuses what AVA really refuses', () => {
  assert.throws(() => play('open', { what: 'event', kind: 'skip' }), /selectOne/);
  assert.throws(() => play('open', { what: 'event', kind: 'pick', city: 'empty' }), /cityNeeded/);
  assert.throws(() => play('floor', { layout: 'mixed', tables: [5, 6, 7, 8, 11] }), /keepOne/);
});
test('the door counts add up', () => {
  const d = G.door({ phone: 'search', wrong: 'ask', walkin: 'qr' });
  assert.deepStrictEqual(d, { booked: 59, inside: 57, off: 0, away: 0 });
});
test('too many tickets are never hidden', () => {
  const n = G.night({ time: 19, cap: 90 });
  assert.deepStrictEqual([n.booked, n.over, n.sales], [72, 12, 42480]);
});
test('going back undoes: later answers stop counting', () => {
  let s = G.step(G.start(), { type: 'open', level: 'publish' });
  for (const v of [19, 90]) s = G.step(G.step(s, { type: 'pick', v }), { type: 'use' });
  s = G.step(s, { type: 'goto', at: 0 });
  assert.deepStrictEqual(G.answers(s), { time: 19 });
});
test('a new floor plan forgets the tables of the old one', () => {
  let s = G.step(G.start(), { type: 'open', level: 'floor' });
  s = G.step(G.step(s, { type: 'pick', v: 'mixed' }), { type: 'use' });
  s = G.step(G.step(s, { type: 'table', n: 11 }), { type: 'use' });
  s = G.step(G.step(s, { type: 'goto', at: 0 }), { type: 'pick', v: 'dinner' });
  s = G.step(s, { type: 'use' });
  assert.deepStrictEqual(s.pick, []);
});
test('no table seats more people than it has chairs', () => {
  for (const layout of Object.keys(G.LAYOUTS)) for (const rule of ['free', 'deposit', 'minimum']) {
    const f = G.floor({ layout, tables: [8], rule });
    for (const t of f.all) if (typeof f.taken[t.n] === 'number') assert(f.taken[t.n] <= t.s);
    assert(f.come <= f.guests && f.guests <= f.seats);
  }
});

// ---------- words ----------
globalThis.window = { STRINGS: {} };
for (const f of fs.readdirSync(path.join(root, 'i18n'))) require(path.join(root, 'i18n', f));
const S = globalThis.window.STRINGS;
const AVA = new Function(fs.readFileSync(path.join(root, 'data/labels.js'), 'utf8') + ';return AVA_LABELS')().labels;
const marks = (s, re) => (s.match(re) || []).sort().join();

test('every ending, question and answer has its text', () => {
  const t = S.en.t, need = (k) => assert(k in t, 'missing ' + k);
  for (const l of G.LEVELS) {
    ['t', 'd', 'l1', 'l2', 'l3', 'm1', 'm2', 'm3'].forEach((k) => need(`${l.id}.${k}`));
    for (const e of ends[l.id]) { need(`${l.id}.end.${e.split(' ')[1]}`); need(`${l.id}.end.${e.split(' ')[1]}.s`); }
    for (const c of l.cards) {
      need(`${l.id}.${c.id}.q`); need(`${l.id}.${c.id}.s`);
      if (l.meters && Array.isArray(c.opts)) for (const x of c.opts) { need(`${l.id}.${c.id}.${x.v}.n`); if (!x.ava && typeof x.v === 'string') need(`${l.id}.${c.id}.${x.v}`); if (x.ava) assert(AVA.en[x.ava], x.ava); }
      if (Array.isArray(c.opts)) for (const x of c.opts) { need(`${l.id}.${c.id}.${x.v}.w`); if (x.stop) assert(x.stop in AVA.en || 'stop.' + x.stop in t); }
    }
  }
});
test('the new levels: best answers, best endings', () => {
  const best = {
    draft: { tell: 'full', place: 'add', edits: 'one', finish: 'open' }, sell: { early: 'limit', code: 'max', nina: 'sign', partner: 'link' },
    spons: { brand: 'coffee', say: 'clear', sent: 'publish', wish: 'change', settle: 'card' }, refund: { rule: 'days', mali: 'auto', chai: 'refund', speaker: 'move' },
    run: { accept: 75, job: 'list', news: 'notify', thanks: 'all', once: 'copy' }, club: { who: 'review', fee: 'month', stripe: 'first', event: 'add' },
    members: { mina: 'instead', card: 'complete', ben: 'move', leo: 'block' }, page: { what: 'clear', charge: 'fixed', free: 'weekend' },
    job: { rate: 'hourly', same: 'decline', money: 'ava' }, offer: { hold: 'money', want: 'terms', reach: 'offer', more: 'change', settle: 'ava' },
    ticket: { find: 'view', how: 'account', seats: 'three', pay: 'now' }, plans: { friend: 'pass', moved: 'keep', leo: 'own' }, ask: { full: 'request', hotel: 'wait', pay: 'now' },
  };
  for (const [id, a] of Object.entries(best)) assert.strictEqual(end(id, a), 'good good', id);
});
test('the money in the new levels adds up', () => {
  assert.deepStrictEqual(G.sale({ early: 'limit', code: 'max', nina: 'sign', partner: 'link' }), { guests: 55, sales: 28116, share: 472, cost: 472 });
  assert(G.sale({ early: 'all', code: 'max', nina: 'sign', partner: 'link' }).sales < 28116);
  assert.deepStrictEqual(G.back({ rule: 'days', mali: 'auto', chai: 'refund', speaker: 'unpublish' }), { sold: 0, given: 52 * 590, fee: 0 });
  assert.deepStrictEqual(G.job({ rate: 'hourly', same: 'decline', money: 'ava' }), { agreed: 8000, paid: 8000, fee: 400 });
});
test('every path leads to its own levels, and every level is on one path', () => {
  assert.deepStrictEqual(G.PATHS.flatMap((p) => Object.values(p.parts).flat()), G.LEVELS.map((l) => l.id));
  assert.strictEqual(new Set(G.LEVELS.map((l) => l.id)).size, 21);
});
test('every word the numbers can show has its text', () => {
  const t = S.en.t;
  for (const l of G.LEVELS.filter((x) => x.meters)) {
    const look = (s) => {
      const a = G.answers(s), list = l.meters(a, s.done ? 'end' : G.card(s).id);
      assert.strictEqual(list.length, 3);
      list.forEach(([x, , small], i) => { if (x && x.w) assert(`${l.id}.w.${x.w}` in t, `${l.id}.w.${x.w}`); if (x && x.ava) assert(x.ava in AVA.en, x.ava); if (small) assert(`${l.id}.m${i + 1}.${small}` in t); const n = x && typeof x === 'object' && 'b' in x ? x.b : x; if (typeof n === 'number') assert(n >= 0 && Number.isFinite(n), l.id); });
      if (s.done) return;
      if (G.card(s).type === 'review') { look(G.step(s, { type: 'use' })); return; }
      for (const x of G.options(s)) { const p = G.step(s, { type: 'pick', v: x.v }); l.meters(G.answers(p), G.card(p).id); look(G.step(p, { type: 'use' })); }
    };
    look(G.step(G.start(), { type: 'open', level: l.id }));
  }
});
test('every {number} in a text is one the level really has', () => {
  for (const l of G.LEVELS.filter((x) => x.vals)) { const have = Object.keys(l.vals({})); for (const [k, s] of Object.entries(S.en.t)) if (k.startsWith(l.id + '.')) for (const m of s.match(/\{(\w+)\}/g) || []) assert(have.includes(m.slice(1, -1)), `${k} ${m}`); }
});
test('the language menu offers exactly the languages that exist', () => {
  const names = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8').match(/const NAMES = \{(.*?)\};/)[1].match(/\b[a-z]{2,3}(?=: ')/g);
  assert.deepStrictEqual(names.sort(), Object.keys(S).sort());
  for (const l of names) assert(fs.existsSync(path.join(root, `assets/flags/${l}.svg`)), 'flag ' + l);
});
for (const lang of Object.keys(S)) test(`${lang}: complete, with the same numbers, labels and accents`, () => {
  assert.deepStrictEqual(Object.keys(S[lang].t).sort(), Object.keys(S.en.t).sort());
  for (const [k, en] of Object.entries(S.en.t)) {
    const s = S[lang].t[k];
    assert(s && s.trim(), k);
    assert.strictEqual(marks(s, /\{\w+\}/g), marks(en, /\{\w+\}/g), k);
    assert.strictEqual(marks(s, /\[\w+\]/g), marks(en, /\[\w+\]/g), k);
    assert.strictEqual((s.match(/\*/g) || []).length, (en.match(/\*/g) || []).length, k);
    for (const m of s.match(/\[(\w+)\]/g) || []) assert(AVA[lang][m.slice(1, -1)], `${k} ${m}`);
  }
});
