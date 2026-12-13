"""RouteLab - adım 2: paralel kenar kuralı ve yol mesafesi matrisi."""

from pathlib import Path

import geopandas as gpd
import networkx as nx
import numpy as np
import osmnx as ox

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "outputs"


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


def load_inputs():
    G = ox.load_graphml(DATA_DIR / "network.graphml")
    points = gpd.read_file(OUTPUT_DIR / "delivery_points.geojson").sort_values("point_id")
    return G, [int(node) for node in points["node"]]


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


if __name__ == "__main__":
    main()
