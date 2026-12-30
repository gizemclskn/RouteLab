"""RouteLab - adım 1: yol ağı, sentetik teslimat noktaları, ağa eşleştirme."""

import json
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

import geopandas as gpd
import numpy as np
import osmnx as ox
from shapely.geometry import Point

from matching import attach_points, match_edges, nearest_nodes

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "outputs"

PLACES = ["Kadıköy, İstanbul, Türkiye", "Üsküdar, İstanbul, Türkiye"]
BUFFER_M = 1000
CRS_GEO = "EPSG:4326"
CRS_METRIC = "EPSG:32635"

# PTT, Acıbadem Cad. No:133 | OSM way/85647851 | © OpenStreetMap contributors
DEPOT_LAT = 41.009137
DEPOT_LON = 29.049604

N_POINTS = 35
SEED = 42
SNAP_THRESHOLD_M = 100

# OSM'nin sabit anlık görüntüleri: yeniden indirmede de aynı ağ ve bina havuzu gelir
NETWORK_SNAPSHOT = "2026-12-12T18:17:12Z"
BUILDING_SNAPSHOT = "2026-12-13T14:05:48Z"


def use_snapshot(moment):
    """Sonraki Overpass sorgularını verilen andaki OSM verisine sabitler."""
    ox.settings.overpass_settings = (
        '[out:json][timeout:{timeout}][date:"' + moment + '"]{maxsize}'
    )


def get_study_area():
    """İlçe sınırlarının birleşimi (tamponsuz, EPSG:4326)."""
    districts = ox.geocode_to_gdf(PLACES)
    return districts.geometry.union_all()


def buffer_area(area, buffer_m=BUFFER_M):
    """Alanı metrik CRS'te tamponlayıp EPSG:4326'ya geri çevirir."""
    series = gpd.GeoSeries([area], crs=CRS_GEO).to_crs(CRS_METRIC)
    return series.buffer(buffer_m).to_crs(CRS_GEO).iloc[0]


def build_network():
    """Ağı indirir, projekte eder ve en büyük güçlü bağlı bileşene indirir."""
    polygon = buffer_area(get_study_area())
    use_snapshot(NETWORK_SNAPSHOT)
    # retain_all=True: "öncesi" sayıları hiçbir parça atılmadan raporlansın
    G = ox.graph_from_polygon(polygon, network_type="drive", retain_all=True)
    G = ox.projection.project_graph(G, to_crs=CRS_METRIC)
    G_scc = ox.truncate.largest_component(G, strongly=True)

    stats = {
        "nodes_before": G.number_of_nodes(),
        "edges_before": G.number_of_edges(),
        "nodes_after": G_scc.number_of_nodes(),
        "edges_after": G_scc.number_of_edges(),
    }
    return G_scc, stats


def load_or_build_network():
    """Kayıtlı ağ varsa onu okur, yoksa indirir (indirme tarihi korunur)."""
    graph_path = DATA_DIR / "network.graphml"
    meta_path = OUTPUT_DIR / "run_metadata.json"

    if graph_path.exists() and meta_path.exists():
        metadata = json.loads(meta_path.read_text(encoding="utf-8"))
        return ox.load_graphml(graph_path), metadata

    G, stats = build_network()
    ox.save_graphml(G, graph_path)
    metadata = {
        "downloaded_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "places": PLACES,
        "buffer_m": BUFFER_M,
        "metric_crs": CRS_METRIC,
        "network": stats,
    }
    return G, metadata


def get_building_points(area):
    """İlçe sınırları içindeki (tamponsuz) binaların temsilî noktaları."""
    use_snapshot(BUILDING_SNAPSHOT)
    features = ox.features.features_from_polygon(area, tags={"building": True})
    is_polygon = features.geom_type.isin(["Polygon", "MultiPolygon"])
    # Sabit sıralama: aynı veri + aynı tohum = aynı noktalar
    buildings = features[is_polygon].sort_index().to_crs(CRS_METRIC)
    points = buildings.geometry.representative_point()
    return points[points.within(gpd.GeoSeries([area], crs=CRS_GEO).to_crs(CRS_METRIC).iloc[0])]


def generate_points(building_points, seed=SEED, n=N_POINTS):
    """Depo (point_id=0) ve sabit tohumla seçilen n teslimat noktası."""
    rng = np.random.default_rng(seed)
    chosen = building_points.iloc[rng.choice(len(building_points), size=n, replace=False)]

    depot = gpd.GeoSeries([Point(DEPOT_LON, DEPOT_LAT)], crs=CRS_GEO).to_crs(CRS_METRIC)
    records = [{"point_id": 0, "type": "depot", "osm_id": "way/85647851"}]
    for i, (element, osm_id) in enumerate(chosen.index, start=1):
        records.append({"point_id": i, "type": "delivery", "osm_id": f"{element}/{osm_id}"})

    return gpd.GeoDataFrame(records, geometry=list(depot) + list(chosen), crs=CRS_METRIC)


def add_flags(points):
    points["suspicious"] = points["snap_dist_m"] > SNAP_THRESHOLD_M
    points["shared_node"] = points["node"].duplicated(keep=False)
    return points


def snap_points(G, points):
    """Eski yöntem (kıyas için): her noktayı en yakın düğüme eşleştirir."""
    result = points.copy()
    result["node"], result["snap_dist_m"] = nearest_nodes(G, points)
    return add_flags(result)


def match_points(G, points):
    """Noktaları en yakın uygun yol kenarına eşleştirir; (duraklı ağ, noktalar) döndürür.

    `node` yalnızca döndürülen ağda geçerlidir. snap_dist_m: noktanın yoldaki durağa
    uzaklığı; node_dist_m: eski yöntemdeki en yakın düğüme uzaklık.
    """
    result = match_edges(G, points)
    result["node_dist_m"] = nearest_nodes(G, points)[1]
    stops_graph, result["node"] = attach_points(G, result)
    return stops_graph, add_flags(result)


def print_report(points):
    dist = points["snap_dist_m"]
    depot = points.iloc[0]
    print(
        f"Eşleşme mesafesi (m): min {dist.min():.1f}, "
        f"medyan {dist.median():.1f}, maks {dist.max():.1f}"
    )
    print(f"Depo eşleşme mesafesi: {depot['snap_dist_m']:.1f} m (düğüm {depot['node']})")
    print(f"{SNAP_THRESHOLD_M} m üstü (şüpheli): {int(points['suspicious'].sum())}")
    for row in points[points["suspicious"]].itertuples():
        print(f"  nokta {row.point_id} ({row.osm_id}): {row.snap_dist_m:.1f} m")
    shared = points[points["shared_node"]]
    print(f"Aynı durağı paylaşan nokta: {len(shared)}")
    for node, group in shared.groupby("node"):
        print(f"  düğüm {node}: noktalar {group['point_id'].tolist()}")


def main():
    DATA_DIR.mkdir(exist_ok=True)
    OUTPUT_DIR.mkdir(exist_ok=True)

    G, metadata = load_or_build_network()
    stats = metadata["network"]

    building_points = get_building_points(get_study_area())
    _, points = match_points(G, generate_points(building_points))
    points.to_crs(CRS_GEO).to_file(OUTPUT_DIR / "delivery_points.geojson", driver="GeoJSON")

    metadata["packages"] = {
        p: version(p)
        for p in ["osmnx", "networkx", "geopandas", "numpy", "shapely", "ortools"]
    }
    metadata["points"] = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "seed": SEED,
        "n_deliveries": N_POINTS,
        "building_pool": len(building_points),
        "depot_lat_lon": [DEPOT_LAT, DEPOT_LON],
        "snap_threshold_m": SNAP_THRESHOLD_M,
        "matching": "nearest_edge",
    }
    (OUTPUT_DIR / "run_metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    node_loss = 100 * (1 - stats["nodes_after"] / stats["nodes_before"])
    edge_loss = 100 * (1 - stats["edges_after"] / stats["edges_before"])
    print(f"Düğüm: {stats['nodes_before']} -> {stats['nodes_after']} (kayıp %{node_loss:.2f})")
    print(f"Kenar: {stats['edges_before']} -> {stats['edges_after']} (kayıp %{edge_loss:.2f})")
    print(f"Bina havuzu: {len(building_points)}")
    print_report(points)


if __name__ == "__main__":
    main()
