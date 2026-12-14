"""RouteLab - gerçek veri senaryosu: OSM eczaneleri, temizlik ve kalite raporu.

Ham veri bir kez indirilip outputs/pharmacies_raw.geojson dosyasına yazılır;
sonraki çalıştırmalar aynı dosyayı okur (yeniden indirmek için dosyayı silin).
"""

import re
import sqlite3

import geopandas as gpd
import pandas as pd

from districts import assign_districts
from network import CRS_GEO, CRS_METRIC, OUTPUT_DIR, ROOT, buffer_area, get_study_area
from overlay import load_districts

SQL_PATH = ROOT / "sql" / "pharmacy_report.sql"
RAW_PATH = OUTPUT_DIR / "pharmacies_raw.geojson"
SAME_NAME_M = 50   # aynı adlı iki kayıt bu mesafedeyse tekrar sayılır
UNNAMED_M = 10     # biri adsız iki kayıt bu mesafedeyse tekrar sayılır
NEAR_M = 10        # bu kadar yakın temiz kayıtlar listelenir (silinmez)


def download_raw():
    """Tamponlu alandaki amenity=pharmacy kayıtları (ilçe dışı olanlar sonra ayıklanır)."""
    import osmnx as ox

    features = ox.features.features_from_polygon(
        buffer_area(get_study_area()), tags={"amenity": "pharmacy"}
    )
    names = features["name"] if "name" in features else pd.Series(None, index=features.index)
    return gpd.GeoDataFrame(
        {
            "osm_id": [f"{element}/{osm_id}" for element, osm_id in features.index],
            "name": [n if isinstance(n, str) else None for n in names],
        },
        geometry=list(features.geometry),
        crs=CRS_GEO,
    ).sort_values("osm_id", ignore_index=True)


def normalize_name(name):
    """Karşılaştırma için: Türkçe küçük harf, 'eczane/eczanesi' ve noktalama atılır."""
    if not isinstance(name, str):
        return None
    text = name.replace("İ", "i").replace("I", "ı").lower()
    text = re.sub(r"\beczane(si)?\b", " ", text)
    text = " ".join(re.sub(r"[^\w\s]", " ", text).split())
    return text or None


def to_points(raw):
    """Metrik CRS'e çevirir; poligon kayıtları temsilî noktaya indirir."""
    metric = raw.to_crs(CRS_METRIC)
    result = metric.copy()
    result["geom_kind"] = metric.geom_type
    result["geometry"] = metric.geometry.representative_point()
    return result


def mark_duplicates(points):
    """duplicate_of sütununu ekler. Adlı ve nokta geometrili kayıt tercih edilir."""
    keys = points["name"].map(normalize_name)
    order = sorted(
        points.index,
        key=lambda i: (pd.isna(keys[i]), points.at[i, "geom_kind"] != "Point", points.at[i, "osm_id"]),
    )
    kept, duplicate_of = [], dict.fromkeys(points.index)
    for i in order:
        for j in kept:
            distance = points.at[i, "geometry"].distance(points.at[j, "geometry"])
            unnamed = pd.isna(keys[i]) or pd.isna(keys[j])
            same = not unnamed and keys[i] == keys[j]
            if (same and distance <= SAME_NAME_M) or (unnamed and distance <= UNNAMED_M):
                duplicate_of[i] = points.at[j, "osm_id"]
                break
        else:
            kept.append(i)
    result = points.copy()
    result["duplicate_of"] = pd.Series(duplicate_of, dtype=object)
    return result


def near_pairs(points, max_m=NEAR_M):
    """Temizlikten sonra birbirine çok yakın kalan kayıt çiftleri.

    Yan yana dükkân, ad değişikliği ya da hatalı konum olabilir; bu veriden
    ayırt edilemediği için kayıtlar silinmez, yalnızca listelenir.
    """
    ordered = points.sort_values("osm_id")
    rows = []
    for position, first in enumerate(ordered.itertuples()):
        for second in ordered.iloc[position + 1:].itertuples():
            distance = first.geometry.distance(second.geometry)
            if distance <= max_m:
                rows.append(
                    {
                        "osm_id_a": first.osm_id,
                        "name_a": first.name,
                        "osm_id_b": second.osm_id,
                        "name_b": second.name,
                        "distance_m": round(float(distance), 1),
                        "status": "doğrulanmadı",
                    }
                )
    columns = ["osm_id_a", "name_a", "osm_id_b", "name_b", "distance_m", "status"]
    return pd.DataFrame(rows, columns=columns).sort_values("distance_m", ignore_index=True)


def load_queries(path=SQL_PATH):
    blocks = re.split(r"^-- name:\s*", path.read_text(encoding="utf-8"), flags=re.M)[1:]
    return {block.split("\n", 1)[0].strip(): block.split("\n", 1)[1] for block in blocks}


def run_sql(points):
    """Öznitelikleri bellekte SQLite'a yazar ve sorguları çalıştırır."""
    queries = load_queries()
    table = points[["osm_id", "name", "geom_kind", "district", "duplicate_of"]]
    connection = sqlite3.connect(":memory:")
    try:
        table.to_sql("pharmacies", connection, index=False)
        return {key: pd.read_sql_query(sql, connection) for key, sql in queries.items()}
    finally:
        connection.close()


def main():
    OUTPUT_DIR.mkdir(exist_ok=True)
    if RAW_PATH.exists():
        raw = gpd.read_file(RAW_PATH)
    else:
        raw = download_raw()
        raw.to_file(RAW_PATH, driver="GeoJSON")

    points = assign_districts(to_points(raw), load_districts(CRS_METRIC))
    points = mark_duplicates(points)
    results = run_sql(points)

    clean = points[points["osm_id"].isin(results["clean_ids"]["osm_id"])]
    clean[["osm_id", "name", "geom_kind", "district", "geometry"]].to_crs(CRS_GEO).to_file(
        OUTPUT_DIR / "pharmacies_clean.geojson", driver="GeoJSON"
    )
    results["quality_steps"].to_csv(OUTPUT_DIR / "pharmacy_quality.csv", index=False)
    results["district_summary"].to_csv(OUTPUT_DIR / "pharmacy_district_summary.csv", index=False)

    pairs = near_pairs(clean)
    pairs.to_csv(OUTPUT_DIR / "pharmacy_near_pairs.csv", index=False)

    print(results["quality_steps"].to_string(index=False))
    print(results["district_summary"].to_string(index=False))
    print(f"{NEAR_M} m içinde kalan çift (silinmedi): {len(pairs)}")


if __name__ == "__main__":
    main()
