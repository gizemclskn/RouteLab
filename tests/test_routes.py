import sys
from itertools import permutations
from pathlib import Path

import networkx as nx
import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from routing import (  # noqa: E402
    best_edge,
    build_distance_matrix,
    nearest_neighbor,
    solve_ortools,
    tour_cost,
)


def small_graph():
    """1 -> 2 -> 3 -> 1 tek yönlü halka; 1 -> 2 arasında paralel kenarlar."""
    G = nx.MultiDiGraph()
    G.add_edge(1, 2, key=0, length=150.0)
    G.add_edge(1, 2, key=1, length=100.0)
    G.add_edge(1, 2, key=2, length=100.0)
    G.add_edge(2, 3, length=200.0)
    G.add_edge(3, 1, length=300.0)
    return G


def test_parallel_edge_rule():
    key, data = best_edge(small_graph(), 1, 2)
    assert key == 1
    assert data["length"] == 100.0


def test_matrix_is_directed_and_valid():
    matrix = build_distance_matrix(small_graph(), [1, 2, 3])
    assert np.all(np.diag(matrix) == 0)
    assert np.isfinite(matrix).all() and (matrix >= 0).all()
    assert matrix[0, 1] == 100.0
    assert matrix[1, 0] == 500.0


def test_same_node_stops_have_zero_distance():
    matrix = build_distance_matrix(small_graph(), [1, 1])
    assert np.all(matrix == 0)


def test_unreachable_stop_raises():
    G = small_graph()
    G.add_node(4)
    with pytest.raises(ValueError):
        build_distance_matrix(G, [1, 4])


def asymmetric_matrix():
    """1 depo + 5 nokta, sabit tohumla asimetrik maliyetler."""
    matrix = np.random.default_rng(7).integers(1, 100, size=(6, 6))
    np.fill_diagonal(matrix, 0)
    return matrix


def assert_complete_tour(tour, n):
    assert tour[0] == 0 and tour[-1] == 0
    assert sorted(tour[:-1]) == list(range(n))


def test_nearest_neighbor_visits_every_stop_once():
    assert_complete_tour(nearest_neighbor(asymmetric_matrix()), 6)


def test_ortools_finds_optimum_on_small_matrix():
    matrix = asymmetric_matrix()
    best = min(tour_cost(matrix, [0, *p, 0]) for p in permutations(range(1, 6)))
    tour, objective, _ = solve_ortools(matrix, time_limit_s=2)
    assert_complete_tour(tour, 6)
    assert tour_cost(matrix, tour) == objective == best
