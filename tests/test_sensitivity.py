"""Adım 4.3: duyarlılık analizi (sensitivity.py)."""

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from sensitivity import SEEDS, TIME_LIMITS_S, compare_methods, summarize  # noqa: E402

OUTPUTS = ROOT / "outputs"
CSV = OUTPUTS / "sensitivity.csv"


def small_matrix(n=10, seed=0):
    xy = np.random.default_rng(seed).uniform(0, 5000, size=(n, 2))
    d = np.hypot(xy[:, None, 0] - xy[None, :, 0], xy[:, None, 1] - xy[None, :, 1])
    return np.rint(d).astype(np.int64)


def test_compare_methods_is_consistent_on_small_matrix():
    row = compare_methods(small_matrix(), time_limit_s=1)
    assert row["stops"] == 9
    assert row["returns_to_depot"]
    assert row["ortools_status"] == 1  # ROUTING_SUCCESS
    expected = 100 * (row["nn_km"] - row["ortools_km"]) / row["nn_km"]
    assert row["diff_pct"] == pytest.approx(expected, abs=0.05)


def test_summarize_groups_by_experiment():
    table = pd.DataFrame(
        {
            "experiment": ["seed", "seed", "seed", "time_limit"],
            "diff_pct": [10.0, 20.0, 30.0, 15.0],
            "ortools_km": [50.0, 60.0, 70.0, 58.0],
        }
    )
    result = summarize(table)
    assert result["seed"]["n"] == 3
    assert result["seed"]["diff_pct"] == {"min": 10.0, "median": 20.0, "max": 30.0}
    assert result["time_limit"]["ortools_km"]["median"] == 58.0


def test_decided_parameters():
    assert TIME_LIMITS_S == [10, 30, 120]
    assert SEEDS == list(range(42, 62)) and len(SEEDS) == 20


# --- Gerçek çıktı (sensitivity.csv, python src/sensitivity.py çalıştırıldıktan sonra) ---

needs_output = pytest.mark.skipif(not CSV.exists(), reason="sensitivity.csv henüz üretilmedi")


@pytest.fixture(scope="module")
def table():
    return pd.read_csv(CSV)


@needs_output
def test_experiments_are_complete(table):
    time_rows = table[table["experiment"] == "time_limit"]
    seed_rows = table[table["experiment"] == "seed"]
    assert time_rows["time_limit_s"].tolist() == TIME_LIMITS_S
    assert (time_rows["seed"] == 42).all()
    assert seed_rows["seed"].tolist() == SEEDS


@needs_output
def test_all_tours_are_complete_and_solved(table):
    assert (table["stops"] == 35).all()
    assert table["returns_to_depot"].all()
    assert (table["ortools_status"] == 1).all()


@needs_output
def test_diff_pct_matches_distances(table):
    expected = 100 * (table["nn_km"] - table["ortools_km"]) / table["nn_km"]
    assert (abs(table["diff_pct"] - expected) <= 0.01).all()


@needs_output
def test_nearest_neighbor_is_deterministic_and_matches_earlier_runs(table):
    # En yakın komşu zamandan bağımsız: tüm süre sınırlarında ve comparison.csv'de aynı
    time_rows = table[table["experiment"] == "time_limit"]
    assert time_rows["nn_km"].nunique() == 1
    comparison = pd.read_csv(OUTPUTS / "comparison.csv").set_index("seed")
    seed_rows = table[table["experiment"] == "seed"].set_index("seed")
    for seed in comparison.index:
        assert seed_rows.loc[seed, "nn_km"] == pytest.approx(comparison.loc[seed, "nn_km"], abs=0.001)
