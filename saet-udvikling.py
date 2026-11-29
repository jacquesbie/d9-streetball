#!/usr/bin/env python3
"""Sætter sidens egen kopi af "Udvikling" (udvikling.js) ind i index.html.

build_site.py skriver index.html forfra og bager sin egen kopi af Udvikling-koden ind. Den kopi ligger på Jacobs Mac og
kan være ældre end den her i mappen (29. nov. 2026: trendlinjerne form og snit hidtil blev lavet direkte på sitet).
deploy.sh kører derfor dette script før hver udgivelse, så udvikling.js altid er den, der gælder. Ret Udvikling i
udvikling.js, ikke i index.html.
"""
import pathlib
import re
import sys

mappe = pathlib.Path(__file__).resolve().parent
side, kilde = mappe / "index.html", mappe / "udvikling.js"
html, js = side.read_text(encoding="utf-8"), kilde.read_text(encoding="utf-8").strip("\n") + "\n"
if "</script" in js.lower():
    sys.exit("saet-udvikling: udvikling.js må ikke indeholde </script>.")

# Udvikling-blokken er det <script> uden src, der bygger roden med klassen d9-udv.
blokke = [m for m in re.finditer(r"<script>(.*?)</script>", html, re.S) if "className: 'd9-udv'" in m.group(1)]
if len(blokke) != 1:
    print(f"saet-udvikling: ADVARSEL: fandt {len(blokke)} Udvikling-blokke i index.html (ventede 1); intet ændret.", file=sys.stderr)
    sys.exit(0)
m = blokke[0]
if m.group(1) == js:
    print("saet-udvikling: index.html har allerede udvikling.js.")
else:
    side.write_text(html[: m.start(1)] + js + html[m.end(1):], encoding="utf-8")
    print("saet-udvikling: satte udvikling.js ind i index.html.")
