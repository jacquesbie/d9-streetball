// Hallen: samme gulv, streger, kurv, gardiner og trævæg som i jeres videoer.
(function () {
  'use strict';
  const M = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  function floor() {
    const S = 100, W = 20.4, L = 20.4;                    // 100 px pr. meter, x fra -10.2 til 10.2, z fra -1.6 til 18.8
    return tex(2040, 2040, (x) => {
      const X = (m) => (m + W / 2) * S, Z = (m) => (m + 1.6) * S;
      const g = x.createLinearGradient(0, 0, 0, L * S); g.addColorStop(0, '#7f97ab'); g.addColorStop(0.5, '#6f8cab'); g.addColorStop(1, '#5f7fa8'); x.fillStyle = g; x.fillRect(0, 0, W * S, L * S);
      for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '20,40,70'},${Math.random() * 0.035})`; x.fillRect(Math.random() * W * S, Math.random() * L * S, 3 + Math.random() * 26, 2 + Math.random() * 5); }
      const line = (c, w, f, d) => { x.strokeStyle = c; x.lineWidth = w * S; x.setLineDash(d ? d.map((v) => v * S) : []); x.beginPath(); f(); x.stroke(); };
      const seg = (a, b, c, d) => { x.moveTo(X(a), Z(b)); x.lineTo(X(c), Z(d)); }, arc = (cx, cz, r, a, b) => x.arc(X(cx), Z(cz), r * S, a, b);
      const GR = '#a5b95a', BL = '#3f7fd0', RD = '#c33a35', WH = '#eef1f0', BK = '#23272e';
      line(GR, 0.045, () => { seg(-10, 10.6, 10, 10.6); seg(-3.05, 4, -3.05, 18.8); seg(3.05, 4, 3.05, 18.8); seg(-6.1, 6, -6.1, 18.8); seg(6.1, 6, 6.1, 18.8); });
      line(BL, 0.05, () => { seg(-10.2, 7.3, 10.2, 7.3); seg(-8, 7.3, -8, 18.8); seg(8, 7.3, 8, 18.8); });
      line(GR, 0.05, () => arc(0, 0, 11.6, 0.12, Math.PI - 0.12)); line(RD, 0.09, () => arc(0, 0, 12, 0.1, Math.PI - 0.1));
      line(WH, 0.06, () => { seg(-4.5, 0.6, -4.5, 9); seg(4.5, 0.6, 4.5, 9); seg(-9, 9, 9, 9); seg(-9, 0, -9, 18.8); seg(9, 0, 9, 18.8); });
      line(WH, 0.06, () => { x.moveTo(X(-7.5), Z(0)); x.arc(X(-1.5), Z(0), 6 * S, Math.PI, Math.PI / 2, true); x.lineTo(X(1.5), Z(6)); x.arc(X(1.5), Z(0), 6 * S, Math.PI / 2, 0, true); });
      line(WH, 0.06, () => { x.arc(X(-1.5), Z(0), 9 * S, Math.PI * 0.93, Math.PI / 2, true); x.lineTo(X(1.5), Z(9)); x.arc(X(1.5), Z(0), 9 * S, Math.PI / 2, Math.PI * 0.07, true); }, [0.3, 0.24]);
      line(RD, 0.04, () => arc(0, 1.575, 1.25, 0, Math.PI));
      line(WH, 0.07, () => seg(-0.6, 7, 0.6, 7));
      // basket: de sorte streger
      line(BK, 0.06, () => { x.rect(X(-2.45), Z(0), 4.9 * S, 5.8 * S); seg(-10, 0, 10, 0); }); line(BK, 0.06, () => arc(0, 5.8, 1.8, 0, Math.PI));
      line(BK, 0.075, () => { const a = Math.asin(1.575 / 6.75); arc(0, 1.575, 6.75, -a, Math.PI + a); });
      for (const s of [-1, 1]) for (const z of [1.75, 2.9, 3.8, 4.7]) { x.fillStyle = BK; x.fillRect(X(s * 2.52) - 9, Z(z) - 4, 18, 8); }
      x.fillStyle = '#c9ccc9'; x.beginPath(); x.arc(X(0), Z(12.1), 11, 0, 7); x.fill(); x.strokeStyle = '#8a8f92'; x.lineWidth = 3; x.stroke();
      // skæret fra loftslamperne i det blanke gulv
      x.globalCompositeOperation = 'screen'; for (const lx of [-6.4, -2.2, 2.2, 6.4]) for (const lz of [2.2, 6.6, 11.4, 16]) { const r = 1.5 * S, q = x.createRadialGradient(X(lx), Z(lz), 0, X(lx), Z(lz), r); q.addColorStop(0, 'rgba(255,244,220,.30)'); q.addColorStop(0.35, 'rgba(255,240,215,.10)'); q.addColorStop(1, 'rgba(255,240,215,0)'); x.fillStyle = q; x.fillRect(X(lx) - r, Z(lz) - r, 2 * r, 2 * r); }
    });
  }
  function byg(scene) {
    const H = new THREE.Group(); scene.add(H); const box = (w, h, d, m, x, y, z, p = H) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 20.4), M('#ffffff', { map: floor() })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 8.6); fl.receiveShadow = true; H.add(fl);
    // endevæg
    const wall = tex(1024, 256, (x) => { x.fillStyle = '#b9bdc0'; x.fillRect(0, 0, 1024, 256); for (let i = 0; i <= 8; i++) { x.fillStyle = 'rgba(60,66,72,.55)'; x.fillRect(100 + i * 103, 0, 3, 256); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(103 + i * 103, 0, 3, 256); } const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(40,48,60,.2)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256); });
    box(15.2, 3, 0.2, M('#ffffff', { map: wall }), 0, 1.5, -1.7); box(20.4, 0.34, 0.5, M('#e8e8e4'), 0, 3.15, -1.55); box(20.4, 1.5, 0.2, M('#8f9cab'), 0, 4.05, -1.75); box(20.4, 0.3, 0.45, M('#dfe0dc'), 0, 4.9, -1.6); box(20.4, 0.12, 0.06, M('#cdbf9d'), 0, 0.06, -1.55);
    const wood = tex(512, 256, (x) => { x.fillStyle = '#9b7148'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(${i % 2 ? '60,35,15' : '230,180,120'},${0.08 + (i % 3) * 0.05})`; x.fillRect(0, i * 16, 512, 15); x.fillStyle = 'rgba(40,22,8,.5)'; x.fillRect(0, i * 16 + 15, 512, 1.5); } });
    wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 2);
    box(20.4, 2.2, 0.2, M('#ffffff', { map: wood, emissive: '#3a2410' }), 0, 6.1, -2.6);
    for (const s of [-1, 1]) { box(1.5, 2.7, 0.1, M('#2f3236'), s * 7, 1.35, -1.58); box(1.1, 2.4, 0.12, M('#5a5550'), s * 7.05, 1.2, -1.54); box(0.55, 4.9, 0.6, M('#eceae4'), s * 8.45, 2.45, -1.1); box(0.62, 1.25, 0.7, M('#1f4a3b'), s * 8.45, 0.62, -1.08); }
    const sign = (t, bg, fg) => tex(128, 160, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 128, 160); x.fillStyle = fg; x.font = '800 74px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.fillText(t, 64, 108); });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.6), M('#fff', { map: sign('17', '#26272b', '#f0762c') })); p.position.set(s * 8.45, 3, -0.78); H.add(p); }
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), M('#fff', { map: sign('G', '#1f4a3b', '#e8efe9') })); g.position.set(-8.45, 0.95, -0.71); H.add(g);
    const post = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), M('#f6f6f4')); post.position.set(2.1, 1.75, -1.58); H.add(post); box(0.12, 0.12, 0.02, M('#cc2b2b'), 2.2, 1.85, -1.57);
    // loft med spær og lamper
    const loft = new THREE.Group(); H.add(loft); const w2 = wood.clone(); w2.repeat.set(4, 5); w2.needsUpdate = true;
    const lo = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 21), M('#c9b59d', { map: w2 })); lo.rotation.x = Math.PI / 2; lo.position.set(0, 7.3, 8); loft.add(lo);
    for (let i = 0; i < 6; i++) box(20.4, 0.42, 0.3, M('#d8d8d4'), 0, 6.95, 0.2 + i * 3.4, loft);
    const lamp = new THREE.MeshBasicMaterial({ color: '#fff6df' }), warm = new THREE.MeshBasicMaterial({ color: '#ffc983' });
    for (const z of [2, 5.4, 8.8, 12.2]) for (const x of [-6.6, -2.2, 2.2, 6.6]) box(1.1, 0.07, 0.3, lamp, x, 6.68, z, loft);
    for (const x of [-7, -4.6, -2.3, 0, 2.3, 4.6, 7]) box(0.7, 0.05, 0.12, warm, x, 5.55, -2.2, loft);
    // gardiner i siderne
    for (const s of [-1, 1]) {
      const pg = new THREE.PlaneGeometry(20, 6.4, 220, 1), p = pg.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color('#8d8b93'), b = new THREE.Color('#c4c1c6'), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), f = Math.sin(x * 5.2 + Math.sin(x * 1.7) * 1.6) * 0.5 + Math.sin(x * 11.3 + 2) * 0.22, low = p.getY(i) < 0 ? 1.25 : 0.7; p.setZ(i, f * 0.17 * low); c.copy(a).lerp(b, 0.5 + f * 0.6); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.computeVertexNormals(); const m = new THREE.Mesh(pg, M('#ffffff', { vertexColors: true, side: THREE.DoubleSide })); m.rotation.y = -s * Math.PI / 2; m.position.set(s * 9.15, 3.25, 8.4); H.add(m);
      box(0.3, 0.05, 20, M(s < 0 ? '#c9682f' : '#4a5a72'), s * 9.1, 0.03, 8.4);
    }
    // kurven: plade, ophæng, ring og net
    const K = new THREE.Group(); H.add(K); const wh = M('#f7f7f5'), dk = M('#22252b'), gy = M('#c7c9ca');
    const board = tex(720, 420, (x) => { x.fillStyle = '#f8f8f6'; x.fillRect(0, 0, 720, 420); x.strokeStyle = '#1e2127'; x.lineWidth = 16; x.strokeRect(8, 8, 704, 404); x.lineWidth = 14; x.strokeRect(243, 190, 234, 176); });
    const bd = box(1.8, 1.05, 0.05, [wh, wh, wh, wh, M('#fff', { map: board }), wh], 0, 3.425, 1.18, K); bd.castShadow = true;
    const rod = (x1, y1, z1, x2, y2, z2, r = 0.035) => { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), gy); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); K.add(m); };
    for (const s of [-1, 1]) { rod(s * 0.55, 3, 1.1, s * 0.75, 7.2, 1.1); rod(s * 0.6, 3.8, 1.1, s * 0.9, 7.2, 3.6); rod(s * 0.7, 5.6, 1.1, -s * 0.7, 7.1, 1.1, 0.02); } rod(-0.6, 4.4, 1.1, 0.6, 4.4, 1.1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.016, 10, 36), M('#ef5a24', { emissive: '#5a1804' })); ring.rotation.x = Math.PI / 2; ring.position.set(0, 3.05, 1.575); ring.castShadow = true; K.add(ring); box(0.16, 0.1, 0.16, M('#ef5a24'), 0, 3.03, 1.27, K);
    const n = 14, rows = 6, pos = new Float32Array(n * rows * 2 * 2 * 3), net = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffffff' })); net.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); net.position.set(0, 3.04, 1.575); net.frustumCulled = false; K.add(net);
    const N = { t: 9, k: 0 }; const pt = (r, i) => { const a = (i + (r % 2) * 0.5) / n * Math.PI * 2, u = r / rows, w = Math.exp(-N.t * 4) * N.k, rad = 0.232 - 0.115 * Math.pow(u, 0.7) + w * 0.09 * Math.sin(u * 5 - N.t * 22), y = -0.43 * u * (1 + w * 0.12 * Math.sin(N.t * 26)); return [Math.sin(a) * rad + w * 0.05 * u * Math.sin(N.t * 19), y, Math.cos(a) * rad + w * 0.07 * u * Math.cos(N.t * 17)]; };
    const drawNet = () => { let j = 0; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) for (const o of [0, 1]) { const a = pt(r, i), b = pt(r + 1, r % 2 ? i + o : i - 1 + o); pos.set(a, j); pos.set(b, j + 3); j += 6; } net.geometry.attributes.position.needsUpdate = true; }; drawNet();
    // tasker og flasker ude ved siden
    const bag = (x, z, c, s) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), M(c)); o.scale.set(0.34 * s, 0.2 * s, 0.24 * s); o.position.set(x, 0.17 * s, z); o.castShadow = true; H.add(o); };
    bag(8.4, 10.7, '#26282e', 1.2); bag(8.1, 11.5, '#5c2d2b', 0.9); bag(8.55, 9.6, '#3a4250', 1); for (const [z, c] of [[10.1, '#dc5a2a'], [11.1, '#5fb3d8'], [12, '#e8e8e8']]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10), M(c)); o.position.set(7.95, 0.12, z); H.add(o); }
    // lys
    scene.add(new THREE.HemisphereLight('#fff6ea', '#7f93ad', 1.75)); const sun = new THREE.DirectionalLight('#fff3df', 1.9); sun.position.set(-3.5, 11, 9.5); sun.target.position.set(0, 0, 5); scene.add(sun, sun.target);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 2, far: 24 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.castShadow = true;
    return { loft, sun, swish(k) { N.t = 0; N.k = k; }, step(dt) { if (N.t < 2) { N.t += dt; drawNet(); } } };
  }
  function bold() {
    const t = tex(512, 256, (x) => { x.fillStyle = '#d9622b'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 1800; i++) { x.fillStyle = 'rgba(90,30,8,.22)'; x.fillRect(Math.random() * 512, Math.random() * 256, 2, 2); } x.strokeStyle = '#221611'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 128); x.lineTo(512, 128); for (const c of [0, 128, 256, 384, 512]) { x.moveTo(c, 0); x.lineTo(c, 256); } x.stroke(); });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.121, 24, 18), M('#fff', { map: t })); m.castShadow = true; return m;
  }
  window.D9Hal = { byg, bold };
})();
