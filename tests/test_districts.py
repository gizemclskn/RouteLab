"""Adım 4.6: ilçe sjoin ve özeti (districts.py)."""

import sys
from pathlib import Path

import geopandas as gpd
import pandas as pd
import pytest
from shapely.geometry import Point, box

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from districts import assign_districts, summarize_by_district  # noqa: E402
from overlay import OUTSIDE  # noqa: E402

OUTPUTS = ROOT / "outputs"
DISTRICTS = {"A": box(0, 0, 1000, 1000), "B": box(1000, 0, 2000, 1000), "C": box(5000, 0, 6000, 1000)}


def make_points():
    rows = [
        # (id, tür, x, y, snap, excess, hızlı)
        (0, "depot", 100, 100, 70.0, 20.0, False),
        (1, "delivery", 200, 200, 10.0, 2.0, False),
        (2, "delivery", 500, 500, 120.0, 90.0, True),
        (3, "delivery", 1500, 500, 30.0, 5.0, "False"),  # metin olarak gelen bool
        (4, "delivery", 3000, 500, 40.0, 4.0, False),     # hiçbir ilçede değil
        (5, "delivery", 1000, 500, 25.0, 3.0, False),     # tam sınırda
    ]
    return gpd.GeoDataFrame(
        {
            "point_id": [r[0] for r in rows],
            "type": [r[1] for r in rows],
            "snap_dist_m": [r[4] for r in rows],
            "snap_excess_m": [r[5] for r in rows],
            "node_is_fast": [r[6] for r in rows],
        },
        geometry=[Point(r[2], r[3]) for r in rows],
        crs="EPSG:32635",
    )


def test_points_are_assigned_to_districts_and_outside():
    result = assign_districts(make_points(), DISTRICTS)
    assert result["district"].tolist() == ["A", "A", "A", "B", OUTSIDE, OUTSIDE]
    assert len(result) == 6  # sjoin satır çoğaltmamalı


def test_summary_counts_and_depot_is_excluded_from_stats():
    points = assign_districts(make_points(), DISTRICTS)
    summary = summarize_by_district(points, list(DISTRICTS)).set_index("district")
    assert summary.loc["A", "deliveries"] == 2          # depo sayılmaz
    assert bool(summary.loc["A", "has_depot"]) and not bool(summary.loc["B", "has_depot"])
    assert summary.loc["A", "above_100m"] == 1 and summary.loc["A", "fast_nodes"] == 1
    assert summary.loc["A", "snap_median_m"] == 65.0
    assert summary.loc["B", "fast_nodes"] == 0          # "False" metni doğru okunur
    assert summary.loc[OUTSIDE, "deliveries"] == 2


def test_empty_district_has_a_row_with_zero_deliveries():
    points = assign_districts(make_points(), DISTRICTS)
    summary = summarize_by_district(points, list(DISTRICTS)).set_index("district")
    assert summary.loc["C", "deliveries"] == 0
    assert pd.isna(summary.loc["C", "snap_median_m"])
    assert summary["deliveries"].sum() == 5


# --- Gerçek çıktı (district_summary.csv, python src/districts.py çalıştırıldıktan sonra) ---

CSV = OUTPUTS / "district_summary.csv"
needs_output = pytest.mark.skipif(not CSV.exists(), reason="district_summary.csv henüz üretilmedi")


@needs_output
def test_real_summary_matches_match_quality():
    summary = pd.read_csv(CSV)
    quality = pd.read_csv(OUTPUTS / "match_quality.csv")
    deliveries = quality[quality["type"] == "delivery"]
    assert summary["deliveries"].sum() == len(deliveries) == 35
    assert summary["has_depot"].sum() == 1
    assert summary["above_100m"].sum() == (deliveries["snap_dist_m"] > 100).sum()
    assert summary["fast_nodes"].sum() == deliveries["node_is_fast"].astype(str).str.lower().eq("true").sum()
    assert set(summary["district"]) == {"Kadıköy", "Üsküdar", OUTSIDE}
