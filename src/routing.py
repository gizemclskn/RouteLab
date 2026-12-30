"""RouteLab - adım 2: mesafe matrisi, en yakın komşu ve OR-Tools."""

import json
import time
import warnings
from pathlib import Path

import geopandas as gpd
import networkx as nx
import numpy as np
import osmnx as ox
from ortools.constraint_solver import pywrapcp, routing_enums_pb2

from matching import attach_points

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "outputs"
TIME_LIMIT_S = 30


def best_edge(G, u, v):
    """u->v paralel kenarlarından en küçük length'li olanı (eşitlikte küçük key) seçer.

    Rota geometrisi ve yol türü analizi de bu fonksiyonu kullanacak.
    """
    key, data = min(G[u][v].items(), key=lambda item: (item[1]["length"], item[0]))
    return key, data


def build_distance_matrix(G, nodes):
    """Duraklar arası en kısa yol uzunlukları (metre, yönlü, ondalıklı)."""
    matrix = np.zeros((len(nodes), len(nodes)))
    unreachable = []
    for i, source in enumerate(nodes):
        lengths = nx.single_source_dijkstra_path_length(G, source, weight="length")
        for j, target in enumerate(nodes):
            if target in lengths:
                matrix[i, j] = lengths[target]
            else:
                unreachable.append((i, j))
    if unreachable:
        raise ValueError(f"Ulaşılamayan durak çiftleri: {unreachable}")
    return matrix


def to_int_matrix(matrix):
    """OR-Tools tam sayı ister; iki algoritma da bu matrisi kullanır."""
    return np.rint(matrix).astype(np.int64)


def tour_cost(matrix, tour):
    """Durak sırasının maliyetini matristen bağımsız olarak hesaplar."""
    return int(sum(matrix[a, b] for a, b in zip(tour[:-1], tour[1:])))


def nearest_neighbor(matrix):
    """Depodan başlar, her adımda en yakın ziyaret edilmemiş durağa gider."""
    tour, unvisited = [0], set(range(1, len(matrix)))
    while unvisited:
        current = tour[-1]
        # Eşit mesafede küçük indeks seçilir (tekrar üretilebilirlik)
        nxt = min(unvisited, key=lambda j: (matrix[current, j], j))
        tour.append(nxt)
        unvisited.remove(nxt)
    return tour + [0]


def solve_ortools(matrix, time_limit_s=TIME_LIMIT_S):
    """Süre sınırı içinde bulunan en iyi turu döndürür (optimum iddiası yok)."""
    manager = pywrapcp.RoutingIndexManager(len(matrix), 1, 0)
    routing = pywrapcp.RoutingModel(manager)

    def cost(from_index, to_index):
        return int(matrix[manager.IndexToNode(from_index), manager.IndexToNode(to_index)])

    routing.SetArcCostEvaluatorOfAllVehicles(routing.RegisterTransitCallback(cost))

    params = pywrapcp.DefaultRoutingSearchParameters()
    params.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    params.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    params.time_limit.FromSeconds(time_limit_s)

    solution = routing.SolveWithParameters(params)
    if solution is None:
        raise RuntimeError(f"OR-Tools çözüm bulamadı (durum kodu {routing.status()})")

    index, tour = routing.Start(0), []
    while not routing.IsEnd(index):
        tour.append(manager.IndexToNode(index))
        index = solution.Value(routing.NextVar(index))
    tour.append(manager.IndexToNode(index))
    return tour, int(solution.ObjectiveValue()), int(routing.status())


def load_inputs():
    """Kayıtlı eşleşmeleri ağa işler; duraklı ağı ve durak düğümlerini döndürür."""
    G = ox.load_graphml(DATA_DIR / "network.graphml")
    points = gpd.read_file(OUTPUT_DIR / "delivery_points.geojson").sort_values("point_id")
    G, nodes = attach_points(G, points)
    if nodes != [int(node) for node in points["node"]]:
        raise ValueError("Kayıtlı durak düğümleri ağla uyuşmuyor; src/network.py'yi yeniden çalıştırın")
    return G, nodes


def main():
    G, nodes = load_inputs()
    matrix = to_int_matrix(build_distance_matrix(G, nodes))
    np.savetxt(OUTPUT_DIR / "distance_matrix.csv", matrix, fmt="%d", delimiter=",")

    off_diagonal = matrix[~np.eye(len(nodes), dtype=bool)]
    asymmetry = np.abs(matrix - matrix.T)[np.triu_indices(len(nodes), k=1)]
    print(f"Matris: {matrix.shape[0]} x {matrix.shape[1]}")
    print(
        f"Mesafe (m): min {off_diagonal.min()}, "
        f"medyan {np.median(off_diagonal):.0f}, maks {off_diagonal.max()}"
    )
    print(f"Asimetri |D[i][j]-D[j][i]| (m): medyan {np.median(asymmetry):.0f}, maks {asymmetry.max()}")

    start = time.perf_counter()
    nn_tour = nearest_neighbor(matrix)
    nn_time = time.perf_counter() - start

    start = time.perf_counter()
    or_tour, or_objective, status = solve_ortools(matrix)
    or_time = time.perf_counter() - start

    nn_cost, or_cost = tour_cost(matrix, nn_tour), tour_cost(matrix, or_tour)
    if or_cost != or_objective:
        raise RuntimeError(f"Maliyet uyuşmuyor: {or_cost} != {or_objective}")
    if or_cost > nn_cost:
        warnings.warn("OR-Tools sonucu en yakın komşudan kötü")

    results = {
        "nearest_neighbor": {"tour": nn_tour, "cost_m": nn_cost, "time_s": round(nn_time, 4)},
        "ortools": {
            "tour": or_tour,
            "cost_m": or_cost,
            "time_s": round(or_time, 2),
            "time_limit_s": TIME_LIMIT_S,
            "status": status,
        },
    }
    (OUTPUT_DIR / "routes.json").write_text(json.dumps(results, indent=2), encoding="utf-8")

    print(f"En yakın komşu: {nn_cost / 1000:.2f} km")
    print(f"OR-Tools:       {or_cost / 1000:.2f} km (durum {status}, {or_time:.1f} sn)")
    print(f"Fark: %{100 * (nn_cost - or_cost) / nn_cost:.1f}")


if __name__ == "__main__":
    main()
