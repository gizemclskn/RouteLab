"""RouteLab - adım 4.6: noktaları ilçelerle mekânsal birleştirme (sjoin) ve ilçe özeti."""

import geopandas as gpd
import pandas as pd

from network import CRS_METRIC
from overlay import OUTSIDE, load_districts
from routing import OUTPUT_DIR


def to_bool(series):
    """GeoJSON'dan gelen alan bool ya da 'True'/'False' metni olabilir."""
    return series.astype(str).str.lower().eq("true")


def assign_districts(points, districts):
    """Her noktaya içinde bulunduğu ilçeyi yazar; hiçbirinin içinde değilse 'İlçe dışı'.

    points ve districts aynı CRS'te olmalı. İlçeler çakışmasız olduğu için bir nokta
    en fazla bir ilçeye düşer (sınırın tam üstündeki nokta 'within' ile hiçbirine düşmez).
    """
    polygons = gpd.GeoDataFrame(
        {"district": list(districts)}, geometry=list(districts.values()), crs=points.crs
    )
    joined = gpd.sjoin(points, polygons, how="left", predicate="within")
    joined = joined[~joined.index.duplicated(keep="first")]
    result = points.copy()
    result["district"] = joined["district"].fillna(OUTSIDE)
    return result


def summarize_by_district(points, district_names):
    """İlçe başına teslimat sayısı, depo ve eşleşme kalitesi özeti (depo istatistiklere girmez)."""
    deliveries = points[points["type"] == "delivery"]
    rows = []
    for name in [*district_names, OUTSIDE]:
        group = deliveries[deliveries["district"] == name]
        rows.append(
            {
                "district": name,
                "deliveries": int(len(group)),
                "has_depot": bool((points[points["type"] == "depot"]["district"] == name).any()),
                "snap_median_m": round(float(group["snap_dist_m"].median()), 1) if len(group) else None,
                "snap_max_m": round(float(group["snap_dist_m"].max()), 1) if len(group) else None,
                "snap_excess_median_m": round(float(group["snap_excess_m"].median()), 1) if len(group) else None,
                "above_100m": int((group["snap_dist_m"] > 100).sum()),
                "fast_nodes": int(to_bool(group["node_is_fast"]).sum()),
            }
        )
    return pd.DataFrame(rows)


def main():
    points = gpd.read_file(OUTPUT_DIR / "delivery_points.geojson").to_crs(CRS_METRIC)
    districts = load_districts(CRS_METRIC)
    points = assign_districts(points, districts)
    summary = summarize_by_district(points, list(districts))
    summary.to_csv(OUTPUT_DIR / "district_summary.csv", index=False)
    print(summary.to_string(index=False))


if __name__ == "__main__":
    main()
