"""Eczane rotası (pharmacy_route.py), yapay ağ ve yapay eczanelerle."""

import sys
from pathlib import Path

import geopandas as gpd
import networkx as nx
from shapely.geometry import Point

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from network import snap_points  # noqa: E402
from pharmacy_route import comparison_row, sample_pharmacies, solve_scenario  # noqa: E402


def make_pharmacies(x0=668000.0, y0=4542000.0):
    """500 m aralıklı 4 x 4 ızgara."""
    rows = [(f"node/{i:02d}", f"Eczane {i}", Point(x0 + 500 * (i % 4), y0 + 500 * (i // 4)))
            for i in range(16)]
    return gpd.GeoDataFrame(
        {"osm_id": [r[0] for r in rows], "name": [r[1] for r in rows]},
        geometry=[r[2] for r in rows],
        crs="EPSG:32635",
    )


def grid_graph(points):
    """Verilen noktaları çift yönlü halka olarak bağlayan yapay yol ağı."""
    G = nx.MultiDiGraph()
    for i, point in enumerate(points.geometry):
        G.add_node(i, x=point.x, y=point.y)
    for i in range(len(points)):
        j = (i + 1) % len(points)
        length = points.geometry.iloc[i].distance(points.geometry.iloc[j])
        G.add_edge(i, j, length=length)
        G.add_edge(j, i, length=length)
    return G


def test_same_seed_same_sample():
    pharmacies = make_pharmacies()
    first = sample_pharmacies(pharmacies, seed=42, n=5)
    shuffled = pharmacies.sample(frac=1, random_state=1)
    second = sample_pharmacies(shuffled, seed=42, n=5)
    assert list(first["osm_id"]) == list(second["osm_id"])
    assert first["osm_id"].is_unique
    assert list(first["point_id"]) == list(range(6))
    assert first.iloc[0]["type"] == "depot"


def test_every_pharmacy_visited_once():
    points = sample_pharmacies(make_pharmacies(), n=6)
    G = grid_graph(points)
    result = solve_scenario(G, snap_points(G, points), time_limit_s=1)
    for data in result.values():
        assert data["tour"][0] == data["tour"][-1] == 0
        assert sorted(data["tour"][1:-1]) == list(range(1, 7))
        assert abs(data["geometry_m"] - data["cost_m"]) <= len(data["tour"])
    row = comparison_row(42, result)
    assert row["ortools_km"] <= row["nearest_neighbor_km"]
