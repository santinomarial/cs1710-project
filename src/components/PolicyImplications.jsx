import { employers, employerDistribution, growth, latest, nfapUrl, number, primaryIndustries } from "../data";
import { sponsorFacts } from "../atlas/SponsorMap";
import { fieldFacts } from "./FieldsChart";
import YourState from "./YourState";
import { useGuesses } from "../guessStore";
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
    ["#employers", "Sponsors", `${single.employer_share_percent.toFixed(1)}% of the ${number(total.population_employers)} employers sponsoring in FY2025 had just one new H-1B petition approved.`],
    ["#industries", "Sectors", `Approvals span ${sectors} reported industry sectors. Educational services ranks second, with ${number(education.initial_approvals)}.`],
    ["#geography", "Places", `Every state and D.C. had at least ${Math.min(...sponsorFacts.rows.map(d => d.employer_groups))} sponsoring employers; ${sponsorFacts.hundredPlus} states had 100 or more.`],
  ];
  const guesses = useGuesses();
  const recap = [
    ["groups", "of sponsors received exactly one approval", single.employer_share_percent],
    ["approvals", "of approvals went to those sponsors", single.approval_share_percent],
  ];
  return <article className="policy-brief">
    <header className="policy-lede">
      <h2>A rule aimed at Big Tech <em>reaches much further.</em></h2>
      <p>Proposals to change H-1B or OPT are often framed around a few large tech companies. The data shows who else they would reach.</p>
    </header>
    <section className="policy-recap" aria-label="Back to the opening question">
      <p className="policy-recap-lead">{typeof guesses.groups === "number" ? "Remember your guesses?" : "Back to where we started."}</p>
      <div>{recap.map(([key, label, actual]) => <div key={key}>
        <strong>{actual.toFixed(1)}%</strong><span>{label}</span>
        {typeof guesses[key] === "number" && <small>You guessed {guesses[key]}%</small>}
      </div>)}</div>
      <p>Many employers sponsor, but most approvals go to fewer, larger ones. The rest of the evidence points the same way.</p>
    </section>
    <div className="policy-evidence">
      <section className="policy-findings">
        <h3>What the evidence showed</h3>
        <ol>{findings.map(([href, label, text]) => <li key={href}><a href={href}><small>{label}</small>{text}</a></li>)}</ol>
      </section>
      <section className="policy-names">
        <h3>A hospital, a university, a carmaker</h3>
        <p>The three kinds of sponsor this story followed, with initial H-1B approvals in FY2025</p>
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
      <div><p>Changes to OPT or the H-1B program would reach universities, hospitals, manufacturers and small firms in every state. Count employers to see how far the program reaches; count approvals to see where the volume sits. A policy debate needs both.</p>
        <p className="policy-limit">These sources count events, not people followed over time. They cannot trace anyone from OPT to H-1B or predict a policy's effects.</p>
      </div>
    </section>
    <section className="policy-open" id="wages" tabIndex={-1}>
      <h3>Still open: how do H-1B wage offers compare?</h3>
      <div>
        <p>A fair answer compares H-1B wage offers with the median wage for the <b>same occupation, place and period</b>, using Department of Labor filings matched to BLS wages. We could not obtain both for the same period, so we show no wage figures rather than an unmatched comparison.</p>
        <p className="policy-limit"><a href="https://www.dol.gov/agencies/eta/foreign-labor/performance">DOL filing disclosures ↗</a> · <a href="https://www.bls.gov/ooh/">BLS occupational wages ↗</a> · <a href="#sources">Inspect the evidence →</a></p>
      </div>
    </section>
  </article>;
}
