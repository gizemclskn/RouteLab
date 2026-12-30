"""RouteLab - en yakın yol kenarına eşleştirme (nearest-edge matching).

Nokta, araçla durulabilecek en yakın yol kenarının geometrisine izdüşürülür. Kenar
izdüşüm yerinden bölünür ve oraya yeni bir düğüm eklenir; böylece mesafe matrisi, rota
geometrisi ve analizler durağı kavşakta değil yolun üzerinde görür. Tek yönlü yolun yönü
korunur; çift yönlü yolun iki yönü de aynı yerden bölünür.
"""

import numpy as np
import osmnx as ox
from shapely.geometry import LineString
from shapely.ops import substring

# Karar (Bölüm 16): hızlı yol = motorway, trunk ve bunların _link türleri
FAST_HIGHWAYS = {"motorway", "trunk", "motorway_link", "trunk_link"}
# Teslimat için durulamayan yollar: hızlı yollar ve otobüs yolu
NO_STOP_HIGHWAYS = FAST_HIGHWAYS | {"busway"}
END_TOLERANCE_M = 0.5  # izdüşüm kenar ucuna bundan yakınsa mevcut düğüm kullanılır
SAME_PLACE_M = 0.01


def as_set(value):
    """OSMnx alanı tek değer, liste ya da eksik olabilir."""
    if value is None:
        return set()
    return {str(v) for v in value} if isinstance(value, (list, tuple, set)) else {str(value)}


def can_stop(data):
    """Kenarda teslimat için durulabilir mi? Rota bu yollardan yine de geçebilir."""
    return not (
        as_set(data.get("highway")) & NO_STOP_HIGHWAYS
        or as_set(data.get("tunnel")) - {"no", "building_passage"}
        or as_set(data.get("bridge")) - {"no"}
        or as_set(data.get("access")) & {"no", "private"}
    )


def edge_line(G, u, v, data):
    """Kenarın geometrisi; yoksa uç düğümler arasındaki doğru parçası."""
    if "geometry" in data:
        return data["geometry"]
    return LineString([(G.nodes[u]["x"], G.nodes[u]["y"]), (G.nodes[v]["x"], G.nodes[v]["y"])])


def same_road(G, u, v, key):
    """Aynı çizgiyi paylaşan kenarlar: [(u, v, key, ters_mi)], (çift yönlü yolun iki yönü)."""
    line = edge_line(G, u, v, G.edges[u, v, key])
    found = {}
    for a, b in {(u, v), (v, u)}:
        for k, data in (G.get_edge_data(a, b) or {}).items():
            other = edge_line(G, a, b, data)
            if (a, b, k) == (u, v, key) or other.equals_exact(line, SAME_PLACE_M):
                found[a, b, k] = False
            elif other.equals_exact(line.reverse(), SAME_PLACE_M):
                found[a, b, k] = True
    return [(*edge, is_reversed) for edge, is_reversed in found.items()]


def match_edges(G, points):
    """Her nokta için kenar (match_u, match_v, match_key), konum oranı ve uzaklık.

    points, G ile aynı metrik CRS'te olmalı.
    """
    edges = ox.graph_to_gdfs(G, nodes=False)
    allowed = [can_stop(data) for _, _, data in G.edges(data=True)]
    edges = edges[allowed]
    if edges.empty:
        raise ValueError("Ağda durulabilecek yol kenarı yok")
    (rows, found), _ = edges.sindex.nearest(
        points.geometry, return_all=True, return_distance=True
    )

    matches = []
    for i, point in enumerate(points.geometry):
        candidates = [edges.index[j] for j in found[rows == i]]
        # Çift yönlü yolda ve eşitlikte seçim sabit olsun (tekrar üretilebilirlik)
        u, v, key = min(
            (a, b, k) for edge in candidates for a, b, k, _ in same_road(G, *edge)
            if can_stop(G.edges[a, b, k])
        )
        line = edge_line(G, u, v, G.edges[u, v, key])
        fraction = line.project(point) / line.length if line.length else 0.0
        matches.append((u, v, key, float(fraction), round(float(line.distance(point)), 2)))

    result = points.copy()
    for column, values in zip(
        ["match_u", "match_v", "match_key", "match_fraction", "snap_dist_m"], zip(*matches)
    ):
        result[column] = values
    return result


def attach_points(G, points):
    """Eşleşen kenarları bölüp durak düğümlerini ekler; (yeni ağ, durak düğümleri) döndürür.

    Yeni düğümün kimliği -(point_id + 1)'dir; OSM kimlikleriyle çakışmaz. G değişmez.
    """
    H = G.copy()
    nodes = {}
    for (u, v, key), group in points.groupby(["match_u", "match_v", "match_key"]):
        u, v, key = int(u), int(v), int(key)
        line = edge_line(G, u, v, G.edges[u, v, key])
        cuts = []  # (kenar boyunca metre, düğüm)
        for row in group.sort_values(["match_fraction", "point_id"]).itertuples():
            position = row.match_fraction * line.length
            if position <= END_TOLERANCE_M:
                node = u
            elif position >= line.length - END_TOLERANCE_M:
                node = v
            elif cuts and position - cuts[-1][0] <= SAME_PLACE_M:
                node = cuts[-1][1]
            else:
                node = -(int(row.point_id) + 1)
                place = line.interpolate(position)
                H.add_node(node, x=place.x, y=place.y)
                cuts.append((position, node))
            nodes[row.Index] = node
        if not cuts:
            continue

        for a, b, k, is_reversed in same_road(G, u, v, key):
            data = G.edges[a, b, k]
            own_line = edge_line(G, a, b, data)
            inner = [(line.length - s, n) for s, n in reversed(cuts)] if is_reversed else cuts
            stops = [(0.0, a), *inner, (own_line.length, b)]
            H.remove_edge(a, b, k)
            for (start, n1), (end, n2) in zip(stops[:-1], stops[1:]):
                H.add_edge(n1, n2, **{
                    **data,
                    "geometry": substring(own_line, start, end),
                    "length": data["length"] * (end - start) / own_line.length,
                })
    return H, [nodes[index] for index in points.index]


def nearest_nodes(G, points):
    """Eski yöntem: her noktanın en yakın düğümü ve ona Öklid uzaklığı."""
    nodes = list(G.nodes)
    xs = np.array([G.nodes[node]["x"] for node in nodes])
    ys = np.array([G.nodes[node]["y"] for node in nodes])
    matched, distances = [], []
    for point in points.geometry:
        d = np.hypot(xs - point.x, ys - point.y)
        i = int(np.argmin(d))
        matched.append(nodes[i])
        distances.append(round(float(d[i]), 2))
    return matched, distances
