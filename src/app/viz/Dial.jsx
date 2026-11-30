import { useEffect, useRef, useState } from "react";
import { rules } from "../facts";

const DAYS = rules.graceDays;
const SIZE = 560;
const C = SIZE / 2;

/**
 * The grace period after a layoff as a 60-tick dial that burns down. Events are the composite's
 * job hunt; the 60 days are the regulation (8 CFR 214.1(l)(2)).
 */
export default function Dial({ active, events, onDay }) {
  const [day, setDay] = useState(0);
  const [log, setLog] = useState([]);
  const timer = useRef(0);
  const run = useRef(0);

  const start = () => {
    clearTimeout(timer.current);
    run.current += 1;
    const id = run.current;
    setDay(0);
    setLog([]);
    const tick = (d) => {
      if (id !== run.current) return;
      setDay(d);
      onDay?.(d);
      const ev = events.find((e) => e.day === d);
      if (ev) setLog((l) => [...l, ev]);
      if (d < DAYS) timer.current = setTimeout(() => tick(d + 1), ev ? 1500 : 110);
    };
    timer.current = setTimeout(() => tick(1), 600);
  };
  useEffect(() => {
    if (active) start();
    else { clearTimeout(timer.current); run.current += 1; }
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const left = DAYS - day;
  return (
    <div className="viz-stage dial">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Day ${day} of ${DAYS}.`}>
        {Array.from({ length: DAYS }, (_, i) => {
          const a = (i / DAYS) * Math.PI * 2 - Math.PI / 2;
          const used = i < day;
          const now = i === day - 1;
          const ev = events.some((e) => e.day === i + 1);
          const r0 = 196;
          const r1 = now ? 252 : ev ? 238 : 226;
          return (
            <g key={i}>
              <line
                x1={C + Math.cos(a) * r0} y1={C + Math.sin(a) * r0}
                x2={C + Math.cos(a) * r1} y2={C + Math.sin(a) * r1}
                stroke={used ? "#ff4b2b" : "rgba(236,235,230,0.55)"}
                strokeOpacity={used && !now ? 0.45 : 1}
                strokeWidth={now ? 3 : 1.6}
              />
              {ev && <circle cx={C + Math.cos(a) * 266} cy={C + Math.sin(a) * 266} r="2.4" fill={i < day ? "#ff4b2b" : "rgba(236,235,230,0.6)"} />}
            </g>
          );
        })}
        <circle cx={C} cy={C} r="170" fill="none" stroke="rgba(236,235,230,0.08)" />
        <circle cx={C} cy={C} r="170" fill="none" stroke="#ff4b2b" strokeWidth="1.5"
          strokeDasharray={2 * Math.PI * 170} strokeDashoffset={2 * Math.PI * 170 * (1 - day / DAYS)} transform={`rotate(-90 ${C} ${C})`} style={{ transition: "stroke-dashoffset .1s linear" }} />
      </svg>
      <div className="dial-center">
        <p className={`stat ${left <= 10 ? "alarm" : ""}`}>{left}</p>
        <span className="label">{left === 0 ? <span className="alarm">Status ended</span> : "days left to find a sponsor"}</span>
      </div>
      <div className="dial-log" aria-live="polite">
        {log.map((e) => (
          <p key={e.day} className={e.end ? "alarm" : ""}><b>Day {e.day}</b>{e.text}</p>
        ))}
        {day === DAYS && <button type="button" className="btn" onClick={start}>Replay 60 days</button>}
      </div>
    </div>
  );
}
