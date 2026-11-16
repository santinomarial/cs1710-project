import { csvParse } from "d3";

const STATUSES = new Set(["published", "top_coded", "unavailable", "no_detailed_bls_estimate"]);
const MONEY = ["dol_median_offered_annual", "dol_p25_offered_annual", "dol_p75_offered_annual", "dol_median_with_range_floor"];
const COUNTS = ["dol_eligible_cases", "dol_range_cases", "dol_cases_with_range_floor"];

function require(ok, message) {
  if (!ok) throw new Error(`Wage data: ${message}`);
}

const optional = value => (value === "" ? null : +value);

/** Parse the pipeline CSV. Missing BLS values stay null; never coerced to zero. */
export function parseWages(text, minCases) {
  const rows = csvParse(text, d => {
    const row = { ...d };
    for (const key of [...MONEY, ...COUNTS]) {
      row[key] = +d[key];
      require(Number.isFinite(row[key]) && row[key] > 0 || (key === "dol_range_cases" && row[key] === 0), `${d.soc_code}: invalid ${key}`);
    }
    for (const key of ["bls_median_annual", "bls_employment", "difference_usd", "difference_percent"]) row[key] = optional(d[key]);
    return row;
  });
  require(rows.length > 0, "no occupations");
  require(new Set(rows.map(d => d.soc_code)).size === rows.length, "duplicate occupations");
  for (const d of rows) {
    require(/^\d{2}-\d{4}$/.test(d.soc_code), `bad SOC ${d.soc_code}`);
    require(STATUSES.has(d.bls_status), `${d.soc_code}: unknown BLS status ${d.bls_status}`);
    const published = d.bls_status === "published";
    require(published === (d.bls_median_annual !== null), `${d.soc_code}: BLS status and value disagree`);
    require(published === (d.difference_usd !== null) && published === (d.difference_percent !== null), `${d.soc_code}: difference without a published BLS median`);
    require(d.dol_p25_offered_annual <= d.dol_median_offered_annual && d.dol_median_offered_annual <= d.dol_p75_offered_annual, `${d.soc_code}: quartiles out of order`);
    require(d.dol_cases_with_range_floor === d.dol_eligible_cases + d.dol_range_cases, `${d.soc_code}: case counts`);
    if (minCases !== undefined) require(d.dol_eligible_cases >= minCases, `${d.soc_code}: below the display rule`);
    if (published) require(Math.abs(d.dol_median_offered_annual - d.bls_median_annual - d.difference_usd) < 0.01, `${d.soc_code}: difference arithmetic`);
  }
  return rows;
}

/** DOL median under the selected sample rule. */
export const dolMedian = (d, includeRanges) => (includeRanges ? d.dol_median_with_range_floor : d.dol_median_offered_annual);

/** Signed gap under the selected rule; null when BLS has no published median. */
export function gap(d, includeRanges) {
  if (d.bls_median_annual === null) return null;
  const value = dolMedian(d, includeRanges);
  return { usd: value - d.bls_median_annual, percent: (value / d.bls_median_annual - 1) * 100 };
}

export function wageRows(rows, { query = "", sort = "cases", includeRanges = false } = {}) {
  const q = query.trim().toLowerCase();
  const filtered = rows.filter(d => !q || d.occupation.toLowerCase().includes(q) || d.soc_code.includes(q));
  const order = {
    cases: (a, b) => b.dol_eligible_cases - a.dol_eligible_cases,
    alpha: (a, b) => a.occupation.localeCompare(b.occupation),
    // Unpublished BLS rows have no gap; they sort last rather than as zero.
    gap: (a, b) => (gap(b, includeRanges)?.percent ?? -Infinity) - (gap(a, includeRanges)?.percent ?? -Infinity),
  }[sort];
  return [...filtered].sort((a, b) => order(a, b) || a.soc_code.localeCompare(b.soc_code));
}

export const usd = value => `$${Math.round(value).toLocaleString("en-US")}`;
export const signedPercent = value => `${value > 0 ? "+" : value < 0 ? "−" : "±"}${Math.abs(value).toFixed(1)}%`;
