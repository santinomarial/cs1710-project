"""FY2025 DOL LCA offered wages versus BLS May 2025 national occupational medians.

Grain: one certified H-1B Labor Condition Application (LCA) case, equally weighted.
An LCA is an employer attestation, not a petition approval, a hire or observed pay.
All selection rules are declared here before any comparison is computed.
"""
import csv
import hashlib
import io
import json
import re
import statistics
import zipfile
from collections import Counter, defaultdict
from datetime import date, datetime

import openpyxl

LCA_URL = 'https://www.dol.gov/sites/dolgov/files/ETA/oflc/pdfs/'
LCA_FILES = {q: f'LCA_Disclosure_Data_FY2025_Q{q}.xlsx' for q in (1, 2, 3, 4)}
# Each quarterly file holds only that quarter's determinations (verified for Q4:
# July–September 2025 only), despite the layout header naming the whole fiscal year.
QUARTERS = {1: (date(2024, 10, 1), date(2024, 12, 31)), 2: (date(2025, 1, 1), date(2025, 3, 31)),
            3: (date(2025, 4, 1), date(2025, 6, 30)), 4: (date(2025, 7, 1), date(2025, 9, 30))}
BLS_FILE = 'oesm25nat.zip'
BLS_MEMBER = 'oesm25nat/national_M2025_dl.xlsx'
BLS_URL = 'https://www.bls.gov/oes/special-requests/oesm25nat.zip'
OUTPUT = 'wage_comparison.csv'
REPORT = 'wage_validation.json'
MIN_CASES = 1000  # Predeclared display rule; not tuned to the resulting comparisons.
DOL_PERIOD = 'FY2025 determinations (2024-10-01 to 2025-09-30)'
BLS_REFERENCE = 'May 2025 OEWS national estimates'
SOC = re.compile(r'(\d{2}-\d{4})(?:\.\d{2})?')
NUMBER = re.compile(r'\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?')
LCA_COLUMNS = ['CASE_NUMBER', 'CASE_STATUS', 'DECISION_DATE', 'VISA_CLASS', 'SOC_CODE', 'FULL_TIME_POSITION',
               'WAGE_RATE_OF_PAY_FROM', 'WAGE_RATE_OF_PAY_TO', 'WAGE_UNIT_OF_PAY']
BLS_COLUMNS = ['AREA', 'OCC_CODE', 'OCC_TITLE', 'O_GROUP', 'TOT_EMP', 'A_MEDIAN']
# Ordered: each case receives the first rule it fails.
EXCLUSIONS = ['not_h1b', 'not_certified', 'part_time', 'non_annual_unit', 'wage_range', 'invalid_wage', 'invalid_soc']
COLUMNS = ['soc_code', 'occupation', 'dol_eligible_cases', 'dol_median_offered_annual', 'dol_p25_offered_annual',
           'dol_p75_offered_annual', 'dol_range_cases', 'dol_median_with_range_floor', 'dol_cases_with_range_floor',
           'bls_status', 'bls_median_annual', 'bls_employment', 'difference_usd', 'difference_percent',
           'dol_period', 'bls_reference', 'geography', 'dol_source_url', 'bls_source_file', 'bls_source_row', 'bls_source_url']


def require(ok, message):
    if not ok:
        raise ValueError('Wages: ' + message)


EXCEL_TEXT = re.compile(r'="(.*)"')


def text(value):
    """Trimmed string. The Q2 file wraps text cells in an Excel text formula (="15-1252.00"); unwrap exactly that."""
    value = '' if value is None else str(value).strip()
    match = EXCEL_TEXT.fullmatch(value)
    return match[1].strip() if match else value


def wage(value):
    """Positive finite dollars or None. Never guesses at malformed text."""
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value) if value > 0 else None
    match = NUMBER.fullmatch(text(value))
    if not match:
        return None
    number = float(match[1].replace(',', '') + (match[2] or ''))
    return number if number > 0 else None


def decision_day(value):
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return datetime.strptime(text(value)[:10], '%Y-%m-%d').date()


def classify(record):
    """Return (reason, None) for an excluded case or (None, (soc, offered, is_range))."""
    if text(record['VISA_CLASS']) != 'H-1B':
        return 'not_h1b', None
    if text(record['CASE_STATUS']) != 'Certified':
        return 'not_certified', None
    if text(record['FULL_TIME_POSITION']) != 'Y':
        return 'part_time', None
    if text(record['WAGE_UNIT_OF_PAY']) != 'Year':
        return 'non_annual_unit', None
    low, high = wage(record['WAGE_RATE_OF_PAY_FROM']), record['WAGE_RATE_OF_PAY_TO']
    is_range = text(high) != '' and wage(high) != low
    match = SOC.fullmatch(text(record['SOC_CODE']))
    if low is None or (is_range and (wage(high) is None or wage(high) < low)):
        return 'invalid_wage', None
    if not match:
        return 'invalid_soc', None
    if is_range:
        return 'wage_range', (match[1], low, True)
    return None, (match[1], low, False)


def read_lca(path, quarter):
    sheet = openpyxl.load_workbook(path, read_only=True).worksheets[0]
    rows = sheet.iter_rows(values_only=True)
    header = [text(h) for h in next(rows)]
    require(set(LCA_COLUMNS) <= set(header), f'{path.name}: LCA schema changed')
    index = {name: header.index(name) for name in LCA_COLUMNS}
    start, end = QUARTERS[quarter]
    records = []
    for number, row in enumerate(rows, 2):
        if all(v is None for v in row):
            continue
        record = {name: row[i] for name, i in index.items()}
        record['decision_date'] = decision_day(record['DECISION_DATE'])
        require(start <= record['decision_date'] <= end, f'{path.name} row {number}: decision outside Q{quarter}')
        require(text(record['CASE_NUMBER']) != '', f'{path.name} row {number}: missing case number')
        record.update(source_file=path.name, source_row=number)
        records.append(record)
    return records


def deduplicate(records):
    """One record per case: the latest determination ('last significant event')."""
    latest = {}
    for record in records:
        key = text(record['CASE_NUMBER'])
        if key not in latest or (record['decision_date'], record['source_file']) > (latest[key]['decision_date'], latest[key]['source_file']):
            latest[key] = record
    return list(latest.values()), len(records) - len(latest)


def read_bls(path):
    with zipfile.ZipFile(path) as archive:
        require(BLS_MEMBER in archive.namelist(), 'BLS archive layout changed')
        book = openpyxl.load_workbook(io.BytesIO(archive.read(BLS_MEMBER)), read_only=True)
    rows = book['national_M2025_dl'].iter_rows(values_only=True)
    header = [text(h) for h in next(rows)]
    require(set(BLS_COLUMNS) <= set(header), 'BLS schema changed')
    occupations = {}
    for number, row in enumerate(rows, 2):
        d = dict(zip(header, row))
        require(text(d['AREA']) == '99', 'Expected only national (U.S.) rows')
        if d['O_GROUP'] != 'detailed':
            continue
        code = text(d['OCC_CODE'])
        require(code not in occupations, f'Duplicate BLS occupation {code}')
        median = d['A_MEDIAN']
        if isinstance(median, (int, float)) and not isinstance(median, bool):
            status, value = 'published', float(median)
        elif text(median) == '#':
            status, value = 'top_coded', None  # >= $239,200/year; the exact median is not published.
        elif text(median) == '*':
            status, value = 'unavailable', None
        else:
            raise ValueError(f'Wages: unexpected BLS median marker {median!r} for {code}')
        employment = d['TOT_EMP'] if isinstance(d['TOT_EMP'], int) else None
        occupations[code] = dict(title=text(d['OCC_TITLE']), status=status, median=value, employment=employment, row=number)
    require(len(occupations) > 700, 'BLS detailed occupations truncated')
    return occupations


def quartiles(values):
    q1, q2, q3 = statistics.quantiles(values, n=4, method='inclusive')
    return q1, statistics.median(values), q3


def money(value):
    return None if value is None else round(value, 2)


def summarize(cases, occupations):
    eligible, with_floor = defaultdict(list), defaultdict(list)
    for soc, offered, is_range in cases:
        with_floor[soc].append(offered)
        if not is_range:
            eligible[soc].append(offered)
    rows = []
    for soc in sorted(s for s, values in eligible.items() if len(values) >= MIN_CASES):
        values, floor = eligible[soc], with_floor[soc]
        p25, median, p75 = quartiles(values)
        bls = occupations.get(soc)
        status = bls['status'] if bls else 'no_detailed_bls_estimate'
        bls_median = bls['median'] if bls else None
        rows.append(dict(
            soc_code=soc, occupation=bls['title'] if bls else '', dol_eligible_cases=len(values),
            dol_median_offered_annual=money(median), dol_p25_offered_annual=money(p25), dol_p75_offered_annual=money(p75),
            dol_range_cases=len(floor) - len(values), dol_median_with_range_floor=money(statistics.median(floor)),
            dol_cases_with_range_floor=len(floor), bls_status=status, bls_median_annual=money(bls_median),
            bls_employment=bls['employment'] if bls else None,
            difference_usd=money(median - bls_median) if bls_median else None,
            difference_percent=round(100 * (median / bls_median - 1), 1) if bls_median else None,
            dol_period=DOL_PERIOD, bls_reference=BLS_REFERENCE, geography='United States (national)',
            dol_source_url=LCA_URL + LCA_FILES[4], bls_source_file=BLS_FILE,
            bls_source_row=bls['row'] if bls else None, bls_source_url=BLS_URL))
    return rows, eligible


def build(raw):
    records = []
    quarters = {}
    for quarter, name in LCA_FILES.items():
        loaded = read_lca(raw / name, quarter)
        quarters[name] = dict(rows=len(loaded), first_decision=min(r['decision_date'] for r in loaded).isoformat(),
                              last_decision=max(r['decision_date'] for r in loaded).isoformat())
        records.extend(loaded)
    unique, duplicates = deduplicate(records)
    reasons, cases = Counter(), []
    for record in unique:
        reason, case = classify(record)
        reasons[reason or 'eligible'] += 1
        if case:
            cases.append(case)
    occupations = read_bls(raw / BLS_FILE)
    rows, eligible = summarize(cases, occupations)
    validate(rows)
    total_eligible = sum(len(v) for v in eligible.values())
    shown = sum(r['dol_eligible_cases'] for r in rows)
    require(sum(reasons.values()) == len(unique), 'Exclusion waterfall does not conserve cases')
    report = dict(
        status='passed', grain='One certified H-1B LCA case, equally weighted; not petitions, hires, workers or observed pay',
        dol_period=DOL_PERIOD, bls_reference=BLS_REFERENCE, min_cases=MIN_CASES, quarters=quarters,
        source_records=len(records), duplicate_case_records_removed=duplicates, unique_cases=len(unique),
        waterfall={k: reasons[k] for k in EXCLUSIONS + ['eligible']},
        eligible_occupations=len(eligible), shown_occupations=len(rows), shown_cases=shown,
        shown_share_of_eligible_percent=round(100 * shown / total_eligible, 1),
        bls_status_counts=dict(Counter(r['bls_status'] for r in rows)),
        rules=['VISA_CLASS = H-1B', 'CASE_STATUS = Certified (Certified - Withdrawn excluded)', 'FULL_TIME_POSITION = Y',
               'WAGE_UNIT_OF_PAY = Year; other units are not annualized',
               'Single offered value only; ranges excluded from the primary median and counted. Sensitivity median adds ranges at their lower bound (never a midpoint).',
               'SOC = first six digits of the O*NET-SOC code, matched exactly to BLS detailed SOC 2018 occupations',
               f'Displayed occupations: at least {MIN_CASES:,} eligible cases (declared before computing comparisons)',
               'BLS # (top-coded) and * (unavailable) are statuses: no value, connector or difference'],
        limitations=['Offered LCA wages are employer attestations, not observed earnings, and many LCAs never support a petition.',
                     'BLS medians cover all U.S. workers in the occupation, at all experience levels; H-1B filings concentrate in particular metros, employers and education levels.',
                     'DOL fiscal-year determinations and the May 2025 BLS reference date are different periods.',
                     'Differences are descriptive; they do not establish a premium, underpayment or causal effect.'])
    return rows, report


def validate(rows):
    require(rows, 'No occupations met the display rule')
    require(len({r['soc_code'] for r in rows}) == len(rows), 'Duplicate occupations')
    for r in rows:
        require(list(r) == COLUMNS, 'Column order changed')
        require(r['dol_eligible_cases'] >= MIN_CASES, f'{r["soc_code"]}: below display rule')
        require(r['dol_cases_with_range_floor'] == r['dol_eligible_cases'] + r['dol_range_cases'], f'{r["soc_code"]}: case counts')
        require(r['dol_p25_offered_annual'] <= r['dol_median_offered_annual'] <= r['dol_p75_offered_annual'], f'{r["soc_code"]}: quartiles')
        published = r['bls_status'] == 'published'
        require(published == (r['bls_median_annual'] is not None), f'{r["soc_code"]}: BLS status/value mismatch')
        require(published == (r['difference_usd'] is not None) == (r['difference_percent'] is not None),
                f'{r["soc_code"]}: difference without a published BLS median')
        if published:
            require(abs(r['dol_median_offered_annual'] - r['bls_median_annual'] - r['difference_usd']) < 0.01, f'{r["soc_code"]}: difference')


def write(out, rows, report):
    with (out / OUTPUT).open('w', newline='', encoding='utf-8') as handle:
        writer = csv.DictWriter(handle, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)
    report = dict(report, output_sha256=hashlib.sha256((out / OUTPUT).read_bytes()).hexdigest())
    (out / REPORT).write_text(json.dumps(report, indent=2) + '\n')
    return report


def verify_committed(out):
    """Without the untracked LCA originals, accept only the exact output the last full run recorded."""
    report = json.loads((out / REPORT).read_text())
    require(hashlib.sha256((out / OUTPUT).read_bytes()).hexdigest() == report['output_sha256'],
            f'{OUTPUT} differs from the checksum recorded by the last full run')
    with (out / OUTPUT).open() as handle:
        rows = [parse_row(r) for r in csv.DictReader(handle)]
    validate(rows)
    return rows, report


def parse_row(r):
    ints = {'dol_eligible_cases', 'dol_range_cases', 'dol_cases_with_range_floor', 'bls_employment', 'bls_source_row'}
    floats = {'dol_median_offered_annual', 'dol_p25_offered_annual', 'dol_p75_offered_annual', 'dol_median_with_range_floor',
              'bls_median_annual', 'difference_usd', 'difference_percent'}
    return {k: (None if v == '' else int(v)) if k in ints else (None if v == '' else float(v)) if k in floats else v
            for k, v in r.items()}
