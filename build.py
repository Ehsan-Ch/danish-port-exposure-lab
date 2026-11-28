"""Build port partner matrices from a frozen Statistics Denmark SKIB44 response."""
from argparse import ArgumentParser
from itertools import product
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "data/skib44.json"
JS = ROOT / "data/ports.js"
URL = "https://api.statbank.dk/v1/data/SKIB44/JSONSTAT?lang=en&HAVN=*&RET=*&LAND=*&Tid=%3E%3D2019"
AXES = ["HAVN", "RET", "LAND", "ContentsCode", "Tid"]
DIRECTIONS = {"1184": "Both directions", "1186": "Unloaded in Denmark", "1188": "Loaded in Denmark"}


def normalize(payload):
    cube = payload["dataset"]
    dims = cube["dimension"]
    if dims["id"] != AXES:
        raise ValueError("Unexpected SKIB44 axes")
    keys = []
    for axis in AXES:
        index = dims[axis]["category"]["index"]
        if sorted(index.values()) != list(range(len(index))):
            raise ValueError(f"Non-contiguous indices in {axis}")
        keys.append(sorted(index, key=index.get))
    ports, flows, partners, measure, years = keys
    if (dims["size"] != list(map(len, keys)) or measure != ["SKIB44"]
            or set(flows) != set(DIRECTIONS) or "00000" not in ports or not {"IA", "Z5"} <= set(partners)):
        raise ValueError("Unexpected SKIB44 category codes")
    if dims["ContentsCode"]["category"]["unit"]["SKIB44"]["base"] != "1,000 tonnes":
        raise ValueError("Unexpected measurement unit")
    if not years or years != [str(y) for y in range(2019, int(years[-1]) + 1)]:
        raise ValueError("Expected contiguous annual statistics from 2019")
    values = cube["value"]
    if cube.get("status") or any(type(v) is not int or v < 0 for v in values):
        raise ValueError("Snapshot includes unavailable or invalid cells")
    cells = dict(zip(product(*keys), values, strict=True))
    partner_labels = {**dims["LAND"]["category"]["label"], "US": "United States", "E2": "Near and Middle East"}
    port_labels = dims["HAVN"]["category"]["label"]
    return {
        "years": years,
        "revision": cube["updated"],
        "directions": list(DIRECTIONS.items()),
        "partners": [[code, partner_labels[code]] for code in partners if code not in ("IA", "Z5")],
        "ports": [[code, port_labels[code]] for code in ports if code != "00000"],
        "data": {
            year: {
                flow: {
                    port: {partner: cells[port, flow, partner, "SKIB44", year]
                           for partner in partners
                           if partner == "IA" or cells[port, flow, partner, "SKIB44", year]}
                    for port in ports
                }
                for flow in flows
            }
            for year in years
        },
    }


def render(data):
    return "const PORT_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n"


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true")
    args = parser.parse_args()
    if args.refresh:
        with urlopen(URL, timeout=40) as response:
            source = response.read()
    else:
        source = RAW.read_bytes()
    data = normalize(json.loads(source))
    if args.refresh:
        RAW.write_bytes(source)
    JS.write_text(render(data), encoding="utf-8", newline="\n")
