"""Aggregate FY2025 USCIS initial H-1B approvals by petitioner state.

Standard library only. Reads the processed USCIS record table, so it can run
without re-extracting the original workbook:

    python3 scripts/build_state_sponsors.py

The petitioner state is the employer's filing address, not the worksite.
"""
import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/processed"
RECORDS = OUT / "uscis_fy2025_records.csv"
CSV_NAME = "uscis_fy2025_states.csv"
STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California",
    "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "DC": "District of Columbia",
    "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois",
    "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana",
    "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
    "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
    "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
    "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon",
    "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota",
    "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont", "VA": "Virginia",
    "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
}
TERRITORIES = {"PR", "GU", "VI", "MP", "AS"}


def state_rows(records):
    """Return (rows for 50 states + DC, reconciliation dict)."""
    approvals = defaultdict(int)
    groups = defaultdict(set)
    source = None
    territories = unmapped = total = 0
    for r in records:
        count = int(r["initial_approvals"])
        total += count
        source = source or (r["source_file"], r["source_url"], r["fiscal_year"])
        code = r["petitioner_state"].strip()
        if code in STATES:
            approvals[code] += count
            if count > 0 and r["name_status"] != "missing":
                groups[code].add(r["employer_group_id"])
        elif code in TERRITORIES:
            territories += count
        else:
            unmapped += count
    mapped = sum(approvals.values())
    if mapped + territories + unmapped != total:
        raise ValueError("State aggregation does not conserve initial approvals")
    file, url, year = source
    rows = [dict(fiscal_year=int(year), state=code, state_name=name,
                 initial_approvals=approvals[code], employer_groups=len(groups[code]),
                 national_share_percent=round(100 * approvals[code] / total, 2),
                 source_file=file, source_url=url)
            for code, name in sorted(STATES.items(), key=lambda kv: -approvals[kv[0]])]
    return rows, dict(total=total, states_and_dc=mapped, territories=territories, unmapped=unmapped)


def main():
    with RECORDS.open(newline="", encoding="utf-8") as f:
        rows, recon = state_rows(csv.DictReader(f))
    with (OUT / CSV_NAME).open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)
    report_path = OUT / "validation.json"
    report = json.loads(report_path.read_text())
    report["datasets"][CSV_NAME] = {"rows": len(rows), "columns": list(rows[0])}
    check = (f"USCIS states: {recon['states_and_dc']:,} approvals in 50 states + DC, "
             f"{recon['territories']:,} in territories and {recon['unmapped']:,} unmapped "
             f"conserve the {recon['total']:,} national total")
    report["checks"] = [c for c in report["checks"] if not c.startswith("USCIS states:")] + [check]
    report_path.write_text(json.dumps(report, indent=2) + "\n")
    print(check)


if __name__ == "__main__":
    main()
