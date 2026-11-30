import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { csvParse } from "d3";
import { optLayout, optSeries } from "../src/optLayout.js";

const rows = csvParse(readFileSync(new URL("../data/processed/opt_growth.csv", import.meta.url), "utf8"), d => ({
  ...d, start_year: +d.start_year, opt_students: +d.opt_students, enrolled_students: +d.enrolled_students, total_international_students: +d.total_international_students,
}));

test("OPT layouts preserve every real observation in both time ranges", () => {
  for (const start of [1979, 2005]) {
    const layout = optLayout(rows, start, 1100);
    assert.deepEqual(layout.rows, rows.filter(d => d.start_year >= start));
    assert.equal(layout.rows.at(-1).opt_students, 294253);
    assert.equal(layout.bands.length, start === 1979 ? 46 : 20);
    assert.equal(layout.y.domain()[0], 0);
    for (const key of Object.keys(optSeries)) {
      assert.equal(layout.multiple(layout.rows[0], key), 1);
      assert.equal(layout.multiple(layout.rows.at(-1), key), rows.at(-1)[key] / layout.rows[0][key]);
      assert.ok(layout.paths[key].startsWith("M") && !/NaN|Infinity/.test(layout.paths[key]));
      assert.ok(layout.rows.every(row => layout.multiple(row, key) <= layout.y.domain()[1]));
    }
  }
});

test("year targets cover the plot without gaps or overlap at phone and desktop widths", () => {
  for (const width of [254, 324, 700, 1180]) for (const start of [1979, 2005]) {
    const { bands, x } = optLayout(rows, start, width);
    assert.equal(bands[0].left, x.range()[0]);
    assert.equal(bands.at(-1).right, x.range()[1]);
    bands.forEach(({ row, left, right }, i) => {
      assert.ok(right > left);
      assert.ok(x(row.start_year) >= left && x(row.start_year) <= right);
      if (i) assert.equal(left, bands[i - 1].right);
      assert.equal(rows.find(d => d.start_year === row.start_year), row);
    });
  }
});

test("sparse observations create targets only for observed years, without inventing counts", () => {
  const sparse = rows.filter(d => [2005, 2008, 2024].includes(d.start_year));
  const { bands, x } = optLayout(sparse, 2005, 700);
  assert.deepEqual(bands.map(d => d.row.start_year), [2005, 2008, 2024]);
  assert.equal(bands[0].right, (x(2005) + x(2008)) / 2);
  assert.equal(bands[1].right, (x(2008) + x(2024)) / 2);
});

test("annual changes use consecutive reported years even across the period boundary", () => {
  const recent = optLayout(rows, 2005, 700, true);
  const full = optLayout(rows, 1979, 350, true);
  assert.equal(recent.value(recent.rows[0], "opt_students").toFixed(1), "15.4");
  assert.equal(full.value(full.rows[0], "opt_students"), null);
  for (const key of Object.keys(optSeries)) {
    assert.equal(recent.value(recent.rows[0], key), full.value(recent.rows[0], key));
    assert.ok(!/NaN|Infinity/.test(full.paths[key]));
  }
  assert.equal(recent.value(recent.rows.at(-1), "opt_students").toFixed(1), "21.2");
  assert.equal(recent.value(recent.rows.at(-1), "enrolled_students").toFixed(2), "-0.04");
  assert.ok(recent.y.domain()[0] < 0 && recent.y.domain()[1] > 0);
  const sparse = optLayout([rows[0], rows[2]], 1979, 700, true);
  assert.equal(sparse.value(rows[2], "opt_students"), null);
  assert.equal(sparse.paths.opt_students, null);
});
