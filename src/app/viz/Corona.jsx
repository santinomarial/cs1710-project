import { useMemo, useState } from "react";
import { scaleSqrt } from "d3";
import { wages, wageReport } from "../data";
import { signedPercent, usd } from "../../wages";

const SIZE = 620;
const C = SIZE / 2;
const R0 = 140; // the ring: each job's national median, for all U.S. workers
const K = 1.95; // px per percentage point
const HOME = "15-1252";

/**
 * 46 occupations as spikes around a ring. Spike length = how far the median H-1B offer sits from the
 * national median for that same job; outward = paid more, inward = paid less; thickness = filings.
 */
export default function Corona({ active, highlight = HOME }) {
  const rows = useMemo(() => [...wages.filter((d) => d.difference_percent !== null)].sort((a, b) => b.difference_percent - a.difference_percent), []);
  const [focus, setFocus] = useState(highlight);
  const width = useMemo(() => scaleSqrt().domain([0, Math.max(...rows.map((d) => d.dol_eligible_cases))]).range([1.2, 13]), [rows]);
  const current = rows.find((d) => d.soc_code === focus) ?? rows[0];
  const above = rows.filter((d) => d.difference_percent > 0).length;
  const n = rows.length;

  return (
    <div className="viz-stage corona">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`${above} of ${n} occupations: median H-1B offers above the national median for the same job.`}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.2" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <radialGradient id="core" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#c8ff35" stopOpacity="0.05" />
            <stop offset="1" stopColor="#c8ff35" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R0 + 120} fill="url(#core)" />
        {[-40, -20, 20, 40, 60].map((g) => (
          <g key={g}>
            <circle cx={C} cy={C} r={R0 + g * K} fill="none" stroke="rgba(236,235,230,0.07)" strokeDasharray={g < 0 ? "2 5" : "1 4"} />
            <text x={C + 4} y={C - (R0 + g * K) - 4} fill="rgba(236,235,230,0.35)" style={{ font: "500 9px var(--mono)", letterSpacing: "0.1em" }}>
              {g > 0 ? "+" : "−"}{Math.abs(g)}%
            </text>
          </g>
        ))}
        <circle cx={C} cy={C} r={R0} fill="none" stroke="rgba(236,235,230,0.85)" strokeWidth="1" />
        <text x={C} y={C - 6} textAnchor="middle" fill="rgba(236,235,230,0.55)" style={{ font: "500 9.5px var(--mono)", letterSpacing: "0.18em" }}>RING = U.S. MEDIAN</text>
        <text x={C} y={C + 12} textAnchor="middle" fill="rgba(236,235,230,0.35)" style={{ font: "500 9px var(--mono)", letterSpacing: "0.14em" }}>FOR THE SAME JOB</text>
        {rows.map((d, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          const r1 = R0 + d.difference_percent * K;
          const up = d.difference_percent >= 0;
          const on = d.soc_code === current.soc_code;
          const [x0, y0, x1, y1] = [C + Math.cos(a) * R0, C + Math.sin(a) * R0, C + Math.cos(a) * r1, C + Math.sin(a) * r1];
          return (
            <g
              key={d.soc_code}
              className="spike"
              tabIndex={0}
              role="button"
              aria-label={`${d.occupation}: ${signedPercent(d.difference_percent)}`}
              onMouseEnter={() => setFocus(d.soc_code)}
              onFocus={() => setFocus(d.soc_code)}
              onClick={() => setFocus(d.soc_code)}
              style={{ opacity: active ? 1 : 0, transition: `opacity .6s ${0.25 + i * 0.025}s` }}
            >
              <line x1={C + Math.cos(a) * (R0 - 90)} y1={C + Math.sin(a) * (R0 - 90)} x2={C + Math.cos(a) * (R0 + 160)} y2={C + Math.sin(a) * (R0 + 160)} stroke="transparent" strokeWidth="14" />
              <line
                x1={x0} y1={y0} x2={x1} y2={y1}
                stroke={up ? "#c8ff35" : "#ff4b2b"}
                strokeOpacity={on ? 1 : 0.62}
                strokeWidth={width(d.dol_eligible_cases)}
                strokeLinecap="butt"
                filter={on ? "url(#glow)" : undefined}
                style={{ strokeDasharray: 400, strokeDashoffset: active ? 0 : 400, transition: `stroke-dashoffset 1.1s cubic-bezier(.7,0,.2,1) ${0.25 + i * 0.025}s` }}
              />
              <circle cx={x1} cy={y1} r={on ? 3.4 : 1.6} fill={up ? "#c8ff35" : "#ff4b2b"} />
              {on && (
                <g>
                  <line x1={x1} y1={y1} x2={C + Math.cos(a) * (Math.max(r1, R0) + 40)} y2={C + Math.sin(a) * (Math.max(r1, R0) + 40)} stroke="rgba(236,235,230,0.5)" />
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <div className="corona-readout" aria-live="polite">
        <span className="label">{current.soc_code === HOME ? <span className="sig">Aaryan's job</span> : current.soc_code}</span>
        <p className="name">{current.occupation}</p>
        <p className={`gap ${current.difference_percent >= 0 ? "sig" : "alarm"}`}>{signedPercent(current.difference_percent)}</p>
        <span className="label">Offer <b>{usd(current.dol_median_offered_annual)}</b> · U.S. <b>{usd(current.bls_median_annual)}</b></span>
      </div>
      <p className="sr-only">Based on {wageReport.shown_cases.toLocaleString("en-US")} certified full-time H-1B filings, FY2025.</p>
    </div>
  );
}
