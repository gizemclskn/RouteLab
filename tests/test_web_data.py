"""Etkileşimli sayfa verisi (web_data.py), yapay ağla."""

import sys
from pathlib import Path

import geopandas as gpd
import networkx as nx
import pytest
from shapely.geometry import Point

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from web_data import build_scenario  # noqa: E402


def make_inputs():
    """Depo ve iki durak; 100 m aralıklı çift yönlü düz yol."""
    xs = [668000.0, 668100.0, 668200.0]
    G = nx.MultiDiGraph()
    for i, x in enumerate(xs):
        G.add_node(i, x=x, y=4542000.0)
    for a, b in [(0, 1), (1, 2)]:
        G.add_edge(a, b, length=100.0)
        G.add_edge(b, a, length=100.0)
    points = gpd.GeoDataFrame(
        {"point_id": [0, 1, 2], "name": [None, "A", None], "node": [0, 1, 2]},
        geometry=[Point(x, 4542000.0) for x in xs],
        crs="EPSG:32635",
    )
    route = {"tour": [0, 1, 2, 0], "cost_m": 400}
    return G, points, {"nearest_neighbor": route, "ortools": route}


def test_legs_follow_tour():
    G, points, routes = make_inputs()
    scenario = build_scenario(G, "test", points, routes)
    legs = scenario["routes"]["ortools"]["legs"]
    assert [(leg["from"], leg["to"]) for leg in legs] == [(0, 1), (1, 2), (2, 0)]
    assert sum(leg["length_m"] for leg in legs) == 400
    assert legs[2]["path"][0] == legs[1]["path"][-1]
    assert legs[2]["path"][-1] == legs[0]["path"][0]
    assert [stop["name"] for stop in scenario["stops"]] == ["Depo", "A", "Nokta 2"]


def test_changed_network_is_rejected():
    G, points, routes = make_inputs()
    routes["ortools"] = {"tour": [0, 1, 2, 0], "cost_m": 500}
    with pytest.raises(ValueError):
        build_scenario(G, "test", points, routes)
