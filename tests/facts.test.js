import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { csvParse } from "d3";
import { lottery, lotteryTotals, origins, opt, weighted } from "../src/app/facts.js";

test("lottery figures match the USCIS registration table", () => {
  assert.deepEqual(lottery.map((d) => d.fy), [2021, 2022, 2023, 2024, 2025, 2026]);
  const fy = Object.fromEntries(lottery.map((d) => [d.fy, d]));
  assert.deepEqual([fy[2024].registrations, fy[2024].selected], [758994, 188400]);
  assert.deepEqual([fy[2026].registrations, fy[2026].selected], [343981, 120141]);
  for (const d of lottery) assert.ok(d.selected > 0 && d.selected < d.registrations);
  assert.deepEqual(lotteryTotals, { registrations: 2618609, selected: 827617 });
});

test("Open Doors 2025/26 figures read from the IIE spreadsheets", () => {
  const by = Object.fromEntries(origins.places.map((p) => [p.id, p.students]));
  assert.deepEqual(by, { IND: 339435, CHN: 254458, GBR: 11277, ITA: 6822, SSD: 128 });
  assert.equal(origins.total, 1146163);
  assert.ok(Object.values(by).reduce((a, b) => a + b, 0) < origins.total);
  assert.deepEqual([opt.opt, opt.postCompletion, opt.stem], [335785, 196159, 139626]);
});

test("weighted selection gives one to four entries by wage level", () => {
  assert.deepEqual(weighted.levels.map((l) => l.entries), [1, 2, 3, 4]);
});

test("employer size table conserves the binned USCIS population", () => {
  const sizes = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_employer_sizes.csv", import.meta.url), "utf8"));
  const bins = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_distribution.csv", import.meta.url), "utf8"));
  const employers = sizes.reduce((s, r) => s + +r.employer_count, 0);
  const approvals = sizes.reduce((s, r) => s + +r.initial_approvals, 0);
  assert.equal(employers, +bins[0].population_employers);
  assert.equal(approvals, +bins[0].population_initial_approvals);
  for (const r of sizes) assert.equal(+r.initial_approvals, +r.initial_approvals_per_employer * +r.employer_count);
  const named = sizes.filter((r) => r.named_employers);
  assert.equal(named.reduce((s, r) => s + +r.employer_count, 0), +bins.find((b) => b.bin_label === "501+").employer_count);
});

test("wage-level salaries interpolate the BLS percentiles and the odds range spans the table", async () => {
  const { levelSalaries, politicalScientists: p, oddsRange } = await import("../src/app/facts.js");
  assert.deepEqual(levelSalaries, [98000, 124000, 142000, 164000]);
  assert.ok(p.p10 < levelSalaries[0] && levelSalaries[0] < p.p25 && levelSalaries[1] < p.p50 && levelSalaries[3] < p.p75);
  assert.equal(Math.round(oddsRange.min), 25);
  assert.equal(Math.round(oddsRange.max), 46);
});
