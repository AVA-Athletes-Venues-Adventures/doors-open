const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../js/game.js');
const S = require('../i18n/strings.js');
const A = require('../data/labels.js').labels;

const play = (s, ...acts) => acts.reduce((x, a) => G.step(x, typeof a === 'string' ? { type: a } : a), s);
const set = (field, value) => ({ type: 'set', field, value });
const toCompose = (round = 1) => play(G.start(round), { type: 'pick', value: 'yoga' }, 'meetDone', 'openEvents', 'create');
const filled = (round, time, cap, city = 'bangkok', day = 'sat') => play(toCompose(round), set('name', 'X'), set('day', day), set('time', time), set('city', city), set('cap', cap));
const live = (...a) => play(filled(...a), 'publish', 'copy', 'invite');

test('publish refuses while something is missing', () => {
  assert.equal(G.missing(toCompose().form), 2);
  assert.equal(play(toCompose(), 'publish').toast, 'addTitle');
  assert.equal(play(toCompose(), set('name', '  '), 'publish').toast, 'addTitle');
  const named = play(toCompose(), set('name', 'X'));
  assert.equal(play(named, 'publish').note, 'needDay');
  assert.equal(play(named, set('day', 'sat'), 'publish').note, 'needTime');
  assert.equal(G.missing(play(named, set('day', 'sat')).form), 0, 'the time has its own message');
});
test('inviting to a draft, or without the link, reaches nobody', () => {
  const draft = play(filled(1, 18, 6), 'invite');
  assert.equal(draft.note, 'draftInvite');
  assert.equal(draft.invited, false);
  assert.equal(play(filled(1, 18, 6), 'publish', 'invite').note, 'noLink');
});
test('every round has at least two good endings that please different people, and no time suits all', () => {
  for (const round of [1, 2]) {
    const r = G.ROUNDS[round];
    const res = r.times.map((h) => G.guests(live(round, h, r.seats)));
    assert.ok(res.every((g) => g.rows.slice(0, 4).some((x) => !x.comes)), 'no perfect time');
    const good = r.times.filter((h) => r.endings[h] !== 'small');
    assert.ok(good.length >= 2);
    const who = good.map((h) => G.guests(live(round, h, r.seats)).rows.filter((x) => x.comes).map((x) => x.id).join());
    assert.equal(new Set(who).size, who.length);
  }
});
test('edits reach guests only after saving', () => {
  const e = play(live(1, 18, 6), 'menu', 'edit', set('cap', 9));
  assert.equal(e.live.cap, 6);
  assert.equal(play(e, 'leaveEdit').note, 'notSaved');
  assert.equal(play(e, 'leaveEdit').live.cap, 6);
  const saved = play(e, 'save');
  assert.equal(saved.live.cap, 9);
  assert.ok(G.guests(saved).rows.find((x) => x.id === 'ploy').comes);
  const waiting = live(1, 18, 4);
  assert.ok(!G.guests(waiting).rows.find((x) => x.id === 'ploy').comes);
});
test('too many spots means standing guests; wrong city or day means nobody', () => {
  assert.equal(G.ending(live(1, 18, null)), 'crowded');
  assert.equal(G.ending(live(2, 17, 10, 'phuket')), 'empty');
  assert.equal(live(2, 17, 10, 'phuket').late, 'city');
  assert.equal(G.ending(live(1, 18, 6, 'bangkok', 'fri')), 'empty');
});
test('following "Show me" always reaches the end, in both rounds and from any settings', () => {
  const pick = { choices: { type: 'pick', value: 'music' }, 'field-name': set('name', 'X'), 'field-where': set('city', 'bangkok') };
  for (const round of [1, 2]) for (const time of G.ROUNDS[round].times) for (const cap of [null, 4, 6, 8, 10, 15]) {
    let s = G.start(round);
    for (let i = 0; i < 40 && s.phase !== 'recap'; i++) {
      const k = G.target(s);
      const done = s.phase === 'edit';
      const a = pick[k] || (k === 'field-when' ? (s.form.day ? set('time', time) : set('day', 'sat')) : k === 'field-cap' ? set('cap', done ? s.lateSeats || 8 : cap) : { type: k });
      const c = G.coach(s);
      assert.ok(c && S.en.t[c], `guide sentence ${c}`);
      s = G.step(s, a);
    }
    assert.equal(s.phase, 'recap', `round ${round} ${time} ${cap}`);
  }
});
test('Thai is complete and every label exists in every language', () => {
  const tags = (x) => (x.match(/\[\w+\]|\{\w+\}/g) || []).sort().join();
  assert.deepEqual(Object.keys(S.th.t).sort(), Object.keys(S.en.t).sort());
  for (const l in S) for (const k in S[l].t) {
    assert.ok(k in S.en.t, `${l} ${k}`);
    assert.equal(tags(S[l].t[k]), tags(S.en.t[k]), `${l} ${k}`);
    for (const m of S[l].t[k].matchAll(/\[(\w+)\]/g)) assert.ok(A[l][m[1]], `${l} ${m[1]}`);
  }
  for (const l in A) assert.deepEqual(Object.keys(A[l]), Object.keys(A.en));
});

const edit = (s, ...acts) => play(s, 'menu', 'edit', ...acts, 'save');
test('round 1 always teaches editing; round 2 always mentions the bench', () => {
  for (const cap of [null, 4, 6, 9, 12]) assert.equal(G.coach(live(1, 18, cap)), 'late.more');
  for (const cap of [null, 4, 8, 10, 15]) assert.ok(['late.fewer', 'benchFine'].includes(G.coach(live(2, 17, cap))));
});
test('the message after saving is true', () => {
  const s = live(1, 18, 6);
  assert.equal(edit(s, set('cap', 9)).note, 'savedLive');
  assert.equal(edit(s, set('day', 'sun')).note, 'savedMoved');
  assert.equal(edit(s, set('time', 19)).note, 'savedMoved');
  assert.equal(edit(s, set('city', 'phuket')).note, 'savedLost');
  assert.equal(edit(s).note, 'sameLive');
  const fewer = edit(s, set('cap', 4));
  assert.equal(fewer.note, 'savedFewer');
  assert.ok(G.guests(fewer).rows.find((x) => x.id === 'nok').comes, 'a booking is never cancelled by a lower number');
});
test('the guide never says ready when the evening will go wrong', () => {
  const clear = (s) => ({ ...s, note: null });
  assert.equal(G.coach(clear(edit(live(1, 18, 6, 'bangkok', 'fri'), set('cap', 9)))), 'fix.day');
  const cap15 = edit(live(2, 17, 15, 'phuket'), set('city', 'bangkok'));
  assert.equal(G.coach(clear(cap15)), 'fix.cap');
  assert.equal(G.target(clear(cap15)), 'menu');
});
test('endings match what happened and every person is accounted for', () => {
  assert.equal(G.ending(live(1, 18, 4)), 'turnedAway');
  assert.equal(G.ending(live(2, 19, 4)), 'turnedAway');
  assert.equal(G.ending(edit(live(2, 19, 15), set('cap', 8))), 'lively');
  for (const round of [1, 2]) for (const h of G.ROUNDS[round].times) for (const cap of [null, 4, 6, 8, 9, 10, 12, 15]) {
    const s = live(round, h, cap), g = G.guests(s);
    assert.equal(g.total, g.booked + g.strangers);
    assert.ok(g.strangers >= 0 && S.en.t['end.' + G.ending(s)]);
  }
});
test('reopening the link after inviting points to Close', () => {
  const s = play(live(1, 18, 6), 'openShare');
  assert.equal(G.target(s), 'closeShare');
  assert.equal(G.coach(s), 'shareDone');
});
