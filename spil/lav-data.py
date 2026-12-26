#!/usr/bin/env python3
"""Laver spil/data.js (spillernes styrker i 3 mod 3-spillet) ud fra D9_DATA og HOP i ../index.html.
Kør: python3 spil/lav-data.py. Der regnes bevidst ingen samlet karakter pr. spiller."""
import json, math, os
from collections import defaultdict

HER = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(HER, '..', 'index.html'), encoding='utf-8').read()


def efter(tekst):
    return json.JSONDecoder().raw_decode(s[s.index(tekst) + len(tekst):])[0]


D, HOP = efter('window.D9_DATA = '), efter('var HOP = ')['spillere']
KURV_V = 1.575
HOJDE = {'Casper': 170, 'Frederik': 170, 'Benjamin': 170, 'Moltved': 192, 'Nicehair': 190}  # resten 185, som i HOP-metoden
F = {'3v3': 1, '4v4': 4 / 3, '2v2': 2 / 3}

S = defaultdict(lambda: defaultdict(float))
for r in D['player_games']:
    p = S[r['player']]
    k = F.get(r['format'], 1)
    p['kampe'] += 1
    for c in ('PTS', 'OREB', 'DREB', 'AST', 'STL', 'BLK', 'TOV', 'DIST', 'P2M', 'P2A', 'P1M', 'P1A'):
        if r.get(c) is None:
            continue
        p[c] += r[c]
        p[c + '_f'] += r[c] * (1 if c == 'DIST' else k)
        p[c + '_min'] += r['MIN'] or 0
    p['MIN'] += r['MIN'] or 0

Z = defaultdict(lambda: {z: [0, 0] for z in ('naer', 'kort', 'mid', 'to')})
SKUD = defaultdict(list)
for e in D['events']:
    if e['type'] != 'shot' or e.get('u') is None:
        continue
    r = math.hypot(e['u'], e['v'] - KURV_V)
    z = 'to' if e['value'] == 2 else 'naer' if r < 2 else 'kort' if r < 4.3 else 'mid'
    Z[e['player']][z][0] += e['made']
    Z[e['player']][z][1] += 1
    SKUD[e['player']].append([round(e['u'], 1), round(e['v'], 1), e['made']])
# 2'erne tælles fra box scoren (alle er tjekket mod den sorte linje)
for n, p in S.items():
    Z[n]['to'] = [int(p['P2M']), int(p['P2A'])]

DF = defaultdict(lambda: [0, 0])
for m in D['matchups']:
    DF[m['defender']][0] += m['fgm']
    DF[m['defender']][1] += m['fga']

navne = [n for n in S]


def karakter(vaerdier, vend=False):
    """z-score mellem spillerne -> 40-99"""
    v = list(vaerdier.values())
    m = sum(v) / len(v)
    sd = math.sqrt(sum((x - m) ** 2 for x in v) / len(v)) or 1
    return {n: int(max(40, min(99, round(72 + (-1 if vend else 1) * 13 * (x - m) / sd)))) for n, x in vaerdier.items()}


def andel(taeller_naevner, k):
    """procent trukket mod alles snit, når der er få forsøg"""
    a, b = (sum(x[i] for x in taeller_naevner.values()) for i in (0, 1))
    snit = a / b
    return {n: (x[0] + k * snit) / (x[1] + k) for n, x in taeller_naevner.items()}


def rate(c, k=120):
    tot = sum(S[n][c + '_f'] for n in navne) / sum(S[n][c + '_min'] for n in navne)
    return {n: 10 * (S[n][c + '_f'] + k * tot) / (S[n][c + '_min'] + k) for n in navne}


pct = {z: andel({n: Z[n][z] for n in navne}, k) for z, k in (('naer', 12), ('kort', 25), ('mid', 30), ('to', 40))}
orb, drb, ast, stl, blk, tov, dist = (rate(c) for c in ('OREB', 'DREB', 'AST', 'STL', 'BLK', 'TOV', 'DIST'))
hopsnit = sum(h['max_cm'] for h in HOP.values()) / len(HOP)
hop = {n: HOP.get(n, {}).get('max_cm', hopsnit) for n in navne}
dfp = andel({n: DF[n] for n in navne}, 60)

K = {
    'naer': karakter(pct['naer']), 'kort': karakter(pct['kort']), 'mid': karakter(pct['mid']), 'to': karakter(pct['to']),
    'aflev': karakter(ast), 'bold': karakter(tov, True), 'retur': karakter({n: orb[n] * 1.6 + drb[n] for n in navne}),
    'steal': karakter(stl), 'blok': karakter(blk), 'forsvar': karakter(dfp, True), 'hop': karakter(hop), 'tempo': karakter(dist),
}
ud = []
for n in sorted(navne, key=lambda x: (-S[x]['kampe'], x)):
    p = S[n]
    ud.append({
        'navn': n, 'kampe': int(p['kampe']), 'min': round(p['MIN']), 'cm': HOJDE.get(n, 185),
        'hopcm': HOP[n]['max_cm'] if n in HOP else None,
        'k': {a: b[n] for a, b in K.items()}, 'pct': {z: round(pct[z][n], 3) for z in pct}, 'z': Z[n],
        'tal': {c: int(p[c]) for c in ('PTS', 'OREB', 'DREB', 'AST', 'STL', 'BLK', 'TOV')}, 'df': DF[n], 'skud': SKUD[n],
    })
kampe = [{'t': g['session'] + ' · kamp ' + str(g['game_no']), 'a': g['winners'], 'b': g['losers'], 's': [g['score_w'], g['score_l']]}
         for g in D['games'] if g['format'] == '3v3']
with open(os.path.join(HER, 'data.js'), 'w', encoding='utf-8') as f:
    f.write('// Lavet af lav-data.py ud fra sæsonens tal. Ret ikke i hånden.\nwindow.D9SPIL = {spillere: [\n')
    f.write(',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in ud))
    f.write('\n], kampe: [\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in kampe) + '\n]};\n')
for x in ud:
    print(x['navn'], x['cm'], x['hopcm'], x['k'], x['pct'], x['z'])
