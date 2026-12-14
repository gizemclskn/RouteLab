"""Eczane verisi temizliği (pharmacies.py), yapay kayıtlarla."""

import sys
from pathlib import Path

import geopandas as gpd
import pytest
from shapely.geometry import Point, box

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from pharmacies import mark_duplicates, near_pairs, normalize_name, run_sql, to_points  # noqa: E402


def make_raw():
    rows = [
        ("node/1", "Güneş Eczanesi", Point(0, 0)),
        ("node/2", "GÜNEŞ ECZANE", Point(30, 0)),        # aynı ad, 30 m: tekrar
        ("node/3", "Güneş Eczanesi", Point(500, 0)),     # aynı ad, uzak: ayrı
        ("way/4", None, box(495, -5, 505, 5)),           # adsız, node/3 üstünde: tekrar
        ("node/5", "Deniz Eczanesi", Point(505, 0)),     # yakın ama farklı ad: ayrı
        ("node/6", None, Point(900, 0)),                 # adsız, tek: kalır
    ]
    return gpd.GeoDataFrame(
        {"osm_id": [r[0] for r in rows], "name": [r[1] for r in rows]},
        geometry=[r[2] for r in rows],
        crs="EPSG:32635",
    )


def test_normalize_name_turkish():
    assert normalize_name("IŞIK Eczanesi") == normalize_name("ışık eczane") == "ışık"
    assert normalize_name(None) is None


def test_mark_duplicates():
    points = mark_duplicates(to_points(make_raw()))
    found = dict(zip(points["osm_id"], points["duplicate_of"]))
    assert found["node/2"] == "node/1"
    assert found["way/4"] in {"node/3", "node/5"}
    assert [k for k, v in found.items() if v is None] == ["node/1", "node/3", "node/5", "node/6"]


def test_sql_counts_add_up():
    points = mark_duplicates(to_points(make_raw()))
    points["district"] = ["Kadıköy"] * 5 + ["İlçe dışı"]
    results = run_sql(points)
    steps = dict(zip(results["quality_steps"]["step"], results["quality_steps"]["n"]))
    assert steps["1_ham_kayit"] == 6
    assert steps["1_ham_kayit"] - steps["2_ilce_disi"] - steps["3_tekrar_kayit"] == steps["4_temiz_kayit"]
    assert results["district_summary"]["pharmacies"].sum() == len(results["clean_ids"])


def test_near_pairs_lists_without_removing():
    points = to_points(make_raw())
    before = len(points)
    pairs = near_pairs(points)
    assert len(points) == before
    assert (pairs["distance_m"] <= 10).all()
    assert {"node/3", "node/5"} <= set(pairs["osm_id_a"]) | set(pairs["osm_id_b"])
