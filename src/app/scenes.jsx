import { useEffect, useRef, useState } from "react";
import { COLORS, clamp01, rgba, seeded, useCanvas } from "./canvas";
import { softwareDevelopers } from "./data";
import { usd } from "../wages";

/** Typewriter: one character every `speed` ms; restarts when the page becomes active, stays once written. */
export function useTyped(text, active, speed = 18) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    if (!active) { setShown(""); return undefined; }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [active, text, speed]);
  return [shown, shown.length >= text.length];
}

/** 214 applications fired at a wall of employers. Most bounce. One sticks. */
export function ApplicationStorm({ active, total = 214, onProgress, winner = "AMAZON" }) {
  const [count, setCount] = useState({ sent: 0, no: 0, silent: 0 });
  const sim = useRef(null);
  const ref = useCanvas((ctx, w, h, t) => {
    if (!sim.current) {
      const rand = seeded(214);
      sim.current = Array.from({ length: total }, (_, i) => {
        const r = rand();
        return { i, at: 400 + i * 26 + rand() * 40, y1: 0.12 + rand() * 0.76, fate: i === total - 1 ? "yes" : r < 0.62 ? "no" : "silent", wob: rand() * 6 };
      });
    }
    const x0 = w * 0.06;
    const y0 = h * 0.5;
    const wall = w * 0.84;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = rgba(COLORS.ink, 0.3);
    ctx.beginPath();
    ctx.moveTo(wall, h * 0.08);
    ctx.lineTo(wall, h * 0.92);
    ctx.stroke();
    for (let k = 0; k < 40; k += 1) {
      const y = h * (0.1 + (k / 39) * 0.8);
      ctx.fillStyle = rgba(COLORS.ink, 0.22);
      ctx.fillRect(wall + 6, y - 1, 14, 2);
    }
    ctx.fillStyle = rgba(COLORS.ink, 1);
    ctx.beginPath();
    ctx.arc(x0, y0, 4, 0, Math.PI * 2);
    ctx.fill();
    let sent = 0;
    let no = 0;
    let silent = 0;
    for (const p of sim.current) {
      const life = (t - p.at) / 900;
      if (life < 0) continue;
      sent += 1;
      const k = clamp01(life);
      const ty = h * p.y1;
      let x = x0 + (wall - x0) * k;
      let y = y0 + (ty - y0) * k + Math.sin(k * Math.PI) * p.wob * 6;
      let color = rgba(COLORS.ink, 0.9);
      if (life > 1) {
        const after = life - 1;
        if (p.fate === "no") {
          no += 1;
          x = wall - after * 40;
          y = ty + after * after * 160;
          color = rgba(COLORS.alarm, Math.max(0, 0.9 - after * 0.6));
        } else if (p.fate === "silent") {
          silent += 1;
          x = wall;
          color = rgba(COLORS.dim, Math.max(0, 0.6 - after * 0.4));
        } else {
          ctx.fillStyle = rgba(COLORS.sig, 1);
          ctx.font = "600 12px 'JetBrains Mono', monospace";
          ctx.textAlign = "right";
          ctx.fillText(`${winner} · YES`, wall - 14, ty + 4);
          ctx.beginPath();
          ctx.arc(wall, ty, 6, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 22, y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (sent !== count.sent || no !== count.no) {
      setCount({ sent, no, silent });
      if (active) onProgress?.(sent / total);
    }
    return sent < total || t < sim.current[total - 1].at + 2200;
  }, active, []);
  return (
    <div className="viz-stage storm">
      <canvas ref={ref} aria-hidden="true" />
      <div className="chamber-stats">
        <span className="label">Applications <b>{count.sent}</b></span>
        <span className="label">"We don't sponsor" <b className="alarm">{count.no}</b></span>
        <span className="label">No reply <b>{count.silent}</b></span>
      </div>
    </div>
  );
}

/** The sponsorship question every application asks. Either answer is a trap, and it lands hard. */
export function SponsorPrompt({ name = "Aaryan" }) {
  const [answer, setAnswer] = useState(null);
  const [n, setN] = useState(0);
  const choose = (a) => { setAnswer(a); setN((k) => k + 1); };
  return (
    <div className={`prompt ${answer ? "shake" : ""}`} key={`p${n}`}>
      <span className="label">Every application asks · you answer for {name}</span>
      <p className="prompt-q">Will you now or in the future require visa sponsorship?</p>
      <div className="prompt-keys">
        <button type="button" className="btn" aria-pressed={answer === "y"} onClick={() => choose("y")}>[Y] Yes</button>
        <button type="button" className="btn" aria-pressed={answer === "n"} onClick={() => choose("n")}>[N] No</button>
      </div>
      {answer && (
        <>
          <div className={`flash ${answer === "y" ? "yes" : "no"}`} aria-hidden="true">
            <span className="flash-word">{answer === "y" ? "Auto-rejected" : "False statement"}</span>
            <span className="flash-sub">{answer === "y" ? `Filtered out by software before a person read ${name}'s name` : `Lying here can cost ${name} the job, and his visa`}</span>
          </div>
          <p className={`prompt-out ${answer === "y" ? "alarm" : ""}`} role="status">
            {answer === "y" ? "> Auto-rejected. An honest answer ends the application." : "> False statement. There is no safe answer."}
          </p>
        </>
      )}
    </div>
  );
}

/** A simplified Amazon wordmark with the smile arrow, used to identify the employer. */
export function AmazonLogo() {
  return (
    <svg className="amazon-logo" viewBox="0 0 200 64" role="img" aria-label="Amazon">
      <text x="2" y="38" fill="#ecebe6" style={{ font: "700 42px Arial, Helvetica, sans-serif", letterSpacing: "-1.5px" }}>amazon</text>
      <path d="M8 46 Q 72 66 134 46" stroke="#ff9900" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M125 40 L136 46 L126 53" stroke="#ff9900" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STAGES = [
  ["Online assessment", "2 problems · 90 min"],
  ["Phone screen", "45 min · data structures"],
  ["Loop · coding", "Graphs, edge cases"],
  ["Loop · design", "A tracking service"],
  ["Loop · behavioral", "6 stories"],
  ["Offer", "SDE I · Seattle"],
];
export function Pipeline({ active }) {
  const [stage, setStage] = useState(-1);
  useEffect(() => {
    if (!active) { setStage(-1); return undefined; }
    let s = -1;
    const id = setInterval(() => { s += 1; setStage(s); if (s >= STAGES.length - 1) clearInterval(id); }, 700);
    return () => clearInterval(id);
  }, [active]);
  const swe = softwareDevelopers;
  return (
    <div>
      <div className="flow">
        {STAGES.map(([name, detail], i) => (
          <div key={name} style={{ display: "contents" }}>
            {i > 0 && (
              <svg className={`flow-arrow ${i <= stage ? "is-on" : ""}`} viewBox="0 0 34 14" aria-hidden="true">
                <path d="M2 7 H30 M24 2 L30 7 L24 12" />
              </svg>
            )}
            <div className={`flow-step ${i <= stage ? (i === STAGES.length - 1 ? "is-offer" : "is-done") : ""}`}>
              <b>{name}</b>
              <span>{detail}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="offer" style={{ opacity: stage >= STAGES.length - 1 ? 1 : 0 }}>
        <span className="label">Aaryan's role · Software development engineer in Seattle</span>
        <p className="stat sig">{usd(swe.dol_median_offered_annual)}</p>
        <span className="label">National median annual offer for software developers across <b>{swe.dol_eligible_cases.toLocaleString("en-US")}</b> FY2025 H-1B filings</span>
      </div>
    </div>
  );
}

const MONTHS = ["JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC", "JAN", "FEB", "MAR", "APR", "MAY"];
/** 12 empty months that fill one by one when the reader starts the clock. */
export function MonthsClock({ name, onMonth }) {
  const [filled, setFilled] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);
  const start = () => {
    clearInterval(timer.current);
    setFilled(0);
    let k = 0;
    timer.current = setInterval(() => { k += 1; setFilled(k); onMonth?.(k); if (k >= 12) clearInterval(timer.current); }, 260);
  };
  return (
    <div className="months">
      <div className="months-ctl">
        <button type="button" className={`btn solid ${filled === 0 ? "pulse" : ""}`} onClick={start}>{filled === 0 ? "Start the clock" : "Replay"} ▸</button>
        <span className="label">{filled === 0 ? "Press to watch 12 months run" : filled < 12 ? `Month ${filled} of 12` : <span className="alarm">Month 12 · OPT ends</span>}</span>
      </div>
      <div className="months-row" style={{ "--n": 12 }}>
        {MONTHS.map((m, i) => <i key={m} className={i < filled ? "on" : ""} />)}
      </div>
      <div className="months-axis" style={{ "--n": 12 }}>{MONTHS.map((m) => <span key={m}>{m}</span>)}</div>
      <p className="stem-out" style={{ opacity: filled >= 12 ? 1 : 0, transition: "opacity .6s" }}>
        No job and no visa by then, and {name} has to leave
      </p>
    </div>
  );
}

/** Toggle a STEM or non-STEM degree and watch the clock and the lottery chances change. */
export function StemToggle() {
  const [stem, setStem] = useState(true);
  const [tried, setTried] = useState(false);
  const total = 36;
  const gates = [9, 21, 33]; // each March after a June start
  const end = stem ? 36 : 12;
  const labels = Array.from({ length: total }, (_, i) => (i % 3 === 0 ? MONTHS[i % 12] : ""));
  return (
    <div className="months">
      <div className="months-ctl">
        <div className={`seg ${tried ? "" : "pulse"}`} role="group" aria-label="Degree type">
          <button type="button" aria-pressed={stem} onClick={() => { setStem(true); setTried(true); }}>STEM · Aaryan</button>
          <button type="button" aria-pressed={!stem} onClick={() => { setStem(false); setTried(true); }}>Not STEM · Marco</button>
        </div>
        <span className="try">{tried ? "Switch back and forth" : "Switch the degree"}</span>
      </div>
      <div className="months-row" style={{ "--n": total }}>
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={`${i < end ? "on" : "gone"} ${i >= 12 ? "ext" : ""} ${gates.includes(i) ? "gate" : ""}`} style={{ transitionDelay: `${(stem ? i - 12 : 35 - i) * 18}ms` }} />
        ))}
      </div>
      <div className="months-axis" style={{ "--n": total }}>{labels.map((m, i) => <span key={i}>{m}</span>)}</div>
      <p className="stem-out">
        {stem ? <><span className="sig">36 months · 3 lottery chances</span> ◆ ◆ ◆</> : <><span className="alarm">12 months · 1 lottery chance</span> ◆</>}
      </p>
    </div>
  );
}

/** A real-looking email that types itself out slowly and stays on the page. */
export function EmailWindow({ active, from, to, subject, date, body, onDone }) {
  const [text, done] = useTyped(body, active, 42);
  useEffect(() => { if (done && active) onDone?.(); }, [done, active, onDone]);
  return (
    <div className="mail">
      <div className="mail-bar" aria-hidden="true"><i /><i /><i /></div>
      <div className="mail-head">
        <div><span>From</span>{from}</div>
        <div><span>To</span>{to}</div>
        <div><span>Date</span>{date}</div>
        <div><span>Subject</span><b>{subject}</b></div>
      </div>
      <p className={`mail-body ${done ? "" : "caret"}`}>
        {text.split(/(> .*)/g).map((part, i) => (part.startsWith("> ") ? <span key={i} className="alarm">{part}</span> : part))}
      </p>
    </div>
  );
}

const MAIL = [
  { from: "Think tank · Washington, D.C.", subject: "Re: Research associate", body: "What would sponsoring you involve? We've never done it.", yes: false },
  { from: "Human-rights NGO · New York", subject: "Re: Program officer", body: "We've never sponsored a visa. Our lawyer says no.", yes: false },
  { from: "Policy consultancy · Boston", subject: "Re: Policy analyst", body: "Love your work. We can't risk the lottery fee and the wait.", yes: false },
  { from: "University research center", subject: "Re: Fellow", body: "This role requires U.S. work authorization without sponsorship.", yes: false },
  { from: "Research institute · 14 staff", subject: "Re: Research analyst", body: "Yes. Let's try. We'll register you for the lottery in March.", yes: true },
];
/** Marco's inbox: open each reply. 63 applications, 5 answers, 1 yes. Senders are generic, not real organisations. */
export function Inbox() {
  const [open, setOpen] = useState(null);
  const [read, setRead] = useState(() => new Set());
  const pick = (i) => { setOpen(i); setRead((r) => new Set(r).add(i)); };
  const m = open === null ? null : MAIL[open];
  return (
    <div className="inbox">
      <div className="inbox-head">
        <span className="label">Inbox · <b>63</b> applications sent · <b>{MAIL.length}</b> replies</span>
        <span className="label">{MAIL.length - read.size} unread</span>
      </div>
      <div className="inbox-list">
        {MAIL.map((mail, i) => (
          <button key={mail.from} type="button" className={read.has(i) ? "" : "unread"} aria-pressed={open === i} onClick={() => pick(i)}>
            <b>{mail.from}</b>
            <span>{mail.subject}</span>
          </button>
        ))}
      </div>
      <div className="inbox-read" aria-live="polite">
        {m ? (
          <>
            <span className="from">{m.from} · {m.subject}</span>
            <p className={m.yes ? "yes" : ""}>{m.body}</p>
            {m.yes && <span className="label">1 yes out of 63 applications</span>}
          </>
        ) : (
          <span className="try">Open Marco's replies</span>
        )}
      </div>
    </div>
  );
}

/** A big one-way boarding pass. Tilt it; tear off the stub. */
export function BoardingPass({ name }) {
  const [torn, setTorn] = useState(false);
  const ref = useRef(null);
  const bars = useRef(Array.from({ length: 46 }, (_, i) => 1 + ((i * 7919) % 4)));
  const move = (e) => {
    const el = ref.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    el.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 10}deg`);
    el.style.setProperty("--rx", `${(0.5 - (e.clientY - b.top) / b.height) * 8}deg`);
  };
  return (
    <div className="pass-wrap">
      <div className="pass" ref={ref} onPointerMove={move} onPointerLeave={() => { ref.current?.style.setProperty("--rx", "0deg"); ref.current?.style.setProperty("--ry", "0deg"); }}>
        <div className="pass-main">
          <span className="label" style={{ color: "#6d6c67" }}>Boarding pass · One way</span>
          <div className="pass-route"><span>JFK</span><i /><span>VCE</span></div>
          <dl className="pass-grid">
            <div><dt>PASSENGER</dt><dd>{name.toUpperCase()}</dd></div>
            <div><dt>FROM</dt><dd>NEW YORK</dd></div>
            <div><dt>TO</dt><dd>VENEZIA</dd></div>
            <div><dt>DATE</dt><dd>27 JUN 2025</dd></div>
            <div><dt>RETURN</dt><dd>NONE</dd></div>
          </dl>
        </div>
        <button type="button" className={`pass-stub ${torn ? "torn" : ""}`} onClick={() => setTorn(true)} aria-label="Tear off the stub">
          <span className="label" style={{ color: "#6d6c67" }}>Seat 31A · Tear here</span>
          <div className="barcode" aria-hidden="true">{bars.current.map((b, i) => <i key={i} style={{ width: b }} />)}</div>
        </button>
      </div>
      <p className="pass-note line dim" aria-live="polite">{torn ? "No return date. No visa to come back on" : <span className="try">Tear off the stub</span>}</p>
    </div>
  );
}
