import { useMemo, useState } from "react";
import { area } from "d3";
import { opt, number, optUrl } from "../data";
import { optLayout, optSeries } from "../optLayout";
import { ChartMeta, useChartWidth } from "./ChartPrimitives";
import MonthlyOptChart from "./MonthlyOptChart";
import { useOptPlayback } from "./useOptPlayback";
import "./OptChart.css";

const optKey = "opt_students";
const steps = [
  { label: "OPT participation", title: "How fast did OPT grow?", key: optKey },
  { label: "Enrollment", title: "Did enrollment keep pace?", key: "enrolled_students" },
  { label: "The national total", title: "What did that mean for the total?", key: "total_international_students" },
];

const factor = value => value.toFixed(1) + "×";
const percent = value => {
  if (value == null) return "Unavailable";
  const digits = value !== 0 && Math.abs(value) < 0.1 ? 2 : 1;
  return (value > 0 ? "+" : "") + value.toFixed(digits) + "%";
};

export default function OptChart() {
  const [monthly, setMonthly] = useState(true);
  const switcher = <div className="opt-period-switch opt-steps" role="group" aria-label="Show this chart by">
    <span className="switch-label">Show this chart by</span>
    <button aria-pressed={monthly} onClick={() => setMonthly(true)}>Month</button>
    <button aria-pressed={!monthly} onClick={() => setMonthly(false)}>Academic year</button>
  </div>;
  return monthly ? <MonthlyOptChart switcher={switcher} /> : <AcademicOptChart switcher={switcher} />;
}

function AcademicOptChart({ switcher }) {
  const [start, setStart] = useState(2005);
  const [annual, setAnnual] = useState(false);
  const [step, setStep] = useState(0);
  const [showTable, setShowTable] = useState(false);
  const [ref, width] = useChartWidth(840);
  const { rows, x, y, bands, multiple, annualChange, value, paths } = useMemo(() => optLayout(opt, start, width, annual), [start, width, annual]);
  const end = rows.length - 1;
  const { position, playing, seek, toggle, restart: restartPlayback } = useOptPlayback(end, 550, ref);
  function restart(index, firstYear) {
    if (playing && index === step && firstYear === start) return;
    setStep(index);
    setStart(firstYear);
    const newEnd = opt.filter(row => row.start_year >= firstYear).length - 1;
    restartPlayback(newEnd);
  }

  const { title, key } = steps[step];
  const first = rows[0];
  const last = rows[end];
  const active = rows[position];
  const cursor = x(active.start_year);
  const activeValue = value(active, key);
  const baseline = annual ? 0 : 1;
  const readout = (row, series) => annual
    ? number(row[series]) + " (" + percent(annualChange(row, series)) + ")"
    : number(row[series]);
  const [left, right] = x.range();
  const keys = [optKey, step === 0 ? "enrolled_students" : key];
  const seriesColor = series => series === optKey ? "opt-blue" : step === 0 ? "opt-context" : "opt-red";
  const ticks = x.ticks(width < 550 ? 2 : 5).filter(v => x(v) > left + 44 && x(v) < right - 44);
  const shade = useMemo(() => area().defined(d => value(d, key) != null).x(d => x(d.start_year)).y0(y(baseline)).y1(d => y(value(d, key)))(rows), [x, y, value, baseline, key, rows]);
  const narratives = [
    <>Optional Practical Training lets eligible international students work in their field. Participation rose from <b>{number(first.opt_students)}</b> in {first.academic_year} to <b>{number(last.opt_students)}</b> in {last.academic_year}.</>,
    <>Across the same years, international enrollment reached <b>{factor(multiple(last, "enrolled_students"))}</b> its starting count. OPT reached <b>{factor(multiple(last, optKey))}</b>. Open Doors counts enrolled students and OPT participants separately.</>,
    <>Open Doors adds enrolled students and OPT participants to get its national total. By {last.academic_year}, <b>{(100 * last.opt_students / last.total_international_students).toFixed(1)}%</b> of the {number(last.total_international_students)} international students were on OPT.</>,
  ];
  const annualNarratives = [
    <>Optional Practical Training participation fell in both 2020/21 and 2021/22. By {last.academic_year} it was growing again, up <b>{annualChange(last, optKey).toFixed(1)}%</b> from the previous academic year.</>,
    <>In {last.academic_year}, the number of students on OPT rose <b>{annualChange(last, optKey).toFixed(1)}%</b> while international enrollment dipped <b>{Math.abs(annualChange(last, "enrolled_students")).toFixed(2)}%</b>.</>,
    <>Open Doors counts enrolled students and OPT participants together. In {last.academic_year} that total rose <b>{annualChange(last, "total_international_students").toFixed(1)}%</b>, compared with <b>{annualChange(last, optKey).toFixed(1)}%</b> for OPT alone.</>,
  ];
  return <article className="opt-feature">
    <header className="opt-lede">
      <div className="opt-steps" role="group" aria-label="OPT story comparisons">{steps.map((item,i) =>
        <button key={item.key} aria-pressed={step === i} onClick={() => restart(i, start)}>{item.label}</button>)}</div>
      <h2>{title}</h2><p>{annual ? annualNarratives[step] : narratives[step]}</p>
    </header>
    {switcher}
    <ChartMeta source="IIE Open Doors" href={optUrl} period={`Academic years ${first.academic_year}–${last.academic_year}`} unit="Students: OPT participants, enrolled, and the total" />
    <div className="opt-graphic" ref={ref}>
      <div className="opt-measure">
        <div className="opt-axis-note">{annual ? "Change from the previous academic year (%)" : `Multiple of each series’ ${first.academic_year} count`}</div>
        <div role="group" aria-label="Growth measure">
          <button aria-pressed={annual} onClick={() => setAnnual(true)}>Year-over-year change</button>
          <button aria-pressed={!annual} onClick={() => setAnnual(false)}>Growth since {first.academic_year}</button>
        </div>
      </div>
      <svg className="opt-stage" viewBox={`0 0 ${width} 280`} role="group" aria-label={`${title} Academic years ${first.academic_year} to ${last.academic_year}. Use the academic year slider for exact counts.`}>
        <defs><clipPath id="opt-reveal"><rect x={left-1} y="0" width={Math.max(0,cursor-left)+1} height="249"/></clipPath>
          <pattern id="opt-ink-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".85" fill={step ? "var(--red)" : "var(--cobalt)"}/></pattern></defs>
        {y.ticks(4).filter(n => n !== 0 && Math.abs(y(n)-y(baseline)) > 14).map(n => <g className="opt-grid" key={n}>
          <line x1={left} x2={right} y1={y(n)} y2={y(n)}/><text x={left-7} y={y(n)+4} textAnchor="end">{n}{annual ? "%" : "×"}</text></g>)}
        <g className="opt-base"><line x1={left} x2={right} y1={y(baseline)} y2={y(baseline)}/><text x={left-7} y={y(baseline)+4} textAnchor="end">{annual ? "0%" : "1×"}</text></g>
        {[first.start_year,...ticks,last.start_year].map(year => <text className="opt-year-label" key={year} x={x(year)} y="271" textAnchor="middle">{year}/{String(year+1).slice(-2)}</text>)}
        <path d={shade} fill="url(#opt-ink-dots)" opacity=".24" clipPath="url(#opt-reveal)"/>
        {keys.map(series => <g key={series} className={seriesColor(series)}>
          <path d={paths[series]} className="opt-stroke" clipPath={series === key ? "url(#opt-reveal)" : undefined}/>
          <text x={right+7} y={y(value(last,series))+4} className="opt-end-label" opacity={series === key && position < end ? 0 : 1}>{optSeries[series]}</text>
        </g>)}
        <g className={step ? "opt-red" : "opt-blue"} pointerEvents="none">
          <line className="opt-cursor" x1={cursor} x2={cursor} y1="12" y2="248"/>
          {activeValue != null && <circle className="opt-tip" cx={cursor} cy={y(activeValue)} r="5"/>}
        </g>
        {bands.map(({row,left,right},i) => <rect key={row.start_year} x={left} width={right-left} y="12" height="238" fill="transparent" className="opt-hit"
          onPointerMove={e => { if (e.pointerType === "mouse" && (e.movementX || e.movementY)) seek(i); }} onClick={() => seek(i)}>
          <title>{row.academic_year} · {keys.map(k => optSeries[k]+" "+readout(row,k)).join(" · ")}</title></rect>)}
      </svg>
    </div>
    <div className="opt-deck">
      <div className="opt-observation"><b>{active.academic_year}</b>{keys.map(k => <span key={k} className={seriesColor(k)}><i aria-hidden="true"/>{optSeries[k]} <strong>{readout(active,k)}</strong></span>)}</div>
      <div className="opt-transport"><button onClick={toggle}>{playing ? "Pause" : position >= end ? "Replay" : "Play"}</button>
        <input type="range" aria-label="Academic year" aria-valuetext={active.academic_year + ", " + keys.map(k=>optSeries[k]+" "+readout(active,k)).join(", ")} min="0" max={end} value={position} onChange={e => seek(Number(e.target.value))}/>
        <label>Period <select value={start} onChange={e => restart(step, Number(e.target.value))}><option value={2005}>2005/06–2024/25</option><option value={1979}>Full OPT history</option></select></label></div>
    </div>
    <div className="chart-bottom"><a href={optUrl}>Source: IIE Open Doors 2025 ↗</a><button onClick={() => setShowTable(!showTable)} aria-expanded={showTable} aria-controls="opt-values">{showTable ? "Hide" : "View"} data table {showTable ? "−" : "+"}</button></div>
    {showTable && <div id="opt-values" className="table-scroll"><table><caption>International students by academic year{annual ? ", with change from the previous year in parentheses" : ", in students"}</caption><thead><tr><th scope="col">Academic year</th>{Object.values(optSeries).map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.academic_year}><th scope="row">{row.academic_year}</th>{Object.keys(optSeries).map(k => <td key={k}>{readout(row,k)}</td>)}</tr>)}</tbody></table></div>}
  </article>;
}
