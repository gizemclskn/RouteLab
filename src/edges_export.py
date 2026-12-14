"""RouteLab - adım 4.8: rota kenarları (yol türü alanlı) GeoJSON çıktısı."""

import json

import geopandas as gpd
import pandas as pd

from analysis import CRS_GEO, METHODS, ROAD_GROUPS, edge_line, road_group, route_edges
from routing import OUTPUT_DIR, load_inputs


def as_text(value):
    """OSMnx alanları bazen liste, bazen eksiktir; GeoJSON için tek metne çevirir."""
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return ""
    if isinstance(value, list):
        return ";".join(str(v) for v in value)
    return str(value)


def edge_rows(G, method, tour, nodes):
    """Turdaki her kenar geçişi için bir satır (aynı kenar iki kez geçilirse iki satır).

    leg: turdaki ayak sırası; from_point/to_point: ayağın başlangıç ve bitiş noktası;
    seq: rota boyunca kenar sırası; length_m: kenarın OSM uzunluğu (km analizleriyle aynı).
    """
    legs = route_edges(G, tour, nodes)
    rows, seq = [], 0
    for leg_index, (leg, start, end) in enumerate(zip(legs, tour[:-1], tour[1:]), start=1):
        for u, v, data in leg:
            seq += 1
            line = edge_line(G, u, v, data)
            rows.append(
                {
                    "method": method,
                    "seq": seq,
                    "leg": leg_index,
                    "from_point": start,
                    "to_point": end,
                    "highway": as_text(data.get("highway")),
                    "road_group": road_group(data.get("highway")),
                    "name": as_text(data.get("name")),
                    "length_m": round(float(data["length"]), 1),
                    "geom_length_m": round(line.length, 1),
                    "geometry": line,
                }
            )
    return rows


def main():
    G, nodes = load_inputs()
    routes = json.loads((OUTPUT_DIR / "routes.json").read_text(encoding="utf-8"))

    rows = []
    for method in METHODS:
        rows += edge_rows(G, method, routes[method]["tour"], nodes)

    edges = gpd.GeoDataFrame(rows, geometry="geometry", crs=G.graph["crs"]).to_crs(CRS_GEO)
    edges.to_file(OUTPUT_DIR / "route_edges.geojson", driver="GeoJSON")

    print(f"{len(edges)} kenar geçişi yazıldı")
    for method, group in edges.groupby("method"):
        km = (group.groupby("road_group")["length_m"].sum() / 1000).round(2)
        print(f"{method}: {len(group)} geçiş; " + ", ".join(f"{g} {v}" for g, v in km.items()))


if __name__ == "__main__":
    main()
