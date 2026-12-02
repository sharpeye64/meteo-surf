"""Vérification hors ligne de l'audit scientifique, avec données fabriquées pour les tests."""

import json
from pathlib import Path
import os
import subprocess
from tempfile import TemporaryDirectory
import unittest

from tools import forecast_accuracy as audit


def t(hour):
    return audit.instant(hour)


class ForecastAccuracyTest(unittest.TestCase):
    def test_timezone_no_guess_at_transitions(self):
        self.assertEqual(t("2026-12-01T10:00+01:00"), t("2026-12-01T09:00+00:00"))
        self.assertEqual(audit.instant("2026-12-01T10:00", legacy=True), t("2026-12-01T09:00+00:00"))
        self.assertNotEqual(t("2026-10-25T02:00+02:00"), t("2026-10-25T02:00+01:00"))
        for value in ("2026-10-25T02:00", "2026-03-29T02:00"):
            with self.assertRaises(ValueError):
                audit.instant(value, legacy=True)
        self.assertFalse(audit.eligible_legacy(t("2026-10-24T23:00+02:00"), t("2026-10-25T08:00+01:00")))
        self.assertFalse(audit.eligible_legacy(t("2026-03-29T01:00+01:00"), t("2026-03-29T04:00+02:00")))
        self.assertTrue(audit.eligible_legacy(t("2026-12-01T10:00+01:00"), t("2026-12-02T10:00+01:00")))

    def test_metric_sign_and_threshold(self):
        sample = audit.Sample()
        start = t("2026-12-01T00:00Z")
        for day in range(3):
            for h, val in enumerate((2.0, 0.0, 3.0, 1.0)):
                sample.add(val, 1.0, start + (24 * day + h) * audit.HOUR)
        sample.add(99.0, None, start)
        result = sample.report(20)
        self.assertEqual((result["n"], result["forecast"], result["utc_dates"]), (12, 13, 3))
        self.assertEqual(result["coverage"], 0.6)
        self.assertEqual(result["metrics"], {"mae_m": 1.0, "rmse_m": 1.2247, "bias_m": 0.5})
        insufficient = audit.Sample()
        for _ in range(12):
            insufficient.add(0, 1, start)
        self.assertIsNone(insufficient.report(12)["metrics"])

    def test_common_cases_and_archive_cutoff(self):
        def run(day, base, late=False):
            issue = t(f"2026-12-{day:02}T00:00Z")
            return audit.Run({"models": {"mfwam": [2] * 4, "ewam": [3] * 4,
                                         "ecmwf": [4] * 4, "gfs": [base] * 4}},
                             issue, issue, issue + (4 if late else 1) * audit.HOUR)

        runs = [run(1, None), run(2, 1), run(3, 1, late=True), run(4, 1)]
        obs = {"gascogne": {r.issued + 3 * audit.HOUR: {"hs": 1} for r in runs}}
        rows, exclusions = audit.audit_dataset("runs", runs, obs, {}, t("2026-12-04T03:30Z"))
        chosen = next(row for row in rows if row["lead_h"] == 3)
        self.assertEqual(chosen["eligible"], 2)
        self.assertEqual(chosen["cohorts"]["available"]["mfwam"]["n"], 2)
        self.assertEqual({s["n"] for s in chosen["cohorts"]["common_core"].values()}, {1})
        self.assertEqual(exclusions["target_not_after_archive"], 1)
        self.assertEqual(exclusions["target_observation_window_open"], 1)

    def test_spatial_and_adjustment_provenance(self):
        archived = t("2026-12-01T09:12Z")
        valid = t("2026-12-01T12:00Z")
        source = {"fetched": "2026-12-01T09:11Z"}
        point = {"lat": 43.5, "lon": -1.5, "models": {"mfwam": [2]}, "base": [1],
                 "marc": {"cell": [43.51, -1.5], "km": 1.1, "hs": [3]}, "mix_raw": [2.5], "mix": [3]}
        row = {"sources": dict.fromkeys(("mfwam", "base", "marc"), source),
               "weights": {"mfwam": 0.5, "marc": 0.5},
               "correction": {"factors": [1.2], "t_obs": "2026-12-01T08:00Z"}}
        self.assertEqual(audit.v2_values(row, point, 0, archived)["mix_raw"], 2.5)
        self.assertEqual(audit.corrected_value(row, point, 0, 2.5, archived, valid), ("active", 3))
        row["correction"]["t_obs"] = "2026-12-01T09:00Z"
        self.assertEqual(audit.corrected_value(row, point, 0, 2.5, archived, valid)[0], "input_not_proven_past")
        row["correction"]["t_obs"] = "2026-12-01T12:00Z"
        self.assertEqual(audit.corrected_value(row, point, 0, 2.5, archived, valid)[0], "input_not_proven_past")
        row["correction"]["factors"] = [1]
        self.assertEqual(audit.corrected_value(row, point, 0, 2.5, archived, valid)[0], "inactive")
        point["marc"]["cell"] = [43.7, -1.5]
        self.assertNotIn("mix_raw", audit.v2_values(row, point, 0, archived))
        point["marc"] = None
        point["mix_raw"] = [2]
        row["sources"]["mfwam"] = {"fetched": "2026-12-01T09:20Z"}
        self.assertNotIn("mix_raw", audit.v2_values(row, point, 0, archived))
        row["weights"] = {}
        point["mix_raw"] = [1]
        self.assertEqual(audit.v2_values(row, point, 0, archived)["mix_raw"], 1)

    def test_coastal_period_direction_only_counted(self):
        issue = t("2026-12-01T00:00Z")
        forecast = {"b": {"06402": {"hs": [2] * 4, "tp": [11] * 4, "dir": [359] * 4}}}
        run = audit.Run(forecast, issue, issue, issue + audit.HOUR)
        obs = {"06402": {issue + 3 * audit.HOUR: {"hs": 2, "tp": 8, "dir": 1}}}
        rows, _ = audit.audit_dataset("coast_runs", [run], obs, {}, t("2026-12-02T00:00Z"))
        row = rows[0]
        self.assertEqual(row["coincident_fields_not_scored"], {"tp": 1, "dir": 1})
        self.assertEqual(set(row["cohorts"]["available"]), {"base"})
        self.assertEqual(row["cohorts"]["available"]["base"]["n"], 1)

    def test_first_exact_git_appearance_and_duplicate(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            audit.git(root, "init", "--quiet")
            (root / "runs").mkdir()
            path = root / "runs" / "2026-12.jsonl"
            row = {"issued": "2026-12-01T10:00", "t0": "2026-12-01T10:00", "models": {"mfwam": [1.0]}}
            line = json.dumps(row, separators=(",", ":"))
            for i, stamp in enumerate(("2026-12-01T09:10:00Z", "2026-12-01T12:10:00Z")):
                row["models"]["mfwam"][0] += i
                with path.open("a", encoding="utf-8") as file:
                    file.write(json.dumps(row, separators=(",", ":")) + "\n")
                audit.git(root, "add", "runs")
                subprocess.run(["git", "-C", tmp, "-c", "user.name=Test", "-c", "user.email=test@example.invalid",
                                "commit", "--quiet", "-m", "fixture"], check=True,
                               env={**os.environ, "GIT_AUTHOR_DATE": stamp, "GIT_COMMITTER_DATE": stamp})
            evidence = audit.appearances(root)
            self.assertEqual(evidence[("runs", audit.digest(line))], t("2026-12-01T09:10Z"))
            runs, counts = audit.read_runs(root, "runs", evidence, t("2026-12-01T13:00Z"))
            self.assertEqual((counts["duplicate_issue"], counts["duplicate_different"]), (1, 1))
            self.assertEqual(runs[0].row["models"]["mfwam"], [1])


if __name__ == "__main__":
    unittest.main()
