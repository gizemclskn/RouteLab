"""Adım 2.1: maliyet-geometri tutarlılığı."""

import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from analysis import METHODS, edge_length_sum, route_edges, route_line  # noqa: E402
from routing import DATA_DIR, OUTPUT_DIR, load_inputs  # noqa: E402


@pytest.mark.skipif(
    not (DATA_DIR / "network.graphml").exists(), reason="data/network.graphml yok (git dışı)"
)
@pytest.mark.parametrize("method", METHODS)
def test_cost_matches_drawn_route(method):
    G, nodes = load_inputs()
    routes = json.loads((OUTPUT_DIR / "routes.json").read_text(encoding="utf-8"))
    tour = routes[method]["tour"]

    legs = route_edges(G, tour, nodes)
    edges_m = edge_length_sum(legs)

    # Matris tam sayıya yuvarlandığı için ayak başına en çok 0,5 m fark
    assert abs(routes[method]["cost_m"] - edges_m) <= 0.5 * len(legs)
    assert abs(route_line(G, legs).length - edges_m) <= 0.005 * edges_m
