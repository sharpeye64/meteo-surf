#!/usr/bin/env bash
# Teste le stockage sur un dépôt local isolé, sans réseau ni droits d'écriture.
set -euo pipefail
store="$PWD/tools/store_forecast_observatory.sh"
root=$(mktemp -d)
git init --quiet --bare "$root/server.git"
git init --quiet --initial-branch=main "$root/code"
cd "$root/code"
echo code > code.txt
git add code.txt
git -c user.name=Test -c user.email=test@example.invalid commit --quiet -m initial
git remote add origin "file://$root/server.git"
git push --quiet origin main
base=$(git rev-parse HEAD)

for n in 1 2 3; do
  record=week-2026-12-02
  if [[ $n == 3 ]]; then record=week-2026-12-09; fi
  runtime="$root/run$n"
  export GITHUB_STEP_SUMMARY="$runtime/summary.txt"
  package="$runtime/forecast-results/v1/$record"
  mkdir -p "$package"
  printf '{"pass":%s}\n' "$n" > "$package/manifest.json"
  printf test > "$package/scores.json.gz"
  bash "$store" "$runtime"
  current=$(git ls-remote origin refs/heads/scientific-audit-results | cut -f1)
  if [[ $n == 1 ]]; then first="$current"; fi
  if [[ $n == 2 ]]; then [[ "$first" == "$current" ]]; fi
  if [[ $n == 3 ]]; then [[ "$first" != "$current" ]]; fi
done

[[ "$base" == "$(git ls-remote origin refs/heads/main | cut -f1)" ]]
[[ -z "$(git ls-remote origin refs/heads/history)" ]]
git --git-dir="$root/server.git" show-ref --verify --quiet refs/heads/scientific-audit-results
[[ "$(git --git-dir="$root/server.git" rev-list --count refs/heads/scientific-audit-results)" == 2 ]]
[[ "$(git --git-dir="$root/server.git" show refs/heads/scientific-audit-results:v1/week-2026-12-02/manifest.json)" == '{"pass":1}' ]]
[[ "$(git --git-dir="$root/server.git" show refs/heads/scientific-audit-results:v1/week-2026-12-09/manifest.json)" == '{"pass":3}' ]]
echo "Création isolée, relance immuable et ajout séquentiel OK."
