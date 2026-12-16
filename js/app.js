// Shows the game. The rules are in game.js, the drawings in city.js and room.js, the words in i18n/.
(function () {
  const G = window.Game, L = window.AVA_LABELS.labels, S = window.STRINGS;
  const SITE = 'https://www.ava-fit.com';
  // Where the game's files are, so that it works in any folder, also at an address like /learn without a slash at the end.
  const HERE = (document.currentScript || {}).src, file = (f) => (HERE ? new URL('../' + f, HERE).href.split('?')[0] + new URL(HERE).search : f);
  const NAMES = { en: 'English', th: 'ไทย', zh: '中文', ja: '日本語', ko: '한국어', id: 'Bahasa Indonesia', ms: 'Bahasa Melayu', fil: 'Filipino', vi: 'Tiếng Việt', my: 'မြန်မာ', km: 'ភាសាខ្មែរ', hi: 'हिन्दी', de: 'Deutsch', ar: 'العربية' };
  const $ = (id) => document.getElementById(id);
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const phone = window.matchMedia('(max-width: 859px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const played = new Set();
  let lang = 'en', state = G.start(), path = '', shown = '', nudge = false, changed = 0, dive = 0;
  const kept = {}; // levels you left, so that leaving one by accident loses nothing

  // ---------- words ----------
  const raw = (k) => { const s = S[lang].t[k]; return s === undefined ? S.en.t[k] : s; };
  const has = (k) => S.en.t[k] !== undefined;
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, n) => (v && n in v ? v[n] : m));
  const t = (k, v) => { const s = raw(k); if (s === undefined) { console.error('Missing text: ' + k); return k; } return fill(s, v); };
  const ava = (k) => L[lang][k] || L.en[k];
  const rich = (k, v) => esc(t(k, v)).replace(/\[(\w+)\]/g, (m, n) => `<b>${esc(ava(n))}</b>`).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const plain = (k, v) => t(k, v).replace(/\[(\w+)\]/g, (m, n) => ava(n)).replace(/\*/g, '');
  const num = (n) => new Intl.NumberFormat(lang + '-u-nu-latn').format(n);
  const money = (n) => '⁦฿' + num(n) + '⁩';
  const clock = (h) => h + ':00';

  // ---------- pictures ----------
  const P = { back: 'M19 12H5M11 6l-6 6 6 6', go: 'M5 12h14M13 6l6 6-6 6', check: 'M5 12.5l4.5 4.5L19 7.500', pen: 'M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3.500 3.500L8.500 19zM14.500 6l3.500 3.500', undo: 'M4 9h11a5 5 0 0 1 0 10h-4M8 5L4 9l4 4', out: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', book: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13', stop: 'M12 8v5M12 16.500v.01M10.300 4.200L2.800 17.300A2 2 0 0 0 4.500 20.300h15a2 2 0 0 0 1.700-3L13.700 4.200a2 2 0 0 0-3.400 0z', spark: 'M12 3l2 6.200a2 2 0 0 0 1.300 1.300L21 12l-5.700 1.500a2 2 0 0 0-1.300 1.300L12 21l-2-6.200a2 2 0 0 0-1.300-1.300L3 12l5.700-1.500A2 2 0 0 0 10 9.200z', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', zoom: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20M10.500 8v5M8 10.500h5' };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  const photo = (n) => `<img class="ph-${n}" src="${(window.PHOTOS || {})[n] || file(`assets/${n}.webp`)}" alt="" draggable="false">`;
  // Sixty places, and the people who are too many.
  const places = (full, over = 0, lost = 0) => {
    const dot = (i, c) => `<circle cx="${10 + Math.floor(i / 5) * 13 + (i >= 60 ? 8 : 0)}" cy="${10 + (i % 5) * 13}" r="4.300" fill="${c}"/>`;
    const many = over + lost, w = 164 + (many ? 10 + Math.ceil(many / 5) * 13 : 0);
    return `<svg class="places" viewBox="0 0 ${w} 73" width="${w}" height="73" aria-hidden="true"><rect x="1" y="1" width="161" height="71" rx="12" fill="none" stroke="#7A6885"/>${Array.from({ length: 60 }, (_, i) => dot(i, i < full ? '#06E9A3' : '#43354A')).join('')}${Array.from({ length: many }, (_, i) => dot(60 + i, i < over ? '#FFB959' : '#FF5C7A')).join('')}</svg>`;
  };

  // ---------- numbers and words of one level ----------
  const show = (x) => (x === null || x === undefined ? '–' : typeof x === 'number' ? num(x) : x.b !== undefined ? money(x.b) : x.ava ? ava(x.ava) : t(`${state.level}.w.${x.w}`));
  const numbers = (a) => {
    const l = G.level(state);
    if (l && l.vals) return Object.fromEntries(Object.entries(l.vals(a)).map(([k, x]) => [k, show(x)]));
    const p = G.pay(a), n = G.night(a), d = G.door(a), b = G.booking(a), f = G.floor(a);
    return { guests: num(state.level === 'floor' ? f.guests : p.guests), price: money(state.level === 'paid' ? p.price : G.TICKET), booked: num(state.level === 'door' ? d.booked : n.booked), cap: num(n.cap), missed: num(n.missed), over: num(n.over), inside: num(d.inside), off: num(d.off), away: num(d.away), requests: num(G.requests(a)), rent: money(b.rent), founders: money(G.RENT.founders), yoga: money(G.RENT.yoga), film: money(G.RENT.film), studio: money(G.STUDIO), seats: num(f.seats), groups: num(f.groups), come: num(f.come), n: state.pick };
  };
  const BOTH = (k) => `${state.level}.${k}`;
  const optKey = (c, x) => `${state.level}.${c.id}.${x.v}`;
  function title(c, x) {
    if (x.ava) return fill(ava(x.ava), x.vars);
    if (x.raw) return x.raw;
    if (x.key) return t(BOTH(x.key));
    if (has(optKey(c, x))) return plain(optKey(c, x), numbers(G.answers(state)));
    return c.id === 'time' ? clock(x.v) : c.id === 'price' ? money(x.v) : num(x.v);
  }
  const note = (c, x, v) => (state.level === 'open' && c.id === 'what' ? ava({ event: 'eventOrganiserIs', venue: 'venueIs', brand: 'brandIs' }[x.v]) : has(optKey(c, x) + '.n') ? plain(optKey(c, x) + '.n', v) : '');

  // Three numbers for each level: [label, value, small note, tone].
  function meters(a) {
    const none = '–', v = numbers(a), m = (i, value, small, tone) => ({ label: t(BOTH('m' + i)), value, small: small === undefined ? (has(BOTH(`m${i}.n`)) ? plain(BOTH(`m${i}.n`), v) : '') : small, tone });
    const l = G.level(state);
    if (l.meters) return l.meters(a, state.done ? 'end' : G.card(state).id).map(([x, tone, small], i) => m(i + 1, show(x), small ? t(BOTH(`m${i + 1}.${small}`)) : undefined, tone));
    switch (state.level) {
      case 'open': {
        const n = (a.what ? 1 : 0) + (a.kind === 'pick' ? 1 : 0) + (a.city && a.city !== 'empty' ? 1 : 0);
        return [m(1, `⁦${n} / 3⁩`, '', n === 3 ? 'good' : ''), m(2, a.what ? ava({ event: 'eventOrganiser', venue: 'venue', brand: 'brand' }[a.what]) : t('open.nothing'), '', a.what && a.what !== 'event' ? 'warn' : ''), m(3, '0')];
      }
      case 'paid': {
        const p = G.pay(a), shut = a.card === 'later';
        return p.price ? [m(1, num(shut ? 0 : p.guests), undefined, shut || p.guests < 60 ? 'warn' : 'good'), m(2, money(shut ? 0 : p.sales), undefined, shut ? 'warn' : ''), m(3, money(shut ? 0 : p.fee))] : [m(1, none), m(2, none), m(3, none)];
      }
      case 'publish': {
        const n = G.night(a), zero = a.moved === 'unpublish', full = zero ? 0 : n.booked;
        if (!a.time) return [m(1, none, ''), m(2, none, ''), m(3, '', places(0))];
        const inRoom = Math.min(full, 60);
        return [m(1, num(full), n.missed && !zero ? t('publish.missed', { n: num(n.missed) }) : t(G.published(state) ? 'publish.m1.b' : 'publish.m1.n'), zero || n.over ? 'warn' : full === n.cap ? 'good' : ''), m(2, money(full * G.TICKET), undefined, zero ? 'warn' : ''), m(3, n.over && !zero ? t('publish.m3.over', { n: num(n.over) }) : t('publish.m3.fit', { n: num(inRoom) }), places(inRoom, zero ? 0 : n.over), n.over && !zero ? 'warn' : '')];
      }
      case 'team': {
        const x = G.access(a), say = (k) => t('team.a.' + k), tone = (k, good) => (!a.how ? '' : (k === good) || (good === 'yes' && k === 'one') ? 'good' : 'warn');
        return [m(1, a.how ? say(x.events) : none, '', tone(x.events, 'yes')), m(2, a.how ? say(x.money) : none, '', tone(x.money, 'no')), m(3, a.how ? say(x.payout) : none, '', tone(x.payout, 'no'))];
      }
      case 'door': {
        const d = G.door(a);
        return [m(1, num(d.inside), undefined, 'good'), m(2, num(d.off), undefined, d.off ? 'warn' : ''), m(3, num(d.away), undefined, d.away ? 'warn' : '')];
      }
      case 'venue': {
        const r = G.requests(a), e = G.evening(a);
        return [m(1, a.spaces ? num(r) : none, undefined, a.times === 'hours' ? 'warn' : r > 4 ? 'good' : ''), m(2, e ? money(e) : a.price === 'ask' ? t('venue.m2.ask') : none), m(3, a.spaces ? num({ whole: 1, rooms: 3, both: 4 }[a.spaces]) : none, '')];
      }
      case 'answer': {
        const b = G.booking(a), who = t(b.who ? 'answer.friday.' + b.who : 'answer.m1.none');
        return [m(1, who, b.studio ? t('answer.m1.two') : '', b.who ? 'good' : ''), m(2, money(b.rent)), m(3, money(b.paid), undefined, b.paid ? 'good' : a.pay ? 'warn' : '')];
      }
      default: {
        const f = G.floor(a);
        return a.layout ? [m(1, num(f.seats), t('floor.m1.n', { n: num(f.open.length) })), m(2, num(f.come), t('floor.m2.n', { n: num(f.groups) }), f.come >= 25 && a.layout === 'mixed' ? 'good' : f.come < f.guests ? 'warn' : ''), m(3, money(f.income))] : [m(1, none, ''), m(2, none, ''), m(3, none)];
      }
    }
  }

  // ---------- parts of the page ----------
  const pen = () => icon('pen', 'pen');
  const answered = (big) => {
    const a = G.answers(state), list = G.deck(state).slice(0, state.at), fact = [];
    list.forEach((c, i) => {
      if (!(c.id in a) && c.type !== 'tables') return;
      let word, small = '';
      if (c.type === 'ask') { const x = G.options(state, c).find((y) => y.v === a[c.id]); if (!x) return; word = title(c, x); small = note(c, x, numbers(a)); } else if (c.type === 'tables') word = t('floor.m1.n', { n: num(G.floor(a).open.length) }); else word = plain('floor.mine.w', { n: a.mine }).split(/[.。]/)[0];
      fact.push(big ? `<button type="button" class="fact" data-do="goto" data-at="${i}"><span><b>${esc(word)}</b>${small ? `<small>${esc(small)}</small>` : ''}</span>${pen()}</button>` : `<button type="button" class="chip" data-do="goto" data-at="${i}" aria-label="${esc(word)}. ${esc(t('back'))}"><span>${esc(word)}</span>${pen()}</button>`);
    });
    if (big && state.level === 'publish') fact.push(`<div class="fact"><span><b>${esc(t('event.date'))}</b><small>${esc(t('event.place'))}</small></span></div>`, `<div class="fact"><span><b>${money(G.TICKET)}</b><small>${esc(ava('tickets'))}</small></span></div>`);
    return fact.length ? `<div class="${big ? 'facts' : 'chips'}" role="group" aria-label="${esc(t('your'))}">${fact.join('')}</div>` : '';
  };

  function why() {
    const c = G.card(state), v = numbers(G.answers(state));
    if (!c) return '';
    if (state.stop) return `<p class="why stop">${icon('stop')}<span>${state.stop === 'selectOne' ? esc(ava('selectOne')) : rich('stop.' + state.stop)}</span></p>`;
    if (nudge) return `<p class="why stop">${icon('stop')}<span>${rich('pickOne')}</span></p>`;
    if (c.type === 'tables') { const f = G.floor(G.answers(state)); return `<p class="why ${f.exitBlocked ? 'stop' : ''}">${icon(f.exitBlocked ? 'stop' : 'check')}<span>${rich(f.exitBlocked ? 'floor.tables.exit' : 'floor.tables.ok', v)}</span></p>`; }
    if (state.pick === null) return '';
    if (c.type === 'seat') return `<p class="why">${icon('check')}<span>${rich('floor.mine.w', v)}</span></p>`;
    const x = G.options(state).find((y) => y.v === state.pick), key = c.id === 'kind' && state.pick === 'pick' ? 'open.kind.pick.w' : x && optKey(c, x) + '.w';
    return x && has(key) ? `<p class="why"><span>${rich(key, v)}</span></p>` : '';
  }

  function question() {
    const c = G.card(state), v = numbers(G.answers(state)), head = `<h1 id="q" tabindex="-1">${rich(BOTH(c.id + '.q'), v)}</h1><p class="sub">${rich(BOTH(c.id + '.s'), v)}</p>`;
    if (c.type === 'review') return { head, body: answered(true) };
    if (c.type !== 'ask') return { head, body: `<div id="why" aria-live="polite">${why()}</div>${legend(c)}` };
    const opts = G.options(state).map((x) => { const small = note(c, x, v), on = state.pick === x.v; return `<button type="button" class="ans" data-do="pick" data-v="${esc(x.v)}" aria-pressed="${on}"><span><b>${esc(title(c, x))}</b>${small ? `<small>${esc(small)}</small>` : ''}</span><i>${icon('check')}</i></button>`; }).join('');
    return { head, body: `<div class="opts" role="group" aria-labelledby="q">${opts}</div><div id="why" aria-live="polite">${why()}</div>` };
  }
  const legend = (c) => `<div class="legend" aria-hidden="true">${(c.type === 'tables' ? ['free', 'off'] : ['free', 'taken', 'mine']).map((k) => `<span class="${k}"><i></i>${esc(t('floor.l.' + k))}</span>`).join('')}</div>`;

  // Something to look at when a level is over.
  const MENU = { event: ['overview', 'events', 'marketInsights', 'chats', 'partners', 'sponsorships', 'transactions', 'guestLists'], venue: ['overview', 'events', 'marketInsights', 'bookings', 'chats', 'transactions', 'venues', 'guestLists'] };
  MENU.brand = MENU.event;
  function visual(a, good) {
    if (state.level === 'open') return `<div class="menu" role="group" aria-label="${esc(t('open.menu'))}"><small>${esc(t('open.menu'))}</small>${MENU[a.what].map((k) => `<span>${esc(ava(k))}</span>`).join('')}</div>`;
    if (state.level === 'paid' && good) { const p = G.pay(a); return `<dl class="bill"><div><dt>${esc(t('paid.r1'))}</dt><dd>${money(p.sales)}</dd></div><div><dt>${esc(t('paid.r2'))}</dt><dd class="mint">${money(p.sales)}</dd></div><div><dt>${esc(t('paid.r3'))}</dt><dd>${money(p.fee)}</dd></div></dl><p class="tiny">${esc(t('paid.r.note'))}</p>`; }
    if (state.level === 'door') { const d = G.door(a); return places(d.inside, d.off, d.away); }
    return '';
  }
  function ending() {
    const a = G.answers(state), [tone, id] = G.ending(state), l = G.level(state), v = numbers(a), link = (href, ic, k) => `<a class="link" href="${SITE}${href}" target="_blank" rel="noopener">${icon(ic)}<span>${esc(t(k))}</span><span class="vh"> (${esc(t('newTab'))})</span></a>`;
    return {
      head: `<h1 id="q" tabindex="-1" class="${tone}">${rich(BOTH(`end.${id}`), v)}</h1><p class="sub">${rich(BOTH(`end.${id}.s`), v)}</p>`,
      body: `${visual(a, tone === 'good')}<h2>${esc(t('remember'))}</h2><ul class="keep">${[1, 2, 3].map((i) => `<li>${icon('check')}<span>${rich(BOTH('l' + i))}</span></li>`).join('')}</ul><div class="links">${link(l.real, 'out', 'real')}${link('/help/' + l.help, 'book', 'guide')}<button type="button" class="link" data-do="again">${icon('undo')}<span>${esc(t('again'))}</span></button></div>`,
    };
  }

  function dock() {
    const a = G.answers(state), now = meters(a), c = G.card(state);
    const before = c && state.pick !== null ? meters(G.answers({ ...state, pick: null })) : now;
    const cells = now.map((m, i) => { const old = before[i].value, moved = old !== m.value && m.value !== '–' && /[1-9]/.test(old); return `<div class="meter ${m.tone || ''}" aria-atomic="true"><span class="lab">${esc(m.label)}</span><strong>${esc(m.value)}</strong><span class="small">${moved ? `<s>${esc(t('was', { x: old }))}</s>` : m.small && m.small[0] === '<' ? m.small : esc(m.small || '')}</span></div>`; }).join('');
    let main;
    if (!c) { const n = G.next(state); main = n ? `<button type="button" class="go" data-do="next">${n.scene !== G.level(state).scene ? icon('zoom') : ''}<span>${esc(t(n.scene !== G.level(state).scene ? 'zoom' : 'next'))}</span>${icon('go', 'flip')}</button>` : `<button type="button" class="go" data-do="path" data-path="${G.level(state).path}"><span>${esc(t('home'))}</span>${icon('grid')}</button>`; } else {
      const last = state.at === G.deck(state).length - 1, wait = c.type !== 'review' && state.pick === null;
      main = `<button type="button" class="go" data-do="use" aria-disabled="${wait}">${c.type === 'review' ? icon('spark') : ''}<span>${esc(c.go ? ava(c.go) : t(last ? 'see' : 'use'))}</span>${c.type === 'review' ? '' : icon('go', 'flip')}</button>`;
    }
    return `<div class="meters" aria-live="polite">${cells}</div><div class="acts"><button type="button" class="ghost" data-do="back">${c ? icon('back', 'flip') : pen()}<span>${esc(t(c ? 'back' : 'change'))}</span></button>${main}</div>`;
  }

  // ---------- scenes ----------
  function scene(arrive) {
    const box = $('scene'), l = G.level(state), kind = l ? l.scene : 'home', tall = phone.matches, key = kind + (kind === 'city' ? tall : '');
    document.body.dataset.scene = kind;
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.className = '';
      if (kind === 'city') { const c = window.City.ground(tall); box.innerHTML = `<div>${c.far}</div><div id="under"></div><div>${c.near}</div><div class="veil"></div><div id="over"></div>`; } else box.innerHTML = '<div class="glow"><i></i><i></i><i></i></div>';
    }
    if (kind === 'city') {
      const a = G.answers(state), end = G.ending(state), o = { arrive, tag: t('house.name') };
      if (l.id === 'venue') Object.assign(o, { asks: G.requests(a), lit: state.done ? (end[0] === 'good' ? 1 : 0.5) : 0.12 * Object.keys(a).length, open: state.done, amber: !!end && end[0] === 'warn' });
      else { const b = G.booking(a), who = b.who, win = who ? [['founders', 'yoga', 'film'].indexOf(who)] : null; if (b.studio || (G.card(state) || {}).id === 'studio' && a.studio !== 'no') win.push(3); Object.assign(o, { asks: 3, win, lit: who ? 1 : 0.3, open: true, amber: !!end && end[0] === 'warn' }); }
      const c = window.City.live(tall, o);
      $('under').innerHTML = c.under; $('over').innerHTML = c.top;
    }
  }
  function plan() {
    const a = G.answers(state), c = G.card(state), id = c ? c.id : 'end', f = G.floor(a.layout ? a : { ...a, layout: 'mixed' }), chosen = !!a.layout;
    const taken = id === 'rule' && state.pick !== null || id === 'end' || (id === 'mine' && state.pick !== null);
    const tables = f.all.map((x) => {
      const off = f.off.includes(x.n), who = taken ? f.taken[x.n] : undefined;
      let st = off ? 'off' : who === 'mine' ? 'mine' : who ? 'taken' : 'free';
      if (!off && !who && x.n === G.EXIT_TABLE && ['tables', 'end', 'rule'].includes(id)) st = 'alarm';
      if (id === 'mine' && state.pick === null && !off) st = x.s >= c.size ? 'lit' : 'small';
      const words = [t('floor.table', { n: num(x.n), s: num(x.s) })];
      if (off) words.push(t('floor.offsale')); else if (st === 'small') words.push(t('floor.small')); else if (who) words.push(t(who === 'mine' ? 'floor.l.mine' : 'floor.l.taken'));
      return { t: x, state: st, filled: who === 'mine' ? 3 : who || 0, label: esc(words.join(', ')), press: id === 'tables' || (id === 'mine' && !off && x.s >= c.size) };
    });
    return `<div class="plan ${chosen ? '' : 'ghosted'}">${window.Room.draw({ tables, words: { bar: esc(t('floor.bar')), stage: esc(t('floor.stage')), in: esc(t('floor.in')), exit: esc(t('floor.exit')) }, open: !f.exitBlocked || !chosen })}</div>`;
  }

  // ---------- pages ----------
  const row = (l, i) => `<li><button type="button" class="row" data-do="open" data-level="${l.id}"><span class="no">${played.has(l.id) ? icon('check') : i + 1}</span><span class="tx"><b>${esc(t(l.id + '.t'))}</b><small>${esc(t(l.id + '.d'))}</small>${l.preview ? `<span class="idea">${esc(t('preview'))}</span>` : ''}</span><span class="vh">${played.has(l.id) ? esc(t('played')) : ''}</span>${icon('go', 'flip')}</button></li>`;
  const cityArt = () => { const c = window.City.ground(true), v = window.City.live(true, { asks: 7, lit: 0.9, open: true }); return `<div class="art cityart" aria-hidden="true">${c.far}${v.under}${c.near}${v.top}</div>`; };
  const deckArt = () => `<div class="art deckart" aria-hidden="true">${['yoga', 'hyrox', 'padel'].map((x) => `<div>${photo(x)}</div>`).join('')}<div>${photo('business')}<span><b>${esc(t('event.name'))}</b>${esc(t('event.date'))}, ${clock(19)}</span></div></div>`;
  const art = (p) => (p.id === 'event' ? deckArt() : p.id === 'venue' ? cityArt() : `<div class="art photoart" aria-hidden="true">${photo(p.photo)}</div>`);
  const levelsOf = (p) => G.LEVELS.filter((l) => l.path === p.id);
  // First page: six kinds of people. One tap, then only the levels for that job.
  function home() {
    const way = (p) => { const n = levelsOf(p), did = n.filter((l) => played.has(l.id)).length; return `<li class="${p.id === 'event' || p.id === 'venue' ? 'big' : ''}"><button type="button" class="way" data-do="path" data-path="${p.id}">${art(p)}<span class="info"><b class="name">${rich('path.' + p.id)}</b><span>${rich(`path.${p.id}.s`)}</span><span class="count">${did === n.length ? icon('check') : ''}${esc(t('levels', { n: num(n.length) }))}${did === n.length ? `<span class="vh">, ${esc(t('played'))}</span>` : ''}</span></span>${icon('go', 'flip')}</button></li>`; };
    return `<div class="home"><div class="hi"><h1 id="q" tabindex="-1">${rich('home.q')}</h1><p class="sub">${rich('home.hint')}</p></div><ul class="ways">${G.PATHS.map(way).join('')}</ul></div>`;
  }
  function pathPage() {
    const p = G.PATHS.find((x) => x.id === path), n = levelsOf(p), parts = Object.entries(p.parts);
    return `<div class="hub"><div class="side-art">${art(p)}<div class="info"><h1 id="q" tabindex="-1">${rich('path.' + p.id)}</h1><p class="sub">${rich(`path.${p.id}.s`)}</p><button type="button" class="link" data-do="home">${icon('back', 'flip')}<span>${esc(t('paths'))}</span></button></div></div>
<div class="lists">${parts.map(([k, ids]) => `<section>${k === 'all' ? '' : `<h2>${esc(t('part.' + k))}</h2>`}<ol>${ids.map((id) => row(n.find((l) => l.id === id), n.findIndex((l) => l.id === id))).join('')}</ol></section>`).join('')}</div></div>`;
  }
  const FAN = { club: ['running', 'beach', 'padel', 'climbing'], service: ['running', 'hyrox', 'yoga', 'cycling'], brand: ['yoga', 'volleyball', 'running', 'skyline'], guest: ['beach', 'volleyball', 'running', 'skyline'] };
  function levelPage() {
    const l = G.level(state), q = state.done ? ending() : question(), chips = state.done || G.card(state).type === 'review' ? '' : answered(false);
    const badge = l.preview ? `<span class="idea">${esc(t('preview'))}</span>` : '';
    if (l.scene === 'deck') {
      const fan = (FAN[l.path] || ['yoga', 'hyrox', 'running', 'padel']).map((x) => (x === l.photo ? 'business' : x));
      return `<div class="table">${fan.map((x) => `<div class="fan" aria-hidden="true">${photo(x)}</div>`).join('')}<article class="card ${state.done ? 'over' : ''}" id="card"><div class="face">${photo(l.photo)}${chips}<div class="text">${q.head}${q.body}</div></div></article></div>`;
    }
    return `<div class="split ${l.scene}"><div class="head">${badge}${q.head}</div>${l.scene === 'room' ? `<figure id="plan">${plan()}</figure>` : '<div class="gap"></div>'}<div class="panel">${chips}${q.body}</div></div>`;
  }
  function top() {
    const l = G.level(state), n = l ? G.deck(state).length : 0;
    $('home').setAttribute('aria-label', 'AVA. ' + t('paths'));
    $('where').innerHTML = l ? `<b>${esc(t(l.id + '.t'))}</b><span class="pips" role="img" aria-label="${Math.min(state.at + 1, n)} / ${n}">${Array.from({ length: n }, (_, i) => `<i class="${state.done || i < state.at ? 'did' : i === state.at ? 'cur' : ''}"></i>`).join('')}</span>` : '';
    $('practice').textContent = t('practice');
    $('lang').innerHTML = mark(lang);
    $('lang').title = NAMES[lang];
    $('lang').setAttribute('aria-label', `${ava('selectLanguage')}: ${NAMES[lang]} (${lang.toUpperCase()})`);
    $('langs').setAttribute('aria-label', ava('selectLanguage'));
    rows().forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
  }

  function render(focus) {
    const key = [state.level || 'p-' + path, state.at, state.done, lang].join();
    if (key === shown) { if (state.level) patch(); return; }
    const was = shown.split(',')[0], page = state.level || 'p-' + path; shown = key; nudge = false; changed = performance.now();
    if (state.done) played.add(state.level);
    document.title = (state.level ? t(state.level + '.t') + ' · ' : path ? plain('path.' + path) + ' · ' : '') + t('title') + (address() ? ' · AVA' : '');
    top(); scene(state.done);
    $('main').innerHTML = state.level ? levelPage() : path ? pathPage() : home();
    $('main').classList.toggle('new', was !== page);
    $('dock').hidden = !state.level;
    $('dock').innerHTML = state.level ? dock() : '';
    settle();
    if (focus) { window.scrollTo(0, 0); $('q').focus({ preventScroll: true }); }
  }
  // On a phone the building stands right under the question, however long the question is.
  function settle() {
    const gap = document.querySelector('.gap');
    $('scene').style.top = gap && phone.matches ? `${gap.offsetTop + $('main').offsetTop - innerWidth * 0.47}px` : '';
  }
  // After a choice only the parts that answer it change, so nothing jumps and the keyboard stays in place.
  function patch() {
    document.querySelectorAll('.ans').forEach((b) => b.setAttribute('aria-pressed', String(state.pick) === b.dataset.v));
    if ($('why')) $('why').innerHTML = why();
    const on = document.activeElement, inDock = $('dock').contains(on) && on.dataset.do, table = on && on.dataset && on.dataset.n;
    const fresh = document.createElement('div'); fresh.innerHTML = dock();
    const now = $('dock').querySelectorAll('.meter');
    fresh.querySelectorAll('.meter').forEach((m, i) => { now[i].className = m.className; if (now[i].innerHTML !== m.innerHTML) now[i].innerHTML = m.innerHTML; });
    $('dock').querySelector('.acts').replaceWith(fresh.querySelector('.acts'));
    if (inDock) $('dock').querySelector(`[data-do="${inDock}"]`).focus();
    if ($('plan')) { $('plan').innerHTML = plan(); if (table) { const g = $('plan').querySelector(`[data-n="${table}"]`); if (g && g.tabIndex === 0) g.focus(); } }
    if (document.body.dataset.scene === 'city') scene(false);
    // The answer to a tap must never hide behind the bar at the bottom.
    const w = $('why');
    if (w && w.textContent.trim()) { const d = w.getBoundingClientRect().bottom + 16 - $('dock').getBoundingClientRect().top; if (d > 0 && getComputedStyle($('dock')).position === 'sticky') scrollBy({ top: d, behavior: calm.matches ? 'auto' : 'smooth' }); }
  }

  // ---------- what the player does ----------
  const leave = (next) => { if (state.level && state.level !== next && (state.at > 0 || state.pick !== null)) kept[state.level] = state; };
  const enter = (id) => { leave(id); if (kept[id]) { state = kept[id]; delete kept[id]; } else state = G.step(state, id ? { type: 'open', level: id } : { type: 'home' }); };
  const stay = () => { clearTimeout(dive); $('main').classList.remove('leave'); $('scene').classList.remove('dive'); };
  const address = () => state.level || (path ? 'for-' + path : '');
  const isPath = (h) => G.PATHS.some((p) => 'for-' + p.id === h);
  function act(a) {
    const before = state, from = address();
    stay();
    if (a.type === 'open') { if (kept[a.level] && kept[a.level].done) delete kept[a.level]; enter(a.level); }
    else if (a.type === 'home' || a.type === 'path') { path = a.path || ''; enter(''); } else { if (a.type === 'back' && state.at === 0) { leave(''); path = G.level(state).path; } state = G.step(state, a); }
    if (state.level) path = G.level(state).path;
    nudge = a.type === 'use' && state === before && !!G.card(state);
    if (from !== address()) history.pushState(null, '', address() ? '#' + address() : location.pathname + location.search);
    render(from !== address() || before.at !== state.at || before.level !== state.level || before.done !== state.done);
  }
  function onward() {
    const n = G.next(state);
    if (n.scene === G.level(state).scene || calm.matches) { act({ type: 'open', level: n.id }); return; }
    const r = window.City.roof(phone.matches);
    $('scene').style.transformOrigin = `${r.x * 100}% ${r.y * 100}%`;
    $('scene').classList.add('dive'); $('main').classList.add('leave'); $('dock').hidden = true;
    dive = setTimeout(() => act({ type: 'open', level: n.id }), 800);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (!b || (e.detail && performance.now() - changed < 450)) return; // the second half of a double click
    const d = b.dataset;
    if (d.do === 'next') onward();
    else if (d.do === 'pick') act({ type: 'pick', v: G.options(state).find((x) => String(x.v) === d.v).v });
    else if (d.do === 'table') act({ type: 'table', n: +d.n });
    else act({ type: d.do, level: d.level, path: d.path, at: d.at === undefined ? undefined : +d.at });
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('g[data-do]')) { e.preventDefault(); e.target.closest('g').dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  const follow = () => { const id = location.hash.slice(1), was = address(); stay(); if (address() !== id) { enter(G.LEVELS.some((l) => l.id === id) ? id : ''); path = state.level ? G.level(state).path : isPath(id) ? id.slice(4) : ''; } $('dock').hidden = !state.level; render(true);
    const b = !state.level && was && was !== address() && document.querySelector(`[data-level="${was}"],[data-path="${was.slice(4)}"]`);
    if (b) b.focus(); // back where the player came from
  };
  window.addEventListener('popstate', follow);
  window.addEventListener('hashchange', follow);
  phone.addEventListener('change', () => { if (state.level) { scene(false); settle(); } });
  window.addEventListener('resize', settle);

  // ---------- languages ----------
  // The same menu as in AVA: a flag and the code in capitals, then the language's own name.
  // AVA remembers the language under this name in the browser. At ava-fit.com/learn both share it.
  const KEPT = 'ava-language';
  const mark = (l) => `<span class="mark"><img src="${(window.FLAGS || {})[l] || file(`assets/flags/${l}.svg`)}" alt="" width="20" height="20" draggable="false"><span>${l.toUpperCase()}</span></span>`;
  const rows = () => [...$('langs').children];
  const opened = () => !$('langs').hidden;
  function toggle(open, focus) {
    $('langs').hidden = !open; $('lang').setAttribute('aria-expanded', String(open));
    if (open) {
      $('langs').style.maxHeight = `${innerHeight - $('lang').getBoundingClientRect().bottom - 24}px`;
      const on = rows().find((b) => b.dataset.lang === lang); on.focus({ preventScroll: true });
      $('langs').scrollTop = on.offsetTop + on.offsetHeight - $('langs').clientHeight + 4;
    } else if (focus) $('lang').focus();
  }
  const load = (l) => new Promise((ok) => {
    if (S[l]) { ok(true); return; }
    const s = document.createElement('script');
    s.src = file(`i18n/${l}.js`); s.onload = () => ok(!!S[l]); s.onerror = () => { s.remove(); ok(false); };
    document.head.append(s);
  });
  let wish = '';
  async function speak(l) {
    wish = l;
    const got = await load(l);
    if (wish !== l) return false; // another language was chosen while this one was loading
    if (got) lang = l;
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    render(false);
    return got;
  }
  async function choose(l) {
    toggle(false, true);
    if (!(await speak(l))) return;
    try { localStorage.setItem(KEPT, l); } catch { /* the browser keeps nothing: the choice counts for this visit */ }
    const u = new URL(location.href);
    if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); history.replaceState(history.state, '', u); }
  }
  $('langs').innerHTML = Object.keys(NAMES).map((l) => `<button type="button" role="menuitemradio" tabindex="-1" data-lang="${l}">${mark(l)}<span lang="${l}">${NAMES[l]}</span>${icon('check')}</button>`).join('');
  $('lang').addEventListener('click', () => toggle(!opened(), true));
  $('lang').addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); toggle(true); } });
  $('langs').addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) choose(b.dataset.lang); });
  $('langs').addEventListener('pointermove', (e) => { const b = e.target.closest('[data-lang]'); if (b && e.pointerType === 'mouse') b.focus({ preventScroll: true }); });
  $('langs').addEventListener('keydown', (e) => {
    const all = rows(), i = all.indexOf(document.activeElement), n = all.length;
    const to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all[to].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); toggle(false, true); }
    else if (e.key === 'Tab') toggle(false, true);
    else if (/^[a-z]$/i.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) { const k = e.key.toLowerCase(), b = [...all.slice(i + 1), ...all.slice(0, i + 1)].find((x) => x.dataset.lang[0] === k || NAMES[x.dataset.lang][0].toLowerCase() === k); if (b) b.focus(); }
  });
  document.addEventListener('pointerdown', (e) => { if (opened() && !e.target.closest('.langbox')) toggle(false); });
  window.addEventListener('resize', () => { if (opened()) toggle(false); });
  const asked = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
  let saved = ''; try { saved = localStorage.getItem(KEPT) || ''; } catch { /* nothing kept */ }
  const mine = (navigator.languages || []).map((l) => l.toLowerCase().split('-')[0].replace(/^tl$/, 'fil')).find((l) => NAMES[l]);
  const first = location.hash.slice(1);
  if (G.LEVELS.some((l) => l.id === first)) { state = G.step(state, { type: 'open', level: first }); path = G.level(state).path; } else if (isPath(first)) path = first.slice(4);
  speak(NAMES[asked] ? asked : NAMES[saved] ? saved : mine || 'en');
})();
