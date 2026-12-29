// Tilføjelse til forsiden: knapper til holdgeneratoren og fantasy-spillet øverst. index.html bygges forfra af build_site.py,
// så koden ligger her for sig, og deploy.sh sætter <script src="forside.js?v=..."> ind igen, hvis den mangler.
// PER, AST/TO og TS% lå her indtil 6. nov.; nu er de en del af forsiden selv (dashboard/index.html), så artifacten også har dem.
// Holdgeneratoren (hold/) kom til 12. nov., kampsiden (kampe/) 19. nov.
(function () {
  // Knapperne til kampsiden, holdgeneratoren og fantasy lå her til 20. nov.; nu står de i menuen øverst og som felter
  // nederst på forsiden (dashboard/site_sider.js, bygget ind i index.html).
  // Ligaen (liga/) fra januar 2027: menupunktet sættes ind her, så det også er med efter en ny build.
  const forsideLink = document.querySelector('.d9-nav a');
  if (forsideLink && !document.querySelector('.d9-nav a[href$="liga/"]')) forsideLink.after(Object.assign(document.createElement('a'), { href: 'liga/', textContent: 'Liga' }));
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

// Sæsonens videoer (12. dec 2026, Jacob: "en samlet highlight video, en for hver og så en for dem som får priser"; senere
// samme dag: "Det skal ikke være en samlet video med priser for hver kategori. Man skal kunne trykke på mvp prisen og så se
// en video og så fremdeles", "Lav en afstemning til årets mål med 10 klip. Max en stemme per besøgende"). På sæsonsiden
// (?side=saeson, første del): et kort med én afspiller (sæsonens samlede video og én pr. spiller), felterne i "Sæsonens
// priser" åbner prisens egen video, rekordbogen har sin, og et kort med afstemningen om årets mål. Filerne ligger i
// saeson/<id>/ og er listet i saeson/video.json (HoopStatsLocal/highlights/saeson.py <id> udgiv). Intet hentes før tryk.
// Stemmerne tælles hos en gratis tællerservice (abacus.jasoncameron.dev): én tæller pr. kandidat under et tilfældigt navn.
// "Én stemme pr. besøgende" huskes i browseren (localStorage); hårdere kan det ikke håndhæves uden login. På localhost
// tælles i et testnavn, så prøvestemmer ikke kommer med i den rigtige afstemning.
// Siden er kun i menuen, når dashboard/SAESON_FANE_TIL findes (build_site.py); ellers kører intet af dette.
(function () {
  const html = document.documentElement;
  if (html.dataset.side !== 'saeson' || (html.dataset.del && html.dataset.del !== 'overblik')) return;
  fetch('saeson/video.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((alle) => {
    const anker = document.querySelector('#saeson-card');
    if (!alle || !anker || document.querySelector('#ssn-video')) return;
    document.head.append(Object.assign(document.createElement('style'), { textContent: `
#ssn-video video, #ssn-dlg video { width: 100%; max-width: 44rem; aspect-ratio: 16 / 9; background: #000; border-radius: var(--cds-radius); display: block; }
#ssn-video .ssnv-valg { display: grid; gap: 10px; min-width: 0; }
#ssn-video .ssnv-om, #ssn-dlg p { margin: 0; color: var(--color-fg-muted); font-size: var(--cds-font-size-caption); }
.d9-tile.ssn-pris { cursor: pointer; }
.d9-tile.ssn-pris:hover { border-color: var(--color-fg-muted); }
.d9-tile.ssn-pris:focus-visible { outline: 2px solid var(--color-fg); outline-offset: 2px; }
.d9-tile .ssn-se { font-size: var(--cds-font-size-caption); font-weight: 600; color: var(--color-fg); }
.ssn-rek { justify-self: start; margin: 0 0 8px; }
#ssn-dlg { border: 1px solid var(--color-border-line); border-radius: var(--cds-radius); background: var(--color-panel); color: var(--color-fg); padding: 12px; width: min(96vw, 46rem); max-width: 96vw; }
#ssn-dlg::backdrop { background: rgba(0, 0, 0, .6); }
#ssn-dlg .ssnd-top { display: flex; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 8px; }
#ssn-dlg h3 { margin: 0; font-size: var(--cds-font-size-body); font-weight: 600; }
#ssn-dlg p { margin-top: 8px; }
#ssn-stem .ssns-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; min-width: 0; }
#ssn-stem .ssns-k { display: grid; gap: 6px; align-content: start; min-width: 0; padding: 8px; border: 1px solid var(--color-border-line); border-radius: var(--cds-radius); background: var(--color-bg); }
#ssn-stem .ssns-k.ssns-min { border-color: var(--color-fg); border-width: 2px; }
#ssn-stem .ssns-t { display: grid; gap: 2px; font-size: var(--cds-font-size-caption); }
#ssn-stem .ssns-t span { color: var(--color-fg-muted); }
#ssn-stem video { width: 100%; aspect-ratio: 16 / 9; background: #000; border-radius: var(--cds-radius); display: block; }
#ssn-stem .ssns-knap { justify-self: start; }
#ssn-stem .ssns-res { display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; font-size: var(--cds-font-size-caption); font-variant-numeric: tabular-nums; }
#ssn-stem .ssns-spor { height: 8px; border-radius: 4px; background: var(--color-border-line); overflow: hidden; }
#ssn-stem .ssns-bar { height: 100%; background: var(--color-fg); width: 0; }
#ssn-stem .ssns-status { margin: 0; font-weight: 600; }` }));
    const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props || {}); n.append(...kids.filter(Boolean)); return n; };
    const tid = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    const kilde = (v) => ({ src: 'saeson/' + v.fil + '?v=' + v.v, poster: 'saeson/' + v.billede + '?v=' + v.v });
    const MD = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
    const card = el('section', { className: 'd9-card', id: 'ssn-video' }); card.setAttribute('aria-labelledby', 'ssn-video-h');
    const stem = el('section', { className: 'd9-card', id: 'ssn-stem', hidden: true }); stem.setAttribute('aria-labelledby', 'ssn-stem-h');
    anker.after(card, stem);

    // a prize's video opens in a dialog on top of the page
    const dlgH = el('h3'), dlgV = el('video', { controls: true, preload: 'none', playsInline: true }), dlgOm = el('p'), luk = el('button', { type: 'button', className: 'd9-chip', textContent: 'Luk' });
    const dlg = el('dialog', { id: 'ssn-dlg' }, el('div', { className: 'ssnd-top' }, dlgH, luk), dlgV, dlgOm); dlg.setAttribute('aria-labelledby', 'ssn-dlg-h'); dlgH.id = 'ssn-dlg-h';
    document.body.append(dlg);
    const stop = () => { dlgV.pause(); dlgV.removeAttribute('src'); dlgV.load(); };
    luk.addEventListener('click', () => { stop(); dlg.close(); });      // stop at once: the close event comes a moment later
    dlg.addEventListener('click', (e) => { if (e.target === dlg) { stop(); dlg.close(); } });      // a press outside the box
    dlg.addEventListener('close', stop);
    const aabn = (titel, v, om) => {
      const k = kilde(v); dlgH.textContent = titel; dlgOm.textContent = tid(v.sek) + ' min. ' + om; dlgV.poster = k.poster; dlgV.src = k.src;
      if (!dlg.open) dlg.showModal();
      const p = dlgV.play(); if (p && p.catch) p.catch(() => {});
    };

    let S = null, sidst = null;
    // the award tiles (drawn again by the page on every change): the ones with a video become buttons. Since 12 Dec 2026
    // the awards are in the season's first card (#ssn-body); the record book is still further down (#ssn-mere)
    const mere = document.querySelector('#ssn-mere'), steder = [document.querySelector('#ssn-body'), mere].filter(Boolean);
    const pynt = () => {
      if (!S || !mere) return;
      const P = new Map((Array.isArray(S.priser) ? S.priser : []).map((x) => [x.titel, x]));
      for (const st of steder) st.querySelectorAll('.d9-tile').forEach((t) => {
        const l = t.querySelector('.lbl'), x = l && P.get(l.textContent);
        if (!x || t.dataset.video) return;
        t.dataset.video = x.titel; t.classList.add('ssn-pris'); t.tabIndex = 0; t.setAttribute('role', 'button');
        t.append(el('span', { className: 'ssn-se', textContent: '▶ Se video · ' + tid(x.sek) }));
      });
      const rek = P.get('Rekorder'), h = [...mere.querySelectorAll('h3')].find((n) => n.textContent.trim() === 'Rekordbog');
      if (rek && h && !h.parentElement.querySelector('.ssn-rek')) {
        const b = el('button', { type: 'button', className: 'd9-chip ssn-rek', textContent: '▶ Se rekorderne · ' + tid(rek.sek) });
        b.addEventListener('click', () => aabn('Rekordbogen · ' + S.navn, rek, 'Rekorderne, stimerne og Mr. Vertical med de spil, der viser dem.'));
        h.after(b);
      }
    };
    if (mere) {
      const tryk = (e) => {
        const t = e.target.closest('.d9-tile[data-video]'); if (!t || !S) return;
        if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
        const x = (S.priser || []).find((y) => y.titel === t.dataset.video);
        if (x) aabn(x.titel + ' · ' + x.vinder, x, 'De spil fra sæsonen, der viser prisen.');
      };
      for (const st of steder) { st.addEventListener('click', tryk); st.addEventListener('keydown', tryk); new MutationObserver(pynt).observe(st, { childList: true, subtree: true }); }
    }

    // the vote: one counter per candidate at the counting service; the visitor's one vote is remembered in the browser
    const API = 'https://abacus.jasoncameron.dev/';
    let stemUr = 0;
    const stemTegn = () => {
      clearTimeout(stemUr);
      const A = S && S.afstemning; stem.replaceChildren(); stem.hidden = !(A && A.kandidater && A.kandidater.length);
      if (stem.hidden) return;
      const test = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), ns = A.ns + (test ? 't' : ''), LS = 'd9-stem-' + ns;
      const husk = { get: () => { try { return localStorage.getItem(LS); } catch (e) { return undefined; } },
        set: (v) => { try { localStorage.setItem(LS, v); return localStorage.getItem(LS) === v; } catch (e) { return false; } },
        glem: () => { try { localStorage.removeItem(LS); } catch (e) {} } };
      // 29 Dec 2026 (Jacob: "Luk den 30. december kl 12 København tid frokost"): "lukker" in video.json is the moment the vote closes. After it
      // nobody can vote and everyone sees the result; "resultat" (votes per candidate, in order) is the count that was taken at the close.
      const slut = A.lukker ? new Date(A.lukker).getTime() : Infinity, lukket = () => Date.now() >= slut || !!A.resultat;
      const slutTekst = A.lukker ? new Date(slut).toLocaleString('da-DK', { timeZone: 'Europe/Copenhagen', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).replace(/ kl\.? /, ' ').replace(/ (\d\d)[.:](\d\d)$/, ' kl. $1.$2') : '';
      const noegle = (k) => 'k' + String(k.nr).padStart(2, '0');
      const kald = (vej) => fetch(API + vej, { referrerPolicy: 'no-referrer', cache: 'no-store' })
        .then((r) => (r.status === 404 ? { value: 0 } : r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
      const status = el('p', { className: 'ssns-status' }); status.setAttribute('role', 'status');
      const liste = el('div', { className: 'ssns-liste' });
      const stemTekst = (k) => 'Stem på nr. ' + k.nr;
      let klar = null;
      const rk = A.kandidater.map((k) => {
        const q = kilde(k), v = el('video', { controls: true, preload: 'none', playsInline: true, muted: true, loop: true, poster: q.poster, src: q.src });
        v.setAttribute('aria-label', 'Kandidat ' + k.nr + ': ' + k.spiller + ', ' + k.kamp);
        const knap = el('button', { type: 'button', className: 'd9-chip ssns-knap', textContent: stemTekst(k) });
        const bar = el('div', { className: 'ssns-bar' }), tal = el('span'), res = el('div', { className: 'ssns-res', hidden: true }, el('div', { className: 'ssns-spor' }, bar), tal);
        const box = el('div', { className: 'ssns-k' }, el('div', { className: 'ssns-t' }, el('b', { textContent: 'Nr. ' + k.nr + ' · ' + k.spiller }), el('span', { textContent: k.kamp + ' · ' + k.tekst })), v, knap, res);
        liste.append(box);
        return { k, knap, bar, tal, res, box };
      });
      const visRes = (mit) => {
        rk.forEach((r) => { r.knap.hidden = true; r.box.classList.toggle('ssns-min', String(r.k.nr) === String(mit)); });
        const proeve = test ? ' Prøve på denne computer: stemmerne tæller ikke med i den rigtige afstemning.' : '';
        const start = (lukket() ? 'Afstemningen er lukket. ' : '') + (mit ? 'Du ' + (lukket() ? 'stemte' : 'har stemt') + ' på nr. ' + mit + '. ' : '');
        status.textContent = start + 'Henter stillingen …';
        return (A.resultat ? Promise.resolve(A.resultat) : Promise.all(rk.map((r) => kald('get/' + ns + '/' + noegle(r.k)).then((o) => Number(o.value) || 0)))).then((n) => {
          const sum = n.reduce((a, b) => a + b, 0), top = Math.max(1, ...n);
          rk.forEach((r, i) => { r.res.hidden = false; r.bar.style.width = (100 * n[i] / top) + '%'; r.tal.textContent = n[i] + (n[i] === 1 ? ' stemme' : ' stemmer') + (sum ? ' · ' + Math.round(100 * n[i] / sum) + ' %' : ''); });
          const v = A.vinder && A.kandidater.find((k) => k.nr === A.vinder);
          status.textContent = start + (v ? 'Årets mål er nr. ' + v.nr + ', ' + v.spiller + '. ' : '') + sum + (sum === 1 ? ' stemme' : ' stemmer') + ' i alt.' + proeve;
        }).catch(() => { status.textContent = start + 'Stillingen kunne ikke hentes lige nu.' + proeve; });
      };
      const nulstil = () => { klar = null; rk.forEach((r) => { r.knap.disabled = false; r.knap.textContent = stemTekst(r.k); r.knap.setAttribute('aria-pressed', 'false'); }); };
      rk.forEach((r) => r.knap.addEventListener('click', () => {
        const har = husk.get();
        if (lukket()) { visRes(har); return; }
        if (har === undefined) { status.textContent = 'Din browser lader ikke siden huske din stemme, så der kan ikke stemmes herfra.'; return; }
        if (har) { visRes(har); return; }
        if (klar !== r.k) {                     // first press chooses, the second confirms
          nulstil(); klar = r.k; r.knap.textContent = 'Bekræft: min stemme går til nr. ' + r.k.nr; r.knap.setAttribute('aria-pressed', 'true');
          status.textContent = 'Du har én stemme, og den kan ikke ændres. Tryk på knappen igen for at bekræfte nr. ' + r.k.nr + '.'; return;
        }
        rk.forEach((x) => { x.knap.disabled = true; });
        // remembered before the request leaves, so a second tab or a quick reload cannot vote once more meanwhile
        if (!husk.set(String(r.k.nr))) { nulstil(); status.textContent = 'Din browser lader ikke siden huske din stemme, så der kan ikke stemmes herfra.'; return; }
        status.textContent = 'Gemmer din stemme …';
        kald('hit/' + ns + '/' + noegle(r.k)).then(() => visRes(String(r.k.nr)))
          .catch(() => { husk.glem(); nulstil(); status.textContent = 'Stemmen kunne ikke gemmes. Prøv igen om lidt.'; });
      }));
      const h = el('h2', { id: 'ssn-stem-h', textContent: 'Afstemning: ' + A.titel + ' · ' + S.navn });
      const note = el('p', { className: 'd9-note', textContent: nOrd(rk.length) + ' kurve fra sæsonen er udtaget. ' + (lukket() ? 'Der kunne stemmes' + (slutTekst ? ' indtil ' + slutTekst : '') + ', og hver besøgende havde én stemme.' : 'Se klippene og stem på den, du synes er årets mål.' + (slutTekst ? ' Afstemningen lukker ' + slutTekst + '.' : '') + ' Hver besøgende har én stemme, og den kan ikke ændres; stillingen vises, når du har stemt.') + ' Klippene er uden lyd.' });
      stem.append(el('div', null, h, note), status, liste);
      const mit = husk.get();
      if (mit || lukket()) visRes(mit); else status.textContent = 'Du har ikke stemt endnu.' + (slutTekst ? ' Du kan nå det indtil ' + slutTekst + '.' : '');
      if (!lukket() && slut - Date.now() < 2e9) stemUr = setTimeout(stemTegn, slut - Date.now() + 500);
    };
    const nOrd = (n) => (['', 'Én', 'To', 'Tre', 'Fire', 'Fem', 'Seks', 'Syv', 'Otte', 'Ni', 'Ti'][n] || String(n));

    const tegn = () => {
      const id = (window.D9_SAESON && window.D9_SAESON.id) || new URLSearchParams(location.search).get('saeson') || Object.keys(alle).sort().pop();
      if (id === sidst) return;
      sidst = id;
      S = alle[id] || null; card.replaceChildren(); card.hidden = !S;
      stemTegn(); pynt();
      if (!S) return;
      const valg = [];
      if (S.samlet) valg.push({ gruppe: 0, navn: 'Sæsonens highlights', v: S.samlet, om: 'De bedste spil fra hver spilledag, i rækkefølge, med stillingen i kampen.' });
      if (!document.querySelector('.ssp-galleri')) Object.keys(S.spillere || {}).sort((a, b) => a.localeCompare(b, 'da')).forEach((p) => valg.push({ gruppe: 1, navn: p, v: S.spillere[p], om: p + (/[sxz]$/i.test(p) ? '’' : 's') + ' sæson, klippet til D9-sangen. Kun spil, hvor det er sikkert, hvem der er med.' }));
      if (!valg.length) { card.hidden = true; return; }
      const h = el('h2', { id: 'ssn-video-h', textContent: 'Sæsonens videoer · ' + S.navn }); h.dataset.navn = 'Sæsonens videoer';
      const pr = S.pr ? Number(S.pr.slice(8)) + '. ' + MD[Number(S.pr.slice(5, 7)) - 1] : '';
      const harPris = Array.isArray(S.priser) && S.priser.length;
      const note = el('p', { className: 'd9-note', textContent: (S.foreloebig ? 'Foreløbig udgave pr. ' + pr + ': sæsonen er ikke slut, så videoerne laves igen, når den er. ' : '')
        + (valg.length > 1 ? 'Vælg en video herunder. ' : 'Hver spiller har sin egen video på sin side. ') + (harPris ? 'Hver pris har sin egen video: tryk på prisen under "Sæsonens priser" øverst på siden. ' : '') + 'Lyden er D9-sangene.' });
      const video = el('video', { controls: true, preload: 'none', playsInline: true }), om = el('p', { className: 'ssnv-om' });
      const knapper = [];
      const vis = (x) => {
        knapper.forEach(([b, y]) => b.setAttribute('aria-pressed', String(y === x)));
        const k = kilde(x.v); video.pause(); video.poster = k.poster; video.src = k.src; video.load();
        video.setAttribute('aria-label', x.navn + ', ' + S.navn);
        om.textContent = x.navn + ' · ' + tid(x.v.sek) + ' min. ' + x.om;
      };
      const raekke = (gruppe, label) => {
        const xs = valg.filter((x) => x.gruppe === gruppe); if (!xs.length || valg.length === 1) return null;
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
