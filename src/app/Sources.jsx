import { downloads, sponsors, wageReport } from "./data";
import Restart from "./Restart";
import { fmt } from "./canvas";
import { OPEN_DOORS_LEVEL, OPEN_DOORS_ORIGIN, USCIS_REGISTRATION, rules, weighted } from "./facts";

const SOURCES = [
  ["H-1B lottery", [
    ["USCIS, H-1B Electronic Registration Process", "Eligible and selected registrations, FY2021–FY2026. Selected counts are registrations, not people.", USCIS_REGISTRATION],
    ["Federal Register, 90 FR 60864 (Dec 29, 2025)", "Weighted selection by wage level, first used for FY2027 registrations.", weighted.url],
  ]],
  ["Wages", [
    ["U.S. Department of Labor, LCA disclosure data FY2025 (Q1–Q4)", `Of ${fmt(wageReport.unique_cases)} unique cases, ${fmt(wageReport.waterfall.eligible)} were certified H-1B filings for full-time jobs listing a single annual salary. The chart covers ${fmt(wageReport.shown_cases)} filings across ${wageReport.shown_occupations} occupations with at least ${fmt(wageReport.min_cases)} eligible filings each. Each filing contributes one salary offer. Actual earnings are unobserved.`, "https://www.dol.gov/agencies/eta/foreign-labor/performance"],
    ["BLS, Occupational Employment and Wage Statistics, May 2025", "The national median annual wage covers workers in each occupation regardless of citizenship or experience. The comparison does not adjust for location or seniority. Wage-level salaries for Marco's field are approximated by interpolating the 17th, 34th, 50th and 67th percentiles for political scientists (19-3094).", "https://www.bls.gov/oes/tables.htm"],
  ]],
  ["Employers", [
    ["USCIS, H-1B Employer Data Hub, FY2025", `The chart groups records by exact employer name and tax ID suffix. It covers ${fmt(sponsors.total)} initial H-1B petition approvals across ${fmt(sponsors.list.length)} named groups with at least one such approval; Amazon's 3 filing entities are drawn as 1 star. A worker can appear in more than one approval. Santino's layoff scene separately counts change-of-employer petition approvals.`, "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub"],
  ]],
  ["Students", [
    ["IIE Open Doors 2026, places of origin", "International students in the U.S., 2025/26.", OPEN_DOORS_ORIGIN],
    ["IIE Open Doors 2026, detailed academic level", "OPT and STEM OPT participants, 2025/26.", OPEN_DOORS_LEVEL],
  ]],
  ["Maps", [
    ["Natural Earth, via the world-atlas package (1:110m countries)", "Country outlines for Santino's globe. Public domain.", "https://www.naturalearthdata.com/"],
  ]],
  ["Rules", [
    ["DHS Study in the States: OPT", "12 months of work authorization; 90 days of allowed unemployment.", rules.sources.opt],
    ["DHS Study in the States: STEM OPT extension", "24 additional months for STEM-designated degrees.", rules.sources.stem],
    ["8 CFR 214.1(l)(2)", "Grace period of up to 60 days after H-1B employment ends.", rules.sources.grace],
  ]],
];

export default function Sources({ onBack, onRestart }) {
  return (
    <main className="sources">
      <div className="sources-top">
        <button type="button" className="label" onClick={onBack}>← Back</button>
        <Restart onRestart={onRestart} />
      </div>
      <h1 className="headline" style={{ marginTop: 28 }}>Sources & method</h1>
      <section>
        <span className="label">The three graduates</span>
        <ul><li>Aaryan, Santino and Marco are composites. Their jobs, offers and interviews are illustrative. The rules they live under and every chart beside them use the official data below. In each lottery the totals are real; only the composite's own ticket is fixed by the story.</li></ul>
      </section>
      {SOURCES.map(([group, items]) => (
        <section key={group}>
          <span className="label">{group}</span>
          <ul>{items.map(([title, note, url]) => <li key={title}><b><a href={url}>{title}</a></b><br />{note}</li>)}</ul>
        </section>
      ))}
      <section>
        <span className="label">Processed data</span>
        <div className="downloads">
          {downloads.map((d) => <a key={d.name} href={d.url} download={d.name}><span>{d.name}</span><span>↓</span></a>)}
        </div>
      </section>
    </main>
  );
}
