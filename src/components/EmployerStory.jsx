import { useState } from "react";
import { number, overlap } from "../data";
import EmployerStagePlot from "./EmployerStagePlot";
import { ChartMeta } from "./ChartPrimitives";
import "./EmployerStory.css";

const measures = {
  opt: { key: "total_opt_or_stem_opt_participants", title: "OPT", period: "Calendar 2024", unit: "OPT / STEM OPT participants" },
  h1b: { key: "h1b_initial_approvals", title: "H-1B", period: "FY2025", unit: "initial petition approvals" },
};
const records = overlap.filter(d => Object.values(measures).every(m => d[m.key] != null));
const rank = (d, key) => 1 + records.filter(other => other[key] > d[key]).length;
const rows = records.map(d => ({
  ...d, optRank: rank(d, measures.opt.key), h1bRank: rank(d, measures.h1b.key),
})).sort((a, b) => a.employer_name.localeCompare(b.employer_name));
const shortlist = rows.filter(d => d.optRank <= 5 || d.h1bRank <= 5);
const first = rows.find(d => d.optRank === 1);
const ranks = { opt: "optRank", h1b: "h1bRank" };

const pair = [first, rows.find(d => d.h1bRank === 1)];
const views = [
  ["pair", "Two employers"],
  ["network", "All " + rows.length + " names"],
  ["list", "Ranked list"],
];

export default function EmployerStory() {
  const [view, setView] = useState("pair");
  const [mode, setMode] = useState("opt");
  const [selected, setSelected] = useState(first);
  const [all, setAll] = useState(false);
  const [aligned, setAligned] = useState(false);
  const measure = measures[mode];
  const visible = all ? rows : shortlist.includes(selected) ? shortlist : [...shortlist, selected];
  const ordered = [...visible].sort((a, b) => a[ranks[mode]] - b[ranks[mode]] || a.employer_name.localeCompare(b.employer_name));
  const max = ordered[0][measure.key];
  function changeView(next) {
    setView(next);
    if (next === "pair" && !pair.includes(selected)) setSelected(first);
    setAligned(false);
  }
  function findEmployer(id) {
    const row = rows.find(d => d.uscis_employer_group_id === id);
    setSelected(row);
    if (view === "pair" && !pair.includes(row)) setView("network");
  }
  return <section className="rank-room" id="employer-story" tabIndex={-1} aria-label="Employer rankings">
    <div className="crossing-stage">
      <header className="crossing-intro">
        <div>
        <div className="chapter">EMPLOYER RANKINGS</div>
        <h2 id="rank-title">Among the {rows.length} employers on both lists, a university leads for OPT <em>and an IT firm for <span className="nobr">H-1B</span>.</em></h2>
        </div>
        <p>Among the {rows.length} employers found on both lists, <b>Arizona State University</b> has the most students on OPT, while <b>Infosys</b>, an India-based IT services company, has the most new H-1B approvals.</p>
        <details className="rank-why"><summary>Why aren’t Amazon, Google or the University of California here? <span>+</span></summary>
          <p>ICE lists them by short names, while USCIS files them under several legal names such as “Google LLC,” so a strict name match isn’t possible. For scale, Infosys ranks 30th among all H-1B sponsors; the largest, Amazon.com Services LLC, had 3,009 new approvals.</p>
        </details>
      </header>
      <ChartMeta source="ICE / SEVIS and USCIS" href={selected.uscis_source_url} period="Calendar 2024 (OPT) · FY2025 (H-1B)" unit="Rank among the 47 matched employers" />
      <div className="crossing-tools" role="group" aria-label="Explore employer rankings">
        {views.map(([key,label]) => <button key={key} aria-pressed={view === key} onClick={() => changeView(key)}>{label}</button>)}
      </div>
      {view !== "list" && <EmployerStagePlot rows={rows} pair={pair} selected={selected} onSelect={setSelected} expanded={view === "network"} aligned={aligned}/>}
      {view === "list" && (
      <div className="rank-sheet">
        <div className="sheet-head"><h2>The employer charts</h2><span>{rows.length} matched names</span></div>
        <div className="sheet-switch" role="group" aria-label="Rank employers by measure">
          {Object.entries(measures).map(([key, m]) => <button key={key} aria-pressed={key === mode} onClick={() => setMode(key)}><b>{m.title}</b><span>{m.period}</span></button>)}
        </div>
        <div className="sheet-key"><span>Rank / Employer</span><span>{measure.unit}</span></div>
        <ol className="scoreboard" data-expanded={all} aria-label={`Employers ranked by ${measure.unit}, ${measure.period}`} style={{"--entries": ordered.length}}>
          {ordered.map((d, index) => <li key={d.uscis_employer_group_id} style={{"--position": index}} value={d[ranks[mode]]}>
            <button aria-pressed={selected === d} onClick={() => setSelected(d)}>
              <span className="score-rank">{String(d[ranks[mode]]).padStart(2, "0")}</span>
              <span className="score-name">{d.employer_name}<i aria-hidden="true" style={{width: (100 * d[measure.key] / max) + "%"}}/></span>
              <strong>{number(d[measure.key])}</strong>
            </button>
          </li>)}
        </ol>
        <div className="sheet-foot"><span>{all ? "All matched names" : "Top five on either list"}{!all && !shortlist.includes(selected) ? " + selected employer" : ""} · Ties share a rank</span>
          <button aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show shortlist −" : `Show all ${rows.length} +`}</button></div>
      </div>)}
      <div className="record-rail">
        <div><label htmlFor="rank-name">Follow an employer</label>
          <select id="rank-name" value={selected.uscis_employer_group_id} onChange={e => findEmployer(e.target.value)}>
            {rows.map(d => <option key={d.uscis_employer_group_id} value={d.uscis_employer_group_id}>{d.employer_name}</option>)}
          </select>
        </div>
        <p aria-live="polite"><b>{number(selected[measures.opt.key])}</b> OPT / STEM OPT participants <span>·</span> <b>{number(selected[measures.h1b.key])}</b> new H-1B approvals</p>
        <a href={`#compare-${selected.uscis_employer_group_id}`}>View source record ↗</a>
      </div>
      {view === "network" && <label className="align-control"><input type="checkbox" checked={aligned} onChange={e => setAligned(e.target.checked)}/> Align both ends by OPT rank</label>}
    </div>
    <div className="rank-notes">
      <p className="rank-caveat">ICE counts students on OPT; USCIS counts approved petitions. <a href={selected.source_url}>ICE, calendar 2024</a> · <a href={selected.uscis_source_url}>USCIS, FY2025</a></p>
    </div>
  </section>;
}
