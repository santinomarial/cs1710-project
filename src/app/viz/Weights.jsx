import { levelSalaries, weighted } from "../facts";
import "./Weights.css";

/**
 * The FY2027 weighted selection: a registration enters the draw once per wage level step.
 * Columns of light, one beam per entry.
 */
export default function Weights({ active }) {
  return (
    <div className="viz-stage weights" role="img" aria-label={`Wage level I: 1 entry, about ${levelSalaries[0] / 1000} thousand dollars. Level II: 2 entries. Level III: 3 entries. Level IV: 4 entries, about ${levelSalaries[3] / 1000} thousand dollars.`}>
      <div className="weights-chart" aria-hidden="true">
        <svg viewBox="0 0 1000 332" preserveAspectRatio="none">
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
          {weighted.levels.map((lv, i) => {
            const cx = 125 + i * 250;
            const isLevelOne = lv.entries === 1;
            return (
              <g key={lv.level}>
                {Array.from({ length: lv.entries }, (_, j) => {
                  const bx = cx + (j - (lv.entries - 1) / 2) * 30;
                  const delay = 0.3 + i * 0.25 + j * 0.12;
                  return (
                    <g key={j} style={{ transformOrigin: `${bx}px 330px`, transform: active ? "scaleY(1)" : "scaleY(0)", transition: `transform 1s cubic-bezier(.7,0,.2,1) ${delay}s` }}>
                      <rect x={bx - 7} y={70} width="14" height="260" fill={isLevelOne ? "url(#beam-red)" : "url(#beam)"} opacity="0.35" filter="url(#w-glow)" />
                      <rect x={bx - 2} y={70} width="4" height="260" fill={isLevelOne ? "url(#beam-red)" : "url(#beam)"} />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className="weights-labels">
          {weighted.levels.map(({ level, entries }, i) => (
            <div key={level}>
              <span className="weights-level">Level {level}</span>
              <span className="weights-entries">{entries} {entries === 1 ? "entry" : "entries"}{i === 0 ? " · entry level, like Marco" : ""}</span>
              <span className="weights-salary">{"≈ $" + (levelSalaries[i] / 1000).toFixed(0) + "k"}</span>
            </div>
          ))}
        </div>
        <p className="weights-note">Approx. salary at each level · political scientists, national · BLS OEWS May 2025, interpolated</p>
      </div>
    </div>
  );
}
