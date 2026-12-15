// The rules of the game. No page code in here, so every rule can be tested on its own.
(function (root) {
  const ROUNDS = {
    1: {
      times: [17, 18, 19], seats: 6, guessedCity: 'bangkok',
      neighbours: [
        { id: 'mali', people: 1, from: 18 },
        { id: 'chai', people: 1, until: 19 },
        { id: 'nok', people: 3, until: 19 },
        { id: 'ben', people: 5, from: 19 },
      ],
      late: { id: 'ploy', people: 3, seats: 9 },
      endings: { 17: 'small', 18: 'street', 19: 'lively' },
    },
    2: {
      times: [16, 17, 18, 19], seats: 10, guessedCity: 'phuket',
      neighbours: [
        { id: 'suda', people: 4, until: 18 },
        { id: 'fah', people: 1, from: 17, until: 19 },
        { id: 'leo', people: 2, from: 18 },
        { id: 'dao', people: 5, from: 19 },
      ],
      late: { seats: 8 },
      endings: { 16: 'small', 17: 'early', 18: 'small', 19: 'lively' },
    },
  };
  const HOME = 'bangkok';
  const CITIES = ['bangkok', 'chiangmai', 'phuket'];
  const DAYS = ['fri', 'sat', 'sun'];

  const blankForm = (round) => ({ name: '', day: null, time: null, city: ROUNDS[round].guessedCity, cap: null, capSeen: false, citySeen: false, timeMoved: false });

  const start = (round = 1) => ({
    round, phase: 'intro', activity: null, form: blankForm(round), live: null,
    copied: false, invited: false, late: null, menu: false, dialog: null, toast: null, note: null, showMe: false,
    booked: [], lateSeats: null, benchFine: false, reopened: false,
  });

  const missing = (f) => (f.name.trim() ? 0 : 1) + (f.day ? 0 : 1); // name and day; the time has its own message
  const complete = (f) => !!(f.name.trim() && f.day && f.time);
  const dirty = (s) => !!s.live && ['name', 'day', 'time', 'city', 'cap'].some((k) => s.form[k] !== s.live[k]);

  // Seats that really exist on the roof right now.
  const seats = (s) => (s.lateSeats || ROUNDS[s.round].seats);

  // Who comes, given what guests can see (the live event, never unsaved edits).
  function guests(s) {
    const r = ROUNDS[s.round];
    const ev = s.live;
    const list = r.neighbours.concat(s.late === 'more' ? [r.late] : []);
    const has = (n) => s.booked.includes(n.id);
    // As in AVA, lowering the number of spots never cancels a booking that was already made.
    let left = (ev.cap === null ? Infinity : ev.cap) - list.filter(has).reduce((a, n) => a + n.people, 0);
    const rows = list.map((n) => {
      let why = null;
      if (ev.city !== HOME) why = 'city';
      else if (ev.day !== 'sat') why = 'day';
      else if (n.from && ev.time < n.from) why = 'early';
      else if (n.until && ev.time + 1 > n.until) why = 'late';
      else if (!has(n) && n.people > left) why = 'full';
      if (!why && !has(n)) left -= n.people;
      return { id: n.id, people: n.people, comes: !why, why };
    });
    const booked = rows.filter((x) => x.comes).reduce((a, x) => a + x.people, 0);
    // More spots than seats: word spreads, strangers book too, some of them stand.
    const real = seats(s);
    const strangers = booked > 0 ? Math.max(0, Math.min(ev.cap === null ? real + 4 : ev.cap, real + 4) - real) : 0;
    const total = strangers ? Math.max(booked, real + strangers) : booked;
    return { rows, booked, strangers: total - booked, total, standing: Math.max(0, total - real) };
  }

  const coming = (s) => guests(s).rows.filter((x) => x.comes).map((x) => x.id);

  function ending(s) {
    const g = guests(s);
    if (!g.booked) return 'empty';
    if (g.standing) return 'crowded';
    if (g.rows.some((x) => x.why === 'full' && x.people <= seats(s) - g.booked)) return 'turnedAway';
    return ROUNDS[s.round].endings[s.live.time];
  }

  const NEXT = {
    pick: (s, a) => ({ ...s, activity: a.value, phase: 'meet' }),
    meetDone: (s) => ({ ...s, phase: 'menu' }),
    openEvents: (s) => ({ ...s, phase: 'events' }),
    create: (s) => ({ ...s, phase: 'compose' }),
    set: (s, a) => {
      const form = { ...s.form, [a.field]: a.value };
      if (a.field === 'time' && s.form.time && s.form.time !== a.value) form.timeMoved = true;
      if (a.field === 'cap') form.capSeen = true;
      if (a.field === 'city') form.citySeen = true;
      return { ...s, form };
    },
    seen: (s, a) => ({ ...s, form: { ...s.form, [a.field]: true } }),
    publish: (s) => {
      if (!s.form.name.trim()) return { ...s, toast: 'addTitle' };
      if (!s.form.day) return { ...s, note: 'needDay' };
      if (!s.form.time) return { ...s, note: 'needTime' };
      return { ...s, live: { ...s.form, timeMoved: false }, phase: 'share', toast: 'published' };
    },
    copy: (s) => ({ ...s, copied: true, toast: 'linkCopied' }),
    closeShare: (s) => ({ ...s, phase: 'list', note: s.reopened ? null : 'closedShare' }),
    openShare: (s) => ({ ...s, phase: 'share', menu: false, reopened: true }),
    invite: (s) => {
      if (!s.live) return { ...s, note: 'draftInvite' };
      if (!s.copied) return { ...s, note: 'noLink' };
      const late = s.round === 1 ? 'more' : s.live.city !== HOME ? 'city' : 'fewer';
      const cap = s.live.cap;
      // Round 1 always needs a real edit, whatever number was chosen before.
      const lateSeats = late === 'more' ? (cap === 9 ? 12 : 9) : late === 'fewer' ? ROUNDS[2].late.seats : null;
      const next = { ...s, invited: true, phase: 'list' };
      next.booked = coming(next); // Ploy writes after the first bookings are in
      return { ...next, late, lateSeats, benchFine: late === 'fewer' && cap !== null && cap <= lateSeats };
    },
    menu: (s) => ({ ...s, menu: !s.menu }),
    edit: (s) => ({ ...s, phase: 'edit', menu: false, form: { ...s.live } }),
    leaveEdit: (s) => ({ ...s, phase: 'list', note: dirty(s) ? 'notSaved' : null, form: { ...s.live } }),
    save: (s) => {
      if (!s.form.name.trim()) return { ...s, toast: 'addTitle' };
      if (!dirty(s)) return { ...s, phase: 'list', note: 'sameLive' };
      const next = { ...s, live: { ...s.form, timeMoved: false }, phase: 'list', toast: 'published', note: 'savedLive' };
      if (!s.invited) return next;
      const before = coming(s);
      const after = coming(next);
      const people = guests(next).rows.filter((x) => s.booked.includes(x.id) && x.comes).reduce((a, x) => a + x.people, 0);
      if (s.form.day !== s.live.day || s.form.time !== s.live.time) next.note = 'savedMoved';
      else if (before.some((id) => !after.includes(id))) next.note = 'savedLost';
      else if (next.live.cap !== null && next.live.cap < people) next.note = 'savedFewer';
      return { ...next, booked: after };
    },
    unpublish: (s) => ({ ...s, menu: false, dialog: 'unpublish' }),
    keep: (s) => ({ ...s, dialog: null }),
    doors: (s) => ({ ...s, phase: 'recap' }),
    again: (s) => ({ ...s, phase: 'edit', form: { ...s.live } }),
    showMe: (s) => ({ ...s, showMe: true }),
    round: (s, a) => start(a.value),
  };
  const ALLOWED = {
    pick: ['intro'], meetDone: ['meet'], openEvents: ['menu'], create: ['events'], publish: ['compose'],
    set: ['compose', 'edit'], seen: ['compose', 'edit'], copy: ['share'], closeShare: ['share'], openShare: ['list'],
    invite: ['compose', 'share', 'list'], menu: ['list'], edit: ['list'], leaveEdit: ['edit'], save: ['edit'],
    unpublish: ['list'], doors: ['list'], again: ['recap'],
  };

  function step(s, a) {
    if (!NEXT[a.type]) throw new Error('Unknown action ' + a.type);
    if (ALLOWED[a.type] && !ALLOWED[a.type].includes(s.phase)) return s;
    if (a.type === 'doors' && !s.invited) return s;
    if (a.type === 'invite' && s.invited) return s;
    return NEXT[a.type]({ ...s, toast: null, note: null, showMe: false }, a);
  }

  // Is the late change dealt with in what guests can see?
  function lateDone(s) {
    if (!s.late) return false;
    if (s.late === 'city') return s.live.city === HOME;
    if (s.late === 'more') return s.live.cap === s.lateSeats;
    return s.live.cap !== null && s.live.cap <= s.lateSeats;
  }

  // Anything else in the live event that will spoil the evening.
  function problem(s) {
    if (s.live.city !== HOME) return 'city';
    if (s.live.day !== 'sat') return 'day';
    if (s.live.cap === null || s.live.cap > seats(s)) return 'cap';
    return null;
  }

  // Where to look next. It names a place on the screen, never which choice is best.
  function target(s) {
    if (s.dialog) return 'keep';
    const f = s.form;
    switch (s.phase) {
      case 'intro': return 'choices';
      case 'meet': return 'meetDone';
      case 'menu': return 'openEvents';
      case 'events': return 'create';
      case 'compose':
        if (!f.name.trim()) return 'field-name';
        if (!f.day || !f.time) return 'field-when';
        if (!f.citySeen) return 'field-where';
        if (!f.capSeen) return 'field-cap';
        return 'publish';
      case 'share': return s.invited ? 'closeShare' : s.copied ? 'invite' : 'copy';
      case 'list':
        if (!s.invited) return s.copied ? 'invite' : 'openShare';
        if (lateDone(s) && !problem(s)) return 'doors';
        return s.menu ? 'edit' : 'menu';
      case 'edit': {
        if (!f.name.trim()) return 'field-name';
        if (dirty(s)) return 'save';
        const wrong = s.late && !lateDone(s) ? (s.late === 'city' ? 'city' : 'cap') : problem(s);
        return { city: 'field-where', day: 'field-when', cap: 'field-cap' }[wrong] || 'field-when';
      }
      default: return null;
    }
  }

  // Which sentence the guide says.
  function coach(s) {
    if (s.dialog) return 'unpublish';
    if (s.note) return s.note;
    if (s.phase === 'intro') return 'intro' + s.round;
    if (s.phase === 'meet') return 'meet' + s.round;
    if (s.phase === 'recap') return null;
    if (s.phase === 'share' && s.invited) return 'shareDone';
    if (s.phase === 'edit' && !s.form.name.trim()) return 'field-name';
    if (s.round === 2 && !s.showMe && !s.invited && s.live && s.phase !== 'edit') return 'alone.live';
    if (s.round === 2 && !s.showMe && s.phase !== 'list') return s.phase === 'edit' ? 'alone.edit' : 'alone';
    if (s.phase === 'list' && s.invited) {
      if (!lateDone(s)) return 'late.' + s.late;
      if (problem(s)) return 'fix.' + problem(s);
      return s.benchFine ? 'benchFine' : 'readyDoors';
    }
    if (s.phase === 'menu' || s.phase === 'events') return s.phase;
    const t = target(s);
    if (t === 'publish') return 'draftReady';
    if (s.phase === 'share') return s.copied ? 'copied' : 'share';
    if (s.phase === 'list') return s.copied ? 'copied' : 'shareAgain';
    if (s.phase === 'edit') return t === 'save' ? 'edit.save' : t === 'field-where' ? 'edit.where' : t === 'field-cap' ? 'edit.cap' : problem(s) === 'day' ? 'edit.day' : 'edit.any';
    return t;
  }

  const api = { ROUNDS, CITIES, DAYS, HOME, start, step, missing, complete, problem, dirty, seats, guests, ending, target, coach, lateDone };
  root.Game = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
