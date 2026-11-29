#!/usr/bin/env bash
set -euo pipefail

export METEO_OUT_DIR=_preview
python -m pip install -r requirements.txt
mkdir -p "$METEO_OUT_DIR/data"
cp -R web/. "$METEO_OUT_DIR/"
curl --fail --silent --show-error --location --retry 2 --max-time 60 \
  https://houlalah.fr/data/forecast.json \
  --output "$METEO_OUT_DIR/data/forecast.json"
python -m tools.build_preview
