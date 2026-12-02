"""Contrat de transport de l'index cartographique, sans réseau."""
import json
import unittest
from copy import deepcopy

from pipeline.home_index import compact


class HomeIndexTest(unittest.TestCase):
    def setUp(self):
        axes = [
            ["2026-10-25T02:00+02:00", "2026-10-25T02:00+01:00", "2026-10-25T03:00+01:00"],
            ["2026-10-25T02:00+02:00", "2026-10-25T02:00+01:00", "2026-10-25T03:00+01:00"],
            ["2026-10-25T01:00+01:00", "2026-10-25T01:00+00:00", "2026-10-25T02:00+00:00"],
        ]
        self.catalog = [{"name": name, "region": region} for name, region in (
            ("Les Cavaliers", "Pays Basque"), ("Mundaka", "Espagne Nord"), ("Supertubos", "Portugal Centre"),
        )]
        self.forecast = {
            "meta": {"generated": "2026-10-25T03:00+01:00", "forecast_fetched": "2026-10-24T23:00+02:00", "time": {"version": 2}},
            "spots": [
                {"name": spot["name"], "marine": {
                    "time": axis, "wave_height": [1.25, None, 2.24001],
                    "wave_period": [7, None, 8], "wave_direction": [170, None, 185],
                    "swell_wave_height": [1, None, .2], "swell_wave_period": [10, None, 11],
                    "swell_wave_direction": [181, None, 191],
                }, "wind": {"time": axis, "wind_speed_10m": [0, None, 13.42], "wind_direction_10m": [1, None, 132]}}
                for spot, axis in zip(self.catalog, axes)
            ],
            "coast": [{"id": "06402", "name": "Anglet", "latest": {"time": "2026-10-25T01:30+02:00", "hs": 1.37},
                       "obs": [{"t": "2026-10-25T01:30+02:00", "hs": 1.37}]}],
        }

    def encode(self, forecast=None):
        return compact(json.dumps(forecast or self.forecast).encode(), self.catalog)

    def test_offsets_nulls_and_measurement(self):
        result = self.encode()
        self.assertEqual(len(result["times"]), 2)
        self.assertEqual(result["spots"][0]["time"], result["spots"][1]["time"])
        self.assertNotEqual(result["spots"][0]["time"], result["spots"][2]["time"])
        self.assertEqual(result["spots"][0]["rows"], [[1.25, 10, 181, 0, 1], [None]*5, [2.24001, 8, 185, 13.42, 132]])
        self.assertEqual(result["coast"][0]["latest"], self.forecast["coast"][0]["latest"])
        self.assertNotIn("obs", result["coast"][0])
        self.assertEqual(result["meta"]["forecast_fetched"], self.forecast["meta"]["forecast_fetched"])

    def test_generation_is_content_bound(self):
        different = deepcopy(self.forecast)
        different["spots"][0]["marine"]["wave_height"][0] += .1
        self.assertEqual(self.encode()["meta"]["generated"], self.encode(different)["meta"]["generated"])
        self.assertNotEqual(self.encode()["generation"], self.encode(different)["generation"])

    def test_rejects_misaligned_or_naive_times(self):
        for value in ("2026-10-25T04:00+00:00", "2026-10-25T02:00"):
            altered = deepcopy(self.forecast)
            altered["spots"][2]["wind"]["time"] = [*altered["spots"][2]["wind"]["time"][:2], value]
            with self.assertRaises(ValueError):
                self.encode(altered)


if __name__ == "__main__":
    unittest.main()
