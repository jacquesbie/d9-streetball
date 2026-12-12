// Tilføjelse til forsiden: knapper til holdgeneratoren og fantasy-spillet øverst. index.html bygges forfra af build_site.py,
// så koden ligger her for sig, og deploy.sh sætter <script src="forside.js?v=..."> ind igen, hvis den mangler.
// PER, AST/TO og TS% lå her indtil 6. nov.; nu er de en del af forsiden selv (dashboard/index.html), så artifacten også har dem.
// Holdgeneratoren (hold/) kom til 12. nov., kampsiden (kampe/) 19. nov.
(function () {
  // Knapperne til kampsiden, holdgeneratoren og fantasy lå her til 20. nov.; nu står de i menuen øverst og som felter
  // nederst på forsiden (dashboard/site_sider.js, bygget ind i index.html).
  // Highlights fra seneste spilledag (19. nov): altid kun én video, highlight/seneste.mp4, lagt op af
  // HoopStatsLocal/highlights/udgiv_dag.py. Kortet står øverst, før første kort; videoen hentes først ved tryk.
  fetch('highlight/seneste.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((h) => {
    const first = document.querySelector('#boxscore') || document.querySelector('section.d9-card');
    if (!h || !first || document.querySelector('#hl-card')) return;
    document.head.append(Object.assign(document.createElement('style'), { textContent: `
#hl-card video { width: 100%; max-width: 44rem; aspect-ratio: 16 / 9; background: #000; border-radius: var(--cds-radius); display: block; }` }));
    const card = Object.assign(document.createElement('section'), { className: 'd9-card', id: 'hl-card' });
    card.setAttribute('aria-labelledby', 'hl-h');
    const head = document.createElement('div');
    head.append(Object.assign(document.createElement('h2'), { id: 'hl-h', textContent: h.titel }),
      Object.assign(document.createElement('p'), { className: 'd9-note', textContent: 'Den samlede video fra seneste spilledag (' + Math.floor(h.sek / 60) + ' min ' + (h.sek % 60) + ' s). Den skiftes ud, hver gang der er spillet.' }));
    const v = Object.assign(document.createElement('video'), { controls: true, preload: 'none', playsInline: true, poster: 'highlight/seneste.jpg?v=' + h.v, src: 'highlight/seneste.mp4?v=' + h.v });
    card.append(head, v); first.before(card);
  }).catch(() => {});
})();

// Sæsonens videoer (12. dec 2026, Jacob: "en samlet highlight video, en for hver og så en for dem som får priser"): på
// sæsonsiden (?side=saeson, første del) et kort lige under sæsonens hoved med én afspiller og valg mellem sæsonens
// samlede video, prisvideoen og én video pr. spiller. Filerne ligger i saeson/<id>/ og er listet i saeson/video.json,
// skrevet af HoopStatsLocal/highlights/saeson.py <id> udgiv. En sæson uden videoer får intet kort. Intet hentes før tryk.
(function () {
  const html = document.documentElement;
  if (html.dataset.side !== 'saeson' || (html.dataset.del && html.dataset.del !== 'overblik')) return;
  fetch('saeson/video.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((alle) => {
    const anker = document.querySelector('#saeson-card');
    if (!alle || !anker || document.querySelector('#ssn-video')) return;
    document.head.append(Object.assign(document.createElement('style'), { textContent: `
#ssn-video video { width: 100%; max-width: 44rem; aspect-ratio: 16 / 9; background: #000; border-radius: var(--cds-radius); display: block; }
#ssn-video .ssnv-valg { display: grid; gap: 10px; min-width: 0; }
#ssn-video .ssnv-om { margin: 0; color: var(--color-fg-muted); font-size: var(--cds-font-size-caption); }` }));
    const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props || {}); n.append(...kids.filter(Boolean)); return n; };
    const tid = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    const MD = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
    const card = el('section', { className: 'd9-card', id: 'ssn-video' }); card.setAttribute('aria-labelledby', 'ssn-video-h');
    anker.after(card);
    let sidst = null;
    const tegn = () => {
      const id = (window.D9_SAESON && window.D9_SAESON.id) || new URLSearchParams(location.search).get('saeson') || Object.keys(alle).sort().pop();
      if (id === sidst) return;
      sidst = id;
      const S = alle[id]; card.replaceChildren(); card.hidden = !S;
      if (!S) return;
      const valg = [];
      if (S.samlet) valg.push({ gruppe: 0, navn: 'Sæsonens highlights', v: S.samlet, om: 'De bedste spil fra hver spilledag, i rækkefølge, med stillingen i kampen.' });
      if (S.priser) valg.push({ gruppe: 0, navn: 'Sæsonens priser', v: S.priser, om: 'Rekorderne, Mr. Vertical, Most Improved, Clutch Player, årets forsvarsspiller, årets makkerpar og MVP, hver med de spil, der viser det.' });
      Object.keys(S.spillere || {}).sort((a, b) => a.localeCompare(b, 'da')).forEach((p) => valg.push({ gruppe: 1, navn: p, v: S.spillere[p], om: p + 's sæson på højst 3 minutter. Kun spil, hvor det er sikkert, hvem der er med.' }));
      if (!valg.length) { card.hidden = true; return; }
      const h = el('h2', { id: 'ssn-video-h', textContent: 'Sæsonens videoer · ' + S.navn }); h.dataset.navn = 'Sæsonens videoer';
      const pr = S.pr ? Number(S.pr.slice(8)) + '. ' + MD[Number(S.pr.slice(5, 7)) - 1] : '';
      const note = el('p', { className: 'd9-note', textContent: (S.foreloebig ? 'Foreløbig udgave pr. ' + pr + ': sæsonen er ikke slut, så videoerne laves igen, når den er. ' : '')
        + 'Vælg en video herunder. Lyden er D9-sangene.' });
      const video = el('video', { controls: true, preload: 'none', playsInline: true }), om = el('p', { className: 'ssnv-om' });
      const knapper = [];
      const vis = (x) => {
        knapper.forEach(([b, y]) => b.setAttribute('aria-pressed', String(y === x)));
        video.pause(); video.poster = 'saeson/' + x.v.billede + '?v=' + x.v.v; video.src = 'saeson/' + x.v.fil + '?v=' + x.v.v; video.load();
        video.setAttribute('aria-label', x.navn + ', ' + S.navn);
        om.textContent = x.navn + ' · ' + tid(x.v.sek) + ' min. ' + x.om;
      };
      const raekke = (gruppe, label) => {
        const xs = valg.filter((x) => x.gruppe === gruppe); if (!xs.length) return null;
        const box = el('div', { className: 'd9-chips', role: 'group' }); box.setAttribute('aria-label', label);
        xs.forEach((x) => { const b = el('button', { type: 'button', className: 'd9-chip', textContent: x.navn }); b.addEventListener('click', () => vis(x)); knapper.push([b, x]); box.append(b); });
        return el('div', { className: 'd9-field', textContent: label }, box);
      };
      card.append(el('div', null, h, note), el('div', { className: 'ssnv-valg' }, raekke(0, 'Hele sæsonen'), raekke(1, 'Spillernes sæson'), video, om));
      vis(valg[0]);
    };
    tegn();
    const chips = document.querySelector('#ssn-chips');
    if (chips) chips.addEventListener('click', () => setTimeout(tegn, 0));
    setTimeout(tegn, 1500);
  }).catch(() => {});
})();
