import { employers, employerDistribution, growth, latest, nfapUrl, number, primaryIndustries } from "../data";
import { sponsorFacts } from "../atlas/SponsorMap";
import { fieldFacts } from "./FieldsChart";
import YourState from "./YourState";
import "./PolicyImplications.css";

const examples = [
  ["ROCHESTER GENERAL HOSPITAL", "Rochester General Hospital", "Health care"],
  ["HARVARD UNIVERSITY", "Harvard University", "Higher education"],
  ["FORD MOTOR COMPANY", "Ford Motor Company", "Manufacturing"],
];

export default function PolicyImplications() {
  const { bins, total } = employerDistribution;
  const single = bins[0];
  const education = primaryIndustries.find(d => d.naics_code === "61");
  const sectors = primaryIndustries.filter(d => d.naics_code).length;
  const findings = [
    ["#fields", "Students", `Math and computer science grew from ${Math.round(fieldFacts.mcsShareFirst * 100)}% to ${Math.round(fieldFacts.mcsShareLatest * 100)}% of international students, the largest field since ${fieldFacts.mcsLeaderSince}.`],
    ["#growth", "Work after study", `${number(latest.opt_students)} students were on OPT in ${latest.academic_year}, up ${growth.toFixed(1)}% in one year.`],
    ["#employers", "Sponsors", `${single.employer_share_percent.toFixed(1)}% of ${number(total.population_employers)} named employer groups received a single initial H-1B approval in FY2025.`],
    ["#industries", "Sectors", `Approvals span ${sectors} reported industry sectors. Educational services ranks second, with ${number(education.initial_approvals)}.`],
    ["#geography", "Places", `Every state and D.C. had at least ${Math.min(...sponsorFacts.rows.map(d => d.employer_groups))} sponsoring employer groups; ${sponsorFacts.hundredPlus} states had 100 or more.`],
  ];
  return <article className="policy-brief">
    <header className="policy-lede">
      <h2>A rule aimed at Big Tech <em>reaches much further.</em></h2>
      <p>Across five views, the same pattern holds. More international students study technical fields, more of them work on OPT, and H-1B sponsors include thousands of small employers in every state, not only the largest technology firms.</p>
    </header>
    <div className="policy-evidence">
      <section className="policy-findings">
        <h3>What the evidence showed</h3>
        <ol>{findings.map(([href, label, text]) => <li key={href}><a href={href}><small>{label}</small>{text}</a></li>)}</ol>
      </section>
      <section className="policy-names">
        <h3>Beyond the tech sector</h3>
        <p>Selected employers with initial H-1B approvals in FY2025</p>
        <dl>{examples.map(([key, name, sector]) => {
          const record = employers.find(row => row.employer_key === key && row.fiscal_year === total.fiscal_year);
          return record && <div key={key}><dt><small>{sector}</small>{name}</dt><dd>{number(record.initial_approvals)}</dd></div>;
        })}</dl>
        <p className="policy-credit"><a href={nfapUrl}>NFAP analysis of USCIS data</a> · Appendix Table 2</p>
      </section>
    </div>
    <YourState />
    <section className="policy-close">
      <h3>What this means for policy</h3>
      <div><p>Changes to OPT or the H-1B program would reach universities, hospitals, manufacturers and small firms across the country. Counting employers shows how widely the program reaches; counting approvals shows where petition volume sits. Both belong in a policy debate.</p>
        <p className="policy-limit">These sources count students, authorizations and petitions, not people followed over time. They cannot trace an individual from OPT to H-1B or predict what a policy change would cause.</p>
      </div>
    </section>
    <section className="policy-open" id="wages" tabIndex={-1}>
      <h3>Still open: how do H-1B wage offers compare?</h3>
      <div>
        <p>A fair answer would compare offers in H-1B filings with the median wage for the <b>same occupation, place and period</b>. That needs Department of Labor filing records matched to BLS occupational wages. We could not obtain both for the same period, so we show no wage figures rather than an unmatched comparison.</p>
        <p className="policy-limit"><a href="https://www.dol.gov/agencies/eta/foreign-labor/performance">DOL filing disclosures ↗</a> · <a href="https://www.bls.gov/ooh/">BLS occupational wages ↗</a> · <a href="#sources">Inspect the evidence →</a></p>
      </div>
    </section>
  </article>;
}
