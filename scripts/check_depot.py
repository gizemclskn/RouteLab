"""Depo kontrolü: depoya yakın yollar ve ağdaki yol türü dağılımı (repo kökünden çalıştırın)."""

import glob
import os

import geopandas as gpd
import osmnx as ox

# 1) Kayıtlı yol ağını bul ve yükle
dosyalar = glob.glob("data/*.graphml")
print("Bulunan ağ dosyaları:", dosyalar)
if not dosyalar:
    raise SystemExit(
        "data/ altında .graphml dosyası yok. Önce python src/network.py çalıştırın "
        f"(data/ içeriği: {os.listdir('data') if os.path.isdir('data') else 'klasör yok'})."
    )
G = ox.load_graphml(dosyalar[0])

# 2) Depoyu bul
pts = gpd.read_file("outputs/delivery_points.geojson").to_crs(32635)
depo = pts[pts["type"] == "depot"].geometry.iloc[0]

# 3) Depoya 150 m içindeki yolları listele
kenarlar = ox.graph_to_gdfs(G, nodes=False).to_crs(32635)
yakin = kenarlar[kenarlar.distance(depo) < 150].copy()
yakin["uzaklik_m"] = yakin.distance(depo)
print()
print("Depoya yakın yollar:")
print(yakin[["highway", "name", "length", "uzaklik_m"]].sort_values("uzaklik_m"))

# 4) Ağdaki yol türlerinin dağılımı
print()
print("Ağdaki yol türleri:")
print(kenarlar["highway"].astype(str).value_counts())