import { memo, useCallback, useState } from "react";
import { format, line, scaleLinear, scaleSqrt } from "d3";
import { useClearOnScroll } from "../components/useClearOnScroll";
import atlas from "./host-states.json";
import { ChartMeta, useChartWidth } from "../components/ChartPrimitives";
import { number, opt } from "../data";
import { setSelectedState, useSelectedState } from "./selection";
import "./StudentAtlas.css";

const { years, states } = atlas;
const last = years.length - 1;
const orderedStates = Object.entries(states).sort((a,b) => a[1].name.localeCompare(b[1].name));
const optRow = opt.at(-1), optPrev = opt.at(-2);
const national = new Map(opt.map(row => [row.academic_year, row.total_international_students]));
const peak = Math.max(...years.flatMap(row => Object.values(row.counts)));
const radius = scaleSqrt([0, peak], [0, 21]);
const threshold = 25000;
const census = "https://www.census.gov/geographies/mapping-files/2024/geo/carto-boundary-file.html";


const HostMap = memo(function HostMap({ current, selected, onSelect }) {
  const [hovered, setHovered] = useState("");
  useClearOnScroll(useCallback(() => setHovered(""), []));
  const places = Object.entries(current.counts).sort((a,b) => b[1] - a[1]);
  const hoverProps = code => ({ onMouseEnter: () => setHovered(code), onMouseLeave: () => setHovered(h => h === code ? "" : h) });
  return <svg className="host-map" viewBox="0 0 756 450" role="img" aria-label={`International students across all 50 states and Washington, D.C., in ${current.year}. Circle area represents reported international students. Use the state selector for exact counts.`}>
    {orderedStates.map(([code, state]) => <path key={code} d={state.path} fillRule="evenodd"
      className={`atlas-state ${code === selected ? "selected" : ""} ${code === hovered ? "hovered" : ""}`}
      onClick={() => onSelect(code)} {...hoverProps(code)}><title>{state.name} · {number(current.counts[code])} students</title></path>)}
    {places.map(([code,value]) => {
      const [cx,cy] = states[code].center;
      return <circle key={code} cx={cx} cy={cy} r={radius(value)}
        className={`atlas-bubble ${!selected && value >= threshold ? "large-host" : ""} ${code === selected ? "selected" : ""} ${code === hovered ? "hovered" : ""}`}
        onClick={() => onSelect(code)} {...hoverProps(code)}><title>{states[code].name} · {number(value)} students</title></circle>;
    })}
    {selected && <StateLabel code={selected} count={current.counts[selected]}/>}
    {hovered && <HoverTip code={hovered} count={current.counts[hovered]}/>}
    <g className="insets"><text x="17" y="439">AK</text><text x="142" y="439">HI</text></g>
  </svg>;
});

function StateLabel({ code, count }) {
  const [cx, cy] = states[code].center;
  const direction = cx < 600 ? 1 : -1;
  const offset = radius(count) + 12;
  const lx = cx + direction * offset;
  const ly = cy < 38 ? cy + offset : cy - offset;
  return <g className="atlas-label">
    <line x1={cx} y1={cy} x2={lx} y2={ly}/><circle cx={cx} cy={cy} r="2.8"/>
    <text x={lx + direction * 3} y={ly + 3} textAnchor={direction > 0 ? "start" : "end"}>{code}</text>
  </g>;
}

function HoverTip({ code, count }) {
  const [cx, cy] = states[code].center;
  const name = states[code].name;
  const value = number(count) + " students";
  const width = Math.max(name.length * 8.2, value.length * 6.9) + 20;
  const height = 42;
  const r = radius(count);
  const x = Math.min(756 - width - 2, Math.max(2, cx - width / 2));
  const above = cy - r - height - 8 > 0;
  const y = above ? cy - r - height - 8 : cy + r + 8;
  return <g className="atlas-tip" transform={`translate(${x},${y})`} aria-hidden="true">
    <rect width={width} height={height} rx="3"/>
    <text x="10" y="17" className="tip-name">{name}</text>
    <text x="10" y="34" className="tip-value">{value}</text>
  </g>;
}

function StateTrend({ selected, position }) {
  const [ref, width] = useChartWidth(340);
  const height = width < 225 ? 104 : 169;
  const left = width < 225 ? 32 : 40;
  const right = width - 9;
  const bottom = height - 25;
  const x = scaleLinear([0,last], [left,right]);
  // Overview: the national total by year; with a state chosen, that state's count.
  const values = selected ? years.map(row => row.counts[selected]) : years.map(row => national.get(row.year));
  // A zero baseline, so the 2020/21 dip shows at its true size.
  const domain = [0, Math.max(...values) * 1.08];
  const y = scaleLinear(domain, [bottom,11]).nice(3);
  const index = Math.floor(position);
  const path = line().x((_, i) => x(i)).y(count => y(count))(values);
  const subject = selected ? `International students hosted in ${states[selected].name}` : "International students nationwide";
  return <svg className="state-trend" ref={ref} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${subject} by academic year. ${years[index].year}: ${number(values[index])}.`}>
    <defs><clipPath id="atlas-history"><rect x={left-2} y="0" width={x(position)-left+2} height={height}/></clipPath></defs>
    {y.ticks(3).map(n => <g key={n} className="trend-grid">
      <line x1={left} x2={right} y1={y(n)} y2={y(n)}/><text x={left-5} y={y(n)+4} textAnchor="end">{format(".3~s")(n)}</text>
    </g>)}
    <line className="year-cursor" x1={x(position)} x2={x(position)} y1="9" y2={bottom}/>
    <g className="focus-state">
      <path className="trend-future" d={path}/>
      <path className="trend-history" clipPath="url(#atlas-history)" d={path}/>
      {values.map((count,i) => <circle key={years[i].year} cx={x(i)} cy={y(count)} r={i === index ? 4.8 : 1.6} opacity={i <= index ? 1 : .42}/>)}
    </g>
    <g className="trend-years"><text x={left} y={height-4}>{years[0].year}</text><text x={right} y={height-4} textAnchor="end">{years[last].year}</text></g>
  </svg>;
}

export default function StudentAtlas() {
  // Opens on the latest year, the record the headline names; the slider steps back through the decade.
  const [index, setIndex] = useState(last);
  const position = index;
  const selected = useSelectedState();
  const current = years[index];
  const inspect = useCallback(code => setSelectedState(code), []);
  return <section className="student-atlas" id="atlas" tabIndex={-1} aria-labelledby="atlas-title"><div className="atlas-wrap">
    <div className="chapter">WHERE THEY STUDY</div>
    <header className="atlas-head">
      <h2 id="atlas-title">Every state hosts international students, <em>and the national total is a record.</em></h2>
      <p>International students study in all 50 states and D.C. Their number fell {format(".0%")(1 - national.get("2020/21") / national.get("2019/20"))} in 2020/21, during the pandemic, then climbed to a record in {years[last].year}. That record comes from graduates working on OPT: enrolled students were flat that year, while the number on OPT rose {format(".0%")(optRow.opt_students / optPrev.opt_students - 1)}. Part 2 compares these states with the employers that sponsor H-1Bs. Drag the year slider to step back through the decade, or pick a state to follow its trend.</p>
    </header>
    <ChartMeta source="IIE Open Doors · state tables" href={atlas.sources[current.source].url} period={`Academic years ${years[0].year}–${years[last].year}`} unit="International students by host state" />
    <div className="atlas-stage">
      <figure className="atlas-cartography"><figcaption>International students by host state</figcaption>
        <HostMap current={current} selected={selected} onSelect={inspect}/>
        <div className="atlas-map-key"><span><i/> Circle area shows student count</span>{!selected && <span><i className="large-host-key"/> {number(threshold)} or more</span>}<span>50 states and Washington, D.C.</span></div>
      </figure>
      <aside className="atlas-inspector">
        <p className="atlas-period">Academic year</p><div className="atlas-year">{current.year}</div>
        <p className="atlas-national">{number(national.get(current.year))} international students nationwide</p>
        <label htmlFor="atlas-state">Explore a location</label>
        <select id="atlas-state" value={selected} onChange={e => inspect(e.target.value)}>
          <option value="">U.S. overview</option>
          {orderedStates.map(([code,s]) => <option key={code} value={code}>{s.name}</option>)}
        </select>
        <div className="atlas-readout">
          {selected ? <>
            <div className="focus-state"><span>Students in {states[selected].name}</span><b>{number(current.counts[selected])}</b></div>
            <div><span>Share of U.S. total</span><b>{format(".2%")(current.counts[selected] / national.get(current.year))}</b></div>
          </> : <div className="focus-state"><span>Change since {years[0].year}</span><b>{format("+.0%")(national.get(current.year) / national.get(years[0].year) - 1)}</b></div>}
        </div>
        <StateTrend selected={selected} position={position}/>
      </aside>
    </div>
    <div className="atlas-player">
      <div><label htmlFor="atlas-year">Academic year</label><input id="atlas-year" type="range" min="0" max={last} value={index}
        aria-valuetext={current.year} onChange={e => setIndex(Number(e.target.value))}/>
        <div className="atlas-ticks" aria-hidden="true">{years.map((row,i) => <span key={row.year} style={{left:(100*i/last)+"%"}}>{i%2===0?row.year:""}</span>)}</div>
      </div>
    </div>
    <p className="atlas-sources">The national total includes U.S. territories that report to IIE. Open Doors counts students working on OPT within its international student totals. For 2020/21–2022/23, coverage also includes students enrolled online from abroad. Alaska and Hawaii appear as insets. <a href={atlas.sources[current.source].url+"#page="+(selected ? atlas.sources[current.source].statePages[selected] : Math.min(...Object.values(atlas.sources[current.source].statePages)))}>State source table ↗</a> · <a href={census}>Census boundaries ↗</a></p>
  </div></section>;
}
