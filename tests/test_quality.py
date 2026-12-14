"""Adım 4.1: eşleşme kalitesi (quality.py)."""

import sys
from pathlib import Path

import geopandas as gpd
import networkx as nx
import pandas as pd
import pytest
from shapely.geometry import Point

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from network import CRS_METRIC, snap_points  # noqa: E402
from quality import add_quality, is_fast_node, node_highways  # noqa: E402

OUTPUTS = ROOT / "outputs"


def make_graph():
    """Küçük sentetik ağ: A(0,0) - B(1000,0) uzun yatay yol, B - C(1000,500) otoyol bağlantısı."""
    G = nx.MultiDiGraph(crs=CRS_METRIC)
    for node, (x, y) in {1: (0, 0), 2: (1000, 0), 3: (1000, 500), 4: (2000, 0)}.items():
        G.add_node(node, x=x, y=y)
    G.add_edge(1, 2, 0, length=1000.0, highway="residential")
    G.add_edge(2, 1, 0, length=1000.0, highway="residential")
    G.add_edge(2, 3, 0, length=500.0, highway=["tertiary", "motorway_link"])
    G.add_edge(3, 2, 0, length=500.0, highway=["tertiary", "motorway_link"])
    G.add_edge(2, 4, 0, length=1000.0, highway="secondary")
    G.add_edge(4, 2, 0, length=1000.0, highway="secondary")
    return G


def make_points(coords):
    geoms = [Point(c) for c in coords]
    frame = gpd.GeoDataFrame(
        {"point_id": range(len(geoms)), "type": "delivery", "osm_id": "way/1"},
        geometry=geoms,
        crs=CRS_METRIC,
    )
    return snap_points(make_graph(), frame)


def test_point_near_middle_of_long_edge_has_large_excess():
    # (500, 20): yola 20 m, en yakın düğüme (A veya B) ~500 m
    result = add_quality(make_graph(), make_points([(500, 20)]))
    row = result.iloc[0]
    assert row["edge_dist_m"] == pytest.approx(20.0, abs=0.01)
    assert row["snap_dist_m"] > 400
    assert row["snap_excess_m"] == pytest.approx(row["snap_dist_m"] - 20.0, abs=0.02)


def test_point_next_to_node_has_near_zero_excess():
    # (0, 8): düğüme 8 m, yola da 8 m -> düğüm eşleşmesi yolu kaybettirmiyor
    result = add_quality(make_graph(), make_points([(0, 8)]))
    assert result.iloc[0]["snap_excess_m"] == pytest.approx(0.0, abs=0.01)


def test_point_on_road_but_away_from_node_gets_excess_equal_to_node_distance():
    result = add_quality(make_graph(), make_points([(5, 0)]))
    assert result.iloc[0]["edge_dist_m"] == pytest.approx(0.0, abs=0.01)
    assert result.iloc[0]["snap_excess_m"] == pytest.approx(5.0, abs=0.01)


def test_excess_is_never_negative_and_never_above_snap_dist():
    result = add_quality(make_graph(), make_points([(5, 0), (500, 20), (1500, -30), (1000, 700)]))
    assert (result["snap_excess_m"] >= 0).all()
    assert (result["snap_excess_m"] <= result["snap_dist_m"] + 0.01).all()


def test_node_highways_flattens_lists_and_merges_both_directions():
    assert node_highways(make_graph(), 2) == ["motorway_link", "residential", "secondary", "tertiary"]
    assert node_highways(make_graph(), 1) == ["residential"]


def test_fast_rule_uses_any_incident_edge():
    assert is_fast_node(["residential", "motorway_link"])  # biri hızlıysa yeterli
    assert is_fast_node(["trunk"])
    assert not is_fast_node(["residential", "primary", "secondary"])  # primary hızlı sayılmaz
    assert not is_fast_node([])


def test_fast_flag_in_graph():
    result = add_quality(make_graph(), make_points([(990, 5), (5, 0)]))
    assert result["node_is_fast"].tolist() == [True, False]
    assert "motorway_link" in result.iloc[0]["node_highways"]


# --- Gerçek çıktılar (match_quality.csv, quality.py çalıştırıldıktan sonra) ---

QUALITY_CSV = OUTPUTS / "match_quality.csv"
needs_outputs = pytest.mark.skipif(not QUALITY_CSV.exists(), reason="match_quality.csv henüz üretilmedi")


@needs_outputs
def test_csv_matches_geojson_and_is_complete():
    table = pd.read_csv(QUALITY_CSV).sort_values("point_id")
    points = gpd.read_file(OUTPUTS / "delivery_points.geojson").sort_values("point_id")
    assert table["point_id"].tolist() == points["point_id"].tolist() == list(range(36))
    for column in ["edge_dist_m", "snap_excess_m", "node_is_fast"]:
        assert column in points.columns
        assert points[column].tolist() == table[column].tolist()


@needs_outputs
def test_real_excess_is_consistent():
    table = pd.read_csv(QUALITY_CSV)
    assert (table["snap_excess_m"] >= 0).all()
    assert (table["edge_dist_m"] <= table["snap_dist_m"] + 0.01).all()
    assert (abs(table["snap_excess_m"] - (table["snap_dist_m"] - table["edge_dist_m"])) <= 0.02).all()
