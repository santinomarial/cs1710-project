import { useEffect, useMemo, useRef, useState } from "react";
import { brushX, csvParse, extent, line, max, scaleLinear, select } from "d3";
import monthlyCsv from "../../data/processed/opt_monthly_authorizations.csv?raw";
import { number, opt } from "../data";
import { ChartMeta, useChartWidth } from "./ChartPrimitives";
import { useOptPlayback } from "./useOptPlayback";
import { prefersReducedMotion, useScrollStep } from "./useScrollStep";
import "./Scrolly.css";
import Term from "./Term";

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const shortFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const months = csvParse(monthlyCsv, row => {
  const date = new Date(row.month + "-01T00:00:00Z");
  return { key: row.month, year: +row.month.slice(0, 4), long: monthFormat.format(date), label: shortFormat.format(date), count: Number(row.authorized_students) };
});
const last = months.length - 1;
const top = max(months, m => m.count);
const source = "https://github.com/Institute-for-Progress/OPT-observatory";
const at = key => Math.max(0, months.findIndex(m => m.key === key));
const within = ([a, b]) => months.slice(a, b + 1);
const highest = list => list.reduce((p, m) => m.count > p.count ? m : p);
const lowest = list => list.reduce((p, m) => m.count < p.count ? m : p);

// Facts for each step, read from the data rather than typed in.
const rhythm = [at("2013-01"), at("2016-12")];
const covid = [at("2019-06"), last];
const peak2015 = highest(months.filter(m => m.year === 2015));
const low2015 = lowest(months.filter(m => m.year === 2015 && m.key > peak2015.key));
const covidLow = lowest(within(covid));
const early = opt.find(d => d.academic_year === "2005/06") ?? opt[0];
const peakMonth = highest(months);
const summer2020 = highest(months.filter(m => m.year === 2020));
const summer2021 = highest(months.filter(m => m.year === 2021));
const winter2020 = lowest(months.filter(m => m.key >= "2020-09" && m.key <= "2021-03"));
const steps = [
  { label: "All years", range: [0, last], focus: () => at(peakMonth.key), text: <>From <b>{number(months[0].count)}</b> in {months[0].long}, the monthly count more than tripled to a peak of <b>{number(peakMonth.count)}</b> in {peakMonth.long}. Then it leveled off: <b>{number(months[last].count)}</b> in {months[last].long}, the last month in this data.</> },
  { label: "A yearly rhythm", range: rhythm, focus: () => at(low2015.key), text: <>Zoomed in on 2013–2016, a rhythm appears: the count peaks every {peak2015.long.split(" ")[0]}, as new graduates begin OPT, and dips by winter. In 2015 it went from <b>{number(peak2015.count)}</b> in {peak2015.long.split(" ")[0]} to <b>{number(low2015.count)}</b> in {low2015.long.split(" ")[0]}.</> },
  { label: "COVID-19", range: covid, focus: () => at(covidLow.key), text: <>In the pandemic’s first summer the count still peaked, at <b>{number(summer2020.count)}</b>. Then it fell to <b>{number(winter2020.count)}</b> by {winter2020.long}. The 2021 summer peak reached only <b>{number(summer2021.count)}</b>, and the count bottomed at <b>{number(covidLow.count)}</b> in {covidLow.long}. By {months[last].long} it was back to <b>{number(months[last].count)}</b>.</> },
];

// The visible window: x months plus a y range. The full view keeps a zero baseline;
// a zoomed window fits its own range so seasonal swings show.
function viewFor([a, b]) {
  if (a === 0 && b === last) return { x0: 0, x1: last, y0: 0, y1: top * 1.04 };
  const [lo, hi] = extent(within([a, b]), m => m.count);
  const pad = (hi - lo) * .1;
  return { x0: a, x1: b, y0: Math.max(0, lo - pad), y1: hi + pad };
}

export default function MonthlyOptChart({ switcher }) {
  const [ref, width] = useChartWidth(840);
  const [table, setTable] = useState(false);
  const { position, playing, seek, toggle } = useOptPlayback(last, 14, ref);
  const active = months[position];
  const [domain, setDomain] = useState([0, last]);
  const [view, setView] = useState(() => viewFor([0, last]));
  const viewRef = useRef(view);
  const zoomed = domain[0] > 0 || domain[1] < last;
  const narrow = width < 540;

  // Glide the window to its new range instead of jumping.
  useEffect(() => {
    const target = viewFor(domain);
    if (prefersReducedMotion()) { viewRef.current = target; setView(target); return; }
    const from = viewRef.current, start = performance.now(), duration = 380;
    let frame;
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const next = Object.fromEntries(Object.keys(target).map(k => [k, from[k] + (target[k] - from[k]) * e]));
      viewRef.current = next;
      setView(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [domain]);

  const { x, y, path } = useMemo(() => {
    const x = scaleLinear([view.x0, view.x1], [43, width - 34]);
    const y = scaleLinear([view.y0, view.y1], [236, 17]);
    return { x, y, path: line().x((_, i) => x(i)).y(m => y(m.count))(months) };
  }, [width, view]);
  const [left, right] = x.range();
  const tickCount = narrow ? 3 : 5;
  const ticks = Array.from({ length: tickCount }, (_, i) => Math.round(view.x0 + (view.x1 - view.x0) * i / (tickCount - 1)));
  const xc = useMemo(() => scaleLinear([0, last], [43, width - 34]), [width]);
  const yc = useMemo(() => scaleLinear([0, top], [40, 4]), []);
  const contextPath = useMemo(() => line().x((_, i) => xc(i)).y(m => yc(m.count))(months), [xc, yc]);
  const brushRef = useRef(null);
  const brush = useMemo(() => brushX().extent([[43, 2], [width - 34, 44]]).on("end", event => {
    if (!event.sourceEvent) return;
    if (!event.selection) { setDomain([0, last]); return; }
    const [a, b] = event.selection.map(v => Math.round(xc.invert(v)));
    if (b - a < 6) { setDomain([0, last]); select(brushRef.current).call(brush.move, null); return; }
    setDomain([a, b]);
  }), [width, xc]);
  useEffect(() => {
    select(brushRef.current).call(brush).call(brush.move, zoomed ? domain.map(xc) : null);
  }, [brush]);
  // Each step points the readout at the month its caption names.
  function zoomTo(range, focus) {
    setDomain(range);
    const full = range[0] === 0 && range[1] === last;
    select(brushRef.current).call(brush.move, full ? null : range.map(xc));
    if (focus !== undefined) seek(focus);
    else if (!full || position < range[0] || position > range[1]) seek(range[1]);
  }
  function inspect(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const i = Math.round(x.invert((event.clientX - box.left) / box.width * (right - left) + left));
    seek(Math.min(domain[1], Math.max(domain[0], i)));
  }

  // Scroll story: each card zooms the chart to its period.
  const cardRefs = useRef([]);
  const stickyRef = useRef(null);
  const step = useScrollStep(cardRefs, () => {
    const stacked = window.matchMedia("(max-width: 900px)").matches;
    const below = stickyRef.current?.getBoundingClientRect().bottom ?? 0;
    return stacked ? below + (window.innerHeight - below) * .7 : window.innerHeight * .62;
  }, card => { const box = card.firstChild.getBoundingClientRect(); return box.top + box.height / 2; });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    zoomTo(steps[step].range, steps[step].focus());
  }, [step]);

  const dot = Math.max(view.x1 - view.x0, 1) < 80 ? (narrow ? 2 : 3) : (narrow ? 1 : 1.8);
  return <article className="opt-feature">
    <header className="opt-lede opt-monthly-lede">
      <h2>Staying to work after graduation has more than tripled since 2005.</h2>
      <p>Each point is the number of international graduates allowed to work on <Term k="opt">OPT</Term> or <Term k="stem">STEM OPT</Term> that month. This series comes from ICE’s student records and ends in September 2022. Open Doors’ yearly count comes from a survey of colleges, so the two don’t match year to year: it counted {number(early.opt_students)} in {early.academic_year}, when this series shows {number(months[0].count)} in {months[0].long}. Its latest figure, a record {number(opt.at(-1).opt_students)}, is for {opt.at(-1).academic_year}, after this series ends. Switch to the academic-year view to see it.</p>
    </header>
    {switcher}
    <div className="scrolly opt-scrolly">
      <div className="scrolly-steps">
        {steps.map((s, i) => <div key={s.label} className={`scrolly-card ${step === i ? "active" : ""}`} ref={el => { cardRefs.current[i] = el; }}>
          <p><span>{i + 1} / {steps.length} · {s.label}</span>{s.text}</p>
        </div>)}
      </div>
      <div className="scrolly-sticky" ref={stickyRef}>
        <ChartMeta source="ICE SEVIS · OPT Observatory" href={source} period={`Monthly · ${months[0].label}–${months[last].label}`} unit="Students with active OPT or STEM OPT authorization" />
        <div className="opt-graphic" ref={ref}>
          <div className="opt-axis-note">Students with active authorization</div>
          <svg className="opt-stage" viewBox={`0 0 ${width} 270`} role="img" aria-label="Monthly F-1 students with post-completion or STEM OPT authorization, October 2005 through September 2022. Use the month slider or data table for exact counts.">
            <defs><clipPath id="opt-months-reveal"><rect x={left - 2} y="0" width={playing ? Math.max(0, Math.min(x(position), right) - left + 3) : right - left + 6} height="242"/></clipPath>
              <clipPath id="opt-months-plot"><rect x={left - 3} y="14" width={right - left + 6} height="228"/></clipPath></defs>
            {y.ticks(4).map(n => <g className="opt-grid" key={n}>
              <line x1={left} x2={right} y1={y(n)} y2={y(n)}/>
              <text x={left - 6} y={y(n) + 4} textAnchor="end">{n ? n / 1000 + "k" : "0"}</text>
            </g>)}
            {ticks.map((i, k) => <text key={k} x={x(i)} y="261" textAnchor={k === 0 ? "start" : k === ticks.length - 1 ? "end" : "middle"}>{months[i].label}</text>)}
            <g className="opt-blue" clipPath="url(#opt-months-plot)">
              <path className="opt-stroke" opacity=".23" d={path}/>
              <g clipPath="url(#opt-months-reveal)">
                <path className="opt-stroke" d={path}/>
                {months.map((m, i) => <circle key={m.key} fill="currentColor" cx={x(i)} cy={y(m.count)} r={dot}/>)}
              </g>
              <line className="opt-cursor" x1={x(position)} x2={x(position)} y1="12" y2="238"/>
              <circle className="opt-tip" cx={x(position)} cy={y(active.count)} r="5"/>
            </g>
            <rect className="opt-hit" x={left} width={right - left} y="10" height="230" fill="transparent"
              onClick={inspect} onPointerMove={e => { if (e.pointerType === "mouse" && (e.movementX || e.movementY)) inspect(e); }}/>
          </svg>
          <div className="opt-context">
            <div className="opt-context-head"><span>{zoomed ? <>Showing {months[Math.round(view.x0)].label} – {months[Math.round(view.x1)].label} · y-axis fitted to this window</> : "Drag across the strip to zoom into any period"}</span>
              {zoomed && <div className="opt-presets"><button type="button" onClick={() => zoomTo([0, last])}>Show all years</button></div>}
            </div>
            <svg viewBox={`0 0 ${width} 46`} className="opt-context-strip" aria-hidden="true">
              <path d={contextPath} className="opt-context-line"/>
              <line x1={xc(position)} x2={xc(position)} y1="2" y2="44" className="opt-context-cursor"/>
              <g ref={brushRef} className="opt-brush"/>
            </svg>
          </div>
        </div>
        <div className="opt-deck">
          <div className="opt-observation"><b>{active.label}</b><span className="opt-blue"><strong>{number(active.count)}</strong> authorized students</span></div>
          <div className="opt-transport"><button onClick={toggle}>{playing ? "Pause" : position === last ? "Replay" : "Play"}</button>
            <input type="range" aria-label="Month" aria-valuetext={active.label + ", " + number(active.count) + " authorized students"} min="0" max={last} value={position} onChange={e => seek(Number(e.target.value))}/>
          </div>
        </div>
      </div>
    </div>
    <div className="chart-bottom"><a href={source}>ICE SEVIS records · OPT Observatory ↗</a>
      <button onClick={() => setTable(!table)} aria-expanded={table} aria-controls="opt-monthly-values">{table ? "Hide data table −" : "View data table +"}</button>
    </div>
    {table && <div className="table-scroll" id="opt-monthly-values"><table><caption>Students with active post-completion or STEM OPT authorization</caption><thead><tr><th scope="col">Month</th><th scope="col">Students</th></tr></thead><tbody>{months.map(m => <tr key={m.key}><th scope="row">{m.label}</th><td>{number(m.count)}</td></tr>)}</tbody></table></div>}
  </article>;
}
