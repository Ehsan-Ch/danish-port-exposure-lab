import json
import unittest

from build import JS, RAW, normalize, render


class PortSnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cube = json.loads(RAW.read_bytes())
        cls.data = normalize(cls.cube)

    def test_frozen_source_reproduces_dashboard_data(self):
        self.assertEqual(JS.read_bytes(), render(self.data).encode())
        self.assertEqual(self.data["years"][0], "2019")
        self.assertEqual(len(self.data["ports"]), 41)

    def test_country_rows_reconcile_with_rounded_port_totals(self):
        for year in self.data["data"].values():
            for direction in year.values():
                for row in direction.values():
                    by_partner = sum(value for code, value in row.items() if code != "IA")
                    self.assertLessEqual(abs(by_partner - row["IA"]), 21)

    def test_zero_volume_is_preserved_and_missing_cells_fail_build(self):
        self.assertEqual(self.data["data"]["2025"]["1184"]["00012"], {"IA": 0})
        cube = json.loads(RAW.read_bytes())
        cube["dataset"]["value"][0] = None
        with self.assertRaisesRegex(ValueError, "unavailable"):
            normalize(cube)
