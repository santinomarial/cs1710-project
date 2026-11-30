import { format, scaleLinear } from "d3";
import { fieldShares } from "./FieldsChart";
import { ChartMeta, useChartWidth } from "./ChartPrimitives";
import "./FieldsCompare.css";

const pct = format(".0%");

// Then vs. now: each field's share of international students, first and latest year.
// One glance shows the single change that matters; the full 27-year chart is one click away.
export default function FieldsCompare() {
  const [ref, width] = useChartWidth(760);
  const { rows, firstYear, latestYear, source } = fieldShares;
  const narrow = width < 560;
  // On narrow screens each label sits above its row so the dots get the full width.
  const m = { left: narrow ? 10 : 190, right: narrow ? 14 : 104, top: narrow ? 20 : 30, bottom: 26 };
  const rowH = narrow ? 44 : 34;
  const height = m.top + rows.length * rowH + m.bottom;
  const x = scaleLinear([0, Math.max(...rows.map(d => Math.max(d.first, d.latest))) * 1.05], [m.left, width - m.right]);
  return <figure className="fields-compare" ref={ref} aria-labelledby="fields-compare-title">
    <ChartMeta source="IIE Open Doors" href={source} period={`Academic years ${firstYear} and ${latestYear}`} unit="Share of all international students, by broad field" />
    <h3 id="fields-compare-title" className="fields-compare-title">Share of international students in 12 fields, {firstYear} <span aria-hidden="true">○</span> → {latestYear} <span aria-hidden="true">●</span></h3>
    <p className="fc-note">Undeclared, Intensive English and “Other” are left out. Both years count students on OPT under their field.</p>
    <svg viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={`Share of international students by field, ${firstYear} and ${latestYear}. ` + rows.map(d => `${d.label}: ${pct(d.first)} to ${pct(d.latest)}`).join("; ") + "."}>
      {x.ticks(narrow ? 3 : 5).map(t => <g key={t} className="fc-grid" aria-hidden="true"><line x1={x(t)} x2={x(t)} y1={m.top - 8} y2={height - m.bottom} /><text x={x(t)} y={height - 8} textAnchor="middle">{pct(t)}</text></g>)}
      {rows.map((d, i) => {
        const y = m.top + i * rowH + (narrow ? rowH - 12 : rowH / 2);
        const valueText = `${pct(d.first)} → ${pct(d.latest)}`;
        // Values sit in one right-aligned column (on phones, on the label line), so they never touch a dot.
        return <g key={d.field} className={`fc-row ${d.focus ? "focus" : ""}`}>
          <text className="fc-label" x={narrow ? m.left : m.left - 12} y={narrow ? y - 13 : y + 4} textAnchor={narrow ? "start" : "end"}>{d.label}</text>
          <line className="fc-link" x1={x(d.first)} x2={x(d.latest)} y1={y} y2={y} />
          <circle className="fc-first" cx={x(d.first)} cy={y} r={d.focus ? 6 : 5} />
          <circle className="fc-latest" cx={x(d.latest)} cy={y} r={d.focus ? 7 : 5.5} />
          <text className="fc-value" x={width - 4} y={narrow ? y - 13 : y + 4} textAnchor="end">{valueText}</text>
        </g>;
      })}
    </svg>
  </figure>;
}
