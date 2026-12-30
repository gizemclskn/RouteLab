"""RouteLab - adım 4.3: duyarlılık analizi (OR-Tools süre sınırı ve nokta kümesi sayısı)."""

import json
import os
import time
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime, timezone
from importlib.metadata import version

import osmnx as ox
import pandas as pd

from network import (
    SEED,
    generate_points,
    get_building_points,
    get_study_area,
    match_points,
)
from routing import (
    DATA_DIR,
    OUTPUT_DIR,
    TIME_LIMIT_S,
    build_distance_matrix,
    nearest_neighbor,
    solve_ortools,
    to_int_matrix,
    tour_cost,
)

# Kararlar (Bölüm 16): süre sınırları 10/30/120 sn (ana tohum), 20 nokta kümesi (42-61)
TIME_LIMITS_S = [10, 30, 120]
SEEDS = list(range(42, 62))


def compare_methods(matrix, time_limit_s):
    """Aynı matriste iki yöntemi çalıştırır; maliyetleri matristen yeniden hesaplar."""
    start = time.perf_counter()
    nn_tour = nearest_neighbor(matrix)
    nn_time = time.perf_counter() - start

    start = time.perf_counter()
    or_tour, or_objective, status = solve_ortools(matrix, time_limit_s=time_limit_s)
    or_time = time.perf_counter() - start

    nn_cost, or_cost = tour_cost(matrix, nn_tour), tour_cost(matrix, or_tour)
    if or_cost != or_objective:
        raise RuntimeError(f"Maliyet uyuşmuyor: {or_cost} != {or_objective}")
    return {
        "nn_km": round(nn_cost / 1000, 3),
        "ortools_km": round(or_cost / 1000, 3),
        "diff_pct": round(100 * (nn_cost - or_cost) / nn_cost, 2),
        "nn_time_s": round(nn_time, 4),
        "ortools_time_s": round(or_time, 2),
        "ortools_status": status,
        "stops": len(set(or_tour)) - 1,
        "returns_to_depot": or_tour[0] == or_tour[-1] == 0,
    }


def points_and_matrix(G, pool, seed):
    stops_graph, points = match_points(G, generate_points(pool, seed=seed))
    matrix = to_int_matrix(build_distance_matrix(stops_graph, [int(n) for n in points["node"]]))
    return points, matrix


def summarize(table):
    """Her deney için fark (%) ve OR-Tools km'sinin min, medyan, maks değerleri."""
    summary = {}
    for name, group in table.groupby("experiment"):
        summary[name] = {"n": int(len(group))}
        for column in ["diff_pct", "ortools_km"]:
            values = group[column]
            summary[name][column] = {
                "min": float(values.min()),
                "median": float(values.median()),
                "max": float(values.max()),
            }
    return summary


def main():
    G = ox.load_graphml(DATA_DIR / "network.graphml")
    pool = get_building_points(get_study_area())
    # 1) Süre sınırı: ana tohum, aynı nokta kümesi; 2) 20 tohum, varsayılan süre sınırı
    runs = [("time_limit", SEED, limit) for limit in TIME_LIMITS_S]
    runs += [("seed", seed, TIME_LIMIT_S) for seed in SEEDS]
    inputs = {seed: points_and_matrix(G, pool, seed) for seed in SEEDS}

    # OR-Tools süreyi sonuna kadar kullanır; çözümler çekirdek başına bir süreçte koşar
    rows = []
    with ProcessPoolExecutor(max_workers=min(4, os.cpu_count() or 1)) as executor:
        results = executor.map(
            compare_methods, [inputs[seed][1] for _, seed, _ in runs], [limit for *_, limit in runs]
        )
        for (experiment, seed, limit), row in zip(runs, results):
            points = inputs[seed][0]
            rows.append({"experiment": experiment, "seed": seed, "time_limit_s": limit, **row,
                         "suspicious_points": int(points["suspicious"].sum()),
                         "shared_node_points": int(points["shared_node"].sum())})
            print(f"tohum {seed}, {limit} sn: NN {row['nn_km']:.2f} km, "
                  f"OR-Tools {row['ortools_km']:.2f} km, fark %{row['diff_pct']:.1f}", flush=True)

    table = pd.DataFrame(rows)
    table.to_csv(OUTPUT_DIR / "sensitivity.csv", index=False)
    summary = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "time_limits_s": TIME_LIMITS_S,
        "seeds": SEEDS,
        "packages": {p: version(p) for p in ["osmnx", "networkx", "numpy", "ortools"]},
        "results": summarize(table),
    }
    (OUTPUT_DIR / "sensitivity_summary.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    for name, stats in summary["results"].items():
        d = stats["diff_pct"]
        print(f"{name}: fark min %{d['min']:.1f}, medyan %{d['median']:.1f}, maks %{d['max']:.1f}")


if __name__ == "__main__":
    main()
