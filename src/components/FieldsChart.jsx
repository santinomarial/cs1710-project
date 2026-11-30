import { useEffect, useMemo, useRef, useState } from "react";
import { area, csvParse, format, scaleLinear, stack, stackOffsetExpand, stackOffsetNone } from "d3";
import fieldText from "../../data/processed/fields_of_study.csv?raw";
import { ChartMeta, useChartWidth } from "./ChartPrimitives";
import { number, opt } from "../data";
import "./FieldsChart.css";

const records = csvParse(fieldText, d => ({ ...d, students: +d.students }));
const years = [...new Set(records.map(d => d.academic_year))];
// Stack order: the fields that changed most sit at the bottom where they are easiest to read.
const order = ["Math and Computer Science", "Engineering", "Business and Management", "Physical and Life Sciences",
  "Social Sciences", "Health Professions", "Fine and Applied Arts", "Communications and Journalism", "Education",
  "Humanities", "Agriculture", "Legal Studies and Law Enforcement", "Other Fields of Study", "Undeclared", "Intensive English"];
const short = { "Math and Computer Science": "Math & computer science", "Business and Management": "Business & management",
  "Physical and Life Sciences": "Physical & life sciences", "Fine and Applied Arts": "Fine & applied arts",
  "Communications and Journalism": "Communications", "Legal Studies and Law Enforcement": "Legal studies",
  "Other Fields of Study": "Other fields", "Social Sciences": "Social sciences", "Health Professions": "Health professions",
  "Intensive English": "Intensive English" };
const label = f => short[f] ?? f;
const table = years.map(year => {
  const row = { year };
  records.filter(d => d.academic_year === year).forEach(d => { row[d.field_of_study] = d.students; });
  row.total = order.reduce((sum, f) => sum + row[f], 0);
  return row;
});
const last = table.length - 1;
// In 2004/05–2007/08 Open Doors' field counts cover enrolled students only (no OPT).
const officialTotal = new Map(opt.map(d => [d.academic_year, d.total_international_students]));
const gapYears = table.map((r, i) => Math.abs(r.total - (officialTotal.get(r.year) ?? r.total)) > 10 ? i : -1).filter(i => i >= 0);
const gapRange = gapYears.length ? [table[gapYears[0]].year, table[gapYears.at(-1)].year] : null;
const leaderSince = field => {
  let i = last;
  while (i > 0 && order.every(f => table[i - 1][field] >= table[i - 1][f])) i--;
  return order.every(f => table[last][field] >= table[last][f]) ? table[i].year : null;
};
const mcs = "Math and Computer Science";
const share = (row, f) => row[f] / row.total;
const pct = format(".1%");
const countStack = stack().keys(order).offset(stackOffsetNone)(table);
const shareStack = stack().keys(order).offset(stackOffsetExpand)(table);
const countTop = Math.max(...table.map(r => r.total));

export default function FieldsChart() {
  const [mode, setMode] = useState("count");
  const [focus, setFocus] = useState(mcs);
  const [hover, setHover] = useState(null);
  const [ref, width] = useChartWidth(820);
  const mobile = width < 600;
  const height = mobile ? 300 : 380;
  const m = { top: 12, right: mobile ? 12 : 170, bottom: 30, left: mobile ? 40 : 52 };
  // Switching Count/Share morphs the bands: every edge glides between its two pixel positions.
  const [mix, setMix] = useState(0);
  const mixRef = useRef(0);
  useEffect(() => {
    const target = mode === "share" ? 1 : 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { mixRef.current = target; setMix(target); return; }
    const from = mixRef.current, start = performance.now();
    let frame;
    const tick = now => {
      const t = Math.min(1, (now - start) / 750);
      const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      mixRef.current = from + (target - from) * e;
      setMix(mixRef.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode]);
  const x = scaleLinear([0, last], [m.left, width - m.right]);
  const yCount = scaleLinear([0, countTop], [height - m.bottom, m.top]).nice();
  const yShare = scaleLinear([0, 1], [height - m.bottom, m.top]);
  const y = mode === "share" ? yShare : yCount;
  const series = useMemo(() => countStack.map((s, i) => Object.assign(s.map((d, j) => {
    const e = shareStack[i][j];
    return [yCount(d[0]) + (yShare(e[0]) - yCount(d[0])) * mix, yCount(d[1]) + (yShare(e[1]) - yCount(d[1])) * mix];
  }), { key: s.key })), [mix, height]);
  const shape = area().x((_, i) => x(i)).y0(d => d[0]).y1(d => d[1]);
  const index = hover ?? last;
  const row = table[index];
  const first = table[0];
  const since = leaderSince(focus);
  function locate(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) * width / box.width;
    setHover(Math.max(0, Math.min(last, Math.round(x.invert(px)))));
  }
  return <figure className="interactive-figure fields-figure" aria-labelledby="fields-title">
    <ChartMeta source="IIE Open Doors" href={records[0].source_url} period={`Academic years ${years[0]}–${years[last]}`} unit="International students by broad field of study" />
    <div className="viz-controls fields-controls">
      <div className="segmented" role="group" aria-label="Field measure">
        <button aria-pressed={mode === "count"} onClick={() => setMode("count")}>Students</button>
        <button aria-pressed={mode === "share"} onClick={() => setMode("share")}>Share of all (%)</button>
      </div>
      <label className="control-label">Highlight a field
        <select value={focus} onChange={e => setFocus(e.target.value)}>
          {order.map(f => <option key={f} value={f}>{label(f)}</option>)}
        </select>
      </label>
    </div>
    <div className="fields-stage">
      <div className="fields-plot" ref={ref}>
        <h3 id="fields-title" className="fields-heading">{label(focus)}: {number(first[focus])} → {number(table[last][focus])} students</h3>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" onPointerMove={locate} onPointerLeave={() => setHover(null)}
          aria-label={`Stacked area of ${order.length} fields of study, ${years[0]} to ${years[last]}. ${label(focus)} highlighted: ${pct(share(first, focus))} of students in ${years[0]}, ${pct(share(table[last], focus))} in ${years[last]}.`}>
          {y.ticks(4).map(t => <g key={t} className="fields-grid"><line x1={m.left} x2={width - m.right} y1={y(t)} y2={y(t)}/>
            <text x={m.left - 6} y={y(t) + 4} textAnchor="end">{mode === "share" ? `${Math.round(t * 100)}%` : format("~s")(t)}</text></g>)}
          {series.map((s, i) => <path key={s.key} d={shape(s)}
            className={`field-band ${s.key === focus ? "focus" : i % 2 ? "odd" : "even"}`}
            onClick={() => setFocus(s.key)}><title>{label(s.key)}</title></path>)}
          {gapYears.length > 0 && <g className="fields-gap" aria-hidden="true">
            <rect x={x(gapYears[0] - .5)} y={m.top} width={x(gapYears.at(-1) + .5) - x(gapYears[0] - .5)} height={height - m.bottom - m.top}/>
            <text x={x((gapYears[0] + gapYears.at(-1)) / 2)} y={m.top + 12} textAnchor="middle">Field counts leave out OPT</text>
          </g>}
          {!mobile && series.map(s => {
            const [lo, hi] = s[last];
            const tall = lo - hi;
            return (tall > 13 || s.key === focus) && <text key={s.key} className={`field-label ${s.key === focus ? "focus" : ""}`}
              x={width - m.right + 8} y={(lo + hi) / 2 + 4} onClick={() => setFocus(s.key)}>{label(s.key)}</text>;
          })}
          <line className="fields-cursor" x1={x(index)} x2={x(index)} y1={m.top} y2={height - m.bottom}/>
          {[0, Math.round(last / 2), last].map(i => <text key={i} className="fields-year" x={x(i)} y={height - 8}
            textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}>{years[i]}</text>)}
        </svg>
        <p className="interaction-hint">Move across the chart to read a year. Click a band or label to highlight that field.</p>
      </div>
      <aside className="fields-readout" aria-live="polite">
        <p className="eyebrow">{hover === null ? "Latest year" : "Academic year"}</p>
        <div className="fields-year-big">{row.year}</div>
        {gapYears.includes(index) && <p className="fields-warning">OPT students not included this year.</p>}
        <dl>
          <div className="focus"><dt>{label(focus)}</dt><dd>{number(row[focus])}</dd></div>
          <div><dt>Share of all international students</dt><dd>{pct(share(row, focus))}</dd></div>
          <div><dt>All fields</dt><dd>{number(row.total)}</dd></div>
        </dl>
        <p className="fields-note">{since ? `Largest field since ${since}.` : `Rank in ${row.year}: #${1 + order.filter(f => row[f] > row[focus]).length} of ${order.length}.`} In {years[0]} it was {pct(share(first, focus))} of international students.</p>
      </aside>
    </div>
    <details className="method-detail chart-notes"><summary>About this data <span>+</span></summary><div className="context-band">
      <p><b>Broad categories only.</b> Open Doors also publishes subfields; using them as well would double-count students.</p>
      <p><b>OPT coverage changes.</b> In most years, students on OPT are counted under their field, so the fields add up to the Open Doors total{gapRange && <>. For {gapRange[0]}–{gapRange[1]} (shaded), the field counts cover enrolled students only, so the dip in those years partly reflects reporting, not fewer students</>}. Totals for 2020/21–2022/23 include students enrolled online from abroad.</p>
    </div></details>
    <details className="viz-data"><summary>Field values <span>{order.length} fields × {years.length} years +</span></summary>
      <div className="table-scroll"><table><caption>International students by field, selected years</caption>
        <thead><tr><th>Field</th>{[0, 16, last].map(i => <th key={i}>{years[i]}</th>)}</tr></thead>
        <tbody>{order.map(f => <tr key={f}><th scope="row">{f}</th>{[0, 16, last].map(i => <td key={i}>{number(table[i][f])}</td>)}</tr>)}</tbody>
      </table></div>
    </details>
  </figure>;
}

// Each field's share of international students in the first and latest year, for the compact view.
export const fieldShares = {
  firstYear: table[0].year, latestYear: table[last].year, source: records[0].source_url,
  rows: order.filter(f => !["Undeclared", "Intensive English", "Other Fields of Study"].includes(f))
    .map(f => ({ field: f, label: label(f), first: share(table[0], f), latest: share(table[last], f), focus: f === mcs }))
    .sort((a, b) => b.latest - a.latest),
};
export const fieldFacts = {
  first: table[0], latest: table[last], mcsShareFirst: share(table[0], mcs), mcsShareLatest: share(table[last], mcs), mcsLeaderSince: leaderSince(mcs),
};
