import { memo, useCallback, useEffect, useRef, useState } from "react";
import { extent, format, line, scaleLinear, scaleSqrt } from "d3";
import { playbackPosition } from "./playback";
import atlas from "./host-states.json";
import { ChartMeta, useChartWidth, useChartInView } from "../components/ChartPrimitives";
import { prefersReducedMotion, useScrollStep } from "../components/useScrollStep";
import { number, opt } from "../data";
import { setSelectedState, useSelectedState } from "./selection";
import NextQuestion from "../components/NextQuestion";
import "./StudentAtlas.css";

const { years, states } = atlas;
const last = years.length - 1;
const orderedStates = Object.entries(states).sort((a,b) => a[1].name.localeCompare(b[1].name));
const national = new Map(opt.map(row => [row.academic_year, row.total_international_students]));
const peak = Math.max(...years.flatMap(row => Object.values(row.counts)));
const radius = scaleSqrt([0, peak], [0, 21]);
const threshold = 25000;
const hostStateCounts = years.map(row =>
  Object.entries(row.counts).filter(([code, count]) => code !== "DC" && count >= threshold).length
);
const lowIndex = hostStateCounts.indexOf(Math.min(...hostStateCounts));
const census = "https://www.census.gov/geographies/mapping-files/2024/geo/carto-boundary-file.html";

// Scroll story: four stops through the decade, all read from the data.
const first = years[0].counts, latest = years[last].counts;
const change = Object.keys(first).map(code => ({ code, gain: latest[code] - first[code], ratio: latest[code] / first[code] }));
const gainers = [...change].sort((a, b) => b.gain - a.gain).slice(0, 3);
const shrinker = [...change].filter(d => first[d.code] >= 10000).sort((a, b) => a.ratio - b.ratio)[0];
const beforeLow = national.get(years[lowIndex - 1]?.year), atLow = national.get(years[lowIndex].year);
const storySteps = [
  { year: 0, label: years[0].year, text: <><b>{hostStateCounts[0]} states</b> hosted at least {number(threshold)} international students; {number(national.get(years[0].year))} studied in the U.S.</> },
  { year: lowIndex, label: years[lowIndex].year, text: <>The pandemic year. The national count fell {Math.round((1 - atLow / beforeLow) * 100)}% in one year, and only <b>{hostStateCounts[lowIndex]} states</b> stayed above {number(threshold)}.</> },
  { year: last, label: years[last].year, text: <>A record <b>{number(national.get(years[last].year))}</b>, and <b>{hostStateCounts[last]} states</b> above {number(threshold)}.</> },
  { year: last, label: "Since " + years[0].year, highlight: [...gainers.map(d => d.code), shrinker.code], text: <>Growth was uneven. {gainers.map((d, i) => <span key={d.code}>{i ? (i === gainers.length - 1 ? " and " : ", ") : ""}<b>{states[d.code].name}</b> +{number(d.gain)}</span>)}; <b>{states[shrinker.code].name}</b> fell from {number(first[shrinker.code])} to {number(latest[shrinker.code])}.</> },
];
const wide = () => window.matchMedia("(min-width: 901px) and (min-height: 620px)").matches;

const HostMap = memo(function HostMap({ current, selected, onSelect, highlight = [] }) {
  const [hovered, setHovered] = useState("");
  const places = Object.entries(current.counts).sort((a,b) => b[1] - a[1]);
  const hoverProps = code => ({ onMouseEnter: () => setHovered(code), onMouseLeave: () => setHovered(h => h === code ? "" : h) });
  return <svg className="host-map" viewBox="0 0 756 450" role="img" aria-label={`International students across all 50 states and Washington, D.C., in ${current.year}. Circle area represents reported international students. Use the state selector for exact counts.`}>
    {orderedStates.map(([code, state]) => <path key={code} d={state.path} fillRule="evenodd"
      className={`atlas-state ${code === selected ? "selected" : ""} ${code === hovered ? "hovered" : ""}`}
      onClick={() => onSelect(code)} {...hoverProps(code)}><title>{state.name} · {number(current.counts[code])} students</title></path>)}
    {places.map(([code,value]) => {
      const [cx,cy] = states[code].center;
      return <circle key={code} cx={cx} cy={cy} r={radius(value)}
        className={`atlas-bubble ${!selected && !highlight.length && value >= threshold ? "large-host" : ""} ${highlight.includes(code) ? "story-highlight" : ""} ${highlight.length && !highlight.includes(code) ? "story-muted" : ""} ${code === selected ? "selected" : ""} ${code === hovered ? "hovered" : ""}`}
        onClick={() => onSelect(code)} {...hoverProps(code)}><title>{states[code].name} · {number(value)} students</title></circle>;
    })}
    {highlight.filter(code => code !== selected).map(code => <StateLabel key={code} code={code} count={current.counts[code]} story/>)}
    {selected && <StateLabel code={selected} count={current.counts[selected]}/>}
    {hovered && <HoverTip code={hovered} count={current.counts[hovered]}/>}
    <g className="insets"><text x="17" y="439">AK</text><text x="142" y="439">HI</text></g>
  </svg>;
});

function StateLabel({ code, count, story = false }) {
  const [cx, cy] = states[code].center;
  const direction = cx < 600 ? 1 : -1;
  const offset = radius(count) + 12;
  const lx = cx + direction * offset;
  const ly = cy < 38 ? cy + offset : cy - offset;
  return <g className={`atlas-label ${story ? "story" : ""}`}>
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
  const values = selected ? years.map(row => row.counts[selected]) : hostStateCounts;
  let domain = [0, Math.max(...values)];
  if (selected) {
    const [lo, hi] = extent(values);
    const pad = Math.max((hi - lo) * 0.2, hi * 0.02);
    domain = [Math.max(0, lo - pad), hi + pad];
  }
  const y = scaleLinear(domain, [bottom,11]).nice(3);
  const index = Math.floor(position);
  const path = line().x((_, i) => x(i)).y(count => y(count))(values);
  const subject = selected ? `International students hosted in ${states[selected].name}` : "States hosting at least 25,000 international students";
  return <svg className="state-trend" ref={ref} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${subject} by academic year. ${years[index].year}: ${number(values[index])}.`}>
    <defs><clipPath id="atlas-history"><rect x={left-2} y="0" width={x(position)-left+2} height={height}/></clipPath></defs>
    {y.ticks(3).map(n => <g key={n} className="trend-grid">
      <line x1={left} x2={right} y1={y(n)} y2={y(n)}/><text x={left-5} y={y(n)+4} textAnchor="end">{selected ? format(".3~s")(n) : n}</text>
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
  const [position,setPosition] = useState(0);
  const stage = useRef(null);
  const visible = useChartInView(stage);
  const clock = useRef(0);
  const index = Math.floor(position);
  const [scrolly] = useState(wide);
  const [playing,setPlaying] = useState(() => !scrolly && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !document.hidden);
  const markers = useRef([]);
  const step = useScrollStep(markers, () => window.innerHeight * .6);
  const story = scrolly ? storySteps[step] : null;
  const selected = useSelectedState();
  const current = years[index];
  useEffect(() => {
    const stopWhenHidden = () => {if(document.hidden) setPlaying(false);};
    document.addEventListener("visibilitychange",stopWhenHidden);
    return () => document.removeEventListener("visibilitychange",stopWhenHidden);
  }, []);
  useEffect(() => {
    if (!playing || !visible) return;
    const startPosition = clock.current;
    const startTime = performance.now();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame;
    function advance(time) {
      const next = playbackPosition(startPosition, time - startTime, last);
      clock.current = next;
      setPosition(reducedMotion ? Math.floor(next) : next);
      if (next === last) setPlaying(false);
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible]);
  // Each scroll stop glides the map to its year.
  useEffect(() => {
    if (!scrolly) return;
    setPlaying(false);
    const target = storySteps[step].year, from = clock.current;
    if (prefersReducedMotion() || from === target) { clock.current = target; setPosition(target); return; }
    const start = performance.now(), duration = Math.min(1600, 260 * Math.abs(target - from));
    let frame;
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      clock.current = from + (target - from) * e;
      setPosition(clock.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step, scrolly]);
  function seek(yearIndex) {
    clock.current = yearIndex;
    setPosition(yearIndex);
  }
  function toggle() {
    if(!playing && index === last) seek(0);
    setPlaying(!playing);
  }
  const inspect = useCallback(code => {
    setSelectedState(code);
    setPlaying(false);
  }, []);
  return <section className="student-atlas" id="atlas" tabIndex={-1} aria-labelledby="atlas-title"><div className="atlas-wrap">
    <div className="chapter">WHERE THEY STUDY</div>
    <header className="atlas-head">
      <h2 id="atlas-title">Every state hosts international students, <em>and there are more than ever.</em></h2>
      {scrolly ? <p>A decade of enrollment, state by state. Scroll to move through it, or pick any state to follow its trend.</p> : <p>In {years[0].year}, <b>{hostStateCounts[0]} states</b> hosted at least {number(threshold)} international students each. That number fell to <b>{hostStateCounts[lowIndex]}</b> in {years[lowIndex].year}, during the pandemic, then rebounded: by {years[last].year}, <b>{hostStateCounts[last]} states</b> reached that mark.</p>}
    </header>
    <ChartMeta source="IIE Open Doors · state tables" href={atlas.sources[current.source].url} period={`Academic years ${years[0].year}–${years[last].year}`} unit="International students by host state" />
    <div className={scrolly ? "atlas-scrolly" : ""}>
    <div className="atlas-pin">
    <div className="atlas-stage" ref={stage}>
      <figure className="atlas-cartography"><figcaption>International students by host state</figcaption>
        <HostMap current={current} selected={selected} onSelect={inspect} highlight={story?.highlight}/>
        <div className="atlas-map-key"><span><i/> Circle area shows student count</span>{!selected && <span><i className="large-host-key"/> {number(threshold)} or more</span>}<span>50 states and Washington, D.C.</span></div>
      </figure>
      <aside className="atlas-inspector">
        {story && <div aria-live="polite"><div className="atlas-story" key={step}><span>{step + 1} / {storySteps.length} · {story.label}</span><p>{story.text}</p></div></div>}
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
          </> : <div className="focus-state"><span>States with {number(threshold)}+ students</span><b>{hostStateCounts[index]}</b></div>}
        </div>
        <StateTrend selected={selected} position={position}/>
      </aside>
    </div>
    <div className="atlas-player">
      <button className="atlas-play" onClick={toggle}><span aria-hidden="true">{playing?"Ⅱ":"▶"}</span>{playing ? "Pause" : index === last ? "Replay" : "Play"}</button>
      <div><label htmlFor="atlas-year">Academic year</label><input id="atlas-year" type="range" min="0" max={last} value={index}
        aria-valuetext={current.year} onChange={e => {setPlaying(false);seek(Number(e.target.value));}}/>
        <div className="atlas-ticks" aria-hidden="true">{years.map((row,i) => <span key={row.year} style={{left:(100*i/last)+"%"}}>{i%2===0?row.year:""}</span>)}</div>
      </div>
    </div>
    </div>
    {scrolly && <div className="atlas-markers" aria-hidden="true">{storySteps.map((s, i) => <div key={i} ref={el => { markers.current[i] = el; }}/>)}</div>}
    </div>
    <p className="atlas-sources">The national total includes U.S. territories that report to IIE. Totals include OPT participants. For 2020/21–2022/23, coverage also includes students enrolled online from abroad. Alaska and Hawaii appear as insets. <a href={atlas.sources[current.source].url+"#page="+(selected ? atlas.sources[current.source].statePages[selected] : Math.min(...Object.values(atlas.sources[current.source].statePages)))}>State source table ↗</a> · <a href={census}>Census boundaries ↗</a></p>
    <NextQuestion href="#fields" lead="International students are spread across every state, not only the coasts.">What do they study?</NextQuestion>
  </div></section>;
}
