// Counts and positions for the "each dot is an employer group" field.

// Round shares to whole dots so the parts still add up to the total.
export function largestRemainder(values, total) {
  const sum = values.reduce((a, b) => a + b, 0);
  const exact = values.map(v => v / sum * total);
  const floors = exact.map(Math.floor);
  let left = total - floors.reduce((a, b) => a + b, 0);
  exact.map((v, i) => [v - floors[i], i]).sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => { if (left > 0) { floors[i] += 1; left -= 1; } });
  return floors;
}

// Dots per bin: one per employer group, or one per `perDot` approvals.
export function dotCounts(bins, perDot = 4) {
  const employers = bins.map(d => d.employer_count);
  const approvalTotal = Math.round(bins[0].population_initial_approvals / perDot);
  const approvals = largestRemainder(bins.map(d => d.initial_approvals), approvalTotal);
  return { employers, approvals, perDot };
}

// A column-first grid on whole or half pixels, so dots stay crisp; bins read left to right.
export function gridFor(count, width, targetHeight) {
  let best;
  for (const pitch of [1.5, 2, 3, 4, 5, 6, 7, 8]) {
    const cols = Math.max(1, Math.floor(width / pitch));
    const rows = Math.ceil(count / cols);
    const score = Math.abs(rows * pitch - targetHeight);
    if (!best || score < best.score) best = { pitch, rows, cols, score };
  }
  const { pitch, rows, cols } = best;
  return { rows, cols, pitch, height: rows * pitch, size: pitch >= 3 ? pitch - 1 : pitch - .5,
    at: i => [Math.floor(i / rows) * pitch, (i % rows) * pitch] };
}

// Particles keep their bin; each has a position in both views, or none.
export function particles(counts) {
  const list = [];
  counts.employers.forEach((nE, bin) => {
    const nA = counts.approvals[bin];
    for (let j = 0; j < Math.max(nE, nA); j++) list.push({ bin, inE: j < nE, inA: j < nA, j });
  });
  const offsets = arr => arr.map((_, i) => arr.slice(0, i).reduce((a, b) => a + b, 0));
  const offE = offsets(counts.employers), offA = offsets(counts.approvals);
  for (const p of list) {
    p.iE = offE[p.bin] + Math.max(0, Math.min(p.j, counts.employers[p.bin] - 1));
    p.iA = offA[p.bin] + Math.max(0, Math.min(p.j, counts.approvals[p.bin] - 1));
  }
  return list;
}
