// Menu, styring, kamera og grafik. Reglerne ligger i sim.js.
(function () {
  'use strict';
  const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], { Figur, LOOK, KIT } = window.D9Figur, Lyd = window.D9Lyd, SIM = window.D9Sim, DATA = window.D9SPIL.spillere, by = Object.fromEntries(DATA.map((d) => [d.navn, d]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'd9-tremodtre';
  const save = { mode: '1', level: 'normal', target: '11', teams: [['Jacob', 'Moltved', 'Casper'], ['Faber', 'Nicklas', 'Thomas']], looks: {}, sound: true, seen: false };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.teams && s.teams.flat().length === 6 && s.teams.flat().every((n) => by[n])) Object.assign(save, s); } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  const look = (n) => Object.assign({}, LOOK[n], save.looks[n]);
  Lyd.on = save.sound;

  // ---------- scenen ----------
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('#stage'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#wait p').textContent = 'Din browser kan ikke vise 3D-grafik (WebGL). Prøv en anden browser.'; return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3b3733'); const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 60), ballM = window.D9Hal.bold(); scene.add(ballM);
  const coarse = matchMedia('(pointer: coarse)').matches; let hal, ratio = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2), W = 1, H = 1;
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 11; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill(); return new THREE.CanvasTexture(c); })();
  const ring = (c, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: ringTex, color: c, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.visible = false; scene.add(m); return m; };
  const rings = [ring('#ff7a35', 1.3), ring('#7fd0ff', 1.3)], drop = ring('#ffffff', 0.7);
  function size() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  addEventListener('resize', size);

  // ---------- portrætter ----------
  const pics = {};
  function portraits(names) {
    const S = 200, c = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(S, S, false); r.toneMapping = THREE.ACESFilmicToneMapping;
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(20, 1, 0.1, 10); s.add(new THREE.HemisphereLight('#fff6ea', '#8fa0b5', 2)); const d = new THREE.DirectionalLight('#fff3df', 2.1); d.position.set(-2, 3, 4); s.add(d);
    for (const n of names) for (const kit of [0, 1]) { const f = new Figur(n, look(n), kit, 185); f.g.rotation.y = 0.3; s.add(f.g); k.position.set(0, 1.68, 2.1); k.lookAt(0, 1.61, 0); r.render(s, k); pics[n + kit] = c.toDataURL('image/png'); f.dispose(); }
    r.dispose(); r.forceContextLoss();
  }

  // ---------- menuen ----------
  let act = { t: 0, i: 0 }, focus = save.teams[0][0], line = [];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const where = (n) => { for (const t of [0, 1]) { const i = save.teams[t].indexOf(n); if (i >= 0) return { t, i }; } return null; };
  const SKILL = [['Ved kurven', 'naer'], ['Kort skud', 'kort'], ['Mellemskud', 'mid'], ["2'ere", 'to'], ['Aflevering', 'aflev'], ['Boldkontrol', 'bold'], ['Returer', 'retur'], ['Steals', 'steal'], ['Blocks', 'blok'], ['På sin mand', 'forsvar'], ['Hop', 'hop'], ['Tempo', 'tempo']];
  function shotMap(d) {
    const dots = d.skud.slice().sort((a, b) => a[2] - b[2]).map(([u, v, m]) => `<circle cx="${u}" cy="${v}" r=".2" ${m ? 'fill="#ff7a35" stroke="#3a1504" stroke-width=".05"' : 'fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".07"'}/>`).join('');
    return `<svg viewBox="-7.6 0 15.2 11" role="img" aria-label="${d.navn}s skud på banen"><g fill="none" stroke="#1f2830" stroke-width=".09"><path d="M-2.45 0V5.8H2.45V0M-1.8 5.8A1.8 1.8 0 0 0 1.8 5.8M-6.56 0A6.75 6.75 0 1 0 6.56 0"/></g><circle cx="0" cy="1.575" r=".25" fill="none" stroke="#fff" stroke-width=".1"/>${dots}</svg>`;
  }
  function card() {
    const d = by[focus], z = d.z, tot = ['naer', 'kort', 'mid', 'to'].reduce((a, k) => [a[0] + z[k][0], a[1] + z[k][1]], [0, 0]);
    $('#card').innerHTML = `<header><h3>${d.navn}</h3><p>${d.kampe} kampe, ${d.cm} cm${d.hopcm ? ', hop ' + Math.round(d.hopcm) + ' cm' : ''}</p></header><div class="two"><div class="bars">${SKILL.map(([n, k]) => `<div><span>${n}</span><i style="--v:${(d.k[k] - 25) / 74 * 100}%"></i><b>${d.k[k]}</b></div>`).join('')}</div><div class="shots">${shotMap(d)}<p>Sæsonens skud. Ramt ${tot[0]} af ${tot[1]}, heraf ${z.to[0]} af ${z.to[1]} 2'ere.</p>${d.kampe < 5 ? '<p>Kun få kampe, så tallene ligger tæt på gennemsnittet.</p>' : ''}<p style="margin-top:10px"><button type="button" id="edit">Udseende</button></p></div></div>`;
    $('#edit').onclick = () => editLook(focus);
  }
  function menu() {
    const names = save.mode === '2' ? ['Spiller 1', 'Spiller 2'] : save.mode === '0' ? ['', ''] : ['dig', 'computeren'];
    $('#slots').innerHTML = [0, 1].map((t) => `<div><h2>${KIT[t].navn}<small>${names[t]}</small></h2><div class="three">${save.teams[t].map((n, i) => `<button type="button" class="pic t${t}" data-t="${t}" data-i="${i}" aria-pressed="${act.t === t && act.i === i}" aria-label="Plads ${i + 1} på ${KIT[t].navn}: ${n}"><img alt="" src="${pics[n + t]}"><span>${n}</span></button>`).join('')}</div></div>`).join('');
    $('#roster').innerHTML = DATA.map((d) => { const w = where(d.navn); return `<button type="button" class="pic ${w ? 't' + w.t : ''}" data-n="${d.navn}" aria-pressed="${focus === d.navn}"><img alt="" src="${pics[d.navn + (w ? w.t : 0)]}"><span>${d.navn}</span></button>`; }).join('');
    for (const g of $$('.seg')) for (const b of g.children) { b.type = 'button'; b.setAttribute('aria-pressed', String(save[g.dataset.opt]) === b.value); }
    card(); keysHelp($('#how .keys')); store();
  }
  function lineup() {
    line.forEach((f) => f.dispose()); line = [];
    save.teams.forEach((tm, t) => tm.forEach((n, i) => { const f = new Figur(n, look(n), t, by[n].cm); f.g.position.set((t ? 0.62 : -0.62) + (t ? 1 : -1) * i * 0.92, 0, 6.3 + i * 0.28); f.g.rotation.y = (t ? -1 : 1) * (0.1 + i * 0.1); scene.add(f.g); line.push(f); }));
  }
  function setTeams(a, b) { save.teams = [a, b]; focus = a[0]; act = { t: 0, i: 0 }; menu(); lineup(); }
  $('#slots').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; act = { t: +b.dataset.t, i: +b.dataset.i }; focus = save.teams[act.t][act.i]; Lyd.init(); Lyd.ui(); menu(); };
  $('#roster').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const n = b.dataset.n, w = where(n), old = save.teams[act.t][act.i]; Lyd.init(); Lyd.ui(); focus = n; $('#realnote').hidden = true; $('#real').value = '';
    if (n !== old) { if (w) save.teams[w.t][w.i] = old; save.teams[act.t][act.i] = n; }
    act = act.i < 2 ? { t: act.t, i: act.i + 1 } : { t: 1 - act.t, i: 0 }; const y = $('#panel').scrollTop; menu(); lineup(); $('#panel').scrollTop = y; const f = $(`#roster [data-n="${n}"]`); if (f) f.focus({ preventScroll: true });
  };
  $('#mix').onclick = () => { const s = DATA.map((d) => d.navn).sort(() => Math.random() - 0.5); $('#realnote').hidden = true; $('#real').value = ''; setTeams(s.slice(0, 3), s.slice(3, 6)); };
  const REAL = window.D9SPIL.kampe; $('#real').insertAdjacentHTML('beforeend', REAL.map((g, i) => `<option value="${i}">${g.t}</option>`).join(''));
  $('#real').onchange = (e) => { const g = REAL[e.target.value], n = $('#realnote'); if (!g) { n.hidden = true; return; } setTeams(g.a.slice(0, 3), g.b.slice(0, 3)); const extra = [...g.a.slice(3), ...g.b.slice(3)]; n.hidden = false; n.textContent = `Den dag vandt ${g.a.slice(0, 3).join(', ')} ${g.s[0]}–${g.s[1]}.` + (extra.length ? ` ${extra.join(' og ')} skiftede også ind.` : ''); };
  for (const g of $$('.seg')) g.onclick = (e) => { if (e.target.value === undefined) return; save[g.dataset.opt] = e.target.value; menu(); };

  function keysHelp(el) {
    const K = (s) => s.split(' ').map((k) => `<kbd>${k.replace(/_/g, ' ')}</kbd>`).join(' '), row = (a) => `<tr>${a.map((c) => `<td>${c}</td>`).join('')}</tr>`;
    if (document.body.classList.contains('touch')) el.innerHTML = `<table>${row(['<b>Cirklen til venstre</b>', 'Løb. Helt ud til kanten er sprint.'])}${row(['<b>Skyd</b>', 'Hold nede, og slip, når måleren er i det grønne. Tæt på kurven bliver det et layup. I forsvar er det hop og block.'])}${row(['<b>Aflever</b>', 'Peg med cirklen for at vælge hvem. I forsvar skifter den spiller.'])}${row(['<b>Finte</b>', 'Driblefinte. I forsvar er det steal.'])}</table>`;
    else if (save.mode === '2') el.innerHTML = `<table><tr><th></th><th>Hvid (spiller 1)</th><th>Sort (spiller 2)</th></tr>${row(['Løb', K('W A S D'), 'Piletasterne'])}${row(['Skyd, hop', K('F'), K('L')])}${row(['Aflever, skift', K('G'), K('K')])}${row(['Finte, steal', K('H'), K('J')])}${row(['Sprint', K('Venstre_Shift'), K('Højre_Shift')])}</table>`;
    else el.innerHTML = `<table>${row(['Løb', 'Piletasterne eller ' + K('W A S D')])}${row(['Skyd', K('Mellemrum') + ' Hold nede, og slip i det grønne. Tæt på kurven bliver det et layup. I forsvar er det hop og block.'])}${row(['Aflever', K('K') + ' Hold en retning for at vælge hvem. I forsvar skifter den spiller.'])}${row(['Finte', K('L') + ' I forsvar er det steal.'])}${row(['Sprint', K('Shift')])}${row(['Pause', K('P')])}</table>`;
    el.insertAdjacentHTML('beforeend', `<p class="note" style="margin-top:10px">Husregler: 1 point inden for den sorte bue og 2 udenfor. Det hold, der scorer, checker bolden. Tager I bolden i forsvar, skal den ud over buen først. Slipper du styringen i forsvar, følger spilleren selv sin mand.</p>`);
  }
  function dialog(title, body, actions) {
    $('#dh').textContent = title; $('#db').innerHTML = body; const a = $('#da'); a.innerHTML = ''; for (const [t, f, main] of actions) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (main) b.className = 'main'; b.onclick = f; a.append(b); } $('#dlg').hidden = false; a.firstChild.focus();
  }
  const shut = () => { $('#dlg').hidden = true; };
  function editLook(n) {
    const L = look(n), sel = (id, t, o) => `<label>${t}<select id="lk-${id}">${o.map(([v, s]) => `<option value="${v}" ${String(L[id]) === String(v) ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`, col = (id, t) => `<label>${t}<input type="color" id="lk-${id}" value="${L[id] || '#1b1b1f'}"></label>`;
    dialog('Udseende: ' + n, `<div class="look"><img alt="${n}" src="${pics[n + 0]}"><div class="f">${sel('haar', 'Hår', [['kort', 'Kort'], ['stub', 'Karseklip'], ['skaldet', 'Skaldet'], ['kroellet', 'Langt krøllet'], ['langt', 'Langt glat']])}${col('hf', 'Hårfarve')}${sel('skaeg', 'Skæg', [[0, 'Intet'], [1, 'Stubbe'], [2, 'Fuldskæg']])}${sel('pb', 'Pandebånd', [['', 'Nej'], ['1', 'Ja']]).replace(L.baand ? 'value="1"' : '\0', 'value="1" selected')}${col('baand', 'Båndfarve')}${sel('top', 'Trøje', [['tshirt', 'T-shirt'], ['aermeloes', 'Ærmeløs']])}${col('sko', 'Sko')}</div></div><p class="note">Gemmes kun i denne browser.</p>`, [['Færdig', () => { shut(); menu(); lineup(); }, true], ['Nulstil', () => { delete save.looks[n]; portraits([n]); store(); editLook(n); }]]);
    $('#db').onchange = () => { const g = (i) => $('#lk-' + i).value; save.looks[n] = { haar: g('haar'), hf: g('hf'), skaeg: +g('skaeg'), baand: g('pb') ? g('baand') : '', top: g('top'), sko: g('sko') }; portraits([n]); $('#db img').src = pics[n + 0]; store(); };
  }

  // ---------- styring ----------
  const inp = [{ mx: 0, mz: 0 }, { mx: 0, mz: 0 }], keys = {}, tch = { mx: 0, mz: 0, shoot: false, pass: false, move: false };
  const M1 = { up: ['KeyW', 'ArrowUp'], dn: ['KeyS', 'ArrowDown'], lt: ['KeyA', 'ArrowLeft'], rt: ['KeyD', 'ArrowRight'], shoot: ['Space'], pass: ['KeyK', 'KeyE'], move: ['KeyL', 'KeyQ'], sprint: ['ShiftLeft', 'ShiftRight'] };
  const M2 = [{ up: ['KeyW'], dn: ['KeyS'], lt: ['KeyA'], rt: ['KeyD'], shoot: ['KeyF'], pass: ['KeyG'], move: ['KeyH'], sprint: ['ShiftLeft'] }, { up: ['ArrowUp'], dn: ['ArrowDown'], lt: ['ArrowLeft'], rt: ['ArrowRight'], shoot: ['KeyL'], pass: ['KeyK'], move: ['KeyJ'], sprint: ['ShiftRight'] }];
  addEventListener('keydown', (e) => { if (state !== 'game' || !$('#dlg').hidden) return; if (e.code === 'KeyP' || e.code === 'Escape') { pause(); return; } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys[e.code] = true; if (document.body.classList.contains('touch')) touchMode(false); });
  addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'game' && !S.over && $('#dlg').hidden && save.mode !== '0') pause(); });
  const touchMode = (on) => { document.body.classList.toggle('touch', on); keysHelp($('#how .keys')); };
  addEventListener('touchstart', () => { if (!document.body.classList.contains('touch')) touchMode(true); }, { passive: true });
  { const st = $('#stick'), nub = st.firstElementChild; let id = null; const mv = (e) => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 52, y = (e.clientY - r.top - r.height / 2) / 52; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } tch.mx = x; tch.mz = y; tch.sprint = m > 1.05; nub.style.transform = `translate(${x * 38}px,${y * 38}px)`; }, end = (e) => { if (e.pointerId !== id) return; id = null; tch.mx = tch.mz = 0; tch.sprint = false; nub.style.transform = ''; };
    st.onpointerdown = (e) => { id = e.pointerId; st.setPointerCapture(id); mv(e); }; st.onpointermove = (e) => { if (e.pointerId === id) mv(e); }; st.onpointerup = st.onpointercancel = end;
    for (const b of $$('#touch button')) { const k = b.dataset.k, up = () => { tch[k] = false; b.classList.remove('on'); }; b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); tch[k] = true; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = (e) => e.preventDefault(); } }
  function readInput() {
    let pads = []; try { pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p) => p && p.connected); } catch (e) {}
    const two = save.mode === '2';
    for (const i of two ? [0, 1] : [0]) {
      const m = two ? M2[i] : M1, d = (k) => m[k].some((c) => keys[c]), o = inp[i]; o.mx = (d('rt') ? 1 : 0) - (d('lt') ? 1 : 0); o.mz = (d('dn') ? 1 : 0) - (d('up') ? 1 : 0); for (const k of ['shoot', 'pass', 'move', 'sprint']) o[k] = d(k);
      if (i === 0) { if (tch.mx || tch.mz) { o.mx = tch.mx; o.mz = tch.mz; } for (const k of ['shoot', 'pass', 'move', 'sprint']) o[k] = o[k] || !!tch[k]; }
      const g = two && pads.length === 1 ? (i === 1 ? pads[0] : null) : pads[i];
      if (g) { const x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.hypot(x, y) > 0.2) { o.mx = x; o.mz = y; } const b = (n) => !!(g.buttons[n] && g.buttons[n].pressed); o.shoot = o.shoot || b(2); o.pass = o.pass || b(0); o.move = o.move || b(1) || b(3); o.sprint = o.sprint || b(7) || b(5); if (b(9) && !padStart) pause(); padStart = b(9); }
    }
  }
  let padStart = false;

  // ---------- kampen ----------
  let state = 'menu', S = null, figs = [], bench = [], tags = [], acc = 0, slow = 0, shake = 0, camP = new THREE.Vector3(), camT = new THREE.Vector3(), toastT = 0, lastHint = '', endT = 0, meterHold = 0, conf = null;
  function start() {
    Lyd.init(); shut(); line.forEach((f) => f.dispose()); line = []; clearGame();
    const m = save.mode; S = SIM.create({ teams: save.teams.map((t) => t.map((n) => by[n])), target: +save.target, level: save.level, humans: m === '0' ? [null, null] : m === '2' ? [{}, {}] : [{}, null] });
    figs = S.players.map((p) => { const f = new Figur(p.d.navn, look(p.d.navn), p.team, p.d.cm); scene.add(f.g); return f; });
    const rest = DATA.map((d) => d.navn).filter((n) => !save.teams.flat().includes(n)).slice(0, coarse ? 2 : 4);
    bench = rest.map((n, i) => { const f = new Figur(n, look(n), i % 2, by[n].cm); f.g.position.set(8.25 + (i % 2) * 0.2, 0, 3.4 + i * 1.25); f.g.rotation.y = -Math.PI / 2 - 0.2; scene.add(f.g); return f; });
    $('#tags').innerHTML = S.players.map((p) => `<p>${p.d.navn}<u></u></p>`).join(''); tags = [...$('#tags').children]; state = 'game'; document.body.dataset.screen = 'game'; $('#s0').textContent = $('#s1').textContent = '0'; acc = 0; endT = 0; snap = true; for (const k in keys) keys[k] = false;
    $('#play').blur(); Lyd.whistle(); say('Check ball', `Først til ${S.target}`);
    if (!save.seen && m !== '0') { save.seen = true; store(); pause('Sådan styrer du'); }
  }
  let snap = true;
  function clearGame() { figs.concat(bench).forEach((f) => f.dispose()); figs = []; bench = []; S = null; $('#meter').hidden = true; rings.forEach((r) => { r.visible = false; }); drop.visible = false; if (conf) { conf.removeFromParent(); conf = null; } }
  function toMenu() { shut(); clearGame(); state = 'menu'; document.body.dataset.screen = 'menu'; menu(); lineup(); }
  let paused = false;
  function pause(title) {
    if (paused || !S || S.over) return; paused = true; const go = () => { shut(); paused = false; last = performance.now(); };
    dialog(typeof title === 'string' ? title : 'Pause', '<div class="keys"></div>', [[typeof title === 'string' ? 'Spil' : 'Fortsæt', go, true], [Lyd.on ? 'Slå lyd fra' : 'Slå lyd til', (e) => { Lyd.on = save.sound = !Lyd.on; store(); e.target.textContent = Lyd.on ? 'Slå lyd fra' : 'Slå lyd til'; }], ['Skift hold', () => { paused = false; toMenu(); }]]); keysHelp($('#db .keys'));
  }
  function say(t, sub = '', s = 1.5) { const e = $('#toast'); e.className = ''; void e.offsetWidth; e.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); e.className = 'on'; toastT = s; }
  function result() {
    const w = S.winner, nm = save.mode === '1' ? (w === 0 ? 'Du vandt' : 'Du tabte') : KIT[w].navn + ' vandt', cols = [['Point', (s) => s.pts], ['Skud', (s) => s.fgm + '/' + s.fga], ["2'ere", (s) => s.m2 + '/' + s.a2], ['Ret.', (s) => s.reb], ['Ass.', (s) => s.ast], ['Stl.', (s) => s.stl], ['Blk.', (s) => s.blk]];
    const tb = (t) => `<table class="box"><caption>${KIT[t].navn} ${S.score[t]}</caption><tr><th></th>${cols.map((c) => `<th>${c[0]}</th>`).join('')}</tr>${S.players.filter((p) => p.team === t).map((p) => `<tr><td>${p.d.navn}</td>${cols.map((c) => `<td>${c[1](p.s)}</td>`).join('')}</tr>`).join('')}</table>`;
    dialog(`${nm} ${Math.max(...S.score)}–${Math.min(...S.score)}`, tb(w) + tb(1 - w), [['Revanche', start, true], ['Skift hold', toMenu]]);
  }
  function confetti(t) {
    const n = 260, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), v = []; const pal = [t ? '#101115' : '#ffffff', '#ef6a2c', '#7fb4e0'].map((x) => new THREE.Color(x));
    for (let i = 0; i < n; i++) { p.set([(Math.random() - 0.5) * 8, 4.5 + Math.random() * 3, 2 + Math.random() * 7], i * 3); const k = pal[i % 3]; c.set([k.r, k.g, k.b], i * 3); v.push([Math.random() * 6, 0.9 + Math.random() * 0.8]); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); conf = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.11, vertexColors: true })); conf.userData = v; conf.frustumCulled = false; scene.add(conf);
  }
  const NM = (p) => p.d.navn, mine = (p) => save.mode === '1' && p.team === 0;
  function events() {
    for (const e of S.ev.splice(0)) switch (e.type) {
      case 'dribble': case 'bounce': Lyd.bounce(e.v ? clamp(e.v / 6, 0.15, 1) : 0.5); break;
      case 'pass': Lyd.pass(); break; case 'catch': Lyd.grab(); break; case 'board': Lyd.board(); break; case 'rim': Lyd.rim(); hal.swish(0.25); break;
      case 'cross': Lyd.squeak(); break;
      case 'ankles': if (e.on.fell) say(NM(e.p) + ' sætter ' + NM(e.on), '', 1); Lyd.squeak(); break;
      case 'shot': if (e.p.shotHuman && e.info) { const i = e.info; if (!i.lay) { meterHold = 0.55; $('#meter').classList.toggle('hit', i.green); } fb = i.lay ? '' : i.green ? 'Perfekt timing' : i.err < 0 ? 'For tidligt' : 'For sent'; fb2 = i.c > 0.55 ? 'Tæt dækket' : i.c > 0.25 ? 'Lidt dækket' : 'Fri'; if (!i.lay) say(fb, fb2, 0.8); } break;
      case 'score': { hal.swish(e.dunk ? 1.6 : 1); if (!e.dunk) Lyd.swish(); if (e.v === 2 || e.dunk || e.end) Lyd.cheer(e.end ? 1.6 : 1); $('#s' + e.p.team).textContent = S.score[e.p.team]; const st = e.p.streak >= 3 ? `${e.p.streak} i træk uden svar` : ''; cheerT = 1.6; if (!e.end) say(e.dunk ? NM(e.p) + ' dunker' : `${NM(e.p)}, ${e.v} point`, e.ast ? 'Assist: ' + NM(e.ast) : st, 1.6); else { say(NM(e.p) + ' afgør den', '', 2.4); if (!calm) slow = 1.1; confetti(e.p.team); Lyd.whistle(); } break; }
      case 'dunk': Lyd.dunk(); shake = calm ? 0 : 0.5; if (!calm) slow = 0.5; break;
      case 'block': Lyd.block(); say(NM(e.p) + ' blokerer ' + NM(e.on), '', 1.1); shake = calm ? 0 : 0.2; break;
      case 'steal': Lyd.grab(); Lyd.squeak(); say(NM(e.p) + ' stjæler bolden', '', 1.1); break;
      case 'reb': Lyd.grab(); if (e.off) say('Offensiv retur', NM(e.p), 0.9); break;
      case 'check': cheerT = 0; break; case 'live': Lyd.grab(); break;
      case 'msg': say('Ud over buen først', '', 1); break; case 'clock': Lyd.whistle(); say('Tiden er gået', 'Bolden skifter hold', 1.3); break;
    }
  }
  let fb = '', fb2 = '', cheerT = 0;
  const v3 = new THREE.Vector3(), proj = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; };
  function draw(dt) {
    const b = S.ball;
    S.players.forEach((p, i) => {
      const f = figs[i], s = Math.sin(p.face), c = Math.cos(p.face), k = 1 / f.sc, has = b.by === p; f.g.position.set(p.x, p.y, p.z); f.g.rotation.y = p.face;
      const lo = (x, z) => [x * c - z * s, x * s + z * c], [lx, lz] = lo(p.vx, p.vz); let bl = null; if (has || (p.st === 'layup' && p.dunk && p.t < SIM.LAY_T)) { const [x, z] = lo(b.x - p.x, b.z - p.z); bl = { x: x * k, y: (b.y - p.y) * k, z: z * k }; }
      const off = p.team === S.poss, near = Math.hypot(p.x - b.x, p.z - b.z), h = b.by; let st = p.st;
      if (S.phase === 'score' && st === 'run') st = p === S.scorer ? 'knytnaeve' : 'run'; if (S.phase === 'over' && st === 'run' && S.pt > 0.7) st = p.team === S.winner ? 'jubel' : 'skuffet';
      const [hx, hz] = lo(b.x - p.x, b.z - p.z), guard = !off && S.phase === 'live' && b.st === 'held' && Math.hypot(p.x - p.mark.x, p.z - p.mark.z) < 2.3 && (h === p.mark || near < 4) && Math.hypot(p.vx, p.vz) < 3.6;
      const o = { st, t: p.t, vx: p.vx, vz: p.vz, lvx: lx, lvz: lz, y: p.y, released: p.released, dunk: p.dunk, hand: p.hand, guard, ready: S.phase === 'live', hold: has && S.phase === 'check', stun: p.stun, fell: p.fell, look: has ? 0 : Math.atan2(hx, Math.max(0.2, hz)), fast: st !== 'run' || has };
      f.pose(o, dt, bl); if (o.hop) f.g.position.y += o.hop;
    });
    ballM.position.set(b.x, b.y, b.z); const spd = Math.hypot(b.vx, b.vz); ballM.rotation.x -= dt * (b.st === 'shot' ? 9 : b.st === 'held' ? 5 : spd * 3);
    cheerT = Math.max(0, cheerT - dt); bench.forEach((f, i) => f.pose({ st: 'baenk', vx: 0, vz: 0, klap: cheerT > 0 || S.phase === 'over', look: clamp((b.z - f.g.position.z) * -0.12, -0.7, 0.7) }, dt, null));
    S.humans.forEach((h, i) => { const r = rings[i], p = h && h.active; r.visible = !!p; if (p) { r.position.x = p.x; r.position.z = p.z; r.scale.setScalar(1 + 0.04 * Math.sin(S.t * 6)); } });
    drop.visible = (b.st === 'loose' && b.y > 0.5); if (drop.visible) { const T = (b.vy + Math.sqrt(b.vy * b.vy + 19.6 * b.y)) / 9.81; drop.position.x = clamp(b.x + b.vx * T, -7.3, 7.3); drop.position.z = clamp(b.z + b.vz * T, 0.4, 12.6); }
    if (conf) { const a = conf.geometry.attributes.position, v = conf.userData; for (let i = 0; i < v.length; i++) { v[i][0] += dt * 4; const y = a.getY(i); if (y > 0.03) { a.setY(i, y - v[i][1] * dt); a.setX(i, a.getX(i) + Math.sin(v[i][0]) * dt * 0.7); } } a.needsUpdate = true; }
  }
  function camera(dt) {
    const asp = W / H; let px, py, pz, tx, ty, tz, fov, oy = 0;
    if (state === 'menu') {
      const wide = W > 880 || (W > 700 && asp > 1), pw = wide ? Math.min(452, W * 0.56) : 0, fw = W - pw, fh = wide ? H : H * 0.37, a = fw / fh, t = performance.now() / 1000; fov = wide ? 34 : 30;
      // passer opstillingen ind i den frie del af skærmen ved siden af (eller over) panelet
      const half = 3.15, d = Math.max(half / (Math.tan(fov * Math.PI / 360) * a), 5.6); cam.fov = fov; cam.aspect = a; cam.setViewOffset(fw, fh, 0, 0, W, H);
      cam.position.set(Math.sin(t * 0.18) * (calm ? 0 : 0.35), wide ? 1.5 : 1.7, 6.6 + d); cam.lookAt(0, wide ? 1.42 : 1.3, 6); cam.updateProjectionMatrix(); hal.loft.visible = true; ballM.position.set(0, 0.121, 7.1); return;
    }
    const b = S.ball, fx = clamp(b.x, -6.5, 6.5), fz = clamp(b.z, 1.5, 11);
    if (asp >= 1) { fov = clamp(46 - (asp - 1.3) * 7, 36, 48); px = fx * 0.42; py = 4.6; pz = 14.4 + (fz - 5) * 0.16; tx = fx * 0.56; ty = 1.25; tz = 4.6 + (fz - 5) * 0.14; }
    else { fov = 60; px = fx * 0.62; py = 7.6; pz = 16.6 + (fz - 5) * 0.2; tx = fx * 0.76; ty = 0; tz = 5.4; }
    if (S.phase === 'over') { const w = S.scorer; tx = w.x; ty = 1.4; tz = w.z; px = w.x * 0.6 + 1.2; py = 2.3; pz = w.z + (asp >= 1 ? 6 : 8.5); }
    v3.set(px, py, pz); const k = snap ? 1 : 1 - Math.exp(-dt * (S.phase === 'over' ? 1.6 : 3.2)); camP.lerp(v3, k); v3.set(tx, ty, tz); camT.lerp(v3, k); snap = false;
    shake = Math.max(0, shake - dt * 1.4); cam.position.copy(camP); if (shake) { cam.position.x += Math.sin(shake * 90) * shake * 0.14; cam.position.y += Math.cos(shake * 77) * shake * 0.14; }
    cam.clearViewOffset(); cam.aspect = asp; cam.fov = fov; cam.lookAt(camT); cam.updateProjectionMatrix(); hal.loft.visible = cam.position.y < 6.6;
  }
  function overlay(dt) {
    cam.updateMatrixWorld(); const act = S.humans.map((h) => h && h.active);
    S.players.forEach((p, i) => { const [x, y, ok] = proj(p.x, p.y + p.h + 0.16, p.z), t = tags[i], me = act.includes(p); t.className = me ? 'me' : ''; t.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; t.style.visibility = ok && S.phase !== 'over' ? '' : 'hidden'; if (me) t.style.setProperty('--s', p.stam); });
    const m = $('#meter'), sh = S.players.find((p) => p.shotHuman && p.st === 'shoot' && (!p.released || meterHold > 0)); meterHold = Math.max(0, meterHold - dt); m.hidden = !sh;
    if (sh) { const [x, y] = proj(sh.x, sh.y + sh.h * 0.95, sh.z), T = SIM.SHOT_T + 0.3; m.style.transform = `translate(${x + 34}px,${y - 30}px)`; if (!sh.released) { m.classList.remove('hit'); m.firstElementChild.style.height = clamp(sh.t / T, 0, 1) * 100 + '%'; const g = sh.green * (1 - 0.25 * clamp(sh.move, 0, 1)); m.lastElementChild.style.bottom = (SIM.SHOT_T - g) / T * 100 + '%'; m.lastElementChild.style.height = 2 * g / T * 100 + '%'; } }
    const c = S.phase === 'live' && S.clock < 8 ? Math.max(0, Math.ceil(S.clock)) : 'til ' + S.target; $('#clock').classList.toggle('low', S.clock < 8); if ($('#clock').textContent !== String(c)) $('#clock').textContent = c;
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('#toast').classList.add('out'); }
    let hint = ''; for (const h of S.humans) if (h && S.poss === h.team && S.clear && S.phase === 'live' && S.ball.by) hint = 'Bolden skal ud over den sorte bue'; if (hint !== lastHint) { $('#hint').textContent = hint; lastHint = hint; }
    const off = save.mode === '1' ? S.poss === 0 : true, lab = off ? ['Finte', 'Aflever', 'Skyd'] : ['Steal', 'Skift', 'Hop']; if ($('#bshoot').textContent !== lab[2]) { $('#bmove').textContent = lab[0]; $('#bpass').textContent = lab[1]; $('#bshoot').textContent = lab[2]; }
  }
  // ---------- løkken ----------
  let last = performance.now(), slowF = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; tick(dt);
    if (dt > 0.03 && document.visibilityState === 'visible') slowF++; if (++frames >= 90) { if (slowF > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); size(); } else if (slowF > 60 && renderer.shadowMap.enabled && ratio <= 1) { hal.sun.shadow.mapSize.set(1024, 1024); if (hal.sun.shadow.map) { hal.sun.shadow.map.dispose(); hal.sun.shadow.map = null; } } frames = slowF = 0; }
  }
  function tick(dt, noRender) {
    if (state === 'game' && !paused) {
      readInput(); S.humans.forEach((h, i) => { if (h) Object.assign(h.in, inp[i]); }); let g = dt; if (slow > 0) { slow -= dt; g = dt * 0.35; }
      acc += g; while (acc >= 1 / 120) { S.step(1 / 120); acc -= 1 / 120; if (S.ev.length) events(); }
      draw(g); hal.step(g); if (S.over) { endT += dt; if (endT > 3.4 && $('#dlg').hidden) result(); }
    } else if (state === 'menu') { line.forEach((f) => f.pose({ st: 'menu', vx: 0, vz: 0 }, dt, null)); }
    camera(dt); if (state === 'game') overlay(paused ? 0 : dt); if (!noRender) renderer.render(scene, cam);
  }
  $('#play').onclick = start; $('#pause').onclick = () => pause(); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'game') pause(); });
  if (coarse) touchMode(true);
  const boot = () => { hal = window.D9Hal.byg(scene); if (coarse) hal.sun.shadow.mapSize.set(1024, 1024); portraits(DATA.map((d) => d.navn)); size(); menu(); lineup(); requestAnimationFrame(frame); $('#wait').classList.add('off'); };
  Promise.race([document.fonts ? document.fonts.load('800 40px "Barlow Condensed"') : 0, new Promise((r) => setTimeout(r, 1800))]).catch(() => {}).then(boot);
  window.D9Test = { tick, get S() { return S; }, get state() { return state; }, start, save, keys, info: () => renderer.info.render };
})();
