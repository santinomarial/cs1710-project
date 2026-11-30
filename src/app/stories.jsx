import { useEffect } from "react";
import Portrait from "./Portrait";
import { Stamp } from "./Passport";
import Chamber from "./viz/Chamber";
import Corona from "./viz/Corona";
import Galaxy from "./viz/Galaxy";
import Origins from "./viz/Origins";
import Dial from "./viz/Dial";
import TimeGates from "./viz/TimeGates";
import Weights from "./viz/Weights";
import { ApplicationStorm, BoardingPass, Pipeline, Segments, SponsorPrompt, Terminal } from "./scenes";
import { sponsors } from "./data";
import { opt, origins, rules, weighted, USCIS_REGISTRATION, OPEN_DOORS_ORIGIN, OPEN_DOORS_LEVEL } from "./facts";
import { fmt } from "./canvas";

const months = (n) => `${n} ${n === 1 ? "month" : "months"}`;

function Intro({ person, n, line }) {
  return (
    <div className="intro">
      <div className="intro-photo"><Portrait person={person} /></div>
      <div className="stack">
        <span className="date">Story {n} of 3</span>
        <h1 className="display">{person.name}</h1>
        <div className="route label">{person.route.slice(0, 2).map((r) => <span key={r}>{r}</span>)}</div>
        <p className="line">{line}</p>
      </div>
    </div>
  );
}

function VizPage({ date, title, sub, children, source }) {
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
      <Stamp text={person.stamp} tone={person.tone} className="stamp-big" bright />
      <h2 className="headline">{title}</h2>
      <p className="line dim">{line}</p>
      <div className="end-actions">
        <button type="button" className="btn solid" onClick={nav.next}>{nav.nextLabel} <span>→</span></button>
        <button type="button" className="btn" onClick={nav.home}>All passports</button>
      </div>
    </div>
  );
}

const DOL = "U.S. Department of Labor, LCA disclosure data FY2025 (certified, full-time, annual-salary H-1B filings); BLS OEWS national medians, May 2025.";
const HUB = "USCIS H-1B Employer Data Hub, FY2025: named employer groups with at least one initial approval. Approvals are not unique people.";
const LOT = <>USCIS, H-1B Electronic Registration Process: eligible and selected registrations. <a href={USCIS_REGISTRATION}>Source</a>.</>;

const unemployed = (d) => ({ label: "Unemployment days left", value: `${d} / ${rules.optUnemploymentDays}`, fraction: d / rules.optUnemploymentDays, tone: d < 30 ? "warn" : "calm" });

export function storyPages(person, nav) {
  const p = person;
  if (p.id === "aaryan") return [
    { key: "intro", meter: { label: "Status", value: "F-1 student", fraction: 1 }, render: () => <Intro person={p} n={1} line="He did everything right." /> },
    { key: "opt", meter: { label: "OPT clock", value: months(12), fraction: 1 }, render: () => (
      <Statement date="May 2023" title={<>A master's in computer science. <em>Twelve months to use it.</em></>} sub="To stay, he needs a job and an employer willing to sponsor him before this runs out. Ninety days without work and his status ends.">
        <Segments months={12} />
      </Statement>
    ) },
    { key: "hunt", meter: unemployed(90), render: (active, deck) => (
      <VizPage date="Summer 2023" title="214 applications." sub="Most companies won't sponsor. Many only say so at the end.">
        <ApplicationStorm active={active} onProgress={(k) => deck.setMeter(unemployed(90 - Math.round(k * 67)))} />
        <SponsorPrompt />
      </VizPage>
    ) },
    { key: "loop", meter: unemployed(23), render: (active) => (
      <Statement date="August 2023" title={<>Then Amazon <em>says yes.</em></>}>
        <Pipeline active={active} />
      </Statement>
    ) },
    { key: "wages", meter: { label: "OPT clock", value: `Employed · ${months(9)} left`, fraction: 9 / 12 }, render: (active) => (
      <VizPage date="Is he cheap labour?" title="He isn't cheaper than an American." sub="The ring is what all U.S. workers earn in the same job. Spikes outward: H-1B offers paid more. 33 of 46 do." source={DOL}>
        <Corona active={active} />
      </VizPage>
    ) },
    { key: "lottery-1", meter: { label: "OPT clock", value: `${months(3)} left`, fraction: 3 / 12, tone: "warn" }, render: (active) => (
      <VizPage date="March 2024" title="An offer is not a visa." sub="Amazon enters him in the H-1B lottery. Run the draw." source={LOT}>
        <Chamber active={active} storyYear={2025} outcome="lose" who="Aaryan" />
      </VizPage>
    ) },
    { key: "stem", meter: { label: "STEM OPT", value: `+${months(24)}`, fraction: 1, tone: "safe" }, render: () => (
      <Statement date="May 2024" title={<>His degree <em>buys him time.</em></>} sub="Computer science is a STEM field: 24 more months, two more draws. A policy or humanities degree gets none.">
        <Segments months={12} extra={24} used={11} />
      </Statement>
    ) },
    { key: "lottery-2", meter: { label: "STEM OPT", value: `${months(14)} left`, fraction: 14 / 24 }, render: (active) => (
      <VizPage date="March 2025" title="Same man. Another draw." sub="Nothing about Aaryan changed except that a year went by." source={LOT}>
        <Chamber active={active} storyYear={2026} outcome="win" who="Aaryan" />
      </VizPage>
    ) },
    { key: "end", meter: { label: "Status", value: "H-1B · tied to employer", fraction: 1, tone: "safe" }, render: () => (
      <End person={p} title="He made it. Barely." line="Two draws, 214 applications, and a degree that came with extra time. His visa is tied to one employer." nav={nav} />
    ) },
  ];

  if (p.id === "santino") return [
    { key: "intro", meter: { label: "Status", value: "F-1 student", fraction: 1 }, render: () => <Intro person={p} n={2} line="He came further than almost anyone." /> },
    { key: "origins", meter: { label: "Status", value: "F-1 student", fraction: 1 }, render: (active) => (
      <VizPage date={`International students, ${origins.year}`} title="1 of 128." sub="Students in the U.S. from South Sudan this year. One dot is ten students." source={<>IIE Open Doors 2026, places of origin. <a href={OPEN_DOORS_ORIGIN}>Source</a>.</>}>
        <Origins active={active} />
      </VizPage>
    ) },
    { key: "doors", meter: unemployed(41), render: (active) => (
      <VizPage date="Spring 2022 · Who sponsors" title="Fewer doors." sub={`${fmt(sponsors.list.length)} employers won approval for a new H-1B worker in 2025. Most did it once.`} source={HUB}>
        <Galaxy active={active} />
      </VizPage>
    ) },
    { key: "lottery", meter: { label: "OPT clock", value: `${months(3)} left`, fraction: 3 / 12, tone: "warn" }, render: (active, deck) => (
      <VizPage date="March 2023" title="Selected. First try." sub="The year 758,994 registrations chased 188,400 selections." source={LOT}>
        <Chamber active={active} storyYear={2024} outcome="win" who="Santino" autoplay onResult={() => deck.setMeter({ label: "Status", value: "H-1B · Detroit", fraction: 1, tone: "safe" })} />
      </VizPage>
    ) },
    { key: "email", meter: { label: "Status", value: "H-1B · month 18", fraction: 1, tone: "safe" }, render: (active, deck) => (
      <Statement date="April 2025" title={<>Eighteen months later, <em>the email.</em></>}>
        <Terminal active={active} lines={["From: People Operations", "Subject: Organizational update", "", "Santino, as part of a company-wide restructuring,", "your role has been eliminated, effective today.", "", "> H-1B employment ended.", `> grace period: ${rules.graceDays} days.`]}>
          <EmailDone deck={deck} />
        </Terminal>
      </Statement>
    ) },
    { key: "dial", meter: { label: "Grace period", value: "60 days", fraction: 1, tone: "warn" }, render: (active, deck) => (
      <VizPage date="April 2025" title="60 days to find a new sponsor." sub={`In FY2025, USCIS approved ${fmt(sponsors.transfers)} petitions to move an H-1B worker to a new employer. He needs one of them.`} source={<>Grace period: up to 60 days, 8 CFR 214.1(l)(2). Transfers: USCIS Employer Data Hub, FY2025 change-of-employer approvals. Events are the composite's story.</>}>
        <Dial active={active} events={SANTINO_DAYS} onDay={(d) => deck.setMeter({ label: "Grace period", value: `${60 - d} days`, fraction: (60 - d) / 60, tone: "warn" })} />
      </VizPage>
    ) },
    { key: "end", meter: { label: "Status", value: "Ended", fraction: 0, tone: "warn" }, render: () => (
      <End person={p} title="He won the lottery. He still had to leave." line="Seven years of American education. One layoff. Sixty days." nav={nav} />
    ) },
  ];

  return [
    { key: "intro", meter: { label: "Status", value: "F-1 student", fraction: 1 }, render: () => <Intro person={p} n={3} line="He studied how America works." /> },
    { key: "gates", meter: { label: "OPT clock", value: months(12), fraction: 1 }, render: (active) => (
      <VizPage date="May 2024" title="No STEM, no extension." sub={`${fmt(opt.stem)} students were on STEM OPT in ${opt.year}. His degree doesn't qualify: twelve months, one draw.`} source={<>Rules: DHS Study in the States (OPT, STEM OPT). Counts: <a href={OPEN_DOORS_LEVEL}>IIE Open Doors 2026</a>, detailed academic level.</>}>
        <TimeGates active={active} />
      </VizPage>
    ) },
    { key: "hunt", meter: unemployed(52), render: (active) => (
      <Statement date="Summer 2024" title={<>Think tanks. NGOs. <em>Policy shops.</em></>} sub="The places he trained for. Most have never sponsored anyone.">
        <Terminal active={active} lines={["> 63 applications sent", "", "re: \"What would sponsoring you involve?\"", "re: \"We've never done a visa. Our lawyer says no.\"", "re: \"Love your work. We can't risk the lottery.\"", "re: \"Yes. Let's try.\" (a 14-person research institute)"]} />
      </Statement>
    ) },
    { key: "lottery", meter: { label: "OPT clock", value: `${months(3)} left`, fraction: 3 / 12, tone: "warn" }, render: (active) => (
      <VizPage date="March 2025" title="One draw." sub="No extension means no second chance." source={LOT}>
        <Chamber active={active} storyYear={2026} outcome="lose" who="Marco" />
      </VizPage>
    ) },
    { key: "weights", meter: { label: "OPT clock", value: `${months(1)} left`, fraction: 1 / 12, tone: "warn" }, render: (active) => (
      <VizPage date="From 2026" title="And the next draw got harder." sub="Entries now scale with salary. Entry-level graduates like Marco get one. The best paid get four." source={<>Weighted selection final rule, 90 FR 60864, first used for FY2027 registrations. <a href={weighted.url}>Federal Register</a>.</>}>
        <Weights active={active} />
      </VizPage>
    ) },
    { key: "pass", meter: { label: "Status", value: "Ended", fraction: 0, tone: "warn" }, render: () => (
      <div className="center">
        <span className="date">June 2025</span>
        <BoardingPass name={p.name} />
      </div>
    ) },
    { key: "end", meter: { label: "Status", value: "Ended", fraction: 0, tone: "warn" }, render: () => (
      <End person={p} title="Trained to understand America." line="Now he works for someone else." nav={nav} />
    ) },
  ];
}

function EmailDone({ deck }) {
  // Switch the meter to the grace period once the email has been read.
  useEffect(() => { deck.setMeter({ label: "Grace period", value: "60 days", fraction: 1, tone: "warn" }); }, [deck]);
  return null;
}

const SANTINO_DAYS = [
  { day: 3, text: "18 applications out to engineering firms." },
  { day: 11, text: "Recruiter: \"We can't take on a visa transfer this quarter.\"" },
  { day: 22, text: "Final round at a robotics company. Strong signal." },
  { day: 31, text: "\"We went with a candidate who doesn't need sponsorship.\"" },
  { day: 44, text: "Offer from a supplier. Legal: \"We've never filed one. Not this year.\"" },
  { day: 56, text: "Two more interviews, scheduled for day 63 and day 67." },
  { day: 60, text: "Grace period over. Leave, or lose status.", end: true },
];
