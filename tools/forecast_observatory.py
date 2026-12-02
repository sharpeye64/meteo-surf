"""Paquet immuable de l'observatoire, à partir d'un instantané Git de history."""

import argparse
from bisect import bisect_right
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from functools import lru_cache
import gzip
import json
from pathlib import Path
import re
import subprocess
from zoneinfo import ZoneInfo

from tools import forecast_accuracy as audit

PROTOCOL = 1
ORIGIN = audit.instant("2026-12-02T10:00:00Z")
WEEK = timedelta(days=7)
LAG = timedelta(hours=72)
MAX_OBS_AGE = timedelta(hours=6)
BOOTSTRAP_ARCHIVE = "7e9e7184e87cb3979105a1ae3e1824c141c3a4f5"
MILESTONES = {"j30": 30, "j60": 60, "j90": 90}


class NoMatureWeek(ValueError):
    """Le protocole n'a pas encore de première semaine consolidée."""


def periods(cutoff, period, week_start=None, *, as_of=None):
    if week_start and period != "weekly":
        raise ValueError("week_start sert uniquement à rejouer une semaine")
    if period == "bootstrap":
        end = cutoff.replace(minute=0, second=0, microsecond=0)
        return "bootstrap", {"baseline": (end - WEEK, end)}
    if period in MILESTONES:
        days = MILESTONES[period]
        end = ORIGIN + timedelta(days=days)
        windows = {"cumulative": (ORIGIN, end)}
        for day in range(0, days, 30):
            windows[f"days_{day:02}_{day+30:02}"] = (
                ORIGIN + timedelta(days=day), ORIGIN + timedelta(days=day+30))
    else:
        if week_start:
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", week_start):
                raise ValueError("week_start doit être une date UTC AAAA-MM-JJ")
            start = datetime.fromisoformat(week_start).replace(hour=ORIGIN.hour, tzinfo=audit.UTC)
            if start < ORIGIN or (start - ORIGIN) % WEEK:
                raise ValueError("la date doit ouvrir une semaine du protocole")
            end = start + WEEK
        else:
            end = ORIGIN + (((as_of or cutoff) - LAG - ORIGIN) // WEEK) * WEEK
            start = end - WEEK
            if start < ORIGIN:
                raise NoMatureWeek("aucune semaine prospective consolidée disponible")
        period = f"week-{start.date().isoformat()}"
        windows = {"week": (start, end)}
    if cutoff < end + LAG:
        raise ValueError("fenêtre provisoire, attendre la consolidation et vérifier history")
    return period, windows


def snapshot_values(snapshot_time, issue, documents):
    """Dernière valeur horaire par station, connue avant l'émission nominale."""
    paris = ZoneInfo("Europe/Paris")
    candidates = []
    for hours in range(1, int(MAX_OBS_AGE / audit.HOUR) + 1):
        when = issue - hours * audit.HOUR
        if when + audit.HOUR > snapshot_time:
            continue
        key = when.astimezone(paris).strftime("%Y-%m-%dT%H:00")
        try:
            if audit.instant(key, legacy=True) == when:
                candidates.append((when, key))
        except ValueError:
            continue  # L’archive historique ne permet pas de choisir le pli.
    last = {}
    for folder, document in documents:
        for station, observations in ({"gascogne": document} if folder == "obs" else document).items():
            for when, key in candidates:
                row = observations.get(key)
                if (isinstance(row, dict) and audit.height(row.get("hs"))
                        and (station not in last or when > last[station][0])):
                    last[station] = (when, row["hs"])
                    break
    return {station: hs for station, (_, hs) in last.items()}


def known_at_issue(root, issues):
    commits = []
    for line in audit.git(root, "log", "HEAD", "--first-parent", "--format=%ct %H", "--", "obs", "coast_obs").splitlines():
        stamp, sha = line.split()
        commits.append((datetime.fromtimestamp(int(stamp), audit.UTC), sha))
    commits.reverse()
    dates = [date for date, _ in commits]
    if dates != sorted(dates):
        raise ValueError("dates Git non monotones pour les observations")

    @lru_cache(maxsize=24)
    def blob_rows(sha, folder, month):
        ref = f"{sha}:{folder}/{month}.json"
        result = subprocess.run(["git", "-C", str(root), "show", ref],
                                stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=False)
        return json.loads(result.stdout) if result.returncode == 0 else {}

    result = {}
    paris = ZoneInfo("Europe/Paris")
    for issue in issues:
        index = bisect_right(dates, issue) - 1
        if index < 0:
            continue
        stamp, sha = commits[index]
        months = sorted({t.astimezone(paris).strftime("%Y-%m") for t in (issue, issue - MAX_OBS_AGE)})
        documents = [(folder, blob_rows(sha, folder, month)) for folder in ("obs", "coast_obs") for month in months]
        result[issue] = snapshot_values(stamp, issue, documents)
    return result


def run_coverage(runs, window):
    """Nombre de créneaux théoriques à pas de 3 h et réellement archivés."""
    lo, hi = window
    step = 3 * audit.HOUR
    epoch = datetime(1970, 1, 1, tzinfo=audit.UTC)
    result = {}
    for lead in audit.LEADS:
        start, stop = lo - lead * audit.HOUR, hi - lead * audit.HOUR
        first = start + (epoch - start) % step
        planned = max(0, -(-(stop - first) // step))
        captured = sum(start <= r.issued < stop for r in runs)
        result[str(lead)] = {"expected_3h": planned, "archived": captured}
    return result


def report(root, revision, period, week_start=None, *, as_of=None):
    sha, cutoff = audit.snapshot(root)
    if period == "bootstrap" and sha != BOOTSTRAP_ARCHIVE:
        raise ValueError("le test de référence exige un instantané antérieur à J0")
    record, windows = periods(cutoff, period, week_start, as_of=as_of)
    # La partition par version empêche une agrégation silencieuse de moteurs différents.
    seen = audit.appearances(root, ("buoy_runs",))
    runs, archive_counts = audit.read_runs(root, "buoy_runs", seen, cutoff)
    obs, obs_issues = audit.read_observations(root, cutoff)
    if not runs or not obs:
        raise ValueError("pas d’archive v2 ou de mesures exploitables")
    spatial = audit.spatial_inventory(runs)
    eligible = {r.issued for r in runs if any(
        lo <= r.issued + lead * audit.HOUR < hi for lo, hi in windows.values() for lead in audit.LEADS)}
    persistence = known_at_issue(root, eligible)
    groups = {}
    for name, window in windows.items():
        lo, hi = window
        by_version = defaultdict(list)
        for run in runs:
            if any(lo <= run.issued + lead * audit.HOUR < hi for lead in audit.LEADS):
                version = (run.row.get("engine") or {}).get("melange") or "unknown"
                by_version[version].append(run)
        versions = {}
        for version, batch in sorted(by_version.items()):
            scores, exclusions = audit.audit_dataset(
                "buoy_runs", batch, obs, spatial, cutoff,
                window=window, persistence=persistence, block_origin=ORIGIN)
            versions[version] = {
                "runs": len(batch),
                "engine_code_counts": dict(sorted(Counter(
                    (r.row.get("engine") or {}).get("code") or "unknown" for r in batch).items())),
                "scores_hs": scores, "exclusions": exclusions,
            }
        groups[name] = {"start_utc": lo.isoformat(), "end_exclusive_utc": hi.isoformat(),
                        "run_coverage_by_lead": run_coverage(runs, window),
                        "observations": audit.observation_inventory(
                            {s: {t: r for t, r in series.items() if lo <= t < hi} for s, series in obs.items()}, cutoff),
                        "versions": versions}
    meta = {"protocol": PROTOCOL, "record": record, "analysis_code": revision, "history_commit": sha,
            "history_cutoff_utc": cutoff.isoformat(), "leads_h": audit.LEADS,
            "threshold": {"pairs": audit.MIN_PAIRS, "utc_dates": audit.MIN_DAYS},
            "persistence_max_age_h": MAX_OBS_AGE / audit.HOUR,
            "input_sha256": audit.input_hashes(root, ("buoy_runs", "obs", "coast_obs"))}
    return meta, {"metadata": meta, "archive_counts": archive_counts, "observation_issues": obs_issues,
                  "spatial": spatial, "windows": groups}


def write_package(destination, meta, result):
    directory = destination / f"v{PROTOCOL}" / meta["record"]
    directory.mkdir(parents=True, exist_ok=False)
    text = json.dumps(result, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")
    packed = gzip.compress(text, mtime=0)
    (directory / "scores.json.gz").write_bytes(packed)
    manifest = {**meta, "score_sha256": audit.sha256(packed).hexdigest(),
                "json_bytes": len(text), "gzip_bytes": len(packed),
                "windows": {k: {"start_utc": w["start_utc"], "end_exclusive_utc": w["end_exclusive_utc"],
                                "run_coverage_by_lead": w["run_coverage_by_lead"],
                                "engine_versions": {v: len(x["scores_hs"]) for v, x in w["versions"].items()}}
                            for k, w in result["windows"].items()}}
    (directory / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
                                             encoding="utf-8", newline="\n")
    return directory


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--period", default="weekly", choices=("weekly", *MILESTONES, "bootstrap"))
    parser.add_argument("--week-start")
    parser.add_argument("--as-of", type=audit.instant, help="date du calcul planifié, pour détecter une archive périmée")
    parser.add_argument("--revision", required=True, help="commit du code de l’analyse")
    args = parser.parse_args()
    archive, destination = args.archive.resolve(), args.destination.resolve()
    if destination.is_relative_to(archive) or not re.fullmatch(r"[a-f\d]{40}", args.revision, re.ASCII):
        parser.error("sortie hors de l’archive et SHA complet du code requis")
    try:
        meta, scores = report(archive, args.revision, args.period, args.week_start, as_of=args.as_of)
    except NoMatureWeek as exc:
        if args.as_of is None:
            raise
        print(exc)
        return
    print(write_package(destination, meta, scores))


if __name__ == "__main__":
    main()
