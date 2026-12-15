// Turns the game state into a page. All text goes through esc(); players can type a name.
(function () {
  const G = window.Game, L = window.AVA_LABELS.labels, S = window.STRINGS;
  const $ = (id) => document.getElementById(id);
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NAMES = { en: 'English', th: 'ไทย', ar: 'العربية', my: 'မြန်မာ' };
  const q = new URLSearchParams(location.search);
  const wanted = (q.get('lang') || '').toLowerCase().split('-')[0];
  const testing = S[wanted] && S[wanted].status === 'test';
  const offered = Object.keys(S).filter((l) => S[l].status !== 'test' || testing);
  let lang = offered.includes(wanted) ? wanted
    : (navigator.languages || []).map((l) => l.toLowerCase().split('-')[0]).find((l) => offered.includes(l)) || 'en';

  let state = G.start(1);
  let past = [];
  let lastType = null;
  let warned = 0;
  let toastTimer, nameTimer;
  // Hints and messages are not steps: going back should always change something you can see.
  const core = (x) => JSON.stringify({ ...x, toast: null, note: null, showMe: false });
  const NEXT_FOCUS = { 'p-idea': 'p-day-fri', 'p-city': 'p-cap-null', keep: 'menu' };
  const phone = window.matchMedia('(max-width: 859px)');

  const t = (k, v) => {
    let s = S[lang].t[k];
    if (s === undefined) s = S.en.t[k];
    if (s === undefined) { if (!warned++) console.error('Missing text: ' + k); s = k; }
    return s.replace(/\{(\w+)\}/g, (m, n) => (v && n in v ? v[n] : m));
  };
  const ava = (k) => L[lang][k];
  // Sentences may contain [label]; show AVA's own words in bold.
  const say = (k, v) => esc(t(k, v)).replace(/\[(\w+)\]/g, (m, n) => `<b class="label">${esc(ava(n))}</b>`);
  const clock = (h) => `${h}:00`;

  // The coming Friday, Saturday and Sunday.
  const DATES = (() => {
    const d = new Date();
    const sat = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (((6 - d.getDay() + 7) % 7) || 7), 12);
    const plus = (n) => { const x = new Date(sat); x.setDate(x.getDate() + n); return x; };
    return { fri: plus(-1), sat, sun: plus(1) };
  })();
  const dayName = (d) => new Intl.DateTimeFormat((lang === 'en' ? 'en-GB' : lang) + '-u-nu-latn', { weekday: 'short', day: 'numeric', month: 'short' }).format(DATES[d]);

  function act(a) {
    const before = state;
    const next = G.step(state, a);
    if (next === before) return;
    const typing = a.type === 'set' && a.typing;
    if (!(typing && lastType === 'typing:' + a.field) && core(next) !== core(before)) past.push(before);
    lastType = typing ? 'typing:' + a.field : a.type;
    state = next;
    showToast(next.toast);
    if (typing) { refreshWhileTyping(); return; }
    render(before.phase !== state.phase || before.round !== state.round);
  }
  function showToast(key) {
    clearTimeout(toastTimer);
    $('toast').hidden = true;
    $('toast').textContent = '';
    if (!key) return;
    requestAnimationFrame(() => {
      $('toast').hidden = false;
      $('toast').textContent = ava(key);
      toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
    });
  }
  function undo() {
    if (!past.length) return;
    const phase = state.phase;
    state = { ...past.pop(), toast: null, note: null, showMe: false };
    showToast(null);
    lastType = null;
    render(phase !== state.phase);
  }

  // --- pieces -----------------------------------------------------------
  const btn = (id, action, text, cls = '', data = '') => `<button type="button" id="${id}" data-a="${action}" class="${cls}" ${data}>${text}</button>`;
  const statusLine = () => {
    const n = G.missing(state.form);
    const saved = state.form.name.trim() || state.form.day ? `<span class="saved">✓ ${esc(ava('saved'))}</span> ` : '';
    return saved + (n === 0 ? `<span class="ok">${esc(ava('ready'))}</span>` : esc(n === 1 ? ava('missingOne') : ava('missingMany').replace('{n}', n)));
  };

  function neighbourCards() {
    const r = G.ROUNDS[state.round];
    const list = r.neighbours.concat(state.late === 'more' ? [r.late] : []);
    const g = state.invited ? G.guests(state).rows : [];
    return `<ul class="cards">${list.map((n) => {
      const row = g.find((x) => x.id === n.id);
      const facts = [];
      if (n.from) facts.push(`<li class="f-from">${esc(t('from', { t: clock(n.from) }))}</li>`);
      if (n.until) facts.push(`<li class="f-until">${esc(t('until', { t: clock(n.until) }))}</li>`);
      if (facts.length < 2) facts.push(`<li class="f-people">${esc(n.people === 1 ? t('alone1') : t('people', { n: n.people }))}</li>`);
      const reply = row ? `<p class="reply ${row.comes ? 'yes' : 'no'}">${esc(row.comes ? t('coming') : t('why.' + row.why))}</p>` : '';
      return `<li class="card">${window.drawFace(n.id)}<div><h3>${esc(t(n.id))}</h3><ul class="facts">${facts.join('')}</ul>${reply}</div></li>`;
    }).join('')}</ul>`;
  }

  // The same facts in one line each, for the bar that stays on screen on phones.
  function shortFacts() {
    const r = G.ROUNDS[state.round];
    return r.neighbours.concat(state.late === 'more' ? [r.late] : []).map((n) => {
      const f = [n.from && t('from', { t: clock(n.from) }), n.until && t('until', { t: clock(n.until) }), n.people > 1 && t('people', { n: n.people })];
      const row = state.invited && G.guests(state).rows.find((x) => x.id === n.id);
      const reply = row ? `<span class="reply ${row.comes ? 'yes' : 'no'}">${esc(row.comes ? t('coming') : t('why.' + row.why))}</span>` : esc(f.filter(Boolean).join(' · '));
      return `<li><b>${esc(t(n.id))}</b>: ${reply}</li>`;
    }).join('');
  }

  function form() {
    const f = state.form, r = G.ROUNDS[state.round];
    const idea = t('name' + state.activity[0].toUpperCase() + state.activity.slice(1));
    const pill = (field, value, text, on) => `<button type="button" class="pill" id="p-${field}-${value}" aria-pressed="${on}" data-a="set" data-field="${field}" data-value="${value === null ? '' : value}">${esc(text)}</button>`;
    const caps = [null].concat(state.round === 1 ? [4, 6, 9, 12] : [4, 8, 10, 15]);
    return `<div class="field" id="field-name"><label for="in-name">${esc(ava('eventName'))} <span class="req" aria-hidden="true">*</span></label>
<input id="in-name" data-in="name" maxlength="80" autocomplete="off" value="${esc(f.name)}">${f.name.trim() ? '' : `<button type="button" class="pill" id="p-idea" data-a="set" data-field="name" data-value="${esc(idea)}">${esc(t('use', { x: idea }))}</button>`}</div>
<div class="field" id="field-when"><h3>${esc(ava('when'))} <span class="req" aria-hidden="true">*</span></h3>
<p class="sub" id="l-day">${esc(ava('date'))}</p><div class="pills" role="group" aria-labelledby="l-day">${G.DAYS.map((d) => pill('day', d, dayName(d), f.day === d)).join('')}</div>
<p class="sub" id="l-time">${esc(ava('startTime'))}</p><div class="pills" role="group" aria-labelledby="l-time">${r.times.map((h) => pill('time', h, clock(h), f.time === h)).join('')}</div>
${f.time ? `<p class="endrow">${esc(ava('end'))}: <b>${clock(f.time + 1)}</b></p>${f.timeMoved ? `<p class="sub">${esc(t('endNote'))}</p>` : ''}` : ''}</div>
<div class="field" id="field-where"><label for="in-city">${esc(ava('where'))} <span class="req" aria-hidden="true">*</span></label>
<div class="two"><span class="fixed">${esc(t('thailand'))}</span><select id="in-city" data-in="city" aria-label="${esc(ava('selectCity'))}">${G.CITIES.map((c) => `<option value="${c}" ${f.city === c ? 'selected' : ''}>${esc(t(c))}</option>`).join('')}</select></div>
${G.target(state) === 'field-where' && state.round === 1 && state.phase === 'compose' ? `<button type="button" class="pill" id="p-city" data-a="seen" data-field="citySeen">✓ ${esc(t(f.city))}</button>` : ''}</div>
<div class="field" id="field-cap"><h3 id="l-cap">${esc(ava('capacity'))}</h3><div class="pills" role="group" aria-labelledby="l-cap">${caps.map((c) => pill('cap', c, c === null ? `${t('emptyField')} = ${ava('unlimited')}` : c, f.cap === c && (f.capSeen || !!state.live))).join('')}</div></div>
<p class="more">${esc(t('optionalMore'))}</p>`;
  }

  const SCREENS = {
    menu: () => `<nav class="menu">${['overview', 'events', 'chats'].map((k) => (k === 'events' ? btn('openEvents', 'openEvents', esc(ava(k)), 'row') : `<span class="row off">${esc(ava(k))}</span>`)).join('')}</nav>`,
    events: () => `<div class="bar"><h2>${esc(ava('events'))}</h2>${btn('create', 'create', '+ ' + esc(ava('create')), 'go')}</div><div class="blank" aria-hidden="true"></div>`,
    compose: () => `<div class="bar"><h2>${esc(ava('create'))}</h2><span class="badge">${esc(ava('draft'))}</span></div>${form()}
<div class="foot"><p id="status" role="status">${statusLine()}</p>${btn('publish', 'publish', esc(ava('publish')), 'go wide')}</div>`,
    share: () => `<div class="share">${state.reopened ? '' : `<h2>${esc(ava('liveTitle'))}</h2>`}<p class="name"><bdi>${esc(state.live.name)}</bdi></p>
${btn('copy', 'copy', esc(state.copied ? '✓ ' + ava('linkCopied') : ava('copyLink')), 'go wide')}${btn('closeShare', 'closeShare', esc(ava('close')), 'plain wide')}</div>`,
    list: () => `<div class="bar"><h2>${esc(ava('events'))}</h2></div><article class="event"><div class="bar"><h3><bdi>${esc(state.live.name)}</bdi></h3>${btn('menu', 'menu', '<span aria-hidden="true">•••</span>', 'dots', `aria-label="${esc(ava('editEvent'))} / ${esc(ava('unpublishEvent'))}" aria-expanded="${state.menu}"`)}</div>
${state.menu ? `<div class="drop">${btn('edit', 'edit', esc(ava('editEvent')), 'row')}${btn('unpublish', 'unpublish', esc(ava('unpublishEvent')), 'row')}</div>` : ''}
<p>${esc(dayName(state.live.day))}, <bdi>${clock(state.live.time)}–${clock(state.live.time + 1)}</bdi><br>${esc(t(state.live.city))}<br>${esc(ava('capacity'))}: ${state.live.cap === null ? esc(ava('unlimited')) : state.live.cap}</p>
<span class="badge live">${esc(ava('publishedBadge'))}</span> ${btn('openShare', 'openShare', esc(ava('publicPage')), 'link')}</article>`,
    edit: () => `<div class="bar"><h2>${esc(ava('editEvent'))}</h2>${btn('leaveEdit', 'leaveEdit', esc(ava('back')), 'link')}</div>${form()}
<div class="foot">${btn('save', 'save', esc(ava('saveChanges')), 'go wide')}</div>`,
  };

  function recap() {
    const g = G.guests(state), e = G.ending(state);
    return `<section class="recap"><h2 id="recapTitle" tabindex="-1">${esc(t('end.' + e))}</h2>
<p>${esc(e === 'empty' ? t('emptyWhy') : t('total', { n: g.total }))}${g.standing ? ' ' + esc(t('standing', { n: g.standing })) : ''}</p>
<ul class="who">${g.rows.map((r) => `<li class="${r.comes ? 'yes' : 'no'}">${window.drawFace(r.id)}<b>${esc(t(r.id))}</b><span>${esc(r.comes ? t('came') : t('why.' + r.why))}</span></li>`).join('')}${g.strangers ? `<li>${window.drawFace('other')}<b>${esc(t('strangers', { n: g.strangers }))}</b></li>` : ''}</ul>
<h3>${esc(t('learned'))}</h3><ul class="learn">${[1, 2, 3, 4].map((i) => `<li>${say('learn' + i)}</li>`).join('')}</ul>
<div class="next">${state.round === 1 ? btn('alone', 'round', esc(t('tryAlone')), 'go wide', 'data-value="2"') : ''}
<a id="real" class="${state.round === 1 ? 'plain' : 'go'} wide" href="https://www.ava-fit.com/dashboard/events" target="_blank" rel="noopener">${esc(t('real'))}</a><p class="small">${say('realNote')}</p>
${btn('again', 'again', esc(t('changeOne')), 'plain wide')}${btn('restart', 'round', esc(t('startAgain')), 'link', `data-value="1"`)}
<a class="link" href="https://www.ava-fit.com/help/event-organiser/create-an-event" target="_blank" rel="noopener">${esc(t('guide'))}</a></div></section>`;
  }

  function scene() {
    const s = state, r = G.ROUNDS[s.round];
    const done = s.phase === 'recap';
    const g = s.live ? G.guests(s) : null;
    const coming = done ? g.rows.filter((x) => x.comes) : [];
    const street = s.phase === 'intro' ? [] : (done ? g.rows.filter((x) => !x.comes) : r.neighbours);
    const form = ['compose', 'edit'].includes(s.phase);
    return window.drawScene({
      activity: s.activity, live: !!s.live, street, roof: coming, strangers: done ? g.strangers : 0, open: done,
      crop: form && phone.matches, look: s.note === 'draftInvite',
      label: esc(t('scene', { x: t(s.live ? 'sceneLive' : s.activity ? 'sceneDraft' : 'sceneNone') })),
    });
  }

  function sceneButtons() {
    const s = state;
    if (s.phase === 'intro') return `<div class="choices" id="choices">${['yoga', 'music', 'supper'].map((a) => btn('pick-' + a, 'pick', window.drawProp(a) + `<span>${esc(t(a))}</span>`, 'choice', `data-value="${a}"`)).join('')}</div>`;
    if (s.phase === 'meet') return btn('meetDone', 'meetDone', esc(t('meetDone')), 'go wide');
    if (s.phase === 'list' && s.invited) return btn('doors', 'doors', esc(t('doors')), (G.target(s) === 'doors' ? 'warm' : 'plain') + ' wide');
    if (!s.invited && ((s.phase === 'compose' && G.complete(s.form)) || s.phase === 'share' || s.phase === 'list')) return btn('invite', 'invite', esc(t('invite')), 'warm wide');
    return '';
  }

  function refreshWhileTyping() {
    const st = $('status'), line = statusLine();
    if (st && st.dataset.line !== line) { st.innerHTML = line; st.dataset.line = line; }
    $('back').disabled = !past.length;
    clearTimeout(nameTimer);
    // Wait until the player stops typing before the guide moves on.
    nameTimer = setTimeout(() => {
      const c = coachText();
      if ($('coach').innerHTML !== c) $('coach').innerHTML = c;
      $('sceneButtons').innerHTML = sceneButtons();
      ring();
    }, 1200);
  }
  const coachText = () => { const c = G.coach(state); if (!c) return ''; const cap = state.live && state.live.cap; return say(c, { n: G.seats(state), cap: cap === null ? ava('unlimited') : cap }); };

  function ring() {
    document.querySelectorAll('.here').forEach((e) => e.classList.remove('here'));
    if (state.round !== 1 && !state.showMe) return null;
    const el = $(G.target(state));
    if (!el || state.phase === 'intro') return null;
    el.classList.add('here');
    return el;
  }
  // On a phone the next field can be off screen: bring it just under the guide.
  function point(force) {
    const el = ring();
    if (!el || $('guide').contains(el)) return;
    if (!force && !['compose', 'edit'].includes(state.phase)) return;
    const stuck = (e) => e && getComputedStyle(e).position === 'sticky';
    const foot = document.querySelector('.foot');
    const top = stuck($('guide')) ? $('guide').getBoundingClientRect().height + 24 : 16;
    const bottom = stuck(foot) && !foot.contains(el) ? Math.min(innerHeight, foot.getBoundingClientRect().top) : innerHeight;
    const b = el.getBoundingClientRect();
    if (b.top >= top - 8 && b.top + Math.min(b.height, 140) <= bottom) return;
    window.scrollTo({ top: scrollY + b.top - top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function render(moved) {
    clearTimeout(nameTimer);
    const focusId = document.activeElement && document.activeElement.id;
    const s = state;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('title') + ' · AVA';
    $('title').textContent = t('title');
    $('sub').textContent = t('sub');
    $('ribbon').textContent = t('ribbon');
    $('langLabel').textContent = t('language');
    $('lang').innerHTML = offered.map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${NAMES[l]}</option>`).join('');
    $('draftText').textContent = S[lang].status === 'reviewed' ? '' : t('draftText');
    $('back').textContent = t('backStep');
    $('back').disabled = !past.length;
    $('show').textContent = t('showMe');
    $('show').hidden = s.round === 1 || s.phase === 'recap' || s.phase === 'intro';
    $('scene').innerHTML = scene();
    $('coach').innerHTML = coachText();
    $('coach').hidden = !$('coach').innerHTML;
    $('sceneButtons').innerHTML = sceneButtons();
    const facts = !['intro', 'recap'].includes(s.phase);
    $('facts').hidden = !facts;
    if (facts) {
      $('factsTitle').textContent = t('neighbours');
      $('roof').textContent = t('roof', { city: t(G.HOME), n: G.seats(s) });
      $('factsBody').innerHTML = neighbourCards();
      const rows = s.invited ? G.guests(s).rows : [], yes = rows.filter((x) => x.comes).length;
      $('shortTitle').textContent = t('neighbours') + (s.invited ? `  ✓ ${yes}  ✕ ${rows.length - yes}` : '');
      $('shortBody').innerHTML = `<li>${esc($('roof').textContent)}</li>` + shortFacts();
    }
    $('short').hidden = !(['compose', 'edit'].includes(s.phase) || (s.phase === 'list' && s.invited));
    if (moved) $('short').open = false;
    const scr = SCREENS[s.phase];
    $('phone').hidden = !scr;
    if (scr) { $('phoneTitle').textContent = t('practiceAva'); $('screen').innerHTML = scr(); }
    $('recap').innerHTML = s.phase === 'recap' ? recap() : '';
    $('dialog').innerHTML = s.dialog ? `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dlg"><h2 id="dlg">${esc(ava('unpublishEvent'))}</h2><p>${say('unpublish')}</p>${btn('keep', 'keep', esc(ava('keepPublished')), 'go wide')}</div>` : '';
    $('dialog').hidden = !s.dialog;
    $('main').inert = !!s.dialog;
    document.querySelector('header').inert = !!s.dialog;
    document.body.dataset.phase = s.phase;
    if (s.dialog) $('keep').focus();
    else if (moved) { window.scrollTo(0, 0); const h = s.phase === 'recap' ? $('recapTitle') : $('coach'); h.focus({ preventScroll: true }); }
    else if (focusId && $(focusId)) $(focusId).focus({ preventScroll: true });
    else if ($(NEXT_FOCUS[focusId])) $(NEXT_FOCUS[focusId]).focus({ preventScroll: true });
    else if (focusId) $('coach').focus({ preventScroll: true });
    point(false);
  }

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-a]');
    if (!b) return;
    const d = b.dataset;
    let value = d.value;
    if (d.a === 'round' || d.field === 'time') value = Number(value);
    if (d.field === 'cap') value = value === '' ? null : Number(value);
    if (d.a === 'seen') return act({ type: 'seen', field: d.field });
    act({ type: d.a, field: d.field, value });
  });
  document.addEventListener('input', (ev) => {
    if (ev.target.dataset.in === 'name') act({ type: 'set', field: 'name', value: ev.target.value, typing: true });
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.dataset.in === 'city') act({ type: 'set', field: 'city', value: ev.target.value });
    if (ev.target.id === 'lang') { lang = ev.target.value; render(false); }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && state.dialog) act({ type: 'keep' }); });
  $('back').addEventListener('click', undo);
  $('show').addEventListener('click', () => { act({ type: 'showMe' }); point(true); });
  phone.addEventListener('change', () => { $('scene').innerHTML = scene(); });
  render(false);
})();
