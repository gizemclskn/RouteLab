"""RouteLab - statik Folium haritası (outputs/map.html).

Yayındaki etkileşimli sayfa index.html'dir; bu betik onun üzerine yazmaz.
"""

import json
from pathlib import Path

import folium
import geopandas as gpd

ROOT = Path(__file__).resolve().parent
OUTPUT_DIR = ROOT / "outputs"

ROUTES = {
    "nearest_neighbor": ("En yakın komşu", "#d95f02"),
    "ortools": ("OR-Tools", "#1f6fb2"),
}


def visit_order(tour):
    """point_id -> turdaki ziyaret sırası."""
    return {point_id: order for order, point_id in enumerate(tour[:-1])}


def build_map(output_dir=OUTPUT_DIR):
    routes = json.loads((output_dir / "routes.json").read_text(encoding="utf-8"))
    points = gpd.read_file(output_dir / "delivery_points.geojson")
    orders = {method: visit_order(routes[method]["tour"]) for method in ROUTES}

    min_lon, min_lat, max_lon, max_lat = points.total_bounds
    fmap = folium.Map(tiles="OpenStreetMap")

    for method, (label, color) in ROUTES.items():
        km = routes[method]["cost_m"] / 1000
        layer = folium.FeatureGroup(name=f"{label} ({km:.2f} km)", show=method == "ortools")
        line = gpd.read_file(output_dir / f"{method}_route.geojson").geometry.iloc[0]
        folium.PolyLine(
            [(lat, lon) for lon, lat in line.coords], color=color, weight=4, opacity=0.8
        ).add_to(layer)
        layer.add_to(fmap)

    stops = folium.FeatureGroup(name="Depo ve teslimatlar")
    suspicious = folium.FeatureGroup(name="Şüpheli eşleşmeler")
    for row in points.itertuples():
        pid = int(row.point_id)
        name = "Depo" if pid == 0 else f"Nokta {pid}"
        text = f"{name}<br>Eşleşme: {row.snap_dist_m:.1f} m"
        if pid:
            text += "".join(
                f"<br>{ROUTES[m][0]} sırası: {orders[m][pid]}" for m in ROUTES
            )
        folium.CircleMarker(
            (row.geometry.y, row.geometry.x),
            radius=8 if pid == 0 else 5,
            color="#111111",
            fill=True,
            fill_color="#111111" if pid == 0 else "#ffffff",
            fill_opacity=1,
            tooltip=text,
        ).add_to(stops)
        if row.suspicious:
            folium.CircleMarker(
                (row.geometry.y, row.geometry.x), radius=11, color="#c0182b", tooltip=text
            ).add_to(suspicious)
    stops.add_to(fmap)
    suspicious.add_to(fmap)

    folium.LayerControl(collapsed=False).add_to(fmap)
    fmap.fit_bounds([(min_lat, min_lon), (max_lat, max_lon)])
    return fmap


def main():
    fmap = build_map()
    path = OUTPUT_DIR / "map.html"
    fmap.save(path)
    print(f"Harita kaydedildi: {path}")


if __name__ == "__main__":
    main()
