import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { csvFormat, csvParse } from "d3";
import { gap, parseWages, signedPercent, wageRows } from "../src/wages.js";

const text = readFileSync(new URL("../data/processed/wage_comparison.csv", import.meta.url), "utf8");
const report = JSON.parse(readFileSync(new URL("../data/processed/wage_validation.json", import.meta.url), "utf8"));
const rows = parseWages(text, report.min_cases);
const raw = csvParse(text);
const variant = (changes, source = raw.find(d => d.soc_code === "15-1252")) => csvFormat([{ ...source, ...changes }], raw.columns);

test("wage CSV parses with the pipeline's display rule and totals", () => {
  assert.equal(rows.length, report.shown_occupations);
  assert.equal(rows.reduce((sum, d) => sum + d.dol_eligible_cases, 0), report.shown_cases);
  const software = rows.find(d => d.soc_code === "15-1252");
  assert.equal(software.bls_median_annual, 135980);
  assert.equal(software.occupation, "Software Developers");
});

test("unpublished BLS medians stay null and never produce a gap", () => {
  const missing = { bls_status: "unavailable", bls_median_annual: "", difference_usd: "", difference_percent: "" };
  const [row] = parseWages(variant(missing));
  assert.equal(row.bls_median_annual, null);
  assert.equal(gap(row, false), null);
  assert.throws(() => parseWages(variant({ ...missing, difference_usd: "100" })), /difference without a published BLS median/);
});

test("corrupted values and display-rule violations are rejected", () => {
  for (const [key, value] of [["dol_median_offered_annual", "0"], ["bls_status", "zero"], ["soc_code", "15-125"]]) {
    assert.throws(() => parseWages(variant({ [key]: value })));
  }
  assert.throws(() => parseWages(variant({}), Infinity), /below the display rule/);
  assert.throws(() => parseWages(csvFormat([raw[0], raw[0]], raw.columns)), /duplicate/);
});

test("sorting, search and the range sensitivity rule", () => {
  const byCases = wageRows(rows, { sort: "cases" });
  assert.ok(byCases.every((d, i) => i === 0 || byCases[i - 1].dol_eligible_cases >= d.dol_eligible_cases));
  const byGap = wageRows(rows, { sort: "gap", includeRanges: true });
  const gaps = byGap.map(d => gap(d, true)?.percent ?? null);
  const published = gaps.filter(g => g !== null);
  assert.deepEqual(gaps.slice(0, published.length), published, "unpublished rows sort last");
  assert.ok(published.every((g, i) => i === 0 || published[i - 1] >= g));
  assert.deepEqual(wageRows(rows, { query: "15-1252" }).map(d => d.soc_code), ["15-1252"]);
  assert.equal(wageRows(rows, { query: "no such job" }).length, 0);
  const d = rows.find(r => r.bls_median_annual !== null);
  assert.equal(gap(d, true).usd, d.dol_median_with_range_floor - d.bls_median_annual);
  assert.equal(signedPercent(-2.14), "−2.1%");
});
