import { useState } from "react";
import { max, scaleBand, scaleLinear } from "d3";
import { wages as data, wageReport as report, number } from "../data";
import { dolMedian, gap, signedPercent, usd, wageRows } from "../wages";
import { ChartMeta, EvidenceRow, Tooltip, useChartWidth } from "./ChartPrimitives";

const STATUS_TEXT = {
  top_coded: "BLS median top-coded (≥ $239,200)",
  unavailable: "BLS median not published",
  no_detailed_bls_estimate: "No detailed BLS estimate",
};
const EXCLUSION_LABELS = {
  not_h1b: "Other visa classes (E-3, H-1B1)", not_certified: "Not certified (withdrawn, denied, certified-withdrawn)",
  part_time: "Part-time positions", non_annual_unit: "Hourly, weekly or monthly wages", wage_range: "Offered wage given as a range",
  invalid_wage: "Missing or invalid wage", invalid_soc: "Missing or invalid SOC code",
};

function Diamond({ cx, cy, r }) {
  return <path className="wage-bls" d={`M${cx},${cy - r}L${cx + r},${cy}L${cx},${cy + r}L${cx - r},${cy}Z`} />;
}

export default function WageChart() {
  const [includeRanges, setIncludeRanges] = useState(false);
  const [sort, setSort] = useState("cases");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("15-1252");
  const [hovered, setHovered] = useState(null);
  const [ref, width] = useChartWidth();
  const rows = wageRows(data, { query, sort, includeRanges });
  const active = data.find(d => d.soc_code === (hovered ?? selected));
  const mobile = width < 580;
  const left = mobile ? 12 : 250;
  const domainMax = max(data, d => Math.max(d.dol_p75_offered_annual, d.dol_median_with_range_floor, d.bls_median_annual ?? 0));
  const x = scaleLinear().domain([0, domainMax]).nice().range([left, width - 24]);
  const rowHeight = mobile ? 58 : 36;
  const plotBottom = 30 + rows.length * rowHeight;
  const y = scaleBand().domain(rows.map(d => d.soc_code)).range([30, plotBottom]);
  const published = data.filter(d => d.bls_median_annual !== null);
  const above = published.filter(d => gap(d, includeRanges).usd > 0).length;
  const select = code => { setSelected(code); setHovered(null); };
  const reset = () => { setQuery(""); setHovered(null); };
  const activeGap = active && gap(active, includeRanges);
  const sampleLabel = includeRanges ? "single-value + ranged offers (lower bound)" : "single-value offers";

  return <figure className="interactive-figure" aria-labelledby="wage-title">
    <ChartMeta source="DOL OFLC LCA disclosure · BLS OEWS" href={data[0].dol_source_url} period="DOL FY2025 determinations · BLS May 2025" unit="Annual USD, nominal; national" />
    <div className="stat-ribbon">
      <div><strong>{number(report.shown_cases)}</strong><span>certified H-1B filings in {data.length} occupations</span></div>
      <div><strong>{above} of {published.length}</strong><span>occupations where the offered median exceeds BLS</span></div>
      <div><strong>{report.shown_share_of_eligible_percent}%</strong><span>of all eligible filings covered</span></div>
    </div>
    <div className="viz-controls">
      <div className="segmented" role="group" aria-label="DOL sample rule">
        <button aria-pressed={!includeRanges} onClick={() => setIncludeRanges(false)}>Single-value offers</button>
        <button aria-pressed={includeRanges} onClick={() => setIncludeRanges(true)}>+ Ranges at lower bound</button>
      </div>
      <label className="control-label">Sort by<select value={sort} onChange={e => setSort(e.target.value)}><option value="cases">Most filings</option><option value="gap">Largest gap (%)</option><option value="alpha">Occupation A–Z</option></select></label>
      <label className="control-label search-control">Find an occupation<input type="search" placeholder="Title or SOC code" value={query} onChange={e => { setQuery(e.target.value); setHovered(null); }} /></label>
    </div>
    <div className="viz-split">
      <div className="plot-card" ref={ref}>
        <div className="plot-heading"><h3 id="wage-title">Offered median vs. occupational median</h3><span>{rows.length} of {data.length} occupations</span></div>
        <div className="wage-key" aria-hidden="true">
          <span><svg width="14" height="14"><circle className="wage-dol" cx="7" cy="7" r="5.5" /></svg>DOL offered median ({sampleLabel})</span>
          <span><svg width="14" height="14"><Diamond cx={7} cy={7} r={6} /></svg>BLS median, all U.S. workers</span>
          {!includeRanges && <span><svg width="22" height="10"><rect className="wage-iqr" x="0" y="2" width="22" height="6" rx="3" /></svg>Middle 50% of offers</span>}
        </div>
        <p className="interaction-hint">Hover or focus to preview. Click or Enter to pin an occupation.</p>
        {rows.length ? <svg className="wage-chart evidence-chart" viewBox={`0 0 ${width} ${plotBottom + 62}`} role="group" aria-label={`Paired dot chart: DOL offered median and BLS median annual wage by occupation (${sampleLabel})`}>
          {x.ticks(mobile ? 3 : 5).map(t => <g key={t} aria-hidden="true"><line className="viz-grid" x1={x(t)} x2={x(t)} y1="24" y2={plotBottom} /><text x={x(t)} y={plotBottom + 22} textAnchor="middle">{t ? `$${t / 1000}k` : "$0"}</text></g>)}
          {rows.map(d => {
            const top = y(d.soc_code);
            const cy = top + (mobile ? 38 : rowHeight / 2);
            const dol = x(dolMedian(d, includeRanges));
            const bls = d.bls_median_annual === null ? null : x(d.bls_median_annual);
            const g = gap(d, includeRanges);
            return <g key={d.soc_code} role="button" tabIndex="0" aria-pressed={selected === d.soc_code} aria-controls="wage-detail"
              aria-label={`${d.occupation}, SOC ${d.soc_code}: DOL offered median ${usd(dolMedian(d, includeRanges))}; ${bls === null ? STATUS_TEXT[d.bls_status] : `BLS median ${usd(d.bls_median_annual)}, difference ${signedPercent(g.percent)}`}; ${number(d.dol_eligible_cases)} filings`}
              className={`wage-row ${selected === d.soc_code ? "selected" : ""}`}
              onPointerEnter={() => setHovered(d.soc_code)} onPointerLeave={() => setHovered(null)} onFocus={() => setHovered(d.soc_code)} onBlur={() => setHovered(null)}
              onClick={() => select(d.soc_code)} onKeyDown={e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); select(d.soc_code); } if (e.key === "Escape") { setSelected(null); setHovered(null); } }}>
              <rect className="industry-hit" x="2" y={top} width={width - 4} height={rowHeight} rx="4" />
              <text className="industry-label" x="12" y={mobile ? top + 16 : cy + 4}>{d.occupation}</text>
              {!includeRanges && <rect className="wage-iqr" x={x(d.dol_p25_offered_annual)} y={cy - 3} width={x(d.dol_p75_offered_annual) - x(d.dol_p25_offered_annual)} height="6" rx="3" />}
              {bls !== null && <line className="wage-connector" x1={Math.min(dol, bls)} x2={Math.max(dol, bls)} y1={cy} y2={cy} />}
              {bls !== null && <Diamond cx={bls} cy={cy} r={6.5} />}
              <circle className="wage-dol" cx={dol} cy={cy} r="5.5" />
              {bls === null && <text className="wage-status" x={dol + 12} y={cy + 4}>{STATUS_TEXT[d.bls_status]}</text>}
            </g>;
          })}
          <text x={(left + width - 24) / 2} y={plotBottom + 50} textAnchor="middle" className="axis-caption">Median annual wage (USD)</text>
        </svg> : <div className="empty-state"><h4>No occupation matches “{query}”</h4><button onClick={reset}>Reset occupation search</button></div>}
        {hovered !== null && active && <Tooltip><strong>{active.occupation}</strong><span>Offered {usd(dolMedian(active, includeRanges))} · BLS {active.bls_median_annual === null ? STATUS_TEXT[active.bls_status] : usd(active.bls_median_annual)}{activeGap ? ` · ${signedPercent(activeGap.percent)}` : ""}</span><span>SOC {active.soc_code} · {number(includeRanges ? active.dol_cases_with_range_floor : active.dol_eligible_cases)} filings · {sampleLabel}</span></Tooltip>}
      </div>
      <aside className="detail-card" id="wage-detail" aria-live="polite" aria-atomic="true">
        <span className="eyebrow accent">{hovered !== null ? "Preview occupation" : "Selected occupation"}{active ? ` / SOC ${active.soc_code}` : ""}</span>
        {active ? <><h3>{active.occupation}</h3>
          <div className="detail-total">{activeGap ? signedPercent(activeGap.percent) : "—"}</div>
          <p className="accent">{activeGap ? `${activeGap.usd >= 0 ? "Above" : "Below"} the BLS median by ${usd(Math.abs(activeGap.usd))}` : STATUS_TEXT[active.bls_status]}</p>
          <div className="detail-values">
            <EvidenceRow label="DOL offered median, single-value">{usd(active.dol_median_offered_annual)}</EvidenceRow>
            <EvidenceRow label="Middle 50% of single-value offers">{usd(active.dol_p25_offered_annual)}–{usd(active.dol_p75_offered_annual)}</EvidenceRow>
            <EvidenceRow label="Filings, single-value">{number(active.dol_eligible_cases)}</EvidenceRow>
            <EvidenceRow label="With ranges at lower bound">{usd(active.dol_median_with_range_floor)} · {number(active.dol_cases_with_range_floor)} filings</EvidenceRow>
            <EvidenceRow label="BLS May 2025 median">{active.bls_median_annual === null ? STATUS_TEXT[active.bls_status] : usd(active.bls_median_annual)}</EvidenceRow>
            {active.bls_employment !== null && <EvidenceRow label="BLS employment, all workers">{number(active.bls_employment)}</EvidenceRow>}
          </div>
          <p className="small">Offered wages are what employers attest they will pay, not observed earnings. BLS covers every U.S. worker in the occupation, at all experience levels and locations.</p>
          <button className="quiet-button" onClick={() => { setSelected(null); setHovered(null); }}>Clear occupation selection</button></> : <p>Select an occupation to see both medians, the spread of offers and sample sizes.</p>}
        <a className="card-source" href={data[0].bls_source_url}>BLS OEWS May 2025 ↗</a>
      </aside>
    </div>
    <figcaption className="context-band">
      <p><b>A gap is not a premium or a shortfall.</b> H-1B filings cluster in high-cost metros, large employers and advanced degrees. BLS medians span the whole national workforce. The comparison describes; it does not explain.</p>
      <p><b>Check the range rule.</b> {number(report.waterfall.wage_range)} certified filings stated a wage range. Switch to “+ Ranges” to add them at their lower bound — the minimum the employer commits to — never a guessed midpoint.</p>
    </figcaption>
    <details className="section-methods"><summary>How the DOL sample was built</summary>
      <p>{number(report.unique_cases)} unique FY2025 LCA cases (determinations October 2024–September 2025). Each case counts once, equally weighted; requested-worker counts are not used as weights. Occupations appear when they have at least {number(report.min_cases)} eligible filings, a threshold fixed before comparing wages.</p>
      <div className="table-scroll"><table><caption>Exclusions, applied in order</caption><thead><tr><th>Rule</th><th>Cases removed</th></tr></thead><tbody>
        {Object.entries(EXCLUSION_LABELS).map(([key, label]) => <tr key={key}><th scope="row">{label}</th><td>{number(report.waterfall[key])}</td></tr>)}
        <tr><th scope="row"><b>Eligible single-value filings</b></th><td><b>{number(report.waterfall.eligible)}</b></td></tr>
      </tbody></table></div>
      <p className="small">SOC codes match exactly on the six-digit SOC 2018 code. Hourly and other non-annual wages are excluded rather than annualized with an assumed number of hours.</p>
    </details>
    <details className="viz-data"><summary>Source values <span>{data.length} rows +</span></summary><div className="table-scroll"><table><caption>DOL FY2025 offered medians and BLS May 2025 medians, national</caption><thead><tr><th>Occupation / SOC</th><th>Filings</th><th>DOL median</th><th>With ranges</th><th>BLS median</th><th>Gap</th></tr></thead><tbody>
      {[...data].sort((a, b) => b.dol_eligible_cases - a.dol_eligible_cases).map(d => <tr key={d.soc_code}><th scope="row">{d.occupation} ({d.soc_code})</th><td>{number(d.dol_eligible_cases)}</td><td>{usd(d.dol_median_offered_annual)}</td><td>{usd(d.dol_median_with_range_floor)}</td><td>{d.bls_median_annual === null ? STATUS_TEXT[d.bls_status] : usd(d.bls_median_annual)}</td><td>{d.difference_percent === null ? "—" : signedPercent(d.difference_percent)}</td></tr>)}
    </tbody></table></div></details>
  </figure>;
}
