"""RouteLab - adım 4.7: ilçe başına rota km'si (çakıştırma / overlay)."""

import json

import osmnx as ox
import pandas as pd

from analysis import METHODS, edge_line, route_edges
from network import PLACES
from routing import DATA_DIR, OUTPUT_DIR, load_inputs

OUTSIDE = "İlçe dışı"


def disjoint_districts(names, geometries):
    """Komşu ilçe sınırları çakışıyorsa ilk ilçe kalır, sonrakinden fazlalık çıkarılır.

    Böylece bir kenar parçası en fazla bir ilçeye yazılır ve toplam bozulmaz.
    """
    result, taken = {}, None
    for name, geometry in zip(names, geometries):
        result[name] = geometry if taken is None else geometry.difference(taken)
        taken = geometry if taken is None else taken.union(geometry)
    return result


def load_districts(crs):
    """PLACES sırasıyla ilçe poligonları (verilen metrik CRS'te, çakışmasız)."""
    gdf = ox.geocode_to_gdf(PLACES).to_crs(crs)
    names = [place.split(",")[0] for place in PLACES]
    return disjoint_districts(names, list(gdf.geometry))


def km_by_district(G, legs, districts):
    """Rota kenarlarının ilçelere düşen uzunluğu (km); hiçbir ilçeye düşmeyen 'İlçe dışı'.

    Her geçiş ayrı sayılır: aynı yoldan iki kez geçilirse iki kez toplanır.
    Uzunluk kenar geometrisinden alınır (çizilen rotayla aynı ölçü).
    Bir ilçeye yazılan parça kenardan çıkarılır; böylece ilçe sınırı boyunca uzanan
    bir yol (iki poligonun da sınırına değer) yalnızca bir ilçeye, bir kez yazılır.
    """
    totals = dict.fromkeys([*districts, OUTSIDE], 0.0)
    for leg in legs:
        for u, v, data in leg:
            remaining = edge_line(G, u, v, data)
            for name, polygon in districts.items():
                totals[name] += remaining.intersection(polygon).length
                remaining = remaining.difference(polygon)
            totals[OUTSIDE] += remaining.length
    return {name: meters / 1000 for name, meters in totals.items()}


def main():
    G, nodes = load_inputs()
    routes = json.loads((OUTPUT_DIR / "routes.json").read_text(encoding="utf-8"))
    districts = load_districts(G.graph["crs"])

    rows = []
    for method in METHODS:
        legs = route_edges(G, routes[method]["tour"], nodes)
        totals = km_by_district(G, legs, districts)
        route_km = sum(totals.values())
        for name, km in totals.items():
            rows.append(
                {
                    "method": method,
                    "district": name,
                    "km": round(km, 3),
                    "pct_of_route": round(100 * km / route_km, 1),
                }
            )
        print(f"{method} (toplam {route_km:.2f} km): "
              + ", ".join(f"{n} {km:.2f}" for n, km in totals.items()))

    pd.DataFrame(rows).to_csv(OUTPUT_DIR / "route_by_district.csv", index=False)


if __name__ == "__main__":
    main()
