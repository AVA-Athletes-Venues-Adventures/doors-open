// The city for the venue path: one isometric drawing, built from a fixed seed, so it is the same every time.
(function () {
  const WIDE = { g: 'cw-', w: 1280, h: 800, u: 26, cx: 562, cy: 340, th: 11, seed: 20262035, hk: 1, hazeY: 560, hazeD: 640, lift: 70, trainX: -15, minL: 2, pr: 3.4, sr: 3.5, area: (x, y) => x > 60 && x < 850 && y > 215 && y < 632 && !(x < 470 && y < 285) };
  const TALL = { g: 'ct-', w: 390, h: 844, u: 14, cx: 190, cy: 258, th: 9.5, seed: 20270212, hk: 0.75, hazeY: 370, hazeD: 420, lift: 30, trainX: -15, minL: 2.2, pr: 2.2, sr: 2.3, area: (x, y) => x > 36 && x < 354 && y > 190 && y < 388 };

  const build = (C) => {
    const U = C.u, A = U * 0.866, B = U * 0.5, P = 6.6, S = 5.2, TH = C.th;
    let seed = C.seed;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const r1 = n => Math.round(n * 10) / 10;
    const X = (x, y) => r1(C.cx + (x - y) * A), Y = (x, y, z) => r1(C.cy + TH * U + (x + y) * B - (z || 0) * U);
    const pt = (x, y, z) => X(x, y) + ' ' + Y(x, y, z);
    const poly = a => 'M' + a.map(p => pt(p[0], p[1], p[2])).join('L') + 'Z';
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, t) => { a = hex(a); b = hex(b); return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')'; };
    const back = [], tower = [], mid = [], front = [], cand = [], all = [], masts = [];
    const HAZE = '#231131';
    const hazeAt = y => Math.max(0, Math.min(0.9, (C.hazeY - y) / C.hazeD));

    const faceWindows = (b, side, st, out) => {
      const w = side ? b.y1 - b.y0 : b.x1 - b.x0, h = b.z1 - b.z0;
      const sw = st.sw, gap = st.gap, rh = st.rh, sh = st.sh;
      const n = Math.floor((w - 0.16) / (sw + gap)), m = Math.floor((h - 0.2) / rh);
      const off = (w - n * (sw + gap) + gap) / 2;
      for (let q = 0; q < m; q++) {
        const z = b.z1 - 0.2 - q * rh; const floor = rnd();
        for (let k = 0; k < n; k++) {
          const s = off + k * (sw + gap), R = rnd();
          const gx = side ? b.x1 : b.x0 + s, gy = side ? b.y1 - s : b.y1;
          if (st.sky && q % 5 === 4) continue;
          const d = 'M' + pt(gx, gy, z) + 'l' + r1(sw * A) + ' ' + r1(side ? -sw * B : sw * B) + 'v' + r1(sh * U) + 'l' + r1(-sw * A) + ' ' + r1(side ? sw * B : -sw * B) + 'z';
          const lit = st.lit + (floor > 0.78 ? 0.3 : 0);
          if (R < lit * 0.42) out.a += d; else if (R < lit) out.b += d; else out.u += d;
        }
      }
    };
    const STY = [
      { sw: 0.17, gap: 0.13, rh: 0.42, sh: 0.22, lit: 0.4 },
      { sw: 0.5, gap: 0.07, rh: 0.4, sh: 0.17, lit: 0.46 },
      { sw: 0.12, gap: 0.16, rh: 0.6, sh: 0.46, lit: 0.36 },
      { sw: 0.28, gap: 0.1, rh: 0.5, sh: 0.3, lit: 0.36 }
    ];
    const WIN = ['#F3E4FF', '#FFDFB4', '#EAD9F7', '#FFD08A', '#D9C2F0'];
    const box = (b, o, list) => {
      const f = hazeAt(Y(b.x1, b.y1, 0)), out = { a: '', b: '', u: '' };
      if (o.st) { faceWindows(b, 0, o.st, out); faceWindows(b, 1, o.st, out); }
      const it = {
        l: poly([[b.x0, b.y1, b.z1], [b.x1, b.y1, b.z1], [b.x1, b.y1, b.z0], [b.x0, b.y1, b.z0]]),
        r: poly([[b.x1, b.y1, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y0, b.z0], [b.x1, b.y1, b.z0]]),
        t: poly([[b.x0, b.y0, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1]]),
        cl: mix(o.cl || '#20142B', HAZE, f), cr: mix(o.cr || '#140C1C', HAZE, f), ct: mix(o.ct || '#2B1C38', HAZE, f),
        a: out.a || 'M0 0', b: out.b || 'M0 0', u: out.u || 'M0 0', w: o.w || '#F3E4FF', cu: mix('#34243F', HAZE, f),
        wo: r1((o.wo || 0.82) * (1 - f * 0.72) * 100) / 100, go: b.z0 ? 0 : r1((1 - f) * 10) / 10, so: r1((0.34 - f * 0.08) * 100) / 100, sr: r1((0.2 - f * 0.06) * 100) / 100,
        e: 'M' + pt(b.x0, b.y1, b.z1) + 'L' + pt(b.x1, b.y1, b.z1) + 'L' + pt(b.x1, b.y0, b.z1) + 'M' + pt(b.x1, b.y1, b.z1) + 'L' + pt(b.x1, b.y1, b.z0),
        e2: 'M' + pt(b.x0, b.y1, b.z1) + 'L' + pt(b.x0, b.y0, b.z1) + 'L' + pt(b.x1, b.y0, b.z1) + (o.extra || ''),
        ce: mix(o.ce || '#8E739F', HAZE, f), ce2: mix('#57426A', HAZE, f)
      };
      it.g = it.l + it.r;
      list.push(it); all.push(b); return it;
    };
    const inset = (b, d) => poly([[b.x0 + d, b.y0 + d, b.z1], [b.x1 - d, b.y0 + d, b.z1], [b.x1 - d, b.y1 - d, b.z1], [b.x0 + d, b.y1 - d, b.z1]]);

    const lot = (x0, y0, x1, y1, hMax, list, far) => {
      const g = 0.16, b = { x0: x0 + g, y0: y0 + g, x1: x1 - g, y1: y1 - g, z0: 0 };
      const w = b.x1 - b.x0, d = b.y1 - b.y0;
      b.z1 = Math.max(0.7, C.hk * hMax * (0.45 + rnd() * 0.6));
      const st = STY[Math.floor(rnd() * 4)], win = WIN[Math.floor(rnd() * 5)];
      const opt = { st: st, w: win, wo: far ? 0.46 : 0.82 };
      opt.extra = inset(b, 0.12);
      const big = Math.min(w, d) > 1.5;
      const isRoof = big && b.z1 < 6;
      const it = box(b, opt, list);
      const rec = { b: b, it: it, seq: all.length };
      if (b.z1 > 3.4 && big && rnd() > 0.35) {
        const k = 0.45, b2 = { x0: b.x0 + k, y0: b.y0 + k, x1: b.x1 - k, y1: b.y1 - k, z0: b.z1, z1: b.z1 + 0.8 + rnd() * 1.8 };
        const mast = rnd() > 0.4, mx = (b2.x0 + b2.x1) / 2, my = (b2.y0 + b2.y1) / 2;
        box(b2, { st: st, w: win, wo: opt.wo, extra: inset(b2, 0.14) + (mast ? 'M' + pt(mx, my, b2.z1) + 'v' + r1(-U * 1.1) : '') }, list);
        if (mast && list === back) masts.push({ x: X(mx, my), y: r1(Y(mx, my, b2.z1) - U * 1.1) });
      } else if (isRoof && Math.max(w, d) >= C.minL) { rec.w = w; rec.d = d; cand.push(rec); }
      else if (w > 0.9 && d > 0.9) {
        const mx = b.x0 + w * 0.25, my = b.y0 + d * 0.25;
        box({ x0: mx, y0: my, x1: mx + 0.5, y1: my + 0.6, z0: b.z1, z1: b.z1 + 0.28 }, {}, list);
      }
    };
    const split = (x0, y0, x1, y1, dep, h, list, far) => {
      const w = x1 - x0, d = y1 - y0;
      if (dep === 0 || (Math.max(w, d) < 2.9)) { lot(x0, y0, x1, y1, h(), list, far); return; }
      const c = 0.4 + rnd() * 0.2;
      if (w > d || (w === d && rnd() > 0.5)) { split(x0, y0, x0 + w * c, y1, dep - 1, h, list, far); split(x0 + w * c, y0, x1, y1, dep - 1, h, list, far); }
      else { split(x0, y0, x1, y0 + d * c, dep - 1, h, list, far); split(x0, y0 + d * c, x1, y1, dep - 1, h, list, far); }
    };

    const plates = [], H0 = -S / 2;
    const cells = [];
    for (let i = -11; i <= 8; i++) for (let j = -11; j <= 8; j++) cells.push([i, j]);
    cells.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]) || p[0] - q[0]);
    const T = { x0: H0, y0: H0, x1: H0 + S, y1: H0 + S - 0.2, z0: 0, z1: TH };
    for (const c of cells) {
      const i = c[0], j = c[1], x0 = i * P + H0, y0 = j * P + H0, sx = X(i * P, j * P), sy = Y(i * P, j * P, 0);
      if (sx < -190 || sx > C.w + 190 || sy < -70 || sy > C.h + 190) { for (let k = 0; k < 3; k++) rnd(); continue; }
      if (i === -2) continue;
      const f = hazeAt(sy);
      plates.push({ d: poly([[x0, y0, 0], [x0 + S, y0, 0], [x0 + S, y0 + S, 0], [x0, y0 + S, 0]]), c: mix('#140C1B', HAZE, f), s: mix('#4A365A', HAZE, f) });
      const list = j > 0 ? front : tower.length ? mid : back;
      if (i === 0 && j === 0) {
        box(T, { st: { sw: 0.13, gap: 0.12, rh: 0.62, sh: 0.5, lit: 0.4, sky: 1 }, w: '#FFE9CF', wo: 0.9, cl: '#33204A', cr: '#1B1027', ct: '#1B1126', ce: '#F4E8FF' }, tower);
        continue;
      }
      const s = i + j;
      const far = s <= -4 && i - j > 0;
      const h = () => {
        if (far) return 3.4 + rnd() * 1.6;
        if (s >= 3) return 2.2;
        if (s > 0) return (i === 1 && j === 0) || (i === 0 && j === 1) ? 1.7 : 2.4;
        if (i === -1 && j >= -1) return 2.5;
        if (i === -3) return 3.4;
        if (s <= -4) return 5 + rnd() * 4.5;
        if (i >= 0 && j <= -1) return 2.6 + rnd() * 3.2;
        return 3.6 + rnd() * 2.5;
      };
      split(x0, y0, x0 + S, y0 + S, 1 + Math.floor(rnd() * 2.4), h, list, far);
    }

    // which roofs can be seen: no later box covers the roof centre
    const inside = (px, py, pts) => { let o = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const p = pts[a], q = pts[b]; if ((p[1] > py) !== (q[1] > py) && px < (q[0] - p[0]) * (py - p[1]) / (q[1] - p[1]) + p[0]) o = !o; } return o; };
    const hull = b => [[X(b.x0, b.y0), Y(b.x0, b.y0, b.z1)], [X(b.x1, b.y0), Y(b.x1, b.y0, b.z1)], [X(b.x1, b.y0), Y(b.x1, b.y0, b.z0)], [X(b.x1, b.y1), Y(b.x1, b.y1, b.z0)], [X(b.x0, b.y1), Y(b.x0, b.y1, b.z0)], [X(b.x0, b.y1), Y(b.x0, b.y1, b.z1)]];
    const vis = [];
    for (const r of cand) {
      const b = r.b, gx = (b.x0 + b.x1) / 2, gy = (b.y0 + b.y1) / 2, px = X(gx, gy), py = Y(gx, gy, b.z1);
      if (!C.area(px, py)) continue;
      let ok = true;
      const corners = [[gx, gy], [b.x0 + 0.4, b.y1 - 0.4], [b.x1 - 0.4, b.y1 - 0.4], [b.x1 - 0.4, b.y0 + 0.4]];
      for (const o of all) {
        if (o === b || (o.x1 <= b.x0 + 0.01) || (o.y1 <= b.y0 + 0.01)) continue;
        const h = hull(o);
        if (corners.some(k => inside(X(k[0], k[1]), Y(k[0], k[1], b.z1), h))) { ok = false; break; }
      }
      if (ok) vis.push({ r: r, b: b, gx: gx, gy: gy, px: px, py: py });
    }
    const pick = [];
    vis.sort((p, q) => Math.abs(p.px - C.cx) - Math.abs(q.px - C.cx));
    while (pick.length < 12 && vis.length) {
      let best = 0, bs = -1;
      vis.forEach((v, k) => { const m = pick.length ? Math.min.apply(null, pick.map(p => Math.hypot(p.px - v.px, (p.py - v.py) * 1.5))) : 1e3; if (m > bs) { bs = m; best = k; } });
      pick.push(vis.splice(best, 1)[0]);
    }
    pick.sort((p, q) => Math.hypot(p.px - C.cx, p.py - C.cy) - Math.hypot(q.px - C.cx, q.py - C.cy));
    const roofs = pick.map((v, k) => {
      const long = v.r.w >= v.r.d, L = Math.min(long ? v.r.w : v.r.d, 3), g = Math.min((L - 0.4) / 5, 0.5), dots = [];
      for (let q = 0; q < 10; q++) {
        const a = (q % 5 - 2) * g, e = (q < 5 ? -0.5 : 0.5) * g * 1.15;
        const gx = v.gx + (long ? a : e), gy = v.gy + (long ? e : a);
        dots.push({ x: X(gx, gy), y: Y(gx, gy, v.b.z1 + 0.06) });
      }
      const ax = ((k * 5) % 12) / 12 * 3 - 1.5, ay = ((k * 7) % 12) / 12 * 1.6 - 0.4;
      const ex = X(ax, ay), ey = Y(ax, ay, TH), mx = (v.px + ex) / 2, my = Math.min(v.py, ey) - C.lift - Math.abs(v.px - ex) * 0.12;
      return { dots: dots, d: 'M' + v.px + ' ' + v.py + 'Q' + r1(mx) + ' ' + r1(my) + ' ' + ex + ' ' + ey, out: inset(v.b, 0.12), x: v.px, y: v.py };
    });

    const lamps = [];
    for (let i = -11; i <= 7; i++) for (let j = -11; j <= 7; j++) {
      if (i === -2 || i === -3) continue;
      const x = X(i * P + P / 2, j * P + P / 2), y = Y(i * P + P / 2, j * P + P / 2, 0);
      if (x < -60 || x > C.w + 60 || y < -20 || y > C.h + 40) continue;
      lamps.push({ x: x, y: y, f: 'url(#' + C.g + ((i * 3 + j + 60) % 3 ? 'lw' : 'lm') + ')', o: r1((1 - hazeAt(y) * 0.7) * 10) / 10 });
    }

    // streets, river, trail lines
    const G0 = -11 * P, G1 = 8 * P, half = P / 2, trails = [], lanes = [];
    for (let k = -11; k <= 8; k++) {
      const c = k * P + half;
      const add = (ax) => {
        const mid = ax ? Y(c, 0, 0) : Y(0, c, 0);
        [-0.28, 0.28].forEach((o, q) => {
          const d = ax ? 'M' + pt(c + o, q ? G1 : G0, 0) + 'L' + pt(c + o, q ? G0 : G1, 0) : 'M' + pt(q ? G1 : G0, c + o, 0) + 'L' + pt(q ? G0 : G1, c + o, 0);
          const col = q ? '#F05BFF' : '#FFE3C4', l = 0.9 + rnd() * 1.5, gp = 3 + rnd() * 4;
          if (!(ax && (k === -2 || k === -3))) {
            lanes.push({ d: d, c: col });
            trails.push({ d: d, c: col, da: r1(l) + ' ' + r1(gp) + ' ' + r1(l * 0.4) + ' ' + r1(gp * 0.6), s: { animationDuration: r1(150 + rnd() * 120) + 's', animationDelay: r1(-rnd() * 100) + 's' } });
          }
        });
      };
      add(0); add(1);
    }
    const rx0 = -2 * P - half + 0.55, rx1 = -2 * P + half - 0.55;
    const river = poly([[rx0, G0, 0], [rx1, G0, 0], [rx1, G1, 0], [rx0, G1, 0]]);
    const banks = 'M' + pt(rx0, G0, 0) + 'L' + pt(rx0, G1, 0) + 'M' + pt(rx1, G0, 0) + 'L' + pt(rx1, G1, 0);
    let glint = '', glint2 = '';
    for (let k = 0; k < 620; k++) {
      const x = rx0 + 0.2 + rnd() * (rx1 - rx0 - 0.6), y = G0 + rnd() * (G1 - G0), l = 4 + rnd() * 16, s = 'M' + pt(x, y, 0) + 'h' + r1(l);
      if (rnd() > 0.3) glint += s; else glint2 += s;
    }
    const bridges = [];
    for (let k = -11; k <= 7; k++) {
      if (k === 0) continue;
      const c = k * P + half, b = { x0: rx0 - 0.2, x1: rx1 + 0.2, y0: c - 0.6, y1: c + 0.6 };
      bridges.push({ d: poly([[b.x0, b.y0, 0.14], [b.x1, b.y0, 0.14], [b.x1, b.y1, 0.14], [b.x0, b.y1, 0.14]]), f: poly([[b.x0, b.y1, 0.14], [b.x1, b.y1, 0.14], [b.x1, b.y1, -0.05], [b.x0, b.y1, -0.05]]) });
    }

    // elevated rail, in front of the tower block
    const ry = half, rz = 1.25, bw = 0.3, R0 = -11 * P, R1 = 8 * P;
    const rail = { pil: '', t: poly([[R0, ry - bw, rz], [R1, ry - bw, rz], [R1, ry + bw, rz], [R0, ry + bw, rz]]), f: poly([[R0, ry + bw, rz], [R1, ry + bw, rz], [R1, ry + bw, rz - 0.22], [R0, ry + bw, rz - 0.22]]),
      e: 'M' + pt(R0, ry + bw, rz) + 'L' + pt(R1, ry + bw, rz), e2: 'M' + pt(R0, ry - bw, rz) + 'L' + pt(R1, ry - bw, rz) };
    for (let x = R0; x < R1; x += 2.2) rail.pil += 'M' + pt(x, ry, rz - 0.2) + 'L' + pt(x, ry, 0);
    const cars = [];
    for (let k = 0; k < 4; k++) {
      const b = { x0: C.trainX + k * 2.15, x1: C.trainX + k * 2.15 + 2.05, y0: ry - 0.24, y1: ry + 0.24, z0: rz + 0.06, z1: rz + 0.62 };
      let w = ''; for (let q = 0; q < 6; q++) w += 'M' + pt(b.x0 + 0.14 + q * 0.31, b.y1, b.z1 - 0.14) + 'l' + r1(0.23 * A) + ' ' + r1(0.23 * B) + 'v' + r1(0.2 * U) + 'l' + r1(-0.23 * A) + ' ' + r1(-0.23 * B) + 'z';
      cars.push({ l: poly([[b.x0, b.y1, b.z1], [b.x1, b.y1, b.z1], [b.x1, b.y1, b.z0], [b.x0, b.y1, b.z0]]), r: poly([[b.x1, b.y1, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y0, b.z0], [b.x1, b.y1, b.z0]]), t: poly([[b.x0, b.y0, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1]]), w: w });
    }
    const trainVars = { '--tx': r1(-24 * A) + 'px', '--ty': r1(-24 * B) + 'px', '--tx2': r1(26 * A) + 'px', '--ty2': r1(26 * B) + 'px' };

    // terrace
    const m = 0.14, F = { x0: T.x0 + m, x1: T.x1 - m, y0: T.y0 + 1.15, y1: T.y1 - m };
    const ring = z => poly([[F.x0, F.y0, z], [F.x1, F.y0, z], [F.x1, F.y1, z], [F.x0, F.y1, z]]);
    const seats = [];
    const gxs = (F.x1 - F.x0 - 0.5) / 9, gys = (F.y1 - F.y0 - 0.5) / 5;
    for (let r = 0; r < 9; r++) for (let c = 0; c < 10; c++) { const x = F.x0 + 0.25 + c * gxs, y = F.y0 + 0.25 + r * gys + (r > 5 ? 0.22 : 0); seats.push({ x: X(x, y), y: Y(x, y, TH + 0.05), over: r > 5 }); }
    let posts = ''; for (let k = 0; k <= 8; k++) { const x = F.x0 + (F.x1 - F.x0) * k / 8; posts += 'M' + pt(x, F.y1, TH) + 'v' + r1(-0.42 * U); } for (let k = 0; k <= 6; k++) { const y = F.y0 + (F.y1 - F.y0) * k / 6; posts += 'M' + pt(F.x1, y, TH) + 'v' + r1(-0.42 * U); }
    const oy1 = F.y0 + 0.25 + 8 * gys + 0.45;
    const pav = []; const pb = { x0: T.x0 + 0.3, y0: T.y0 + 0.2, x1: T.x1 - 0.3, y1: T.y0 + 1.0, z0: TH, z1: TH + 0.95 };
    const pavilion = box(pb, { st: { sw: 0.34, gap: 0.06, rh: 0.7, sh: 0.58, lit: 1.4 }, cl: '#2A1A38', cr: '#180E22', ct: '#34223F', ce: '#E9D9F5', w: '#FFE3C0', wo: 0.95 }, pav);
    const terr = {
      seats: seats, dash: ring(TH), rail: 'M' + pt(F.x0, F.y1, TH + 0.42) + 'L' + pt(F.x1, F.y1, TH + 0.42) + 'L' + pt(F.x1, F.y0, TH + 0.42), posts: posts, pav: pavilion,
      over: poly([[T.x0, T.y1, TH], [T.x1, T.y1, TH], [T.x1, oy1, TH], [T.x0, oy1, TH]]),
      ovf: poly([[T.x0, oy1, TH], [T.x1, oy1, TH], [T.x1, oy1, TH - 0.24], [T.x0, oy1, TH - 0.24]]), ovr: poly([[T.x1, oy1, TH], [T.x1, T.y1, TH], [T.x1, T.y1, TH - 0.24], [T.x1, oy1, TH - 0.24]]),
      osh: poly([[T.x0, T.y1, TH], [T.x1, T.y1, TH], [T.x1, T.y1, TH - 2.6], [T.x0, T.y1, TH - 2.1]]), face: tower[0].g, win: tower[0].a + tower[0].b + tower[0].u,
      sl: poly([[T.x0, T.y1, TH], [T.x1, T.y1, TH], [T.x1, T.y1, TH - 4.5], [T.x0, T.y1, TH - 4.5]]), sr: poly([[T.x1, T.y1, TH], [T.x1, T.y0, TH], [T.x1, T.y0, TH - 4.5], [T.x1, T.y1, TH - 4.5]]),
      y1: Y(0, 0, TH), y2: Y(T.x1, T.y1, TH - 4.5), cx: X(0, 0.4), cy: Y(0, 0.4, TH),
      top: 'M' + pt(T.x0, T.y1, TH) + 'L' + pt(T.x1, T.y1, TH) + 'L' + pt(T.x1, T.y0, TH)
    };
    return ({ g: C.g, w: C.w, h: C.h, tower: tower, mid: mid, masts: masts, lamps: lamps, pr: C.pr, sr: C.sr, back: back, front: front, plates: plates, roofs: roofs, trails: trails, lanes: lanes, river: river, banks: banks, glint: glint, glint2: glint2, bridges: bridges, rail: rail, cars: cars, trainVars: trainVars, terr: terr });
  };

  const kept = {};
  const data = (tall) => (kept[tall] = kept[tall] || build(tall ? TALL : WIDE));
  const svg = (c, inner, cls = '') => `<svg class="${cls}" viewBox="0 0 ${c.w} ${c.h}" preserveAspectRatio="xMidYMin slice" fill="none" aria-hidden="true">${inner}</svg>`;
  const houses = (list, g) => list.map((b) => `<path d="${b.l}" fill="${b.cl}"/><path d="${b.r}" fill="${b.cr}"/><path d="${b.g}" fill="url(#${g}st)" fill-opacity="${b.go}"/><path d="${b.t}" fill="${b.ct}"/><path d="${b.u}" fill="${b.cu}"/><path d="${b.a + b.b}" fill="${b.w}" fill-opacity="${b.wo}"/><path d="${b.e2}" stroke="${b.ce2}" stroke-width=".8"/><path d="${b.e}" stroke="${b.ce}" stroke-linejoin="round"/>`).join('');

  // The part that never changes.
  const base = {};
  function ground(tall) {
    if (base[tall]) return base[tall];
    const c = data(tall), g = c.g, T = c.terr;
    const defs = `<defs><linearGradient id="${g}st" x1="0" x2="0" y1="0" y2="1"><stop offset=".35" stop-color="#C24BEA" stop-opacity="0"/><stop offset="1" stop-color="#D65BFF" stop-opacity=".34"/></linearGradient>
<radialGradient id="${g}lw"><stop offset="0" stop-color="#FFC98F" stop-opacity=".42"/><stop offset="1" stop-color="#FFC98F" stop-opacity="0"/></radialGradient><radialGradient id="${g}lm"><stop offset="0" stop-color="#E03BFF" stop-opacity=".42"/><stop offset="1" stop-color="#C807E8" stop-opacity="0"/></radialGradient>
<linearGradient id="${g}tw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#B98AE0" stop-opacity=".3"/><stop offset=".5" stop-color="#B98AE0" stop-opacity="0"/></linearGradient>
<linearGradient id="${g}hz" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#261138" stop-opacity=".66"/><stop offset=".34" stop-color="#220F32" stop-opacity=".3"/><stop offset=".56" stop-color="#220F32" stop-opacity="0"/></linearGradient>
<radialGradient id="${g}ha"><stop offset="0" stop-color="#9646D7" stop-opacity=".42"/><stop offset=".55" stop-color="#9646D7" stop-opacity=".14"/><stop offset="1" stop-color="#9646D7" stop-opacity="0"/></radialGradient></defs>`;
    const far = svg(c, defs + `<rect width="${c.w}" height="${c.h}" fill="#24132F"/>` + c.plates.map((p) => `<path d="${p.d}" fill="${p.c}" stroke="${p.s}" stroke-width=".8"/>`).join('')
      + c.lamps.map((p) => `<ellipse cx="${p.x}" cy="${p.y}" rx="${tall ? 42 : 78}" ry="${tall ? 21 : 40}" fill="${p.f}" fill-opacity="${p.o}"/>`).join('')
      + `<path d="${c.river}" fill="#110A24"/><path d="${c.banks}" stroke="#C9A6E8" stroke-opacity=".6" stroke-width="1.2"/><path d="${c.glint}" stroke="#C9A6E8" stroke-opacity=".3"/><path d="${c.glint2}" stroke="#06E9A3" stroke-opacity=".5"/>`
      + c.bridges.map((b) => `<path d="${b.f}" fill="#140C1B"/><path d="${b.d}" fill="#2A1739" stroke="#A98ABF" stroke-width=".8"/>`).join('')
      + c.lanes.map((l) => `<path d="${l.d}" stroke="${l.c}" stroke-opacity=".3" stroke-width="${tall ? 1.4 : 2}"/>`).join('')
      + houses(c.back, g) + c.masts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="1.7" fill="#F7A6FF"/>`).join('')
      + `<rect width="${c.w}" height="${c.h}" fill="url(#${g}hz)"/><ellipse cx="${T.cx}" cy="${T.cy + 30}" rx="${tall ? 190 : 380}" ry="${tall ? 160 : 300}" fill="url(#${g}ha)"/>`
      + houses(c.tower, g) + `<path d="${T.face}" fill="url(#${g}tw)"/>`);
    const near = svg(c, houses(c.mid, g) + `<path d="${c.rail.pil}" stroke="#4A365A" stroke-width="${tall ? 1.6 : 3}"/><path d="${c.rail.f}" fill="#1A1023"/><path d="${c.rail.t}" fill="#33223F"/><path d="${c.rail.e2}" stroke="#6B5380" stroke-width=".8"/><path d="${c.rail.e}" stroke="#C9A9DC"/>`
      + `<g class="train" style="--tx:${c.trainVars['--tx']};--ty:${c.trainVars['--ty']};--tx2:${c.trainVars['--tx2']};--ty2:${c.trainVars['--ty2']}">${c.cars.map((k) => `<path d="${k.l}" fill="#3C2A4A"/><path d="${k.r}" fill="#241630"/><path d="${k.t}" fill="#6B5380"/><path d="${k.w}" fill="#FFF1DC"/>`).join('')}</g>` + houses(c.front, g));
    return (base[tall] = { far, near });
  }

  // The part that answers the player. asks: how many roofs send a request (0 to 12). win: the roofs that count after your yes, or null.
  // lit: 0 to 1, how bright your building is. amber: something is wrong.
  function live(tall, { asks = 0, win = null, lit = 0, amber = false, open = false, arrive = false, tag = '' }) {
    const c = data(tall), T = c.terr, g = c.g, tint = amber ? '#FFB959' : '#06E9A3';
    const glow = lit ? `<path d="${T.win}" fill="${amber ? '#FFD9A0' : '#8CFFDB'}" fill-opacity="${0.8 * lit}"/><path d="${T.sl}" fill="url(#${g}vs)" fill-opacity="${lit}"/><path d="${T.sr}" fill="url(#${g}vs)" fill-opacity="${lit * 0.6}"/>` : '';
    const under = svg(c, `<defs><linearGradient id="${g}vs" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${T.y1}" y2="${T.y2}"><stop offset="0" stop-color="${tint}" stop-opacity=".7"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></linearGradient></defs><g class="${arrive ? 'flood' : ''}">${glow}</g>`);
    const roofs = c.roofs.map((r, k) => {
      const on = k < asks, pick = !!win && win.includes(k), dim = win !== null && !pick;
      const col = pick || (on && win === null) ? '#06E9A3' : '#F2A6FF';
      const dots = r.dots.map((d) => `<circle cx="${d.x}" cy="${d.y}" r="${tall ? 4.5 : 8}" fill="${col}" fill-opacity="${dim ? 0 : 0.22}"/><circle cx="${d.x}" cy="${d.y}" r="${c.pr}" fill="${dim ? '#4A365A' : col}"/>`).join('');
      const way = (on && win === null) || pick ? `<path class="${arrive ? 'draw' : ''}" style="animation-delay:${0.2 + k * 0.18}s" pathLength="100" d="${r.d}" stroke="${k % 3 === 2 && !pick ? '#F05BFF' : '#06E9A3'}" stroke-opacity=".8" stroke-width="${tall ? 1.3 : 1.8}"/><path class="move" style="animation-duration:${6 + (k % 4) * 0.8}s" pathLength="100" d="${r.d}" stroke="#fff" stroke-width="${tall ? 4 : 6.4}" stroke-linecap="round" stroke-dasharray="0.01 24.99"/>` : '';
      return `<path d="${r.out}" fill="#C807E8" fill-opacity=".1" stroke="#CFA3E6" stroke-opacity=".7"/>${dots}${way}`;
    }).join('');
    const p = T.pav;
    const top = `<defs><radialGradient id="${g}gl"><stop offset="0" stop-color="${tint}" stop-opacity=".55"/><stop offset=".45" stop-color="${tint}" stop-opacity=".2"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient></defs>`
      + (lit ? `<ellipse class="${arrive ? 'flood' : ''}" cx="${T.cx}" cy="${T.cy}" rx="${tall ? 150 : 300}" ry="${tall ? 95 : 190}" fill="url(#${g}gl)" fill-opacity="${lit}"/>` : '')
      + `<path d="${p.l}" fill="${p.cl}"/><path d="${p.r}" fill="${p.cr}"/><path d="${p.t}" fill="${p.ct}"/><path d="${p.a + p.b}" fill="${p.w}" fill-opacity="${open ? 0.95 : 0.5}"/><path d="${p.e}" stroke="${p.ce}"/>`
      + `<path d="${T.dash}" fill="${lit ? tint : '#130B1A'}" fill-opacity="${lit ? 0.25 + 0.4 * lit : 0.72}" stroke="${open ? tint : '#FFFAFF'}" stroke-width="1.7" ${open ? '' : 'stroke-dasharray="6 5"'}/>`
      + (open ? `<path d="${T.posts}" stroke="${tint}" stroke-opacity=".7"/><path d="${T.rail}" stroke="${tint}" stroke-width="1.7"/>` : '');
    const ty = T.cy - (tall ? 62 : 130);
    const name = tag ? `<path d="M${T.cx} ${ty + 8}V${T.cy - (tall ? 12 : 22)}" stroke="#FFFAFF" stroke-width="1.5"/><circle cx="${T.cx}" cy="${T.cy - (tall ? 12 : 22)}" r="${tall ? 2 : 3}" fill="#FFFAFF"/><text x="${tall ? T.cx : T.cx + 8}" y="${tall ? ty : ty + 14}" text-anchor="${tall ? 'middle' : 'start'}" class="tag" font-size="${tall ? 14 : 18}">${tag.replace(/[<&]/g, '')}</text>` : '';
    return { under, top: svg(c, top + roofs + name) };
  }
  window.City = { ground, live, roof: (tall) => { const c = data(tall); return { x: c.terr.cx / c.w, y: (c.terr.cy - (tall ? 22 : 60)) / c.h }; } };
})();
