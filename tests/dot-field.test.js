import { csvParse } from "d3";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dotCounts, gridFor, largestRemainder, particles } from "../src/dotField.js";

const bins = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_distribution.csv", import.meta.url), "utf8"))
  .map(d => ({ ...d, employer_count: +d.employer_count, initial_approvals: +d.initial_approvals,
    population_initial_approvals: +d.population_initial_approvals }));

test("largest remainder keeps the total", () => {
  assert.deepEqual(largestRemainder([1, 1, 1], 10), [4, 3, 3]);
});

test("dot field draws one dot per employer group and one per four approvals", () => {
  const counts = dotCounts(bins, 4);
  assert.equal(counts.employers.reduce((a, b) => a + b, 0), 29350);
  assert.equal(counts.approvals.reduce((a, b) => a + b, 0), Math.round(114798 / 4));
  const singleShare = counts.approvals[0] / counts.approvals.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(singleShare - 0.15979) < 0.0005, "rounded dots keep the 16.0% approval share");
  const list = particles(counts);
  assert.equal(list.filter(p => p.inE).length, 29350);
  assert.equal(list.filter(p => p.inA).length, counts.approvals.reduce((a, b) => a + b, 0));
});

test("dot grid fits its width on half-pixel steps", () => {
  for (const width of [320, 390, 768, 1232]) {
    const grid = gridFor(29350, width, width < 560 ? 360 : 300);
    assert.ok(grid.cols * grid.pitch <= width && grid.rows * grid.cols >= 29350);
    assert.ok(Number.isInteger(grid.at(29349)[0] * 2));
  }
});
