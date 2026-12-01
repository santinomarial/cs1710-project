import { useCallback } from "react";
import Portrait from "./Portrait";
import { Stamp } from "./Passport";
import Chamber from "./viz/Chamber";
import Corona from "./viz/Corona";
import Galaxy from "./viz/Galaxy";
import Globe from "./viz/Globe";
import Origins from "./viz/Origins";
import Dial from "./viz/Dial";
import TimeGates from "./viz/TimeGates";
import { AmazonLogo, ApplicationStorm, BoardingPass, EmailWindow, Inbox, MonthsClock, Pipeline, SponsorPrompt, StemToggle } from "./scenes";
import { aboveMedianCount, comparableWages, softwareDevelopers, sponsors } from "./data";
import { signedPercent, usd } from "../wages";
import { oddsRange, opt, origins, rules, USCIS_REGISTRATION, OPEN_DOORS_ORIGIN, OPEN_DOORS_LEVEL } from "./facts";
import { fmt } from "./canvas";

const months = (n) => `${n} ${n === 1 ? "month" : "months"}`;
const ODDS = `Since 2021 the odds have swung from ${Math.round(oddsRange.min)}% to ${Math.round(oddsRange.max)}%. Nobody can plan around that.`;

function Intro({ person, n, line, aside }) {
  return (
    <div className={`intro ${aside ? "with-aside" : ""}`}>
      <div className="intro-photo"><Portrait person={person} /></div>
      <div className="stack">
        <span className="date">Story {n} of 3</span>
        <h1 className="display">{person.name}</h1>
        <div className="route label">{person.route.slice(0, 2).map((r) => <span key={r}>{r}</span>)}</div>
        <p className="line">{line}</p>
      </div>
      {aside && <div className="intro-aside">{aside}</div>}
    </div>
  );
}

export function VizPage({ date, title, sub, children, source }) {
  return (
    <div className="viz-page">
      <div className="viz-head">
        <div className="stack" style={{ gap: 12 }}>
          {date && <span className="date">{date}</span>}
          <h2 className="headline">{title}</h2>
        </div>
        {sub && <p className="line dim">{sub}</p>}
      </div>
      {children}
      <div className="viz-foot">{source && <p className="src">{source}</p>}</div>
    </div>
  );
}

function Statement({ date, title, sub, children }) {
  return (
    <div className="split">
      <div className="stack">
        {date && <span className="date">{date}</span>}
        <h2 className="headline">{title}</h2>
        {sub && <p className="line dim">{sub}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}

function End({ person, title, line, nav }) {
  return (
    <div className="end">
      <div className="stamp-stage" style={{ "--ring": person.stampInfo.kind === "admitted" ? "#4f9bff" : "#ff4b2b" }}>
        <Stamp person={person} className="stamp-big" bright />
      </div>
      <h2 className="headline">{title}</h2>
      <p className="line dim">{line}</p>
      <div className="end-actions">
        <button type="button" className="btn solid" onClick={nav.next}>{nav.nextLabel} <span>→</span></button>
        {!nav.only && <button type="button" className="btn" onClick={nav.home}>All passports</button>}
      </div>
    </div>
  );
}

function EmailPage({ active, deck }) {
  const done = useCallback(() => deck.setMeter(grace(60)), [deck]);
  return (
    <Statement date="April 2025" title="18 months later, the email">
      <EmailWindow
        active={active}
        from="People Operations"
        to="Santino"
        date="Tue, 15 Apr 2025, 09:02"
        subject="Organizational update"
        body={"Santino,\n\nAs part of a company-wide restructuring, your role has been eliminated, effective today.\n\nPlease return your laptop and badge by 5 pm.\n\n> H-1B employment ended\n> Grace period: 60 days"}
        onDone={done}
      />
    </Statement>
  );
}

const DOL = "U.S. Department of Labor, FY2025 certified H-1B filings for full-time jobs with a single annual salary offer. U.S. wage medians come from BLS, May 2025.";
const HUB = "USCIS H-1B Employer Data Hub, FY2025. Groups share a reported employer name and tax ID suffix. Each approval counts a petition. Amazon's 3 filing entities are drawn as 1 star.";
const LOT = <>USCIS, H-1B Electronic Registration Process: eligible and selected registrations, FY2021–FY2026. <a href={USCIS_REGISTRATION}>Source</a>.</>;

const status = (hint, tone) => ({ label: "Status", value: "F-1 student", fraction: 1, tone, hint });
const search = (name, d) => ({ label: "Job search", value: `${d} of ${rules.optUnemploymentDays} days left`, fraction: d / rules.optUnemploymentDays, tone: d < 30 ? "warn" : "calm", hint: `${rules.optUnemploymentDays} days without a job in total and ${name}'s status ends` });
const optLeft = (name, m, hint) => ({ label: "OPT work permit", value: `${months(m)} left`, fraction: m / 12, tone: m <= 3 ? "warn" : "calm", hint: hint ?? `When this hits 0, ${name} must leave unless he holds a visa` });
const grace = (d) => ({ label: "Grace period", value: `${d} days left`, fraction: d / rules.graceDays, tone: "warn", hint: "Find a new sponsor, change status, or leave the U.S." });

export function storyPages(person, nav) {
  const p = person;
  if (p.id === "aaryan") return [
    { key: "intro", meter: status("Students can stay while enrolled. Graduation starts the clock"), render: () => <Intro person={p} n={1} line="Aaryan did everything right" /> },
    { key: "opt", meter: optLeft("Aaryan", 12, "OPT: the 12 months Aaryan may work in the U.S. after graduating"), render: (active, deck) => (
      <Statement date="May 2023" title={<>A master's in computer science<br /><span className="soft">12 months to use it</span></>} sub="To stay, Aaryan needs a job and an employer willing to sponsor him before these 12 months run out.">
        <MonthsClock name="Aaryan" onMonth={(m) => deck.setMeter(optLeft("Aaryan", 12 - m, "OPT: the 12 months Aaryan may work in the U.S. after graduating"))} />
      </Statement>
    ) },
    { key: "hunt", meter: search("Aaryan", 90), render: (active, deck) => (
      <VizPage date="Summer 2023" title="214 applications" sub="Most companies won't sponsor. Many only say so at the end.">
        <div className="stage-wrap">
          <ApplicationStorm active={active} onProgress={(k) => deck.setMeter(search("Aaryan", 90 - Math.round(k * 67)))} />
          <div className="prompt-dock"><SponsorPrompt name="Aaryan" /></div>
        </div>
      </VizPage>
    ) },
    { key: "loop", meter: search("Aaryan", 23), render: (active) => (
      <Statement date="August 2023" title="Then Amazon says yes" sub="5 rounds of interviews, then an offer.">
        <div className="stack" style={{ gap: 18 }}>
          <AmazonLogo />
          <Pipeline active={active} />
        </div>
      </Statement>
    ) },
    { key: "wages", meter: optLeft("Aaryan", 9, "Employed at Amazon, but the OPT clock keeps running"), render: (active) => (
      <Corona active={active} source={DOL} head={(
        <div className="stack" style={{ gap: 10 }}>
          <span className="date">Is Aaryan cheap labour?</span>
          <h2 className="headline compact">Aaryan isn't cheaper than an American</h2>
          <p className="corona-sub">Software developers: {usd(softwareDevelopers.dol_median_offered_annual)} median H-1B offer, {usd(softwareDevelopers.bls_median_annual)} U.S. median wage ({signedPercent(softwareDevelopers.difference_percent)}). In {aboveMedianCount} of {comparableWages.length} occupations the median offer was higher.</p>
        </div>
      )} />
    ) },
    { key: "lottery-1", meter: optLeft("Aaryan", 3, "Aaryan needs a lottery win before this hits 0"), render: (active) => (
      <VizPage date="March 2024" title="An offer is not a visa" sub={`Amazon enters Aaryan in the H-1B lottery. Run the draw, then change the year. ${ODDS}`} source={LOT}>
        <Chamber active={active} storyYear={2025} outcome="lose" who="Aaryan" />
      </VizPage>
    ) },
    { key: "stem", meter: { label: "STEM extension", value: "+24 months", fraction: 1, tone: "safe", hint: "A STEM degree adds 24 months to the OPT clock" }, render: () => (
      <Statement date="May 2024" title="Aaryan's degree buys him time" sub="Computer science is a STEM field: 24 more months and 2 more lottery draws. A policy or humanities degree gets none.">
        <StemToggle />
      </Statement>
    ) },
    { key: "lottery-2", meter: { label: "STEM extension", value: "14 months left", fraction: 14 / 24, hint: "1 more draw before time runs short" }, render: (active) => (
      <VizPage date="March 2025" title={<>Same man<br /><span className="soft">Another draw</span></>} sub="Nothing about Aaryan changed except that a year went by." source={LOT}>
        <Chamber active={active} storyYear={2026} outcome="win" who="Aaryan" />
      </VizPage>
    ) },
    { key: "end", meter: { label: "H-1B visa", value: "Approved", fraction: 1, tone: "safe", hint: "Valid while Aaryan keeps this job" }, render: (active) => active && (
      <End person={p} title="Aaryan made it, barely" line="2 draws, 214 applications and a degree that came with extra time. His visa is tied to 1 employer." nav={nav} />
    ) },
  ];

  if (p.id === "santino") return [
    { key: "intro", meter: status("Students can stay while enrolled. Graduation starts the clock"), render: (active) => (
      <Intro person={p} n={2} line="Santino came further than almost anyone" aside={<Globe active={active} />} />
    ) },
    { key: "origins", meter: status("Students can stay while enrolled. Graduation starts the clock"), render: (active) => (
      <VizPage date={`International students in the U.S., ${origins.year}`} title={<>Santino is 1 of 128<br /><span className="soft">students from South Sudan</span></>} sub={`Out of ${fmt(origins.total)} international students in the U.S. Each dot is 10 students. Find South Sudan.`} source={<>IIE Open Doors 2026, places of origin. <a href={OPEN_DOORS_ORIGIN}>Source</a>.</>}>
        <Origins active={active} />
      </VizPage>
    ) },
    { key: "doors", meter: search("Santino", 41), render: (active) => (
      <VizPage date="H-1B sponsorship · FY2025" title="Fewer doors" sub={`Most of the ${fmt(sponsors.list.length)} named employer groups had 1 initial H-1B petition approved. Size the stars by approvals to see which groups accounted for the most.`} source={HUB}>
        <Galaxy active={active} />
      </VizPage>
    ) },
    { key: "lottery", meter: optLeft("Santino", 3, "Santino needs a lottery win before this hits 0"), render: (active, deck) => (
      <VizPage date="March 2023" title={<>Selected<br /><span className="soft">First try</span></>} sub={`The year 758,994 registrations chased 188,400 selections. ${ODDS}`} source={LOT}>
        <Chamber active={active} storyYear={2024} outcome="win" who="Santino" autoplay onResult={() => deck.setMeter({ label: "H-1B visa", value: "Approved", fraction: 1, tone: "safe", hint: "Valid while Santino keeps this job, in Detroit" })} />
      </VizPage>
    ) },
    { key: "email", meter: { label: "H-1B visa", value: "Month 18", fraction: 1, tone: "safe", hint: "Valid while Santino keeps this job" }, render: (active, deck) => <EmailPage active={active} deck={deck} /> },
    { key: "dial", meter: grace(60), render: (active, deck) => (
      <VizPage date="April 2025" title="60 days to find a new sponsor" sub={`In FY2025, USCIS approved ${fmt(sponsors.transfers)} petitions to move an H-1B worker to a new employer. Santino needs 1 of them.`} source="Grace period: up to 60 days, 8 CFR 214.1(l)(2). Transfers: USCIS Employer Data Hub, FY2025 change-of-employer approvals. Interview events are the composite's story.">
        <Dial active={active} events={SANTINO_DAYS} onDay={(d) => deck.setMeter(grace(60 - d))} />
      </VizPage>
    ) },
    { key: "end", meter: { label: "Status", value: "Ended", fraction: 0, tone: "warn", hint: "Santino has to leave the U.S." }, render: (active) => active && (
      <End person={p} title={<>Santino won the lottery<br /><span className="soft">He still had to leave</span></>} line="7 years of American education, 1 layoff, 60 days." nav={nav} />
    ) },
  ];

  return [
    { key: "intro", meter: status("Students can stay while enrolled. Graduation starts the clock"), render: () => (
      <Intro person={p} n={3} line="Marco wants to make a positive impact on the world, so he studied international relations" />
    ) },
    { key: "gates", meter: optLeft("Marco", 12, "No STEM extension: these 12 months are all Marco gets"), render: (active) => (
      <VizPage date="May 2024" title="No STEM, no extension" sub={`${fmt(opt.postCompletion)} graduates were on regular OPT in ${opt.year}, without a STEM extension. Marco's degree can't be extended: 12 months, 1 draw.`} source={<>Rules: DHS Study in the States (OPT, STEM OPT). Counts: <a href={OPEN_DOORS_LEVEL}>IIE Open Doors 2026</a>, detailed academic level.</>}>
        <TimeGates active={active} />
      </VizPage>
    ) },
    { key: "hunt", meter: search("Marco", 52), render: () => (
      <Statement date="Summer 2024" title="Think tanks, NGOs, policy shops" sub="The places Marco trained for. Most have never sponsored anyone.">
        <Inbox />
      </Statement>
    ) },
    { key: "lottery", meter: optLeft("Marco", 3, "Marco needs a lottery win before this hits 0"), render: (active) => (
      <VizPage date="March 2025" title="1 draw" sub={`No extension means no second chance. ${ODDS}`} source={LOT}>
        <Chamber active={active} storyYear={2026} outcome="lose" who="Marco" />
      </VizPage>
    ) },
    { key: "pass", meter: { label: "Status", value: "Ended", fraction: 0, tone: "warn", hint: "Marco has to leave the U.S." }, render: () => (
      <div className="center">
        <span className="date">June 2025</span>
        <BoardingPass name={p.name} />
      </div>
    ) },
    { key: "end", meter: { label: "Status", value: "Ended", fraction: 0, tone: "warn", hint: "Marco has to leave the U.S." }, render: (active) => active && (
      <End person={p} title="Trained to understand America" line="Now Marco works for someone else." nav={nav} />
    ) },
  ];
}

const SANTINO_DAYS = [
  { day: 3, text: "18 applications out to engineering firms" },
  { day: 11, text: "Recruiter: \"We can't take on a visa transfer this quarter\"" },
  { day: 22, text: "Final round at a robotics company. Strong signal" },
  { day: 31, text: "\"We went with a candidate who doesn't need sponsorship\"" },
  { day: 44, text: "Offer from a supplier. Legal: \"We've never filed one, not this year\"" },
  { day: 56, text: "2 more interviews, scheduled for day 63 and day 67" },
  { day: 60, text: "Grace period over. Leave, or lose status", end: true },
];
