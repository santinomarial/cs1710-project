import { useEffect, useLayoutEffect } from "react";
import StudentAtlas from "./atlas/StudentAtlas";
import campusPhoto from "./assets/photos/asu-old-main.jpg";
import fordPhoto from "./assets/photos/ford-rouge-plant.jpg";
import flagsPhoto from "./assets/photos/part1-flags.jpg";
import labPhoto from "./assets/photos/part2-lab-bench.jpg";
import archivePhoto from "./assets/photos/part3-archive-files.jpg";
import capitolPhoto from "./assets/photos/part4-capitol-dusk.jpg";
import EmployerStory from "./components/EmployerStory";
import ChapterNav from "./components/ChapterNav";
import OptChart from "./components/OptChart";
import EmployerTable from "./components/EmployerTable";
import EmployerDistribution from "./components/EmployerDistribution";
import IndustryChart from "./components/IndustryChart";
import EmployerComparison from "./components/EmployerComparison";
import PolicyImplications from "./components/PolicyImplications";
import ReportCover from "./components/ReportCover";
import PartDivider from "./components/PartDivider";
import FieldsChart, { fieldFacts } from "./components/FieldsChart";
import SponsorMap from "./atlas/SponsorMap";
import SponsorDots from "./components/SponsorDots";
import OptEmployers, { typeSummary } from "./components/OptEmployers";
import {
  distribution,
  downloads,
  employers,
  primaryIndustries,
  overlap,
  manifest,
  nfapUrl,
  number,
  opt,
  optUrl,
  validation,
} from "./data";

const arizonaState = overlap.find(row => row.employer_name === "Arizona State University");
const ford = employers.find(row => row.employer_key === "FORD MOTOR COMPANY");
const credit = (what, file, author, license, licenseUrl, cropped = false) => <>{what} · <a href={`https://commons.wikimedia.org/wiki/File:${file}`}>{author}</a> · <a href={licenseUrl}>{license}</a>{cropped ? " · Cropped" : ""}</>;
const partPhotos = {
  1: { src: flagsPhoto, position: "50% 20%", credit: credit("Students’ home-country flags, University of Rochester, 2011", "Flags_of_students_home_countries_at_the_University_of_Rochester.jpg", "Tomwsulcer", "CC0", "https://creativecommons.org/publicdomain/zero/1.0/") },
  2: { src: labPhoto, position: "60% 40%", credit: credit("Laboratory bench, University of Cologne, 2002", "Lab_bench.jpg", "Magnus Manske", "CC BY 1.0", "https://creativecommons.org/licenses/by/1.0/") },
  3: { src: archivePhoto, credit: credit("Record stacks, The National Archives (UK)", "A_corridor_of_files_at_The_National_Archives.jpg", "The National Archives", "CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/", true) },
  4: { src: capitolPhoto, position: "50% 60%", credit: credit("U.S. Capitol at dusk, 2013", "Capitol_at_Dusk_2.jpg", "Martin Falbisoner", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/") },
};

function Chapter({ children, light = false }) {
  return (
    <div className={`chapter ${light ? "light" : ""}`}>
      {children}
    </div>
  );
}

const sourceLinks = [
  ["IIE Open Doors", "Enrollment trends", optUrl, "open_doors_enrollment.xlsx"],
  [
    "IIE Open Doors",
    "Academic levels",
    "https://opendoorsdata.org/data/international-students/academic-level/",
    "open_doors_academic_level.xlsx",
  ],
  [
    "IIE Open Doors",
    "Fields of study",
    "https://opendoorsdata.org/data/international-students/fields-of-study/",
    "open_doors_fields.xlsx",
  ],
  [
    "ICE / SEVIS",
    "2024 annual report",
    "https://www.ice.gov/doclib/sevis/btn/25_0605_2024-sevis-btn.pdf",
    "sevis_2024.pdf",
  ],
  [
    "ICE / SEVIS",
    "2024 top 200 OPT / STEM OPT employers",
    "https://www.ice.gov/doclib/sevis/btn/2024/2024_Top200_Employers_OPT_STEM_OPT_Students.pdf",
    "2024_Top200_Employers_OPT_STEM_OPT_Students.pdf",
  ],
  [
    "USCIS",
    "H-1B Employer Data Hub",
    "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub",
    "Employer Information (1).csv",
  ],
  ["NFAP", "FY2025 H-1B petitions report", nfapUrl, "nfap_fy2025.pdf"],
  [
    "BLS",
    "Occupational Outlook Handbook",
    "https://www.bls.gov/ooh/",
    "bls_ooh.html",
  ],
  [
    "Salaries by Ibis",
    "Selected H-1B wage summaries",
    "https://salaries.fru.dev/h1b",
    "fru_h1b.html",
  ],
  [
    "U.S. Department of Labor",
    "FY2025 Q4 LCA disclosure",
    "https://www.dol.gov/agencies/eta/foreign-labor/performance",
    "LCA_Disclosure_Data_FY2025_Q4.xlsx",
  ],
];

export default function App() {
  useLayoutEffect(() => {
    const hash = window.location.hash;
    const id = hash.slice(1);
    const target = document.getElementById(id.startsWith("compare-") ? "comparison-detail" : id);
    if (!target || id === "top") return;
    // The charts above a deep link measure their responsive axes on first paint.
    // Align the anchor once those measurements and native scroll restoration finish.
    let frame;
    function align() {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (window.location.hash === hash) target.scrollIntoView();
        });
      });
    }
    const controller = new AbortController();
    function stop() {
      cancelAnimationFrame(frame);
      controller.abort();
    }
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown", "hashchange"]) {
      window.addEventListener(event, stop, { passive: true, signal: controller.signal });
    }
    if (document.readyState === "complete") align();
    else window.addEventListener("load", align, { once: true, signal: controller.signal });
    return stop;
  }, []);
  // Chapter headings rise into place once as they enter the viewport.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const targets = document.querySelectorAll(".section-intro, .atlas-head, .crossing-intro, .policy-lede, .industry-photo-intro");
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-revealed"); observer.unobserve(entry.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    targets.forEach(target => {
      if (target.getBoundingClientRect().top > window.innerHeight) { target.classList.add("scroll-reveal"); observer.observe(target); }
    });
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); document.getElementById("main").focus(); }}>
        Skip to content
      </a>
      <div className="story-shell" id="top">
      <ChapterNav />
      <div className="story-reader">
      <main id="main" tabIndex={-1}>
        <section id="opening" tabIndex={-1} aria-label="Introduction"><ReportCover /></section>

        <PartDivider part="1" title="The students" figure={number(opt.at(-1).total_international_students)} next="Where they study" photo={partPhotos[1]}>
          International students in the U.S. in {opt.at(-1).academic_year}, the most Open Doors has recorded. Before asking who sponsors them, start with <b>where they study</b>, <b>what they study</b> and <b>how many stay on to work</b>.
        </PartDivider>

        <StudentAtlas />

        <section className="section soft-section" id="fields" tabIndex={-1}>
          <div className="wrap">
            <Chapter>WHAT THEY STUDY</Chapter>
            <div className="section-intro">
              <h2>One in four now studies<br /> <em>math or computer science.</em></h2>
              <p>In {fieldFacts.first.year}, {Math.round(fieldFacts.mcsShareFirst * 100)}% of international students did. Math and computer science has been the largest field since {fieldFacts.mcsLeaderSince}, ahead of engineering and business. Most of these degrees qualify for the STEM extension of OPT, the work authorization in the next chapter.</p>
            </div>
            <FieldsChart />
          </div>
        </section>

        <section className="wrap section" id="growth" tabIndex={-1}>
          <OptChart />
          <details className="section-methods"><summary>What OPT measures & coverage limits</summary><p>The monthly view counts a person once per month across eligible authorization records in the corrected SEVIS fiscal-year files. Authorization can include time between jobs. Reliable continuous coverage ends in September 2022. The academic-year view uses Open Doors survey counts of enrolled students and OPT participants through 2024/25. Its totals for 2020/21–2022/23 also cover students enrolled online outside the U.S. The two sources have different populations and reporting periods. <a href="#sources">See methodology.</a></p></details>
        </section>

        <section className="section soft-section" id="opt-employers" tabIndex={-1}>
          <div className="wrap">
            <Chapter>WHERE OPT PARTICIPANTS WORK</Chapter>
            <div className="section-intro">
              <h2>Universities are among<br /> <em>the largest OPT employers.</em></h2>
              <p>Amazon comes first, but the University of California comes second, and {typeSummary.university.employers} of the 200 names ICE published for calendar 2024 are universities. Look up an employer you know to see where it falls.</p>
            </div>
            <OptEmployers />
          </div>
        </section>

        <PartDivider part="2" title="The sponsors" figure={number(distribution.employers_with_initial_approval)} next="How big they are" photo={partPhotos[2]}>
          Named employer groups received at least one initial H-1B approval in FY2025. The next three chapters ask <b>how big they are</b>, <b>what they do</b> and <b>where they are</b>.
        </PartDivider>

        <section className="dark-section section" id="employers" tabIndex={-1}>
          <div className="wrap">
            <Chapter light>
              H-1B PETITIONS
            </Chapter>
            <div className="section-intro">
              <h2>For most sponsors,<br /><em>one approval.</em></h2>
              <p>USCIS’s FY2025 employer data reaches beyond ICE’s top 200. Of {number(distribution.employers_with_initial_approval)} named groups with initial approvals, {distribution.employer_share_1_to_10_initial_approvals}% had ten or fewer. Compare their share of employers with their share of approvals.</p>
            </div>
            <SponsorDots />
            <EmployerDistribution />
            <EmployerTable />
          </div>
        </section>

        <section className="wrap section" id="industries" tabIndex={-1}>
          <Chapter>ACROSS THE ECONOMY</Chapter>
          <div className="industry-photo-intro">
            <div><h2>Which industries sponsor <em>H-1B petitions?</em></h2>
            <p>USCIS records initial approvals across {primaryIndustries.filter(d => d.naics_code).length} reported industry sectors. Educational services ranks second, ahead of both manufacturing and information.</p></div>
            <figure><img src={campusPhoto} width="1150" height="669" alt="Old Main on Arizona State University’s Tempe campus."/>
              <figcaption><span>Arizona State University · <a href={`#compare-${arizonaState.uscis_employer_group_id}`}>{number(arizonaState.h1b_initial_approvals)} initial H-1B approvals in FY{arizonaState.h1b_fiscal_year} ↗</a></span>
                <span>Old Main, 2021 · <a href="https://commons.wikimedia.org/wiki/File:2021_Arizona_State_University,_Tempe_Campus,_Old_Main.jpg">Beyond My Ken</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Cropped view</span></figcaption></figure>
          </div>
          <IndustryChart />
        </section>

        <section className="section soft-section" id="geography" tabIndex={-1}>
          <div className="wrap">
            <Chapter>WHERE SPONSORS ARE</Chapter>
            <div className="industry-photo-intro photo-left">
              <div><h2>Sponsors file from<br /> <em>every state.</em></h2>
              <p>California, Texas and New York lead, but even Vermont had 31 named employer groups with an initial approval. Compare each state’s sponsors with the international students it hosts. A state you picked on the student map stays selected here.</p></div>
              <figure><img src={fordPhoto} width="1150" height="529" alt="Rooftops of Ford’s Rouge truck plant in Dearborn, Michigan, with the Ford logo on a rooftop structure."/>
                <figcaption><span>Ford Motor Company, Michigan · {number(ford.initial_approvals)} initial H-1B approvals in FY{ford.fiscal_year} (<a href={nfapUrl}>NFAP</a>)</span>
                  <span>Rouge F-150 plant, Dearborn, 2015 · <a href="https://commons.wikimedia.org/wiki/File:Ford_F-150_Rouge_Plant_-_panoramio.jpg">Aaron Zhu</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · Cropped view</span></figcaption></figure>
            </div>
            <SponsorMap />
          </div>
        </section>

        <PartDivider part="3" title="The same names, two records" figure={overlap.length} next="Who ranks first?" photo={partPhotos[3]}>
          Employers whose names we could match between ICE’s OPT list and USCIS’s H-1B records. Matching names is not tracing people: the two sources count <b>different events in different periods</b>.
        </PartDivider>

        <EmployerStory />

        <section className="soft-section section" id="comparison" tabIndex={-1}>
          <div className="wrap">
            <Chapter>EMPLOYER NAME MATCHES</Chapter>
            <div className="section-intro">
              <h2>Find an employer.<br /> <em>Read both records.</em></h2>
              <p>Search the accepted employer names, switch between OPT measures, or inspect the original ICE and USCIS records for any point.</p>
            </div>
            <EmployerComparison />
          </div>
        </section>

        <PartDivider part="4" title="What it means" next="What the evidence showed" photo={partPhotos[4]}>
          Five views, one pattern: the reach of OPT and the H-1B program extends <b>well beyond the companies that dominate the debate</b>.
        </PartDivider>

        <section className="wrap section" id="implications" tabIndex={-1}>
          <PolicyImplications />
        </section>

        <section className="sources-section section" id="sources" tabIndex={-1}>
          <div className="wrap">
            <Chapter>DATA SOURCES & METHODOLOGY</Chapter>
            <div className="sources-heading">
              <h2>Sources &amp; methods.</h2>
              <p>
                Use the original releases and cleaned tables to check the figures.
              </p>
            </div>
            <div className="sources-grid">
              <a className="source-card" href="https://github.com/Institute-for-Progress/OPT-observatory">
                <div><span className="eyebrow">ICE SEVIS · Institute for Progress</span><span aria-hidden="true">↗</span></div>
                <h3>Monthly OPT authorizations</h3>
                <span className="source-status available">October 2005–September 2022 · corrected January 2026 release</span>
              </a>
              {sourceLinks.map(([publisher, title, url, file]) => {
                const record = manifest.find((d) => d.file === file);
                const available = ["downloaded", "provided_local"].includes(record?.status);
                return (
                  <a className="source-card" key={file} href={url}>
                    <div>
                      <span className="eyebrow">{publisher}</span>
                      <span aria-hidden="true">↗</span>
                    </div>
                    <h3>{title}</h3>
                    <span
                      className={`source-status ${available ? "available" : ""}`}
                    >
                      {available
                        ? record.status === "provided_local"
                          ? "User-provided original · verified checksum"
                          : file === "fru_h1b.html"
                          ? "Archived reference only"
                          : "Original downloaded"
                        : "Download blocked · HTTP 403"}
                    </span>
                  </a>
                );
              })}
            </div>
            <details className="method-detail">
              <summary>
                Definitions, coverage & limitations <span>+</span>
              </summary>
              <ul>
                <li>
                  Open Doors uses academic years. USCIS and NFAP use federal fiscal
                  years; FY2025 runs October 2024–September 2025. ICE employer records
                  cover calendar 2024. These periods are not interchangeable.
                </li>
                <li>
                  Initial H-1B approvals include new and concurrent employment.
                  Continuing approvals include extensions, amendments, and
                  changes of employer. Approval counts do not equal unique
                  workers.
                </li>
                <li>
                  Names retain the source spelling. Comparison keys normalize
                  case, spacing, punctuation, and ampersands; no fuzzy matching
                  or parent-company mergers have been applied. NFAP’s own entity
                  aggregation remains part of its source methodology.
                </li>
                <li>
                  Missing observations stay missing. Blank values are not zero.
                  The fields-of-study extract uses only broad categories,
                  avoiding double-counting their detailed subcategories.
                </li>
                {validation.warnings.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </details>
            <details className="method-detail">
              <summary>
                Download the cleaned datasets{" "}
                <span>{downloads.length} CSVs</span>
              </summary>
              <div className="download-list">
                {downloads.map((d) => (
                  <a key={d.name} href={d.url} download={d.name}>
                    <span>{d.name}</span>
                    <span>{validation.datasets[d.name].rows} rows ↓</span>
                  </a>
                ))}
              </div>
              <p className="small">
                Unavailable datasets are omitted, not populated with
                placeholders. The repository includes original downloads,
                checksums, cleaning scripts, and validation tests.
              </p>
            </details>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <a className="footer-brand" href="#top">
          International talent in America <span>↑</span>
        </a>
        <p>Harvard CS1710 · Fall 2026</p>
      </footer>
      </div>
      </div>
    </>
  );
}
