import { weighted } from "../facts";

/**
 * The FY2027 weighted selection: a registration enters the draw once per wage level step.
 * Columns of light, one beam per entry. Entry-level graduates get one.
 */
export default function Weights({ active }) {
  return (
    <div className="viz-stage weights">
      <svg viewBox="0 0 1000 420" role="img" aria-label="Wage level I: one entry. Level II: two. Level III: three. Level IV: four.">
        <defs>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#c8ff35" stopOpacity="0.95" />
            <stop offset="1" stopColor="#c8ff35" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beam-red" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ff4b2b" stopOpacity="0.95" />
            <stop offset="1" stopColor="#ff4b2b" stopOpacity="0" />
          </linearGradient>
          <filter id="w-glow"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        <line x1="40" x2="960" y1="330" y2="330" stroke="rgba(236,235,230,0.3)" />
        {weighted.levels.map((lv, i) => {
          const cx = 150 + i * 235;
          const marco = i === 0;
          return (
            <g key={lv.level}>
              {Array.from({ length: lv.entries }, (_, j) => {
                const bx = cx + (j - (lv.entries - 1) / 2) * 30;
                const delay = 0.3 + i * 0.25 + j * 0.12;
                return (
                  <g key={j} style={{ transformOrigin: `${bx}px 330px`, transform: active ? "scaleY(1)" : "scaleY(0)", transition: `transform 1s cubic-bezier(.7,0,.2,1) ${delay}s` }}>
                    <rect x={bx - 7} y={70} width="14" height="260" fill={marco ? "url(#beam-red)" : "url(#beam)"} opacity="0.35" filter="url(#w-glow)" />
                    <rect x={bx - 2} y={70} width="4" height="260" fill={marco ? "url(#beam-red)" : "url(#beam)"} />
                  </g>
                );
              })}
              <text x={cx} y="366" textAnchor="middle" fill="#ecebe6" style={{ font: "400 30px var(--serif)" }}>Level {lv.level}</text>
              <text x={cx} y="392" textAnchor="middle" fill={marco ? "#ff4b2b" : "rgba(236,235,230,0.5)"} style={{ font: "500 9.5px var(--mono)", letterSpacing: "0.16em" }}>
                {marco ? "ENTRY LEVEL · MARCO" : lv.label.toUpperCase()} · {lv.entries}×
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
