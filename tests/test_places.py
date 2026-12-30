"""Adres, koordinat ve harita bağlantısı çözümü (places.js)."""

import json
import shutil
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest

ROOT = Path(__file__).resolve().parents[1]
pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="node kurulu değil")


def run(inputs=(), items=()):
    done = subprocess.run(
        ["node", str(ROOT / "tests" / "places_check.js")],
        input=json.dumps({"inputs": list(inputs), "items": list(items)}),
        capture_output=True, text=True, encoding="utf-8", timeout=30,
    )
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


POINT = {"lat": 41.0091, "lon": 29.0496}


@pytest.mark.parametrize("text, expected", [
    ("41.0091, 29.0496", POINT),
    ("  41.0091 29.0496 ", POINT),
    ("(41,0091; 29,0496)", POINT),
    ("41,0091, 29,0496", POINT),
    # İşaretlenen yer, harita görünümünün merkezinden önce gelir
    ("https://www.google.com/maps/place/Haydarpa%C5%9Fa+Gar%C4%B1/@40.9,29.1,17z/data=!3m1!4b1!3d41.0091!4d29.0496",
     {**POINT, "name": "Haydarpaşa Garı"}),
    ("https://www.google.com/maps/@41.0091,29.0496,15z", POINT),
    ("https://www.google.com/maps?q=41.0091,29.0496", POINT),
    ("https://www.google.com/maps/search/?api=1&query=41.0091%2C29.0496", POINT),
    ("https://maps.apple.com/?ll=41.0091,29.0496&q=Depo", POINT),
    ("https://www.openstreetmap.org/?mlat=41.0091&mlon=29.0496#map=17/40.9/29.1", POINT),
    ("https://www.openstreetmap.org/#map=17/41.0091/29.0496", POINT),
    ("https://www.google.com/maps?q=Moda+Caddesi+25", {"query": "Moda Caddesi 25"}),
    ("Bağdat Caddesi 300", {"query": "Bağdat Caddesi 300"}),
    ("Moda Caddesi No:25, Kadıköy", {"query": "Moda Caddesi No:25, Kadıköy"}),
    ("   ", None),
])
def test_parse_place(text, expected):
    assert run([text])["parsed"] == [expected]


@pytest.mark.parametrize("text", [
    "https://maps.app.goo.gl/abc123", "https://example.com/yer", "141.5, 29.05",
])
def test_unusable_input_explains_itself(text):
    assert run([text])["parsed"][0].keys() == {"error"}


def test_search_is_limited_to_the_network_area():
    query = parse_qs(urlparse(run()["url"]).query)
    assert query["q"] == ["Moda Caddesi & 25"]
    assert query["viewbox"] == ["28.9,41.1,29.1,40.9"] and query["bounded"] == ["1"]


def test_missing_house_number_is_reported():
    street = {"lat": "40.98", "lon": "29.02", "name": "Moda Caddesi", "display_name": "Moda Caddesi, ...",
              "address": {"road": "Moda Caddesi", "suburb": "Caferağa Mahallesi", "town": "Kadıköy"}}
    house = {"lat": "40.96", "lon": "29.06", "name": "", "display_name": "300, Bağdat Caddesi, ...",
             "address": {"road": "Bağdat Caddesi", "house_number": "300", "town": "Kadıköy"}}
    a, b, c = run(items=[[street, "Moda Caddesi 25"], [street, "Moda Caddesi"], [house, "Bağdat Caddesi 300"]])["results"]
    assert a["approximate"] and not b["approximate"] and not c["approximate"]
    assert a["detail"] == "Caferağa Mahallesi, Kadıköy"
    assert c["name"] == "Bağdat Caddesi 300" and c["lat"] == 40.96
