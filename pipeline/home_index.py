"""Export cartographique v1, dérivé des octets de la prévision finale (PR #21)."""

import hashlib
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

VERSION = 1
COLUMNS = ["H", "T", "D", "v", "wd"]
CATALOG = ("name", "region", "commune", "lat", "lon", "mlat", "mlon", "ori")


def _instant(value):
    instant = datetime.fromisoformat(value)
    if instant.utcoffset() is None:
        raise ValueError(f"Heure sans décalage : {value}")
    return instant.astimezone(timezone.utc)


def _series(record, key, index):
    series = record.get(key) or []
    value = series[index] if index < len(series) else None
    if value is not None and (type(value) not in (int, float) or not math.isfinite(value)):
        raise ValueError(f"Valeur invalide pour {key}")
    return value


def _buoy(station):
    if station.get("latest"):
        _instant(station["latest"]["time"])
    return {key: value for key, value in station.items() if key not in ("obs", "model")}


def compact(forecast_bytes, catalog):
    payload = json.loads(forecast_bytes)
    meta = payload["meta"]
    _instant(meta["generated"])
    if meta.get("forecast_fetched"):
        _instant(meta["forecast_fetched"])
    if meta["time"]["version"] != 2:
        raise ValueError("Contrat horaire invalide")
    expected = {spot["name"] for spot in catalog}
    spots = {spot["name"]: spot for spot in payload["spots"]}
    if len(expected) != len(catalog) or len(spots) != len(payload["spots"]) or set(spots) != expected:
        raise ValueError("Spots différents du catalogue")
    times, time_ids, rows_by_spot = [], {}, []
    for spot in catalog:
        name = spot["name"]
        marine, wind = spots[name]["marine"], spots[name]["wind"]
        time = tuple(marine["time"])
        instants = [_instant(value) for value in time]
        if not time or instants != [_instant(value) for value in wind["time"]] or any(
            before >= after for before, after in zip(instants, instants[1:])
        ):
            raise ValueError(f"Axes houle/vent incohérents : {name}")
        if time not in time_ids:
            time_ids[time] = len(times)
            times.append(list(time))
        rows = []
        for i in range(len(time)):
            height = _series(marine, "wave_height", i)
            swell = _series(marine, "swell_wave_height", i)
            period = _series(marine, "swell_wave_period", i)
            direction = _series(marine, "swell_wave_direction", i)
            dominant = swell is not None and bool(height) and swell >= .4 * height and period is not None
            rows.append([
                height,
                period if dominant else _series(marine, "wave_period", i),
                direction if dominant and direction is not None else _series(marine, "wave_direction", i),
                _series(wind, "wind_speed_10m", i),
                _series(wind, "wind_direction_10m", i),
            ])
        rows_by_spot.append({"time": time_ids[time], "rows": rows})
    return {
        "version": VERSION,
        "generation": hashlib.sha256(forecast_bytes).hexdigest(),
        "columns": COLUMNS,
        "catalog": [[spot.get(key) for key in CATALOG] for spot in catalog],
        "meta": {key: meta.get(key) for key in ("generated", "forecast_fetched", "errors", "time")},
        "times": times,
        "spots": rows_by_spot,
        "coast": [_buoy(station) for station in payload.get("coast") or []],
        "offshore": [_buoy(station) for station in payload.get("offshore") or []],
        "gascogne": _buoy(payload["gascogne"]) if payload.get("gascogne") else None,
    }


def export(forecast_path, catalog):
    index = forecast_path.with_name("home-index.json")
    data = compact(forecast_path.read_bytes(), catalog)
    index.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")


if __name__ == "__main__":
    catalog = json.loads(Path(__file__).with_name("spots.json").read_text(encoding="utf-8"))
    export(Path(sys.argv[1]), catalog)
