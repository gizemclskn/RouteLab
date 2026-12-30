"""RouteLab - eski (en yakın düğüm) ve yeni (en yakın kenar) eşleştirmenin kıyası.

1) Doğruluk: OSM'de adresi (addr:street) yazılı binalarda durak, adres sokağının binaya
   en yakın noktasından kaç metre uzakta ve o sokağın üzerinde mi? Adres eşleştirmede
   kullanılmadığı için bağımsız bir ölçüttür.
2) Rota: aynı nokta kümelerinin iki yöntemle km'leri. Eski yöntemin sonuçları
   *_node.csv dosyalarında saklıdır (aynı ağ, bina havuzu, tohumlar ve süre sınırı).
"""

import json

import geopandas as gpd
import osmnx as ox
import pandas as pd
from shapely.geometry import Point
from shapely.ops import nearest_points, unary_union

from matching import as_set, edge_line, match_edges, nearest_nodes
from network import BUILDING_SNAPSHOT, CRS_METRIC, get_study_area, use_snapshot
from routing import DATA_DIR, OUTPUT_DIR

SUFFIXES = {
    "sokağı": "sokak", "sk": "sokak", "sok": "sokak",
    "caddesi": "cadde", "cd": "cadde", "cad": "cadde",
    "bulvarı": "bulvar", "blv": "bulvar",
}


def normalize_street(name):
    """Türkçe küçük harf; Sokağı/Sk., Caddesi/Cd. gibi yazım farkları birleşir."""
    words = str(name).replace("I", "ı").replace("İ", "i").lower().replace(".", " ").split()
    return " ".join(SUFFIXES.get(word, word) for word in words)


def street_names(data):
    return {normalize_street(name) for name in as_set(data.get("name"))}


def addressed_buildings(known_streets):
    """Adres sokağı yol ağında bulunan binaların temsilî noktaları."""
    use_snapshot(BUILDING_SNAPSHOT)
    area = get_study_area()
    features = ox.features.features_from_polygon(area, tags={"building": True})
    keep = features.geom_type.isin(["Polygon", "MultiPolygon"]) & features["addr:street"].notna()
    features = features[keep].sort_index().to_crs(CRS_METRIC)
    streets = features["addr:street"].map(normalize_street)
    points = gpd.GeoDataFrame(
        {"street": streets.values}, geometry=features.representative_point().values, crs=CRS_METRIC
    )
    return points[points["street"].isin(known_streets)].reset_index(drop=True)


def address_agreement(G, points):
    """Durağın adres sokağına göre hatası (m) ve sokak adı uyumu, iki yöntem için.

    Ad uyumu düğüm yöntemini kayırır: kavşak, değdiği bütün sokakların adını taşır ve
    durağın binaya uzaklığı hesaba girmez. Bu yüzden asıl ölçüt metre cinsinden hatadır.
    """
    nodes, node_dist = nearest_nodes(G, points)
    at_node = {}
    for node in set(nodes):
        edges = [*G.out_edges(node, data=True), *G.in_edges(node, data=True)]
        at_node[node] = set().union(*(street_names(data) for _, _, data in edges))
    matched = match_edges(G, points)
    old = [street in at_node[node] for street, node in zip(points["street"], nodes)]
    new = [
        row.street in street_names(G.edges[row.match_u, row.match_v, row.match_key])
        for row in matched.itertuples()
    ]
    table = pd.DataFrame({"old": old, "new": new})

    lines = {}
    for u, v, data in G.edges(data=True):
        for name in street_names(data):
            lines.setdefault(name, []).append(edge_line(G, u, v, data))
    streets = {name: unary_union(lines[name]) for name in set(points["street"])}
    errors = {"node": [], "edge": []}
    for row, node in zip(matched.itertuples(), nodes):
        front = nearest_points(streets[row.street], row.geometry)[0]
        line = edge_line(G, row.match_u, row.match_v, G.edges[row.match_u, row.match_v, row.match_key])
        errors["node"].append(front.distance(Point(G.nodes[node]["x"], G.nodes[node]["y"])))
        errors["edge"].append(front.distance(line.interpolate(row.match_fraction, normalized=True)))
    errors = pd.DataFrame(errors)

    return {
        "stop_error_m": {
            method: {
                "median": round(float(values.median()), 1),
                "p75": round(float(values.quantile(0.75)), 1),
                "p90": round(float(values.quantile(0.90)), 1),
                "within_10m_pct": round(100 * float((values <= 10).mean()), 1),
            }
            for method, values in errors.items()
        },
        "edge_closer": int((errors["edge"] < errors["node"] - 1).sum()),
        "node_closer": int((errors["node"] < errors["edge"] - 1).sum()),
        "buildings": len(table),
        "node_correct": int(table["old"].sum()),
        "edge_correct": int(table["new"].sum()),
        "only_node_correct": int((table["old"] & ~table["new"]).sum()),
        "only_edge_correct": int((~table["old"] & table["new"]).sum()),
        "node_dist_median_m": round(float(pd.Series(node_dist).median()), 1),
        "edge_dist_median_m": round(float(matched["snap_dist_m"].median()), 1),
    }


def route_changes():
    """Aynı tohumlarda iki eşleştirmenin rota km'leri."""
    synthetic = [pd.read_csv(OUTPUT_DIR / f) for f in ("sensitivity_node.csv", "sensitivity.csv")]
    synthetic = [t[t["experiment"] == "seed"] for t in synthetic]
    pharmacy = [
        pd.read_csv(OUTPUT_DIR / f).rename(columns={"nearest_neighbor_km": "nn_km"})
        for f in ("pharmacy_comparison_node.csv", "pharmacy_comparison.csv")
    ]
    frames = []
    for scenario, (old, new) in {"synthetic": synthetic, "pharmacy": pharmacy}.items():
        columns = ["seed", "nn_km", "ortools_km", "diff_pct"]
        merged = old[columns].merge(new[columns], on="seed", suffixes=("_node", "_edge"))
        merged.insert(0, "scenario", scenario)
        frames.append(merged)
    table = pd.concat(frames, ignore_index=True)
    table["ortools_change_pct"] = (
        100 * (table["ortools_km_edge"] / table["ortools_km_node"] - 1)
    ).round(2)
    return table


def main():
    G = ox.load_graphml(DATA_DIR / "network.graphml")
    known = set().union(*(street_names(data) for _, _, data in G.edges(data=True)))
    agreement = address_agreement(G, addressed_buildings(known))
    (OUTPUT_DIR / "matching_accuracy.json").write_text(
        json.dumps(agreement, indent=2), encoding="utf-8"
    )
    print(json.dumps(agreement, indent=2))

    table = route_changes()
    table.to_csv(OUTPUT_DIR / "matching_comparison.csv", index=False)
    print(table.to_string(index=False))


if __name__ == "__main__":
    main()
