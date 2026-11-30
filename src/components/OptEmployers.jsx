import { useState } from "react";
import { max, min, scaleLinear, scaleLog } from "d3";
import { downloads, matchAudit, optEmployers, overlap, number } from "../data";
import { ChartMeta, useChartWidth } from "./ChartPrimitives";
import { employerType, employerTypes } from "../employerTypes";
import "./OptEmployers.css";

const combined = row => row.total_opt_or_stem_opt_participants;
// Why an ICE name has no H-1B match, in plain words (from the matching audit), so readers
// meet the explanation where the question arises rather than in Part 3.
const audit = new Map(matchAudit.map(d => [d.ice_employer_name, d]));
const noMatchReason = name => {
  const a = audit.get(name);
  if (!a) return "We could not match this name to a USCIS employer.";
  if (a.match_status === "unresolved_name_variants") return `ICE lists it only as “${name},” which resembles ${a.prefix_candidate_count} differently named USCIS employers, so we could not tell which one it is. It may well sponsor H-1B workers under those names.`;
  if (a.match_status.startsWith("ambiguous")) return "Its name matches more than one USCIS employer, so we did not pick one. It may well sponsor H-1B workers.";
  if (a.match_status === "source_name_truncated") return "ICE’s list cuts this name off, so we could not match it.";
  return "No USCIS employer has a similar name. It may sponsor H-1B workers under a different legal name.";
};
const formatCount = count => count === null ? "Not reported" : number(count);
const year = optEmployers[0].calendar_year;
// Start on Arizona State University, the university the story follows, which also has a matched H-1B record.
const initialRow = optEmployers.find(row => row.employer_name === "Arizona State University") ?? optEmployers[0];
const csv = downloads.find(file => file.name === "opt_employers.csv");

export const typeSummary = Object.fromEntries(Object.keys(employerTypes).map(type => {
  const rows = optEmployers.filter(row => employerType(row.employer_name) === type);
  return [type, { employers: rows.length, participants: rows.reduce((sum, row) => sum + (combined(row) ?? 0), 0) }];
}));
const allParticipants = optEmployers.reduce((sum, row) => sum + (combined(row) ?? 0), 0);

function EmployerProfile({ selected, onSelect }) {
  const [chart, width] = useChartWidth();
  const [hover, setHover] = useState(null);
  const bottom = 214;
  const marks = optEmployers.filter(row => combined(row) !== null);
  const x = scaleLinear().domain([1, optEmployers.length]).range([52, width - 15]);
  const y = scaleLog().domain([min(marks, combined) * .85, max(marks, combined) * 1.15]).range([bottom, 13]);
  const orders = width < 360 ? [1, 100, optEmployers.length] : [1, 50, 100, 150, optEmployers.length];
  const ticks = [100, 300, 1000, 3000, 10000].filter(t => t >= y.domain()[0] && t <= y.domain()[1]);
  const shown = hover ?? selected;

  return <figure className="ice-profile" ref={chart}>
    <figcaption>OPT or STEM OPT participants by employer (log scale)</figcaption>
    <div className="ice-type-key">{Object.entries(employerTypes).map(([type, label]) =>
      <span key={type}><i className={`ice-type-${type}`} aria-hidden="true"/>{label} <b>{typeSummary[type].employers}</b></span>)}</div>
    <svg viewBox={`0 0 ${width} 262`} role="img" aria-labelledby="ice-profile-title ice-profile-desc" onPointerLeave={() => setHover(null)}>
      <title id="ice-profile-title">Participation across ICE’s published top {optEmployers.length}, calendar {year}</title>
      <desc id="ice-profile-desc">{`${typeSummary.university.employers} of the ${optEmployers.length} employers are universities, with ${Math.round(100 * typeSummary.university.participants / allParticipants)}% of combined participants.`}{selected
        ? ` Highlighted: ${selected.employer_name}, source position ${selected.source_order}, ${formatCount(combined(selected))} combined participants.` : ""}</desc>
      {ticks.map(tick => <g key={tick}>
        <line className="ice-profile-rule" x1={x(1)} x2={x(optEmployers.length)} y1={y(tick)} y2={y(tick)} />
        <text x={x(1) - 6} y={y(tick) + 4} textAnchor="end">{number(tick)}</text>
      </g>)}
      {marks.map(row => <circle key={row.source_order} className={`ice-profile-dot ice-type-${employerType(row.employer_name)}`}
        cx={x(+row.source_order)} cy={y(combined(row))} r={width < 425 ? 2.4 : 3.4}
        onPointerEnter={() => setHover(row)} onClick={() => onSelect(row.employer_name)}><title>{row.employer_name}: {formatCount(combined(row))}</title></circle>)}
      {shown && combined(shown) !== null && <g className="ice-profile-focus">
        <line className="ice-profile-guide" x1={x(+shown.source_order)} x2={x(+shown.source_order)} y1={y(combined(shown))} y2={bottom} />
        <circle className="ice-profile-active" cx={x(+shown.source_order)} cy={y(combined(shown))} r="6" />
        <text className="ice-profile-name" x={x(+shown.source_order) + (+shown.source_order < 120 ? 10 : -10)} y={y(combined(shown)) - 9}
          textAnchor={+shown.source_order < 120 ? "start" : "end"}>{shown.employer_name} · {formatCount(combined(shown))}</text>
      </g>}
      {orders.map(order => <text key={order} x={x(order)} y={bottom + 19} textAnchor="middle">{order}</text>)}
      <text x={(x(1) + x(optEmployers.length)) / 2} y="256" textAnchor="middle">Position in the published list</text>
    </svg>
    <p className="ice-type-note">Universities: <b>{typeSummary.university.employers}</b> of {optEmployers.length} names and <b>{Math.round(100 * typeSummary.university.participants / allParticipants)}%</b> of combined participants. Types come from the employer name (“University”, “College”, “Institute of Technology”, “Hospital”), not from ICE.</p>
  </figure>;
}

export default function OptEmployers() {
  const [query, setQuery] = useState(initialRow.employer_name);
  const [tableQuery, setTableQuery] = useState("");
  const term = query.trim().toLowerCase();
  const candidates = optEmployers.filter(row => row.employer_name.toLowerCase().includes(term));
  const exact = candidates.find(row => row.employer_name.toLowerCase() === term);
  const selected = exact ?? (candidates.length === 1 ? candidates[0] : null);
  const accepted = selected && overlap.find(row =>
    row.source_file === selected.source_file && row.source_page === selected.source_page &&
    row.source_table_row === selected.source_table_row && row.employer_name === selected.employer_name
  );
  const tableRows = optEmployers.filter(row => row.employer_name.toLowerCase().includes(tableQuery.trim().toLowerCase()));

  return <div className="ice-employer-finder">
    <ChartMeta source="ICE / SEVIS" href={optEmployers[0].source_url} period={`Calendar ${year} · Jan–Dec`} unit="OPT / STEM OPT participation" />
    <div className="ice-finder-layout">
      <div className="ice-finder-controls">
        <label htmlFor="ice-employer-search">Find an employer</label>
        <input id="ice-employer-search" type="search" list="ice-employer-names" autoComplete="off"
          value={query} onChange={event => setQuery(event.target.value)} onFocus={event => event.target.select()}
          placeholder="Type a name, such as Google" />
        <datalist id="ice-employer-names">{optEmployers.map(row =>
          <option key={row.source_order} value={row.employer_name} />)}</datalist>
        <div className="ice-finder-result" aria-live="polite" aria-atomic="true">
          {selected ? <>
            <h3>{selected.employer_name}</h3>
            <p className="ice-finder-position">Position {selected.source_order} of {optEmployers.length}</p>
            <p className="ice-finder-count"><strong>{formatCount(combined(selected))}</strong> combined participants</p>
            <p className="ice-finder-breakdown">OPT {formatCount(selected.opt_participants)} · STEM OPT {formatCount(selected.stem_opt_participants)}{selected.opt_participants != null && selected.stem_opt_participants != null && selected.opt_participants + selected.stem_opt_participants > (combined(selected) ?? 0) ? <span className="ice-breakdown-note"> · ICE notes a student can be counted in both programs, so these add to more than the total.</span> : null}</p>
            {selected.name_note && <p className="ice-finder-note">{selected.name_note}</p>}
            <a className="ice-source-row" href={`${selected.source_url}#page=${selected.source_page}`}>
              ICE page {selected.source_page}, row {selected.source_table_row} ↗
            </a>
            {accepted ? <p className="ice-match-note"><a href={`#compare-${accepted.uscis_employer_group_id}`}>Compare this name with its FY2025 H-1B record →</a></p>
              : <p className="ice-match-note"><b>Not matched to an H-1B record.</b> {noMatchReason(selected.employer_name)}</p>}
          </> : <>
            <p>{candidates.length ? `${candidates.length} names in the list. Choose one or keep typing.`
              : "No matching name in ICE’s published top 200. Other employers also hosted OPT participants."}</p>
            {!!candidates.length && <div className="ice-suggestions">{candidates.slice(0, 4).map(row =>
              <button key={row.source_order} type="button" onClick={() => setQuery(row.employer_name)}>{row.employer_name}</button>)}</div>}
          </>}
        </div>
      </div>
      <EmployerProfile selected={selected} onSelect={setQuery} />
    </div>
    <p className="ice-counting-note">ICE reports the combined count separately. A student can appear in both the OPT and STEM OPT columns, so adding them would double-count some participants. The list covers {optEmployers.length} employers and does not deduplicate students across employers.</p>
    <details className="viz-data">
      <summary>Explore all {optEmployers.length} source employers <span>+</span></summary>
      <label className="control-label">Search the ICE employer table
        <input type="search" value={tableQuery} onChange={event => setTableQuery(event.target.value)} placeholder="Employer name" />
      </label>
      <p className="small" role="status">{tableRows.length} source records. Blank source cells display as “Not reported”.</p>
      <div className="table-scroll"><table>
        <caption>ICE employer records in source order · calendar {year}</caption>
        <thead><tr><th>Position</th><th>Employer as reported</th><th>Combined</th><th>OPT</th><th>STEM OPT</th><th>PDF page</th></tr></thead>
        <tbody>{tableRows.map(row => <tr key={row.source_order}>
          <td>{row.source_order}</td><th scope="row">{row.employer_name}{row.name_note && <small className="source-cell-note">{row.name_note}</small>}</th>
          <td>{formatCount(combined(row))}</td><td>{formatCount(row.opt_participants)}</td><td>{formatCount(row.stem_opt_participants)}</td>
          <td><a href={`${row.source_url}#page=${row.source_page}`}>{row.source_page}</a></td>
        </tr>)}</tbody>
      </table></div>
      {csv && <a className="ice-source-row" href={csv.url} download={csv.name}>Download all {optEmployers.length} employer rows (CSV) ↓</a>}
    </details>
  </div>;
}

// The top 200 as 200 squares in ICE's rank order, coloured by kind, so the universities'
// spread through the list shows at a glance.
export function OptTypeGrid() {
  const [hover, setHover] = useState(null);
  return <figure className="ice-grid">
    <ChartMeta source="ICE SEVIS by the Numbers" href={optEmployers[0].source_url} period={`Calendar ${year}`} unit="Employers, 1 square each, in rank order" />
    <div className="ice-grid-cells" role="img" onPointerLeave={() => setHover(null)} aria-label={`ICE's top ${optEmployers.length} OPT employers in rank order: ${typeSummary.university.employers} universities, ${typeSummary.hospital.employers} hospitals and ${typeSummary.other.employers} companies and other organizations.`}>
      {optEmployers.map(row => <i key={row.source_order} className={`ice-type-${employerType(row.employer_name)} ${hover === row ? "on" : ""}`} onPointerEnter={() => setHover(row)} />)}
    </div>
    <p className="ice-grid-read" aria-hidden="true">{hover ? <><b>#{hover.source_order} {hover.employer_name}</b> · {formatCount(combined(hover))} on OPT or STEM OPT</> : "Hover or tap a square to see the employer."}</p>
    <figcaption className="ice-type-key">
      {Object.entries(employerTypes).map(([type, label]) => <span key={type}><i className={`ice-type-${type}`} aria-hidden="true"/>{label} <b>{typeSummary[type].employers}</b></span>)}
      <span>Read left to right, top to bottom: #1 to #{optEmployers.length}</span>
    </figcaption>
  </figure>;
}
