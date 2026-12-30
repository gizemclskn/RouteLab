"""En yakın kenara eşleştirme (matching.py), küçük yapay ağlarla."""

import json
import sys
from pathlib import Path

import geopandas as gpd
import networkx as nx
import pandas as pd
import pytest
from shapely.geometry import LineString, Point

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from analysis import route_edges, route_line  # noqa: E402
from compare_matching import normalize_street  # noqa: E402
from matching import attach_points, can_stop, match_edges  # noqa: E402
from network import CRS_METRIC, match_points  # noqa: E402
from routing import build_distance_matrix  # noqa: E402

OUTPUTS = ROOT / "outputs"


def make_graph():
    """1000 m'lik kare: 1-2 çift yönlü, 2->3->4->1 tek yönlü. length, geometriden %10 uzun."""
    G = nx.MultiDiGraph(crs=CRS_METRIC)
    for node, (x, y) in {1: (0, 0), 2: (1000, 0), 3: (1000, 1000), 4: (0, 1000)}.items():
        G.add_node(node, x=x, y=y)
    for u, v in [(1, 2), (2, 1), (2, 3), (3, 4), (4, 1)]:
        G.add_edge(u, v, 0, length=1100.0, highway="residential")
    return G


def make_points(*coords):
    return gpd.GeoDataFrame(
        {"point_id": range(len(coords))}, geometry=[Point(c) for c in coords], crs=CRS_METRIC
    )


def test_stop_is_on_the_street_not_at_the_junction():
    G, points = match_points(make_graph(), make_points((400, 20)))
    row = points.iloc[0]
    assert row["snap_dist_m"] == pytest.approx(20)
    assert row["node_dist_m"] == pytest.approx(400.5, abs=0.01)
    assert (G.nodes[row["node"]]["x"], G.nodes[row["node"]]["y"]) == pytest.approx((400, 0))


def test_two_way_street_can_be_used_in_both_directions():
    G, points = match_points(make_graph(), make_points((400, 20), (700, -20)))
    a, b = points["node"]
    matrix = build_distance_matrix(G, [a, b])
    assert matrix[0, 1] == pytest.approx(330) and matrix[1, 0] == pytest.approx(330)


def test_one_way_street_keeps_its_direction():
    # İki durak da 2->3 üzerinde: geri dönmek için kareyi dolaşmak gerekir
    G, points = match_points(make_graph(), make_points((1010, 300), (1010, 500)))
    matrix = build_distance_matrix(G, list(points["node"]))
    assert matrix[0, 1] == pytest.approx(220)
    assert matrix[1, 0] == pytest.approx(4400 - 220)


def test_attaching_preserves_original_distances_and_connectivity():
    base = make_graph()
    G, _ = match_points(base, make_points((400, 20), (700, 5), (1010, 300), (500, 1200)))
    assert nx.is_strongly_connected(G)
    assert build_distance_matrix(G, [1, 2, 3, 4]) == pytest.approx(
        build_distance_matrix(base, [1, 2, 3, 4])
    )
    assert base.number_of_nodes() == 4 and base.number_of_edges() == 5  # girdi değişmez


def test_drawn_route_passes_through_every_stop():
    base = make_graph()
    curve = LineString([(0, 0), (500, 300), (1000, 0)])
    for u, v, line in [(1, 2, curve), (2, 1, curve.reverse())]:
        base.edges[u, v, 0].update(geometry=line, length=line.length)
    G, points = match_points(base, make_points((250, 160), (750, 160), (1010, 500)))
    nodes = list(points["node"])
    line = route_line(G, route_edges(G, [0, 1, 2, 0], nodes))
    for node in nodes:
        assert line.distance(Point(G.nodes[node]["x"], G.nodes[node]["y"])) < 1e-6


def test_unsuitable_roads_are_skipped():
    G = make_graph()
    for tags in [{"highway": "trunk"}, {"highway": ["primary", "trunk_link"]}, {"tunnel": "yes"},
                 {"bridge": "yes"}, {"access": "no"}, {"highway": "busway"}]:
        assert not can_stop({"highway": "residential", **tags})
    assert can_stop({"highway": "primary", "access": "yes"})
    G.edges[1, 2, 0]["highway"] = G.edges[2, 1, 0]["highway"] = "trunk"
    row = match_edges(G, make_points((400, 20))).iloc[0]
    assert (row["match_u"], row["match_v"]) == (4, 1)
    assert row["snap_dist_m"] == pytest.approx(400)


def test_point_at_a_junction_uses_the_existing_node():
    G, points = match_points(make_graph(), make_points((-5, -5)))
    assert points["node"].tolist() == [1]
    assert G.number_of_nodes() == 4


def test_points_facing_the_same_spot_share_a_stop():
    G, points = match_points(make_graph(), make_points((400, 20), (400, -20)))
    assert points["node"].nunique() == 1 and points["shared_node"].all()


def test_two_way_loop_road_is_split_in_both_directions():
    G = make_graph()
    loop = LineString([(0, 0), (-300, 0), (-300, -300), (0, -300), (0, 0)])
    G.add_edge(1, 1, 0, length=1200.0, highway="residential", geometry=loop)
    G.add_edge(1, 1, 1, length=1200.0, highway="residential", geometry=loop.reverse())
    G, points = match_points(G, make_points((-310, -100)))
    matrix = build_distance_matrix(G, [1, points["node"].iloc[0]])
    assert matrix[0, 1] == pytest.approx(400) and matrix[1, 0] == pytest.approx(400)


def test_saved_matches_rebuild_the_same_stops(tmp_path):
    base = make_graph()
    G, points = match_points(base, make_points((400, 20), (1010, 333.333), (-5, -5)))
    points.to_file(tmp_path / "p.geojson", driver="GeoJSON")
    again, nodes = attach_points(base, gpd.read_file(tmp_path / "p.geojson"))
    assert nodes == points["node"].tolist()
    assert build_distance_matrix(again, nodes) == pytest.approx(build_distance_matrix(G, nodes))


def test_normalize_street():
    assert normalize_street("IŞIK Sk.") == normalize_street("Işık Sokağı") == "ışık sokak"
    assert normalize_street("İnönü Cad.") == normalize_street("İnönü Caddesi")


# --- Gerçek çıktılar ---

def test_real_stops_are_closer_than_nodes_and_not_on_fast_roads():
    table = pd.read_csv(OUTPUTS / "match_quality.csv")
    assert not table["node_is_fast"].any()
    assert table["snap_dist_m"].median() < table["node_dist_m"].median()


def test_real_edge_stops_are_closer_to_the_address_street():
    result = json.loads((OUTPUTS / "matching_accuracy.json").read_text(encoding="utf-8"))
    error = result["stop_error_m"]
    assert error["edge"]["median"] < error["node"]["median"]
    assert error["edge"]["p90"] < error["node"]["p90"]
    assert result["edge_closer"] > result["node_closer"]
