"""Fixture de navigateur déterministe. Données simulées, interdites en aperçu."""
import hashlib
import json
import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from pipeline import config, home_index


def build(out):
    spot_catalog = json.loads(config.SPOTS_FILE.read_text(encoding="utf-8"))
    start = datetime(2026, 12, 2, 11, tzinfo=timezone.utc)
    sample = random.Random(420021)
    length = 168
    wave_models = {"mfwam": "MFWAM", "ecmwf": "ECMWF", "gfs": "GFS", "ewam": "EWAM"}
    wind_models = {"arome": "AROME", "icon": "ICON", "gfs": "GFS", "ecmwf": "ECMWF"}

    def series(low, high):
        return [round(sample.uniform(low, high), 2) for _ in range(length)]

    def variables(prefix, low, high):
        return {f"{prefix}_height": series(low, high), f"{prefix}_period": series(6, 14),
                f"{prefix}_direction": series(180, 320)}

    data = []
    for spot in spot_catalog:
        region = spot["region"]
        zone = "Europe/Lisbon" if region.startswith("Portugal") else "Europe/Madrid" if region in ("Galice", "Espagne Nord") else "Europe/Paris"
        axis = [(start + timedelta(hours=i)).astimezone(ZoneInfo(zone)).isoformat(timespec="minutes") for i in range(length)]
        marine = {"time": axis, **variables("wave", 1, 3), **variables("swell_wave", .4, 2),
                  **variables("wind_wave", .1, 1), **variables("secondary_swell_wave", .1, 1),
                  "sea_surface_temperature": series(13, 17), "sea_level_height_msl": series(-1, 2)}
        wind = {"time": axis, "wind_speed_10m": series(0, 40), "wind_direction_10m": series(0, 360),
                "wind_gusts_10m": series(30, 60)}
        data.append({"name": spot["name"], "marine": marine, "wind": wind, "daily": {}, "tide": None,
                     "wave_models": {key: series(1, 4) for key in wave_models},
                     "wind_models": {key: series(0, 50) for key in wind_models}})
    payload = {
        "_test": True,
        "meta": {"generated": "2026-12-02T12:05+01:00", "forecast_fetched": "2026-12-02T11:57+01:00",
                 "time": {"version": 2}, "errors": {},
                 "wave_models": [{"key": k, "label": v} for k, v in wave_models.items()],
                 "wind_models": [{"key": k, "label": v} for k, v in wind_models.items()]},
        "spots": data,
        "coast": [{"id": "06402", "name": "Anglet", "lat": 43.53, "lon": -1.61,
                   "latest": {"time": "2026-12-02T11:30+01:00", "hs": 1.8, "tp": 10.7, "dir": 296}}],
        "offshore": [],
    }
    out.mkdir(parents=True, exist_ok=True)
    forecast = out / "forecast.json"
    forecast.write_bytes(json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode())
    home_index.export(forecast, spot_catalog)
    (out / "cavaliers.html").write_text("<!doctype html><meta charset=utf-8><title>Fixture</title><h1>Les Cavaliers</h1>", encoding="utf-8")
    for file in [forecast, out / "home-index.json"]:
        print(file.name, hashlib.sha256(file.read_bytes()).hexdigest())


if __name__ == "__main__":
    build(Path(sys.argv[1]))
