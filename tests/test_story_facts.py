"""Facts in src/app/facts.js that come from files in data/raw are checked against those files."""
import io
import re
import unittest
import zipfile
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]


class PoliticalScientistPercentiles(unittest.TestCase):
    def test_bls_percentiles_match_facts(self):
        archive = zipfile.ZipFile(ROOT / 'data/raw/oesm25nat.zip')
        name = next(n for n in archive.namelist() if n.endswith('.xlsx'))
        sheet = openpyxl.load_workbook(io.BytesIO(archive.read(name)), read_only=True, data_only=True).worksheets[0]
        rows = sheet.iter_rows(values_only=True)
        index = {h: i for i, h in enumerate(next(rows))}
        row = next(r for r in rows if r[index['OCC_CODE']] == '19-3094' and r[index['O_GROUP']] == 'detailed')
        facts = (ROOT / 'src/app/facts.js').read_text()
        stated = dict(re.findall(r'(p10|p25|p50|p75): (\d+)', facts.split('politicalScientists')[1].split('}')[0]))
        for key, column in [('p10', 'A_PCT10'), ('p25', 'A_PCT25'), ('p50', 'A_MEDIAN'), ('p75', 'A_PCT75')]:
            self.assertEqual(int(stated[key]), row[index[column]], key)


if __name__ == '__main__':
    unittest.main()
