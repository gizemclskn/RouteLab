"""RouteLab - adım 1: çalışma alanı, tampon, yol ağı, güçlü bağlı bileşen."""

import json
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

import geopandas as gpd
import osmnx as ox

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
OUTPUT_DIR = ROOT / "outputs"

PLACES = ["Kadıköy, İstanbul, Türkiye", "Üsküdar, İstanbul, Türkiye"]
BUFFER_M = 1000
CRS_GEO = "EPSG:4326"
CRS_METRIC = "EPSG:32635"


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


def main():
    DATA_DIR.mkdir(exist_ok=True)
    OUTPUT_DIR.mkdir(exist_ok=True)

    G, stats = build_network()
    ox.save_graphml(G, DATA_DIR / "network.graphml")

    metadata = {
        "downloaded_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "places": PLACES,
        "buffer_m": BUFFER_M,
        "metric_crs": CRS_METRIC,
        "packages": {p: version(p) for p in ["osmnx", "networkx", "geopandas", "ortools"]},
        "network": stats,
    }
    (OUTPUT_DIR / "run_metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    node_loss = 100 * (1 - stats["nodes_after"] / stats["nodes_before"])
    edge_loss = 100 * (1 - stats["edges_after"] / stats["edges_before"])
    print(f"Düğüm: {stats['nodes_before']} -> {stats['nodes_after']} (kayıp %{node_loss:.2f})")
    print(f"Kenar: {stats['edges_before']} -> {stats['edges_after']} (kayıp %{edge_loss:.2f})")
    print(f"Ağ kaydedildi: {DATA_DIR / 'network.graphml'}")


if __name__ == "__main__":
    main()
