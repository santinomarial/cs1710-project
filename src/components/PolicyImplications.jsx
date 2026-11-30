import { employerDistribution, largeSponsors, number } from "../data";
import YourState from "./YourState";
import { bigTech, carmaker, hospital, lcaSource, threadJobs, threadSource, threadSponsors } from "../threadSponsors";
import { useGuesses } from "../guessStore";
import "./PolicyImplications.css";


export default function PolicyImplications() {
  const { bins } = employerDistribution;
  const single = bins[0];
  const guesses = useGuesses();
  const recap = [
    ["groups", "of sponsors received exactly one approval", single.employer_share_percent],
    ["approvals", "of approvals went to those sponsors", single.approval_share_percent],
  ];
  return <article className="policy-brief">
    <header className="policy-lede">
      <h2>A rule aimed at Big Tech <em>reaches much further.</em></h2>
      <p>Changes to H-1B and OPT are often debated as if they were about a few large tech companies. Yet {bigTech.names} together had {number(bigTech.approvals)} new approvals in FY2025, just {bigTech.share}% of the total. The other {(100 - bigTech.share).toFixed(1)}% went to tens of thousands of other employers.</p>
    </header>
    <section className="policy-recap" aria-label="Back to the opening question">
      <p className="policy-recap-lead">{typeof guesses.groups === "number" ? "Remember your guesses?" : "Back to where we started."}</p>
      <div>{recap.map(([key, label, actual]) => <div key={key}>
        <strong>{actual.toFixed(1)}%</strong><span>{label}</span>
        {typeof guesses[key] === "number" && <small>You guessed {guesses[key]}%</small>}
      </div>)}</div>
      <p>Very many employers sponsor, while a quarter of all approvals go to just {largeSponsors.count} of them.</p>
    </section>
    <section className="policy-trio" aria-labelledby="trio-title">
      <h3 id="trio-title">The three sponsors, up close</h3>
      <p className="trio-lede">What each one hires for, from the job filings employers submit to the Labor Department before an H-1B petition.</p>
      <div className="trio-cards">{threadSponsors.map(t => {
        const j = threadJobs[t.name];
        return <article key={t.id} className="trio-card">
          <p className="trio-kind">{t.sector}</p>
          <h4>{t.name}</h4>
          <p className="trio-approvals"><b>{number(t.approvals)}</b> new H-1B petitions approved, FY2025</p>
          <ul>{j.jobs.map(([title, count, pay]) => <li key={title}><span>{title}</span><span>{count} filings · ${number(pay)}</span></li>)}</ul>
          <p className="trio-median">Median pay across its <a href={j.url}>{number(j.filings)} filings in 2025</a>: <b>${number(j.median)}</b></p>
          <p className="trio-rules">{j.rules}</p>
        </article>;
      })}</div>
      <p className="policy-credit">Approvals: <a href={threadSource}>USCIS Employer Data Hub</a>. Jobs and pay: <a href={lcaSource.url}>{lcaSource.label}</a>, Labor Condition Applications submitted in 2025. Pay is the median for each job title. Filings are counted by calendar year and approvals by fiscal year, one filing can cover several workers, and employers file some they never use, so the two counts differ in both directions.</p>
    </section>
    <YourState />
    <section className="policy-close">
      <h3>What this means for policy</h3>
      <div>
        <ol className="policy-points">
          <li><b>Count employers to see how far a rule reaches.</b> A rule applied to every petition would touch all {number(single.population_employers)} sponsors, in every state. That includes {number(single.employer_count)} employers that filed just one. For each of them, the rule falls on its single approved petition.</li>
          <li><b>Count approvals to see where the volume sits.</b> A rule aimed only at the biggest filers would touch {largeSponsors.approvalShare.toFixed(1)}% of approvals but only {largeSponsors.count} employers. Rochester General Hospital, with {number(hospital.approvals)}, would be one of them; Ford, with {number(carmaker.approvals)}, would not.</li>
          <li><b>These rules are already here.</b> In 2026 the H-1B lottery began <a href="https://www.uscis.gov/newsroom/news-releases/dhs-changes-process-for-awarding-h-1b-work-visas-to-better-protect-american-workers">favoring offers at higher wage levels for the job and area</a>. A <a href="https://www.fragomen.com/insights/united-states-president-trump-extends-dollar100000-h-1b-fee-but-policy-currently-vacated-by-court-order.html">$100,000 payment on certain new petitions</a>, announced in September 2025, was struck down by a federal court in Massachusetts in June 2026, so it is not being collected (Fragomen, September 2026). The government is appealing, and a new proclamation seeks to extend it to September 2027. Both work petition by petition. The lottery covers only cap-subject employers, so it skips universities such as Arizona State but reaches a for-profit employer such as Ford as surely as a tech giant.</li>
        </ol>
        <p className="policy-final">So when a rule is pitched as a fix for Big Tech, ask two questions: how many employers does it touch, and which of their jobs? For this hospital, university and carmaker, the answers are nurses and doctors, professors and postdocs, and engineers.</p>
        <p className="policy-limit">These sources count events, not people followed over time. They cannot trace anyone from OPT to H-1B or predict a policy's effects.</p>
      </div>
    </section>
  </article>;
}
