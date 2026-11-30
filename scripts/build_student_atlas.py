"""Build the website's compact map asset from IIE Open Doors state tables and Census KML."""
import argparse
import csv
import hashlib
import json
import math
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

import pdfplumber

ROOT = Path(__file__).resolve().parents[1]
BOUNDARY = ROOT / "docs/visualization-designs/assets/cb_2024_us_state_20m.zip"
SOURCES = [
    ("https://files.eric.ed.gov/fulltext/ED661414.pdf",
     "35c4720b750caf57b9680bb6f2111e136341cfa8eb33e338095ae832b06b730c", (55, 56)),
    ("https://files.eric.ed.gov/fulltext/ED681019.pdf",
     "d54e59426274b4781b433ec0572b61ed187dda82f04d33e8784e447c5d2c974c", (46, 47)),
]
NS = {"k": "http://www.opengis.net/kml/2.2"}


def project(lon, lat, region):
    # Spherical Albers equal-area. Each inset is fitted separately below.
    center, first, second = {"AK": (-154, 55, 65), "HI": (-157, 8, 18)}.get(region, (-96, 29.5, 45.5))
    if region == "AK" and lon > 0:
        lon -= 360
    p, q = map(math.radians, (first, second))
    n = (math.sin(p) + math.sin(q)) / 2
    rho = math.sqrt(math.cos(p)**2 + 2*n*(math.sin(p) - math.sin(math.radians(lat)))) / n
    theta = n * math.radians(lon - center)
    return rho * math.sin(theta), rho * math.cos(theta)


def boundaries():
    provenance = json.loads(BOUNDARY.with_suffix(".provenance.json").read_text())
    assert hashlib.sha256(BOUNDARY.read_bytes()).hexdigest() == provenance["sha256"]
    with zipfile.ZipFile(BOUNDARY) as z:
        xml = ET.fromstring(z.read("cb_2024_us_state_20m.kml"))
    regions = {}
    result = {}
    for place in xml.findall(".//k:Placemark", NS):
        attr = {el.attrib["name"]: el.text for el in place.findall(".//k:SimpleData", NS)}
        code = attr["STUSPS"]
        if code == "PR":
            continue
        region = code if code in ("AK", "HI") else "CONUS"
        result[code] = {"name": attr["NAME"]}
        rings = []
        for coords in place.findall(".//k:Polygon//k:coordinates", NS):
            rings.append([project(*map(float, pt.split(",")[:2]), region) for pt in coords.text.split()])
        regions.setdefault(region, {})[code] = rings
    assert len(result) == 51
    boxes = {"CONUS": (14, 9, 723, 419), "AK": (12, 352, 116, 77), "HI": (135, 384, 66, 45)}
    for region, shapes in regions.items():
        x, y, w, h = boxes[region]
        xs, ys = zip(*(pt for rings in shapes.values() for ring in rings for pt in ring))
        scale = min(w/(max(xs)-min(xs)), h/(max(ys)-min(ys)))
        ox = x + (w - scale*(max(xs)-min(xs)))/2 - scale*min(xs)
        oy = y + (h - scale*(max(ys)-min(ys)))/2 - scale*min(ys)
        for code, rings in shapes.items():
            paths = []
            biggest = 0
            for ring in rings:
                pts = [(ox+a*scale, oy+b*scale) for a,b in ring]
                pairs = list(zip(pts, pts[1:]))
                area = sum(a*d-c*b for (a,b),(c,d) in pairs)
                if abs(area) > biggest:
                    biggest = abs(area)
                    result[code]["center"] = [round(sum((p[i]+q[i])*(p[0]*q[1]-q[0]*p[1]) for p,q in pairs)/(3*area), 1) for i in (0,1)]
                # Screen-space simplification only; analytical values are untouched.
                kept = [pts[0]]
                for pt in pts[1:-1]:
                    if math.dist(kept[-1], pt) >= .5:
                        kept.append(pt)
                if len(kept) >= 3:
                    paths.append("M" + "L".join(f"{a:.1f},{b:.1f}" for a,b in kept) + "Z")
            result[code]["path"] = "".join(paths)
    return result


def read_report(path, source, states):
    url, checksum, page_numbers = SOURCES[source]
    if hashlib.sha256(path.read_bytes()).hexdigest() != checksum:
        raise ValueError(f"Unexpected PDF checksum for {url}")
    labels = {state["name"]: code for code, state in states.items()}
    labels.update({"D.C.": "DC", "Other": "territories", "U.S. TOTAL": "national"})
    rows = {}
    state_pages = {}
    years = []
    with pdfplumber.open(path) as pdf:
        for page in page_numbers:
            lines = pdf.pages[page - 1].extract_text().splitlines()
            header = next(line for line in lines if re.match(r"^\d{4}/\d{2} ", line))
            # The last header labels percentage change, not another enrollment count.
            columns = header.split()[:-1]
            if len(set(columns)) != 10 or (years and columns != years):
                raise ValueError(f"Inconsistent year columns on PDF page {page}")
            years = columns
            for line in lines:
                match = re.fullmatch(r"([A-Za-z. ]+?) ((?:[\d,]+ ){10})[-.\d]+", line)
                if not match or match[1] not in labels:
                    continue
                code = labels[match[1]]
                if code in rows:
                    raise ValueError(f"Duplicate {code} on PDF page {page}")
                rows[code] = [int(value.replace(",", "")) for value in match[2].split()]
                if code in states:
                    state_pages[code] = page
    if rows.keys() != set(states) | {"territories", "national"}:
        raise ValueError(f"Incomplete host-state table in {url}")
    frames = {}
    for i, year in enumerate(years):
        counts = {code: rows[code][i] for code in states}
        territories = rows["territories"][i]
        if sum(counts.values()) + territories != rows["national"][i]:
            raise ValueError(f"State and territory counts do not reconcile for {year}")
        frames[year] = {"year": year, "counts": counts, "territories": territories, "source": source}
    return frames, {"url": url, "statePages": state_pages}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report2019", type=Path)
    parser.add_argument("report2025", type=Path)
    args = parser.parse_args()
    states = boundaries()
    frames = {}
    sources = []
    for source, path in enumerate((args.report2019, args.report2025)):
        report, metadata = read_report(path, source, states)
        for year in frames.keys() & report.keys():
            if frames[year]["counts"] != report[year]["counts"]:
                raise ValueError(f"Reports disagree on state counts for {year}")
        frames.update(report)
        sources.append(metadata)
    with (ROOT / "data/processed/international_enrollment.csv").open() as csvfile:
        national = {row["academic_year"]: int(row["total_international_students"]) for row in csv.DictReader(csvfile)}
    years = [frames[f"{start}/{str(start + 1)[-2:]}"] for start in range(2014, 2025)]
    for frame in years:
        if sum(frame["counts"].values()) + frame["territories"] != national[frame["year"]]:
            raise ValueError(f"National series disagrees for {frame['year']}")
    output = {"sources": sources, "years": years, "states": states}
    (ROOT / "src/atlas/host-states.json").write_text(json.dumps(output, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
