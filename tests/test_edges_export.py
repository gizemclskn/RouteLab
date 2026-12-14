"""Adım 4.8: rota kenarları GeoJSON'ı (edges_export.py)."""

import json
import sys
from pathlib import Path

import geopandas as gpd
import networkx as nx
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from analysis import ROAD_GROUPS  # noqa: E402
from edges_export import as_text, edge_rows  # noqa: E402

OUTPUTS = ROOT / "outputs"
METHODS = ["nearest_neighbor", "ortools"]


def make_graph():
    """1 - 2 - 3 zinciri, çift yönlü; 2-3 kenarının highway değeri liste."""
    G = nx.MultiDiGraph(crs="EPSG:32635")
    for node, x in {1: 0, 2: 100, 3: 250}.items():
        G.add_node(node, x=x, y=0)
    for u, v, length, highway, name in [
        (1, 2, 100.0, "primary", "Ana Cadde"),
        (2, 3, 150.0, ["residential", "tertiary"], None),
    ]:
        for a, b in [(u, v), (v, u)]:
            attrs = {"length": length, "highway": highway}
            if name:
                attrs["name"] = name
            G.add_edge(a, b, 0, **attrs)
    return G


def test_edge_rows_follow_the_tour_and_count_every_pass():
    # Noktalar 0,1,2 -> düğümler 1,2,3; tur 0-1-2-0: 1->2, 2->3, sonra 3->2->1
    rows = edge_rows(make_graph(), "ortools", [0, 1, 2, 0], [1, 2, 3])
    assert [r["seq"] for r in rows] == [1, 2, 3, 4]
    assert [r["leg"] for r in rows] == [1, 2, 3, 3]
    assert [(r["from_point"], r["to_point"]) for r in rows] == [(0, 1), (1, 2), (2, 0), (2, 0)]
    assert sum(r["length_m"] for r in rows) == pytest.approx(100 + 150 + 150 + 100)


def test_road_fields_handle_lists_and_missing_names():
    rows = edge_rows(make_graph(), "ortools", [0, 1, 2, 0], [1, 2, 3])
    assert rows[0]["highway"] == "primary" and rows[0]["road_group"] == "Ana yollar"
    assert rows[0]["name"] == "Ana Cadde"
    assert rows[1]["highway"] == "residential;tertiary"
    assert rows[1]["road_group"] == "Yerel yollar"  # listede ilk değer kullanılır
    assert rows[1]["name"] == ""


def test_as_text():
    assert as_text(None) == "" and as_text(float("nan")) == ""
    assert as_text(["a", "b"]) == "a;b" and as_text("x") == "x"


# --- Gerçek çıktı (route_edges.geojson, python src/edges_export.py çalıştırıldıktan sonra) ---

GEOJSON = OUTPUTS / "route_edges.geojson"
needs_output = pytest.mark.skipif(not GEOJSON.exists(), reason="route_edges.geojson henüz üretilmedi")


@pytest.fixture(scope="module")
def edges():
    return gpd.read_file(GEOJSON)


@needs_output
def test_crs_and_groups(edges):
    assert edges.crs.to_epsg() == 4326
    assert set(edges["road_group"]) <= {*ROAD_GROUPS.values(), "Diğer"}
    assert set(edges["method"]) == set(METHODS)


@needs_output
@pytest.mark.parametrize("method", METHODS)
def test_km_by_group_matches_analysis_json(edges, method):
    analysis = json.loads((OUTPUTS / "analysis.json").read_text(encoding="utf-8"))
    rows = edges[edges["method"] == method]
    for group, km in analysis["road_type_km"][method].items():
        got = rows.loc[rows["road_group"] == group, "length_m"].sum() / 1000
        assert got == pytest.approx(km, abs=0.02)


@needs_output
@pytest.mark.parametrize("method", METHODS)
def test_total_length_matches_route_cost(edges, method):
    routes = json.loads((OUTPUTS / "routes.json").read_text(encoding="utf-8"))
    rows = edges[edges["method"] == method].sort_values("seq")
    assert rows["seq"].tolist() == list(range(1, len(rows) + 1))
    assert rows["length_m"].sum() == pytest.approx(routes[method]["cost_m"], abs=50)
