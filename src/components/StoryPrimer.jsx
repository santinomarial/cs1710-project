import { employerDistribution, number, opt } from "../data";
import Term from "./Term";
import "./StoryPrimer.css";

// The system in 30 seconds, before any chart: three steps, and which part of the story covers each.
export default function StoryPrimer() {
  const latest = opt.at(-1);
  const { total } = employerDistribution;
  const steps = [
    { part: "Part 1", href: "#atlas", title: "Study", stat: number(latest.total_international_students), unit: `international students in ${latest.academic_year}, including those on OPT`,
      text: <>Students from abroad attend U.S. colleges on an F-1 student visa.</> },
    { part: "Part 1", href: "#growth", title: "Work on OPT", stat: number(latest.opt_students), unit: `on OPT, ${latest.academic_year}`,
      text: <>After graduating, they can work in their field on <Term k="opt">OPT</Term> for up to a year, or three years with a STEM degree.</> },
    { part: "Part 2", href: "#employers", title: "Get sponsored for an H‑1B", stat: number(total.population_initial_approvals), unit: `new H-1B petitions approved, FY${total.fiscal_year}`,
      text: <>To keep working, an employer files an <Term k="h1b">H-1B</Term> <Term k="petition">petition</Term> for a skilled job. New H-1Bs at most employers are capped at 85,000 a year; universities and nonprofit research groups are exempt, which is why the total below is higher.</> },
  ];
  return <section className="story-primer" aria-labelledby="primer-title">
    <div className="primer-head">
      <span>The system in 30 seconds</span>
      <h2 id="primer-title">From student to sponsored worker</h2>
      <p><b>Why it matters now:</b> the H-1B lottery began <a href="https://www.uscis.gov/newsroom/news-releases/dhs-changes-process-for-awarding-h-1b-work-visas-to-better-protect-american-workers">favoring offers at higher wage levels</a> in 2026, and a <a href="https://www.fragomen.com/insights/united-states-president-trump-extends-dollar100000-h-1b-fee-but-policy-currently-vacated-by-court-order.html">$100,000 payment on some new petitions</a> is tied up in court. The debate often centers on a few tech giants. This story asks who else these rules reach.</p>
    </div>
    <ol className="primer-steps">
      {steps.map((s, i) => <li key={s.title}>
        <a className="primer-part" href={s.href}>{s.part} ↓</a>
        <span className="primer-num" aria-hidden="true">{i + 1}</span>
        <h3>{s.title}</h3>
        <p>{s.text}</p>
        <div className="primer-stat"><strong>{s.stat}</strong><span>{s.unit}</span></div>
      </li>)}
    </ol>
    <p className="primer-note"><b>One approval = one approved petition</b>, roughly one job offer, not one person. Words with a dotted underline open a short definition. Each step is a separate program with its own data. This story counts each step; it cannot follow individual people from one to the next. Part 3 asks what it all means for policy.</p>
  </section>;
}
