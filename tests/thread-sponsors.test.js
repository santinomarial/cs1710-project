import { csvParse } from "d3";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { threadSponsors } from "../src/threadSponsors.js";

const groups = new Map(csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_employers.csv", import.meta.url), "utf8"))
  .map(d => [d.employer_group_id, d]));

test("the three followed sponsors match the USCIS FY2025 export", () => {
  for (const s of threadSponsors) {
    const row = groups.get(s.id);
    assert.ok(row, `${s.name} group exists`);
    assert.equal(row.employer_name.toUpperCase(), s.name.toUpperCase());
    assert.equal(Number(row.initial_approvals), s.approvals, `${s.name} initial approvals`);
  }
});

test("the largest-sponsor facts quoted in the story hold", () => {
  const bins = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_distribution.csv", import.meta.url), "utf8"));
  const large = bins.filter(d => Number(d.lower_bound) > 100);
  assert.equal(large.reduce((s, d) => s + Number(d.employer_count), 0), 99);
  assert.ok(Math.abs(large.reduce((s, d) => s + Number(d.approval_share_percent), 0) - 25.9) < 0.05);
  // Rochester General is "one of only 99 sponsors with more than 100".
  assert.ok(threadSponsors[0].approvals > 100);
});

test("the overall-ranking facts in the rankings chapter hold", () => {
  const rows = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_employers.csv", import.meta.url), "utf8"))
    .sort((a, b) => Number(b.initial_approvals) - Number(a.initial_approvals));
  assert.equal(rows[0].employer_name, "AMAZON COM SERVICES LLC");
  assert.equal(Number(rows[0].initial_approvals), 3009);
  assert.equal(rows.findIndex(d => d.employer_name.toUpperCase() === "INFOSYS LIMITED") + 1, 30);
});

test("the three followed sponsors are each in the top 1% by volume", () => {
  const bins = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_distribution.csv", import.meta.url), "utf8"));
  const atLeast51 = bins.filter(d => Number(d.lower_bound) >= 51);
  assert.ok(atLeast51.reduce((s, d) => s + Number(d.employer_share_percent), 0) < 1);
  for (const t of threadSponsors) assert.ok(t.approvals >= 51, t.name);
});

test("the Big Tech baseline matches the USCIS FY2025 export", async () => {
  const { bigTech } = await import("../src/threadSponsors.js");
  const rows = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_employers.csv", import.meta.url), "utf8"));
  const pattern = /^(AMAZON|GOOGLE|MICROSOFT|META PLATFORMS|APPLE INC)/;
  const hits = rows.filter(d => pattern.test(d.employer_name) && Number(d.initial_approvals) > 0);
  const approvals = hits.reduce((s, d) => s + Number(d.initial_approvals), 0);
  assert.equal(hits.length, bigTech.groups);
  assert.equal(approvals, bigTech.approvals);
  const bins = csvParse(readFileSync(new URL("../data/processed/uscis_fy2025_distribution.csv", import.meta.url), "utf8"));
  assert.equal((100 * approvals / Number(bins[0].population_initial_approvals)).toFixed(1), String(bigTech.share));
});
