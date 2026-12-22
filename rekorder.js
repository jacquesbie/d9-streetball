// Rekordbogens faste videoer (Jacob 22. dec 2026): en ▶-knap efter hver spillers rekordkamp åbner en video med alle de
// hændelser, rekorden er lavet af. Filerne og rekorder/video.json laves af HoopStatsLocal/highlights/rekorder.py, som
// deploy.sh kører. En knap vises kun, når rekord, spiller og kamp passer præcist med videoen. Intet hentes før tryk.
(function () {
  const steder = ['#records-table', '#streaks-table', '#ssn-mere'].map((s) => document.querySelector(s)).filter(Boolean);
  if (!steder.length) return;
  fetch('rekorder/video.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((liste) => {
    if (!liste || !liste.length) return;
    const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props || {}); n.append(...kids); return n; };
    const tid = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    const V = new Map(liste.map((x) => [x.titel + '|' + x.spiller + '|' + x.kamp, x]));
    document.head.append(el('style', { textContent: `
.rek-knap { display: inline-flex; align-items: center; min-height: 32px; margin: 2px 4px; padding: 2px 10px; white-space: nowrap; vertical-align: middle; }
@media (max-width: 640px) { #records-table th, #streaks-table th { white-space: normal !important; max-width: 5.6rem !important; min-width: 0 !important; overflow-wrap: break-word; } #records-table td, #streaks-table td { white-space: normal !important; padding-left: 6px; padding-right: 6px; } }
#rek-dlg { border: 1px solid var(--color-border-line); border-radius: var(--cds-radius); background: var(--color-panel); color: var(--color-fg); padding: 12px; width: min(96vw, 46rem); max-width: 96vw; box-sizing: border-box; }
#rek-dlg::backdrop { background: rgba(0, 0, 0, .6); }
#rek-dlg .rek-top { display: flex; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 8px; }
#rek-dlg h3 { margin: 0; font-size: var(--cds-font-size-body); font-weight: 600; }
#rek-dlg p { margin: 8px 0 0; color: var(--color-fg-muted); font-size: var(--cds-font-size-caption); }
#rek-dlg video { width: 100%; aspect-ratio: 16 / 9; background: #000; border-radius: var(--cds-radius); display: block; }` }));
    const h = el('h3', { id: 'rek-h' }), v = el('video', { controls: true, preload: 'none', playsInline: true }), om = el('p'), luk = el('button', { type: 'button', className: 'd9-chip', textContent: 'Luk' });
    const dlg = el('dialog', { id: 'rek-dlg' }, el('div', { className: 'rek-top' }, h, luk), v, om); dlg.setAttribute('aria-labelledby', 'rek-h');
    document.body.append(dlg);
    const stop = () => { v.pause(); v.removeAttribute('src'); v.load(); };
    luk.addEventListener('click', () => { stop(); dlg.close(); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) { stop(); dlg.close(); } });
    dlg.addEventListener('close', stop);
    const aabn = (x) => {
      h.textContent = x.titel + ' · ' + x.spiller;
      om.textContent = x.kamp + ' · ' + tid(x.sek) + ' min. ' + (x.klip === x.i_alt ? 'Alle ' + x.i_alt + ' hændelser, som rekorden er lavet af.' : x.klip + ' af ' + x.i_alt + ' hændelser; resten kan ikke ses tydeligt i optagelsen.');
      v.poster = 'rekorder/' + x.fil.replace('.mp4', '.jpg') + '?v=' + x.v; v.src = 'rekorder/' + x.fil + '?v=' + x.v;
      dlg.showModal(); const p = v.play(); if (p && p.catch) p.catch(() => {});
    };
    // cellen er "Navn (kamp, kamp) · Navn (kamp)", hvor hver kamp er et link (linkGames i index.html)
    const pynt = () => { for (const st of steder) st.querySelectorAll('tbody tr').forEach((tr) => {
      const titel = tr.cells[0] && tr.cells[0].textContent, celle = tr.cells[tr.cells.length - 1];
      if (!titel || tr.querySelector('.rek-knap')) return;
      let foer = '';
      for (const n of [...celle.childNodes]) {
        if (n.nodeName === 'A') {
          const m = [...foer.matchAll(/([^()·]+?)\s*\(/g)].pop(), x = m && V.get(titel + '|' + m[1].trim() + '|' + n.textContent);
          if (x) {
            const b = el('button', { type: 'button', className: 'd9-chip rek-knap', textContent: '▶ ' + tid(x.sek) });
            b.setAttribute('aria-label', 'Se video: ' + titel + ', ' + x.spiller + ', ' + x.kamp); b.addEventListener('click', () => aabn(x)); n.after(b);
          }
        }
        foer += n.textContent;
      }
    }); };
    pynt(); for (const st of steder) new MutationObserver(pynt).observe(st, { childList: true, subtree: true });
  }).catch(() => {});
})();
