import { useClearOnScroll } from "../components/useClearOnScroll";
import { memo, useState, useCallback } from "react";
import { csvParse, format, scaleLog, scaleThreshold } from "d3";
import atlas from "./host-states.json";
import stateText from "../../data/processed/uscis_fy2025_states.csv?raw";
import { setSelectedState, useSelectedState } from "./selection";
import { ChartMeta, useChartWidth } from "../components/ChartPrimitives";
import { number } from "../data";
import "./SponsorMap.css";

const rows = csvParse(stateText, d => ({
  ...d, initial_approvals: +d.initial_approvals, employer_groups: +d.employer_groups,
  national_share_percent: +d.national_share_percent,
}));
const byState = new Map(rows.map(d => [d.state, d]));
const latestYear = atlas.years.at(-1);
const students = latestYear.counts;
const names = Object.fromEntries(Object.entries(atlas.states).map(([code, s]) => [code, s.name]));
const ordered = Object.keys(atlas.states).sort((a, b) => names[a].localeCompare(names[b]));
const mapped = rows.reduce((sum, d) => sum + d.initial_approvals, 0);
const nationalTotal = 114804;
const everyState = rows.every(d => d.employer_groups > 0);
const hundredPlus = rows.filter(d => d.employer_groups >= 100).length;
const topThree = [...rows].sort((a, b) => b.initial_approvals - a.initial_approvals).slice(0, 3);
const topShare = topThree.reduce((sum, d) => sum + d.initial_approvals, 0) / nationalTotal;

const ramp = ["#e9eff7", "#c9d7ea", "#a3bbdc", "#7798c9", "#4d74b3", "#2b5597", "#102a50"];
const measures = {
  approvals: { key: "initial_approvals", label: "New approvals", unit: "new approvals",
    breaks: [100, 500, 1000, 2500, 5000, 10000] },
  groups: { key: "employer_groups", label: "Employers", unit: "employers",
    breaks: [50, 100, 250, 500, 1000, 2500] },
};
const compact = format("~s");

const ChoroplethMap = memo(function ChoroplethMap({ measure, selected, hovered, onHover, onSelect }) {
  const color = scaleThreshold(measure.breaks, ramp);
  return <svg className="sponsor-map" viewBox="0 0 756 450" role="img"
    aria-label={`FY2025 ${measure.unit} by petitioner state. Darker states have more. Use the state selector for exact counts.`}>
    {ordered.map(code => <path key={code} d={atlas.states[code].path} fillRule="evenodd"
      fill={color(byState.get(code)[measure.key])}
      className={`sponsor-state ${code === "AK" || code === "HI" ? "inset" : ""} ${code === selected ? "selected" : ""} ${code === hovered ? "hovered" : ""}`}
      onMouseEnter={() => onHover(code)} onMouseLeave={() => onHover("")} onClick={() => onSelect(code)}/>)}
    {selected && <path className="sponsor-outline" d={atlas.states[selected].path} fillRule="evenodd"/>}
    <g className="insets"><text x="17" y="439">AK</text><text x="142" y="439">HI</text></g>
  </svg>;
});

function Legend({ measure }) {
  const edges = [0, ...measure.breaks];
  return <div className="sponsor-legend" aria-hidden="true">
    <span>{measure.label}</span>
    <div>{ramp.map((c, i) => <i key={c} style={{ background: c }}><b>{i === 0 ? "<" + compact(edges[1]) : compact(edges[i]) + (i === ramp.length - 1 ? "+" : "")}</b></i>)}</div>
  </div>;
}

function StateScatter({ measure, selected, hovered, onHover, onSelect }) {
  const [ref, width] = useChartWidth(380);
  const height = Math.min(330, Math.max(250, width * .78));
  const m = { top: 24, right: 22, bottom: 42, left: 50 };
  const xs = rows.map(d => students[d.state]);
  const ys = rows.map(d => Math.max(1, d[measure.key]));
  const x = scaleLog([Math.min(...xs) * .8, Math.max(...xs) * 1.25], [m.left, width - m.right]);
  const y = scaleLog([Math.min(...ys) * .7, Math.max(...ys) * 1.4], [height - m.bottom, m.top]);
  // Label the leaders and the two outliers at the low end, so no extreme dot goes unnamed.
  const fewestStudents = rows.reduce((a, b) => students[b.state] < students[a.state] ? b : a).state;
  const fewestSponsored = rows.reduce((a, b) => b[measure.key] < a[measure.key] ? b : a).state;
  const labelled = new Set([...topThree.map(d => d.state), fewestStudents, fewestSponsored, selected, hovered].filter(Boolean));
  const xTicks = [300, 1000, 3000, 10000, 30000, 100000].filter(t => t >= x.domain()[0] && t <= x.domain()[1]);
  const yTicks = [1, 10, 100, 1000, 10000].filter(t => t >= y.domain()[0] && t <= y.domain()[1]);
  return <div className="sponsor-scatter" ref={ref}>
    <svg viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={`Each state's international students in ${latestYear.year} against its FY2025 ${measure.unit}, both on log scales.`}>
      {xTicks.map(t => <g key={"x" + t} className="scatter-grid"><line x1={x(t)} x2={x(t)} y1={m.top} y2={height - m.bottom}/><text x={x(t)} y={height - m.bottom + 15} textAnchor="middle">{compact(t)}</text></g>)}
      {yTicks.map(t => <g key={"y" + t} className="scatter-grid"><line x1={m.left} x2={width - m.right} y1={y(t)} y2={y(t)}/><text x={m.left - 6} y={y(t) + 4} textAnchor="end">{compact(t)}</text></g>)}
      <text className="scatter-axis" x={(m.left + width - m.right) / 2} y={height - 6} textAnchor="middle">{width < 340 ? "Students hosted" : "International students hosted"}, {latestYear.year} (log)</text>
      <text className="scatter-axis" transform={`translate(12,${(m.top + height - m.bottom) / 2}) rotate(-90)`} textAnchor="middle">{measure.label}, FY2025 (log)</text>
      {rows.map(d => <circle key={d.state} cx={x(students[d.state])} cy={y(Math.max(1, d[measure.key]))} r={d.state === selected ? 7 : 5}
        className={`scatter-dot ${d.state === selected ? "selected" : ""} ${d.state === hovered ? "hovered" : ""} ${selected && d.state !== selected ? "muted" : ""}`}
        onMouseEnter={() => onHover(d.state)} onMouseLeave={() => onHover("")} onClick={() => onSelect(d.state)}/>)}
      {placeLabels([...labelled].map(code => {
        const cx = x(students[code]);
        const right = cx < width - 60;
        return { code, x: cx + (right ? 9 : -9), y: y(Math.max(1, byState.get(code)[measure.key])) - 7, right };
      })).map(l => <text key={l.code} className="scatter-label" x={l.x} y={l.y} textAnchor={l.right ? "start" : "end"}>{l.code}</text>)}
    </svg>
  </div>;
}

// Nudge labels apart: any two that would overlap (two-letter codes, about 20 by 12 px) are stacked.
function placeLabels(labels) {
  const placed = [];
  for (const l of [...labels].sort((a, b) => a.y - b.y)) {
    const left = l.right ? l.x : l.x - 20;
    const free = y => y >= 12 && !placed.some(p => Math.abs(p.y - y) < 12 && Math.abs(p.left - left) < 22);
    // Try the natural spot, then alternate up and down, never above the plot.
    const y = [0, -12, 12, -24, 24, -36, 36].map(d => l.y + d).find(free) ?? l.y;
    placed.push({ ...l, y, left });
  }
  return placed;
}

export default function SponsorMap() {
  const [mode, setMode] = useState("approvals");
  const [hovered, setHovered] = useState("");
  useClearOnScroll(useCallback(() => setHovered(""), []));
  const selected = useSelectedState();
  const measure = measures[mode];
  const focus = hovered || selected;
  const d = focus && byState.get(focus);
  const toggle = code => setSelectedState(code === selected ? "" : code);
  return <div className="sponsor-geo">
    <ChartMeta source="USCIS Employer Data Hub" href={rows[0].source_url} period="FY2025 · Oct 2024–Sep 2025"
      unit="New H-1B petitions approved, by employer’s state (not worksite)" />
    <div className="viz-controls sponsor-controls">
      <div className="segmented" role="group" aria-label="Sponsor map measure">
        {Object.entries(measures).map(([key, m]) => <button key={key} aria-pressed={mode === key} onClick={() => setMode(key)}>{m.label}</button>)}
      </div>
      <label className="control-label">Select a state
        <select value={selected} onChange={e => setSelectedState(e.target.value)}>
          <option value="">All states</option>
          {ordered.map(code => <option key={code} value={code}>{names[code]}</option>)}
        </select>
      </label>
    </div>
    <div className="sponsor-stage">
      <figure className="sponsor-figure">
        <figcaption>{measure.label} by petitioner state</figcaption>
        <ChoroplethMap measure={measure} selected={selected} hovered={hovered} onHover={setHovered} onSelect={toggle}/>
        <Legend measure={measure}/>
      </figure>
      <aside className="sponsor-side">
        <div className="sponsor-readout" aria-live="polite">
          {d ? <>
            <p className="eyebrow">{hovered && hovered !== selected ? "Preview" : "Selected state"}</p>
            <h3>{names[focus]}</h3>
            <dl>
              <div><dt>New approvals</dt><dd>{number(d.initial_approvals)}</dd></div>
              <div><dt>Share of U.S. total</dt><dd>{d.national_share_percent.toFixed(1)}%</dd></div>
              <div><dt>Employers sponsoring</dt><dd>{number(d.employer_groups)}</dd></div>
              <div><dt>International students, {latestYear.year}</dt><dd>{number(students[focus])}</dd></div>
            </dl>
            <a href="#atlas" style={hovered ? { visibility: "hidden" } : undefined} tabIndex={hovered ? -1 : undefined}>See {names[focus]} on the student map ↑</a>
          </> : <>
            <p className="eyebrow">All states</p>
            <h3>{topThree.slice(0, -1).map(t => t.state_name).join(", ")} and {topThree.at(-1).state_name} lead</h3>
            <p>{topThree.slice(0, -1).map(t => t.state_name).join(", ")} and {topThree.at(-1).state_name} account for {Math.round(topShare * 100)}% of new H-1B approvals. Hover or select a state to compare it with the students it hosts.</p>
          </>}
        </div>
        <details className="scatter-more">
          <summary className="scatter-title">Compare with the students each state hosts <span>+</span></summary>
          <p className="scatter-read">States with more international students tend to have more H-1B sponsors. Each dot is a state. Right: more students. Up: more sponsorship. Each gridline multiplies the one before it, so small and large states fit on one chart.</p>
          <StateScatter measure={measure} selected={selected} hovered={hovered} onHover={setHovered} onSelect={toggle}/>
        </details>
      </aside>
    </div>
    <details className="method-detail chart-notes"><summary>About this data <span>+</span></summary><div className="context-band">
      <p><b>Employer address, not worksite.</b> USCIS records where the petitioner filed from. A worker may be placed in another state.</p>
      <p><b>Every approval is counted.</b> {number(mapped)} approvals fall in the 50 states and D.C. A further 385 in U.S. territories and 23 with no usable state remain in the {number(nationalTotal)} national total.</p>
      <p><b>Different populations.</b> Students (IIE, {latestYear.year}) and petitions (USCIS, FY2025) are separate counts. The scatterplot compares them; it does not trace students into jobs.</p>
    </div></details>
    <details className="viz-data"><summary>State values <span>51 rows +</span></summary>
      <div className="table-scroll"><table><caption>FY2025 new H-1B approvals and named employer groups by petitioner state</caption>
        <thead><tr><th>State</th><th>New approvals</th><th>U.S. share</th><th>Employers</th><th>Intl. students {latestYear.year}</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.state}><th scope="row">{r.state_name}</th><td>{number(r.initial_approvals)}</td><td>{r.national_share_percent.toFixed(2)}%</td><td>{number(r.employer_groups)}</td><td>{number(students[r.state])}</td></tr>)}</tbody>
      </table></div>
    </details>
  </div>;
}

export const sponsorFacts = { everyState, hundredPlus, topThree, topShare, mapped, rows };
