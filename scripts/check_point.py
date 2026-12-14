"""Nokta kontrolü: python scripts/check_point.py <point_id> (repo kökünden çalıştırın)."""

import sys

import geopandas as gpd
import osmnx as ox

nokta = int(sys.argv[1])

pts = gpd.read_file("outputs/delivery_points.geojson")
satir = pts[pts["point_id"] == nokta].iloc[0]
node_id = int(satir["node"])
print("Nokta:", nokta, "| tür:", satir["type"], "| eşleşme (m):", satir["snap_dist_m"])
print("Eşleştiği düğüm:", node_id)

G = ox.load_graphml("data/network.graphml")
print()
for u, v, k, d in G.out_edges(node_id, keys=True, data=True):
    print("çıkan:", d.get("highway"), "|", d.get("name"), "|", round(float(d.get("length", 0)), 1), "m")
for u, v, k, d in G.in_edges(node_id, keys=True, data=True):
    print("gelen:", d.get("highway"), "|", d.get("name"), "|", round(float(d.get("length", 0)), 1), "m")