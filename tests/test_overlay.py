"""Adım 4.7: ilçe başına rota km'si (overlay.py)."""

import json
import sys
from pathlib import Path

import geopandas as gpd
import pandas as pd
import pytest
from shapely.geometry import LineString, box

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from overlay import OUTSIDE, disjoint_districts, km_by_district  # noqa: E402

OUTPUTS = ROOT / "outputs"
METHODS = ["nearest_neighbor", "ortools"]


def edge(x1, x2, y=500):
    line = LineString([(x1, y), (x2, y)])
    return (1, 2, {"geometry": line, "length": line.length})


DISTRICTS = {"A": box(0, 0, 1000, 1000), "B": box(1000, 0, 2000, 1000)}


def test_edge_is_split_between_districts_and_outside():
    # 500-1500: 500 m A + 500 m B; 1500-2500: 500 m B + 500 m dışarıda
    legs = [[edge(500, 1500)], [edge(1500, 2500)]]
    km = km_by_district(None, legs, DISTRICTS)
    assert km["A"] == pytest.approx(0.5)
    assert km["B"] == pytest.approx(1.0)
    assert km[OUTSIDE] == pytest.approx(0.5)


def test_district_sum_equals_total_edge_length():
    legs = [[edge(100, 1900), edge(1900, 2600)]]
    km = km_by_district(None, legs, DISTRICTS)
    total = sum(d["geometry"].length for _, _, d in legs[0]) / 1000
    assert sum(km.values()) == pytest.approx(total)


def test_repeated_pass_is_counted_twice():
    once = km_by_district(None, [[edge(100, 900)]], DISTRICTS)
    twice = km_by_district(None, [[edge(100, 900)], [edge(100, 900)]], DISTRICTS)
    assert twice["A"] == pytest.approx(2 * once["A"])


def test_edge_on_shared_border_is_counted_once():
    # x=1000 hem A'nın hem B'nin sınırı: yalnızca bir kez sayılmalı
    border = [[(1, 2, {"geometry": LineString([(1000, 100), (1000, 900)])})]]
    km = km_by_district(None, border, DISTRICTS)
    assert sum(km.values()) == pytest.approx(0.8)
    # Ayrıştırılmış poligonlarla da aynı olmalı (gerçek akış böyle)
    disjoint = disjoint_districts(["A", "B"], list(DISTRICTS.values()))
    km = km_by_district(None, border, dict(zip(["A", "B"], disjoint.values())))
    assert sum(km.values()) == pytest.approx(0.8)


def test_overlapping_districts_are_made_disjoint():
    overlapping = disjoint_districts(["A", "B"], [box(0, 0, 1000, 1000), box(900, 0, 2000, 1000)])
    assert overlapping["A"].area == pytest.approx(1_000_000)
    assert overlapping["A"].intersection(overlapping["B"]).area == pytest.approx(0)
    assert overlapping["A"].union(overlapping["B"]).area == pytest.approx(2_000_000)
    # Çakışan bölgedeki kenar iki kez sayılmaz
    km = km_by_district(None, [[edge(920, 980)]], overlapping)
    assert sum(km.values()) == pytest.approx(0.06)


# --- Gerçek çıktı (route_by_district.csv, python src/overlay.py çalıştırıldıktan sonra) ---

CSV = OUTPUTS / "route_by_district.csv"
needs_output = pytest.mark.skipif(not CSV.exists(), reason="route_by_district.csv henüz üretilmedi")


@needs_output
@pytest.mark.parametrize("method", METHODS)
def test_district_km_sum_matches_route_geometry(method):
    table = pd.read_csv(CSV)
    rows = table[table["method"] == method]
    route = gpd.read_file(OUTPUTS / f"{method}_route.geojson")
    geometry_km = float(route["geometry_m"].iloc[0]) / 1000
    assert rows["km"].sum() == pytest.approx(geometry_km, abs=0.01)
    assert rows["pct_of_route"].sum() == pytest.approx(100, abs=0.2)


@needs_output
def test_expected_districts_and_non_negative():
    table = pd.read_csv(CSV)
    assert set(table["district"]) == {"Kadıköy", "Üsküdar", OUTSIDE}
    assert (table["km"] >= 0).all()
    assert table.groupby("method").size().tolist() == [3, 3]
