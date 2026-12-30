"""RouteLab - sayfadaki rota düzenleyicisinin yol ağı (outputs/web_network.json).

router.js bu dosyayla kullanıcının rotalarını tarayıcıda hesaplar. Koordinatlar 1e-6
derecelik tam sayılardır. Kenar: [u, v, uzunluk_m, bayrak, ad_sırası, ara noktalar];
bayrak 1 = çift yönlü, 2 = durulabilir. Ara noktalar bir öncekine göre farktır.
"""

import json

import osmnx as ox
from pyproj import Transformer

from matching import as_set, can_stop, edge_line, same_road
from network import CRS_GEO, CRS_METRIC
from routing import DATA_DIR, OUTPUT_DIR

TWO_WAY, STOPPABLE = 1, 2


def build_network(G):
    """Çift yönlü yolun iki kenarını tek kayda indirip ağı sıkıştırır."""
    transformer = Transformer.from_crs(CRS_METRIC, CRS_GEO, always_xy=True)

    def encode(coords):
        lons, lats = transformer.transform(*zip(*coords))
        return [(round(lat * 1e6), round(lon * 1e6)) for lon, lat in zip(lons, lats)]

    index = {node: i for i, node in enumerate(G.nodes)}
    nodes = encode([(data["x"], data["y"]) for _, data in G.nodes(data=True)])
    names, edges, done = {"": 0}, [], set()
    for u, v, key, data in G.edges(keys=True, data=True):
        if (u, v, key) in done:
            continue
        done.add((u, v, key))
        flags = STOPPABLE if can_stop(data) else 0
        for a, b, k, is_reversed in same_road(G, u, v, key):
            other = G.edges[a, b, k]
            if (is_reversed and (a, b, k) not in done
                    and abs(other["length"] - data["length"]) < 0.01
                    and can_stop(other) == can_stop(data)):
                done.add((a, b, k))
                flags |= TWO_WAY
                break
        name = " / ".join(sorted(as_set(data.get("name"))))
        points = encode(edge_line(G, u, v, data).coords)
        middle = [
            delta
            for before, point in zip(points[:-2], points[1:-1])
            for delta in (point[0] - before[0], point[1] - before[1])
        ]
        edges.append([index[u], index[v], round(data["length"], 2), flags,
                      names.setdefault(name, len(names)), middle])
    return {"nodes": [value for node in nodes for value in node],
            "names": list(names), "edges": edges}


def main():
    network = build_network(ox.load_graphml(DATA_DIR / "network.graphml"))
    path = OUTPUT_DIR / "web_network.json"
    path.write_text(json.dumps(network, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(network['nodes']) // 2} düğüm, {len(network['edges'])} yol: "
          f"{path} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
