"""Wage sample rules, BLS status handling, output invariants and failure cases.

The ~420 MB LCA originals are untracked, so CI checks the committed output against
the checksum recorded by the last full run. Set WAGES_FULL=1 locally (with the
originals in data/raw) to rebuild from raw and compare byte for byte.
"""
import copy
import csv
import hashlib
import io
import json
import os
import tempfile
import unittest
from datetime import date
from pathlib import Path

from scripts import wages
from scripts.pipeline import RAW, OUT


def case(**changes):
    record = dict(CASE_NUMBER='I-200-1', CASE_STATUS='Certified', VISA_CLASS='H-1B', FULL_TIME_POSITION='Y',
                  WAGE_UNIT_OF_PAY='Year', WAGE_RATE_OF_PAY_FROM=120000, WAGE_RATE_OF_PAY_TO=None,
                  SOC_CODE='15-1252.00', decision_date=date(2025, 1, 2), source_file='q2.xlsx')
    record.update(changes)
    return record


class SampleRuleTests(unittest.TestCase):
    def test_eligible_case(self):
        self.assertEqual(wages.classify(case()), (None, ('15-1252', 120000.0, False)))
        self.assertEqual(wages.classify(case(SOC_CODE='15-1252'))[1][0], '15-1252')
        self.assertEqual(wages.classify(case(WAGE_RATE_OF_PAY_FROM='$98,301.50'))[1][1], 98301.5)

    def test_q2_excel_text_wrapper_is_unwrapped(self):
        # FY2025 Q2 stores text as ="15-1252.00"; without unwrapping, ~114k cases were lost as invalid SOC.
        self.assertEqual(wages.classify(case(SOC_CODE='="15-1252.00"'))[1][0], '15-1252')
        self.assertEqual(wages.classify(case(VISA_CLASS='="H-1B"', CASE_STATUS='="Certified"'))[0], None)
        self.assertEqual(wages.text('="15-1299.08"'), '15-1299.08')
        self.assertEqual(wages.text('=15-1252'), '=15-1252')  # only the exact wrapper is removed

    def test_exclusions_follow_declared_order(self):
        self.assertEqual(wages.classify(case(VISA_CLASS='E-3 Australian', CASE_STATUS='Denied'))[0], 'not_h1b')
        self.assertEqual(wages.classify(case(CASE_STATUS='Certified - Withdrawn'))[0], 'not_certified')
        self.assertEqual(wages.classify(case(FULL_TIME_POSITION='N'))[0], 'part_time')
        self.assertEqual(wages.classify(case(WAGE_UNIT_OF_PAY='Hour', WAGE_RATE_OF_PAY_FROM=60))[0], 'non_annual_unit')
        for bad in [None, '', 0, -5, 'TBD', '1e5', True]:
            self.assertEqual(wages.classify(case(WAGE_RATE_OF_PAY_FROM=bad))[0], 'invalid_wage', bad)
        for bad in ['', None, '15-12520.00', 'SOFTWARE']:
            self.assertEqual(wages.classify(case(SOC_CODE=bad))[0], 'invalid_soc', bad)

    def test_ranges_use_lower_bound_only_in_sensitivity(self):
        reason, kept = wages.classify(case(WAGE_RATE_OF_PAY_TO=150000))
        self.assertEqual((reason, kept), ('wage_range', ('15-1252', 120000.0, True)))
        self.assertEqual(wages.classify(case(WAGE_RATE_OF_PAY_TO=120000))[0], None)  # equal bounds are one value
        self.assertEqual(wages.classify(case(WAGE_RATE_OF_PAY_TO=90000))[0], 'invalid_wage')  # inverted range

    def test_hourly_wages_are_never_annualized(self):
        self.assertIsNone(wages.classify(case(WAGE_UNIT_OF_PAY='Hour'))[1])

    def test_deduplicate_keeps_latest_determination(self):
        first = case(CASE_STATUS='Certified', decision_date=date(2024, 11, 1), source_file='q1.xlsx')
        later = case(CASE_STATUS='Certified - Withdrawn', decision_date=date(2025, 5, 1), source_file='q3.xlsx')
        unique, removed = wages.deduplicate([first, later, case(CASE_NUMBER='I-200-2')])
        self.assertEqual(removed, 1)
        self.assertEqual(next(r for r in unique if r['CASE_NUMBER'] == 'I-200-1')['CASE_STATUS'], 'Certified - Withdrawn')

    def test_summary_threshold_and_missing_bls(self):
        cases = [('15-1252', 100000.0 + i, False) for i in range(wages.MIN_CASES)]
        cases += [('15-1252', 50000.0, True), ('99-9999', 1.0, False)]
        occupations = {'15-1252': dict(title='Software Developers', status='unavailable', median=None, employment=None, row=7)}
        rows, eligible = wages.summarize(cases, occupations)
        self.assertEqual([r['soc_code'] for r in rows], ['15-1252'])
        row = rows[0]
        self.assertEqual((row['dol_eligible_cases'], row['dol_range_cases'], row['dol_cases_with_range_floor']), (1000, 1, 1001))
        self.assertIsNone(row['difference_usd'])
        self.assertIsNone(row['bls_median_annual'])
        wages.validate(rows)


class BLSTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bls = wages.read_bls(RAW / wages.BLS_FILE)

    def test_known_national_medians_and_markers(self):
        self.assertEqual(self.bls['15-1252']['median'], 135980.0)
        self.assertEqual(self.bls['15-1252']['title'], 'Software Developers')
        self.assertEqual(self.bls['13-2011']['median'], 83680.0)
        self.assertEqual(len(self.bls), 830)
        unavailable = [code for code, d in self.bls.items() if d['status'] != 'published']
        self.assertEqual(len(unavailable), 5)
        self.assertTrue(all(self.bls[c]['median'] is None for c in unavailable))


class OutputTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = json.loads((OUT / wages.REPORT).read_text())
        cls.rows, _ = wages.verify_committed(OUT)

    def test_full_fiscal_year_and_conservation(self):
        self.assertEqual(set(self.report['quarters']), set(wages.LCA_FILES.values()))
        self.assertEqual(self.report['quarters'][wages.LCA_FILES[1]]['first_decision'][:7], '2024-10')
        self.assertEqual(self.report['quarters'][wages.LCA_FILES[4]]['last_decision'][:7], '2025-09')
        self.assertEqual(sum(self.report['waterfall'].values()), self.report['unique_cases'])
        self.assertEqual(self.report['source_records'] - self.report['duplicate_case_records_removed'], self.report['unique_cases'])
        self.assertEqual(sum(r['dol_eligible_cases'] for r in self.rows), self.report['shown_cases'])
        self.assertLessEqual(self.report['shown_cases'], self.report['waterfall']['eligible'])
        self.assertLess(self.report['waterfall']['invalid_soc'], 100, 'SOC parsing regression (see the Q2 ="…" wrapper)')

    def test_comparisons_match_bls_original(self):
        bls = wages.read_bls(RAW / wages.BLS_FILE)
        for row in self.rows:
            source = bls[row['soc_code']]
            self.assertEqual(row['occupation'], source['title'])
            self.assertEqual(row['bls_status'], source['status'])
            self.assertEqual(row['bls_median_annual'], source['median'])
            self.assertEqual(row['bls_source_row'], source['row'])

    def test_tampering_fails(self):
        for mutate in [lambda rows: rows[0].update(difference_usd=1.0),
                       lambda rows: rows[0].update(bls_status='unavailable'),
                       lambda rows: rows[0].update(dol_eligible_cases=wages.MIN_CASES - 1),
                       lambda rows: rows.append(dict(rows[0]))]:
            rows = copy.deepcopy(self.rows)
            mutate(rows)
            with self.assertRaises(ValueError):
                wages.validate(rows)
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder)
            (out / wages.REPORT).write_text((OUT / wages.REPORT).read_text())
            (out / wages.OUTPUT).write_text((OUT / wages.OUTPUT).read_text().replace('Software Developers', 'Software developers'))
            with self.assertRaises(ValueError):
                wages.verify_committed(out)

    def test_untracked_originals_recorded_in_manifest(self):
        manifest = {r['file']: r for r in json.loads((RAW / 'manifest.json').read_text())}
        for name in wages.LCA_FILES.values():
            self.assertEqual(manifest[name]['status'], 'provided_local_untracked')
            self.assertEqual(len(manifest[name]['sha256']), 64)
            if (RAW / name).is_file():
                self.assertEqual(hashlib.sha256((RAW / name).read_bytes()).hexdigest(), manifest[name]['sha256'])
        for name in [wages.BLS_FILE, 'LCA_Record_Layout_FY2025_Q4.pdf']:
            self.assertEqual(manifest[name]['status'], 'provided_local')

    @unittest.skipUnless(os.environ.get('WAGES_FULL') and all((RAW / n).is_file() for n in wages.LCA_FILES.values()),
                         'Set WAGES_FULL=1 with the untracked LCA originals present (~7 minutes)')
    def test_full_rebuild_is_byte_identical(self):
        rows, report = wages.build(RAW)
        with tempfile.TemporaryDirectory() as folder:
            written = wages.write(Path(folder), rows, report)
            self.assertEqual((Path(folder) / wages.OUTPUT).read_bytes(), (OUT / wages.OUTPUT).read_bytes())
            self.assertEqual(written, self.report)


if __name__ == '__main__':
    unittest.main()
