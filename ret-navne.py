#!/usr/bin/env python3
"""Navne, som de skal stå på sitet (Jacob 14.-15. dec. 2026: "Philip" med ét l overalt).

Kildedataene bruger stadig "Phillip" som nøgle (tusindvis af filer, gates og arkiver), så navnet rettes her,
på det byggede site, hver gang deploy.sh kører. Filnavne (videoer, trænerrapportens mappe) flyttes med, og den
gamle adresse traener/phillip/ sender videre til den nye.
"""
import os, re, shutil

ROD = os.path.dirname(os.path.abspath(__file__))
NAVNE = {"Phillip": "Philip", "phillip": "philip", "PHILLIP": "PHILIP"}
TEKST = (".html", ".js", ".json", ".css", ".txt", ".md")
SPRING = {".git", "ret-navne.py", "forside.js"}  # forside.js: lokal, pauset ændring må ikke røres


def ret(s):
    for a, b in NAVNE.items():
        s = s.replace(a, b)
    return s


aendret = 0
for mappe, undermapper, filer in os.walk(ROD, topdown=False):
    undermapper[:] = [d for d in undermapper if d not in SPRING]
    if "/.git" in mappe:
        continue
    for f in filer:
        if f in SPRING:
            continue
        sti = os.path.join(mappe, f)
        if f.endswith(TEKST):
            try:
                t = open(sti, encoding="utf-8").read()
            except UnicodeDecodeError:
                continue
            n = ret(t)
            if n != t:
                open(sti, "w", encoding="utf-8").write(n)
                aendret += 1
        if ret(f) != f:
            ny = os.path.join(mappe, ret(f))
            if os.path.exists(ny):
                os.remove(sti)
            else:
                os.rename(sti, ny)
            aendret += 1
    # mapper (fx traener/phillip -> traener/philip)
    for d in list(undermapper):
        if ret(d) != d and d not in SPRING:
            gl, ny = os.path.join(mappe, d), os.path.join(mappe, ret(d))
            if os.path.exists(ny):
                # 18 Dec 2026: a freshly built folder (more than the redirect stub) replaces the old one
                if len(os.listdir(gl)) > 1:
                    shutil.rmtree(ny); os.rename(gl, ny)
                else:
                    shutil.rmtree(gl)
            else:
                os.rename(gl, ny)
            aendret += 1

# gammel adresse til trænerrapporten sender videre
gl = os.path.join(ROD, "traener", "phillip")
if os.path.isdir(os.path.join(ROD, "traener", "philip")):
    os.makedirs(gl, exist_ok=True)
    open(os.path.join(gl, "index.html"), "w", encoding="utf-8").write(
        '<!DOCTYPE html><html lang="da"><head><meta charset="utf-8">'
        '<meta http-equiv="refresh" content="0; url=../philip/"><link rel="canonical" href="../philip/">'
        '<title>Trænerrapport Philip</title></head><body><a href="../philip/">Trænerrapport Philip</a></body></html>\n')

print(f"ret-navne: {aendret} filer/mapper rettet")
