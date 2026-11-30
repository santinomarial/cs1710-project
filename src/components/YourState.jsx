import atlas from "../atlas/host-states.json";
import { sponsorFacts } from "../atlas/SponsorMap";
import { setSelectedState, useSelectedState } from "../atlas/selection";
import { number } from "../data";
import "./YourState.css";

const first = atlas.years[0], latest = atlas.years.at(-1);
const names = Object.fromEntries(Object.entries(atlas.states).map(([code, s]) => [code, s.name]));
const ordered = Object.keys(names).sort((a, b) => names[a].localeCompare(names[b]));
const sponsors = new Map(sponsorFacts.rows.map(d => [d.state, d]));
const value = {
  students: code => latest.counts[code],
  groups: code => sponsors.get(code).employer_groups,
  approvals: code => sponsors.get(code).initial_approvals,
};
const rankOf = key => {
  const sorted = [...ordered].sort((a, b) => value[key](b) - value[key](a));
  return Object.fromEntries(sorted.map((code, i) => [code, i + 1]));
};
const ranks = { students: rankOf("students"), groups: rankOf("groups"), approvals: rankOf("approvals") };
// Log position within each measure's own range, so the spread between states is visible.
const position = Object.fromEntries(Object.keys(value).map(key => {
  const logs = ordered.map(c => Math.log10(value[key](c)));
  const lo = Math.min(...logs), hi = Math.max(...logs);
  return [key, code => (Math.log10(value[key](code)) - lo) / (hi - lo) * 100];
}));
const rows = [
  ["students", `International students, ${latest.year}`, "IIE Open Doors"],
  ["groups", "Employers with a new H-1B approval, FY2025", "USCIS"],
  ["approvals", "New H-1B approvals, FY2025", "USCIS"],
];
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

// The closing question turned toward the reader: what does this look like where you live?
export default function YourState() {
  // Until the reader picks a state, show Michigan, home of the Ford plant in the story,
  // so the strips are never an empty row of grey ticks.
  const chosen = useSelectedState();
  const code = chosen && names[chosen] ? chosen : "MI";
  const isDefault = code !== chosen;
  const has = true;
  const change = has ? (latest.counts[code] - first.counts[code]) / first.counts[code] : 0;
  return <section className="your-state" aria-labelledby="your-state-title">
    <div className="your-state-head">
      <h3 id="your-state-title">What does this look like <em>where you live?</em></h3>
      <label className="control-label">Your state
        <select value={chosen} onChange={e => setSelectedState(e.target.value)}>
          <option value="">Choose a state</option>
          {ordered.map(c => <option key={c} value={c}>{names[c]}</option>)}
        </select>
      </label>
    </div>
    <p className="your-state-lede" aria-live="polite">{has
      ? <>{isDefault && <span className="your-state-default">Showing Michigan, home of the Ford plant in this story, until you pick a state. </span>}In <b>{names[code]}</b>, <b>{number(value.students(code))}</b> international students studied in {latest.year}, {change >= 0 ? "up" : "down"} {Math.abs(change * 100).toFixed(0)}% since {first.year}. <b>{number(value.groups(code))}</b> employers there had <b>{number(value.approvals(code))}</b> new H-1B approvals in FY2025. A change to OPT or H-1B rules would reach both.</>
      : <>Pick a state. A state chosen on either map earlier is already selected here.</>}</p>
    <div className="your-state-strips">
      {rows.map(([key, label, source]) => {
        const rank = has ? ranks[key][code] : null;
        return <div className="rank-strip" key={key}>
          <div className="rank-strip-label"><span>{label}</span><small>{source}</small></div>
          <div className="rank-strip-track" role="img" aria-label={has ? `${names[code]} ranks ${ordinal(rank)} of 51 for ${label.toLowerCase()}.` : `${label}: 51 states and D.C. on a log scale from fewest to most.`}>
            {ordered.map(c => <i key={c} title={`${names[c]}: ${number(value[key](c))}`}
              className={c === code ? "on" : ""} style={{ left: `${position[key](c)}%` }}
              onClick={() => setSelectedState(c)} />)}
            {has && <b style={{ left: `${position[key](code)}%` }} className={position[key](code) > 70 ? "flip" : ""}>{ordinal(rank)} of 51<span> · {number(value[key](code))}</span></b>}
          </div>
        </div>;
      })}
      <div className="rank-strip axis"><span /><p className="rank-strip-axis"><span>Fewest</span><span>50 states and D.C. · log scale</span><span>Most</span></p></div>
    </div>
    <p className="policy-limit">Students and petitions are separate counts from different sources. Petitions are counted by the employer’s state, not the worksite.</p>
  </section>;
}
