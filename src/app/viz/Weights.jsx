import { levelSalaries, weighted } from "../facts";

/**
 * The FY2027 weighted selection: a registration enters the draw once per wage level step.
 * Columns of light, one beam per entry. Entry-level graduates get one.
 */
export default function Weights({ active }) {
  return (
    <div className="viz-stage weights">
      <svg viewBox="0 0 1000 460" role="img" aria-label="Wage level I: one entry. Level II: two. Level III: three. Level IV: four.">
        <defs>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#4f9bff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#4f9bff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beam-red" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ff4b2b" stopOpacity="0.95" />
            <stop offset="1" stopColor="#ff4b2b" stopOpacity="0" />
          </linearGradient>
          <filter id="w-glow"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        <line x1="40" x2="960" y1="330" y2="330" stroke="rgba(236,235,230,0.3)" />
        <text x="40" y="452" fill="rgba(236,235,230,0.5)" style={{ font: "500 9.5px var(--mono)", letterSpacing: "0.12em" }}>
          APPROX. SALARY AT EACH LEVEL · POLITICAL SCIENTISTS, NATIONAL · BLS OEWS MAY 2025, INTERPOLATED
        </text>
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
              <text x={cx} y="392" textAnchor="middle" fill={marco ? "#ff4b2b" : "rgba(236,235,230,0.6)"} style={{ font: "500 10px var(--mono)", letterSpacing: "0.16em" }}>
                {marco ? "ENTRY LEVEL · MARCO" : lv.label.toUpperCase()} · {lv.entries} {lv.entries === 1 ? "ENTRY" : "ENTRIES"}
              </text>
              <text x={cx} y="420" textAnchor="middle" fill="#ecebe6" style={{ font: "500 15px var(--mono)" }}>
                ≈ ${(levelSalaries[i] / 1000).toFixed(0)}k
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
