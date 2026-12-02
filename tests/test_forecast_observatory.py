"""Vérifications hors ligne des fenêtres, de la persistance et du paquet scientifique."""

import gzip
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest

from tools import forecast_accuracy as audit
from tools import forecast_observatory as obs


class ObservatoryTests(unittest.TestCase):
    def test_windows_and_replay(self):
        cutoff = audit.instant("2026-12-14T06:43Z")
        name, windows = obs.periods(cutoff, "weekly")
        self.assertEqual(name, "week-2026-12-02")
        self.assertEqual(windows["week"], (obs.ORIGIN, audit.instant("2026-12-09T10:00Z")))
        self.assertEqual(obs.periods(cutoff, "weekly", "2026-12-02"), (name, windows))
        for date in ("2026-12-09", "2026-12-03", "../x"):
            with self.assertRaises(ValueError):
                obs.periods(cutoff, "weekly", date)
        with self.assertRaises(obs.NoMatureWeek):
            obs.periods(audit.instant("2026-12-12T09:59Z"), "weekly")
        with self.assertRaisesRegex(ValueError, "fenêtre provisoire"):
            obs.periods(cutoff, "weekly", as_of=audit.instant("2026-12-21T06:43Z"))
        issue = audit.instant("2026-12-02T09:00Z")
        coverage = obs.run_coverage([audit.Run({}, issue, issue, issue)], windows["week"])
        self.assertEqual(coverage["6"], {"archived": 1, "expected_3h": 56})

    def test_milestones_fixed_before_results(self):
        cutoff = audit.instant("2027-03-05T10:00Z")
        for label, days, end in (("j30", 30, "2027-01-01"), ("j60", 60, "2027-01-31"), ("j90", 90, "2027-03-02")):
            name, windows = obs.periods(cutoff, label)
            self.assertEqual(name, label)
            self.assertEqual(windows["cumulative"], (obs.ORIGIN, audit.instant(end + "T10:00Z")))
            self.assertEqual(len(windows), 1 + days // 30)

    def test_snapshot_uses_only_closed_recent_hour(self):
        issue = audit.instant("2026-12-02T10:00Z")
        stamp = audit.instant("2026-12-02T09:15Z")
        data = {"2026-12-02T10:00": {"hs": 8}, "2026-12-02T09:00": {"hs": 1.2},
                "2026-12-02T08:00": {"hs": 0.8}, "2026-12-02T03:00": {"hs": 3.5}}
        self.assertEqual(obs.snapshot_values(stamp, issue, [("obs", data)]), {"gascogne": 1.2})
        self.assertEqual(obs.snapshot_values(stamp, issue, [("obs", {"2026-12-02T03:00": {"hs": 2}})]), {})

    def test_revised_observation_not_used_before_git_availability(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            audit.git(root, "init", "--quiet")
            (root / "obs").mkdir()
            path = root / "obs" / "2026-12.json"
            for stamp, hs in (("2026-12-02T09:20Z", 1.2), ("2026-12-02T10:15Z", 4.8)):
                path.write_text(json.dumps({"2026-12-02T09:00": {"hs": hs}}), encoding="utf-8")
                audit.git(root, "add", "obs")
                subprocess.run(["git", "-C", tmp, "-c", "user.name=Test", "-c", "user.email=test@example.invalid",
                                "commit", "--quiet", "-m", "observation"], check=True,
                               env={**os.environ, "GIT_AUTHOR_DATE": stamp, "GIT_COMMITTER_DATE": stamp})
            first, second = map(audit.instant, ("2026-12-02T10:00Z", "2026-12-02T11:00Z"))
            self.assertEqual(obs.known_at_issue(root, (first, second)),
                             {first: {"gascogne": 1.2}, second: {"gascogne": 4.8}})

    def test_package_integrity_and_no_overwrite(self):
        with TemporaryDirectory() as tmp:
            directory = Path(tmp)
            meta = {"record": "j30", "protocol": 1}
            result = {"windows": {"cumulative": {"start_utc": "a", "end_exclusive_utc": "b",
                                                  "run_coverage_by_lead": {},
                                                  "versions": {"a": {"scores_hs": [{}, {}]}}}}}
            target = obs.write_package(directory, meta, result)
            manifest = json.loads((target / "manifest.json").read_text(encoding="utf-8"))
            packed = (target / "scores.json.gz").read_bytes()
            self.assertEqual(json.loads(gzip.decompress(packed)), result)
            self.assertEqual(manifest["score_sha256"], audit.sha256(packed).hexdigest())
            self.assertEqual(manifest["windows"]["cumulative"]["engine_versions"], {"a": 2})
            with self.assertRaises(FileExistsError):
                obs.write_package(directory, meta, result)
            self.assertEqual((target / "scores.json.gz").read_bytes(), packed)


if __name__ == "__main__":
    unittest.main()
