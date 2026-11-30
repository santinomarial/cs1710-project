import { useState } from "react";
import atlas from "../atlas/host-states.json";
import { downloads, manifest, nfapUrl, number, optUrl, validation } from "../data";
import "./SourcesSection.css";

const census = "https://www.census.gov/geographies/mapping-files/2024/geo/carto-boundary-file.html";
const repo = "https://github.com/santinomarial/cs1710-project";

// One row per source the story actually uses: where it appears and the cleaned files made from it.
const sources = [
  { publisher: "IIE Open Doors", title: "Enrollment, OPT and fields of study", period: "Academic years 1998/99–2024/25", url: optUrl,
    originals: ["open_doors_enrollment.xlsx", "open_doors_fields.xlsx", "open_doors_academic_level.xlsx"],
    used: [["#atlas", "National totals"], ["#fields", "What they study"], ["#growth", "OPT by academic year"]],
    files: ["international_enrollment.csv", "opt_growth.csv", "fields_of_study.csv", "academic_levels.csv"] },
  { publisher: "IIE Open Doors · via ERIC", title: "International students by state", period: `${atlas.years[0].year}–${atlas.years.at(-1).year}`, url: atlas.sources[0].url,
    used: [["#atlas", "Where they study"], ["#geography", "Sponsor map"], ["#implications", "Your state"]], files: [] },
  { publisher: "ICE SEVIS · Institute for Progress", title: "Monthly OPT authorizations", period: "Oct 2005–Sep 2022 · corrected Jan 2026 release", url: "https://github.com/Institute-for-Progress/OPT-observatory",
    used: [["#growth", "How many stay to work"]], files: ["opt_monthly_authorizations.csv"] },
  { publisher: "ICE SEVIS", title: "Top 200 OPT and STEM OPT employers", period: "Calendar 2024", url: "https://www.ice.gov/doclib/sevis/btn/2024/2024_Top200_Employers_OPT_STEM_OPT_Students.pdf",
    originals: ["2024_Top200_Employers_OPT_STEM_OPT_Students.pdf"],
    used: [["#opt-employers", "Who hires them"], ["#employer-story", "Who ranks first"], ["#comparison", "Find an employer"]],
    files: ["opt_employers.csv", "opt_h1b_employer_overlap.csv", "opt_h1b_match_audit.csv", "opt_h1b_match_candidates.csv"] },
  { publisher: "USCIS", title: "H-1B Employer Data Hub export", period: "FY2025 · Oct 2024–Sep 2025", url: "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub",
    originals: ["Employer Information (1).csv"],
    used: [["#employers", "One approval"], ["#industries", "Industries"], ["#geography", "Where sponsors are"], ["#comparison", "Name matches"]],
    files: ["uscis_fy2025_records.csv", "uscis_fy2025_employers.csv", "uscis_fy2025_distribution.csv", "uscis_fy2025_industries.csv", "uscis_fy2025_industry_comparison.csv", "uscis_fy2025_states.csv"] },
  { publisher: "NFAP", title: "FY2025 H-1B petitions analysis", period: "FY2025 · secondary analysis of USCIS data", url: nfapUrl,
    originals: ["nfap_fy2025.pdf"],
    used: [["#employers", "Top 100 employers"], ["#implications", "A hospital, a university, a carmaker"]],
    files: ["h1b_employers.csv", "h1b_employer_distribution.csv", "h1b_industries.csv", "h1b_selected_petitions.csv"] },
  { publisher: "U.S. Census Bureau", title: "Cartographic boundary files", period: "2024", url: census,
    used: [["#atlas", "Student map"], ["#geography", "Sponsor map"]], files: [] },
];
const notUsed = [
  ["ICE SEVIS 2024 annual report", "https://www.ice.gov/doclib/sevis/btn/25_0605_2024-sevis-btn.pdf"],
  ["DOL LCA disclosures", "https://www.dol.gov/agencies/eta/foreign-labor/performance"],
  ["BLS occupational wages", "https://www.bls.gov/ooh/"],
];

const byName = new Map(downloads.map(d => [d.name, d]));
const rows = name => validation.datasets[name]?.rows ?? 0;
const totalRows = downloads.reduce((sum, d) => sum + rows(d.name), 0);
// Show the distinctive part of each file name; the full name downloads and appears on hover.
const short = f => f.replace(/\.csv$/, "").replace(/^(uscis_fy2025_|opt_h1b_|h1b_)/, "");
const archived = originals => originals?.every(file => manifest.find(d => d.file === file)?.sha256);

export default function SourcesSection() {
  // On phones each file list starts folded so the page stays short; desktop shows them open.
  const [wide] = useState(() => window.matchMedia("(min-width: 901px)").matches);
  return <div className="sources-v2">
    <div className="sources-heading">
      <h2>Sources &amp; methods.</h2>
      <p>Every figure traces back to one of these public sources. Each row shows where it appears in the story and the cleaned files you can check it against.</p>
    </div>
    <dl className="sources-stats">
      <div><dt>Public sources</dt><dd>{sources.length}</dd></div>
      <div><dt>Cleaned CSVs</dt><dd>{downloads.length}</dd></div>
      <div><dt>Rows you can download</dt><dd>{number(totalRows)}</dd></div>
      <div><dt>Missing values filled in</dt><dd>0</dd></div>
    </dl>
    <ol className="sources-list">
      {sources.map(s => <li key={s.title}>
        <div className="source-id">
          <span className="source-publisher">{s.publisher}</span>
          <a href={s.url} className="source-title">{s.title}<span aria-hidden="true"> ↗</span></a>
          <span className="source-period">{s.period}</span>
          {archived(s.originals) && <span className="source-check" title="The original file is kept in the repository with a SHA-256 checksum.">✓ Original archived with checksum</span>}
        </div>
        <div className="source-used"><span className="source-label">Used in</span>
          <div>{s.used.map(([href, label]) => <a key={label} href={href}>{label}</a>)}</div></div>
        <div className="source-files">
          {s.files.length ? <details open={wide}><summary className="source-label">Cleaned files <span>({s.files.length})</span></summary><div>{s.files.filter(f => byName.has(f)).map(f => <a key={f} href={byName.get(f).url} download={f} title={f} aria-label={`Download ${f}, ${number(rows(f))} rows`}><span>{short(f)}</span><small>{number(rows(f))} rows ↓</small></a>)}</div></details>
            : <><span className="source-label">Cleaned files</span><p>Read directly in the browser; no derived table.</p></>}
        </div>
      </li>)}
    </ol>
    <p className="sources-unused"><b>Consulted, not used.</b> {notUsed.map(([label, url], i) => <span key={label}>{i ? (i === notUsed.length - 1 ? " and " : ", ") : ""}<a href={url}>{label}</a></span>)} could not be downloaded automatically, so the wage comparison stays an <a href="#wages">open question</a>. Photographs are credited where they appear.</p>
    <details className="method-detail">
      <summary>Definitions, coverage &amp; limitations <span>+</span></summary>
      <ul>
        <li>Open Doors uses academic years. USCIS and NFAP use federal fiscal years; FY2025 runs October 2024–September 2025. ICE employer records cover calendar 2024. These periods are not interchangeable.</li>
        <li>Initial H-1B approvals include new and concurrent employment. Continuing approvals include extensions, amendments and changes of employer. Approval counts do not equal unique workers.</li>
        <li>Names keep the source spelling. Comparison keys normalize case, spacing, punctuation and ampersands; no fuzzy matching or parent-company mergers. NFAP’s own entity grouping remains part of its method.</li>
        <li>Missing observations stay missing; blanks are not zero. The fields-of-study extract uses only broad categories, so subcategories are not double-counted.</li>
        {validation.warnings.map(note => <li key={note}>{note}</li>)}
      </ul>
    </details>
    <p className="sources-repo">Original downloads, checksums, cleaning scripts and validation tests: <a href={repo}>github.com/santinomarial/cs1710-project ↗</a></p>
  </div>;
}
