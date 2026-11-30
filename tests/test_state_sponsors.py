import csv
import unittest

from scripts.build_state_sponsors import CSV_NAME, OUT, RECORDS, state_rows


def base(**overrides):
    row = dict(initial_approvals="0", petitioner_state="", name_status="exact",
               employer_group_id="g", source_file="f.csv", source_url="u", fiscal_year="2025")
    row.update(overrides)
    return row


class StateSponsorTests(unittest.TestCase):
    def test_published_states_reconcile_to_the_national_total(self):
        with RECORDS.open(newline="", encoding="utf-8") as f:
            rows, recon = state_rows(csv.DictReader(f))
        self.assertEqual(len(rows), 51)
        self.assertEqual(recon, dict(total=114804, states_and_dc=114396, territories=385, unmapped=23))
        by_state = {r["state"]: r for r in rows}
        self.assertEqual(by_state["CA"]["initial_approvals"], 21552)
        self.assertEqual(by_state["TX"]["initial_approvals"], 12618)
        with (OUT / CSV_NAME).open(newline="", encoding="utf-8") as f:
            published = list(csv.DictReader(f))
        self.assertEqual([(r["state"], int(r["initial_approvals"])) for r in published],
                         [(r["state"], r["initial_approvals"]) for r in rows])

    def test_territories_and_unknown_codes_stay_out_of_the_map_but_in_the_total(self):
        rows, recon = state_rows([
            base(initial_approvals="3", petitioner_state="MA", employer_group_id="a"),
            base(initial_approvals="2", petitioner_state="MA", employer_group_id="a"),
            base(initial_approvals="1", petitioner_state="MA", employer_group_id="b", name_status="missing"),
            base(initial_approvals="4", petitioner_state="PR"),
            base(initial_approvals="1", petitioner_state="XX"),
            base(initial_approvals="0", petitioner_state="NY", employer_group_id="c"),
        ])
        ma = next(r for r in rows if r["state"] == "MA")
        ny = next(r for r in rows if r["state"] == "NY")
        self.assertEqual((ma["initial_approvals"], ma["employer_groups"]), (6, 1))
        self.assertEqual((ny["initial_approvals"], ny["employer_groups"]), (0, 0))
        self.assertEqual(recon, dict(total=11, states_and_dc=6, territories=4, unmapped=1))


if __name__ == "__main__":
    unittest.main()
