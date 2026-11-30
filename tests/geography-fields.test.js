import { csvParse } from "d3";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const atlas = JSON.parse(read("../src/atlas/host-states.json"));
const states = csvParse(read("../data/processed/uscis_fy2025_states.csv"));
const fields = csvParse(read("../data/processed/fields_of_study.csv"));
const enrollment = csvParse(read("../data/processed/international_enrollment.csv"));

test("sponsor map covers exactly the student map's 50 states and D.C.", () => {
  assert.deepEqual(states.map(d => d.state).sort(), Object.keys(atlas.states).sort());
  const mapped = states.reduce((sum, d) => sum + Number(d.initial_approvals), 0);
  assert.equal(mapped + 385 + 23, 114804);
  assert.ok(states.every(d => Number(d.employer_groups) >= 31));
  assert.equal(states.filter(d => Number(d.employer_groups) >= 100).length, 37);
});

test("field-of-study totals match Open Doors, except 2004/05–2007/08 which exclude OPT", () => {
  const totals = new Map(enrollment.map(d => [d.academic_year, Number(d.total_international_students)]));
  const years = [...new Set(fields.map(d => d.academic_year))];
  assert.equal(years.length, 27);
  for (const year of years) {
    const rows = fields.filter(d => d.academic_year === year);
    assert.equal(rows.length, 15);
    const sum = rows.reduce((s, d) => s + Number(d.students), 0);
    const enrolledOnly = ["2004/05", "2005/06", "2006/07", "2007/08"].includes(year);
    if (enrolledOnly) assert.ok(totals.get(year) - sum > 20000, `${year} should exclude OPT`);
    else assert.ok(Math.abs(sum - totals.get(year)) <= 3, `${year}: ${sum} vs ${totals.get(year)}`);
  }
  const latest = fields.filter(d => d.academic_year === "2024/25");
  const top = latest.reduce((a, b) => Number(a.students) > Number(b.students) ? a : b);
  assert.equal(top.field_of_study, "Math and Computer Science");
});

import { employerType } from "../src/employerTypes.js";
test("name rule finds 57 universities and 3 hospitals in ICE's top 200", () => {
  const ice = csvParse(read("../data/processed/opt_employers.csv"));
  const count = type => ice.filter(d => employerType(d.employer_name) === type);
  assert.equal(count("university").length, 57);
  assert.equal(count("hospital").length, 3);
  assert.equal(count("university").reduce((s, d) => s + Number(d.total_opt_or_stem_opt_participants), 0), 32015);
  for (const name of ["Amazon", "Battelle Memorial Institute", "Bright Mind Enrichment and Schooling", "Massachusetts General Hospital"])
    assert.notEqual(employerType(name), "university");
});
