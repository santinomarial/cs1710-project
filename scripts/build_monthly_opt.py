"""Build national monthly OPT authorization counts from the OPT Observatory's cleaned ZIP."""
import argparse
import csv
import hashlib
import io
import json
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from datetime import date
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
YEARS = range(2006, 2023)
FIELDS = ("CLASS_OF_ADMISSION", "EMPLOYMENT_DESCRIPTION", "EMPLOYMENT_OPT_TYPE",
          "OPT_AUTHORIZATION_START_DATE", "OPT_AUTHORIZATION_END_DATE", "INDIVIDUAL_KEY")
MONTHS = range(12)
ARCHIVE_SHA256 = "a311472c263803e65acced6ffdc87872d2bf66a8667ff5ac2ae886dfd539b273"
EXTRACT = ROOT / "data/extracts/sevis_monthly.json"
SOURCE = "https://github.com/Institute-for-Progress/OPT-observatory"
CSV_NAME = "opt_monthly_authorizations.csv"


def monthly_counts(stream, fiscal_year):
    reader = csv.reader(stream)
    header = next(reader)
    admission, employment, kind, start, end, person = (header.index(field) for field in FIELDS)
    first_month = (fiscal_year - 1) * 12 + 9  # October, zero-based
    first_day = f"{fiscal_year - 1}-10-01"
    last_day = f"{fiscal_year}-09-30"
    masks = {}
    excluded = Counter()
    for row in reader:
        if row[admission] != "f1" or row[employment] != "opt" or row[kind] not in ("post-completion", "stem"):
            continue
        begin, finish = row[start], row[end]
        if not (begin and finish and row[person]):
            excluded["incomplete"] += 1
            continue
        if finish < begin:
            excluded["reversed"] += 1
            continue
        if finish < first_day or begin > last_day:
            continue
        first = date.fromisoformat(max(begin, first_day))
        last = date.fromisoformat(min(finish, last_day))
        left = first.year * 12 + first.month - 1 - first_month
        right = last.year * 12 + last.month - 1 - first_month
        # Union all active months for the same person within this file.
        months = ((1 << (right - left + 1)) - 1) << left
        masks[row[person]] = masks.get(row[person], 0) | months
    mask_frequency = Counter(masks.values())
    counts = [sum(n for mask, n in mask_frequency.items() if mask & (1 << m)) for m in MONTHS]
    return counts, len(masks), excluded


def read_year(args):
    archive, year = args
    with ZipFile(archive) as z:
        name, = [n for n in z.namelist() if Path(n).name == f"cleaned_{year}_all.csv" and "__MACOSX" not in n]
        with z.open(name) as raw, io.TextIOWrapper(raw, encoding="utf-8-sig", newline="") as stream:
            counts, annual, excluded = monthly_counts(stream, year)
    if min(counts) <= 0 or max(counts) > annual or sum(counts) < annual:
        raise ValueError(f"Monthly coverage check failed for FY{year}")
    print(f"FY{year}: {annual} distinct people with eligible periods; excluded rows {dict(excluded)}", flush=True)
    return dict(fiscal_year=year, monthly_counts=counts, distinct_people=annual, excluded_rows=dict(excluded))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    with args.archive.open("rb") as source:
        digest = hashlib.sha256()
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    if digest.hexdigest() != ARCHIVE_SHA256:
        raise ValueError("Source ZIP differs from the January 2026 release")
    with ProcessPoolExecutor(max_workers=3) as pool:
        years = list(pool.map(read_year, [(args.archive, year) for year in YEARS]))
    EXTRACT.parent.mkdir(parents=True, exist_ok=True)
    temp = EXTRACT.with_suffix(".tmp")
    temp.write_text(json.dumps({"source": SOURCE, "archive_sha256": ARCHIVE_SHA256, "years": years}, indent=2) + "\n")
    temp.replace(EXTRACT)


def published_rows():
    extract = json.loads(EXTRACT.read_text())
    if extract["archive_sha256"] != ARCHIVE_SHA256 or extract["source"] != SOURCE:
        raise ValueError("Unexpected SEVIS aggregate provenance")
    if [entry["fiscal_year"] for entry in extract["years"]] != list(YEARS):
        raise ValueError("Incomplete SEVIS fiscal years")
    rows = []
    for entry in extract["years"]:
        counts = entry["monthly_counts"]
        if len(counts) != 12 or not all(type(n) is int and 0 < n <= entry["distinct_people"] for n in counts):
            raise ValueError("Invalid monthly authorization counts")
        for offset, count in enumerate(counts):
            year, month = divmod((entry["fiscal_year"] - 1) * 12 + 9 + offset, 12)
            rows.append(dict(month=f"{year}-{month + 1:02}", authorized_students=count))
    return rows


if __name__ == "__main__":
    main()
