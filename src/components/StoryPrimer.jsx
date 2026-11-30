import { employerDistribution, number, opt } from "../data";
import Term from "./Term";
import "./StoryPrimer.css";

// The system in 30 seconds, before any chart: three steps, and which part of the story covers each.
export default function StoryPrimer() {
  const latest = opt.at(-1);
  const { total } = employerDistribution;
  const steps = [
    { part: "Part 1", href: "#atlas", title: "Study", stat: number(latest.total_international_students), unit: `international students, ${latest.academic_year}`,
      text: <>Students from abroad attend U.S. colleges on an F-1 student visa.</> },
    { part: "Part 1", href: "#growth", title: "Work on OPT", stat: number(latest.opt_students), unit: `on OPT, ${latest.academic_year}`,
      text: <>After graduating, they can work in their field on <Term k="opt">OPT</Term> for up to a year, or three years with a STEM degree.</> },
    { part: "Part 2", href: "#employers", title: "Get sponsored for an H-1B", stat: number(total.population_initial_approvals), unit: `new H-1B petitions approved, FY${total.fiscal_year}`,
      text: <>To keep working, an employer files an <Term k="h1b">H-1B</Term> <Term k="petition">petition</Term> for a skilled job. New H-1Bs at most employers are capped at 85,000 a year; universities and nonprofit research groups are exempt.</> },
  ];
  return <section className="story-primer" aria-labelledby="primer-title">
    <div className="primer-head">
      <span>The system in 30 seconds</span>
      <h2 id="primer-title">From student to sponsored worker</h2>
      <p>The debate over this path often centers on a few large tech companies. This story asks who else is on it.</p>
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
    <p className="primer-note">Each step is a separate program with its own data. This story counts each step; it cannot follow individual people from one to the next. Part 3 checks which employers appear on both the OPT and H-1B lists, and Part 4 asks what it means for policy.</p>
  </section>;
}
