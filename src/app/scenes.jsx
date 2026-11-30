import { useEffect, useRef, useState } from "react";
import { COLORS, clamp01, rgba, seeded, useCanvas } from "./canvas";
import { softwareDevelopers } from "./data";
import { usd } from "../wages";

/** Typewriter for terminal lines; restarts each time the page becomes active. */
export function useTyped(lines, active, speed = 18) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    if (!active) { setShown(""); return undefined; }
    const full = lines.join("\n");
    let i = 0;
    const id = setInterval(() => {
      i += 2;
      setShown(full.slice(0, i));
      if (i >= full.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [active, lines, speed]);
  return shown;
}

export function Terminal({ lines, active, children }) {
  const text = useTyped(lines, active);
  const done = text.length >= lines.join("\n").length;
  return (
    <div className="term">
      <p className={done ? "" : "caret"}>{text}</p>
      {done && children}
    </div>
  );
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
    ctx.strokeStyle = rgba(COLORS.ink, 0.25);
    ctx.beginPath();
    ctx.moveTo(wall, h * 0.08);
    ctx.lineTo(wall, h * 0.92);
    ctx.stroke();
    for (let k = 0; k < 40; k += 1) {
      const y = h * (0.1 + (k / 39) * 0.8);
      ctx.fillStyle = rgba(COLORS.ink, 0.18);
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
          x = wall;
          color = rgba(COLORS.sig, 1);
          ctx.fillStyle = color;
          ctx.font = "500 11px 'JetBrains Mono', monospace";
          ctx.textAlign = "right";
          ctx.fillText(`${winner} · YES`, wall - 14, y + 4);
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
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

export function SponsorPrompt() {
  const [answer, setAnswer] = useState(null);
  return (
    <div className="term">
      <p className="muted">&gt; every application asks:</p>
      <p>Will you now or in the future require visa sponsorship?</p>
      <div className="prompt-keys">
        <button type="button" className="btn" aria-pressed={answer === "y"} onClick={() => setAnswer("y")}>[Y] Yes</button>
        <button type="button" className="btn" aria-pressed={answer === "n"} onClick={() => setAnswer("n")}>[N] No</button>
      </div>
      {answer && <p className="alarm" style={{ marginTop: 10 }}>{answer === "y" ? "> filtered out before a human reads it." : "> that's false. lying here can cost him the job later."}</p>}
    </div>
  );
}

const STAGES = ["Online assessment", "Phone screen", "Loop · coding", "Loop · design", "Loop · behavioral", "Offer"];
export function Pipeline({ active }) {
  const [stage, setStage] = useState(-1);
  useEffect(() => {
    if (!active) { setStage(-1); return undefined; }
    let s = -1;
    const id = setInterval(() => { s += 1; setStage(s); if (s >= STAGES.length - 1) clearInterval(id); }, 650);
    return () => clearInterval(id);
  }, [active]);
  return (
    <div className="pipeline">
      <ol>
        {STAGES.map((s, i) => (
          <li key={s} className={i <= stage ? (i === STAGES.length - 1 ? "is-offer" : "is-done") : ""}>
            <i />
            <span className="label">{s}</span>
          </li>
        ))}
      </ol>
      <div className="pipeline-offer" style={{ opacity: stage >= STAGES.length - 1 ? 1 : 0 }}>
        <span className="label">His role · Software development engineer in Seattle</span>
        <p className="stat sig">{usd(softwareDevelopers.dol_median_offered_annual)}</p>
        <span className="label">National median annual offer for software developers across <b>{softwareDevelopers.dol_eligible_cases.toLocaleString("en-US")}</b> FY2025 H-1B filings</span>
      </div>
    </div>
  );
}

/** OPT window as segments; `extra` lights the STEM extension. */
export function Segments({ months = 12, extra = 0, used = 0 }) {
  const all = months + extra;
  return (
    <div className="segments">
      <div className="segments-row">
        {Array.from({ length: all }, (_, i) => (
          <i key={i} className={i < used ? "gone" : i >= months ? "ext" : ""} style={{ transitionDelay: `${0.3 + i * 0.03}s` }} />
        ))}
      </div>
      <div className="segments-axis">
        <span className="label">Graduation</span>
        <span className="label">{months} months{extra ? ` + ${extra} STEM` : ""}</span>
      </div>
    </div>
  );
}

export function BoardingPass({ name }) {
  const bars = useRef(Array.from({ length: 46 }, (_, i) => 1 + ((i * 7919) % 4)));
  return (
    <div className="pass">
      <div className="pass-main">
        <span className="label" style={{ color: "#6d6c67" }}>Boarding pass · One way</span>
        <div className="pass-route"><span>JFK</span><i /><span>VCE</span></div>
        <dl className="pass-grid">
          <div><dt>PASSENGER</dt><dd>{name.toUpperCase()}</dd></div>
          <div><dt>FROM</dt><dd>NEW YORK</dd></div>
          <div><dt>TO</dt><dd>VENEZIA</dd></div>
          <div><dt>RETURN</dt><dd>—</dd></div>
        </dl>
      </div>
      <div className="pass-stub">
        <span className="label" style={{ color: "#6d6c67" }}>Seat 31A</span>
        <div className="barcode" aria-hidden="true">{bars.current.map((b, i) => <i key={i} style={{ width: b }} />)}</div>
      </div>
    </div>
  );
}
