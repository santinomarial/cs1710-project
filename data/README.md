# Data behind American Dream, Pending

The Sources page offers all 21 CSVs in `processed/`. Its charts also use figures transcribed from official publications. The story-level figures, reporting periods, and source URLs appear together in [facts.js](../src/app/facts.js).

| Story evidence | Where to find it | How to read it |
| --- | --- | --- |
| Aaryan’s offered wage | `processed/wage_comparison.csv` and `processed/wage_validation.json` | Compares median annual salary offers in eligible FY2025 H-1B labor condition applications with BLS May 2025 national occupational medians. Each filing contributes one offer. |
| Santino’s sponsor chart | `processed/uscis_fy2025_employer_sizes.csv` and `processed/uscis_fy2025_reconciliation.json` | Covers 29,350 named employer groups with 114,798 initial petition approvals. The grouping uses the exact employer name and tax-ID suffix. One person can appear in multiple approvals. |
| Student origins, OPT participation, and the lottery | [facts.js](../src/app/facts.js) | IIE Open Doors figures use academic years. USCIS lottery figures count eligible and selected registrations by fiscal year. The three individual outcomes are illustrative. |
| Supporting downloads | `processed/` | Includes IIE enrollment and fields of study, monthly OPT authorizations, ICE employer participation, USCIS petition records, and NFAP employer and industry tables. |

The original files and their retrieval records are in [raw/manifest.json](raw/manifest.json). The processed folder also includes [schemas and validation results](processed/validation.json), [source notes](processed/source_notes.json), and the [ICE employer match audit](processed/ice_2024_validation.json). The ICE table’s combined participant count is reported independently. Matching employer names across ICE and USCIS identifies institutions that appear in both datasets. The records provide no individual student histories.

## Reproduce the tables

From the project root, activate the Python environment described in the [project README](../README.md) and run

```sh
python scripts/pipeline.py
python -m unittest discover -s tests -v
```

The pipeline reads the supplied originals and the checked-in monthly OPT aggregate in `extracts/sevis_monthly.json`. To rebuild that aggregate from the individual records, pass the corrected January 2026 OPT Observatory archive to `scripts/build_monthly_opt.py`. The script verifies the archive checksum before extracting the monthly counts.

The four large FY2025 DOL LCA quarterly workbooks are distributed separately. The default pipeline checks the saved wage output against its recorded checksum. For a full wage rebuild, obtain the four workbooks listed in the manifest, place them in `data/raw/` with their original filenames, and run the pipeline. Set `WAGES_FULL=1` when running the Python tests to check the rebuilt output against the saved file. [DOL disclosure downloads](https://www.dol.gov/agencies/eta/foreign-labor/performance)
