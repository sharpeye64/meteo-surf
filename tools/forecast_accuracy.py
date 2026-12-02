"""Audit hors ligne d'un instantané Git de history. Voir docs/forecast-accuracy-audit.md."""

import argparse
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from hashlib import sha256
import json
import math
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

UTC = timezone.utc
HOUR = timedelta(hours=1)
LEADS = (3, 6, 12, 24, 48, 72, 96)
CORE = ("mfwam", "ewam", "ecmwf", "gfs")
V2_SERIES = (*CORE, "marc", "base", "mix_raw")
DATASETS = ("runs", "coast_runs", "buoy_runs")
MIN_PAIRS, MIN_DAYS = 12, 3  # Seuils descriptifs, sans hypothèse d'indépendance.


def instant(value, *, legacy=False):
    """Un instant UTC. Les heures de Paris ambiguës ou inexistantes sont rejetées."""
    dt = datetime.fromisoformat(value)
    if dt.tzinfo is not None:
        return dt.astimezone(UTC)
    if not legacy:
        raise ValueError("décalage requis")
    paris = ZoneInfo("Europe/Paris")
    instants = {dt.replace(tzinfo=paris, fold=fold).astimezone(UTC) for fold in (0, 1)}
    valid = [t for t in instants if t.astimezone(paris).replace(tzinfo=None) == dt]
    if len(valid) != 1:
        raise ValueError("heure de Paris ambiguë ou inexistante")
    return valid[0]


def optional_instant(value):
    try:
        return instant(value)
    except (TypeError, ValueError):
        return None


def eligible_legacy(t0, valid):
    """Une série v1 peut représenter un axe civil ou un axe à décalage fixe."""
    paris = ZoneInfo("Europe/Paris")
    local0, local1 = t0.astimezone(paris), valid.astimezone(paris)
    if local0.utcoffset() != local1.utcoffset():
        return False
    try:
        return all(instant(t.replace(tzinfo=None).isoformat(), legacy=True) == physical
                   for t, physical in ((local0, t0), (local1, valid)))
    except ValueError:
        return False


def at(series, index):
    return series[index] if isinstance(series, list) and 0 <= index < len(series) else None


def number(value):
    return type(value) in (int, float) and math.isfinite(value)


def height(value):
    return number(value) and value >= 0


def digest(line):
    return sha256(line.encode("utf-8")).hexdigest()


def git(root, *args):
    return subprocess.check_output(["git", "-C", str(root), *args], encoding="utf-8").strip()


def appearances(root, datasets=DATASETS):
    """Première apparition de chaque ligne exacte sur la chaîne de publication Git."""
    command = ["git", "-C", str(root), "log", "HEAD", "--first-parent", "--reverse",
               "--no-ext-diff", "--no-textconv", "--no-renames", "--format=@forecast-audit %ct",
               "-p", "--", *datasets]
    found = {}
    date, dataset = None, None
    with subprocess.Popen(command, stdout=subprocess.PIPE, encoding="utf-8") as process:
        for line in process.stdout:
            if line.startswith("@forecast-audit "):
                date = datetime.fromtimestamp(int(line.split()[1]), UTC)
                dataset = None
            elif line.startswith("+++ b/"):
                dataset = line[6:].split("/", 1)[0]
            elif line.startswith("+{") and dataset in DATASETS:
                found.setdefault((dataset, digest(line[1:].rstrip("\r\n"))), date)
        if process.wait():
            raise RuntimeError("lecture de l’historique Git impossible")
    return found


@dataclass(frozen=True)
class Run:
    row: dict
    issued: datetime
    axis: datetime
    archived: datetime


def read_runs(root, dataset, first_seen, cutoff):
    legacy = dataset != "buoy_runs"
    counts = Counter()
    unique = {}
    for path in sorted((root / dataset).glob("*.jsonl")):
        for line in path.read_text(encoding="utf-8").splitlines():
            counts["lines"] += 1
            try:
                row = json.loads(line)
                issued = instant(row["issued"], legacy=legacy)
                axis = instant(row["t0"], legacy=legacy)
                content = row["models"] if dataset == "runs" else row["b"]
                if not isinstance(content, dict) or any(t.minute or t.second or t.microsecond for t in (issued, axis)):
                    raise ValueError("schéma ou axe horaire")
                if dataset != "runs" and not all(isinstance(point, dict) for point in content.values()):
                    raise ValueError("point de prévision invalide")
                if not legacy:
                    generated = instant(row["generated"])
                    if (row["v"] != 2 or row["step_h"] != 1 or type(row["n"]) is not int
                            or row["n"] <= 0 or generated < issued):
                        raise ValueError("schéma v2")
            except (ValueError, KeyError, TypeError):
                counts["invalid_line"] += 1
                continue
            signature = digest(line)
            if issued in unique:
                counts["duplicate_issue"] += 1
                counts["duplicate_different"] += unique[issued][1] != signature
                continue
            archived = first_seen.get((dataset, signature))
            if archived is None or archived < issued or archived > cutoff:
                counts["unproven_archive_time"] += 1
                unique[issued] = (None, signature)
                continue
            if not legacy and generated > archived:
                counts["generated_after_archive"] += 1
                unique[issued] = (None, signature)
                continue
            unique[issued] = (Run(row, issued, axis, archived), signature)
    runs = [r for r, _ in sorted(unique.values(), key=lambda item: (
        item[0] is None, item[0].issued if item[0] else cutoff
    )) if r is not None]
    counts["usable_runs"] = len(runs)
    return runs, dict(counts)


def read_observations(root, cutoff):
    observations = defaultdict(dict)
    counts = Counter()
    for folder in ("obs", "coast_obs"):
        for path in sorted((root / folder).glob("*.json")):
            content = json.loads(path.read_text(encoding="utf-8"))
            blocks = {"gascogne": content} if folder == "obs" else content
            for station, rows in blocks.items():
                for key, row in rows.items():
                    try:
                        valid = instant(key, legacy=True)
                        if valid.minute or valid.second or valid.microsecond or valid > cutoff:
                            raise ValueError("mesure hors grille")
                    except (ValueError, TypeError):
                        counts["invalid_observation_time"] += 1
                        continue
                    if valid in observations[station]:
                        counts["duplicate_observation_key"] += 1
                        if observations[station][valid] != row:
                            counts["conflicting_observation_key"] += 1
                            # Une clé physique contradictoire n'est jamais utilisée.
                            observations[station][valid] = None
                    else:
                        observations[station][valid] = row
    return observations, dict(counts)


def observation_inventory(obs, cutoff):
    result = {}
    for station, samples in sorted(obs.items()):
        good = {t: row for t, row in samples.items() if isinstance(row, dict)}
        times = sorted(t for t, r in good.items() if height(r.get("hs")))
        if not times:
            continue
        span = int((times[-1] - times[0]) / HOUR) + 1
        result[station] = {
            "first": times[0].isoformat(), "last": times[-1].isoformat(),
            "hours_in_span": span, "gaps_in_span": span - len(times),
            "last_age_h": round((cutoff - times[-1]) / HOUR, 2),
            "variables": {key: sum(number(row.get(key)) for row in good.values())
                          for key in ("hs", "tp", "dir", "hmax", "sst")},
            "invalid_hs": len(samples) - len(times), "zero_hs": sum(good[t]["hs"] == 0 for t in times),
            "max_hs": max(good[t]["hs"] for t in times),
            "hmax_below_hs": sum(height(good[t].get("hmax")) and good[t]["hmax"] < good[t]["hs"] for t in times),
        }
    return result


def spatial_inventory(runs):
    locations = defaultdict(set)
    distances = defaultdict(set)
    for run in runs:
        for station, point in run.row["b"].items():
            lat, lon = point.get("lat"), point.get("lon")
            if number(lat) and number(lon) and abs(lat) <= 90 and abs(lon) <= 180:
                locations[station].add((lat, lon))
            else:
                locations[station].add((None, None))
            km = (point.get("marc") or {}).get("km")
            if number(km):
                distances[station].add(km)
    return {
        station: {"points": sorted(points, key=str), "marc_km": sorted(distances[station]),
                  "eligible": len(points) == 1 and (None, None) not in points}
        for station, points in sorted(locations.items())
    }


def marc_valid(point):
    marc = point.get("marc") or {}
    cell, reported = marc.get("cell"), marc.get("km")
    if not (isinstance(cell, list) and len(cell) == 2 and all(number(x) for x in cell)
            and abs(cell[0]) <= 90 and abs(cell[1]) <= 180 and number(reported)
            and number(point.get("lat")) and number(point.get("lon"))):
        return False
    lat, lon, mlat, mlon = map(math.radians, (point["lat"], point["lon"], *cell))
    a = math.sin((mlat - lat) / 2) ** 2 + math.cos(lat) * math.cos(mlat) * math.sin((mlon - lon) / 2) ** 2
    actual = 2 * 6371 * math.asin(math.sqrt(min(1, a)))
    # La distance stockée est à 0,1 km et utilise une approximation locale.
    return 0 <= reported <= 6 and actual <= 6.05 and abs(actual - reported) <= 0.06


def source_inventory(runs):
    result = {}
    for name in (*CORE, "base", "marc"):
        counts = Counter()
        cycles = set()
        ages = []
        for run in runs:
            source = run.row.get("sources", {}).get(name) or {}
            if not source:
                continue
            counts["present"] += 1
            counts["origin_" + (source.get("from") or "unknown")] += 1
            if source.get("run"):
                counts["inferred_cycle"] += 1
                cycles.add(source["run"])
            collected = optional_instant(source.get("fetched"))
            if collected is not None:
                ages.append((run.archived - collected) / HOUR)
                counts["collected_after_archive"] += collected > run.archived
            else:
                counts["missing_or_invalid_collection_time"] += 1
        result[name] = {**counts, "distinct_inferred_cycles": len(cycles),
                        "collection_age_at_archive_h": [round(min(ages), 2), round(max(ages), 2)] if ages else []}
    return result


def v2_values(row, point, index, archived):
    """Vérifie la provenance temporelle des ingrédients réellement utilisés."""
    marc = point.get("marc") or {}
    series = {**point.get("models", {}), "base": point.get("base"), "marc": marc.get("hs")}
    values = {}
    for key in (*CORE, "base", "marc"):
        value = at(series.get(key), index)
        if height(value) and (key != "marc" or marc_valid(point)):
            fetched = optional_instant((row.get("sources", {}).get(key) or {}).get("fetched"))
            if fetched is not None and fetched <= archived:
                values[key] = value
    weights = row.get("weights", {})
    weighted = {k: w for k, w in weights.items() if at(series.get(k), index) is not None}
    expected = values.get("base") if not weighted else None
    if weighted and weighted.keys() <= values.keys() and all(number(w) and w > 0 for w in weighted.values()):
        expected = math.fsum(values[k] * w for k, w in weighted.items()) / math.fsum(weighted.values())
    raw = at(point.get("mix_raw"), index)
    if expected is not None and height(raw) and abs(expected - raw) <= 0.010001:
        values["mix_raw"] = raw
    return values


def corrected_value(row, point, index, raw, archived, valid):
    """Corrigé actif, paire même point et cible strictement postérieure à la mesure utilisée."""
    correction = row.get("correction") or {}
    factor = at(correction.get("factors"), index)
    if not number(factor) or factor <= 0:
        return "missing_factor", None
    if factor == 1:
        return "inactive", None
    measured = optional_instant(correction.get("t_obs"))
    if measured is None:
        return "missing_input_time", None
    # t_obs a été désambiguïsé par le producteur avant stockage. L'heure
    # répétée de Paris reste incertaine puisque sa chaîne source était naïve.
    wall = measured.astimezone(ZoneInfo("Europe/Paris")).replace(tzinfo=None)
    try:
        instant(wall.isoformat(), legacy=True)
    except ValueError:
        return "ambiguous_input_time", None
    if measured >= valid or measured + HOUR > archived:
        return "input_not_proven_past", None
    final = at(point.get("mix"), index)
    if raw is None or not height(final):
        return "missing_values", None
    # Hs brut et final sont arrondis indépendamment au cm ; le facteur à 6 décimales.
    if abs(raw * factor - final) > 0.005 * (1 + factor) + 0.00005:
        return "inconsistent_value", None
    return "active", final


class Sample:
    def __init__(self):
        self.forecast = 0
        self.errors = []
        self.targets = set()
        self.dates = set()

    def add(self, value, hs, valid):
        self.forecast += 1
        if hs is not None:
            self.errors.append(value - hs)
            self.targets.add(valid)
            self.dates.add(valid.date())

    def report(self, eligible):
        n = len(self.errors)
        metrics = None
        if n >= MIN_PAIRS and len(self.dates) >= MIN_DAYS:
            e = self.errors
            metrics = {"mae_m": round(math.fsum(map(abs, e)) / n, 4),
                       "rmse_m": round(math.sqrt(math.fsum(x * x for x in e) / n), 4),
                       "bias_m": round(math.fsum(e) / n, 4)}
        return {"forecast": self.forecast, "n": n, "distinct_targets": len(self.targets),
                "utc_dates": len(self.dates), "coverage": round(n / eligible, 4) if eligible else None,
                "metrics": metrics}


def audit_dataset(dataset, runs, observations, spatial, cutoff, *, window=None, persistence=None, block_origin=None):
    counters = Counter()
    groups = {}
    field_presence = defaultdict(Counter)
    paired_blocks = defaultdict(lambda: defaultdict(dict))
    keys = CORE if dataset == "runs" else ("base",) if dataset == "coast_runs" else V2_SERIES
    if persistence is not None:
        keys += ("persistence",)
    for run in runs:
        row = run.row
        stations = {"gascogne": {"models": row["models"]}} if dataset == "runs" else row["b"]
        for lead in LEADS:
            valid = run.issued + lead * HOUR
            if window is not None and not window[0] <= valid < window[1]:
                continue
            index = (valid - run.axis) // HOUR
            if valid > cutoff:
                counters["target_after_cutoff"] += 1
                continue
            if valid + HOUR > cutoff:
                counters["target_observation_window_open"] += 1
                continue
            if valid <= run.archived:
                counters["target_not_after_archive"] += 1
                continue
            if dataset != "buoy_runs" and not eligible_legacy(run.axis, valid):
                counters["legacy_dst_crossing_or_ambiguous"] += 1
                continue
            for station, point in stations.items():
                if dataset == "buoy_runs" and not spatial[station]["eligible"]:
                    counters["unstable_point"] += 1
                    continue
                eligible, observed, joint = groups.setdefault((station, lead), [0, 0, defaultdict(dict)])
                obs = observations.get(station, {}).get(valid)
                obs = obs if isinstance(obs, dict) else {}
                hs = obs["hs"] if height(obs.get("hs")) else None
                groups[(station, lead)][:2] = [eligible + 1, observed + (hs is not None)]
                if dataset == "coast_runs":
                    for field in ("tp", "dir"):
                        field_presence[(station, lead)][field] += (
                            number(at(point.get(field), index)) and number(obs.get(field)))
                if dataset == "buoy_runs":
                    values = v2_values(row, point, index, run.archived) if 0 <= index < row["n"] else {}
                else:
                    series = point["models"] if dataset == "runs" else {"base": point.get("hs")}
                    values = {k: v for k in keys if height(v := at(series.get(k), index))}
                if persistence is not None:
                    prior = persistence.get(run.issued, {}).get(station)
                    if prior is not None:
                        values["persistence"] = prior

                def add(cohort, names):
                    if all(name in values for name in names):
                        bucket = joint[cohort]
                        for name in names:
                            if name not in bucket:
                                bucket[name] = Sample()
                            bucket[name].add(values[name], hs, valid)
                        if (block_origin is not None and hs is not None and len(names) == 2
                                and ((lead == 6 and cohort == "active_correction") or (
                                    lead == 24 and (cohort.startswith("raw_vs_") or cohort == "base_vs_persistence")))):
                            block = (valid - block_origin) // timedelta(days=3)
                            total = paired_blocks[(station, lead)][cohort].setdefault(block, [0, 0.0])
                            total[0] += 1
                            total[1] += abs(values[names[1]] - hs) - abs(values[names[0]] - hs)

                for key in keys:
                    add("available", (key,))
                if dataset == "runs":
                    add("common_core", CORE)
                if dataset == "buoy_runs":
                    add("common_core", (*CORE, "mix_raw"))
                    for key in (*CORE, "base", "marc"):
                        add("raw_vs_" + key, ("mix_raw", key))
                    if persistence is not None:
                        add("raw_vs_persistence", ("mix_raw", "persistence"))
                        add("base_vs_persistence", ("base", "persistence"))
                    status, adjusted = corrected_value(row, point, index, values.get("mix_raw"), run.archived, valid)
                    counters["correction_" + status] += 1
                    if adjusted is not None:
                        values["mix"] = adjusted
                        add("active_correction", ("mix_raw", "mix"))
    result = []
    for (station, lead), (eligible, observed, joint) in sorted(groups.items()):
        available = joint.setdefault("available", {})
        for name in keys:
            available.setdefault(name, Sample())
        entry = {"station": station, "lead_h": lead, "eligible": eligible, "observed": observed,
                 "observation_coverage": round(observed / eligible, 4),
                 "cohorts": {k: {m: s.report(eligible) for m, s in sorted(samples.items())}
                             for k, samples in sorted(joint.items())}}
        if dataset == "coast_runs":
            entry["coincident_fields_not_scored"] = dict(field_presence[(station, lead)])
        if block_origin is not None:
            entry["paired_blocks_72h"] = {
                cohort: [{"block": b, "n": values[0], "sum_absolute_error_delta_m": round(values[1], 6)}
                         for b, values in sorted(blocks.items())]
                for cohort, blocks in sorted(paired_blocks[(station, lead)].items())}
        result.append(entry)
    return result, dict(counters)


def snapshot(root):
    if git(root, "rev-parse", "--show-prefix") or git(root, "status", "--porcelain", "--untracked-files=no"):
        raise ValueError("utiliser un worktree d’archives propre, à sa racine")
    if git(root, "rev-parse", "--is-shallow-repository") == "true":
        raise ValueError("historique Git complet requis pour la première apparition")
    sha, stamp = git(root, "show", "-s", "--format=%H %cI", "HEAD").split()
    return sha, instant(stamp)


def input_hashes(root, folders):
    files = [p for folder in folders for p in (root / folder).glob("*.json*")]
    relative = sorted(p.relative_to(root).as_posix() for p in files)
    return {p: sha256(subprocess.check_output(
        ["git", "-C", str(root), "cat-file", "blob", f"HEAD:{p}"])).hexdigest() for p in relative}


def analyse(root):
    sha, cutoff = snapshot(root)
    first_seen = appearances(root)
    observations, issues = read_observations(root, cutoff)
    if not observations or not first_seen:
        raise ValueError("aucune archive exploitable dans ce worktree")
    output = {"snapshot": sha, "cutoff_utc": cutoff.isoformat(),
              "input_sha256": input_hashes(root, (*DATASETS, "obs", "coast_obs")),
              "leads_h": LEADS, "threshold": {"pairs": MIN_PAIRS, "utc_dates": MIN_DAYS},
              "observation_issues": issues, "observations": observation_inventory(observations, cutoff), "datasets": {}}
    for dataset in DATASETS:
        runs, inventory = read_runs(root, dataset, first_seen, cutoff)
        spatial = spatial_inventory(runs) if dataset == "buoy_runs" else {}
        if runs:
            inventory.update(first=runs[0].issued.isoformat(), last=runs[-1].issued.isoformat())
            inventory["archive_delay_min"] = [
                round(f((r.archived - r.issued).total_seconds() / 60 for r in runs), 2) for f in (min, max)]
        if dataset == "coast_runs":
            inventory["series_present"] = {
                var: sum(any(number(v) for v in (point.get(var) or []))
                         for r in runs for point in r.row["b"].values()) for var in ("hs", "tp", "dir")}
        if dataset == "buoy_runs" and runs:
            inventory["missing_3h_slots_in_span"] = int((runs[-1].issued - runs[0].issued) / (3 * HOUR)) + 1 - len(runs)
            inventory["engine_versions"] = dict(sorted(Counter(
                (r.row.get("engine") or {}).get("melange") or "unknown" for r in runs).items()))
            inventory["marc_available_points"] = sum(marc_valid(point) for r in runs for point in r.row["b"].values())
            inventory["marc_invalid_points"] = sum(
                bool(point.get("marc")) and (not spatial[station]["eligible"] or not marc_valid(point))
                for r in runs for station, point in r.row["b"].items()
            )
            inventory["correction_inputs_by_issue"] = dict(sorted(Counter(
                (r.row.get("correction") or {}).get("status") or "unknown" for r in runs).items()))
            inventory["sources"] = source_inventory(runs)
            output["spatial_v2"] = spatial
        scores, exclusions = audit_dataset(dataset, runs, observations, spatial, cutoff)
        output["datasets"][dataset] = {"inventory": inventory, "exclusions": exclusions, "scores_hs": scores}
    return output


def summary(report):
    """Extrait versionné ; le JSON complet fournit tous les points et horizons."""
    datasets = {}
    for name, dataset in report["datasets"].items():
        selected = []
        for row in dataset["scores_hs"]:
            station, lead = row["station"], row["lead_h"]
            if ((name == "runs" and lead in (24, 48, 72, 96))
                    or (name == "coast_runs" and station in ("03302", "06402", "6200024", "leixoes") and lead == 24)
                    or (name == "buoy_runs" and ((station in ("gascogne", "06402", "6200024", "leixoes") and lead == 24)
                                                or (station in ("gascogne", "03302", "06402", "6200024", "leixoes") and lead == 6)
                                                or (station == "gascogne" and lead in (12, 72, 96))))):
                cohorts = {k: v for k, v in row["cohorts"].items() if k in (
                    "available", "common_core", "active_correction", "raw_vs_base", "raw_vs_marc")}
                selected.append({**row, "cohorts": cohorts})
        datasets[name] = {**dataset, "scores_hs": selected}
    return {**report, "datasets": datasets}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="worktree Git de la branche history au commit choisi")
    parser.add_argument("--output", type=Path, help="JSON complet (par défaut sur stdout)")
    parser.add_argument("--summary", type=Path, help="extrait compact complémentaire")
    args = parser.parse_args()
    root = args.archive.resolve()
    outputs = [p.resolve() for p in (args.output, args.summary) if p]
    if any(p.is_relative_to(root) for p in outputs) or len(set(outputs)) != len(outputs):
        parser.error("choisir des sorties distinctes hors du worktree d’archives")
    report = analyse(root)
    content = json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    if args.output:
        args.output.write_text(content, encoding="utf-8")
    else:
        print(content, end="")
    if args.summary:
        args.summary.write_text(json.dumps(summary(report), ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n",
                                encoding="utf-8")


if __name__ == "__main__":
    main()
