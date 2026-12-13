"""RouteLab - adım 3: rota geometrisi, GeoJSON çıktısı ve mekânsal analizler."""

import json
import sys
import time
from datetime import datetime, timezone
from importlib.metadata import version

import geopandas as gpd
import networkx as nx
import numpy as np
import pandas as pd
from shapely.geometry import LineString

from network import (
    SNAP_THRESHOLD_M,
    generate_points,
    get_building_points,
    get_study_area,
    snap_points,
)
from routing import (
    OUTPUT_DIR,
    TIME_LIMIT_S,
    best_edge,
    build_distance_matrix,
    load_inputs,
    nearest_neighbor,
    solve_ortools,
    to_int_matrix,
    tour_cost,
)

CRS_GEO = "EPSG:4326"
METHODS = ["nearest_neighbor", "ortools"]
MIN_STRAIGHT_M = 200
SEEDS = [42, 43, 44, 45, 46]

# Analiz tercihi olan gruplama; OSM'nin resmî sınıflaması değildir
ROAD_GROUPS = {
    "motorway": "Ana yollar",
    "trunk": "Ana yollar",
    "primary": "Ana yollar",
    "secondary": "Ana yollar",
    "tertiary": "Bağlantı yolları",
    "unclassified": "Bağlantı yolları",
    "residential": "Yerel yollar",
    "living_street": "Yerel yollar",
    "service": "Servis yolları",
}


def route_edges(G, tour, nodes):
    """Turdaki her ayak için kullanılan (u, v, veri) kenarlarını döndürür."""
    legs = []
    for a, b in zip(tour[:-1], tour[1:]):
        path = nx.shortest_path(G, nodes[a], nodes[b], weight="length")
        # İki durak aynı düğümdeyse yol tek düğümdür, ayak boş kalır
        legs.append([(u, v, best_edge(G, u, v)[1]) for u, v in zip(path[:-1], path[1:])])
    return legs


def edge_line(G, u, v, data):
    """Kenarın geometrisi; yoksa uç düğümler arasındaki doğru parçası."""
    if "geometry" in data:
        return data["geometry"]
    return LineString([(G.nodes[u]["x"], G.nodes[u]["y"]), (G.nodes[v]["x"], G.nodes[v]["y"])])


def route_line(G, legs):
    """Kenar geometrilerini sırayla birleştirir (metrik CRS)."""
    coords = []
    for leg in legs:
        for u, v, data in leg:
            part = list(edge_line(G, u, v, data).coords)
            if coords and coords[-1] == part[0]:
                part = part[1:]
            coords.extend(part)
    return LineString(coords)


def edge_length_sum(legs):
    return sum(data["length"] for leg in legs for _, _, data in leg)


def road_group(highway):
    """highway listeyse ilk değer alınır; _link türleri ana sınıfıyla gruplanır."""
    if isinstance(highway, list):
        highway = highway[0]
    return ROAD_GROUPS.get(str(highway).removesuffix("_link"), "Diğer")


def km_by_road_group(legs):
    """Her geçiş ayrı sayılır: aynı yoldan iki kez geçilirse iki kez toplanır."""
    totals = dict.fromkeys([*ROAD_GROUPS.values(), "Diğer"], 0.0)
    for leg in legs:
        for _, _, data in leg:
            totals[road_group(data.get("highway"))] += data["length"] / 1000
    return totals


def snap_summary(distances):
    distances = np.asarray(distances, dtype=float)
    return {
        "min_m": float(distances.min()),
        "median_m": float(np.median(distances)),
        "max_m": float(distances.max()),
        "above_threshold": int((distances > SNAP_THRESHOLD_M).sum()),
        "threshold_m": SNAP_THRESHOLD_M,
    }


def detour_ratios(G, nodes, matrix):
    """Depodan teslimata: yol mesafesi / kuş uçuşu (eşleşmiş düğümler arasında)."""
    depot = G.nodes[nodes[0]]
    ratios, too_close = {}, []
    for point_id in range(1, len(nodes)):
        node = G.nodes[nodes[point_id]]
        straight = float(np.hypot(node["x"] - depot["x"], node["y"] - depot["y"]))
        if straight < MIN_STRAIGHT_M:
            too_close.append(point_id)
        else:
            ratios[point_id] = float(matrix[0, point_id] / straight)
    return ratios, too_close


def main():
    G, nodes = load_inputs()
    routes = json.loads((OUTPUT_DIR / "routes.json").read_text(encoding="utf-8"))
    matrix = np.loadtxt(OUTPUT_DIR / "distance_matrix.csv", delimiter=",", dtype=np.int64)
    points = gpd.read_file(OUTPUT_DIR / "delivery_points.geojson")

    ratios, too_close = detour_ratios(G, nodes, matrix)
    worst = max(ratios, key=ratios.get)
    values = list(ratios.values())
    results = {
        "snap_distance": snap_summary(points["snap_dist_m"]),
        "detour_ratio": {
            "n": len(values),
            "min": round(min(values), 2),
            "median": round(float(np.median(values)), 2),
            "max": round(max(values), 2),
            "max_point_id": worst,
            "excluded_under_200m": too_close,
        },
        "road_type_km": {},
    }

    for method in METHODS:
        legs = route_edges(G, routes[method]["tour"], nodes)
        line = route_line(G, legs)
        cost_m = routes[method]["cost_m"]
        edges_m = edge_length_sum(legs)
        deviation = 100 * abs(line.length - edges_m) / edges_m

        route = gpd.GeoDataFrame(
            [{"method": method, "cost_m": cost_m, "geometry_m": round(line.length, 1)}],
            geometry=[line],
            crs=G.graph["crs"],
        )
        route.to_crs(CRS_GEO).to_file(OUTPUT_DIR / f"{method}_route.geojson", driver="GeoJSON")
        results["road_type_km"][method] = {
            group: round(km, 3) for group, km in km_by_road_group(legs).items()
        }

        print(
            f"{method}: matris {cost_m / 1000:.2f} km, kenar toplamı {edges_m / 1000:.2f} km, "
            f"geometri {line.length / 1000:.2f} km (sapma %{deviation:.3f})"
        )

    (OUTPUT_DIR / "analysis.json").write_text(
        json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    snap, detour = results["snap_distance"], results["detour_ratio"]
    print(
        f"Eşleşme (m): min {snap['min_m']:.1f}, medyan {snap['median_m']:.1f}, "
        f"maks {snap['max_m']:.1f}, eşik üstü {snap['above_threshold']}"
    )
    print(
        f"Dolambaç oranı ({detour['n']} nokta): min {detour['min']}, medyan {detour['median']}, "
        f"maks {detour['max']} (nokta {detour['max_point_id']}), 200 m altı: {too_close}"
    )
    for method, groups in results["road_type_km"].items():
        print(f"{method} yol türü (km): " + ", ".join(f"{g} {km:.2f}" for g, km in groups.items()))


def compare_seeds():
    """Her tohum için yeni nokta kümesi üretip iki yöntemi karşılaştırır."""
    G, _ = load_inputs()
    pool = get_building_points(get_study_area())
    rows = []
    for seed in SEEDS:
        points = snap_points(G, generate_points(pool, seed=seed))
        matrix = to_int_matrix(build_distance_matrix(G, [int(n) for n in points["node"]]))

        start = time.perf_counter()
        nn_tour = nearest_neighbor(matrix)
        nn_time = time.perf_counter() - start

        start = time.perf_counter()
        or_tour, _, status = solve_ortools(matrix, time_limit_s=TIME_LIMIT_S)
        or_time = time.perf_counter() - start

        nn_cost, or_cost = tour_cost(matrix, nn_tour), tour_cost(matrix, or_tour)
        rows.append(
            {
                "seed": seed,
                "nn_km": round(nn_cost / 1000, 3),
                "ortools_km": round(or_cost / 1000, 3),
                "diff_pct": round(100 * (nn_cost - or_cost) / nn_cost, 2),
                "nn_time_s": round(nn_time, 4),
                "ortools_time_s": round(or_time, 2),
                "time_limit_s": TIME_LIMIT_S,
                "ortools_status": status,
                "stops": len(set(or_tour)) - 1,
                "returns_to_depot": or_tour[0] == or_tour[-1] == 0,
                "suspicious_points": int(points["suspicious"].sum()),
                "shared_node_points": int(points["shared_node"].sum()),
            }
        )
        print(
            f"tohum {seed}: NN {nn_cost / 1000:.2f} km, OR-Tools {or_cost / 1000:.2f} km, "
            f"fark %{rows[-1]['diff_pct']:.1f}, şüpheli {rows[-1]['suspicious_points']}"
        )

    table = pd.DataFrame(rows)
    table.to_csv(OUTPUT_DIR / "comparison.csv", index=False)
    diff = table["diff_pct"]
    summary = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "seeds": SEEDS,
        "packages": {p: version(p) for p in ["osmnx", "networkx", "numpy", "ortools"]},
        "diff_pct": {"min": diff.min(), "median": diff.median(), "max": diff.max()},
    }
    (OUTPUT_DIR / "comparison_summary.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    print(f"Fark: min %{diff.min():.1f}, medyan %{diff.median():.1f}, maks %{diff.max():.1f}")


if __name__ == "__main__":
    if "seeds" in sys.argv[1:]:
        compare_seeds()
    else:
        main()
