"""RouteLab - adım 3: rota geometrisi (gerçek yol kenarlarından) ve GeoJSON çıktısı."""

import json

import geopandas as gpd
import networkx as nx
from shapely.geometry import LineString

from routing import OUTPUT_DIR, best_edge, load_inputs

CRS_GEO = "EPSG:4326"
METHODS = ["nearest_neighbor", "ortools"]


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


def main():
    G, nodes = load_inputs()
    routes = json.loads((OUTPUT_DIR / "routes.json").read_text(encoding="utf-8"))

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

        print(
            f"{method}: matris {cost_m / 1000:.2f} km, kenar toplamı {edges_m / 1000:.2f} km, "
            f"geometri {line.length / 1000:.2f} km (sapma %{deviation:.3f})"
        )


if __name__ == "__main__":
    main()
