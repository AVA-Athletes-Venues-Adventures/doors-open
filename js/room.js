// The floor plan: one room seen from above. Tables can be tapped when a question is about them.
(function () {
  const N = (v) => +v.toFixed(1);
  // Where the chairs stand around a table.
  function chairs(t) {
    if (!t.w) {
      const r = { 2: 25, 4: 31, 6: 38 }[t.s];
      return Array.from({ length: t.s }, (_, i) => { const a = (i / t.s) * 2 * Math.PI + (t.s === 4 ? Math.PI / 4 : t.s === 2 ? 0 : Math.PI / 6); return [N(t.x + r * Math.cos(a)), N(t.y + r * Math.sin(a))]; });
    }
    return Array.from({ length: t.s }, (_, i) => [t.x - 42 + (i % 4) * 28, t.y + (i < 4 ? -27 : 27)]);
  }
  const top = (t) => (t.w ? `<rect class="top" x="${t.x - 56}" y="${t.y - 16}" width="112" height="32" rx="14"/>` : `<circle class="top" cx="${t.x}" cy="${t.y}" r="${{ 2: 13, 4: 17, 6: 22 }[t.s]}"/>`);
  const hit = (t) => (t.w ? `<rect class="hit" x="${t.x - 66}" y="${t.y - 42}" width="132" height="84" rx="24"/>` : t.s === 2 ? `<rect class="hit" x="${t.x - 40}" y="${t.y - 42}" width="80" height="84" rx="24"/>` : `<circle class="hit" cx="${t.x}" cy="${t.y}" r="${{ 4: 44, 6: 52 }[t.s]}"/>`);

  // tables: [{ t, state: free|off|taken|mine|small|lit|alarm, filled, label, press }]
  function draw({ tables, words, open }) {
    const hatch = '<pattern id="rmh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#211827"/><path d="M0 0V5" stroke="#AAA1AD"/></pattern>';
    const beam = (y, to) => `<path d="M668 ${y}L${to} ${y + 60}L${to} ${y + 170}z" fill="url(#rmb)"/>`;
    const walls = `<path d="M68 68H692V452H68z" fill="url(#rmf)"/><path d="M68 148H692M68 228H692M68 308H692M68 388H692M148 68V452M228 68V452M308 68V452M388 68V452M468 68V452M548 68V452M628 68V452" stroke="#AAA1AD" stroke-width=".5" opacity=".16"/>
<g style="mix-blend-mode:screen">${beam(120, 250)}${beam(150, 330)}<ellipse cx="660" cy="160" rx="150" ry="130" fill="url(#rmm)"/><ellipse cx="240" cy="90" rx="230" ry="90" fill="url(#rmw)"/></g>
<path d="M60 60H700V375H692V68H68V290H60zM60 370H68V452H692V445H700V460H60z" fill="url(#rmh)" stroke="#FFFAFF" stroke-width="1.4"/>
<path d="M68 290H108A40 40 0 0 1 68 330M68 370H108A40 40 0 0 0 68 330" stroke="#AAA1AD"/><path class="door" d="M64 291V369" stroke="#06E9A3" stroke-width="4" stroke-linecap="round"/>
<path d="M692 375H657A35 35 0 0 0 692 410M692 445H657A35 35 0 0 1 692 410" stroke="${open ? '#06E9A3' : '#FFB959'}"/><path d="M696 376V444" stroke="${open ? '#06E9A3' : '#FFB959'}" stroke-width="4" stroke-linecap="round"/>
<path d="M150 68V112H440V68" fill="url(#rmc)" stroke="#FFFAFF" stroke-width="1.2"/><path d="M158 104H432" stroke="#FFFAFF" stroke-width=".7" opacity=".6"/>${Array.from({ length: 13 }, (_, i) => `<rect x="${160 + i * 21.5}" y="119" width="9" height="9" rx="2.5" stroke="#AAA1AD"/>`).join('')}
<path d="M692 92H668A52 62 0 0 0 668 216H692z" fill="#211827" stroke="#FFFAFF" stroke-width="1.3"/>${[112, 138, 170, 196].map((y) => `<rect x="${y === 112 || y === 196 ? 626 : 613}" y="${y - 6}" width="12" height="12" rx="3.5" fill="#0C0710" stroke="#C807E8" stroke-width="1.6"/>`).join('')}`;
    const word = (x, y, k, a = 'middle') => `<text class="word" x="${x}" y="${y}" text-anchor="${a}">${words[k]}</text>`;
    const list = tables.map(({ t, state, filled = 0, label, press }) => `<g class="tb ${state}" data-n="${t.n}" ${press ? `data-do="table" role="button" tabindex="0" aria-pressed="${state === 'mine' || state === 'off'}"` : 'role="img"'} aria-label="${label}">${hit(t)}${chairs(t).map((c, i) => `<circle class="seat${i < filled ? ' full' : ''}" cx="${c[0]}" cy="${c[1]}" r="5.5"/>`).join('')}${top(t)}<text class="num" x="${t.x}" y="${t.y + 5}" text-anchor="middle">${t.n}</text></g>`).join('');
    return `<svg viewBox="54 54 652 412" fill="none"><defs>${hatch}<linearGradient id="rmf" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1D1525"/><stop offset=".55" stop-color="#150F1B"/><stop offset="1" stop-color="#1A0F21"/></linearGradient><linearGradient id="rmc" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#34283A"/><stop offset="1" stop-color="#1C1422"/></linearGradient><linearGradient id="rmb" x1="1" x2="0"><stop stop-color="#C807E8" stop-opacity=".55"/><stop offset="1" stop-color="#7B22FF" stop-opacity="0"/></linearGradient><radialGradient id="rmm"><stop stop-color="#C807E8" stop-opacity=".45"/><stop offset="1" stop-color="#C807E8" stop-opacity="0"/></radialGradient><radialGradient id="rmw"><stop stop-color="#FFFAFF" stop-opacity=".12"/><stop offset="1" stop-color="#FFFAFF" stop-opacity="0"/></radialGradient></defs>
<g aria-hidden="true">${walls}${word(295, 92, 'bar')}${word(656, 160, 'stage')}${word(116, 337, 'in', 'start')}${word(686, 354, 'exit', 'end')}</g>${list}</svg>`;
  }
  window.Room = { draw };
})();
