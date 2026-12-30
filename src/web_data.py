"""RouteLab - etkileşimli sayfanın verisi (outputs/web_data.json).

Rotaları yeniden çözmez: kayıtlı durak sıralarını okur, her ayağın yol
geometrisini ağdan çıkarır. Ağ, turlar üretildikten sonra değiştiyse uzunluklar
tutmaz ve betik hata verir.
"""

import json

import geopandas as gpd

from analysis import METHODS, edge_line, route_edges
from matching import attach_points
from network import CRS_GEO, CRS_METRIC, load_or_build_network
from routing import OUTPUT_DIR

SCENARIOS = {
    "synthetic": ("Sentetik noktalar", "delivery_points.geojson", "routes.json"),
    "pharmacy": ("OSM eczaneleri", "pharmacy_points.geojson", "pharmacy_routes.json"),
}


def to_latlon(lines):
    """Metrik CRS'teki çizgileri [[enlem, boylam], ...] listelerine çevirir."""
    if not lines:
        return []
    series = gpd.GeoSeries(lines, crs=CRS_METRIC).to_crs(CRS_GEO)
    return [[[round(y, 6), round(x, 6)] for x, y in line.coords] for line in series]


def build_legs(G, tour, nodes):
    """Ardışık her durak çifti için uzunluk (m) ve yol boyunca koordinatlar."""
    legs = []
    for a, b, edges in zip(tour[:-1], tour[1:], route_edges(G, tour, nodes)):
        parts = to_latlon([edge_line(G, u, v, data) for u, v, data in edges])
        path = []
        for part in parts:
            path.extend(part[1:] if path and path[-1] == part[0] else part)
        length = sum(data["length"] for _, _, data in edges)
        legs.append({"from": a, "to": b, "length_m": round(float(length), 1), "path": path})
    return legs


def build_scenario(G, label, points, routes):
    """Bir senaryonun duraklarını ve iki rotasını sayfa biçimine getirir.

    G durak düğümlerini içermeli (matching.attach_points).
    """
    points = points.sort_values("point_id", ignore_index=True)
    nodes = [int(node) for node in points["node"]]
    geographic = points.to_crs(CRS_GEO)

    # Durağın yoldaki yeri: haritada binadan yola bağlantı çizgisi için
    road = gpd.GeoSeries(
        gpd.points_from_xy([G.nodes[n]["x"] for n in nodes], [G.nodes[n]["y"] for n in nodes]),
        crs=CRS_METRIC,
    ).to_crs(CRS_GEO)

    stops = []
    for row, place in zip(geographic.itertuples(), road):
        pid = int(row.point_id)
        name = getattr(row, "name", None)
        if pid == 0:
            name = "Depo"
        elif not isinstance(name, str):
            name = f"Nokta {pid}"
        stops.append(
            {"id": pid, "name": name, "lat": round(row.geometry.y, 6), "lon": round(row.geometry.x, 6),
             "road": [round(place.y, 6), round(place.x, 6)]}
        )

    methods = {}
    for method in METHODS:
        route = routes[method]
        legs = build_legs(G, route["tour"], nodes)
        total = sum(leg["length_m"] for leg in legs)
        if abs(total - route["cost_m"]) > 0.005 * route["cost_m"]:
            raise ValueError(
                f"{label}/{method}: ayak toplamı {total:.0f} m, kayıtlı maliyet {route['cost_m']} m. "
                "Ağ dosyası turlardan sonra değişmiş olabilir."
            )
        methods[method] = {"cost_m": route["cost_m"], "tour": route["tour"], "legs": legs}

    return {"label": label, "stops": stops, "routes": methods}


def main():
    G, _ = load_or_build_network()
    data = {}
    for key, (label, points_file, routes_file) in SCENARIOS.items():
        points = gpd.read_file(OUTPUT_DIR / points_file).to_crs(CRS_METRIC)
        routes = json.loads((OUTPUT_DIR / routes_file).read_text(encoding="utf-8"))
        stops_graph, _ = attach_points(G, points)
        data[key] = build_scenario(stops_graph, label, points, routes)
        nn, ortools = (data[key]["routes"][m]["cost_m"] / 1000 for m in METHODS)
        print(f"{label}: en yakın komşu {nn:.2f} km, OR-Tools {ortools:.2f} km")

    path = OUTPUT_DIR / "web_data.json"
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Kaydedildi: {path} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
