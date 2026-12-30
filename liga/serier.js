// Ligaens fælles regler, brugt af både ligasiden (index.html) og holdgeneratoren (../hold/), så de altid tæller ens.
// Et hold i ligaen er tre spillere; en serie tæller for alle trioer på samme side, også i 4 mod 4.
window.D9Liga = (function () {
  const START = '2027H1', MIN_SERIER = 3, FORMATER = ['3v3', '4v4'];
  const saesonAf = (d) => d.slice(0, 4) + (Number(d.slice(5, 7)) <= 6 ? 'H1' : 'H2');
  const combos = (t, n) => (n ? t.flatMap((p, i) => combos(t.slice(i + 1), n - 1).map((c) => [p, ...c])) : [[]]);
  const holdId = (t) => [...t].sort().join();
  const trioer = (t) => combos([...t].sort(), 3).map((c) => c.join());
  // kampene fra stats-siden plus dagene uden video (en dag, der er i begge, tages fra stats-siden)
  function kampe(games, udenVideo) {
    const ud = games.map((k) => ({ ...k, video: 1 })), dage = new Set(ud.map((k) => k.date));
    return [...ud, ...udenVideo.filter((k) => !dage.has(k.date)).map((k) => ({ ...k, video: 0 }))].filter((k) => FORMATER.includes(k.format));
  }
  // serie: [dag, format, vindere, tabere, kampe set fra vinderne, video, status]; status 1 = tæller, 0 = ikke færdig, 2 = ekstra med samme hold
  function serier(kampe) {
    const grp = new Map();
    for (const k of [...kampe].sort((a, b) => a.date.localeCompare(b.date) || a.game_no - b.game_no)) {
      const n = k.date + '|' + [holdId(k.winners), holdId(k.losers)].sort().join('|');
      if (!grp.has(n)) grp.set(n, []);
      grp.get(n).push(k);
    }
    const ud = [];
    for (const ks of grp.values()) {
      let a = ks[0].winners, b = ks[0].losers, brugt = [];
      const v = [0, 0], f = (k) => [k.session, k.format[0]];
      for (const k of ks) {
        if (Math.max(...v) === 2) break;
        const i = holdId(k.winners) === holdId(a) ? 0 : 1, p = [k.score_w, k.score_l];
        v[i]++; brugt.push(i ? [p[1], p[0]] : p);
      }
      const rest = ks.slice(brugt.length);
      if (v[1] > v[0]) { [a, b] = [b, a]; brugt = brugt.map((p) => [p[1], p[0]]); }
      ud.push([...f(ks[0]), a, b, brugt, ks[0].video, Math.max(...v) === 2 ? 1 : 0]);
      for (const k of rest) ud.push([...f(k), k.winners, k.losers, [[k.score_w, k.score_l]], k.video, 2]);
    }
    return ud;
  }
  return { START, MIN_SERIER, saesonAf, combos, holdId, trioer, kampe, serier };
})();
