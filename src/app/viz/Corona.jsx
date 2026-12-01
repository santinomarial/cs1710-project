import { useMemo, useState } from "react";
import { scaleSqrt } from "d3";
import { aboveMedianCount, comparableWages, softwareDevelopers, wageReport } from "../data";
import { signedPercent, usd } from "../../wages";

const SIZE = 720;
const C = SIZE / 2;
const R0 = 150; // the ring: each job's national median, for all U.S. workers
const K = 1.95; // px per percentage point
const HOME = softwareDevelopers.soc_code;
const SHORT = {
  "Software Developers": "Software developers",
  "Computer Systems Analysts": "Systems analysts",
};
const short = (name) => SHORT[name] ?? (name.length > 26 ? `${name.slice(0, 24).replace(/[ ,]+$/, "")}…` : name);

/**
 * 46 occupations as spikes around a ring. Spike length = how far the median H-1B offer sits from the
 * national median for that same job; outward = paid more, inward = paid less; thickness = filings.
 * Renders its own two-column page: `head` (date + headline) and the legend on the left, ring on the right.
 */
export default function Corona({ active, head, source, person = "Aaryan" }) {
  const rows = comparableWages;
  const [focus, setFocus] = useState(HOME);
  const width = useMemo(() => scaleSqrt().domain([0, Math.max(...rows.map((d) => d.dol_eligible_cases))]).range([1.4, 13]), [rows]);
  const current = rows.find((d) => d.soc_code === focus) ?? rows[0];
  const above = aboveMedianCount;
  const n = rows.length;
  const labelled = new Set([rows[0].soc_code, rows[1].soc_code, rows[n - 1].soc_code, rows[n - 2].soc_code, HOME]);

  return (
    <div className="side-viz">
      <div className="stack" style={{ gap: 18 }}>
        {head}
        <div className="corona-legend">
          <div><svg viewBox="0 0 38 18"><circle cx="19" cy="9" r="7" fill="none" stroke="#ecebe6" /></svg>Ring = U.S. median wage for each occupation</div>
          <div><svg viewBox="0 0 38 18"><line x1="4" y1="9" x2="34" y2="9" stroke="#4f9bff" strokeWidth="3" /></svg>Outward spike: H-1B offer pays more</div>
          <div><svg viewBox="0 0 38 18"><line x1="4" y1="9" x2="34" y2="9" stroke="#ff4b2b" strokeWidth="3" /></svg>Inward spike: H-1B offer pays less</div>
          <div><svg viewBox="0 0 38 18"><line x1="4" y1="5" x2="34" y2="5" stroke="#ecebe6" strokeWidth="1" /><line x1="4" y1="12" x2="34" y2="12" stroke="#ecebe6" strokeWidth="5" /></svg>Thicker = more H-1B filings</div>
        </div>
        <div className="corona-readout" aria-live="polite">
          <span className="label">{current.soc_code === HOME ? <span className="sig">{person}'s occupation</span> : "Hover or tap a spike"}</span>
          <p className="name">{current.occupation}</p>
          <p className={`gap ${current.difference_percent >= 0 ? "sig" : "alarm"}`}>{signedPercent(current.difference_percent)}</p>
          <span className="label">Median H-1B offer <b>{usd(current.dol_median_offered_annual)}</b> · U.S. median wage <b>{usd(current.bls_median_annual)}</b></span>
          <span className="label">{above} of {n} jobs pay H-1B workers more</span>
        </div>
      </div>
      <div className="viz-stage corona">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label={`In ${above} of ${n} occupations, the median salary offered in FY2025 H-1B filings exceeded the U.S. median wage for that occupation. Each spike shows one occupation.`}>
          <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.2" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <radialGradient id="core" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#4f9bff" stopOpacity="0.07" />
              <stop offset="1" stopColor="#4f9bff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={C} cy={C} r={R0 + 130} fill="url(#core)" />
          {[-40, -20, 20, 40, 60].map((g) => (
            <g key={g}>
              <circle cx={C} cy={C} r={R0 + g * K} fill="none" stroke="rgba(236,235,230,0.08)" strokeDasharray={g < 0 ? "2 5" : "1 4"} />
              <text x={C + 4} y={C + R0 + g * K + 12} fill="rgba(236,235,230,0.45)" style={{ font: "500 9px var(--mono)", letterSpacing: "0.1em" }}>
                {g > 0 ? "+" : "−"}{Math.abs(g)}%
              </text>
            </g>
          ))}
          <circle cx={C} cy={C} r={R0} fill="none" stroke="rgba(236,235,230,0.9)" strokeWidth="1.2" />
          <text x={C} y={C - 8} textAnchor="middle" fill="rgba(236,235,230,0.8)" style={{ font: "500 10px var(--mono)", letterSpacing: "0.18em" }}>RING = U.S. MEDIAN WAGE</text>
          <text x={C} y={C + 10} textAnchor="middle" fill="rgba(236,235,230,0.5)" style={{ font: "500 9px var(--mono)", letterSpacing: "0.14em" }}>FOR EACH OCCUPATION</text>
          {rows.map((d, i) => {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2;
            const r1 = R0 + d.difference_percent * K;
            const up = d.difference_percent >= 0;
            const on = d.soc_code === current.soc_code;
            const [x0, y0, x1, y1] = [C + Math.cos(a) * R0, C + Math.sin(a) * R0, C + Math.cos(a) * r1, C + Math.sin(a) * r1];
            const lr = Math.max(r1, R0) + 22;
            const [lx, ly] = [C + Math.cos(a) * lr, C + Math.sin(a) * lr];
            const showLabel = labelled.has(d.soc_code) || on;
            return (
              <g
                key={d.soc_code}
                tabIndex={0}
                role="button"
                aria-label={`${d.occupation}. Median H-1B offer ${usd(d.dol_median_offered_annual)}. U.S. median wage ${usd(d.bls_median_annual)}. Difference ${signedPercent(d.difference_percent)}.`}
                onMouseEnter={() => setFocus(d.soc_code)}
                onFocus={() => setFocus(d.soc_code)}
                onClick={() => setFocus(d.soc_code)}
                style={{ cursor: "pointer", opacity: active ? 1 : 0, transition: `opacity .6s ${0.25 + i * 0.025}s` }}
              >
                <line x1={C + Math.cos(a) * (R0 - 90)} y1={C + Math.sin(a) * (R0 - 90)} x2={C + Math.cos(a) * (R0 + 160)} y2={C + Math.sin(a) * (R0 + 160)} stroke="transparent" strokeWidth="14" />
                <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={up ? "#4f9bff" : "#ff4b2b"} strokeOpacity={on ? 1 : 0.7} strokeWidth={width(d.dol_eligible_cases)}
                  filter={on ? "url(#glow)" : undefined}
                  style={{ strokeDasharray: 400, strokeDashoffset: active ? 0 : 400, transition: `stroke-dashoffset 1.1s cubic-bezier(.7,0,.2,1) ${0.25 + i * 0.025}s` }} />
                <circle cx={x1} cy={y1} r={on ? 3.6 : 1.8} fill={up ? "#4f9bff" : "#ff4b2b"} />
                {showLabel && (
                  <text x={lx} y={ly} textAnchor={Math.cos(a) > 0.2 ? "start" : Math.cos(a) < -0.2 ? "end" : "middle"} dominantBaseline="middle"
                    fill={on ? "#ecebe6" : "rgba(236,235,230,0.75)"} style={{ font: `500 ${on ? 11 : 10}px var(--mono)`, letterSpacing: "0.04em", paintOrder: "stroke", stroke: "#07080a", strokeWidth: 4 }}>
                    {d.soc_code === HOME ? `${person.toUpperCase()} · ` : ""}{short(d.occupation)} {signedPercent(d.difference_percent)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {source && <p className="src corona-src">{source}</p>}
        <p className="sr-only">Based on {wageReport.shown_cases.toLocaleString("en-US")} certified full-time H-1B filings, FY2025.</p>
      </div>
    </div>
  );
}
