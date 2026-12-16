// More levels, for everybody else who uses AVA, and the six paths on the first page.
// The numbers are part of the story. What AVA does in each situation was checked in AVA itself.
// meters: three values. A number, { b: baht }, { w: word of this level }, { ava: AVA's own label } or null. Then the tone.
(function (root) {
  const G = root.Game || require('./game.js');
  const ask = (id, opts, more = {}) => ({ id, type: 'ask', opts, ...more });
  const o = (v, more = {}) => ({ v, ...more });
  const b = (n) => ({ b: n }), w = (k) => ({ w: k });
  const TICKET = G.TICKET, good = (x) => (x ? 'good' : ''), warn = (x) => (x ? 'warn' : '');

  // ---------- I run events ----------
  const left = (a) => Math.max(0, 5 - (a.tell ? (a.tell === 'full' ? 1 : 2) : 0) - (a.place === 'book' ? 1 : 0) - (a.edits ? (a.edits === 'each' ? 5 : 1) : 0));

  const sale = (a) => {
    const price = a.early === 'all' ? 450 : TICKET, code = price * 0.8, wide = a.code === 'open';
    const groups = [];
    if (a.early) groups.push(a.early === 'none' ? [8, TICKET] : [20, 450], a.early === 'all' ? [18, wide ? code : 450] : [14, wide ? code : TICKET]);
    if (a.code) groups.push([wide ? 13 : 12, code]);
    if (a.nina === 'sign') groups.push([1, code]);
    const own = wide ? code : price;
    if (a.partner) groups.push([8, own]);
    const sum = (i) => groups.reduce((n, g) => n + (i ? g[0] * g[1] : g[0]), 0);
    const share = Math.round(8 * own * 0.1);
    return { guests: sum(0), sales: Math.round(sum(1)), share, cost: a.partner === 'fixed' ? 3000 : a.partner === 'link' ? share : 0 };
  };

  const ROOFTOP = 18000, SPONSOR = 15000;
  const deal = (a) => {
    const yes = a.brand === 'coffee' && a.say !== 'love' && a.sent === 'publish', agreed = yes && !!a.wish, paid = agreed && !!a.settle;
    const state = paid ? (a.settle === 'card' ? 'paid' : 'open') : agreed ? 'agreed' : a.sent ? (a.sent === 'publish' ? 'asked' : 'list') : 'none';
    return { yes, agreed, paid, state, rest: ROOFTOP - (paid ? SPONSOR : 0) };
  };

  const back = (a) => {
    let sold = { days: 52, start: 54, none: 44 }[a.rule] || 0, given = 0;
    const drop = (n) => { sold -= n; given += n * TICKET; };
    if (a.mali) { drop(1); if (a.mali === 'bank') given += TICKET; }
    if (a.chai === 'refund') drop(1);
    if (a.chai === 'half') given += TICKET / 2;
    if (a.speaker === 'move') drop(5);
    if (a.speaker === 'unpublish') { drop(sold); if (a.chai === 'half') given -= TICKET; } // after a half refund in Stripe, AVA sends nothing more
    return { sold, given, fee: Math.round(sold * TICKET * 0.05) };
  };

  const crowd = (a) => {
    const paid = { 30: 24, 60: 48, 75: 60 }[a.accept] || 0;
    return { paid, told: a.news === 'notify' ? paid : a.news === 'hand' ? Math.round(paid * 0.75) : 0 };
  };

  // ---------- I lead a community ----------
  const CLUB = 12 * 500;
  const club = (a) => {
    const people = { review: 40, free: 52, hide: 0 }[a.who] || 0;
    return { people, month: a.fee === 'month' && a.stripe !== 'later' && a.who !== 'hide' ? CLUB : 0 };
  };
  const inner = (a) => {
    const n = a.ben === 'delete' ? 0 : 10 + (a.mina === 'instead' && a.card === 'complete' ? 1 : 0) - (a.ben === 'move' ? 1 : 0);
    return { n, month: n * 500 };
  };

  // ---------- I offer a service ----------
  const found = (a) => (!a.what ? 0 : a.what === 'none' ? 1 : Math.max(1, 1 + (a.what === 'clear' ? 2 : 0) + ({ fixed: 1, request: -1 }[a.charge] || 0) + ({ weekend: 3, every: 4 }[a.free] || 0)));
  const job = (a) => {
    const rate = { hourly: 8000, fixed: 2000, free: 0 }[a.rate] || 0, agreed = rate + (a.same === 'accept' ? 4000 : 0);
    return { agreed, paid: a.money === 'ava' ? rate : 0, fee: Math.round(agreed * 0.05) };
  };

  // ---------- I run a brand, I go to events ----------
  const offer = (a) => (a.hold === 'money' && a.reach !== 'wait' ? { change: 12000, confirm: 15000, decline: 0 }[a.more] ?? 10000 : 0);
  const places = (a) => (a.pay === 'later' || !a.seats ? 0 : a.seats === 'three' ? 3 : 1);

  const MORE = [
    { id: 'draft', scene: 'deck', photo: 'business', help: 'ai/create-an-event-draft-with-ai', real: '/dashboard/ai',
      cards: [
        ask('tell', [o('full'), o('vague'), o('publish')]),
        ask('place', [o('add', { ava: 'addToEvent' }), o('book'), o('later')]),
        ask('edits', [o('one'), o('each')]),
        ask('finish', [o('open', { ava: 'openEditor' }), o('wait')]),
      ],
      vals: (a) => ({ left: left(a), price: b(TICKET) }),
      meters: (a) => [[left(a), warn(!left(a))], [w(a.place || 'none'), a.place ? (a.place === 'add' ? 'good' : 'warn') : ''], [w(a.finish === 'open' ? 'soon' : 'no'), a.finish ? (a.finish === 'open' ? 'good' : 'warn') : '']],
      end: (a) => (a.finish === 'wait' ? ['warn', 'idle'] : a.edits === 'each' ? ['warn', 'out'] : a.place === 'book' ? ['warn', 'book'] : a.place === 'later' ? ['warn', 'later'] : ['good', a.tell === 'full' ? 'good' : 'detour']) },
    { id: 'sell', scene: 'deck', photo: 'padel', help: 'money/promo-codes', real: '/dashboard/events',
      cards: [
        ask('early', [o('limit'), o('all'), o('none')]),
        ask('code', [o('max'), o('open')]),
        ask('nina', [o('sign'), o('fresh'), o('full')]),
        ask('partner', [o('link', { ava: 'proposeAgreement' }), o('chat'), o('fixed')]),
      ],
      vals: (a) => { const s = sale(a); return { guests: s.guests, sales: b(s.sales), share: b(s.share), early: b(450), price: b(TICKET), flat: b(3000) }; },
      meters: (a) => { const s = sale(a); return [[a.early ? s.guests : null, good(s.guests >= 55)], [a.early ? b(s.sales) : null, warn(a.early === 'all' || a.code === 'open')], [a.partner === 'chat' ? w('open') : a.partner ? b(s.cost) : null, a.partner === 'chat' || a.partner === 'fixed' ? 'warn' : '']]; },
      end: (a) => (a.code === 'open' ? ['warn', 'code'] : a.early === 'all' ? ['warn', 'less'] : a.partner === 'chat' ? ['warn', 'chat'] : a.partner === 'fixed' ? ['warn', 'fixed'] : a.nina !== 'sign' ? ['warn', 'nina'] : a.early === 'none' ? ['warn', 'slow'] : ['good', 'good']) },
    { id: 'spons', scene: 'deck', photo: 'skyline', help: 'event-organiser/find-sponsors-for-your-event', real: '/dashboard/events',
      cards: [
        ask('brand', [o('coffee'), o('sport'), o('five')]),
        ask('say', [o('clear'), o('love')]),
        ask('sent', [o('publish', { ava: 'publish' }), o('wait')]),
        ask('wish', [o('change', { ava: 'suggestChange' }), o('confirm', { ava: 'confirmTerms' })], { when: (a) => deal(a).yes }),
        ask('settle', [o('card'), o('bank')], { when: (a) => deal(a).yes }),
      ],
      vals: (a) => ({ money: b(SPONSOR), room: b(ROOFTOP), rest: b(ROOFTOP - SPONSOR), fee: b(SPONSOR * 0.05), big: b(40000) }),
      meters: (a, at) => { const d = deal(a), no = at === 'end' && d.state === 'asked'; return [[b(d.agreed ? SPONSOR : 0), good(d.agreed)], [b(d.rest), good(d.paid)], [w(no ? 'no' : d.state), d.state === 'paid' ? 'good' : no || d.state === 'list' || d.state === 'open' ? 'warn' : '']]; },
      end: (a) => (a.sent === 'wait' ? ['warn', 'unsent'] : a.brand === 'sport' ? ['warn', 'match'] : a.brand === 'five' ? ['warn', 'five'] : a.say === 'love' ? ['warn', 'vague'] : a.wish === 'confirm' ? ['warn', 'promise'] : a.settle === 'bank' ? ['warn', 'record'] : ['good', 'good']) },
    { id: 'run', scene: 'deck', photo: 'muaythai', help: 'run-your-event/manage-your-guest-list', real: '/dashboard/events',
      cards: [
        ask('accept', [o(30), o(60), o(75)]),
        ask('job', [o('list', { ava: 'runOfShow' }), o('chat', { ava: 'teamChat' })]),
        ask('news', [o('notify', { ava: 'notify' }), o('reminder'), o('hand')]),
        ask('thanks', [o('all'), o('see'), o('none')]),
        ask('once', [o('copy', { ava: 'duplicate' }), o('date'), o('fresh')]),
      ],
      vals: (a) => { const c = crowd(a); return { paid: c.paid, told: c.told }; },
      meters: (a) => { const c = crowd(a); return [[a.accept ? c.paid : null, a.accept ? (c.paid === 60 ? 'good' : 'warn') : ''], [a.news ? c.told : null, a.news ? (a.news === 'notify' ? 'good' : 'warn') : ''], [w(a.once || 'none'), a.once ? (a.once === 'copy' ? 'good' : a.once === 'date' ? 'warn' : '') : '']]; },
      end: (a) => (a.news === 'reminder' ? ['warn', 'parking'] : a.job === 'chat' ? ['warn', 'sound'] : a.accept !== 75 ? ['warn', 'chairs'] : a.news === 'hand' ? ['warn', 'some'] : a.thanks === 'see' ? ['warn', 'thanks'] : a.once === 'date' ? ['warn', 'mixed'] : a.thanks === 'none' || a.once === 'fresh' ? ['good', 'slow'] : ['good', 'good']) },
    { id: 'refund', scene: 'deck', photo: 'yoga', help: 'money/refunds-and-cancellations', real: '/dashboard/events',
      cards: [
        ask('rule', [o('days', { ava: 'refundDays', vars: { n: 7 } }), o('start', { ava: 'refundStart' }), o('none', { ava: 'refundNone' })]),
        ask('mali', [o('auto'), o('bank')], { when: (a) => a.rule !== 'none' }),
        ask('chai', [o('refund', { ava: 'cancelRefund' }), o('no'), o('half')], { when: (a) => a.rule !== 'start' }),
        ask('speaker', [o('move'), o('unpublish', { ava: 'unpublishEvent' }), o('quiet')]),
        ask('first', [o('write'), o('after')], { when: (a) => a.speaker === 'unpublish' }),
      ],
      vals: (a) => { const r = back(a); return { tickets: r.sold, given: b(r.given), price: b(TICKET) }; },
      meters: (a) => { const r = back(a); return [[a.rule ? r.sold : null, ''], [a.rule ? b(r.given) : null, warn(a.mali === 'bank')], [a.rule ? b(r.fee) : null, '']]; },
      end: (a) => (a.speaker === 'quiet' ? ['warn', 'quiet'] : a.first === 'after' ? ['warn', 'silent'] : a.mali === 'bank' ? ['warn', 'twice'] : a.speaker === 'unpublish' ? ['good', 'care'] : a.chai === 'half' ? ['warn', 'half'] : a.chai === 'no' ? ['good', 'strict'] : ['good', 'good']) },

    { id: 'club', scene: 'deck', photo: 'cycling', help: 'community-organiser/set-up-membership-tiers', real: '/dashboard/memberships',
      cards: [
        ask('who', [o('review', { ava: 'reviewRequests' }), o('free', { ava: 'joinFree' }), o('hide')]),
        ask('fee', [o('month', { ava: 'perMonth' }), o('once', { ava: 'oneTime' }), o('none')]),
        ask('stripe', [o('first'), o('later')], { when: (a) => a.fee !== 'none' }),
        ask('event', [o('add', { ava: 'communities' }), o('wait')]),
      ],
      vals: (a) => ({ people: club(a).people, month: b(CLUB), fee: b(500), room: b(5000) }),
      meters: (a) => { const c = club(a); return [[a.who ? c.people : null, a.who ? (a.who === 'review' ? 'good' : 'warn') : ''], [a.fee ? b(c.month) : null, a.fee ? (c.month ? 'good' : 'warn') : ''], [w(a.who === 'hide' ? 'hidden' : a.event === 'add' ? 'event' : 'empty'), a.who === 'hide' || a.event === 'wait' ? 'warn' : good(a.event)]]; },
      end: (a) => (a.who === 'hide' ? ['warn', 'hidden'] : a.who === 'free' ? ['warn', 'free'] : a.stripe === 'later' ? ['warn', 'unpaid'] : a.fee === 'none' ? ['warn', 'bill'] : a.fee === 'once' ? ['warn', 'once'] : a.event === 'wait' ? ['warn', 'empty'] : ['good', 'good']) },
    { id: 'members', scene: 'deck', photo: 'volleyball', help: 'community-organiser/approve-and-manage-members', real: '/dashboard/memberships',
      cards: [
        ask('mina', [o('instead', { ava: 'acceptInstead' }), o('anew')]),
        ask('card', [o('complete', { ava: 'completePayment' }), o('cash')], { when: (a) => a.mina !== 'anew' }),
        ask('ben', [o('move', { ava: 'moveToFree' }), o('refund', { ava: 'refund' }), o('delete', { ava: 'delete' })]),
        ask('leo', [o('block', { ava: 'block' }), o('message', { ava: 'delete' })]),
      ],
      vals: (a) => ({ n: inner(a).n, month: b(inner(a).month), fee: b(500) }),
      meters: (a) => { const m = inner(a); return [[m.n, warn(!m.n)], [b(m.month), warn(!m.month)], [w(a.leo === 'block' ? 'calm' : 'noisy'), a.leo ? (a.leo === 'block' ? 'good' : 'warn') : '']]; },
      end: (a) => (a.ben === 'delete' ? ['warn', 'gone'] : a.ben === 'refund' ? ['warn', 'ben'] : a.mina === 'anew' ? ['warn', 'mina'] : a.card === 'cash' ? ['warn', 'cash'] : a.leo === 'message' ? ['warn', 'leo'] : ['good', 'good']) },

    { id: 'page', scene: 'deck', photo: 'pilates', help: 'services/create-a-service-page', real: '/dashboard/offering',
      cards: [
        ask('what', [o('clear'), o('word'), o('none')]),
        ask('charge', [o('fixed', { ava: 'fixedFee' }), o('hourly', { ava: 'hourlyRate' }), o('request', { ava: 'priceOnRequest' })], { when: (a) => a.what !== 'none' }),
        ask('free', [o('weekend'), o('every'), o('none')]),
        { id: 'review', type: 'review', go: 'publish' },
      ],
      vals: (a) => ({ requests: found(a), job: b(8000), hour: b(2000) }),
      meters: (a, at) => [[a.what ? w(a.what === 'none' ? 'no' : at === 'end' ? 'yes' : 'soon') : null, a.what ? (a.what === 'none' ? 'warn' : good(at === 'end')) : ''], [a.charge ? { fixed: b(8000), hourly: b(2000), request: { ava: 'priceOnRequest' } }[a.charge] : null, '', a.charge === 'hourly' ? 'hour' : a.charge === 'fixed' ? 'job' : ''], [a.what ? found(a) : null, good(found(a) > 5)]],
      end: (a) => (a.what === 'none' ? ['warn', 'hidden'] : a.what === 'word' ? ['warn', 'vague'] : a.free === 'every' ? ['warn', 'busy'] : a.free === 'none' ? ['warn', 'second'] : ['good', a.charge === 'request' ? 'request' : 'good']) },
    { id: 'job', scene: 'deck', photo: 'skyline', help: 'services/receive-and-answer-requests', real: '/dashboard/talent',
      cards: [
        ask('rate', [o('hourly', { ava: 'hourly' }), o('fixed', { ava: 'fixed' }), o('free', { ava: 'free' })]),
        ask('same', [o('decline', { ava: 'declineJob' }), o('accept', { ava: 'accept' }), o('leave')]),
        ask('money', [o('ava'), o('cash'), o('later')], { when: (a) => a.rate !== 'free' }),
      ],
      vals: (a) => { const j = job(a); return { agreed: b(j.agreed), fee: b(j.fee), hour: b(2000), total: b(8000) }; },
      meters: (a) => { const j = job(a); return [[w({ decline: 'one', accept: 'two', leave: 'open' }[a.same] || 'ask'), a.same ? (a.same === 'decline' ? 'good' : 'warn') : ''], [a.rate ? b(j.agreed) : null, a.rate ? (a.rate === 'hourly' ? 'good' : 'warn') : ''], [a.rate ? b(j.paid) : null, a.money ? (a.money === 'ava' ? 'good' : 'warn') : '']]; },
      end: (a) => (a.same === 'accept' ? ['warn', 'two'] : a.rate === 'free' ? ['warn', 'free'] : a.rate === 'fixed' ? ['warn', 'cheap'] : a.money === 'later' ? ['warn', 'refused'] : a.same === 'leave' ? ['warn', 'waits'] : a.money === 'cash' ? ['warn', 'cash'] : ['good', 'good']) },

    { id: 'offer', scene: 'deck', photo: 'beach', help: 'brand/sponsorship-terms-and-payment', real: '/dashboard/sponsorships',
      cards: [
        ask('hold', [o('money'), o('soda')]),
        ask('want', [o('terms', { ava: 'conditions' }), o('message', { ava: 'message' }), o('none')]),
        ask('reach', [o('offer', { ava: 'offerToSponsor' }), o('wait')]),
        ask('more', [o('change', { ava: 'suggestChange' }), o('confirm', { ava: 'confirmTerms' }), o('decline', { ava: 'declineDeal' })], { when: (a) => a.hold === 'money' && a.reach !== 'wait' }),
        ask('settle', [o('ava'), o('cash')], { when: (a) => a.hold === 'money' && a.reach !== 'wait' && a.more !== 'decline' }),
      ],
      vals: (a) => ({ amount: b(offer(a)), first: b(10000), ask: b(15000), plan: b(12000), extra: b(3000) }),
      meters: (a, at) => {
        const both = a.more === 'confirm' || (a.more === 'change' && (at === 'settle' || at === 'end')), one = a.more === 'change' || at === 'more';
        return [[a.hold ? (a.hold === 'soda' ? w('talk') : b(offer(a))) : null, warn(a.hold === 'soda' || a.more === 'confirm')], [w(a.hold === 'soda' ? 'never' : a.more === 'decline' ? 'zero' : both ? 'both' : one ? 'one' : 'zero'), a.hold === 'soda' || a.more === 'decline' ? 'warn' : good(both)], [a.want ? w(a.want) : null, a.want ? (a.want === 'terms' ? 'good' : 'warn') : '']];
      },
      end: (a) => (a.reach === 'wait' ? ['warn', 'nobody'] : a.hold === 'soda' ? ['warn', 'soda'] : a.more === 'decline' ? ['warn', 'decline'] : a.settle === 'cash' ? ['warn', 'cash'] : a.want !== 'terms' ? ['warn', 'rival'] : a.more === 'confirm' ? ['warn', 'over'] : ['good', 'good']) },

    { id: 'ticket', scene: 'deck', photo: 'climbing', help: 'participants/book-an-event', real: '/explore',
      cards: [
        ask('find', [o('view', { ava: 'viewEvent' }), o('in', { ava: 'imIn' })]),
        ask('how', [o('account', { ava: 'signUp' }), o('guest', { ava: 'asGuest' })], { when: (a) => a.find !== 'in' }),
        ask('seats', [o('three'), o('one'), o('door')]),
        ask('pay', [o('now'), o('later')]),
      ],
      vals: (a) => ({ price: b(TICKET), total: b(3 * TICKET) }),
      meters: (a) => { const n = places(a), where = a.pay !== 'now' ? w('none') : a.how === 'guest' ? w('mail') : { ava: 'myBookings' }; return [[a.seats ? (a.pay === 'now' ? n : 0) : null, a.pay ? (a.pay === 'now' && n === 3 ? 'good' : 'warn') : ''], [a.seats ? b(n * TICKET) : null, ''], [where, good(a.pay === 'now')]]; },
      end: (a) => (a.pay === 'later' ? ['warn', a.how === 'guest' ? 'unpaidGuest' : 'unpaid'] : a.seats !== 'three' ? ['warn', 'one'] : a.find === 'in' ? ['warn', 'last'] : ['good', a.how === 'guest' ? 'mail' : 'good']) },
    { id: 'plans', scene: 'deck', photo: 'cycling', help: 'participants/manage-your-bookings', real: '/my-bookings',
      cards: [
        ask('friend', [o('pass', { ava: 'copyInvite' }), o('cancel', { ava: 'cancelBooking' }), o('leave')]),
        ask('moved', [o('keep'), o('cancel', { ava: 'cancelGetRefund' })], { when: (a) => a.friend !== 'cancel' }),
        ask('leo', [o('own'), o('same'), o('name')], { when: (a) => a.friend !== 'cancel' && a.moved !== 'cancel' }),
      ],
      vals: () => ({ price: b(TICKET), total: b(3 * TICKET) }),
      meters: (a) => { const out = a.friend === 'cancel' || a.moved === 'cancel', n = out ? 0 : (a.friend === 'leave' ? 2 : 3) - (a.leo === 'same' ? 1 : 0); return [[n, a.friend ? (n === 3 ? 'good' : 'warn') : ''], [b(out ? 3 * TICKET : 0), warn(out)], [w(out ? 'nobody' : a.leo || 'none'), a.leo ? (a.leo === 'own' ? 'good' : 'warn') : warn(out)]]; },
      end: (a) => (a.friend === 'cancel' ? ['warn', 'out'] : a.moved === 'cancel' ? ['warn', 'gone'] : a.leo === 'same' ? ['warn', 'same'] : a.leo === 'name' ? ['warn', 'name'] : a.friend === 'leave' ? ['warn', 'chair'] : ['good', 'good']) },
    { id: 'ask', scene: 'deck', photo: 'business', help: 'participants/book-an-event', real: '/my-bookings',
      cards: [
        ask('full', [o('request', { ava: 'request' }), o('later')]),
        ask('hotel', [o('wait'), o('book')], { when: (a) => a.full !== 'later' }),
        ask('pay', [o('now', { ava: 'acceptedPayNow' }), o('weekend'), o('door')], { when: (a) => a.full !== 'later' }),
      ],
      vals: () => ({ price: b(1200) }),
      meters: (a, at) => { const st = a.full === 'later' || !a.full ? 'none' : a.pay === 'now' ? 'confirmed' : at === 'pay' || a.pay ? 'accepted' : 'requested'; return [[st === 'none' ? w('none') : { ava: st }, st === 'confirmed' ? 'good' : warn(a.full === 'later')], [b(a.pay === 'now' ? 1200 : 0), ''], [w(a.pay === 'now' ? 'yes' : a.full === 'later' || (a.pay && a.pay !== 'now') ? 'no' : 'notyet'), a.pay === 'now' ? 'good' : warn(a.pay || a.full === 'later')]]; },
      end: (a) => (a.full === 'later' ? ['warn', 'never'] : a.pay === 'weekend' ? ['warn', 'late'] : a.pay === 'door' ? ['warn', 'door'] : a.hotel === 'book' ? ['warn', 'luck'] : ['good', 'good']) },
  ];

  const PATHS = [
    { id: 'event', photo: 'business', parts: { start: ['open', 'paid', 'draft', 'publish', 'team'], more: ['sell', 'spons', 'refund', 'door', 'run'] } },
    { id: 'venue', parts: { all: ['venue', 'answer', 'floor'] } },
    { id: 'club', photo: 'cycling', parts: { all: ['club', 'members'] } },
    { id: 'service', photo: 'pilates', parts: { all: ['page', 'job'] } },
    { id: 'brand', photo: 'beach', parts: { all: ['offer'] } },
    { id: 'guest', photo: 'climbing', parts: { all: ['ticket', 'plans', 'ask'] } },
  ];
  // The order of the paths is also the order of "Next level".
  const all = G.LEVELS.concat(MORE);
  G.LEVELS.length = 0;
  for (const p of PATHS) for (const id of Object.values(p.parts).flat()) G.LEVELS.push(Object.assign(all.find((l) => l.id === id), { path: p.id }));
  Object.assign(G, { PATHS, sale, deal, back, crowd, club, inner, found, job, places });
  if (typeof module !== 'undefined') module.exports = G;
})(typeof window === 'undefined' ? globalThis : window);
