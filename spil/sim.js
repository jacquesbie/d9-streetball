// Spillets regler og fysik, uden grafik. Kan køres i node (se test.js).
// Banen er i meter: x = side til side (0 er midten), z = afstand fra baglinjen, y = højde. Kurven hænger i (0, 3.05, 1.575).
(function (root) {
  'use strict';
  const HOOP = { x: 0, y: 3.05, z: 1.575 }, ARC = 6.75, BX = 7.3, ZMIN = 0.45, ZMAX = 12.6, G = 9.81;
  const SHOT_T = 0.62, LAY_T = 0.62;            // sekunder fra tryk til bolden helst skal slippes
  const LEVEL = {                                // sværhedsgrad: computerens skud, dens reaktionstid og din grønne zone
    let: { ai: 0.8, lag: 1.7, green: 1.55, gamble: 0.6 },
    normal: { ai: 1, lag: 1, green: 1, gamble: 1 },
    svaer: { ai: 1.18, lag: 0.55, green: 0.72, gamble: 1.25 },
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hyp = Math.hypot;
  const hoopD = (p) => hyp(p.x - HOOP.x, p.z - HOOP.z);
  const dist = (a, b) => hyp(a.x - b.x, a.z - b.z);
  const angDiff = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

  function create(opt) {
    // opt: teams [[data x3],[data x3]], target, level, humans: [team eller null, ...], rng, first
    const rnd = opt.rng || Math.random, target = opt.target || 11, lv = LEVEL[opt.level] || LEVEL.normal;
    const S = { t: 0, phase: 'check', pt: 0, score: [0, 0], poss: opt.first ?? (rnd() < 0.5 ? 0 : 1), clear: false, clock: 24, target, ev: [], over: false, winner: -1 };
    const emit = (type, o) => S.ev.push(Object.assign({ type }, o));
    const n01 = (r) => (r - 40) / 59;
    const P = S.players = [];
    opt.teams.forEach((tm, team) => tm.forEach((d, i) => {
      const k = d.k, tot = ['naer', 'kort', 'mid', 'to'].reduce((s, z) => s + d.z[z][1], 0) + 20;
      const base = { naer: 0.14, kort: 0.29, mid: 0.43, to: 0.1 }, pref = {};
      for (const z in base) pref[z] = clamp(0.72 + 0.32 * ((d.z[z][1] + 20 * base[z]) / tot / base[z]), 0.7, 1.45);
      P.push({
        id: P.length, d, team, slot: i, h: d.cm / 100, x: 0, z: 6, y: 0, vx: 0, vz: 0, vy: 0, face: Math.PI, st: 'run', t: 0, stun: 0, stam: 1, cd: 0, crossCd: 0,
        max: 3.75 + 1.05 * n01(k.tempo), jump: 0.42 + 0.5 * n01(k.hop), ctrl: n01(k.bold), stl: n01(k.steal), blk: n01(k.blok), reb: n01(k.retur), pas: n01(k.aflev), def: n01(k.forsvar), hop: n01(k.hop), pref,
        ai: { t: 0, spot: null, spotT: 0, gx: 0, gz: 6, mx: 0, mz: 6, jumped: false }, mark: null, wx: 0, wz: 0, sprint: false, hand: 1,
        s: { pts: 0, fgm: 0, fga: 0, m2: 0, a2: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0 }, streak: 0,
      });
    }));
    const T = (t) => P.filter((p) => p.team === t);
    // hvem dækker hvem: nogenlunde lige høje sammen
    const byH = (t) => T(t).sort((a, b) => a.h - b.h || a.id - b.id);
    const A = byH(0), B = byH(1); A.forEach((p, i) => { p.mark = B[i]; B[i].mark = p; });

    const ball = S.ball = { x: 0, y: 1, z: 8, vx: 0, vy: 0, vz: 0, st: 'held', by: null, t: 0, last: null, spin: 0 };
    // styring pr. hold: null = computer
    const humans = S.humans = (opt.humans || [null, null]).map((h, team) => h ? { team, active: null, in: { mx: 0, mz: 0, sprint: false, shoot: false }, was: {}, idle: 0 } : null);
    const isHuman = (p) => { const h = humans[p.team]; return !!h && h.active === p; };

    const pts = (x, z) => (hyp(x - HOOP.x, z - HOOP.z) > ARC ? 2 : 1);
    // chancen for at ramme fra et sted, ud fra spillerens rigtige procenter (løftet lidt, så kampene ikke bliver bomfester)
    function baseP(p, x, z) {
      const d = hyp(x - HOOP.x, z - HOOP.z), q = p.d.pct;
      if (d > ARC) return q.to * 1.42 * clamp(1 - Math.max(0, d - 7.7) * 0.2, 0.08, 1);
      const a = q.naer * 1.2, b = q.kort * 1.55, c = q.mid * 1.75;
      return d < 1.2 ? a : d < 3.2 ? lerp(a, b, (d - 1.2) / 2) : d < 5.4 ? lerp(b, c, (d - 3.2) / 2.2) : c;
    }
    // hvor dækket er skytten? 0 = fri, 1 = helt lukket
    function contest(p, x = p.x, z = p.z) {
      let c = 0;
      for (const q of P) if (q.team !== p.team && q.stun <= 0) {
        const d = hyp(q.x - x, q.z - z); if (d > 2.1) continue;
        const hx = HOOP.x - x, hz = HOOP.z - z, hl = hyp(hx, hz) || 1, front = ((q.x - x) * hx + (q.z - z) * hz) / hl / (d || 1);
        const up = q.st === 'jump' || q.st === 'contest' ? 1 : 0.72;
        c += (1 - d / 2.1) * (0.55 + 0.45 * clamp(front + 0.4, 0, 1)) * up * (0.85 + 0.35 * q.def) * (1 + (q.h - p.h) * 0.6);
      }
      return clamp(c, 0, 1);
    }
    const shotP = (p, x, z, c) => clamp(baseP(p, x, z) * (1 - 0.5 * c) * (0.88 + 0.12 * p.stam), 0.03, 0.97);
    S.green = (p) => (0.014 + 0.085 * shotP(p, p.x, p.z, contest(p))) * lv.green;   // halv bredde af den grønne zone i sekunder
    S.contest = contest; S.shotP = shotP;

    function give(p, how) {
      const prev = ball.last;
      ball.st = 'held'; ball.by = p; ball.t = 0; ball.vx = ball.vy = ball.vz = 0;
      if (p.st !== 'run') { p.st = 'run'; p.t = 0; }
      p.ai.t = 0.25; p.got = S.t; p.gotFrom = how === 'pass' ? prev : null;
      if (S.poss !== p.team) { S.poss = p.team; S.clear = true; S.clock = 24; S.stopped = 0; for (const q of P) q.ai.spot = null; emit('turn', { p, how }); }
      else if (how === 'reb') { S.clock = Math.max(S.clock, 14); }
      ball.last = p;
      const h = humans[p.team]; if (h) h.active = p;
    }
    const canAct = (p) => p.stun <= 0 && p.st === 'run';

    // ---------- handlinger ----------
    function startShot(p, human) {
      if (ball.by !== p || ball.st !== 'held' || !canAct(p) || S.phase !== 'live') return false;
      if (S.clear) { if (human) emit('msg', { p, k: 'clear' }); return false; }
      const d = hoopD(p), tow = (p.vx * (HOOP.x - p.x) + p.vz * (HOOP.z - p.z)) / (d || 1), sp = hyp(p.vx, p.vz);
      p.face = Math.atan2(HOOP.x - p.x, HOOP.z - p.z);
      p.shotHuman = !!human; p.shotX = p.x; p.shotZ = p.z; p.c0 = contest(p);
      if (d < 1.45 || (d < 3.1 && tow > 1.4)) {
        const free = !P.some((q) => q.team !== p.team && q.stun <= 0 && dist(q, p) < 1.5 && hoopD(q) < d && Math.abs(q.x - lerp(p.x, 0, 0.5)) < 0.75);
        p.dunk = p.d.k.hop >= 86 && free && d > 0.9 && tow > 2.2;
        p.st = 'layup'; p.t = 0; p.released = false;
        const a = Math.atan2(p.x - HOOP.x, Math.max(0.12, p.z - HOOP.z)), r = p.dunk ? 0.42 : 0.62;
        p.lx = p.x; p.lz = p.z; p.tx = HOOP.x + Math.sin(a) * r; p.tz = HOOP.z + Math.cos(a) * r;
        p.face = Math.atan2(HOOP.x - p.x, HOOP.z - p.z);
      } else { p.st = 'shoot'; p.t = 0; p.released = false; p.move = sp / 5; p.green = S.green(p); }
      emit('windup', { p });
      return true;
    }
    function tallyShot(p, x, z) { p.s.fga++; const v = pts(x, z); if (v === 2) p.s.a2++; return v; }
    function launch(p, made, v, o = {}) {
      const bx = ball.x, by = ball.y, bz = ball.z, d = hyp(bx - HOOP.x, bz - HOOP.z);
      let tx = HOOP.x, tz = HOOP.z, ty = HOOP.y;
      if (!made) {
        const a = Math.atan2(bx - HOOP.x, bz - HOOP.z), r = 0.2 + rnd() * 0.07, side = (o.err || 0) < 0 ? 0 : (o.err || 0) > 0 ? Math.PI : (rnd() < 0.5 ? 0 : Math.PI);
        const w = a + side + (rnd() - 0.5) * 1.5; tx += Math.sin(w) * r; tz += Math.cos(w) * r; ty += 0.1;
      }
      const T = o.lay ? 0.42 + d * 0.12 : 0.72 + d * 0.062;
      Object.assign(ball, { st: 'shot', by: null, t: 0, T, x0: bx, y0: by, z0: bz, vx: (tx - bx) / T, vz: (tz - bz) / T, vy: (ty - by + 0.5 * G * T * T) / T, made, v, shooter: p, dist: d, last: p, rolled: false });
      p.released = true; S.stopped = 0;
      emit('shot', { p, v, made, info: o.info });
      // hvem går på returen
      for (const q of P) { q.ai.crash = q.team === p.team ? (q === p ? 0.5 : 0.35 + 0.55 * q.reb) > rnd() : true; q.ai.rx = (rnd() - 0.5) * 2.2; q.ai.rz = rnd() * 1.6; q.ai.jumped = false; }
    }
    function release(p) {
      if (p.st !== 'shoot' || p.released) return;
      const c = Math.max(contest(p, p.shotX, p.shotZ), 0), v = tallyShot(p, p.shotX, p.shotZ), e = p.t - SHOT_T;
      let q = shotP(p, p.shotX, p.shotZ, c) * (1 - 0.22 * clamp(p.move, 0, 1)), made, info = { c, err: 0, green: false };
      if (p.shotHuman) {
        const g = p.green * (1 - 0.25 * clamp(p.move, 0, 1)); info.err = e; info.green = Math.abs(e) <= g;
        if (info.green) made = true; else { q *= 0.92 * clamp(1 - (Math.abs(e) - g) / 0.24, 0.06, 1); made = rnd() < q; }
      } else { const L = humans[p.team] ? 1 : humans[1 - p.team] ? lv.ai : 1; made = rnd() < q * L; info.ai = true; }
      launch(p, made, v, { err: p.shotHuman ? e : 0, info });
    }
    function layRelease(p) {
      const c = contest(p), v = tallyShot(p, p.shotX, p.shotZ), L = !p.shotHuman && !humans[p.team] && humans[1 - p.team] ? lv.ai : 1;
      if (p.dunk) {
        const ok = rnd() < 0.96 - 0.5 * Math.max(0, c - 0.5);
        p.released = true;
        if (ok) { Object.assign(ball, { st: 'net', by: null, t: 0, x: HOOP.x, y: HOOP.y, z: HOOP.z, vx: 0, vz: 0, vy: -5, v, shooter: p, last: p, made: true, dunk: true, dist: 0.4 }); emit('dunk', { p }); basket(); }
        else launch(p, false, v, { lay: true, info: { c, lay: true } });
        return;
      }
      const q = clamp(p.d.pct.naer * 1.4 * (1 - 0.5 * c), 0.05, 0.95) * L;
      launch(p, rnd() < q, v, { lay: true, info: { c, lay: true } });
    }
    function passTo(p, q) {
      if (ball.by !== p || ball.st !== 'held' || !canAct(p) || S.phase !== 'live' || !q || q === p) return false;
      const d = dist(p, q), sp = 11.5 + 3 * p.pas, T = d / sp + 0.04, ty = 1.25;
      const ax = clamp(q.x + q.vx * T * 0.9, -BX, BX), az = clamp(q.z + q.vz * T * 0.9, ZMIN, ZMAX);
      p.face = Math.atan2(ax - p.x, az - p.z); p.st = 'pass'; p.t = 0;
      Object.assign(ball, { st: 'pass', by: null, t: 0, T, to: q, x: p.x + Math.sin(p.face) * 0.35, y: 1.3, z: p.z + Math.cos(p.face) * 0.35, last: p, tried: {} });
      ball.vx = (ax - ball.x) / T; ball.vz = (az - ball.z) / T; ball.vy = (ty - ball.y + 0.5 * G * T * T) / T;
      const h = humans[p.team]; if (h) h.active = q;
      emit('pass', { p, to: q }); return true;
    }
    function bestMate(p, mx, mz) {
      let best = null, bs = -1e9;
      for (const q of T(p.team)) if (q !== p) {
        const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1, dir = mx || mz ? (dx * mx + dz * mz) / d / hyp(mx, mz) : 0;
        const s = (mx || mz ? dir * 3 : 0) - lane(p, q) * 1.2 + shotP(q, q.x, q.z, contest(q)) * pts(q.x, q.z);
        if (s > bs) { bs = s; best = q; }
      }
      return best;
    }
    function lane(p, q) {        // 0 = fri bane, 1 = forsvarer midt i afleveringen
      const dx = q.x - p.x, dz = q.z - p.z, L = dx * dx + dz * dz || 1; let w = 0;
      for (const o of P) if (o.team !== p.team) { const t = clamp(((o.x - p.x) * dx + (o.z - p.z) * dz) / L, 0, 1); if (t < 0.12) continue; const d = hyp(p.x + dx * t - o.x, p.z + dz * t - o.z); w = Math.max(w, clamp(1.25 - d, 0, 1)); }
      return w;
    }
    function steal(p) {
      if (!canAct(p) || p.cd > 0 || S.phase !== 'live') return false;
      p.st = 'reach'; p.t = 0; p.cd = 0.95;
      const h = ball.by; emit('reach', { p });
      if (ball.st !== 'held' || !h || h.team === p.team || h.st === 'shoot' || h.st === 'layup') return true;
      const d = dist(p, h); if (d > 1.3) return true;
      const side = Math.abs(angDiff(Math.atan2(p.x - h.x, p.z - h.z), h.face));   // bagfra er bolden dækket af kroppen
      const q = clamp(0.13 + 0.3 * p.stl - 0.17 * h.ctrl + (h.st === 'cross' ? -0.08 : 0) + (S.t - (h.got || 0) < 0.35 ? 0.08 : 0) - (side > 2 ? 0.1 : 0), 0.03, 0.5) * (isHuman(p) ? 1.15 : 1);
      if (rnd() < q) {
        h.s.tov++; p.s.stl++; h.stun = 0.5; emit('steal', { p, from: h });
        if (rnd() < 0.6) give(p, 'steal'); else loose(h.x + (p.x - h.x) * 0.5, 0.7, h.z + (p.z - h.z) * 0.5, (rnd() - 0.5) * 4, 1.5, 1 + rnd() * 3, p);
      } else p.stun = 0.42;
      return true;
    }
    function loose(x, y, z, vx, vy, vz, last) { Object.assign(ball, { st: 'loose', by: null, t: 0, x, y, z, vx, vy, vz, reb: false }); if (last) ball.last = last; }
    function jump(p) {
      if (p.st !== 'run' || p.stun > 0 || p.y > 0) return false;
      p.st = 'jump'; p.t = 0; p.vy = Math.sqrt(2 * G * p.jump); emit('jump', { p }); return true;
    }
    function cross(p, mx, mz) {
      if (ball.by !== p || !canAct(p) || p.crossCd > 0 || S.phase !== 'live') return false;
      p.st = 'cross'; p.t = 0; p.crossCd = 1.15; p.hand = -p.hand;
      const hx = HOOP.x - p.x, hz = HOOP.z - p.z, hl = hyp(hx, hz) || 1; let sx = -hz / hl, sz = hx / hl;   // på tværs af vejen til kurven
      const s = mx || mz ? Math.sign(mx * sx + mz * sz) || 1 : p.hand; sx *= s; sz *= s;
      p.cx = sx * 0.85 + hx / hl * 0.5; p.cz = sz * 0.85 + hz / hl * 0.5;
      for (const q of P) if (q.team !== p.team && q.st === 'run' && q.stun <= 0 && dist(q, p) < 1.75 && rnd() < clamp(0.24 + 0.42 * p.ctrl - 0.34 * q.def, 0.08, 0.6)) { q.stun = 0.75; q.fell = rnd() < 0.3; emit('ankles', { p, on: q }); }
      emit('cross', { p }); return true;
    }
    function switchDef(h) {
      const tm = T(h.team).filter((p) => p !== h.active), f = ball.by || ball;
      tm.sort((a, b) => dist(a, f) - dist(b, f)); h.active = tm[0]; emit('switch', { p: h.active });
    }

    // ---------- point og check ----------
    function basket() {
      const p = ball.shooter, v = ball.v; p.s.fgm++; if (v === 2) p.s.m2++; p.s.pts += v; S.score[p.team] += v; p.streak++;
      for (const q of P) if (q.team !== p.team) q.streak = 0;
      const a = p.gotFrom && p.gotFrom !== p && S.shotAt - p.got <= 4.5 ? p.gotFrom : null;     // jeres egen assistregel: 4,5 sekunder
      if (a) a.s.ast++;
      const end = S.score[p.team] >= target;
      emit('score', { p, v, ast: a, dunk: ball.dunk, end, dist: ball.dist });
      S.phase = end ? 'over' : 'score'; S.pt = 0; S.scorer = p; ball.dunk = false;
      if (end) { S.over = true; S.winner = p.team; }
    }
    function toCheck(team) {
      S.phase = 'check'; S.pt = 0; S.poss = team; S.clear = false; S.clock = 24;
      const off = T(team), def = T(1 - team), c = off.slice().sort((a, b) => b.pas + b.ctrl - a.pas - a.ctrl + (rnd() - 0.5) * 0.8)[0];
      const sides = rnd() < 0.5 ? [-1, 1] : [1, -1]; let k = 0;
      for (const p of off) { if (p === c) { p.sx = 0; p.sz = HOOP.z + 7.6; } else { const s = sides[k++]; p.sx = s * (4.2 + rnd() * 1.4); p.sz = 3 + rnd() * 3.6; } p.ai.spot = null; }
      for (const p of def) { const m = p.mark, l = hyp(m.sx - HOOP.x, m.sz - HOOP.z), g = m === c ? 1.5 : 1.7; p.sx = m.sx + (HOOP.x - m.sx) / l * g; p.sz = m.sz + (HOOP.z - m.sz) / l * g; }
      for (const p of P) { p.st = 'run'; p.stun = 0; p.y = 0; p.vy = 0; }
      S.checker = c; Object.assign(ball, { st: 'held', by: c, t: 0, last: c }); c.got = S.t; c.gotFrom = null; S.stopped = 0;
      for (const h of humans) if (h) h.active = h.team === team ? c : c.mark;
      emit('check', { p: c });
    }
    S.start = () => { toCheck(S.poss); for (const p of P) { p.x = p.sx * 1.05; p.z = p.sz + 0.6; } };

    // ---------- computerens hoved ----------
    function go(p, x, z, f = 1, stop = 0.18) {
      const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < stop) { p.wx = p.wz = 0; return d; }
      const k = Math.min(1, d / 0.8) * f; p.wx = dx / d * k; p.wz = dz / d * k; return d;
    }
    function pickSpot(p) {                       // et sted, spilleren rent faktisk har skudt fra
      const L = p.d.skud; let best = null, bs = -1e9;
      for (let i = 0; i < 7; i++) {
        let s = L.length > 8 && rnd() < 0.85 ? L[Math.floor(rnd() * L.length)] : [(rnd() - 0.5) * 11, 2 + rnd() * 6];
        const x = clamp(s[0], -6.6, 6.6), z = clamp(s[1], 1.4, 9.4); let sc = rnd() * 0.8;
        if (hyp(x, z - HOOP.z) < 2.6 && ball.by !== p) sc -= 0.9;
        for (const q of T(p.team)) if (q !== p) { const o = q.ai.spot && ball.by !== q ? q.ai.spot : q; sc -= clamp(3.6 - hyp(o.x - x, o.z - z), 0, 3.6) * 0.8; }
        sc -= hyp(x - p.x, z - p.z) * 0.07; if (sc > bs) { bs = sc; best = { x, z }; }
      }
      p.ai.spot = best; p.ai.spotT = 1.8 + rnd() * 2;
    }
    function offBall(p, dt) {
      const a = p.ai; a.spotT -= dt; if (!a.spot || a.spotT <= 0) pickSpot(p);
      const h = ball.by; if (h && dist(p, h) < 2.6 && h.st === 'run') a.spotT -= dt * 2;
      const m = p.mark, back = m && hoopD(m) > hoopD(p) - 0.2 && dist(m, p) > 1.2;       // manden er slået: skær ind mod kurven
      if (back && !S.clear && hoopD(p) < 6 && !a.cut) { a.cut = 1.1; }
      if (a.cut > 0) { a.cut -= dt; go(p, HOOP.x + clamp(p.x, -0.7, 0.7), HOOP.z + 0.9, 1); if (a.cut <= 0) { a.cut = 0; pickSpot(p); } return; }
      const d = go(p, a.spot.x, a.spot.z, 0.82, 0.3); p.sprint = d > 3;
    }
    function handler(p, dt) {
      const a = p.ai; a.t -= dt; a.drive = (a.drive || 0) - dt;
      if (p.st !== 'run' || p.stun > 0) return;
      const d = hoopD(p), foe = P.filter((q) => q.team !== p.team).sort((x, y) => dist(x, p) - dist(y, p))[0], fd = dist(foe, p);
      if (S.clear) {                              // efter en forsvarsretur skal bolden ud over 2'er-linjen
        const l = d || 1; go(p, clamp(HOOP.x + (p.x - HOOP.x) / l * 8.1, -6.6, 6.6), HOOP.z + Math.max(3.2, (p.z - HOOP.z) / l * 8.1), 1); p.sprint = fd < 2;
        if (a.t <= 0) { a.t = 0.3; for (const q of T(p.team)) if (q !== p && hoopD(q) > ARC + 0.2 && lane(p, q) < 0.15 && rnd() < 0.5) { passTo(p, q); return; } }
        return;
      }
      if (a.t <= 0) {
        a.t = 0.16 + rnd() * 0.16;
        const used = 24 - S.clock, c = contest(p), z = d > ARC ? 'to' : d < 2 ? 'naer' : d < 4.3 ? 'kort' : 'mid';
        const near = d < 1.45 || (d < 3.1 && (p.vx * -p.x + p.vz * (HOOP.z - p.z)) / d > 1.4);
        const val = (near ? clamp(p.d.pct.naer * 1.4 * (1 - 0.5 * c), 0, 1) : shotP(p, p.x, p.z, c)) * pts(p.x, p.z) * p.pref[z] * (z === 'to' ? 0.94 : 1) * (hyp(p.vx, p.vz) > 3 && !near ? 0.85 : 1);
        const thr = lerp(0.66, 0.3, clamp(used / 15, 0, 1)) + (rnd() - 0.5) * 0.14 - (S.clock < 3 ? 0.4 : 0);
        if (val > thr) { if (startShot(p, false)) return; }
        let bm = null, bv = val + 0.07;
        for (const q of T(p.team)) if (q !== p && q.stun <= 0) { const l = lane(p, q); if (l > 0.35) continue; const v = shotP(q, q.x, q.z, contest(q)) * pts(q.x, q.z) * (hoopD(q) < 2.2 ? 1.15 : 1) - l * 0.4 + 0.12 * p.pas; if (v > bv) { bv = v; bm = q; } }
        if (bm && S.t - p.got > 0.5 && rnd() < 0.3 + 0.35 * p.pas + (c > 0.5 ? 0.2 : 0)) { passTo(p, bm); return; }
        if (fd < 1.45 && p.crossCd <= 0 && rnd() < 0.1 + 0.16 * p.ctrl) { cross(p, 0, 0); return; }
        if (a.drive <= 0 || !a.g) {
          const inn = rnd() < 0.55 * p.pref.naer + (used > 8 ? 0.15 : 0); a.drive = inn ? 1.6 : 1.1 + rnd();
          if (inn) a.g = { x: HOOP.x, z: HOOP.z + 0.5, rim: true, s: rnd() < 0.5 ? -1 : 1 }; else { pickSpot(p); a.g = { x: p.ai.spot.x, z: p.ai.spot.z }; }
        }
      }
      let gx = a.g ? a.g.x : 0, gz = a.g ? a.g.z : 5;
      if (a.g && a.g.rim && fd < 1.7 && hoopD(foe) < d) { const l = d || 1; gx += (HOOP.z - p.z) / l * -a.g.s * 2.1; gz += (HOOP.x - p.x) / l * a.g.s * 2.1; }   // uden om forsvareren
      const r = go(p, gx, gz, a.g && a.g.rim ? 1 : 0.75); p.sprint = !!(a.g && a.g.rim && p.stam > 0.3); if (r < 0.4) a.drive = 0;
    }
    function defend(p, dt) {
      const m = p.mark, a = p.ai, h = ball.by, L = humans[1 - p.team] ? lv.lag : 1, on = h === m;
      const k = 1 - Math.exp(-dt / ((0.3 - 0.17 * p.def) * L)); a.mx += (m.x - a.mx) * k; a.mz += (m.z - a.mz) * k;
      let tx = a.mx, tz = a.mz; const l = hyp(tx - HOOP.x, tz - HOOP.z) || 1;
      let g = on ? clamp(0.75 + (l - 3) * 0.09, 0.7, 1.35) : clamp(l * 0.3, 0.8, 2.1);
      if (on && S.clear) g += 0.5;
      tx += (HOOP.x - tx) / l * g; tz += (HOOP.z - tz) / l * g;
      if (!on && h) { tx += (h.x - tx) * 0.16; tz += (h.z - tz) * 0.1; }
      // hjælp: holdkammeraten er slået, og jeg er tættest på kurven
      if (!on && h && !S.clear && h.mark && hoopD(h) < 5 && hoopD(h.mark) > hoopD(h) + 0.25) {
        const mates = T(p.team).filter((q) => q !== h.mark).sort((x, y) => hoopD(x) + dist(x, h) - hoopD(y) - dist(y, h));
        if (mates[0] === p) { tx = lerp(h.x, HOOP.x, 0.45); tz = lerp(h.z, HOOP.z, 0.45); }
      }
      const d = go(p, tx, tz, 1, 0.12); p.sprint = d > 1.1;
      if (!h) return;
      if ((h.st === 'shoot' || h.st === 'layup') && !h.released) {
        const dd = dist(p, h), T0 = h.st === 'shoot' ? SHOT_T : LAY_T * 0.8;
        if (dd < 2.4 && !a.jumped) { if (on) go(p, lerp(h.x, HOOP.x, 0.12), lerp(h.z, HOOP.z, 0.12), 1);
          if (h.t > T0 - 0.24 && dd < 1.7) { a.jumped = true; if (rnd() < 0.12 + 0.4 * p.blk) jump(p); else if (p.st === 'run') { p.st = 'contest'; p.t = 0; } } }
      } else { a.jumped = false;
        if (on && dist(p, h) < 1.2 && p.cd <= 0 && rnd() < dt * (0.1 + 0.42 * p.stl) * (humans[1 - p.team] ? lv.gamble : 1)) steal(p); }
    }
    function chase(p) {                           // skud i luften eller løs bold
      const a = p.ai;
      if (ball.st === 'loose') {
        const T = clamp(ball.y > 1.2 ? (ball.vy + Math.sqrt(ball.vy * ball.vy + 2 * G * Math.max(0, ball.y - 1.7))) / G : 0.15, 0.05, 1);
        const lx = clamp(ball.x + ball.vx * T, -BX, BX), lz = clamp(ball.z + ball.vz * T, ZMIN, ZMAX);
        const order = T01(p.team).sort((q, r) => hyp(q.x - lx, q.z - lz) - hyp(r.x - lx, r.z - lz)), i = order.indexOf(p);
        if (i < 2) { go(p, lx, lz, 1, 0.05); p.sprint = true; } else if (a.spot) go(p, a.spot.x, a.spot.z, 0.7);
        const hd = hyp(ball.x - p.x, ball.z - p.z);
        if (p.st === 'run' && ball.y > p.h * 1.22 && ball.y < p.h * 1.28 + p.jump + 0.15 && ball.vy < 1 && hd < 0.95 && rnd() < 0.12 + 0.2 * p.reb) jump(p);
      } else if (a.crash) {
        // forsvareren stiller sig mellem sin mand og kurven, angriberen går mod kurven
        const s = ball.shooter, m = p.mark;
        if (s && p.team !== s.team && m && m !== s && dist(p, m) < 3) go(p, lerp(m.x, HOOP.x, 0.45), lerp(m.z, HOOP.z, 0.45) + 0.2, 0.9);
        else go(p, HOOP.x + (a.rx || 0) + clamp(p.x * 0.2, -0.8, 0.8), HOOP.z + 1 + (a.rz || 0), 0.9);
      } else { p.wx *= 0.9; p.wz *= 0.9; }
    }
    const T01 = T;

    // ---------- menneskets styring ----------
    function control(h, dt) {
      const p = h.active, i = h.in, w = h.was; if (!p) return;
      const press = (k) => i[k] && !w[k], up = (k) => !i[k] && w[k];
      const m = hyp(i.mx, i.mz), off = ball.by === p; h.idle = m > 0.15 ? 0 : h.idle + dt;
      if (S.phase === 'live') {
        if (p.st === 'shoot' && !p.released && (up('shoot') || !i.shoot)) release(p);
        if (off) {
          if (press('shoot')) startShot(p, true);
          if (press('pass')) passTo(p, bestMate(p, i.mx, i.mz));
          if (press('move')) cross(p, i.mx, i.mz);
        } else {
          if (press('shoot')) jump(p);
          if (press('pass')) { if (S.poss !== h.team || ball.st === 'loose' || ball.st === 'shot') switchDef(h); }
          if (press('move')) steal(p);
        }
        const q = h.active;
        if (q === p && (m > 0.15 || off)) { const s = Math.min(1, m); p.wx = m > 0.15 ? i.mx / m * s : 0; p.wz = m > 0.15 ? i.mz / m * s : 0; p.sprint = !!i.sprint && m > 0.5; p.manual = true; }
        else p.manual = false;
      }
      for (const k of ['shoot', 'pass', 'move']) w[k] = i[k];
    }

    // ---------- et skridt ----------
    S.step = function (dt) {
      S.t += dt; S.pt += dt; ball.t += dt;
      for (const p of P) { p.t += dt; p.manual = false; p.cd = Math.max(0, p.cd - dt); p.crossCd = Math.max(0, p.crossCd - dt); if (p.stun > 0) { p.stun -= dt; if (p.stun <= 0) p.fell = false; } p.sprint = false; }
      if (S.phase === 'check') {
        let far = 0; for (const p of P) { far = Math.max(far, go(p, p.sx, p.sz, 1.25, 0.1)); }
        for (const h of humans) if (h) h.was = { shoot: h.in.shoot, pass: h.in.pass, move: h.in.move };
        if ((S.pt > 1.1 && far < 0.35) || S.pt > 3.2) { S.phase = 'live'; for (const p of P) { p.ai.mx = p.mark.x; p.ai.mz = p.mark.z; p.ai.g = null; p.ai.t = 0.4; p.wx = p.wz = 0; } S.checker.got = S.t; emit('live', {}); }
      } else if (S.phase === 'score' || S.phase === 'over') {
        for (const p of P) { p.wx *= 0.93; p.wz *= 0.93; }
        if (S.phase === 'score' && S.pt > 1.7) { if (ball.st !== 'held') toCheck(S.scorer.team); }   // det hold, der scorer, checker
      } else {
        S.clock -= dt;
        for (const h of humans) if (h) control(h, dt);
        for (const p of P) {
          if (p.manual) continue; const off = p.team === S.poss, hum = isHuman(p);
          if (ball.st === 'shot' || ball.st === 'loose') { chase(p); }
          else if (off) { if (ball.by === p) { if (!hum) handler(p, dt); else p.wx = p.wz = 0; } else if (ball.st === 'pass' && ball.to === p) go(p, ball.x + ball.vx * Math.max(0, ball.T - ball.t), ball.z + ball.vz * Math.max(0, ball.T - ball.t), 0.8, 0.1); else offBall(p, dt); }
          else if (hum) { const h = humans[p.team]; if (h.idle > 0.3) { const st = p.cd; p.cd = 9; const aj = p.ai.jumped; p.ai.jumped = true; defend(p, dt); p.ai.jumped = aj; p.cd = st; } else p.wx = p.wz = 0; }   // slip pinden, så følger han selv sin mand
          else defend(p, dt);
        }
        if (S.clear && ball.by && hoopD(ball.by) > ARC) { S.clear = false; emit('cleared', { p: ball.by }); ball.by.ai.g = null; }
        if (S.clock <= 0 && ball.st === 'held' && ball.by.st === 'run') { ball.by.s.tov++; emit('clock', { p: ball.by }); toCheck(1 - S.poss); }
      }
      for (const p of P) move(p, dt);
      collide();
      moveBall(dt);
    };
    function move(p, dt) {
      const has = ball.by === p; let mx = p.max * (S.phase === 'check' ? 1.25 : 1);
      if (p.sprint && p.stam > 0.05 && (p.wx || p.wz)) { mx *= 1.3; p.stam = Math.max(0, p.stam - dt * 0.11); } else p.stam = Math.min(1, p.stam + dt * 0.07);
      if (has) mx *= 0.9 + 0.07 * p.ctrl;
      let wx = p.wx * mx, wz = p.wz * mx, acc = 17;
      if (p.stun > 0) { wx = wz = 0; acc = 9; }
      switch (p.st) {
        case 'shoot': {
          wx = wz = 0; acc = 11;
          if (p.t > SHOT_T * 0.52 && !p.hopped) { p.hopped = true; p.vy = Math.sqrt(2 * G * (0.16 + p.jump * 0.42)); }
          if (!p.released) { if (!p.shotHuman && p.t >= SHOT_T) release(p); else if (p.shotHuman && p.t > SHOT_T + 0.3) release(p); }
          if (p.t > SHOT_T + 0.45 && p.y <= 0) { p.st = 'run'; p.hopped = false; } break;
        }
        case 'layup': {
          const k = clamp(p.t / LAY_T, 0, 1); p.x = lerp(p.lx, p.tx, k); p.z = lerp(p.lz, p.tz, k); p.vx = p.vz = 0;
          const H = p.dunk ? Math.max(0.55, 3.2 - p.h * 1.29) : 0.3 + p.jump * 0.5; p.y = H * Math.max(0, Math.sin(clamp((p.t - 0.16) / 0.95, 0, 1) * Math.PI)); p.vy = 0;
          if (!p.released && p.t >= LAY_T * (p.dunk ? 1 : 0.88)) layRelease(p);
          if (p.t > 1.12) { p.st = 'run'; p.y = 0; } return;
        }
        case 'jump': acc = 2.5; if (p.y <= 0 && p.t > 0.1) { p.st = 'run'; p.stun = Math.max(p.stun, 0.1); } break;
        case 'contest': wx *= 0.4; wz *= 0.4; if (p.t > 0.5) p.st = 'run'; break;
        case 'reach': wx *= 0.7; wz *= 0.7; if (p.t > 0.32) p.st = 'run'; break;
        case 'pass': wx *= 0.5; wz *= 0.5; if (p.t > 0.28) p.st = 'run'; break;
        case 'cross': wx = p.cx * p.max * 1.45; wz = p.cz * p.max * 1.45; acc = 40; if (p.t > 0.3) p.st = 'run'; break;
      }
      if (p.st !== 'shoot') p.hopped = false;
      const dx = wx - p.vx, dz = wz - p.vz, d = hyp(dx, dz), m = acc * dt; if (d > m) { p.vx += dx / d * m; p.vz += dz / d * m; } else { p.vx = wx; p.vz = wz; }
      p.x += p.vx * dt; p.z += p.vz * dt;
      if (p.y > 0 || p.vy > 0) { p.y += p.vy * dt; p.vy -= G * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
      p.x = clamp(p.x, -BX, BX); p.z = clamp(p.z, ZMIN, ZMAX);
      // hvor kigger han hen
      let f = p.face; const sp = hyp(p.vx, p.vz);
      if (p.st === 'shoot' || p.st === 'pass') { /* låst */ }
      else if (has) f = sp > 0.7 ? Math.atan2(p.vx, p.vz) : Math.atan2(HOOP.x - p.x, HOOP.z - p.z);
      else if (sp > 3.3) f = Math.atan2(p.vx, p.vz);
      else { const o = p.team !== S.poss && ball.st === 'held' && ball.by ? (dist(p, p.mark) < 3 ? p.mark : ball) : ball; f = Math.atan2(o.x - p.x, o.z - p.z); }
      p.face += angDiff(f, p.face) * Math.min(1, dt * 11);
    }
    function collide() {
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
        const a = P[i], b = P[j]; if (a.st === 'layup' && b.y > 0 || b.st === 'layup' && a.y > 0) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 0.01, R = a.team === b.team ? 0.7 : 0.62; if (d >= R) continue;
        const sa = hyp(a.vx, a.vz) + 0.4 + (a.st === 'layup' ? -0.3 : 0), sb = hyp(b.vx, b.vz) + 0.4 + (b.st === 'layup' ? -0.3 : 0), o = R - d, ka = sa / (sa + sb);   // den, der løber ind i en anden, flyttes mest
        a.x -= dx / d * o * ka; a.z -= dz / d * o * ka; b.x += dx / d * o * (1 - ka); b.z += dz / d * o * (1 - ka);
      }
    }
    function tryCatch() {
      if (ball.t < 0.12) return; let best = null, bs = -1;
      for (const p of P) {
        if (p.stun > 0.1 || (p === ball.shooter && ball.t < 0.4)) continue;
        const d = hyp(ball.x - p.x, ball.z - p.z), reach = (p.h * 0.3 + 1.27) * 1.28 + p.y, R = 0.46 + 0.2 * p.reb + (isHuman(p) ? 0.08 : 0);
        if (d > R || ball.y > reach || (ball.vy > 2.2 && ball.y > 1.5)) continue;
        const s = (1 - d / R) + p.reb * 0.35 + rnd() * 0.8 + (ball.y > p.h ? 0.2 : 0); if (s > bs) { bs = s; best = p; }
      }
      if (!best) return;
      if (ball.reb) { best.s.reb++; emit('reb', { p: best, off: best.team === ball.shooter.team }); give(best, 'reb'); best.gotFrom = null; }
      else { give(best, 'loose'); best.gotFrom = null; }
    }
    function moveBall(dt) {
      const b = ball, h = b.by;
      if (b.st === 'held' && h) {
        // hånden: driblen går op og ned, skuddet løftes over hovedet
        const s = Math.sin(h.face), c = Math.cos(h.face), sp = hyp(h.vx, h.vz); let f = 0.38, r = 0.3 * h.hand, y;
        b.dr = (b.dr || 0) + dt * (sp > 3 ? 2.2 : 1.8);
        if (h.st === 'shoot') { const k = clamp(h.t / (SHOT_T * 0.8), 0, 1); f = lerp(0.36, 0.2, k); r = lerp(0.16, 0.06, k) * h.hand; y = lerp(h.h * 0.55, h.h * 1.18, k * k * (3 - 2 * k)) + h.y; }
        else if (h.st === 'layup') { const k = clamp(h.t / (LAY_T * 0.85), 0, 1); f = lerp(0.3, h.dunk ? 0.4 : 0.26, k); r = 0.12 * h.hand; y = lerp(h.h * 0.6, h.h * 1.27, k) + h.y; }
        else if (S.phase === 'check' || h.stun > 0) { y = h.h * 0.62; r = 0; }
        else { const ph = b.dr % 1, hi = h.h * (h.st === 'cross' ? 0.4 : 0.56), v = Math.abs(Math.cos(ph * Math.PI)); y = 0.13 + (hi - 0.13) * v; if (h.st === 'cross') r = lerp(-0.35, 0.35, clamp(h.t / 0.25, 0, 1)) * h.hand; if (b.lp !== undefined && b.lp < 0.5 && ph >= 0.5) emit('dribble', { p: h }); b.lp = ph; }
        b.x = h.x + s * f - c * r; b.z = h.z + c * f + s * r; b.y = y;     // -c,+s = spillerens højre side
        // blok: en forsvarer i luften lige ved bolden
        if ((h.st === 'shoot' && h.t > SHOT_T * 0.6) || (h.st === 'layup' && h.t > LAY_T * 0.45)) tryBlock(h);
        return;
      }
      if (b.st === 'pass') {
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= G * dt;
        for (const p of P) if (p.team !== b.last.team && !b.tried[p.id] && p.stun <= 0 && hyp(p.x - b.x, p.z - b.z) < 0.55 && b.y < p.h * 1.25 + p.y && b.t > 0.05) {
          b.tried[p.id] = 1; if (rnd() < clamp(0.24 + 0.42 * p.stl - 0.22 * b.last.pas, 0.08, 0.6)) { b.last.s.tov++; p.s.stl++; emit('steal', { p, from: b.last, pass: true }); give(p, 'steal'); return; }
        }
        const q = b.to; if (hyp(q.x - b.x, q.z - b.z) < 0.5 && b.t > 0.06) { const from = b.last; b.last = from; give(q, 'pass'); emit('catch', { p: q }); return; }
        if (b.t > b.T + 0.35) { loose(b.x, Math.max(0.2, b.y), b.z, b.vx * 0.5, 1, b.vz * 0.5); }
        return;
      }
      if (b.st === 'shot') {
        if (b.t < 0.2) { const q = tryBlockAir(); if (q) return; }
        b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt - 0.5 * G * dt * dt; b.vy -= G * dt;
        if (b.t >= b.T) {
          if (b.made) { b.st = 'net'; b.t = 0; b.x = HOOP.x; b.z = HOOP.z; b.y = HOOP.y; b.vx *= 0.08; b.vz *= 0.08; b.vy = -3.2; basket(); }
          else {
            const a = Math.atan2(b.x - HOOP.x, b.z - HOOP.z) + (rnd() - 0.5) * 1.1, s = 0.9 + b.dist * 0.24 * (0.6 + rnd() * 0.8);
            emit('rim', { hard: b.dist }); const sh = b.shooter; loose(b.x + Math.sin(a) * 0.08, HOOP.y + 0.16, b.z + Math.cos(a) * 0.08, Math.sin(a) * s, 1.6 + rnd() * 1.9, Math.cos(a) * s + 0.25); b.reb = true; b.shooter = sh; sh.streak = 0;
          }
        }
        return;
      }
      // net eller løs: tyngde, gulv, plade og vægge
      b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < 0.12) { b.y = 0.12; if (b.vy < -0.6) { emit('bounce', { v: -b.vy }); b.vy *= -0.7; } else b.vy = 0; b.vx *= 0.86; b.vz *= 0.86; }
      if (b.z < 1.32 && b.z > 0.95 && b.y > 2.85 && b.y < 3.95 && Math.abs(b.x) < 0.95 && b.vz < 0) { b.z = 1.32; b.vz *= -0.6; emit('board', {}); }
      if (Math.abs(b.x) > BX + 0.2) { b.x = Math.sign(b.x) * (BX + 0.2); b.vx *= -0.5; }
      if (b.z < 0.2) { b.z = 0.2; b.vz *= -0.5; } if (b.z > ZMAX + 0.3) { b.z = ZMAX + 0.3; b.vz *= -0.5; }
      if (b.st === 'loose' && S.phase === 'live') tryCatch();
    }
    function tryBlock(h) {
      for (const q of P) if (q.team !== h.team && q.st === 'jump' && !q.tried && q.y > 0.05) {
        if (hyp(q.x - ball.x, q.z - ball.z) < 0.85 && q.h * 1.3 + q.y > ball.y - 0.1) { q.triedAt = q.triedAt || 0; if (S.t - q.triedAt < 1.2) continue; q.triedAt = S.t; if (rnd() < clamp(0.05 + 0.3 * q.blk - (h.dunk ? 0.15 : 0), 0.02, 0.45) * (isHuman(q) ? 1.3 : 1)) { block(q, h); return true; } }
      }
    }
    function tryBlockAir() { const h = ball.shooter; return tryBlock(h); }
    function block(q, h) {
      if (!h.released) { tallyShot(h, h.shotX, h.shotZ); h.released = true; }
      q.s.blk++; h.streak = 0; emit('block', { p: q, on: h }); const a = Math.atan2(h.x - q.x, h.z - q.z) + (rnd() - 0.5) * 1.6;
      const x = ball.x, y = Math.max(1.9, ball.y), z = ball.z; loose(x, y, z, Math.sin(a) * 3.4, 1.4, Math.cos(a) * 3.4 + 0.8, q); ball.reb = false; ball.shooter = h; if (h.st === 'layup') { h.st = 'jump'; h.vy = 0; h.t = 0.2; }
    }
    // tidspunktet for skuddet bruges til assistreglen
    const emit0 = S.ev.push.bind(S.ev); S.ev.push = (e) => { if (e.type === 'windup') S.shotAt = S.t; return emit0(e); };
    S.act = { startShot, release, passTo, steal, jump, cross, switchDef, bestMate };
    S.isHuman = isHuman; S.start();
    return S;
  }
  root.D9Sim = { create, HOOP, ARC, BX, ZMAX, SHOT_T, LAY_T };
})(typeof window === 'undefined' ? globalThis : window);
