// Facts used by the story that do not come from the processed pipeline CSVs.
// Each value was read from the official page or spreadsheet named beside it (retrieved 2026-11-30).

export const USCIS_REGISTRATION =
  "https://www.uscis.gov/working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/h-1b-electronic-registration-process";

// USCIS cap-season table: eligible registrations and selected registrations (all rounds).
// Selected counts are registrations, not people. Before FY2025 one person could hold several registrations.
export const lottery = [
  { fy: 2021, registrations: 269424, selected: 124415 },
  { fy: 2022, registrations: 301447, selected: 131924 },
  { fy: 2023, registrations: 474421, selected: 127600 },
  { fy: 2024, registrations: 758994, selected: 188400 },
  { fy: 2025, registrations: 470342, selected: 135137 },
  { fy: 2026, registrations: 343981, selected: 120141 },
];
export const lotteryTotals = lottery.reduce(
  (t, d) => ({ registrations: t.registrations + d.registrations, selected: t.selected + d.selected }),
  { registrations: 0, selected: 0 },
);

// IIE Open Doors 2026, "International Students by Place of Origin", 2025/26 column.
export const OPEN_DOORS_ORIGIN =
  "https://opendoorsdata.org/wp-content/uploads/2026/11/Census_All-Places-of-Origin-Selected-Years_OD26_Website.xlsx";
export const origins = {
  year: "2025/26",
  total: 1146163,
  places: [
    { id: "IND", name: "India", students: 339435 },
    { id: "CHN", name: "China", students: 254458 },
    { id: "GBR", name: "United Kingdom", students: 11277, who: "aaryan" },
    { id: "ITA", name: "Italy", students: 6822, who: "marco" },
    { id: "SSD", name: "South Sudan", students: 128, who: "santino" },
  ],
};

// IIE Open Doors 2026, "International Students by Detailed Academic Level", 2025/26.
export const OPEN_DOORS_LEVEL =
  "https://opendoorsdata.org/wp-content/uploads/2026/11/Census_Academic-Level_OD26_Website.xlsx";
export const opt = { year: "2025/26", opt: 335785, postCompletion: 196159, stem: 139626 };

// Rules (Study in the States / DHS; 8 CFR 214.1(l)(2)).
export const rules = {
  optMonths: 12,
  stemMonths: 24,
  optUnemploymentDays: 90,
  graceDays: 60,
  sources: {
    opt: "https://studyinthestates.dhs.gov/sevis-help-hub/student-records/fm-student-employment/f-1-optional-practical-training-opt",
    stem: "https://studyinthestates.dhs.gov/stem-opt-hub/additional-resources/stem-opt-extension-overview",
    grace: "https://www.law.cornell.edu/cfr/text/8/214.1",
  },
};

// Weighted selection final rule, 90 FR 60864 (Dec 29, 2025), first used for FY2027 registrations.
export const weighted = {
  url: "https://www.govinfo.gov/content/pkg/FR-2025-12-29/html/2025-23853.htm",
  levels: [
    { level: "I", label: "Entry", entries: 1 },
    { level: "II", label: "Qualified", entries: 2 },
    { level: "III", label: "Experienced", entries: 3 },
    { level: "IV", label: "Fully competent", entries: 4 },
  ],
};

// Approximate wage-level salaries for Marco's field. DOL sets levels I–IV near the 17th, 34th, 50th
// and 67th percentiles of the OEWS wage distribution; we interpolate those from BLS national
// percentiles (OEWS May 2025, 19-3094 Political Scientists). Real levels vary by metro area.
export const politicalScientists = { soc: "19-3094", p10: 83350, p25: 114030, p50: 142080, p75: 174180 };
const interpolate = (q, lo, hi, a, b) => a + ((q - lo) / (hi - lo)) * (b - a);
const ps = politicalScientists;
export const levelSalaries = [
  interpolate(17, 10, 25, ps.p10, ps.p25),
  interpolate(34, 25, 50, ps.p25, ps.p50),
  ps.p50,
  interpolate(67, 50, 75, ps.p50, ps.p75),
].map((v) => Math.round(v / 1000) * 1000);

export const places = {
  juba: { name: "Juba", lon: 31.5713, lat: 4.8594 },
  lincoln: { name: "Lincoln", lon: -96.7026, lat: 40.8136 },
  detroit: { name: "Detroit", lon: -83.0458, lat: 42.3314 },
};

export const oddsRange = (() => {
  const odds = lottery.map((d) => (d.selected / d.registrations) * 100);
  return { min: Math.min(...odds), max: Math.max(...odds) };
})();
