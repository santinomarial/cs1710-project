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
import NextQuestion from "./components/NextQuestion";
import Term from "./components/Term";
import SourcesSection from "./components/SourcesSection";
import FieldsChart, { fieldFacts } from "./components/FieldsChart";
import SponsorMap from "./atlas/SponsorMap";
import SponsorDots from "./components/SponsorDots";
import OptEmployers, { typeSummary } from "./components/OptEmployers";
import {
  distribution,
  employers,
  primaryIndustries,
  overlap,
  nfapUrl,
  number,
  opt,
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
          International students in the U.S. in {opt.at(-1).academic_year}, the most ever recorded by the Institute of International Education’s Open Doors survey. Before asking who sponsors them, start with <b>where they study</b>, <b>what they study</b> and <b>how many stay on to work</b>.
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
            <NextQuestion href="#growth" lead="That matters for the next step: STEM graduates can work on OPT for up to three years instead of one.">How many stay to work after graduating?</NextQuestion>
          </div>
        </section>

        <section className="wrap section" id="growth" tabIndex={-1}>
          <OptChart />
          <details className="section-methods"><summary>What OPT measures & coverage limits</summary><p>The monthly view counts a person once per month across eligible authorization records in the corrected SEVIS fiscal-year files. Authorization can include time between jobs. Reliable continuous coverage ends in September 2022. The academic-year view uses Open Doors survey counts of enrolled students and OPT participants through 2024/25. Its totals for 2020/21–2022/23 also cover students enrolled online outside the U.S. The two sources have different populations and reporting periods. <a href="#sources">See methodology.</a></p></details>
          <NextQuestion href="#opt-employers" lead={`${number(opt.at(-1).opt_students)} students were on OPT in ${opt.at(-1).academic_year}.`}>Who hires them?</NextQuestion>
        </section>

        <section className="section soft-section" id="opt-employers" tabIndex={-1}>
          <div className="wrap">
            <Chapter>WHERE OPT PARTICIPANTS WORK</Chapter>
            <div className="section-intro">
              <h2>Universities are among<br /> <em>the largest OPT employers.</em></h2>
              <p><Term k="ice">ICE</Term> lists the 200 employers with the most students on <Term k="opt">OPT</Term> in 2024. Amazon is first, the University of California second, and {typeSummary.university.employers} of the 200 are universities. Look up an employer you know.</p>
            </div>
            <OptEmployers />
          </div>
        </section>

        <PartDivider part="2" title="The sponsors" figure={number(distribution.employers_with_initial_approval)} next="How big they are" photo={partPhotos[2]}>
          Employers had at least one new H-1B petition approved in fiscal 2025 (October 2024 to September 2025). The next three chapters ask <b>how big they are</b>, <b>what they do</b> and <b>where they are</b>.
        </PartDivider>

        <section className="dark-section section" id="employers" tabIndex={-1}>
          <div className="wrap">
            <Chapter light>
              H-1B PETITIONS
            </Chapter>
            <div className="section-intro">
              <h2>For most sponsors,<br /><em>one approval.</em></h2>
              <p>Most H-1B sponsors are small. Of the {number(distribution.employers_with_initial_approval)} <Term k="employer">employers</Term> with a new H-1B petition approved in <Term k="fy">FY2025</Term>, {distribution.employer_share_1_to_10_initial_approvals}% had ten or fewer. Scroll to see what that looks like.</p>
            </div>
            <SponsorDots />
            <EmployerDistribution />
            <EmployerTable />
            <NextQuestion href="#industries" lead="Thousands of small employers sponsor someone, not just a few giants. That raises the obvious question.">What do they do?</NextQuestion>
          </div>
        </section>

        <section className="wrap section" id="industries" tabIndex={-1}>
          <Chapter>ACROSS THE ECONOMY</Chapter>
          <div className="industry-photo-intro">
            <div><h2>Sponsors come from 20 industries; <em>education ranks second.</em></h2>
            <p><Term k="uscis">USCIS</Term> records each sponsor’s industry. Professional and technical services, which include tech and consulting firms, lead. Educational services, which include colleges and universities, come second, ahead of manufacturing and information, across {primaryIndustries.filter(d => d.naics_code).length} sectors in all.</p></div>
            <figure><img src={campusPhoto} width="1150" height="669" alt="Old Main on Arizona State University’s Tempe campus."/>
              <span className="thread-tag">Sponsor 2 of 3 · a university</span>
              <figcaption><span>Arizona State University · <a href={`#compare-${arizonaState.uscis_employer_group_id}`}>{number(arizonaState.h1b_initial_approvals)} initial H-1B approvals in FY{arizonaState.h1b_fiscal_year} ↗</a></span>
                <span>Old Main, 2021 · <a href="https://commons.wikimedia.org/wiki/File:2021_Arizona_State_University,_Tempe_Campus,_Old_Main.jpg">Beyond My Ken</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Cropped view</span></figcaption></figure>
          </div>
          <IndustryChart />
          <NextQuestion href="#geography" lead="Hospitals, schools and manufacturers sit in the top five alongside tech and consulting firms.">Where are these sponsors?</NextQuestion>
        </section>

        <section className="section soft-section" id="geography" tabIndex={-1}>
          <div className="wrap">
            <Chapter>WHERE SPONSORS ARE</Chapter>
            <div className="industry-photo-intro photo-left">
              <div><h2>Sponsors file from<br /> <em>every state.</em></h2>
              <p>California, Texas and New York lead, but even Vermont had 31 employers with a new H-1B petition approved. Compare each state’s sponsors with the international students it hosts. A state you picked on the student map stays selected here.</p></div>
              <figure><img src={fordPhoto} width="1150" height="529" alt="Rooftops of Ford’s Rouge truck plant in Dearborn, Michigan, with the Ford logo on a rooftop structure."/>
                <span className="thread-tag">Sponsor 3 of 3 · a carmaker</span>
                <figcaption><span>Ford Motor Company, Michigan · {number(ford.initial_approvals)} initial H-1B approvals in FY{ford.fiscal_year} (<a href={nfapUrl}>NFAP</a>)</span>
                  <span>Rouge F-150 plant, Dearborn, 2015 · <a href="https://commons.wikimedia.org/wiki/File:Ford_F-150_Rouge_Plant_-_panoramio.jpg">Aaron Zhu</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · Cropped view</span></figcaption></figure>
            </div>
            <SponsorMap />
          </div>
        </section>

        <PartDivider part="3" title="The same names, two records" figure={overlap.length} next="Who ranks first?" photo={partPhotos[3]}>
          Of the 200 employers with the most students on OPT, this many can be matched by name to an H-1B sponsor. Matching is strict, so the rest are <b>unknown, not absent</b>. A shared name is not a traced person: the lists count different things in different years.
        </PartDivider>

        <EmployerStory />
        <NextQuestion href="#comparison" lead="One name can rank first on one list and fourteenth on the other.">Look up any of the 47 yourself.</NextQuestion>

        <section className="soft-section section" id="comparison" tabIndex={-1}>
          <div className="wrap">
            <Chapter>EMPLOYER NAME MATCHES</Chapter>
            <div className="section-intro">
              <h2>Find an employer.<br /> <em>Read both records.</em></h2>
              <p>Search any of the 47 names, or click a point, to read both source records side by side.</p>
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
            <SourcesSection />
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
