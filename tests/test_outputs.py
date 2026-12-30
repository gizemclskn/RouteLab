"""Adım 1.7: gerçek çıktılar üzerinde bütünlük ve tutarlılık testleri."""

import json
import sys
from pathlib import Path

import geopandas as gpd
import networkx as nx
import numpy as np
import osmnx as ox
import pandas as pd
import pytest
from shapely.geometry import Point

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from matching import attach_points  # noqa: E402
from network import CRS_METRIC, N_POINTS, SEED, generate_points  # noqa: E402
from routing import tour_cost  # noqa: E402

OUTPUTS = ROOT / "outputs"
GRAPH_PATH = ROOT / "data" / "network.graphml"
METHODS = ["nearest_neighbor", "ortools"]


@pytest.fixture(scope="module")
def points():
    return gpd.read_file(OUTPUTS / "delivery_points.geojson").sort_values("point_id")


@pytest.fixture(scope="module")
def matrix():
    return np.loadtxt(OUTPUTS / "distance_matrix.csv", delimiter=",", dtype=np.int64)


@pytest.fixture(scope="module")
def routes():
    return json.loads((OUTPUTS / "routes.json").read_text(encoding="utf-8"))


def test_points_are_complete_and_in_wgs84(points):
    assert points.crs.to_epsg() == 4326
    assert points["point_id"].tolist() == list(range(N_POINTS + 1))
    assert points["type"].tolist() == ["depot"] + ["delivery"] * N_POINTS


def test_saved_matrix_is_valid(matrix):
    assert matrix.shape == (N_POINTS + 1, N_POINTS + 1)
    assert np.all(np.diag(matrix) == 0)
    assert (matrix >= 0).all()


@pytest.mark.parametrize("method", METHODS)
def test_route_starts_at_depot_and_visits_every_stop_once(routes, method):
    tour = routes[method]["tour"]
    assert tour[0] == 0 and tour[-1] == 0
    assert sorted(tour[:-1]) == list(range(N_POINTS + 1))


@pytest.mark.parametrize("method", METHODS)
def test_reported_cost_matches_matrix(routes, matrix, method):
    assert tour_cost(matrix, routes[method]["tour"]) == routes[method]["cost_m"]


def test_same_seed_gives_same_points():
    index = pd.MultiIndex.from_tuples([("way", i) for i in range(200)])
    pool = gpd.GeoSeries(
        [Point(670000 + i, 4540000 + i) for i in range(200)], index=index, crs=CRS_METRIC
    )
    first, second = generate_points(pool, seed=SEED), generate_points(pool, seed=SEED)
    assert first["osm_id"].tolist() == second["osm_id"].tolist()
    assert first["osm_id"].tolist() != generate_points(pool, seed=SEED + 1)["osm_id"].tolist()


@pytest.mark.skipif(not GRAPH_PATH.exists(), reason="data/network.graphml yok (git dışı)")
def test_network_is_strongly_connected_and_contains_all_stops(points):
    G, _ = attach_points(ox.load_graphml(GRAPH_PATH), points)
    assert nx.is_strongly_connected(G)
    assert all(int(node) in G for node in points["node"])
