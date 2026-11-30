import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { csvParse, csvFormat } from "d3";
import { parseEmployerDistribution, percentage, dodge, shareShiftLayout } from "../src/distribution.js";
const original = readFileSync(new URL("../data/processed/uscis_fy2025_distribution.csv", import.meta.url), "utf8");
const modified = change => { const rows = csvParse(original); change(rows); return csvFormat(rows); };

test("real processed bins conserve named groups and approvals while accounting for unnamed records", () => {
  const { total, bins } = parseEmployerDistribution(original);
  assert.equal(total.population_employers, 29350);
  assert.equal(total.population_initial_approvals + total.excluded_unnamed_initial_approvals, 114804);
  assert.equal(total.excluded_unnamed_records, 11);
  assert.deepEqual(bins.map(d => d.employer_count), [18343, 8090, 1561, 1113, 144, 87, 12]);
  assert.equal(bins.reduce((s, d) => s + d.initial_approvals, 0), 114798);
});
test("row order does not change meaning", () => {
  assert.deepEqual(parseEmployerDistribution(modified(rows => rows.reverse())), parseEmployerDistribution(original));
});
test("missing, duplicate and overlapping bins fail", () => {
  for (const change of [r => r.pop(), r => { r[6] = r[5]; }, r => { r[1].lower_bound = "1"; }])
    assert.throws(() => parseEmployerDistribution(modified(change)));
});
test("invalid and missing values fail; small positive shares never display as zero", () => {
  for (const value of ["", "NaN", "Infinity", "-1", "101"])
    assert.throws(() => parseEmployerDistribution(modified(r => { r[1].approval_share_percent = value; })));
  for (const value of ["", "1.5", "-1"])
    assert.throws(() => parseEmployerDistribution(modified(r => { r[1].employer_count = value; })));
  assert.equal(percentage(12 / 29350 * 100), "<0.1%");
  assert.equal(percentage(0), "0.0%");
});
test("rejects lost source, changed populations, periods, and totals", () => {
  for (const [key, value] of [["source_file", ""], ["source_url", ""], ["fiscal_year", "2024"],
    ["population", "unique workers"], ["identity_method", "tax_suffix_only"], ["source_type", "secondary"],
    ["population_employers", "29351"], ["excluded_unnamed_initial_approvals", "0"]])
    assert.throws(() => parseEmployerDistribution(modified(r => { r[2][key] = value; })));
});
test("rejects inconsistent counts, percentages and bin totals", () => {
  for (const [key, value] of [["employer_count", "100"], ["initial_approvals", "1"], ["employer_share_percent", "50"]])
    assert.throws(() => parseEmployerDistribution(modified(r => { r[2][key] = value; })));
  assert.throws(() => parseEmployerDistribution(modified(r => r.forEach(d => { d.population_initial_approvals = "114804"; }))));
});
test("the one-approval band uses two distinct named-population denominators", () => {
  const { total, bins } = parseEmployerDistribution(original);
  const one = bins[0];
  assert.equal(one.employer_count, 18343);
  assert.equal(one.initial_approvals, 18343);
  assert.equal(percentage(one.employer_share_percent), "62.5%");
  assert.equal(percentage(one.approval_share_percent), "16.0%");
  assert.ok(Math.abs(one.employer_share_percent - 18343 / total.population_employers * 100) < 1e-8);
  assert.ok(Math.abs(one.approval_share_percent - 18343 / total.population_initial_approvals * 100) < 1e-8);
  assert.equal(total.population_initial_approvals, 114798);
});

test("share-shift columns fill the same height and labels never overlap", () => {
  const { bins } = parseEmployerDistribution(original);
  const layout = shareShiftLayout(bins, 50, 450);
  assert.ok(Math.abs(layout.at(-1).left[1] - 450) < 1e-6 && Math.abs(layout.at(-1).right[1] - 450) < 1e-6);
  assert.ok(Math.abs(layout[0].left[1] - layout[0].left[0] - 400 * 0.6249744) < 1e-3);
  for (const side of ["leftLabel", "rightLabel"])
    for (let i = 1; i < layout.length; i++) assert.ok(layout[i][side] - layout[i - 1][side] >= 17 - 1e-9);
  assert.deepEqual(dodge([10, 10, 10], 5, 0, 100), [10, 15, 20]);
  assert.deepEqual(dodge([98, 99, 100], 5, 0, 100), [90, 95, 100]);
});
