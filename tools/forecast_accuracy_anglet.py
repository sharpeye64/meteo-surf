"""Relevé des lacunes d'Anglet et des versions archivées au 2 décembre 2026."""

import argparse
import json
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

from tools import forecast_accuracy as audit
from tools.forecast_observatory import BOOTSTRAP_ARCHIVE

STATION = "06402"
WITNESSES = ("03302", "06403", "gascogne")
FILE = "coast_obs/2026-11.json"


def all_archived_keys(root):
    """Relire chaque version de novembre et dater la première apparition de chaque heure."""
    commits = audit.git(root, "log", "HEAD", "--first-parent", "--reverse", "--format=%H %cI", "--", FILE)
    found = {}
    with subprocess.Popen(["git", "-C", str(root), "cat-file", "--batch"],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as git:
        for line in commits.splitlines():
            sha, stamp = line.split()
            git.stdin.write(f"{sha}:{FILE}\n".encode("ascii"))
            git.stdin.flush()
            header = git.stdout.readline().split()
            if header[-1:] == [b"missing"]:
                continue
            data = git.stdout.read(int(header[2]))
            git.stdout.read(1)  # saut de ligne du protocole cat-file
            for key, row in json.loads(data).get(STATION, {}).items():
                if audit.height(row.get("hs")):
                    found.setdefault(audit.instant(key, legacy=True), (sha, stamp))
        git.stdin.close()
        if git.wait():
            raise RuntimeError("échec de git cat-file")
    return found, len(commits.splitlines())


def analyse(root):
    sha, cutoff = audit.snapshot(root)
    if sha != BOOTSTRAP_ARCHIVE:
        raise ValueError("utiliser l’instantané initial, pour les 303 heures de référence")
    observations, _ = audit.read_observations(root, cutoff)
    times = sorted(observations[STATION])
    all_keys, n_versions = all_archived_keys(root)
    gaps = []
    paris = ZoneInfo("Europe/Paris")
    for previous, following in zip(times, times[1:]):
        hours = int((following - previous) / audit.HOUR) - 1
        if not hours:
            continue
        keys = [previous + n * audit.HOUR for n in range(1, hours + 1)]
        gaps.append({"last_before_paris": previous.astimezone(paris).isoformat(),
                     "first_after_paris": following.astimezone(paris).isoformat(),
                     "missing_hours": hours,
                     "witness_hours_present": {s: sum(t in observations[s] for t in keys) for s in WITNESSES},
                     "previously_archived": sum(t in all_keys for t in keys),
                     "first_archive_of_recovery": all_keys.get(following)})
    return {"archive": sha, "november_file_revisions": n_versions,
            "gap_hours": sum(g["missing_hours"] for g in gaps), "gaps": gaps}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    opts = parser.parse_args()
    print(json.dumps(analyse(opts.archive.resolve()), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
