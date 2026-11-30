import { csvParse } from "d3";
import wageText from "../../data/processed/wage_comparison.csv?raw";
import wageReport from "../../data/processed/wage_validation.json";
import sizeText from "../../data/processed/uscis_fy2025_employer_sizes.csv?raw";
import reconciliation from "../../data/processed/uscis_fy2025_reconciliation.json";
import manifest from "../../data/raw/manifest.json";
import { parseWages } from "../wages";

export const wages = parseWages(wageText, wageReport.min_cases);
export const softwareDevelopers = wages.find((row) => row.soc_code === "15-1252");
export const comparableWages = wages.filter((row) => row.difference_percent !== null)
  .sort((a, b) => b.difference_percent - a.difference_percent);
export const aboveMedianCount = comparableWages.filter((row) => row.difference_percent > 0).length;
export { wageReport, manifest };

/** Every named FY2025 sponsor, expanded from the exact size table (one entry per employer). */
export const sponsors = (() => {
  const rows = csvParse(sizeText, (d) => ({
    size: +d.initial_approvals_per_employer,
    count: +d.employer_count,
    names: d.named_employers ? d.named_employers.split(" | ") : [],
  }));
  const list = [];
  for (const r of rows) {
    for (let i = 0; i < r.count; i += 1) list.push({ size: r.size, name: r.names[i] ?? null });
  }
  const total = list.reduce((s, d) => s + d.size, 0);
  if (list.length !== 29350 || total !== reconciliation.category_totals.initial_approvals - reconciliation.unnamed_initial_approvals) {
    throw new Error("Sponsor size table does not match the USCIS reconciliation");
  }
  return { list, total, transfers: reconciliation.category_totals.change_of_employer_approvals };
})();

// Vite publishes each processed CSV as a download (checked by scripts/verify-pages.mjs).
const urls = import.meta.glob("../../data/processed/*.csv", { query: "?url", import: "default", eager: true });
export const downloads = Object.entries(urls).map(([path, url]) => ({ name: path.split("/").at(-1), url }));
