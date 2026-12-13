"""Adım 2.3 ve 3.1: tohum karşılaştırması ve harita."""

import json
from pathlib import Path

import pandas as pd

OUTPUTS = Path(__file__).resolve().parents[1] / "outputs"


def test_comparison_has_all_seeds_and_complete_routes():
    table = pd.read_csv(OUTPUTS / "comparison.csv")
    assert table["seed"].tolist() == [42, 43, 44, 45, 46]
    assert (table["stops"] == 35).all()
    assert table["returns_to_depot"].all()


def test_diff_pct_matches_distances():
    table = pd.read_csv(OUTPUTS / "comparison.csv")
    expected = 100 * (table["nn_km"] - table["ortools_km"]) / table["nn_km"]
    assert (abs(table["diff_pct"] - expected) <= 0.01).all()


def test_seed_42_nearest_neighbor_matches_main_run():
    table = pd.read_csv(OUTPUTS / "comparison.csv").set_index("seed")
    routes = json.loads((OUTPUTS / "routes.json").read_text(encoding="utf-8"))
    assert abs(table.loc[42, "nn_km"] - routes["nearest_neighbor"]["cost_m"] / 1000) <= 0.001


def test_map_has_all_layers():
    html = (OUTPUTS / "map.html").read_text(encoding="utf-8")
    for name in ["En yakın komşu", "OR-Tools", "Depo ve teslimatlar", "Şüpheli eşleşmeler"]:
        assert name in html or json.dumps(name)[1:-1] in html
