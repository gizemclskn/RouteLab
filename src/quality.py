"""RouteLab - adım 4.1: eşleşme kalitesi (kenar uzaklığı, fazla kayma, düğüm yol sınıfı)."""

import numpy as np
import geopandas as gpd
import osmnx as ox

from network import OUTPUT_DIR, DATA_DIR

# Karar (Bölüm 16): hızlı yol = motorway, trunk ve bunların _link türleri
FAST_HIGHWAYS = {"motorway", "trunk", "motorway_link", "trunk_link"}


def edge_distances(G, points):
    """Her noktanın en yakın kenara (geometrisine) olan uzaklığı, metre.

    points, G ile aynı metrik CRS'te olmalı. Geometrisi olmayan kenarlar
    uç düğümleri arasındaki doğru parçası sayılır (osmnx bunu kendisi yapar).
    """
    edges = ox.graph_to_gdfs(G, nodes=False)
    _, nearest = edges.sindex.nearest(points.geometry, return_all=False, return_distance=True)
    return np.asarray(nearest, dtype=float)


def node_highways(G, node):
    """Düğüme değen (giren ve çıkan) tüm kenarların ham `highway` değerleri.

    OSMnx'te highway bazen liste olur; hepsi düzleştirilir. Sıralı ve tekrarsız.
    """
    found = set()
    for _, _, data in list(G.out_edges(node, data=True)) + list(G.in_edges(node, data=True)):
        value = data.get("highway")
        if isinstance(value, list):
            found.update(str(v) for v in value)
        elif value is not None:
            found.add(str(value))
    return sorted(found)


def is_fast_node(highways):
    """Değen kenarlardan herhangi biri hızlı yol türündeyse True."""
    return any(h in FAST_HIGHWAYS for h in highways)


def add_quality(G, points):
    """Noktalara kenar uzaklığı, fazla kayma ve düğüm yol sınıfı alanlarını ekler.

    points: metrik CRS, `node` ve `snap_dist_m` sütunlu (network.snap_points çıktısı).
    snap_excess_m = snap_dist_m - edge_dist_m: noktanın düğüme, en yakın yola göre
    ne kadar fazla kaydığı. Teoride >= 0'dır; kayan nokta farkı 0'a çekilir.
    """
    result = points.copy()
    result["edge_dist_m"] = np.round(edge_distances(G, result), 2)
    result["snap_excess_m"] = np.round(
        np.maximum(result["snap_dist_m"] - result["edge_dist_m"], 0.0), 2
    )
    highways = [node_highways(G, int(node)) for node in result["node"]]
    result["node_highways"] = [";".join(h) for h in highways]
    result["node_is_fast"] = [is_fast_node(h) for h in highways]
    return result


def print_report(points):
    excess = points["snap_excess_m"]
    print(
        f"Düğüm uzaklığı (m): medyan {points['snap_dist_m'].median():.1f}, "
        f"maks {points['snap_dist_m'].max():.1f}"
    )
    print(
        f"Kenar uzaklığı (m): medyan {points['edge_dist_m'].median():.1f}, "
        f"maks {points['edge_dist_m'].max():.1f}"
    )
    print(f"Fazla kayma (m): medyan {excess.median():.1f}, maks {excess.max():.1f}")
    fast = points[points["node_is_fast"]]
    print(f"Hızlı yol düğümüne bağlı nokta: {len(fast)} / {len(points)}")
    for row in fast.itertuples():
        print(f"  nokta {row.point_id}: {row.node_highways} (fazla kayma {row.snap_excess_m:.1f} m)")


def main():
    G = ox.load_graphml(DATA_DIR / "network.graphml")
    points = gpd.read_file(OUTPUT_DIR / "delivery_points.geojson").sort_values("point_id")
    metric = add_quality(G, points.to_crs(G.graph["crs"]))

    metric.to_crs(points.crs).to_file(OUTPUT_DIR / "delivery_points.geojson", driver="GeoJSON")
    columns = [
        "point_id", "type", "osm_id", "node", "snap_dist_m", "edge_dist_m",
        "snap_excess_m", "node_highways", "node_is_fast",
    ]
    metric[columns].to_csv(OUTPUT_DIR / "match_quality.csv", index=False)
    print_report(metric)


if __name__ == "__main__":
    main()
