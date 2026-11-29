#!/usr/bin/env bash
# Gør din Mac klar efter ændringer, Claude har lagt direkte på GitHub (29. nov. 2026: trendlinjerne i "Udvikling").
# Henter det nyeste ned i din d9-streetball-mappe uden at røre en nybygget index.html, og lægger den nye Udvikling-kode
# ind i dashboardets egen kopi, så build_site.py også bygger med den. Udgiver ikke noget. Kan køres flere gange.
#   curl -fsSL https://raw.githubusercontent.com/jacquesbie/d9-streetball/main/hent.sh | bash
# Alt ligger i main(), så bash har læst hele scriptet, før noget køres.

main() {
  local slug="jacquesbie/d9-streetball" maerke="className: 'd9-udv'"
  ok() { printf '   \033[32m✓\033[0m %s\n' "$*"; }
  step() { printf '\n\033[1m%s\033[0m\n' "$*"; }
  stop() { printf '\n\033[31mStop:\033[0m %s\n\nKopiér alt herover og send det til Claude.\n' "$*"; exit 1; }
  command -v git >/dev/null || stop "git findes ikke på din Mac."

  step "1/3  Finder din d9-streetball-mappe (det kan tage lidt tid)"
  local dir="" d url
  while IFS= read -r d; do
    d=${d%/.git}
    case "$d" in */d9-highlights) continue ;; esac
    url=$(git -C "$d" remote get-url origin 2>/dev/null) || continue
    case "$url" in *"$slug"*) ;; *) continue ;; esac
    [ -f "$d/deploy.sh" ] || continue
    dir=$d
    [ "$(git -C "$d" rev-parse --abbrev-ref HEAD 2>/dev/null)" = main ] && break
  done < <(find "$HOME" -maxdepth 5 \( -name Library -o -name .Trash -o -name node_modules \) -prune \
             -o -type d -name .git -print -prune 2>/dev/null)
  [ -n "$dir" ] || stop "Fandt ingen d9-streetball-mappe med git under $HOME."
  cd "$dir" || stop "Kunne ikke åbne $dir."
  [ "$(git rev-parse --abbrev-ref HEAD)" = main ] || stop "$dir står ikke på grenen main."
  ok "$dir"

  step "2/3  Henter det nyeste fra GitHub"
  git fetch -q origin main || stop "Kunne ikke hente fra GitHub (er der net?)."
  if git merge-base --is-ancestor FETCH_HEAD HEAD; then
    ok "Mappen havde allerede det nyeste."
  else
    # En nybygget index.html lægges til side og sættes tilbage bagefter; deploy.sh sætter selv udvikling.js ind i den.
    local ny=""
    if ! git diff --quiet HEAD -- index.html; then ny=$(mktemp); cp index.html "$ny"; git checkout -q HEAD -- index.html; fi
    if ! git merge -q --no-edit --autostash -X ours FETCH_HEAD >/dev/null 2>&1; then
      git merge --abort >/dev/null 2>&1
      [ -n "$ny" ] && cp "$ny" index.html
      stop "Ændringerne kunne ikke flettes ind. Intet er ændret."
    fi
    if [ -n "$ny" ]; then cp "$ny" index.html; rm -f "$ny"; ok "Hentet. Din nybyggede index.html er beholdt."; else ok "Hentet."; fi
  fi
  [ -f udvikling.js ] || stop "udvikling.js mangler i $dir efter hentningen."

  step "3/3  Opdaterer dashboardets kopi af Udvikling-koden"
  local dash="$HOME/HoopStatsLocal/dashboard" fundet=() f
  if [ -d "$dash" ]; then
    while IFS= read -r f; do fundet+=("$f"); done < <(grep -rlF --include='*.js' "$maerke" "$dash" 2>/dev/null)
  fi
  if [ "${#fundet[@]}" -ne 1 ]; then
    ok "Sprunget over: fandt ${#fundet[@]} filer med Udvikling-koden i $dash (ventede 1)."
    echo "     Det gør ikke noget for hjemmesiden: ./deploy.sh sætter den rigtige kode ind. Sig det til Claude, hvis du også vil have det lokalt."
  elif cmp -s udvikling.js "${fundet[0]}"; then
    ok "${fundet[0]} var allerede den nye."
  else
    cp "${fundet[0]}" "${fundet[0]}.foer-trend.bak" && cp udvikling.js "${fundet[0]}" || stop "Kunne ikke skrive ${fundet[0]}."
    ok "${fundet[0]} er opdateret (den gamle ligger ved siden af som .foer-trend.bak)."
  fi

  printf '\n\033[1mFærdig.\033[0m Byg og udgiv som du plejer: build_site.py og derefter ./deploy.sh.\n'
}

main "$@"
