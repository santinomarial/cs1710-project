import { useMemo, useState } from "react";
import { scaleSqrt } from "d3";
import { aboveMedianCount, comparableWages, softwareDevelopers, wageReport } from "../data";
import { signedPercent, usd } from "../../wages";

const SIZE = 640;
const C = SIZE / 2;
const R0 = 152; // the ring: each occupation's U.S. median wage
const K = 1.6; // px per percentage point
const GAP = (22 * Math.PI) / 180; // empty wedge at the top that carries the scale
const HOME = softwareDevelopers.soc_code;
const SHORT = { "Software Developers": "Software developers", "Computer Systems Analysts": "Systems analysts" };
const short = (name) => SHORT[name] ?? (name.length > 24 ? `${name.slice(0, 22).replace(/[ ,]+$/, "")}…` : name);
const polar = (a, r) => [C + Math.cos(a) * r, C + Math.sin(a) * r];

/**
 * 46 occupations as spikes around a ring. Spike length = how far the median H-1B offer sits from the
 * U.S. median wage for that occupation; outward = higher, inward = lower; thickness = filings.
 * Left: `head` (date, headline, one line) and a 3-item key. The hovered occupation reads out in the ring's centre.
 */
export default function Corona({ active, head, source, person = "Aaryan" }) {
  const rows = comparableWages;
  const [focus, setFocus] = useState(HOME);
  const width = useMemo(() => scaleSqrt().domain([0, Math.max(...rows.map((d) => d.dol_eligible_cases))]).range([1.6, 14]), [rows]);
  const current = rows.find((d) => d.soc_code === focus) ?? rows[0];
  const n = rows.length;
  const angle = (i) => -Math.PI / 2 + GAP / 2 + (i / (n - 1)) * (2 * Math.PI - GAP);
  const labelled = new Set([rows[0].soc_code, rows[1].soc_code, rows[n - 1].soc_code, HOME]);
  const ringText = `M ${polar((165 * Math.PI) / 180, R0 - 13).join(" ")} A ${R0 - 13} ${R0 - 13} 0 0 0 ${polar((15 * Math.PI) / 180, R0 - 13).join(" ")}`;

  return (
    <div className="side-viz corona-page">
      <div className="stack corona-left">
        {head}
        <div className="corona-key" aria-hidden="true">
          <span><i className="k-ring" />Ring = U.S. median wage</span>
          <span><i className="k-out" />Outward = H-1B offer higher</span>
          <span><i className="k-in" />Inward = H-1B offer lower</span>
          <span><i className="k-thick" />Thicker = more filings</span>
        </div>
      </div>
      <div className="viz-stage corona">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label={`In ${aboveMedianCount} of ${n} occupations, the median salary offered in FY2025 H-1B filings exceeded the U.S. median wage for that occupation. Each spike shows one occupation.`}>
          <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.2" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <radialGradient id="core" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#4f9bff" stopOpacity="0.08" />
              <stop offset="1" stopColor="#4f9bff" stopOpacity="0" />
            </radialGradient>
            <path id="ring-text" d={ringText} />
          </defs>
          <circle cx={C} cy={C} r={R0 + 140} fill="url(#core)" />
          {[-40, -20, 20, 40, 60].map((g) => (
            <g key={g}>
              <circle cx={C} cy={C} r={R0 + g * K} fill="none" stroke="rgba(236,235,230,0.09)" strokeDasharray={g < 0 ? "2 5" : "1 4"} />
              <text x={C} y={C - (R0 + g * K) + 3} textAnchor="middle" fill="rgba(236,235,230,0.6)" style={{ font: "500 9.5px var(--mono)", letterSpacing: "0.08em", paintOrder: "stroke", stroke: "#07080a", strokeWidth: 4 }}>
                {g > 0 ? "+" : "−"}{Math.abs(g)}%
              </text>
            </g>
          ))}
          <circle cx={C} cy={C} r={R0} fill="none" stroke="rgba(236,235,230,0.9)" strokeWidth="1.3" />
          <text fill="rgba(236,235,230,0.55)" style={{ font: "500 9px var(--mono)", letterSpacing: "0.16em" }}>
            <textPath href="#ring-text" startOffset="50%" textAnchor="middle">RING = U.S. MEDIAN WAGE FOR EACH OCCUPATION</textPath>
          </text>
          {rows.map((d, i) => {
            const a = angle(i);
            const r1 = R0 + d.difference_percent * K;
            const up = d.difference_percent >= 0;
            const on = d.soc_code === current.soc_code;
            const [x0, y0] = polar(a, R0);
            const [x1, y1] = polar(a, r1);
            const [lx, ly] = polar(a, Math.max(r1, R0) + 16);
            const showLabel = labelled.has(d.soc_code) || on;
            const anchor = Math.cos(a) > 0.2 ? "start" : Math.cos(a) < -0.2 ? "end" : "middle";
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
                <line x1={polar(a, R0 - 80)[0]} y1={polar(a, R0 - 80)[1]} x2={polar(a, R0 + 150)[0]} y2={polar(a, R0 + 150)[1]} stroke="transparent" strokeWidth="14" />
                <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={up ? "#4f9bff" : "#ff4b2b"} strokeOpacity={on ? 1 : 0.72} strokeWidth={width(d.dol_eligible_cases)}
                  filter={on ? "url(#glow)" : undefined}
                  style={{ strokeDasharray: 400, strokeDashoffset: active ? 0 : 400, transition: `stroke-dashoffset 1.1s cubic-bezier(.7,0,.2,1) ${0.25 + i * 0.025}s` }} />
                <circle cx={x1} cy={y1} r={on ? 3.8 : 1.9} fill={up ? "#4f9bff" : "#ff4b2b"} />
                {showLabel && (
                  <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" fill={on ? "#ecebe6" : "rgba(236,235,230,0.78)"}
                    style={{ font: `500 ${on ? 11 : 10}px var(--mono)`, letterSpacing: "0.03em", paintOrder: "stroke", stroke: "#07080a", strokeWidth: 4 }}>
                    {d.soc_code === HOME ? `${person.toUpperCase()} · ` : ""}{short(d.occupation)} {signedPercent(d.difference_percent)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <div className="corona-center" aria-live="polite">
          <span className="label">{current.soc_code === HOME ? <span className="sig">{person}'s occupation</span> : "Hover or tap a spike"}</span>
          <p className="name">{current.occupation}</p>
          <p className={`gap ${current.difference_percent >= 0 ? "sig" : "alarm"}`}>{signedPercent(current.difference_percent)}</p>
          <span className="label">Offer <b>{usd(current.dol_median_offered_annual)}</b><br />U.S. median <b>{usd(current.bls_median_annual)}</b></span>
        </div>
        {source && <p className="src corona-src">{source}</p>}
        <p className="sr-only">Based on {wageReport.shown_cases.toLocaleString("en-US")} certified full-time H-1B filings, FY2025.</p>
      </div>
    </div>
  );
}
