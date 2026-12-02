#!/usr/bin/env bash
# Depuis le checkout du code, ne pousse qu'un nouveau rapport sur le registre.
set -euo pipefail
shopt -s nullglob
runtime="${1:?répertoire de travail requis}"
packages=("$runtime"/forecast-results/v1/*)
[[ ${#packages[@]} -eq 1 ]]
package="${packages[0]}"
record="${package##*/}"
[[ "$record" =~ ^(week-[0-9]{4}-[0-9]{2}-[0-9]{2}|j30|j60|j90)$ ]]
registry="$runtime/forecast-registry"
ref=refs/heads/scientific-audit-results
if git ls-remote --exit-code origin "$ref" >/dev/null; then
  # Une profondeur de 1 suffit pour créer un descendant à partir de la pointe.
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
destination="$registry/v1/$record"
if [[ -e "$destination" ]]; then
  echo "Période déjà enregistrée : $record" | tee -a "${GITHUB_STEP_SUMMARY:?}"
  exit 0
fi
mkdir -p "$destination"
cp "$package/manifest.json" "$package/scores.json.gz" "$destination/"
git -C "$registry" add -- "v1/$record"
git -C "$registry" -c user.name='github-actions[bot]' \
  -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "Audit scientifique v1 : $record"
git -C "$registry" push origin "HEAD:$ref"
cat "$package/manifest.json" >> "${GITHUB_STEP_SUMMARY:?}"
