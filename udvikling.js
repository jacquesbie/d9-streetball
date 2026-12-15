// 27 Nov 2026 (user: "en måde hvorpå man kan se sin udvikling ... klikke det frem ligesom på formatjusteret"):
// fourth view in the box score, "Udvikling". One player, one number per game day (per game, as 3v3 equivalent like
// "Formatjusteret"; percentages pooled over the day's games), with the whole group's average as a reference and the
// last two game days compared with the ones before. All 3v3 and 4v4 games, whatever the filters say, since a trend
// needs every day. Site only; build_site.py adds the chip to the markup and inlines this file after the page script.
// 29 Nov 2026 (user: "en slags moving average så man kan se om man trender i den rigtige retning"): two trend lines.
// "Form" is the last FORM_DAGE game days pooled (the same window as the headline), "snit hidtil" is every game up to
// and including that day. The gap between them is tinted green where form is the better of the two and red where it is
// worse, so the direction can be read without comparing dots. The day values are now dots only.
(function () {
  var FORM_DAGE = 2;
  var D = window.D9_DATA || {}, PG = (D.player_games || []).filter(function (r) { return r.format === '3v3' || r.format === '4v4'; });
  var box = document.getElementById('box-table'), modes = document.getElementById('d9-box-mode');
  var chip = modes && modes.querySelector('button[data-mode=udv]');
  if (!box || !chip || !PG.length || !window.d3) return;
  var STATS = [
    { id: 'PTS', navn: 'Point' }, { id: 'FGA', navn: 'Afslutninger' }, { id: 'FGP', navn: 'Skud-%', pct: ['FGM', 'FGA'] }, { id: 'P2P', navn: "2'er-%", pct: ['P2M', 'P2A'] },
    { id: 'REB', navn: 'Rebounds' }, { id: 'OREB', navn: 'Offensive rebounds' }, { id: 'DREB', navn: 'Defensive rebounds' },
    { id: 'AST', navn: 'Assists' }, { id: 'STL', navn: 'Steals' }, { id: 'BLK', navn: 'Blocks' },
    { id: 'TOV', navn: 'Boldtab', lavGod: true }, { id: 'PM', navn: '+/-', raa: true, fortegn: true },
    { id: 'DIST', navn: 'Meter løbet', raa: true, hel: true },
  ];
  var num = function (x) { return x === null || x === undefined || x === '' || isNaN(Number(x)) ? null : Number(x); };
  var str = function (r) { var m = /^(\d)v\d$/.exec(r.format || ''); return m ? Number(m[1]) : 3; };
  // one value for a set of player-game rows: per game (3v3 equivalent) or a pooled percentage; null when nothing measured
  function vaerdi(rs, s) {
    if (s.pct) { var a = 0, b = 0; rs.forEach(function (r) { var x = num(r[s.pct[0]]), y = num(r[s.pct[1]]); if (x !== null && y !== null) { a += x; b += y; } }); return b > 0 ? { v: (a / b) * 100, n: b } : null; }
    var xs = []; rs.forEach(function (r) { var x = num(r[s.id]); if (x !== null) xs.push(s.raa ? x : (x * str(r)) / 3); });
    return xs.length ? { v: xs.reduce(function (p, q) { return p + q; }, 0) / xs.length, n: xs.length } : null;
  }
  var tal = function (v, s) {
    if (v === null || v === undefined) return '–';
    if (s.pct) return Math.round(v) + ' %';
    if (s.hel) return Math.round(v).toLocaleString('da-DK');
    var t = Math.abs(v).toFixed(1).replace('.', ',');
    return s.fortegn ? (v > 0.04 ? '+' : v < -0.04 ? '−' : '') + t : (v < 0 ? '−' : '') + t;
  };
  var forskel = function (d, s) { if (Math.abs(d) < (s.pct ? 0.5 : 0.05)) d = 0; return (d > 0 ? '+' : d < 0 ? '−' : '') + (s.pct ? Math.round(Math.abs(d)) + ' pct.-point' : Math.abs(d).toFixed(1).replace('.', ',')); };
  var el = function (tag, props) { var e = Object.assign(document.createElement(tag), props || {}); for (var i = 2; i < arguments.length; i++) e.append(arguments[i]); return e; };
  var gem = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  var spillere = Array.from(new Set(PG.map(function (r) { return r.player; }))).sort(function (a, b) { return a.localeCompare(b, 'da'); });
  var valgt = spillere.indexOf(gem.get('d9-udv-spiller')) >= 0 ? gem.get('d9-udv-spiller') : spillere[0];
  // 10 Dec 2026 (user: "Sæsongennemgsng skal have alt det vi har ellers med udvikling, tabeller osv"): on the season page
  // (?side=saeson) the page script names the page's season in window.D9_SAESON, and only that season's game days count
  // here: the player list, the dots, form, snit hidtil and "seneste 2 mod før" are all within the season. oensket is the
  // player the visitor chose; a season he did not play in shows the first player instead without forgetting the choice.
  var oensket = valgt;
  var saeson = function () { var S = window.D9_SAESON; return document.documentElement.dataset.side === 'saeson' && S && typeof S.har === 'function' ? S : null; };
  var raekker = function () { var S = saeson(); return S ? PG.filter(function (r) { return S.har(r.date); }) : PG; };
  var stat = STATS.filter(function (s) { return s.id === gem.get('d9-udv-stat'); })[0] || STATS[0];

  var css = document.createElement('style');
  css.textContent = '.d9-udv{display:grid;gap:var(--cds-gap-md);min-width:0}.d9-udv-top{display:flex;flex-wrap:wrap;gap:var(--cds-gap-md);align-items:end}' +
    '.d9-udv-dom{margin:0;font-size:var(--cds-font-size-body)}.d9-udv-dom b{font-weight:600}.d9-udv-fig{position:relative;min-width:0}' +
    '.d9-udv-fig svg{display:block;width:100%;height:auto}.d9-udv-fig text{font-family:inherit;fill:var(--color-fg-muted);font-size:12px}' +
    '.d9-udv-fig .v{fill:var(--color-fg);font-weight:600}.d9-udv-forkl{display:flex;flex-wrap:wrap;gap:var(--cds-gap-md);margin:0;font-size:var(--cds-font-size-caption);color:var(--color-fg-muted)}' +
    '.d9-udv-forkl i{display:inline-block;width:18px;height:0;border-top:3px solid var(--d9-accent);vertical-align:middle;margin-right:6px}' +
    '.d9-udv-forkl i.g{border-top:2px dashed var(--color-fg-muted)}.d9-udv-forkl i.k{width:7px;height:7px;border:0;border-radius:50%;background:var(--d9-accent);opacity:.3}' +
    '.d9-udv-forkl i.s{border-top:2px solid var(--color-fg)}.d9-udv-forkl i.d{width:9px;height:9px;border:0;border-radius:50%;background:var(--d9-accent)}' +
    '.d9-udv-forkl i.f{width:14px;height:10px;border:0;border-radius:2px;background:linear-gradient(90deg,var(--color-ok) 50%,var(--color-bad) 50%);opacity:.35}' +
    '.d9-udv table button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left;text-decoration:underline;text-underline-offset:3px}' +
    '.d9-udv tr[aria-selected=true] th,.d9-udv tr[aria-selected=true] td{background:color-mix(in srgb,var(--d9-accent) 12%,var(--color-panel))}' +
    '.d9-udv .op{color:var(--color-ok)}.d9-udv .ned{color:var(--color-bad)}.d9-udv-tw{overflow:auto;min-width:0}#box-table.d9-udv-on{max-height:none}#box-table.d9-udv-on tbody tr{display:table-row!important}#box-table.d9-udv-on+.d9-boxmere{display:none}';
  document.head.append(css);

  var rod = el('div', { className: 'd9-udv' });
  var selSp = el('select', { id: 'd9-udv-sp' }); spillere.forEach(function (p) { selSp.append(new Option(p, p)); });
  var chips = el('div', { className: 'd9-chips' });
  STATS.forEach(function (s) { var b = el('button', { className: 'd9-chip', textContent: s.navn, type: 'button' }); b.dataset.stat = s.id; chips.append(b); });
  var dom = el('p', { className: 'd9-udv-dom' }), fig = el('div', { className: 'd9-udv-fig' }), tip = el('div', { className: 'd9-tip', hidden: true });
  var forkl = el('p', { className: 'd9-udv-forkl' }), tw = el('div', { className: 'd9-udv-tw' });
  var noteTekst = 'Alle tal i grafen og tabellen er formatjusteret: ét punkt pr. spilledag med snittet pr. kamp, regnet om til 3 mod 3 (tal fra 4 mod 4 ganges med 4/3), så dage med 3 mod 3 og 4 mod 4 kan sammenlignes. Procenter er alle dagens skud lagt sammen, og +/- regnes ikke om. ' +
    'Alle 3v3- og 4v4-kampe er med, uanset filtrene. En spilledag er kun 2–5 korte kampe, så et enkelt punkt kan svinge meget: se på de to linjer i stedet. Form er snittet af de seneste ' + FORM_DAGE + ' spilledage (alle kampene lagt sammen), og snit hidtil er alle kampe til og med den dag. ' +
    'Ligger form på den gode side af snittet, er feltet imellem grønt, og så går det den rigtige vej; rødt er den forkerte. De første ' + FORM_DAGE + ' spilledage er de to linjer ens. Klik på en række i tabellen for at se den i grafen.';
  var note = el('p', { className: 'd9-note', textContent: noteTekst });
  rod.append(el('div', { className: 'd9-udv-top' }, el('label', { className: 'd9-field', htmlFor: 'd9-udv-sp', textContent: 'Spiller' }, selSp), el('div', { className: 'd9-field', textContent: 'Tal' }, chips)), dom, fig, forkl, tw, note);
  selSp.addEventListener('change', function () { valgt = selSp.value; oensket = valgt; gem.set('d9-udv-spiller', valgt); tegn(); });
  chips.addEventListener('click', function (e) { var b = e.target.closest('button[data-stat]'); if (b) vaelg(b.dataset.stat); });
  tw.addEventListener('click', function (e) { var b = e.target.closest('button[data-stat]'); if (b) vaelg(b.dataset.stat); });
  function vaelg(id) { stat = STATS.filter(function (s) { return s.id === id; })[0] || stat; gem.set('d9-udv-stat', stat.id); tegn(); }

  // the player's game days, oldest first, with his rows and everybody's rows on each
  function dage() {
    var m = new Map();
    raekker().forEach(function (r) { if (!m.has(r.date)) m.set(r.date, { date: r.date, navn: r.session, mine: [], alle: [] }); var d = m.get(r.date); d.alle.push(r); if (r.player === valgt) d.mine.push(r); });
    return Array.from(m.values()).filter(function (d) { return d.mine.length; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
  }
  // last two game days with the number against all earlier ones (games pooled, not day averages)
  function retning(ds, s) {
    if (ds.length < 3) return null;
    var ny = [], gl = []; ds.forEach(function (d, i) { var til = i >= ds.length - 2 ? ny : gl; til.push.apply(til, d.mine); });
    var a = vaerdi(ny, s), b = vaerdi(gl, s); if (!a || !b) return null;
    if (s.pct && (a.n < 5 || b.n < 5)) return null;   // a percentage of fewer than 5 attempts says nothing
    var d = a.v - b.v, graense = s.pct ? 5 : Math.max(0.3, Math.abs(b.v) * 0.1);
    return { ny: a, gl: b, d: d, ret: Math.abs(d) < graense ? 0 : d > 0 ? 1 : -1, nyK: new Set(ny.map(function (r) { return r.game_id; })).size, glK: new Set(gl.map(function (r) { return r.game_id; })).size };
  }

  function tegn() {
    var S = saeson(), med = S ? new Set(raekker().map(function (r) { return r.player; })) : null, sp = med ? spillere.filter(function (p) { return med.has(p); }) : spillere;
    if (selSp.options.length !== sp.length || sp.some(function (p, i) { return selSp.options[i].value !== p; })) { selSp.replaceChildren(); sp.forEach(function (p) { selSp.append(new Option(p, p)); }); }
    valgt = sp.indexOf(oensket) >= 0 ? oensket : sp[0];
    note.textContent = !S ? noteTekst : noteTekst.replace('Alle 3v3- og 4v4-kampe er med, uanset filtrene.', 'Her på sæsonsiden er kun kampene i ' + S.navn + ' med (3v3 og 4v4).').replace('snit hidtil er alle kampe til og med den dag', 'snit hidtil er alle sæsonens kampe til og med den dag');
    if (!sp.length) { dom.textContent = 'Sæsonen har ingen 3v3- eller 4v4-kampe endnu.'; fig.replaceChildren(); forkl.replaceChildren(); tw.replaceChildren(); return; }
    selSp.value = valgt;
    chips.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.stat === stat.id)); });
    var ds = dage(), s = stat;
    var pkt = ds.map(function (d) { var v = vaerdi(d.mine, s), g = vaerdi(d.alle, s); return { d: d, v: v ? v.v : null, n: v ? v.n : 0, g: g ? g.v : null, kampe: d.mine.map(function (r) { var x = vaerdi([r], s); return x ? x.v : null; }).filter(function (x) { return x !== null; }) }; });
    var har = pkt.filter(function (p) { return p.v !== null; });
    // trend: form = the last FORM_DAGE game days pooled, snit = every game so far. A percentage needs 5 attempts.
    var samlet = function (fra, til) { var rs = []; for (var j = Math.max(0, fra); j <= til; j++) rs.push.apply(rs, ds[j].mine); var o = vaerdi(rs, s); return o && !(s.pct && o.n < 5) ? o.v : null; };
    pkt.forEach(function (p, i) { p.f = samlet(i - FORM_DAGE + 1, i); p.c = samlet(0, i); });
    var trend = pkt.filter(function (p) { return p.f !== null && p.c !== null; });
    var r = retning(ds, s);
    dom.replaceChildren();
    if (!har.length) dom.textContent = s.navn + ' er ikke målt i ' + valgt + 's kampe.';
    else if (!r) dom.textContent = valgt + ' har ' + s.navn.toLowerCase() + ' fra ' + har.length + ' spilledag' + (har.length === 1 ? '' : 'e') + ', og det er for lidt til at sige noget om en retning' + (s.pct ? ' (kræver mindst 5 forsøg både de seneste 2 spilledage og før).' : ' (kræver tal fra de seneste 2 spilledage og fra tidligere).');
    else {
      var ord = r.ret === 0 ? 'Omtrent uændret' : r.ret > 0 ? 'Op' : 'Ned', god = r.ret === 0 ? '' : (r.ret > 0) !== !!s.lavGod ? 'op' : 'ned';
      dom.append(el('b', { className: god, textContent: ord + (r.ret ? ' ' + forskel(r.d, s).replace(/^[+−]/, '') : '') }),
        ' · ' + s.navn + (s.pct ? '' : s.raa ? ' pr. kamp' : ' pr. kamp (formatjusteret)') + ' de seneste 2 spilledage: ' + tal(r.ny.v, s) + ' (' + r.nyK + ' kampe) mod ' + tal(r.gl.v, s) + ' før (' + r.glK + ' kampe).' + (s.lavGod && r.ret ? ' Færre er bedre.' : ''));
    }
    // chart
    var W = Math.max(300, Math.round(fig.clientWidth || box.clientWidth || 640)), H = 250, m = { t: 26, r: 18, b: 30, l: 36 };
    var svg = d3.create('svg').attr('viewBox', '0 0 ' + W + ' ' + H).attr('role', 'img').attr('aria-label', s.navn + (s.pct || s.raa ? '' : ', formatjusteret,') + ' pr. spilledag for ' + valgt);
    var alleV = []; pkt.forEach(function (p) { if (p.v !== null) alleV.push(p.v); if (p.g !== null) alleV.push(p.g); if (!s.pct) p.kampe.forEach(function (k) { alleV.push(k); }); });
    var lo = Math.min(0, d3.min(alleV) || 0), hi = s.pct ? 100 : (d3.max(alleV) || 1);
    var x = d3.scalePoint().domain(pkt.map(function (p) { return p.d.date; })).range([m.l, W - m.r]).padding(0.4);
    var y = d3.scaleLinear().domain([lo, hi]).nice(4).range([H - m.b, m.t]);
    y.ticks(4).forEach(function (t) {
      svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', 'var(--color-border-line)').attr('stroke-width', t === 0 && lo < 0 ? 1.5 : 1);
      svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text(s.pct ? t : String(t).replace('.', ','));
    });
    var smal = W < 480 && pkt.length > 5;
    pkt.forEach(function (p, i) { if (smal && i % 2 !== (pkt.length - 1) % 2) return; svg.append('text').attr('x', x(p.d.date)).attr('y', H - 8).attr('text-anchor', 'middle').text(p.d.navn); });
    var linje = function (f) { return d3.line().defined(function (p) { return f(p) !== null; }).x(function (p) { return x(p.d.date); }).y(function (p) { return y(f(p)); }); };
    svg.append('path').attr('d', linje(function (p) { return p.g; })(pkt)).attr('fill', 'none').attr('stroke', 'var(--color-fg-muted)').attr('stroke-width', 1.5).attr('stroke-dasharray', '4 4');
    if (!s.pct) pkt.forEach(function (p) { p.kampe.forEach(function (k) { svg.append('circle').attr('cx', x(p.d.date)).attr('cy', y(k)).attr('r', 3.5).attr('fill', 'var(--d9-accent)').attr('opacity', 0.28); }); });
    // the gap between form and snit hidtil, split where the lines cross: green when form is the better one
    var felt = function (pts, d) { if (Math.abs(d) < 1e-9) return; svg.append('polygon').attr('points', pts.map(function (q) { return q.join(','); }).join(' ')).attr('fill', (d > 0) !== !!s.lavGod ? 'var(--color-ok)' : 'var(--color-bad)').attr('opacity', 0.16); };
    for (var i = 1; i < trend.length; i++) {
      var a = trend[i - 1], b = trend[i], xa = x(a.d.date), xb = x(b.d.date), da = a.f - a.c, db = b.f - b.c;
      if (da * db >= 0) felt([[xa, y(a.f)], [xb, y(b.f)], [xb, y(b.c)], [xa, y(a.c)]], da + db);
      else { var t = da / (da - db), xm = xa + (xb - xa) * t, ym = y(a.f + (b.f - a.f) * t); felt([[xa, y(a.f)], [xm, ym], [xa, y(a.c)]], da); felt([[xm, ym], [xb, y(b.f)], [xb, y(b.c)]], db); }
    }
    svg.append('path').attr('d', linje(function (p) { return p.c; })(trend)).attr('fill', 'none').attr('stroke', 'var(--color-fg)').attr('stroke-width', 1.5).attr('stroke-linejoin', 'round');
    svg.append('path').attr('d', linje(function (p) { return p.f; })(trend)).attr('fill', 'none').attr('stroke', 'var(--d9-accent)').attr('stroke-width', 3).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
    har.forEach(function (p) {
      svg.append('circle').attr('cx', x(p.d.date)).attr('cy', y(p.v)).attr('r', 5).attr('fill', 'var(--d9-accent)').attr('stroke', 'var(--color-panel)').attr('stroke-width', 2);
      svg.append('text').attr('class', 'v').attr('x', x(p.d.date)).attr('y', y(p.v) - 10).attr('text-anchor', 'middle').attr('stroke', 'var(--color-panel)').attr('stroke-width', 3).attr('paint-order', 'stroke').text(tal(p.v, s).replace(' %', ''));
    });
    // hover / tap: the day's details
    pkt.forEach(function (p) {
      svg.append('rect').attr('x', x(p.d.date) - x.step() / 2).attr('y', m.t - 20).attr('width', x.step()).attr('height', H - m.t + 20).attr('fill', 'transparent')
        .on('pointerenter pointermove', function (ev) {
          tip.replaceChildren(el('div', { className: 'k', textContent: p.d.navn + ' · ' + new Set(p.d.mine.map(function (r) { return r.game_id; })).size + ' kampe' }),
            el('div', { textContent: valgt + ': ' + tal(p.v, s) + (s.pct && p.n ? ' af ' + p.n + ' skud' : '') }), el('div', { textContent: 'Form (seneste ' + FORM_DAGE + ' spilledage): ' + tal(p.f, s) }), el('div', { textContent: 'Snit hidtil: ' + tal(p.c, s) }),
            el('div', { className: 'k', textContent: 'Alle spillere: ' + tal(p.g, s) }));
          tip.hidden = false; var q = d3.pointer(ev, fig);
          tip.style.left = Math.min(fig.clientWidth - tip.offsetWidth - 4, Math.max(4, q[0] + 12)) + 'px'; tip.style.top = Math.max(0, q[1] - 10) + 'px';
        }).on('pointerleave', function () { tip.hidden = true; });
    });
    fig.replaceChildren(svg.node(), tip);
    forkl.replaceChildren(el('span', null, el('i'), 'Form: seneste ' + FORM_DAGE + ' spilledage'), el('span', null, el('i', { className: 's' }), 'Snit hidtil'),
      el('span', null, el('i', { className: 'f' }), 'Grøn: form bedre end snittet, rød: dårligere'), el('span', null, el('i', { className: 'd' }), valgt + ' den dag'),
      el('span', null, el('i', { className: 'g' }), 'Alle spillere samme dag'));
    if (!s.pct) forkl.append(el('span', null, el('i', { className: 'k' }), 'De enkelte kampe'));
    // table: every number per game day
    var t = el('table'), hr = t.createTHead().insertRow();
    ['Tal'].concat(ds.map(function (d) { return d.navn; }), ['Seneste 2 mod før']).forEach(function (h, i) { var th = el('th', { scope: 'col', textContent: h }); if (!i) th.style.textAlign = 'left'; hr.append(th); });
    var kr = t.createTBody().insertRow(); kr.append(el('th', { scope: 'row', textContent: 'Kampe' }));
    ds.forEach(function (d) { kr.insertCell().textContent = String(new Set(d.mine.map(function (r) { return r.game_id; })).size); }); kr.insertCell().className = 'na';
    STATS.forEach(function (st) {
      var tr = t.tBodies[0].insertRow(), b = el('button', { type: 'button', textContent: st.navn }); b.dataset.stat = st.id;
      tr.append(el('th', { scope: 'row' }, b)); if (st.id === s.id) tr.setAttribute('aria-selected', 'true');
      ds.forEach(function (d) { var v = vaerdi(d.mine, st), td = tr.insertCell(); td.textContent = v ? tal(v.v, st) : '–'; if (!v) td.className = 'na'; });
      var rr = retning(ds, st), td = tr.insertCell();
      if (!rr) { td.textContent = '–'; td.className = 'na'; }
      else { td.textContent = (rr.ret > 0 ? '▲ ' : rr.ret < 0 ? '▼ ' : '≈ ') + forskel(rr.d, st); if (rr.ret) td.className = (rr.ret > 0) !== !!st.lavGod ? 'op' : 'ned'; }
    });
    tw.replaceChildren(t);
  }

  var scope = document.getElementById('d9-box-scope'), scopeFelt = scope && scope.closest('.d9-field');
  function synk() {
    var paa = chip.getAttribute('aria-pressed') === 'true';
    if (scopeFelt) scopeFelt.style.display = paa ? 'none' : '';
    box.classList.toggle('d9-udv-on', paa);
    if (!paa) return;
    if (box.firstElementChild !== rod) { box.replaceChildren(rod); tegn(); }
  }
  new MutationObserver(synk).observe(box, { childList: true });
  new MutationObserver(synk).observe(chip, { attributes: true, attributeFilter: ['aria-pressed'] });
  var bred = 0; window.addEventListener('resize', function () { if (rod.isConnected && fig.clientWidth !== bred) { bred = fig.clientWidth; tegn(); } });
  synk();
})();

