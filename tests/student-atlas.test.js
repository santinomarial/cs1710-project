import { csvParse } from "d3";
import test from "node:test";
import { playbackPosition } from "../src/atlas/playback.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const atlas = JSON.parse(readFileSync(new URL("../src/atlas/host-states.json", import.meta.url)));

const enrollment = csvParse(readFileSync(new URL("../data/processed/international_enrollment.csv", import.meta.url), "utf8"));
const national = new Map(enrollment.map(row => [row.academic_year, Number(row.total_international_students)]));

test("each annual map covers all 50 states and DC and reconciles to national enrollment", () => {
  assert.equal(Object.keys(atlas.states).length, 51);
  assert.equal(atlas.years.length, 11);
  for (const [i, frame] of atlas.years.entries()) {
    assert.equal(frame.year, (2014+i) + "/" + String(2015+i).slice(-2));
    assert.equal(frame.source, i === 0 ? 0 : 1);
    assert.deepEqual(Object.keys(frame.counts).sort(), Object.keys(atlas.states).sort());
    const mappedTotal = Object.values(frame.counts).reduce((sum, count) => sum + count, 0);
    assert.equal(mappedTotal + frame.territories, national.get(frame.year));
    for (const [code, count] of Object.entries(frame.counts)) {
      const page = atlas.sources[frame.source].statePages[code];
      assert.ok((i === 0 ? [55, 56] : [46, 47]).includes(page));
      assert.ok(atlas.states[code].path.startsWith("M"));
      assert.ok(atlas.states[code].center.every(Number.isFinite));
      assert.ok(Number.isInteger(count) && count > 0);
    }
  }
});

test("state comparisons include smaller hosts and retain the published coast-to-coast gaps", () => {
  const first = atlas.years[0].counts;
  const last = atlas.years.at(-1).counts;
  assert.equal(first.CA - first.NY, 28372);
  assert.equal(last.CA - last.NY, 1552);
  assert.equal(first.MO, 21703);
  assert.equal(last.MO, 36341);
  assert.equal(first.IN, 28104);
  assert.equal(last.IN, 30921);
  assert.deepEqual([first.AK, last.AK], [533, 304]);
  assert.deepEqual([first.DC, last.DC], [10556, 11988]);
});

test("an early animation frame keeps the map on its current academic year", () => {
  assert.equal(playbackPosition(0, -6, 10), 0);
  assert.equal(playbackPosition(4.5, -2, 10), 4.5);
  assert.equal(playbackPosition(4.5, 800, 10), 5);
  assert.equal(playbackPosition(9.5, 1600, 10), 10);
});
