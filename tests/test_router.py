"""Tarayıcıdaki rota hesabı (router.js) Python sonuçlarıyla aynı mı?"""

import json
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[1]
pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="node kurulu değil")


@pytest.fixture(scope="module")
def result():
    run = subprocess.run(
        ["node", str(ROOT / "tests" / "router_check.js")],
        capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert run.returncode == 0, run.stderr
    return json.loads(run.stdout)


def test_browser_distances_match_python_matrix(result):
    expected = np.loadtxt(ROOT / "outputs" / "distance_matrix.csv", delimiter=",")
    # Python matrisi tam metreye yuvarlanır; koordinat yuvarlaması da küçük pay ister
    assert np.abs(np.array(result["synthetic"]["matrix"]) - expected).max() <= 1.5


@pytest.mark.parametrize("scenario", ["synthetic", "pharmacy"])
def test_browser_stops_match_python_stops(result, scenario):
    data = json.loads((ROOT / "outputs" / "web_data.json").read_text(encoding="utf-8"))
    expected = np.array([stop["road"] for stop in data[scenario]["stops"]])
    assert np.abs(np.array(result[scenario]["roads"]) - expected).max() < 1e-5  # yaklaşık 1 m


@pytest.mark.parametrize("scenario", ["synthetic", "pharmacy"])
def test_optimized_tour_is_complete_continuous_and_short(result, scenario):
    data = result[scenario]
    assert data["order"][0] == 0 and sorted(data["order"]) == list(range(36))
    assert data["end_gap"] < 1e-6
    assert data["optimized_m"] <= 1.01 * data["ortools_m"]


def test_direction_and_stop_rules(result):
    small = result["small"]
    assert small["two_way"] == pytest.approx([320, 320], abs=1)
    there, back = small["one_way"]
    assert there == pytest.approx(700, abs=2)
    assert there + back == pytest.approx(800 + 1400 + 1100, abs=2)
    assert small["names"] == ["A", "B", "B"]  # en yakındaki otoyol seçilmez
    assert small["same"]["length_m"] == 0


def assert_valid(solved, matrix):
    for row in solved:
        order = row["order"]
        assert order[0] == 0 and sorted(order) == list(range(len(matrix))), row["id"]
        total = sum(matrix[a][b] for a, b in zip(order, [*order[1:], 0]))
        assert row["cost"] == pytest.approx(total), row["id"]


@pytest.mark.parametrize("scenario", ["synthetic", "pharmacy"])
def test_every_method_visits_all_stops_and_reports_its_true_length(result, scenario):
    data = result[scenario]
    assert_valid(data["solved"], data["matrix"])
    cost = {row["id"]: row["cost"] for row in data["solved"]}
    assert cost["iterated"] <= cost["multi_start"] <= min(cost["nearest"], cost["insertion"])
    assert cost["two_opt"] <= cost["nearest"]


def test_nearest_neighbor_matches_python(result):
    routes = json.loads((ROOT / "outputs" / "routes.json").read_text(encoding="utf-8"))
    solved = {row["id"]: row for row in result["synthetic"]["solved"]}
    assert [*solved["nearest"]["order"], 0] == routes["nearest_neighbor"]["tour"]


def test_exact_method_finds_the_true_optimum(result):
    for case in result["random"]:
        assert_valid(case["solved"], case["matrix"])
        cost = {row["id"]: row["cost"] for row in case["solved"]}
        assert cost["exact"] == pytest.approx(case["best"])
        assert min(cost.values()) == cost["exact"]
