import { useEffect, useRef, useState } from "react";
import { easeCubicInOut, linkHorizontal, scaleLinear } from "d3";
import { number } from "../data";
import { dodge } from "../distribution";
import { useChartWidth } from "./ChartPrimitives";
import "./EmployerStagePlot.css";

const link = linkHorizontal().x(p => p[0]).y(p => p[1]);
const sides = [
  { rank: "optRank", count: "total_opt_or_stem_opt_participants", unit: "participants" },
  { rank: "h1bRank", count: "h1b_initial_approvals", unit: "approvals" },
];

// Keep the same employers in sight as the scale opens up or the right axis changes.
function usePlotPosition(maxRank, alignment) {
  const [position, setPosition] = useState({maxRank, alignment});
  const current = useRef(position);
  useEffect(() => {
    const from = current.current;
    function move(t) {
      current.current = {
        maxRank: from.maxRank + t * (maxRank - from.maxRank),
        alignment: from.alignment + t * (alignment - from.alignment),
      };
      setPosition(current.current);
    }
    if (from.maxRank === maxRank && from.alignment === alignment) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      move(1);
      return;
    }
    let frame;
    const start = performance.now();
    function tick(time) {
      const t = Math.min(1, (time - start) / 500);
      move(easeCubicInOut(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [maxRank, alignment]);
  return position;
}

export default function EmployerStagePlot({ rows, pair, expanded, aligned, selected, onSelect }) {
  const [ref, width] = useChartWidth(950);
  const [hover, setHover] = useState(null);
  const compact = width < 540;
  const height = compact ? 224 : 296;
  const rail = compact ? Math.min(84, width * .24) : Math.min(192, width * .22);
  const points = expanded ? rows : pair;
  const focus = points.includes(hover) ? hover : selected;
  const accents = expanded ? [focus] : pair;
  const domainMax = expanded ? rows.length : Math.max(...pair.flatMap(d => [d.optRank, d.h1bRank]));
  const position = usePlotPosition(domainMax, aligned ? 1 : 0);
  const y = scaleLinear([1, position.maxRank], [28, height - 28]);
  const end = (d, side) => {
    const rightRank = d.h1bRank + (d.optRank - d.h1bRank) * position.alignment;
    return [side ? width - rail : rail, y(side ? rightRank : d.optRank)];
  };
  const line = d => link({source: end(d, 0), target: end(d, 1)});
  const tone = d => d === pair[0] ? "campus" : d === pair[1] ? "firm" : "other";
  const ticks = expanded ? [1,10,20,30,40,domainMax] : [1,5,10,domainMax];
  const name = d => d === pair[0] ? "Arizona State" : d === pair[1] ? "Infosys" : d.employer_name;
  // Keep each side's labels apart when two ranks sit close together (e.g. #1 and #5).
  const labelGap = compact ? 72 : 94;
  const labelTops = [0, 1].map(side => {
    const order = [...accents].sort((a, b) => end(a, side)[1] - end(b, side)[1]);
    const tops = dodge(order.map(d => end(d, side)[1]), labelGap, labelGap / 2, height - labelGap / 2);
    return new Map(order.map((d, i) => [d, tops[i]]));
  });
  const labelTop = (d, side) => labelTops[side].get(d) ?? end(d, side)[1];
  return <figure className="crossing-figure" ref={ref} onPointerLeave={() => setHover(null)}>
    <figcaption>
      <div><span>ICE · Calendar 2024</span><strong>OPT / STEM OPT participation</strong></div>
      <div><span>{aligned ? "ICE · Calendar 2024" : "USCIS · Fiscal year 2025"}</span><strong>{aligned ? "OPT / STEM OPT participation" : "H-1B new approvals"}</strong></div>
    </figcaption>
    <div className="crossing-field" style={{height}}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Employer ranks among ${rows.length} matched names. ${accents.map(d => d.employer_name + ': ' + d.optRank + ' on the left, ' + (aligned ? d.optRank : d.h1bRank) + ' on the right').join('. ')}.`}>
        {ticks.map(t => <line key={t} className="crossing-rule" x1={rail} x2={width-rail} y1={y(t)} y2={y(t)}/>)}
        {expanded && rows.map(d => <path key={d.uscis_employer_group_id} className="crossing-background" d={line(d)}/>)}
        {(expanded && !pair.includes(focus) ? [...pair, focus] : pair).map(d => <g key={d.uscis_employer_group_id} className={`crossing-route ${tone(d)}`}>
          <path className="route-border" d={line(d)}/>
          <path className="route-ribbon" d={line(d)}/>
          {d === pair[1] && <path className="route-seam" d={line(d)}/>}
          {[0,1].map(side => {const [x, cy] = end(d, side);return <circle key={side} cx={x} cy={cy} r={compact ? 4 : 6}/>;})}
        </g>)}
        {points.map(d => <path key={d.uscis_employer_group_id} d={line(d)} className="crossing-hit"
          onPointerEnter={e => {if(e.pointerType === "mouse") setHover(d);}} onClick={() => onSelect(d)}/>)}
      </svg>
      {accents.flatMap(d => sides.map((side, index) => {
        const metric = index && aligned ? sides[0] : side;
        return <button key={d.uscis_employer_group_id + index} className={`route-end ${tone(d)} ${index ? "right" : "left"}`}
          style={{top:labelTop(d,index),width:rail - (compact ? 8 : 16)}} onClick={() => onSelect(d)}
          aria-label={`${d.employer_name}, rank ${d[metric.rank]}, ${number(d[metric.count])} ${metric.unit}`}>
          <span>#{d[metric.rank]}</span><b>{name(d)}</b><small>{number(d[metric.count])} <span className="endpoint-unit">{metric.unit}</span></small>
        </button>;
      }))}
    </div>
    <div className="crossing-scale"><span>{expanded ? "Hover to trace · Click to select" : "Rank 1 is highest · Ties share a rank"}</span><span>Ranks 1–{domainMax} of {rows.length}</span></div>
  </figure>;
}
