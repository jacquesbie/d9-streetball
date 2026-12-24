#!/usr/bin/env python3
"""Sætter "Sidst opdateret" under sidens titel (og i sidefoden) til nu, dansk tid.

Jacob, 29. nov. 2026: "der står ikke øverst hvornår sitet var ændret. Det skal altid med". build_site.py sætter kun
tidspunktet, når den selv bygger nyt indhold, så ændringer lavet direkte i site-mappen (fx udvikling.js) fik det ikke
med. deploy.sh kører derfor dette script, hver gang der er noget at udgive. Udgiver du uden deploy.sh, så kør det selv
før commit: python3 saet-tid.py

Fra 13. dec. 2026 kører GitHub Action'en .github/workflows/udgiv.yml også dette script ved hvert push til main, på den
kopi der udgives, så tidspunktet passer, selv hvis ingen har kørt det lokalt.
"""
import os
import pathlib
import re
import sys
import time

os.environ["TZ"] = "Europe/Copenhagen"
time.tzset()
side = pathlib.Path(__file__).resolve().parent / "index.html"
html = side.read_text(encoding="utf-8")
m = re.search(r'<meta name="d9-opdateret" content="(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})\|', html)
if not m:
    print("saet-tid: ADVARSEL: fandt ikke d9-opdateret i index.html; tidspunktet er ikke ændret.", file=sys.stderr)
    sys.exit(0)
MD = ["jan.", "feb.", "mar.", "apr.", "maj", "jun.", "jul.", "aug.", "sep.", "okt.", "nov.", "dec."]
tekst = lambda iso: f"{int(iso[8:10])}. {MD[int(iso[5:7]) - 1]} {iso[:4]} kl. {iso[11:16]}"
gl, ny = m.group(1), time.strftime("%Y-%m-%dT%H:%M")
if gl != ny:
    side.write_text(html.replace(gl, ny).replace(tekst(gl), tekst(ny)), encoding="utf-8")
print("saet-tid: Sidst opdateret", tekst(ny))
