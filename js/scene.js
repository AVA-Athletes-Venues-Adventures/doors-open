// Draws the rooftop. Lantern yellow (#FFD24A) is used for one thing only: "published".
(function () {
  const LOOK = {
    mali: ['#8D5A3B', '#2A1D1A', '#3E8E7E', 'bun'], chai: ['#A87048', '#E8E2D8', '#B5553C', 'short'], nok: ['#B57B52', '#241A18', '#D98C5F', 'long'],
    ben: ['#E0A57C', '#7A4A2A', '#39597A', 'cap'], ploy: ['#C98F63', '#1F1716', '#A34A5E', 'long'], suda: ['#A06A44', '#CFC8C0', '#7D5A86', 'bun'],
    fah: ['#B98055', '#2B1E1B', '#4F7FA3', 'short'], leo: ['#E7B48D', '#B5722F', '#55794A', 'short'], dao: ['#95603E', '#1E1615', '#C46A45', 'bun'], other: ['#B08463', '#4A3B38', '#8A8078', 'short'],
  };
  const ALT = ['#5E7F8C', '#A8654A', '#6E8A57', '#8C6A7B'];
  function person(id, i, x, y, s) {
    const [skin, hair, cloth, style] = LOOK[id] || LOOK.other;
    const kid = id === 'nok' && i > 0;
    const k = s * (kid ? 0.68 : 1);
    const c = i === 0 ? cloth : ALT[(i + id.length) % 4];
    const h = {
      bun: `<circle cx="0" cy="-57" r="5" fill="${hair}"/><path d="M-9-44a9 10 0 0 1 18 0q-9-7-18 0z" fill="${hair}"/>`,
      short: `<path d="M-9-44a9 10 0 0 1 18 0q-3-5-9-5t-9 5z" fill="${hair}"/>`,
      long: `<path d="M-10-34v-10a10 11 0 0 1 20 0v10q-3-1-3-8-7 0-10-4-2 4-4 5 0 6-3 7z" fill="${hair}"/>`,
      cap: `<path d="M-9-45a9 9 0 0 1 18 0h5v3h-23z" fill="#2E4057"/>`,
    }[style];
    return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6-14h5v14h-5zM1-14h5v14H1z" fill="#2C2A33"/><path d="M-10-14v-12q0-9 10-9t10 9v12z" fill="${c}"/><circle cx="0" cy="-43" r="8.5" fill="${skin}"/>${h}<circle cx="-3" cy="-41.5" r="1.1" fill="#1D1715"/><circle cx="3" cy="-41.5" r="1.1" fill="#1D1715"/><path d="M-2.5-38q2.5 2 5 0" fill="none" stroke="#1D1715" stroke-width="1" stroke-linecap="round"/></g>`;
  }
  const PROPS = {
    yoga: '<path d="M176 178h38l6 8h-38zM228 178h38l6 8h-38zM280 178h38l6 8h-38z"/><path d="M136 186v-12h16v12z"/><path d="M144 174q-12-8-8-20 8 4 8 20 0-16 10-22 2 14-10 22z"/>',
    music: '<path d="M222 186l8-4 8 4M230 182v-26M225 144h10v12h-10z"/><path d="M262 186v-34h24v34z"/><circle cx="274" cy="175" r="7"/><circle cx="274" cy="160" r="4"/><path d="M176 186q-9-9 0-18-5-9 4-13l14-18 5 4-12 19q6 6 2 12 4 12-13 14z"/>',
    supper: '<path d="M168 166h144v6H168zM180 172h6v14h-6zM294 172h6v14h-6z"/><path d="M188 166q0-8 12-8t12 8zM230 166v-12h8v12zM254 166q0-7 11-7t11 7zM288 166v-9h7v9z"/>',
  };
  const FILL = { yoga: '#3E8E7E', music: '#39597A', supper: '#A8654A' };

  window.drawScene = function (o) {
    // o: {activity, live, street:[{id,people}], roof:[{id,people}], strangers, city, crop, look}
    const lit = o.live;
    let street = '';
    let x = 44;
    for (const n of o.street) {
      let g = '';
      for (let i = 0; i < n.people; i++) { g += person(n.id, i, x, 295 + (i % 2) * 2, 1.15); x += 20; }
      street += `<g class="walker">${g}</g>`;
      x += 22;
    }
    const all = [];
    for (const n of o.roof) for (let i = 0; i < n.people; i++) all.push([n.id, i]);
    for (let i = 0; i < (o.strangers || 0); i++) all.push(['other', i]);
    const gap = Math.min(30, 290 / Math.max(1, all.length));
    const roof = all.map(([id, i], k) => `<g class="arrive" style="animation-delay:${k * 90}ms">${person(id, i, 240 + (k - (all.length - 1) / 2) * gap, 189 + (k % 2) * 3, 0.95)}</g>`).join('');
    const win = (wx, wy) => `<rect x="${wx}" y="${wy}" width="20" height="24" rx="2" fill="#3A2B33"/><path d="M${wx + 10} ${wy}v24M${wx} ${wy + 12}h20" stroke="#6B4A46" stroke-width="1.5"/>`;
    const props = o.activity
      ? `<g ${lit ? `fill="${FILL[o.activity]}" stroke="#2A1F2B" stroke-width="1"` : 'class="chalk" fill="none" stroke="#FFFDF5" stroke-width="2.2" stroke-dasharray="5 4" stroke-linecap="round"'}>${PROPS[o.activity]}</g>` : '';
    return `<svg viewBox="${o.crop ? '60 62 360 134' : '0 0 480 300'}" role="img" aria-label="${o.label}" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E5568"/><stop offset=".5" stop-color="#C0796C"/><stop offset="1" stop-color="#F2B07C"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#FFD24A" stop-opacity=".75"/><stop offset="1" stop-color="#FFD24A" stop-opacity="0"/></radialGradient></defs>
<rect width="480" height="300" fill="url(#sky)"/>
<path d="M0 170h34v-46h40v30h22v-62h36v50h30v-28h44v40h30v-74h30v60h36v-34h42v44h26v-58h38v40h32v-24h40v190H0z" fill="#5B5566" opacity=".6"/>
<path d="M0 200h50v-30h38v30h304v-40h40v26h48v114H0z" fill="#453F52" opacity=".75"/>
<rect x="70" y="192" width="340" height="76" fill="#A8614F"/><rect x="62" y="186" width="356" height="9" rx="2" fill="#E0B48F"/>
${win(96, 212)}${win(140, 212)}${win(300, 212)}${win(344, 212)}
<rect x="222" y="214" width="36" height="54" rx="3" fill="${o.open ? '#F3DFC1' : '#3F5E5A'}"/><circle cx="250" cy="243" r="2" fill="#EADBC8"/>
<rect x="0" y="268" width="480" height="32" fill="#6B6270"/><rect x="0" y="268" width="480" height="4" fill="#8A808C"/>
<path d="M92 186V84M388 186V84" stroke="#4A3434" stroke-width="5" stroke-linecap="round"/><path d="M92 88q148 34 296 0" fill="none" stroke="#2A1F2B" stroke-width="2"/>
${lit ? '<circle class="glow" cx="240" cy="122" r="92" fill="url(#glow)"/>' : ''}
<path d="M240 105v5" stroke="#2A1F2B" stroke-width="2"/><g transform="translate(240 122)"><path d="M-12-8h24l3 10-5 12h-20l-5-12z" fill="${lit ? '#FFD24A' : '#4A4650'}" stroke="${lit ? '#FFF3C4' : '#A9A2AC'}" stroke-width="2" ${lit ? '' : 'stroke-dasharray="3 3"'}/><path d="M-7-12h14v4H-7zM-5 14H5v4H-5z" fill="#2A1F2B"/></g>
${props}${roof}<g class="${o.look ? 'puzzled' : 'strolling'}">${street}</g></svg>`;
  };
  window.drawProp = (a) => `<svg viewBox="128 126 192 62" aria-hidden="true"><g fill="#F3DFC1" stroke="#20384A" stroke-width="1.5">${PROPS[a]}</g></svg>`;
  window.drawFace = function (id) {
    return `<svg viewBox="-14 -66 28 36" width="44" height="52" aria-hidden="true">${person(id, 0, 0, 0, 1)}</svg>`;
  };
})();
