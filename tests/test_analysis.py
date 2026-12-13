"""Adım 2.2: analiz testleri."""

import json
import sys
from pathlib import Path

import networkx as nx
import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from analysis import METHODS, detour_ratios, km_by_road_group, road_group  # noqa: E402
from routing import OUTPUT_DIR  # noqa: E402


def test_road_groups():
    assert road_group("primary_link") == "Ana yollar"
    assert road_group(["residential", "service"]) == "Yerel yollar"
    assert road_group("busway") == "Diğer"
    assert road_group(None) == "Diğer"


def test_repeated_edge_is_counted_each_time():
    edge = (1, 2, {"length": 500.0, "highway": "service"})
    assert km_by_road_group([[edge], [edge]])["Servis yolları"] == 1.0


def test_detour_ratio_excludes_close_points():
    G = nx.MultiDiGraph()
    G.add_node(1, x=0.0, y=0.0)
    G.add_node(2, x=300.0, y=400.0)
    G.add_node(3, x=100.0, y=0.0)
    matrix = np.array([[0, 750, 100], [0, 0, 0], [0, 0, 0]])
    ratios, too_close = detour_ratios(G, [1, 2, 3], matrix)
    assert ratios == {1: 1.5}
    assert too_close == [2]


@pytest.mark.parametrize("method", METHODS)
def test_road_type_km_sums_to_route_km(method):
    analysis = json.loads((OUTPUT_DIR / "analysis.json").read_text(encoding="utf-8"))
    routes = json.loads((OUTPUT_DIR / "routes.json").read_text(encoding="utf-8"))
    total_km = sum(analysis["road_type_km"][method].values())
    # Gruplar 1 m'ye, matris ayakları 0,5 m'ye yuvarlanır
    tolerance_km = (0.5 * (len(routes[method]["tour"]) - 1) + 5) / 1000
    assert abs(total_km - routes[method]["cost_m"] / 1000) <= tolerance_km
