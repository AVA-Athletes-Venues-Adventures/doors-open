// The rules of the game. No page code in here, so every rule can be tested on its own.
// A level is a list of questions ("cards"). Nothing is stored; every number follows from the answers.
(function (root) {
  const ROOM = 60; // places in the Founders Night room
  const TICKET = 590;

  // ---------- event path ----------
  // Owners who want a ticket at each start time, and at each price.
  const WANT_AT = { 17: 34, 19: 72, 21: 28 };
  const WANT_FOR = { 390: 84, 590: 72, 990: 31 };

  const night = (a) => {
    const want = WANT_AT[a.time] || 0;
    const reach = a.tell === 'wait' ? Math.round(want * 0.35) : want;
    const cap = a.cap || ROOM;
    const booked = Math.min(reach, cap);
    return { want: reach, cap, booked, over: Math.max(0, booked - ROOM), sales: booked * TICKET, missed: Math.max(0, reach - booked) };
  };

  const pay = (a) => {
    const price = a.price || 0;
    const guests = price ? Math.min(ROOM, WANT_FOR[price]) : 0;
    const sales = guests * price;
    return { price, guests, sales, fee: Math.round(sales * 0.05) };
  };

  // What Nok can open with each kind of access.
  const access = (a) => {
    if (!a.how) return { events: 'no', money: 'no', payout: 'no' };
    if (a.how === 'password') return { events: 'yes', money: 'yes', payout: 'yes' };
    if (a.email === 'work') return { events: 'no', money: 'no', payout: 'no' };
    if (a.how === 'cohost') return { events: 'one', money: 'no', payout: 'no' };
    return a.role === 'coOwner' ? { events: 'yes', money: 'yes', payout: 'no' } : { events: 'yes', money: 'no', payout: 'no' };
  };

  // The door: 58 booked, 54 already checked in (Chai is one of them).
  const door = (a) => {
    const d = { booked: 58, inside: 54, off: 0, away: 0 };
    if (a.phone === 'search') d.inside += 1;
    if (a.phone === 'letin') d.off += 1;
    if (a.phone === 'home') d.away += 1;
    if (a.wrong === 'ask') d.inside += 1;
    if (a.wrong === 'letin') d.off += 1;
    if (a.wrong === 'home') d.away += 1;
    if (a.walkin === 'qr') { d.booked += 1; d.inside += 1; }
    if (a.walkin === 'cash') d.off += 1;
    if (a.walkin === 'home') d.away += 1;
    return d;
  };

  // ---------- venue path ----------
  const requests = (a) => {
    if (!a.spaces) return 0;
    if (a.times === 'hours') return 0;
    let n = { whole: 3, rooms: 6, both: 8 }[a.spaces];
    if (a.price) n += { 1500: 2, 3000: 0, ask: -2 }[a.price];
    if (a.evening === 'package') n += 1;
    if (a.times === 'every') n += 1;
    return Math.max(1, Math.min(12, n));
  };
  // Rent for one evening of four hours on the rooftop.
  const evening = (a) => (a.evening === 'package' ? 15000 : a.price && a.price !== 'ask' ? a.price * 4 : 0);

  // Friday evening at 3,000 an hour on the rooftop: four hours, two hours, or the whole house.
  const RENT = { founders: 12000, yoga: 6000, film: 20000 }, STUDIO = 3000;
  const booking = (a) => {
    const who = a.friday || null, studio = !!who && who !== 'film' && a.studio === 'accept';
    const rent = (who ? RENT[who] : 0) + (studio ? STUDIO : 0);
    const paid = who && a.pay === 'request' ? rent : 0;
    return { who, studio, rent, paid };
  };

  // Floor plan. Each table: name, seats, x, y and shape. 8 is in front of the exit in every layout.
  const T = (n, s, x, y, w = 0) => ({ n, s, x, y, w });
  const LAYOUTS = {
    dinner: [T(1, 6, 190, 250), T(2, 6, 330, 250), T(3, 6, 470, 250), T(4, 6, 610, 250), T(5, 6, 190, 400), T(6, 6, 330, 400), T(7, 6, 470, 400), T(8, 6, 640, 405)],
    mixed: [T(1, 2, 160, 235), T(2, 2, 240, 235), T(3, 2, 320, 235), T(4, 2, 400, 235), T(5, 4, 500, 250), T(6, 4, 620, 250), T(7, 4, 190, 385), T(8, 4, 640, 412), T(9, 2, 290, 330), T(10, 2, 380, 330), T(11, 8, 420, 415, 1)],
    lounge: [T(1, 8, 200, 255, 1), T(2, 8, 390, 255, 1), T(3, 8, 580, 255, 1), T(4, 8, 200, 400, 1), T(5, 8, 390, 400, 1), T(8, 8, 620, 412, 1)],
  };
  const EXIT_TABLE = 8;
  const PARTIES = [2, 4, 2, 8, 2, 3, 2, 6, 4, 2, 2, 5];
  // Deposits cost a few bookings, but the people who book do come.
  const SHOW = { free: 0.7, deposit: 1, minimum: 1 };
  const WANT_TABLE = { free: 12, deposit: 11, minimum: 7 };
  const SPEND = { free: 450, deposit: 450, minimum: 700 };

  const floor = (a) => {
    const all = LAYOUTS[a.layout] || [];
    const off = a.tables || [];
    const open = all.filter((t) => !off.includes(t.n));
    const price = a.rule || 'deposit';
    const taken = {};
    const seat = (size, mark) => {
      const fit = open.filter((t) => !(t.n in taken) && t.s >= size).sort((p, q) => p.s - q.s)[0];
      if (fit) taken[fit.n] = mark;
      return fit;
    };
    let groups = 0, guests = 0, turned = 0;
    if (a.mine && open.some((t) => t.n === a.mine)) { taken[a.mine] = 'mine'; groups = 1; guests = 3; }
    PARTIES.slice(0, WANT_TABLE[price]).forEach((size) => {
      if (seat(size, size)) { groups += 1; guests += size; } else turned += 1;
    });
    const come = Math.round(guests * SHOW[price]);
    return { all, open, off, taken, groups, guests, turned, come, seats: open.reduce((n, t) => n + t.s, 0), income: come * SPEND[price], exitBlocked: open.some((t) => t.n === EXIT_TABLE) };
  };

  // ---------- levels ----------
  // ask: choose one answer. review: check and press AVA's own button. tables / seat: use the floor plan.
  // ava: the answer is one of AVA's own labels. stop: AVA does not let you continue with this answer.
  const ask = (id, opts, more = {}) => ({ id, type: 'ask', opts, ...more });
  const o = (v, more = {}) => ({ v, ...more });
  const LEVELS = [
    { id: 'open', path: 'event', scene: 'deck', photo: 'running', help: 'getting-started/set-up-your-provider-profile', real: '/business/setup',
      cards: [
        ask('what', [o('event', { ava: 'eventOrganiser' }), o('venue', { ava: 'venue' }), o('brand', { ava: 'brand' })], { go: 'continue' }),
        ask('kind', (a) => [o('pick', { key: 'kind.' + (a.what || 'event') }), o('skip', { stop: 'selectOne' })], { go: 'continue' }),
        ask('city', [o('list'), o('typed'), o('empty', { stop: 'cityNeeded' })], { go: 'continue' }),
        { id: 'review', type: 'review', go: 'createAccount' },
      ],
      end: (a) => (a.what === 'venue' ? ['warn', 'type'] : a.what === 'brand' ? ['warn', 'brand'] : a.city === 'typed' ? ['warn', 'city'] : ['good', 'good']) },
    { id: 'paid', path: 'event', scene: 'deck', photo: 'padel', help: 'money/connect-stripe-to-get-paid', real: '/dashboard/payments',
      cards: [
        ask('country', [o('th'), o('sg')], { go: 'connect' }),
        ask('price', [o(390), o(590), o(990)]),
        ask('card', [o('now', { ava: 'addCard' }), o('later')], { when: (a) => a.country !== 'sg' }),
      ],
      end: (a) => (a.country === 'sg' ? ['warn', 'country'] : a.card === 'later' ? ['warn', 'card'] : ['good', 'good']) },
    { id: 'publish', path: 'event', scene: 'deck', photo: 'business', help: 'event-organiser/create-an-event', real: '/dashboard/events',
      cards: [
        ask('time', [o(17), o(19), o(21)]),
        ask('cap', [o(40), o(60), o(90)]),
        { id: 'review', type: 'review', go: 'publish' },
        ask('tell', [o('link', { ava: 'copyLink' }), o('wait')]),
        ask('moved', [o('edit', { ava: 'editEvent' }), o('unpublish', { ava: 'unpublishEvent' })]),
        ask('save', [o('save', { ava: 'saveChanges' }), o('leave')], { when: (a) => a.moved !== 'unpublish' }),
      ],
      end: (a) => {
        const n = night(a);
        if (a.moved === 'unpublish') return ['warn', 'zero'];
        if (n.over) return ['warn', 'over'];
        if (a.save === 'leave') return ['warn', 'door'];
        if (a.tell === 'wait') return ['warn', 'quiet'];
        if (a.time !== 19) return ['warn', a.time === 17 ? 'early' : 'late'];
        return ['good', a.cap === 40 ? 'small' : 'full'];
      } },
    { id: 'team', path: 'event', scene: 'deck', photo: 'yoga', help: 'account-and-team/invite-your-team', real: '/dashboard/team',
      cards: [
        ask('how', [o('invite', { ava: 'inviteTeam' }), o('cohost', { ava: 'cohosts' }), o('password')]),
        ask('email', [o('own', { raw: 'nok@example.com' }), o('work', { raw: 'nok@founders.example' })], { when: (a) => a.how !== 'password', go: 'sendInvite' }),
        ask('role', [o('staff', { ava: 'staff' }), o('coOwner', { ava: 'coOwner' })], { when: (a) => a.how === 'invite' && a.email !== 'work' }),
      ],
      end: (a) => (a.how === 'password' ? ['warn', 'password'] : a.email === 'work' ? ['warn', 'email'] : a.how === 'cohost' ? ['good', 'cohost'] : a.role === 'coOwner' ? ['warn', 'owner'] : ['good', 'good']) },
    { id: 'door', path: 'event', scene: 'deck', photo: 'muaythai', help: 'run-your-event/check-in-guests', real: '/dashboard/events',
      cards: [
        ask('phone', [o('search', { ava: 'searchManually' }), o('letin'), o('home')]),
        ask('again', [o('ok'), o('ticket')]),
        ask('wrong', [o('ask'), o('letin'), o('home')]),
        ask('walkin', [o('qr', { ava: 'walkUp' }), o('cash'), o('home')]),
      ],
      end: (a) => { const d = door(a); return d.off ? ['warn', 'off'] : d.away ? ['warn', 'away'] : a.again === 'ticket' ? ['warn', 'twice'] : ['good', 'good']; } },

    { id: 'venue', path: 'venue', scene: 'city', help: 'venue/add-your-venue', real: '/dashboard/venues',
      cards: [
        ask('spaces', [o('whole'), o('rooms'), o('both')]),
        ask('price', [o(1500), o(3000), o('ask')]),
        ask('evening', [o('hour'), o('package')], { when: (a) => a.price !== 'ask' }),
        ask('times', [o('weekend'), o('every'), o('hours')]),
        { id: 'review', type: 'review', go: 'publishVenue' },
      ],
      end: (a) => (a.times === 'hours' ? ['warn', 'closed'] : a.spaces === 'whole' ? ['warn', 'whole'] : ['good', a.price === 'ask' ? 'ask' : 'good']) },
    { id: 'answer', path: 'venue', scene: 'city', help: 'venue/booking-requests-and-payment', real: '/dashboard/venue-bookings',
      cards: [
        ask('friday', [o('founders'), o('yoga'), o('film')]),
        ask('studio', [o('accept', { ava: 'accept' }), o('no', { ava: 'decline' })], { when: (a) => a.friday !== 'film' }),
        ask('pay', [o('request', { ava: 'requestPayment' }), o('free', { ava: 'noCharge' }), o('later', { ava: 'decideLater' })]),
      ],
      end: (a) => (a.pay === 'later' ? ['warn', 'pending'] : a.pay === 'free' ? ['warn', 'free'] : a.studio === 'no' ? ['warn', 'studio'] : ['good', a.friday]) },
    { id: 'floor', path: 'venue', scene: 'room', preview: true, help: 'venue/spaces-and-pricing', real: '/dashboard/venues',
      cards: [
        ask('layout', [o('dinner'), o('mixed'), o('lounge')]),
        { id: 'tables', type: 'tables' },
        ask('rule', [o('free'), o('deposit'), o('minimum')]),
        { id: 'mine', type: 'seat', size: 3 },
      ],
      end: (a) => { const f = floor(a); return f.exitBlocked ? ['warn', 'exit'] : a.rule === 'free' ? ['warn', 'noshow'] : a.layout !== 'mixed' ? ['warn', 'few'] : a.mine === 11 ? ['warn', 'big'] : f.guests < 25 ? ['warn', 'held'] : ['good', 'good']; } },
  ];
  const byId = (id) => LEVELS.find((l) => l.id === id);

  // ---------- one game ----------
  const start = () => ({ level: null, at: 0, a: {}, pick: null, stop: null, done: false });
  const level = (s) => byId(s.level);
  const deck = (s) => { const l = level(s); return l ? l.cards.filter((c) => !c.when || c.when(s.a)) : []; };
  const card = (s) => (s.done ? null : deck(s)[s.at]);
  const options = (s, c = card(s)) => (c && c.opts ? (typeof c.opts === 'function' ? c.opts(s.a) : c.opts) : []);

  // Answers that count now: those already used, plus the one being tried. Later ones are kept but do not count.
  const answers = (s) => {
    const out = {};
    const list = deck(s);
    list.forEach((c, i) => { if ((s.done || i < s.at) && c.id in s.a) out[c.id] = s.a[c.id]; });
    const c = card(s);
    if (c && s.pick !== null) out[c.id] = s.pick;
    return out;
  };
  const enter = (s, at) => {
    const c = deck(s)[at];
    const kept = c && c.id in s.a ? s.a[c.id] : c && c.type === 'tables' ? [] : null;
    return { ...s, at, pick: kept, stop: null, done: false };
  };

  const DO = {
    open: (s, a) => (byId(a.level) ? enter({ ...start(), level: a.level }, 0) : s),
    home: () => start(),
    pick: (s, a) => {
      const c = card(s);
      if (!c || c.type !== 'ask' || !options(s).some((x) => x.v === a.v) || s.pick === a.v) return s;
      return { ...s, pick: a.v, stop: null };
    },
    // A table on the plan: take it off sale, or book it as a guest.
    table: (s, a) => {
      const c = card(s);
      if (!c) return s;
      const f = floor(answers({ ...s, pick: c.type === 'tables' ? s.pick : null }));
      if (!f.all.some((t) => t.n === a.n)) return s;
      if (c.type === 'tables') {
        const off = s.pick.includes(a.n) ? s.pick.filter((n) => n !== a.n) : s.pick.concat(a.n);
        return off.length === f.all.length ? s : { ...s, pick: off, stop: null };
      }
      if (c.type === 'seat') return f.open.some((t) => t.n === a.n && t.s >= c.size) ? { ...s, pick: a.n, stop: null } : { ...s, stop: 'noFit' };
      return s;
    },
    use: (s) => {
      const c = card(s);
      if (!c) return s;
      if (c.type !== 'review' && s.pick === null) return s;
      if (c.type === 'ask') {
        const chosen = options(s).find((x) => x.v === s.pick);
        if (!chosen) return s;
        if (chosen.stop) return { ...s, stop: chosen.stop };
      }
      if (c.type === 'tables' && !floor(answers(s)).open.some((t) => t.s >= 3)) return { ...s, stop: 'keepOne' };
      let a = c.type === 'review' ? s.a : { ...s.a, [c.id]: s.pick };
      // A new floor plan has other tables, so choices made on the old one no longer mean anything.
      if (c.id === 'layout' && s.a.layout !== s.pick) { a = { ...a }; delete a.tables; delete a.mine; }
      if (c.id === 'tables') { a = { ...a }; if (s.pick.includes(a.mine)) delete a.mine; }
      const next = { ...s, a, stop: null };
      return s.at + 1 < deck(next).length ? enter(next, s.at + 1) : { ...next, at: deck(next).length, pick: null, done: true };
    },
    back: (s) => (!s.level ? s : s.at === 0 && !s.done ? start() : enter(s, s.at - 1)),
    goto: (s, a) => (s.level && a.at >= 0 && a.at < s.at ? enter(s, a.at) : s),
    again: (s) => (s.level ? enter({ ...start(), level: s.level }, 0) : s),
  };
  const step = (s, a) => {
    if (!DO[a.type]) throw new Error('Unknown action ' + a.type);
    return DO[a.type](s, a);
  };
  const ending = (s) => (s.done ? level(s).end(answers(s)) : null);
  const published = (s) => s.level === 'publish' && (s.done || s.at > 2);
  const next = (s) => { const i = LEVELS.findIndex((l) => l.id === s.level); return LEVELS[i + 1] && LEVELS[i + 1].path === LEVELS[i].path ? LEVELS[i + 1] : null; };

  const api = { ROOM, TICKET, LEVELS, LAYOUTS, EXIT_TABLE, WANT_AT, night, pay, access, door, requests, evening, RENT, STUDIO, booking, floor, start, step, level, deck, card, options, answers, ending, published, next };
  root.Game = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
