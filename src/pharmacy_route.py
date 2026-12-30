"""RouteLab - eczane senaryosu: temiz OSM eczanelerinden rota (B.4).

Sentetik senaryoyla aynı depo, ağ, nokta sayısı, tohumlar, süre sınırı ve
çözücüler kullanılır; yalnızca teslimat noktalarının kaynağı değişir.
Önce src/pharmacies.py çalıştırılmış olmalı.
"""

import json

import geopandas as gpd
import numpy as np
import pandas as pd
from shapely.geometry import Point

from analysis import METHODS, SEEDS, route_edges, route_line
from network import (
    CRS_GEO,
    CRS_METRIC,
    DEPOT_LAT,
    DEPOT_LON,
    N_POINTS,
    SEED,
    load_or_build_network,
    match_points,
)
from routing import (
    OUTPUT_DIR,
    TIME_LIMIT_S,
    build_distance_matrix,
    nearest_neighbor,
    solve_ortools,
    to_int_matrix,
    tour_cost,
)


def sample_pharmacies(pharmacies, seed=SEED, n=N_POINTS):
    """Depo (point_id=0) ve sabit tohumla seçilen n eczane (metrik CRS)."""
    pool = pharmacies.sort_values("osm_id", ignore_index=True)
    rng = np.random.default_rng(seed)
    chosen = pool.iloc[rng.choice(len(pool), size=n, replace=False)]

    depot = gpd.GeoSeries([Point(DEPOT_LON, DEPOT_LAT)], crs=CRS_GEO).to_crs(CRS_METRIC)
    records = [{"point_id": 0, "type": "depot", "osm_id": "way/85647851", "name": None}]
    for i, row in enumerate(chosen.itertuples(), start=1):
        records.append({"point_id": i, "type": "pharmacy", "osm_id": row.osm_id, "name": row.name})

    return gpd.GeoDataFrame(records, geometry=list(depot) + list(chosen.geometry), crs=CRS_METRIC)


def solve_scenario(G, points, time_limit_s=TIME_LIMIT_S):
    """İki yöntemi aynı matriste çözer; tur, maliyet ve rota çizgisini döndürür."""
    nodes = [int(node) if not isinstance(node, str) else node for node in points["node"]]
    matrix = to_int_matrix(build_distance_matrix(G, nodes))
    tours = {
        "nearest_neighbor": nearest_neighbor(matrix),
        "ortools": solve_ortools(matrix, time_limit_s)[0],
    }
    result = {}
    for method in METHODS:
        line = route_line(G, route_edges(G, tours[method], nodes))
        result[method] = {
            "tour": [int(stop) for stop in tours[method]],
            "cost_m": tour_cost(matrix, tours[method]),
            "geometry_m": round(float(line.length), 1),
            "line": line,
        }
    return result


def comparison_row(seed, result):
    nn = result["nearest_neighbor"]["cost_m"]
    ortools = result["ortools"]["cost_m"]
    return {
        "seed": seed,
        "nearest_neighbor_km": round(nn / 1000, 2),
        "ortools_km": round(ortools / 1000, 2),
        "diff_pct": round(100 * (nn - ortools) / nn, 1),
    }


def write_main_outputs(points, result):
    """Ana tohumun noktaları ve iki rotası (harita için)."""
    points.to_crs(CRS_GEO).to_file(OUTPUT_DIR / "pharmacy_points.geojson", driver="GeoJSON")
    for method in METHODS:
        data = result[method]
        route = gpd.GeoDataFrame(
            [{"method": method, "cost_m": data["cost_m"], "geometry_m": data["geometry_m"]}],
            geometry=[data["line"]],
            crs=CRS_METRIC,
        )
        route.to_crs(CRS_GEO).to_file(
            OUTPUT_DIR / f"pharmacy_{method}_route.geojson", driver="GeoJSON"
        )
    routes = {
        method: {key: value for key, value in result[method].items() if key != "line"}
        for method in METHODS
    }
    (OUTPUT_DIR / "pharmacy_routes.json").write_text(
        json.dumps(routes, indent=2), encoding="utf-8"
    )


def main():
    G, _ = load_or_build_network()
    pharmacies = gpd.read_file(OUTPUT_DIR / "pharmacies_clean.geojson").to_crs(CRS_METRIC)

    rows = []
    for seed in SEEDS:
        print(f"Tohum {seed} çözülüyor (yaklaşık {TIME_LIMIT_S} sn)...", flush=True)
        stops_graph, points = match_points(G, sample_pharmacies(pharmacies, seed))
        result = solve_scenario(stops_graph, points)
        rows.append(comparison_row(seed, result))
        if seed == SEED:
            write_main_outputs(points, result)
            above = int(points["suspicious"].sum())
            shared = int(points["shared_node"].sum())

    table = pd.DataFrame(rows)
    table.to_csv(OUTPUT_DIR / "pharmacy_comparison.csv", index=False)

    print("\nEczane senaryosu:")
    print(table.to_string(index=False))
    print(f"Fark medyanı: %{table['diff_pct'].median():.1f}")
    print(f"Tohum {SEED}: 100 m üstü eşleşme {above}, durak paylaşan kayıt {shared}")

    synthetic = OUTPUT_DIR / "comparison.csv"
    if synthetic.exists():
        print("\nSentetik senaryo (karşılaştırma için):")
        print(pd.read_csv(synthetic).to_string(index=False))


if __name__ == "__main__":
    main()
