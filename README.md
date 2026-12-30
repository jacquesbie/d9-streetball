# D9 Streetball Stats

Stats fra vores pickup-kampe: box scores, Nemesis-tabellen, en pivot til selv at vende og dreje tallene, rekorder og makkerpar.

**Live:** https://jacquesbie.github.io/d9-streetball/

Én selvstændig side (`index.html`) med data bagt ind. Bygges fra HoopStats-dashboardet med
`python3 ~/HoopStatsLocal/dashboard/build_site.py` og udgives med `./deploy.sh`.

**Udeladte spilledage:** 6. jul. og 10. aug. er taget ud af dataene (17. nov.), fordi tallene derfra var for usikre og trak de
samlede stats skævt. `build_site.py` skriver dem stadig i `index.html`, så `./deploy.sh` kører `fjern-kampe.py`, der fjerner
dem igen før hver udgivelse. Datoerne står øverst i `fjern-kampe.py`.
Sikkerhedskopi: hele den gamle side med de to dage er commit `0439fd4` i git-historikken (`git show 0439fd4:index.html`);
den ligger ikke på hjemmesiden. Skal dagene med igen: slet datoerne i `fjern-kampe.py`, byg og udgiv.

**Udvikling** (29. nov.): visningen "Udvikling" i box scoren ligger i `udvikling.js`. `build_site.py` bager stadig sin egen
(ældre) kopi ind i `index.html`, så `./deploy.sh` kører `saet-udvikling.py`, der sætter `udvikling.js` ind i stedet før hver
udgivelse. Ret derfor Udvikling i `udvikling.js`. Trendlinjerne (form = seneste `FORM_DAGE` spilledage, og snit hidtil) står dér.
`./deploy.sh` henter også selv det, der er lagt på GitHub siden sidst, før den udgiver.

**Sidst opdateret** (fra 19. nov.): linjen under titlen og datoen i bunden sættes af `build_site.py`. Tidspunktet skifter
kun, når den byggede side ændrer sig: siden bærer selv tidspunktet og en hash af indholdet i meta-tagget `d9-opdateret`, og en
ny build med samme indhold beholder det gamle tidspunkt. `D9_UPDATED` bruges ikke længere; `D9_UPDATED_ISO=ÅÅÅÅ-MM-DDTHH:MM`
tvinger et tidspunkt.

**Banekort pr. kamp** (20. nov.): `kampe/` viser under hver kamp et kort over banen med hvert skud (fyldt = kurv, hul = afbrænder, dobbelt ring = 2'er), hver assist (rude med streg til skuddet) og hver rebound (firkant, hul = offensiv) fra datasættet `events`. Hver spiller har én farve på hele siden (ti farver; to spillere får kun samme farve, hvis de aldrig har været i samme kamp) og to bogstaver i mærket. Tryk på en spiller viser kun ham. Steals (trekant op), boldtab (hul trekant ned) og blokke (sekskant) er også med: de samme hændelser som i box score, placeret dér hvor sporingen havde spilleren på videogennemgangens tidspunkt. De ligger i datasættet `defevents` i `index.html` (kun på sitet), lavet af `~/HoopStatsLocal/heat/build_def_events.py`; kør det igen, når en steal, blok eller et boldtab ændres, og før `build_site.py`. Hændelser uden tidspunkt eller spor tegnes ikke, men tæller i spillerlisten.

**Kort forside + undersider** (fra 20. nov.): forsiden viser topspillere, dagens video og box score (5 øverste), og resten ligger på undersider: samme `index.html` åbnet som `?side=spillere|hold|banen|avanceret|sjove|om`, hvor kun den sides kort vises. Menuen øverst, felterne nederst på forsiden, filterlinjen der foldes ud, de foldede forklaringer og reglerne som fold-ud ligger i `dashboard/site_sider.js` (bygges ind af `build_site.py`, stil i `site_tokens.css`); hvilke kort der hører til hvilken side står øverst i den fil. Filtrene huskes mellem siderne i samme fane (`site_shim.js`, sessionStorage). Gamle links som `#elo-card` åbner den rigtige underside.

**Forsiden** havde før knapper til holdgeneratoren og fantasy-spillet øverst; de står nu i menuen. Den ligger i `forside.js`, fordi `build_site.py` skriver `index.html` forfra; `./deploy.sh` sætter linket til `forside.js?v=...` ind igen, hvis det mangler (ret `?v=`, når filen ændres). **PER, AST/TO og TS%** (sidst i box score og i pivotens "Tal") er siden 6. nov. en del af forsiden selv, så artifacten også har dem. PER er Hollingers model tilpasset D9 (15 er snittet i hver kamp), TS% regnes på NBA-skalaen ud fra 2'ere og skud indenfor, og AST/TO vises, når turnovers registreres (feltet `TOV`).

**Nemesis-tabellen:** hvem dækker hvem. Den, der står over for en spiller ved check ball (i midten lige uden for toppen af
den sorte bue), er hans direkte modstander resten af sekvensen, til bolden er død igen. Tabellen viser hver spillers
nemesis og yndlingsmodstander og pr. modstander point, skud og point pr. 10 min i angreb og forsvar, sammenlignet med
modstanderens snit mod andre. Data er `matchups` i `index.html` (én række pr. kamp, angriber og forsvarer), lavet af
`~/HoopStatsLocal/review/matchups.py`. Parrene er tjekket på video for 12. okt. og 17. okt.; 28. sep. er ikke med
(ens sorte T-shirts, og checket sker i billedets kant).

**Fantasy:** https://jacquesbie.github.io/d9-streetball/fantasy/ har roto 8-cat (FG%, 2'ere, PTS, REB, AST, STL, BLK og TO,
hvor færrest turnovers vinder) og en player rater med z-score pr. kategori og samlet. Der draftes ikke, så hver spiller er
sit eget hold. Fra start vises 3v3 og 4v4 med tal pr. kamp. Perioden kan justeres, og visningen kan deles som link. Siden henter tallene fra `index.html`, hver gang den
åbnes, så den følger med efter `./deploy.sh`. Steals, blocks og turnovers kommer med af sig selv, når `player_games` får
felterne `STL`, `BLK` og `TOV`.

**Liga** (fra januar 2027): https://jacquesbie.github.io/d9-streetball/liga/ finder sæsonens bedste hold på tre, som mødes i en
finalerunde sidste spilledag. Siden henter kampene fra `index.html`, hver gang den åbnes, så den følger med efter `./deploy.sh`.
En sæson er som på resten af siden januar til juni (H1) og juli til december (H2). Reglerne (Jacob 27. dec. 2026): der spilles
bedst af 3, og kun den første serie pr. dag med præcis de samme hold tæller; 3v3 og 4v4 er én fælles liga, hvor serien tæller for alle trioer på
samme side. Sejr giver 3 point, nederlag 2-1 giver 1. Et hold skal have mindst 3 serier sammen (`MIN_SERIER` i `liga/serier.js`).
Kampe fra dage uden video skrives i `liga/uden-video.json` med samme felter som `games` i `index.html`:
`{"date":"2027-01-11","session":"11. jan","game_no":1,"format":"3v3","winners":["A","B","C"],"losers":["D","E","F"],"score_w":11,"score_l":8}`.
Er dagen også i `index.html`, bruges kampene derfra. Menupunktet sættes ind af `forside.js`.

**Holdgenerator:** https://jacquesbie.github.io/d9-streetball/hold/ laver to hold af dem, der er mødt op: tilfældigt eller
så lige som muligt efter Elo pr. kamp. Man trykker på spillerne eller skriver navne (nye spillere regnes som 1500; Bie,
Schjødt og Jonas finder Jacob, Thomas og Nicehair). Lige hold prøver alle delinger (op til 20 spillere, ellers søgning) og
trækker lod mellem dem, hvis vinderchance højst er 2 procentpoint fra den mest lige; tryk igen for et nyt bud. Hvert bud viser
vinderchancen (win probability) for begge hold: Elo-formlen med forskellen i holdenes snit ganget med β, som siden selv
fitter på de spillede kampe (hver spilledag forudsagt ud fra de andre; 12. nov.: β = 2,75, favoritten vandt 12 af 18).
Under vinderchancen pr. kamp står **bedst af 3** (12. nov.; vi spiller altid bedst af 3): chancen for at hvert hold vinder
serien, delt i 2–0 og 2–1, og chancen for en tredje kamp. Det regnes ud fra chancen pr. kamp (2–0 er p × p, 2–1 er
2 × p × p × (1 − p)), hver kamp for sig; `bestOf3()` afrunder, så de fire udfald giver 100. Det står også i den kopierede tekst.
Siden henter tallene fra `index.html`, hver gang den åbnes, ligesom fantasy. `eloPerGame()` i `hold/index.html` er en tvilling
af `eloRun()` i dashboardets `index.html`, så ret begge, hvis Elo-reglen ændres. Valget huskes i browseren (localStorage).

**Lige hold til ligaen** (30. dec.): knappen vælger blandt de delinger, der højst er 5 procentpoint fra den mest lige
(`TOL_LIGA`), den, der bringer flest trioer tættere på ligaens 3 serier sammen (vægt 1, 3 og 9 for en trio med 0, 1 og 2
serier, `LIGA_W`). Kræver 6 til 9 spillere. "Vi spiller de her hold" noterer serien på telefonen, så samme opgør ikke foreslås
igen den dag; noten glemmes, når dagen er i stats, eller efter 14 dage. Hvad der tæller som en serie, står ét sted,
`liga/serier.js`, som både ligasiden og holdgeneratoren bruger (ret `?v=` begge steder, når filen ændres).

**Minder om (20. nov.):** under hvert hold står det kendte NBA-hold, holdet ligner mest: et par for to spillere, en trio for
tre, en kvartet for fire og en femmer for fem (andre størrelser får ingen). Listen ligger i `hold/historie.js` (spillere med
træk på scouting-rapportens 23 træk, og hold som lister af spillere); par bruger forsidens egen liste `DUOS`. Spillernes tal
hentes ved at åbne `../index.html` i en skjult ramme og kalde `scoutAll()`, så intet er kopieret i hånden. Ligheden er cosinus
mellem holdets z-scores og det kendte holds træk med den bedste fordeling af rollerne; de to hold får aldrig samme kendte
hold, og spillere uden scouting-rapport tæller som gennemsnit (mindst to og mindst halvdelen af holdet skal have en).

**Elo pr. kamp** (fra 12. nov.): hver kamp giver det sædvanlige Elo-skridt, 32 × M × (resultat − forventet) × andel af
spilletiden, og ratingen er 1500 + 10 × gennemsnittet af skridtene pr. kamp (mindst 3 i nævneren). Antallet af kampe trækker
derfor ikke op. Forventet regnes ud fra holdenes Elo pr. kamp før kampen.

**Highlights:** `highlights/make_highlights.py` klipper en video på højst 5 minutter ud af kampoptagelserne, med alle
spillere mindst én gang. Se [highlights/README.md](highlights/README.md).

Slutstillinger og minutter er sikre. Fra 28. sep. er hver assist tjekket i videoen, og det samme gælder hver kurv (undtagen
28. sep. kamp 3, hvor kun assists er tjekket); 1 eller 2 er målt mod den sorte 2'er-linje. Assist (fra 22. okt.): en holdkammerats aflevering, hvorefter scoreren skyder inden for ca. 4½ s; drib og
drive er tilladt, og en aflevering lige efter check ball tæller også (før: ca. 3 s og et par drib). Rebounds og bom er automatisk bedste bud fra én kameravinkel. Steals, blocks, turnovers og screen-assists
(`STL`, `BLK`, `TOV`, `SAST`) er talt i videoen for 28. sep. kamp 1–2, 12. okt. og 17. okt.; andre kampe har `null`.

**Kampene:** https://jacquesbie.github.io/d9-streetball/kampe/ viser hver kamp for sig: stillingen undervejs kurv for kurv,
vinderchance, føringsskift, runs, comebacks og holdenes tal mod hinanden, og på tværs af kampene hvad der går igen hos vinderne.
Siden henter tallene fra `index.html`, hver gang den åbnes (datasættene `games`, `player_games` og `plays`), så en ny udgivelse
af forsiden er nok. `winProb()` i `kampe/index.html` er en tvilling af den på forsiden.

## Kampgennemgang på video (20. nov. 2026)

`kampe/video/` holder én video pr. kamp for den SENESTE spilledag (alle kurve i rækkefølge, løbende stilling, D9-sangen
som eneste lyd og en tekstlinje om hver kurv; speak kan slås til med SPEAK = True) samt `video.json`, som kampsiden læser. Videoerne laves af `~/HoopStatsLocal/highlights/kampvideo.py`:

    /usr/bin/python3 kampvideo.py ÅÅÅÅ-MM-DD          # klipper (ca. 8 min for fem kampe)
    /usr/bin/python3 kampvideo.py ÅÅÅÅ-MM-DD udgiv    # tømmer kampe/video/ og lægger den nye dag ind; derefter deploy.sh

Den gamle dags videoer forsvinder fra siden, når en ny dag udgives. Kør den igen, hvis en kurv bliver rettet.

## Makkerpar: »Minder om« (20. nov. 2026)

Kolonnen regnes i siden (`DUOS` og `duoAll()` i `dashboard/index.html`): begge spilleres z-scorer fra scouting-rapporten og
parrets assists til hinanden holdes op mod 34 kendte NBA-par. Nye kendte par tilføjes som en linje i `DUOS`.

## Ændringslog (20. nov. 2026)

`log/` er en underside kun til Jacob: ikke i menuen, `noindex`, et stille link sidst i sidefoden (sat af `site_sider.js`).
Den er ikke låst. Hver udgivelse, der ændrer tal eller sider, får en linje øverst i `log/log.json` (`{"d": "ÅÅÅÅ-MM-DD", "t": "tekst"}`).

## Sidst opdateret (29. nov. 2026)

Tidspunktet under titlen skal med ved hver ændring af sitet. `deploy.sh` kører `saet-tid.py`, hver gang der er noget at udgive.
Udgiver du uden `deploy.sh` (fx fra en session i skyen), så kør `python3 saet-tid.py` før commit.

Fra 13. dec. 2026 udgives sitet af GitHub Action'en `.github/workflows/udgiv.yml` ved hvert push til `main`. Den kører
`saet-tid.py` på den kopi, der lægges på Pages, så "Sidst opdateret" altid er udgivelsestidspunktet, også efter et direkte
commit uden `deploy.sh`. Tidspunktet committes ikke tilbage, så `index.html` i repoet kan vise et ældre tidspunkt end sitet.
Pages skal bygge fra "GitHub Actions" (Settings > Pages > Source). Ændringer kun i `README.md` eller `.gitignore` udgiver ikke.
