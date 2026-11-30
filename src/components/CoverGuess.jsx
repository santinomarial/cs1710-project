import { useEffect, useRef, useState } from "react";
import { employerDistribution, number } from "../data";
import { setGuess, useGuesses } from "../guessStore";
import Term from "./Term";

// Predict, then reveal: readers who commit to a guess before seeing data remember it better
// (Kim, Reinecke & Hullman, CHI 2017). Two questions, the story's central gap.
export default function CoverGuess() {
  const { total, bins } = employerDistribution;
  const single = bins[0];
  const guesses = useGuesses();
  const questions = [
    { key: "groups", actual: single.employer_share_percent, start: 20,
      ask: <>In <Term k="fy">FY{total.fiscal_year}</Term>, <b>{number(total.population_employers)}</b> <Term k="employer">employers</Term> had at least one new H-1B petition approved. What share had <b>exactly one</b>?</>,
      answer: <><b>{number(single.employer_count)}</b> employers, {single.employer_share_percent.toFixed(1)}%, had exactly one. Most sponsors are small: one approved petition, not hundreds.</> },
    { key: "approvals", actual: single.approval_share_percent, start: 50,
      ask: <>Those one-petition employers: what share of all <Term k="initial">new approvals</Term> did they account for?</>,
      answer: <>Just {single.approval_share_percent.toFixed(1)}%. The other {(100 - single.approval_share_percent).toFixed(0)}% went to the {number(total.population_employers - single.employer_count)} employers that filed more than one.</> },
  ];
  const stage = guesses.groups == null ? 0 : guesses.approvals == null ? 1 : 2;
  // When a question is answered its button disappears, so move focus to what comes next.
  const panel = useRef(null);
  const previous = useRef(stage);
  useEffect(() => {
    if (previous.current === stage) return;
    previous.current = stage;
    panel.current?.querySelector(stage < 2 ? ".guess-q:not(.done) input" : ".guess-gap a")?.focus();
  }, [stage]);
  const announce = questions.filter(q => guesses[q.key] != null).map(q => {
    const g = guesses[q.key];
    return `${typeof g === "number" ? `You guessed ${g}%. ` : ""}Actual: ${q.actual.toFixed(1)}%.`;
  }).at(-1) ?? "";
  const skip = () => { questions.forEach(q => guesses[q.key] == null && setGuess(q.key, "skipped")); };
  return <section className="cover-guess" aria-label="Guess before you read" ref={panel}>
    <p className="sr-only" aria-live="polite">{announce}</p>
    <div className="guess-head"><span>Before you scroll</span><h2>Make a guess.</h2>
      <a href={total.source_url}>USCIS Employer Data Hub · FY{total.fiscal_year} ↗</a></div>
    <div className="guess-steps">
      {questions.map((q, i) => i <= stage && <Question key={q.key} q={q} guess={guesses[q.key]} />)}
      {stage === 2 && <p className="guess-gap">That gap is this story: H-1B sponsorship reaches a very large number of employers, while approvals concentrate in a smaller set of larger ones. <a href="#atlas">Start with the students ↓</a></p>}
    </div>
    {stage < 2 && <button type="button" className="guess-skip" onClick={skip}>Skip, just show me</button>}
  </section>;
}

function Question({ q, guess }) {
  const [value, setValue] = useState(q.start);
  const done = guess != null;
  const guessed = typeof guess === "number";
  const off = guessed ? Math.abs(guess - q.actual) : 0;
  return <div className={`guess-q ${done ? "done" : ""}`}>
    <p className="guess-ask">{q.ask}</p>
    {!done ? <div className="guess-input">
      <label><span className="guess-value">{value}%</span>
        <input type="range" min="0" max="100" step="1" value={value} aria-label="Your guess, in percent" aria-valuetext={`${value}%`} onChange={e => setValue(Number(e.target.value))} />
      </label>
      <button type="button" onClick={() => setGuess(q.key, value)}>Lock in {value}%</button>
    </div> : <div className="guess-reveal">
      <div className="guess-track" role="img" aria-label={`${guessed ? `Your guess ${guess}%. ` : ""}Actual ${q.actual.toFixed(1)}%.`}>
        <i className="guess-actual" style={{ "--w": `${q.actual}%` }} />
        {guessed && <b className="guess-mark" style={{ left: `${guess}%` }}><span>You: {guess}%</span></b>}
        <em style={{ left: `${q.actual}%` }}>{q.actual.toFixed(1)}%</em>
      </div>
      <p>{guessed && <span className="guess-verdict">{off <= 5 ? "Close." : guess < q.actual ? `${off.toFixed(0)} points too low.` : `${off.toFixed(0)} points too high.`} </span>}{q.answer}</p>
    </div>}
  </div>;
}
