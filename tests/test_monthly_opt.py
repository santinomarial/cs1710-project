import csv
import io
import unittest

from scripts.build_monthly_opt import FIELDS, monthly_counts, published_rows


class MonthlyOptTests(unittest.TestCase):
    def test_source_months_independently_recounted_from_individual_records(self):
        controls = {"2005-10": 67636, "2006-03": 63770, "2006-09": 57002,
                    "2013-10": 114962, "2014-03": 117135, "2014-09": 142511,
                    "2021-10": 190549, "2022-03": 174288, "2022-09": 209085}
        rows = published_rows()
        self.assertEqual(len(rows), 204)
        self.assertEqual({r["month"]: r["authorized_students"] for r in rows if r["month"] in controls}, controls)

    def test_authorizations_union_by_person_and_are_clipped_to_the_fiscal_year(self):
        stream = io.StringIO()
        writer = csv.writer(stream)
        writer.writerow(FIELDS)
        writer.writerows([
            ("f1", "opt", "post-completion", "2005-09-15", "2005-10-31", "A"),
            ("f1", "opt", "stem", "2005-10-31", "2005-11-01", "A"),
            ("f1", "opt", "stem", "2005-10-31", "2005-11-01", "A"),
            ("f1", "opt", "post-completion", "2006-09-30", "2007-01-20", "B"),
            ("f1", "opt", "pre-completion", "2006-01-15", "2006-03-20", "C"),
            ("j1", "opt", "post-completion", "2006-04-15", "2006-05-20", "D"),
            ("f1", "opt", "stem", "2005-11-01", "", "E"),
            ("f1", "opt", "stem", "2006-04-01", "2006-03-31", "F"),
        ])
        stream.seek(0)
        counts, people, excluded = monthly_counts(stream, 2006)
        self.assertEqual(counts, [1, 1] + [0] * 9 + [1])
        self.assertEqual(people, 2)
        self.assertEqual(excluded, {"incomplete": 1, "reversed": 1})
