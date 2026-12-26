// node spil/test.js: lader computeren spille mod sig selv og viser, om tallene ligner basket.
global.window = global; require('./data.js'); require('./sim.js');
const D = window.D9SPIL.spillere, N = +process.argv[2] || 150, tot = {}, games = [];
let nan = 0;
for (let g = 0; g < N; g++) {
  const pool = D.slice().sort(() => Math.random() - 0.5), S = window.D9Sim.create({ teams: [pool.slice(0, 3), pool.slice(3, 6)] }); let i = 0, stuck = 0;
  for (; i < 60 * 1800 && !S.over; i++) { S.step(1 / 60); if (S.players.some((p) => !isFinite(p.x + p.z + p.y)) || !isFinite(S.ball.x + S.ball.y)) { nan++; break; } S.ev.length = 0; }
  games.push([S.t, ...S.score, S.over]);
  for (const p of S.players) { const t = tot[p.d.navn] ??= { n: 0, w: 0 }; t.n++; t.w += S.winner === p.team; for (const k in p.s) t[k] = (t[k] || 0) + p.s[k]; }
}
const a = Object.values(tot), sum = (k) => a.reduce((s, t) => s + t[k], 0);
console.log('kampe', N, 'NaN', nan, 'ikke færdige', games.filter((g) => !g[3]).length, 'snit min', (games.reduce((s, g) => s + g[0], 0) / N / 60).toFixed(1), 'taber', (games.reduce((s, g) => s + Math.min(g[1], g[2]), 0) / N).toFixed(1));
console.log('pr. kamp', Object.fromEntries(['fga', 'fgm', 'a2', 'm2', 'reb', 'ast', 'stl', 'blk', 'tov'].map((k) => [k, +(sum(k) / N).toFixed(1)])), 'FG', (sum('fgm') / sum('fga')).toFixed(2));
for (const [n, t] of Object.entries(tot).sort()) console.log(n.padEnd(9), 'vundet', (t.w / t.n).toFixed(2), ['pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'a2'].map((k) => k + ' ' + (t[k] / t.n).toFixed(1)).join('  '), 'fg', (t.fgm / t.fga).toFixed(2));
