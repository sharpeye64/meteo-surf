#!/usr/bin/env bash
# Depuis le checkout du code, prépare le registre puis y ajoute les paquets nouveaux.
set -euo pipefail
shopt -s nullglob
runtime="${1:?répertoire de travail requis}"
operation="${2:?opération prepare ou store requise}"
registry="$runtime/forecast-registry"
ref=refs/heads/scientific-audit-results
if [[ "$operation" == prepare ]]; then
  if git ls-remote --exit-code origin "$ref" >/dev/null; then
    git fetch --no-tags --depth=1 origin "$ref"
    git worktree add --quiet --detach "$registry" FETCH_HEAD
  else
    status=$?
    [[ "$status" -eq 2 ]] || exit "$status"
    git worktree add --quiet --detach "$registry" HEAD
    git -C "$registry" switch --orphan forecast-registry-init
    printf '# Observatoire Houlalah\n\nRapports immuables par version de protocole et période.\n' > "$registry/README.md"
    git -C "$registry" add -- README.md
  fi
  exit 0
fi
[[ "$operation" == store && -f "$registry/.git" ]]
added=()
for package in "$runtime"/forecast-results/v1/*; do
  record="${package##*/}"
  [[ "$record" =~ ^(week-[0-9]{4}-[0-9]{2}-[0-9]{2}|j30|j60|j90)$ ]]
  destination="$registry/v1/$record"
  if [[ -e "$destination" ]]; then
    echo "Période déjà enregistrée : $record" | tee -a "${GITHUB_STEP_SUMMARY:?}"
    continue
  fi
  mkdir -p "$destination"
  cp "$package/manifest.json" "$package/scores.json.gz" "$destination/"
  git -C "$registry" add -- "v1/$record"
  added+=("$record")
done
[[ ${#added[@]} -gt 0 ]] || exit 0
git -C "$registry" -c user.name='github-actions[bot]' \
  -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "Audit scientifique v1 : ${added[*]}"
git -C "$registry" push origin "HEAD:$ref"
printf 'Rapports enregistrés : %s\n' "${added[*]}" >> "${GITHUB_STEP_SUMMARY:?}"
