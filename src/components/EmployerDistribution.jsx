import { useState } from "react";
import { employerDistribution, number } from "../data";
import { percentage, shareShiftLayout } from "../distribution";
import { ChartMeta, useChartWidth } from "./ChartPrimitives";
import "./EmployerDistribution.css";

export default function EmployerDistribution() {
  const { total, bins } = employerDistribution;
  const [selected, setSelected] = useState(1);
  const [showTable, setShowTable] = useState(false);
  const [chartRef, width] = useChartWidth(640);
  const [hovered, setHovered] = useState(null);
  const preview = bins.find(row => row.bin_order === hovered);
  const active = preview ?? bins.find(row => row.bin_order === selected);
  const narrow = width < 560;
  const H = 470;
  const colW = narrow ? 30 : 54;
  const xL = narrow ? 64 : Math.min(260, width * .26);
  const xR = narrow ? width - 118 - colW : width - Math.max(xL, 200) - colW;
  const layout = shareShiftLayout(bins, 40, H - 12);
  return (
    <figure className="distribution-panel" aria-labelledby="distribution-heading">
      <div className="distribution-heading"><h3 id="distribution-heading">The same split in exact numbers, for every sponsor size</h3></div>
      <ChartMeta source="USCIS Employer Data Hub" href={total.source_url} period="FY2025 · Oct 2024–Sep 2025" unit="Approved initial petitions, not applications filed or unique workers" />
      <p className="distribution-instruction" id="distribution-instruction">
        <b>How to read it:</b> sponsors are grouped by how many petitions they had approved (1, 2–5, 6–10 and so on). The left column shows each size group’s share of the {number(total.population_employers)} employers; the right column, its share of the {number(total.population_initial_approvals)} approvals. A ribbon joins the two. Hover a band to preview; click or press Enter to pin it.
      </p>
      <div className="distribution-plot" ref={chartRef}>
      <svg viewBox={`0 0 ${width} ${H}`} className="distribution-chart share-shift" role="group"
        aria-labelledby="distribution-svg-title" aria-describedby="distribution-instruction distribution-limits">
        <title id="distribution-svg-title">FY2025 initial H-1B approvals: each employer-size bin's share of employer groups compared with its share of approvals</title>
        <text x={xL + colW / 2} y="22" textAnchor="middle" className="shift-head">{narrow ? "Groups" : "Employer groups"}</text>
        <text x={xR + colW / 2} y="22" textAnchor="middle" className="shift-head">{narrow ? "Approvals" : "Initial approvals"}</text>
        {layout.map(({ bin, left, right, leftLabel, rightLabel }) => {
          const on = selected === bin.bin_order || hovered === bin.bin_order;
          const mid = (xL + colW + xR) / 2;
          const ribbon = `M${xL + colW},${left[0]} C${mid},${left[0]} ${mid},${right[0]} ${xR},${right[0]} L${xR},${right[1]} C${mid},${right[1]} ${mid},${left[1]} ${xL + colW},${left[1]} Z`;
          return <g key={bin.bin_order} className={`distribution-mark shift-band ${on ? "active" : ""} ${selected === bin.bin_order ? "pinned" : ""}`}
            role="button" tabIndex="0" aria-pressed={selected === bin.bin_order}
            aria-label={`${bin.bin_label} initial approvals per group: ${percentage(bin.employer_share_percent)} of employer groups, ${percentage(bin.approval_share_percent)} of initial approvals.`}
            aria-controls="distribution-detail" onPointerEnter={() => setHovered(bin.bin_order)} onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(bin.bin_order)} onBlur={() => setHovered(null)} onClick={() => { setSelected(bin.bin_order); setHovered(null); }}
            onKeyDown={event => {
              if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(bin.bin_order); setHovered(null); }
            }}>
            <path d={ribbon} className="shift-ribbon"/>
            <rect x={xL} y={left[0]} width={colW} height={Math.max(left[1] - left[0], .8)} className="shift-segment"/>
            <rect x={xR} y={right[0]} width={colW} height={Math.max(right[1] - right[0], .8)} className="shift-segment"/>
            <line x1={xL - 4} x2={xL - 14} y1={(left[0] + left[1]) / 2} y2={leftLabel} className="shift-leader"/>
            <text x={xL - 18} y={leftLabel + 4} textAnchor="end" className="shift-label">
              {!narrow && <tspan className="shift-bin">{bin.bin_label === "1" ? "1 approval" : `${bin.bin_label} approvals`}</tspan>}
              <tspan className="shift-value" dx={narrow ? 0 : 8}>{percentage(bin.employer_share_percent)}</tspan>
            </text>
            <line x1={xR + colW + 4} x2={xR + colW + 14} y1={(right[0] + right[1]) / 2} y2={rightLabel} className="shift-leader"/>
            <text x={xR + colW + 18} y={rightLabel + 4} className="shift-label">
              <tspan className="shift-value">{percentage(bin.approval_share_percent)}</tspan>
              <tspan className="shift-bin" dx="6">{narrow ? bin.bin_label : `to groups with ${bin.bin_label}`}</tspan>
            </text>
          </g>;
        })}
      </svg>
      </div>
      <div className="distribution-detail" id="distribution-detail" role="status" aria-live="polite" aria-atomic="true">
        <strong>{preview ? "Preview" : "Pinned"}: employer groups with {active.bin_label} initial approval{active.bin_label === "1" ? "" : "s"}</strong>
        <p>{number(active.employer_count)} groups ({percentage(active.employer_share_percent)} of {number(total.population_employers)})
          account for {number(active.initial_approvals)} approvals ({percentage(active.approval_share_percent)} of {number(total.population_initial_approvals)}).</p>
        <span>Counts new H-1B jobs only: a first hire or an added second job. Renewals and job changes are left out. These are approved petitions, not unique workers.</span>
      </div>
      <figcaption id="distribution-limits" className="distribution-limits">Population: named employer groups with positive initial approvals. Excludes {number(total.excluded_unnamed_initial_approvals)} approvals in {number(total.excluded_unnamed_records)} unnamed records; these remain in the downloads.</figcaption>
      <details className="distribution-methods"><summary>Counting rules & national totals</summary>
        <p>Groups combine identical reported names and tax suffixes across locations. Name variants remain separate; partial tax IDs cannot establish unique legal employers. Each group appears in exactly one bin. Groups with zero initial approvals are excluded. Percentages use exact counts, rounded for display.</p>
        <p>The full export, including unnamed employers, totals {number(total.population_initial_approvals + total.excluded_unnamed_initial_approvals)} initial approvals. This is the industry chart’s denominator. NFAP reports 114,806; the two-approval difference remains unresolved.</p>
      </details>
      <div className="distribution-footer">
        <a href={total.source_url}>Source: USCIS Employer Data Hub · FY2025 ↗</a>
        <button onClick={() => setShowTable(!showTable)} aria-expanded={showTable} aria-controls="distribution-values">
          {showTable ? "Hide" : "View"} data table {showTable ? "−" : "+"}
        </button>
      </div>
      {showTable && <div id="distribution-values" className="table-scroll"><table>
        <caption>Named employer groups with positive initial approvals · mutually exclusive bins</caption>
        <thead><tr><th scope="col">Initial approvals per group</th><th scope="col">Groups</th><th scope="col">Group share</th><th scope="col">Approvals</th><th scope="col">Approval share</th></tr></thead>
        <tbody>{bins.map(row => <tr key={row.bin_order}><th scope="row">{row.bin_label}</th><td>{number(row.employer_count)}</td><td>{percentage(row.employer_share_percent)}</td><td>{number(row.initial_approvals)}</td><td>{percentage(row.approval_share_percent)}</td></tr>)}</tbody>
      </table></div>}

    </figure>
  );
}
