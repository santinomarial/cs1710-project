import { useEffect, useRef, useState } from "react";
import { rules } from "../facts";

const W = 1000;
const H = 360;
const X0 = 40;
const X1 = 960;
const MONTHS = rules.optMonths + rules.stemMonths; // 36
const GATES = [9, 21, 33]; // each March after a June start
const x = (m) => X0 + (m / MONTHS) * (X1 - X0);
const LABELS = ["JUN", "SEP", "DEC", "MAR"];

/**
 * Two graduates' clocks on one timeline. Each March is a lottery gate. A STEM degree carries the
 * traveller through three gates; a non-STEM degree ends after one.
 */
export default function TimeGates({ active }) {
  const [m, setM] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (!active) { setM(0); return undefined; }
    let t0 = 0;
    const loop = (t) => {
      if (!t0) t0 = t;
      const v = Math.min(MONTHS, ((t - t0 - 600) / 6200) * MONTHS);
      setM(Math.max(0, v));
      if (v < MONTHS) raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [active]);

  const tracks = [
    { y: 130, end: MONTHS, name: "STEM degree", note: "12 + 24 months · 3 draws", color: "#4f9bff" },
    { y: 250, end: rules.optMonths, name: "Marco", note: "12 months · 1 draw", color: "#ff4b2b" },
  ];
  return (
    <div className="viz-stage gates">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A STEM graduate can work up to 36 months and enter three H-1B lotteries; a non-STEM graduate gets 12 months and one.">
        <defs>
          <filter id="g-glow"><feGaussianBlur stdDeviation="4" /></filter>
          <linearGradient id="gate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ecebe6" stopOpacity="0" />
            <stop offset="0.5" stopColor="#ecebe6" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ecebe6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {Array.from({ length: MONTHS / 3 + 1 }, (_, i) => (
          <g key={i}>
            <line x1={x(i * 3)} x2={x(i * 3)} y1={44} y2={320} stroke="rgba(236,235,230,0.06)" />
            <text x={x(i * 3)} y={340} textAnchor="middle" fill="rgba(236,235,230,0.4)" style={{ font: "500 9px var(--mono)", letterSpacing: "0.12em" }}>
              {LABELS[i % 4]}
            </text>
          </g>
        ))}
        {GATES.map((g, i) => {
          const lit = m >= g;
          return (
            <g key={g}>
              <rect x={x(g) - 1} y={60} width="2" height="250" fill="url(#gate)" opacity={lit ? 0.9 : 0.25} />
              {lit && <rect x={x(g) - 6} y={60} width="12" height="250" fill="url(#gate)" opacity="0.25" filter="url(#g-glow)" />}
              <text x={x(g)} y={48} textAnchor="middle" fill={lit ? "#ecebe6" : "rgba(236,235,230,0.4)"} style={{ font: "500 9.5px var(--mono)", letterSpacing: "0.16em" }}>
                LOTTERY {i + 1}
              </text>
            </g>
          );
        })}
        {tracks.map((t) => {
          const pos = Math.min(m, t.end);
          const over = m >= t.end && t.end < MONTHS;
          return (
            <g key={t.name}>
              <line x1={x(0)} x2={x(t.end)} y1={t.y} y2={t.y} stroke="rgba(236,235,230,0.15)" />
              <line x1={x(0)} x2={x(pos)} y1={t.y} y2={t.y} stroke={t.color} strokeWidth="2" />
              <circle cx={x(pos)} cy={t.y} r="9" fill={t.color} opacity="0.3" filter="url(#g-glow)" />
              <circle cx={x(pos)} cy={t.y} r="4" fill={t.color} />
              <text x={x(0)} y={t.y - 18} fill="#ecebe6" style={{ font: "400 22px var(--serif)" }}>{t.name}</text>
              <text x={x(0)} y={t.y + 26} fill="rgba(236,235,230,0.5)" style={{ font: "500 9.5px var(--mono)", letterSpacing: "0.14em" }}>{t.note.toUpperCase()}</text>
              {over && (
                <g>
                  <line x1={x(t.end)} x2={x(t.end)} y1={t.y - 16} y2={t.y + 16} stroke="#ff4b2b" strokeWidth="2" />
                  <text x={x(t.end) + 14} y={t.y + 4} fill="#ff4b2b" style={{ font: "500 10px var(--mono)", letterSpacing: "0.16em" }}>STATUS ENDS</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
