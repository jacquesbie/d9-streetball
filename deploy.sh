#!/usr/bin/env bash
# Commit and push the rebuilt page; GitHub Pages updates in about a minute.
# Alt ligger i main(), så bash har læst hele scriptet, før noget køres (scriptet kan selv blive hentet i ny udgave).
set -euo pipefail
cd "$(dirname "$0")"

main() {
  # Er der lagt noget på GitHub, som ikke er her (fx ændringer lavet af Claude i skyen), hentes det først. Ellers bliver
  # push afvist, og rettelser lavet direkte på sitet går tabt. Den nybyggede index.html lægges til side imens og sættes
  # tilbage bagefter; derefter startes den hentede udgave af deploy.sh forfra.
  local gren ny
  gren=$(git rev-parse --abbrev-ref HEAD)
  if [ -z "${D9_HENTET:-}" ] && git fetch -q origin "$gren" 2>/dev/null && ! git merge-base --is-ancestor FETCH_HEAD HEAD; then
    echo "Henter nye ændringer fra GitHub først."
    ny=$(mktemp)
    cp index.html "$ny"
    git checkout -q -- index.html
    if ! git merge -q --no-edit --autostash -X ours FETCH_HEAD; then
      git merge --abort 2>/dev/null || true
      cp "$ny" index.html
      echo "Stop: ændringerne på GitHub kunne ikke flettes ind. Intet er udgivet. Kopiér alt herover og send det til Claude."
      exit 1
    fi
    cp "$ny" index.html
    rm -f "$ny"
    D9_HENTET=1 exec bash "$0" "$@"
  fi

  # build_site.py skriver index.html forfra, så fantasy-knappen (forside.js) sættes ind igen, hvis linket mangler.
  # ?v= skal ændres, når forside.js ændres, så browsere ikke bruger en gammel kopi (GitHub Pages cacher i 10 min).
  grep -q 'src="forside.js' index.html || perl -0pi -e 's#</body>#<script src="forside.js?v=20261227"></script>\n</body>#' index.html
  # Rekordbogens faste videoer (Jacob 22. dec. 2026): knapperne er i rekorder.js. Selve videoerne tjekkes længere nede.
  grep -q 'src="rekorder.js' index.html || perl -0pi -e 's#</body>#<script src="rekorder.js?v=20261222"></script>\n</body>#' index.html
  # 6. jul. og 10. aug. holdes ude af dataene (se fjern-kampe.py), også efter en ny build.
  python3 fjern-kampe.py
  # Philip staves med ét l på sitet (Jacob 15. dec. 2026); kildedataene bruger stadig "Phillip" (se ret-navne.py).
  python3 ret-navne.py
  # Er en rekord slået eller et tal bag den rettet, klippes dens video om her (kun på Jacobs Mac; uden ændringer tager det et par
  # sekunder). En fejl stopper ikke udgivelsen: den gamle video bliver liggende. mappen rekorder/ må ikke ryddes af andet.
  local rek="$HOME/HoopStatsLocal/highlights/rekorder.py"
  if [ -f "$rek" ]; then /usr/bin/python3 "$rek" || echo "OBS: rekordvideoerne blev ikke opdateret (se fejlen herover)."; fi
  # Trænerrapporternes videoklip ligger i deres eget repo, d9-video (Jacob 27. dec. 2026: siden var tæt på GitHubs grænse på
  # 1 GB). Nye klip lægges op først. Går det galt, stopper udgivelsen, så ingen rapport peger på et klip, der mangler.
  local klip="$HOME/HoopStatsLocal/dashboard/d9-video/udgiv.sh"
  if [ -f "$klip" ]; then bash "$klip"; fi
  # "Udvikling" i box scoren: sidens egen kopi (udvikling.js) gælder, også når build_site.py har bagt en ældre ind.
  python3 saet-udvikling.py
  # "Sidst opdateret" under titlen sættes til nu, hver gang der er noget at udgive (Jacob 29. nov. 2026: "Det skal altid med").
  if [ -n "$(git status --porcelain)" ]; then python3 saet-tid.py; fi
  git add -A
  if git diff --cached --quiet; then
    # Intet nyt at committe, men ligger der commits, som aldrig kom op (fx efter et afvist push), sendes de nu.
    if [ -n "$(git rev-list '@{u}..HEAD' 2>/dev/null)" ]; then git push; echo "Udgivet: https://jacquesbie.github.io/d9-streetball/"; else echo "Ingen ændringer at udgive."; fi
    exit 0
  fi
  # Medforfatter-linjen kommer fra D9_COAUTHOR, så den passer til den session, der udgiver (fx "Claude Fable 5.2 <noreply@anthropic.com>").
  git commit -m "Opdatér stats ($(date +%Y-%m-%d))" -m "Co-Authored-By: ${D9_COAUTHOR:-Claude <noreply@anthropic.com>}"
  git push
  echo "Udgivet: https://jacquesbie.github.io/d9-streetball/"
}

main "$@"
