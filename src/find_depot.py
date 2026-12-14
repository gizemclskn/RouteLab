"""Depo adayları: çalışma alanındaki OSM postane ve posta dağıtım kayıtları."""

import osmnx as ox
import pandas as pd

from network import get_study_area

TAGS = {"amenity": ["post_office", "post_depot"]}
FIELDS = ["amenity", "name", "operator", "addr:street", "addr:housenumber"]


def main():
    found = ox.features_from_polygon(get_study_area(), tags=TAGS)
    print(f"{len(found)} kayıt bulundu\n")
    for index, row in found.iterrows():
        point = row.geometry.representative_point()
        info = " | ".join(str(row[f]) for f in FIELDS if f in row and pd.notna(row[f]))
        print(f"{index} | {info} | lat={point.y:.6f} lon={point.x:.6f}")


if __name__ == "__main__":
    main()
