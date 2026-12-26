// Spillerfigurerne: bygget af simple former, med arme og ben der regnes ud fra hvor hænder og fødder skal være.
(function () {
  'use strict';
  const V = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  // Udseende ud fra videoerne. Kan rettes i spillet under "Udseende".
  const LOOK = {
    Jacob: { haar: 'kort', hf: '#3b2a20', skaeg: 0, baand: '', top: 'tshirt', sko: '#f2f2ee' },
    Casper: { haar: 'kort', hf: '#54392a', skaeg: 1, baand: '#1b1b1f', top: 'tshirt', sko: '#2a2a30' },
    Thomas: { haar: 'kort', hf: '#33241b', skaeg: 2, baand: '', top: 'tshirt', sko: '#e9e9e4' },
    Benjamin: { haar: 'kroellet', hf: '#231913', skaeg: 1, baand: '', top: 'aermeloes', sko: '#9cc9e6' },
    Nicklas: { haar: 'kort', hf: '#4b3425', skaeg: 1, baand: '', top: 'tshirt', sko: '#1d1d20' },
    Faber: { haar: 'skaldet', hf: '#7b6a5c', skaeg: 1, baand: '', top: 'aermeloes', sko: '#d8e04a', tights: 1 },
    Frederik: { haar: 'skaldet', hf: '#a06d45', skaeg: 2, baand: '', top: 'tshirt', sko: '#2b2620' },
    Moltved: { haar: 'kort', hf: '#6b4a31', skaeg: 1, baand: '', top: 'aermeloes', sko: '#b9bcc0' },
    Nicehair: { haar: 'langt', hf: '#8e4a2a', skaeg: 1, baand: '#a5322c', top: 'aermeloes', sko: '#ef6a22' },
    Daniel: { haar: 'kort', hf: '#7b5a3d', skaeg: 0, baand: '', top: 'tshirt', sko: '#f2f2ee' },
    Philip: { haar: 'stub', hf: '#5b4030', skaeg: 2, baand: '', top: 'tshirt', sko: '#d3222a' },
    Lous: { haar: 'kort', hf: '#6a4c35', skaeg: 0, baand: '', top: 'tshirt', sko: '#f2f2ee' },
  };
  const KIT = [{ navn: 'Hvid', top: '#f4f3ee', tekst: '#1a2027', kant: '#e2703a', shorts: '#23262d' }, { navn: 'Sort', top: '#1b1c21', tekst: '#f6f4ee', kant: '#e2703a', shorts: '#2b3350' }];

  const lathe = (pts, seg = 14) => new THREE.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const G = {
    torso: lathe([[0.001, -0.1], [0.178, -0.1], [0.176, 0], [0.166, 0.12], [0.176, 0.26], [0.202, 0.4], [0.2, 0.47], [0.165, 0.535], [0.1, 0.57], [0.06, 0.59]], 22),
    hofte: lathe([[0.001, -0.16], [0.1, -0.15], [0.17, -0.08], [0.172, 0.04], [0.001, 0.05]], 16),
    laar: lathe([[0.001, 0.03], [0.085, 0], [0.09, -0.12], [0.074, -0.3], [0.058, -0.44], [0.05, -0.47], [0.001, -0.49]], 12),
    ben: lathe([[0.001, 0.04], [0.054, 0], [0.062, -0.1], [0.056, -0.2], [0.038, -0.34], [0.036, -0.43], [0.001, -0.45]], 12),
    bukseben: lathe([[0.1, 0.05], [0.118, -0.04], [0.128, -0.33], [0.12, -0.335], [0.09, -0.3]], 14),
    sok: lathe([[0.041, -0.29], [0.043, -0.3], [0.043, -0.44], [0.03, -0.45]], 12),
    overarm: lathe([[0.001, 0.05], [0.05, 0.02], [0.055, -0.06], [0.05, -0.16], [0.04, -0.27], [0.001, -0.31]], 12),
    underarm: lathe([[0.001, 0.03], [0.041, 0], [0.045, -0.06], [0.035, -0.17], [0.027, -0.26], [0.001, -0.28]], 12),
    aerme: lathe([[0.03, 0.075], [0.07, 0.045], [0.08, -0.02], [0.083, -0.17], [0.075, -0.172]], 14),
    hals: new THREE.CylinderGeometry(0.052, 0.062, 0.13, 12), kugle: new THREE.SphereGeometry(1, 20, 14), kugleS: new THREE.SphereGeometry(1, 10, 8),
    boks: new THREE.BoxGeometry(1, 1, 1),
    haette: new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), skaeg: new THREE.SphereGeometry(1, 20, 10, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.6, Math.PI * 0.34),
    baand: new THREE.CylinderGeometry(1, 1, 1, 24, 1, true),
    sko: (() => { const g = new THREE.SphereGeometry(1, 16, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i), z = p.getZ(i); if (y < -0.35) y = -0.35; if (z > 0) y *= 1 - 0.35 * z; p.setY(i, y); } g.computeVertexNormals(); return g; })(),
  };
  const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
  function jersey(kit, navn) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
    x.fillStyle = kit.top; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = kit.kant; x.fillRect(0, 488, 1024, 10);
    // lathe: u=0 ligger ved +z (brystet), u=0.5 ved ryggen
    x.fillStyle = kit.tekst; x.textAlign = 'center'; x.textBaseline = 'middle';
    const put = (t, u, y, s, w) => { x.save(); x.translate(u * 1024, y); x.font = `800 ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`; const m = x.measureText(t).width; if (m > w) x.scale(w / m, 1); x.fillText(t, 0, 0); x.restore(); };
    put(navn.toUpperCase(), 0.5, 180, 104, 330);
    for (const u of [0, 1]) put('D9', u, 215, 130, 200);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const DOWN = new V(0, -1, 0), tmp = new V(), tmp2 = new V(), q1 = new THREE.Quaternion();
  function ik(a, t, l1, l2, pole, joint, end) {
    tmp.subVectors(t, a); let d = tmp.length(); const m = l1 + l2 - 0.004; if (d > m) { tmp.multiplyScalar(m / d); d = m; } if (d < 0.06) { tmp.set(0, -0.06, 0); d = 0.06; }
    end.addVectors(a, tmp); tmp.multiplyScalar(1 / d);
    const x = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    tmp2.copy(pole).addScaledVector(tmp, -pole.dot(tmp)).normalize();
    joint.copy(a).addScaledVector(tmp, x).addScaledVector(tmp2, h);
  }
  function put(m, a, b) { m.position.copy(a); tmp.subVectors(b, a).normalize(); m.quaternion.setFromUnitVectors(DOWN, tmp); }

  class Figur {
    constructor(navn, look, kitNr, cm) {
      const L = this.look = look, kit = KIT[kitNr], g = this.g = new THREE.Group(); this.navn = navn; this.sc = cm / 185;
      const skin = mat('#dca98a'), top = mat('#ffffff', { map: jersey(kit, navn) }), topF = mat(kit.top, { side: THREE.DoubleSide }), sh = mat(L.tights ? '#17181c' : kit.shorts, { side: THREE.DoubleSide }), hair = mat(L.hf), sok = mat(kitNr ? '#26272c' : '#f3f3ef'), sko = mat(L.sko), sort = mat('#15161a'), hvid = mat('#ffffff');
      this.mats = [skin, top, topF, sh, hair, sok, sko, sort, hvid];
      const add = (geo, m, par, sx = 1, sy = sx, sz = sx, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
      this.torso = new THREE.Group(); g.add(this.torso);
      add(G.torso, top, this.torso, 1, 1, 0.66); add(G.hofte, sh, this.torso, 1, 1, 0.72, 0, -0.03, 0);
      add(G.hals, skin, this.torso, 1, 1, 1, 0, 0.61, 0.005);
      const H = this.head = new THREE.Group(); H.position.set(0, 0.765, 0.02); this.torso.add(H);
      add(G.kugle, skin, H, 0.105, 0.135, 0.118); add(G.kugle, skin, H, 0.078, 0.07, 0.085, 0, -0.075, 0.018);
      for (const s of [-1, 1]) {
        add(G.kugleS, skin, H, 0.016, 0.03, 0.022, s * 0.106, -0.008, -0.002);
        add(G.kugleS, hvid, H, 0.021, 0.015, 0.01, s * 0.04, 0.012, 0.106); add(G.kugleS, sort, H, 0.0105, 0.0115, 0.008, s * 0.039, 0.012, 0.113);
        add(G.boks, L.haar === 'skaldet' && !L.skaeg ? skin : hair, H, 0.045, 0.01, 0.014, s * 0.041, 0.041, 0.108).rotation.z = s * -0.1;
      }
      add(G.kugleS, skin, H, 0.015, 0.024, 0.022, 0, -0.018, 0.122); add(G.boks, mat('#9a5148'), H, 0.044, 0.008, 0.008, 0, -0.063, 0.106);
      if (L.haar === 'stub') { const s = mat(new THREE.Color(L.hf).lerp(new THREE.Color('#dca98a'), 0.45)); add(G.haette, s, H, 0.112, 0.141, 0.125, 0, 0.012, -0.007).rotation.x = -0.36; }
      if (L.haar === 'kort' || L.haar === 'langt') {
        add(G.haette, hair, H, 0.114, 0.142, 0.126, 0, 0.016, -0.008).rotation.x = -0.3;
        add(G.kugle, hair, H, 0.088, 0.042, 0.06, 0.01, 0.118, 0.055).rotation.z = -0.12;
        if (L.haar === 'langt') { add(G.kugle, hair, H, 0.118, 0.15, 0.07, 0, -0.06, -0.075); for (const s of [-1, 1]) add(G.kugle, hair, H, 0.03, 0.12, 0.055, s * 0.103, -0.055, -0.025); }
      }
      if (L.haar === 'kroellet') {
        let r = 7; const f = () => (r = (r * 16807) % 2147483647) / 2147483647;
        add(G.haette, hair, H, 0.12, 0.15, 0.13, 0, 0.018, -0.012).rotation.x = -0.35;
        for (let i = 0; i < 30; i++) { const a = f() * Math.PI * 2, b = f() * 1.95, x = Math.sin(b) * Math.sin(a), z = Math.sin(b) * Math.cos(a); if (z > 0.35 && b > 0.95) continue; const s = 0.036 + f() * 0.018; add(G.kugleS, hair, H, s, s, s, x * 0.122, Math.cos(b) * 0.15 + (b > 1.5 ? -0.05 : 0.01), z * 0.128 - 0.012); }
      }
      if (L.skaeg) { const m = L.skaeg === 2 ? hair : mat(new THREE.Color(L.hf).lerp(new THREE.Color('#dca98a'), 0.6)), k = L.skaeg === 2 ? 1.04 : 1.0; add(G.skaeg, m, H, 0.103 * k, 0.158 * k, 0.12 * k, 0, 0.014, 0.014); add(G.boks, m, H, 0.064, 0.012, 0.016, 0, -0.044, 0.114); add(G.boks, mat('#9a5148'), H, 0.04, 0.009, 0.01, 0, -0.064, 0.125); }
      if (L.baand) add(G.baand, mat(L.baand, { side: THREE.DoubleSide }), H, 0.116, 0.032, 0.128, 0, 0.066, -0.004).rotation.x = -0.12;
      this.limb = {};
      for (const [n, s] of [['L', 1], ['R', -1]]) {
        const l = this.limb[n] = { s, thigh: add(G.laar, L.tights ? sh : skin, g), shin: add(G.ben, L.tights ? sh : skin, g), foot: new THREE.Group(), up: add(G.overarm, skin, g), low: add(G.underarm, skin, g), hand: new THREE.Group(), knee: new V(), ank: new V(), elb: new V(), wri: new V(), ft: new V(s * 0.12, 0.09, 0), ht: new V(s * 0.27, 0.85, 0.05), fp: 0 };
        add(G.bukseben, sh, l.thigh); if (!L.tights) add(G.sok, sok, l.shin);
        if (L.top === 'tshirt') add(G.aerme, topF, l.up); else add(G.kugleS, topF, this.torso, 0.06, 0.05, 0.075, s * 0.135, 0.505, 0);
        g.add(l.foot); add(G.sko, sko, l.foot, 0.056, 0.075, 0.15, 0, -0.03, 0.055); add(G.boks, L.sko === '#f2f2ee' ? sort : hvid, l.foot, 0.09, 0.022, 0.24, 0, -0.068, 0.05); add(G.kugleS, sko, l.foot, 0.05, 0.055, 0.06, 0, 0.01, -0.01);
        g.add(l.hand); add(G.kugleS, skin, l.hand, 0.042, 0.058, 0.026, 0, -0.045, 0); add(G.kugleS, skin, l.hand, 0.014, 0.034, 0.015, -s * 0.034, -0.03, 0.014);
      }
      this.ph = Math.random() * 6; this.py = 0.93; this.lean = 0.08; this.twist = 0; this.sway = 0; this.t = Math.random() * 9; this.headY = 0; this.headX = 0;
      g.scale.setScalar(this.sc); this.pose({ st: 'menu', vx: 0, vz: 0 }, 1, null);
    }
    // o: tilstand fra spillet. ballL: boldens plads set fra spilleren (eller null)
    pose(o, dt, ballL) {
      this.t += dt; const T = this.t, sp = Math.hypot(o.vx, o.vz) / this.sc, k = 1 - Math.exp(-dt * 16), kh = 1 - Math.exp(-dt * (o.fast ? 34 : 17));
      const lf = o.lvz || 0, ls = o.lvx || 0, st = o.st, air = (o.y || 0) > 0.04, idle = sp < 0.35;
      this.ph += sp * dt * (sp > 3 ? 2.35 : 2.9) + 0;
      let py = 0.95, lean = 0.06 + clamp(lf * 0.045, -0.12, 0.26), tw = 0, sway = clamp(-ls * 0.03, -0.12, 0.12), hy = o.look || 0, hx = 0; const F = {}, Hn = {}, A = this.limb;
      const amp = clamp(sp * 0.115, 0, 0.42), dl = sp || 1;
      for (const n of ['L', 'R']) {
        const s = A[n].s, a = this.ph + (s > 0 ? 0 : Math.PI), w = o.guard ? 0.25 : 0.125;
        const stride = Math.cos(a) * amp, up = Math.max(0, -Math.sin(a)) * clamp(sp * 0.06, 0, 0.3);
        F[n] = idle ? [s * w, 0.085, s * (o.guard ? 0.05 : 0.02), 0] : [s * w * (o.guard ? 0.9 : 0.75) + (ls / dl) * stride, 0.085 + up, (lf / dl) * stride - 0.03, Math.sin(a) < -0.1 ? clamp(sp * 0.13, 0, 0.75) * clamp(lf / dl, 0, 1) : 0];
        const sw = Math.cos(a) * -1;
        Hn[n] = sp > 1.2 ? [s * 0.24, 1.02 + Math.max(0, sw) * 0.18, 0.12 + sw * clamp(sp * 0.07, 0, 0.32)] : [s * 0.27, 0.87 + Math.sin(T * 1.7 + s) * 0.006, 0.06];
      }
      if (!idle) { py -= 0.03 + Math.abs(Math.sin(this.ph)) * 0.03; tw = Math.cos(this.ph) * clamp(sp * 0.03, 0, 0.16); }
      else py += Math.sin(T * 1.7) * 0.004;
      if (o.guard) { py -= 0.17; lean = 0.3; Hn.L = [0.55, 1.12 + Math.sin(T * 5) * 0.04, 0.32]; Hn.R = [-0.55, 1.12 + Math.cos(T * 5) * 0.04, 0.32]; hx = -0.2; }
      else if (o.ready && idle) { py -= 0.05; lean = 0.16; Hn.L = [0.2, 1.12, 0.33]; Hn.R = [-0.2, 1.12, 0.33]; }
      const b = ballL;
      if (b && st === 'run' || b && st === 'cross') {
        const n = b.x < 0 ? 'R' : 'L', m = n === 'R' ? 'L' : 'R';
        if (o.hold) { Hn.L = [b.x + 0.12, b.y, b.z - 0.02]; Hn.R = [b.x - 0.12, b.y, b.z - 0.02]; py -= 0.04; lean = 0.14; }
        else { Hn[n] = [b.x * 1.02, Math.max(b.y + 0.13, 0.86), b.z]; Hn[m] = [A[m].s * 0.34, 1.05, 0.28]; py -= 0.06; lean += 0.1; if (st === 'cross') { py -= 0.12; lean += 0.12; } }
      }
      switch (st) {
        case 'shoot': {
          if (!o.released && b) { const c = clamp(o.t / 0.3, 0, 1) * (1 - clamp((o.t - 0.3) / 0.25, 0, 1)); py -= 0.16 * c; lean = 0.12 * c; Hn.R = [b.x - 0.02, b.y - 0.1, b.z - 0.05]; Hn.L = [b.x + 0.13, b.y - 0.02, b.z]; }
          else { Hn.R = [-0.1, 2.12, 0.34]; Hn.L = [0.17, 1.98, 0.22]; lean = 0; } hx = -0.25; if (air) { F.L = [0.11, 0.05, -0.05, 0.6]; F.R = [-0.11, 0.05, -0.02, 0.6]; } break;
        }
        case 'layup': {
          const r = o.hand > 0 ? 'R' : 'L', q = r === 'R' ? 'L' : 'R', s = A[r].s;
          if (o.dunk) { Hn.L = [0.1, 2.2, 0.36]; Hn.R = [-0.1, 2.2, 0.36]; F.L = [0.16, 0.42, -0.25, 0.8]; F.R = [-0.16, 0.42, -0.25, 0.8]; if (o.released && o.t < 0.95) { lean = -0.05; } }
          else { Hn[r] = b ? [b.x, b.y - 0.1, b.z - 0.03] : [s * 0.08, 2.14, 0.3]; Hn[q] = [-s * 0.3, 1.3, 0.3]; F[r] = [s * 0.12, 0.5, 0.26, 0.2]; F[q] = [-s * 0.1, 0.1, -0.12, 0.8]; lean = 0.02; } hx = -0.3; break;
        }
        case 'jump': Hn.R = [-0.14, 2.14, 0.26]; Hn.L = [0.2, 2.02, 0.2]; lean = 0.02; hx = -0.35; F.L = [0.12, 0.1, -0.16, 0.7]; F.R = [-0.12, 0.08, -0.1, 0.7]; break;
        case 'contest': Hn.R = [-0.12, 2.08, 0.34]; Hn.L = [0.5, 1.3, 0.3]; hx = -0.2; break;
        case 'reach': { const c = Math.sin(clamp(o.t / 0.32, 0, 1) * Math.PI); py -= 0.16; lean = 0.42; Hn.R = [-0.1, 0.95, 0.35 + 0.42 * c]; Hn.L = [0.5, 1.15, 0.2]; break; }
        case 'pass': { const c = clamp(o.t / 0.12, 0, 1); Hn.L = [0.12, 1.32, 0.25 + 0.36 * c]; Hn.R = [-0.12, 1.32, 0.25 + 0.36 * c]; lean = 0.18; break; }
        case 'jubel': { const j = Math.abs(Math.sin(T * 7)); Hn.L = [0.26, 2.0 + 0.1 * j, 0.1]; Hn.R = [-0.26, 2.0 + 0.1 * j, 0.1]; o.hop = j * 0.22; hx = -0.2; break; }
        case 'knytnaeve': { Hn.R = [-0.2, 1.5 + 0.12 * Math.sin(T * 12), 0.38]; Hn.L = [0.3, 1.0, 0.1]; hx = -0.05; break; }
        case 'skuffet': Hn.L = [0.25, 1.02, 0.02]; Hn.R = [-0.25, 1.02, 0.02]; hx = 0.35; lean = 0.12; break;
        case 'menu': Hn.L = this.navn.length % 2 ? [0.2, 1.16, 0.2] : [0.25, 1.02, 0.03]; Hn.R = this.navn.length % 2 ? [-0.2, 1.2, 0.2] : [-0.25, 1.02, 0.03]; F.L = [0.15, 0.085, 0.02, 0]; F.R = [-0.15, 0.085, 0.02, 0]; lean = 0.0; py += 0.03; hy = Math.sin(T * 0.6 + this.navn.length) * 0.18; break;
        case 'baenk': Hn.L = [0.24, 1.1, 0.2]; Hn.R = [-0.24, 1.1, 0.2]; if (o.klap) { const c = Math.abs(Math.sin(T * 9)) * 0.14 + 0.03; Hn.L = [c, 1.35, 0.36]; Hn.R = [-c, 1.35, 0.36]; } break;
      }
      if (o.stun > 0 && !o.fell) { lean = -0.12; sway = Math.sin(T * 14) * 0.16; Hn.L = [0.6, 1.25, 0]; Hn.R = [-0.6, 1.25, 0]; }
      if (o.fell && o.stun > 0) { py = 0.2; lean = -0.5; F.L = [0.2, 0.1, 0.62, -0.5]; F.R = [-0.2, 0.1, 0.66, -0.5]; Hn.L = [0.36, 0.06, -0.42]; Hn.R = [-0.36, 0.06, -0.42]; }
      this.py += (py - this.py) * k; this.lean += (lean - this.lean) * k; this.twist += (tw - this.twist) * k; this.sway += (sway - this.sway) * k; this.headY += (clamp(hy, -1, 1) - this.headY) * k; this.headX += (hx - this.headX) * k;
      const to = this.torso; to.position.set(0, this.py, 0); to.rotation.set(this.lean, this.twist, this.sway); this.head.rotation.set(this.headX - this.lean * 0.6, this.headY, 0); q1.setFromEuler(to.rotation);
      const a = new V(), pole = new V();
      for (const n of ['L', 'R']) {
        const l = A[n], s = l.s, f = F[n], h = Hn[n]; tmp.set(f[0], f[1], f[2]); l.ft.lerp(tmp, idle ? k * 0.7 : 1 - Math.exp(-dt * 30)); tmp.set(h[0], h[1], h[2]); l.ht.lerp(tmp, kh); l.fp += (f[3] - l.fp) * k;
        a.set(s * 0.093, -0.06, 0).applyQuaternion(q1).add(to.position); pole.set(s * (o.guard ? 0.35 : 0.08), 0, 1); ik(a, l.ft, 0.45, 0.41, pole, l.knee, l.ank); put(l.thigh, a, l.knee); put(l.shin, l.knee, l.ank); l.foot.position.copy(l.ank); l.foot.rotation.set(l.fp, s * 0.12, 0);
        a.set(s * 0.198, 0.475, 0).applyQuaternion(q1).add(to.position); pole.set(s * 0.75, -0.6, -0.65); ik(a, l.ht, 0.285, 0.265, pole, l.elb, l.wri); put(l.up, a, l.elb); put(l.low, l.elb, l.wri); l.hand.position.copy(l.wri); l.hand.quaternion.copy(l.low.quaternion);
      }
    }
    shadow(on) { this.g.traverse((o) => { if (o.isMesh) o.castShadow = on; }); }
    dispose() { this.g.removeFromParent(); this.mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }
  }
  window.D9Figur = { Figur, LOOK, KIT };
})();
