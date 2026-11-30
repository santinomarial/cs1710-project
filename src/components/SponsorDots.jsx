import { useEffect, useMemo, useRef, useState } from "react";
import { employerDistribution, largeSponsors, number } from "../data";
import { dotCounts, gridFor, particles } from "../dotField";
import { ChartMeta, useChartWidth } from "./ChartPrimitives";
import { useScrollStep } from "./useScrollStep";
import Term from "./Term";
import { useGuesses } from "../guessStore";
import "./SponsorDots.css";

const PINK = "#ff5f73";
const BASE = "#6f9fe8";
const GOLD = "#f4c55c";
// Size groups with more than 100 approvals per sponsor.
const largeBins = employerDistribution.bins.map((d, i) => d.lower_bound > 100 ? i : -1).filter(i => i >= 0);
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Every named employer group as one dot; then the same field counted in approvals.
export default function SponsorDots() {
  const { bins } = employerDistribution;
  const single = bins[0];
  const counts = useMemo(() => dotCounts(bins, 4), [bins]);
  const guesses = useGuesses();
  const byBin = useMemo(() => { const list = particles(counts); return counts.employers.map((_, b) => list.filter(p => p.bin === b)); }, [counts]);
  const totalE = counts.employers.reduce((a, b) => a + b, 0);
  const [boxRef, width] = useChartWidth(900);
  const canvasRef = useRef(null);
  const cardRefs = useRef([]);
  const stickyRef = useRef(null);
  // A card counts once its centre rises past 62% of the screen; on narrow screens the graphic
  // is pinned on top, so the line sits in the space below it.
  const step = useScrollStep(cardRefs, () => {
    const stacked = window.matchMedia("(max-width: 900px)").matches;
    const below = stickyRef.current?.getBoundingClientRect().bottom ?? 0;
    return stacked ? below + (window.innerHeight - below) * .7 : window.innerHeight * .62;
  }, card => { const box = card.firstChild.getBoundingClientRect(); return box.top + box.height / 2; });

  const state = useRef({ view: 0, pink: 0, gold: 0 });
  const targetHeight = width < 560 ? Math.max(150, Math.min(230, window.innerHeight * .3)) : 320;
  const grid = useMemo(() => gridFor(Math.max(totalE, counts.approvals.reduce((a, b) => a + b, 0)), width, targetHeight), [totalE, counts, width, targetHeight]);

  const steps = [
    { label: "One approval", text: <>Here are all <b>{number(single.population_employers)}</b> <Term k="employer">employers</Term> with a new H-1B petition approved in FY{single.fiscal_year}, one dot each. <b className="pink">{single.employer_share_percent.toFixed(1)}%</b> of them had exactly one approval{typeof guesses.groups === "number" ? ` (you guessed ${guesses.groups}%)` : ""}.</> },
    { label: "Count approvals", text: <>Now each dot is <b>{counts.perDot} approvals</b> instead. Those same one-approval employers hold just <b className="pink">{single.approval_share_percent.toFixed(1)}%</b> of the {number(single.population_initial_approvals)} approvals{typeof guesses.approvals === "number" ? ` (you guessed ${guesses.approvals}%)` : ""}.</> },
    { label: "The other end", text: <>At the other end, just <b className="gold">{largeSponsors.count}</b> sponsors, {largeSponsors.employerShare.toFixed(1)}% of employers, had more than 100 approvals each. Together they hold <b className="gold">{largeSponsors.approvalShare.toFixed(1)}%</b> of all approvals. Rochester General Hospital, with 121, is one of them.</> },
  ];

  // Draw the field for a given mix between views (0 employers, 1 approvals) and pink strength.
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const height = grid.height;
    if (canvas.width !== Math.round(width * ratio)) { canvas.width = Math.round(width * ratio); }
    if (canvas.height !== Math.round(height * ratio)) { canvas.height = Math.round(height * ratio); }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const { view, pink, gold } = state.current;
    const size = grid.size;
    for (let bin = 0; bin < counts.employers.length; bin++) {
      const color = bin === 0 ? mix(BASE, PINK, pink) : largeBins.includes(bin) ? mix(BASE, GOLD, gold) : BASE;
      ctx.fillStyle = color;
      // Switching units fades one field out, then the other in, so no half-made frame shows.
      const showA = view > .5;
      ctx.globalAlpha = showA ? 2 * view - 1 : 1 - 2 * view;
      if (ctx.globalAlpha < .02) continue;
      for (const p of byBin[bin]) {
        if (showA ? !p.inA : !p.inE) continue;
        const [x, y] = grid.at(showA ? p.iA : p.iE);
        ctx.fillRect(x, y, size, size);
      }
    }
    ctx.globalAlpha = 1;
  };

  // Animate toward the chosen step.
  useEffect(() => {
    const target = { view: step >= 1 ? 1 : 0, pink: step <= 1 ? 1 : .35, gold: step === 2 ? 1 : 0 };
    if (reduced()) { state.current = target; draw(); return; }
    const from = { ...state.current };
    const start = performance.now(), duration = 700;
    let frame;
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      state.current = Object.fromEntries(Object.keys(target).map(k => [k, (from[k] ?? 0) + (target[k] - (from[k] ?? 0)) * e]));
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step, width, grid]);

  // The bracket follows the field: it changes when the dots swap (mid-fade), not when the card does.
  const [shown, setShown] = useState(step);
  useEffect(() => {
    if (reduced()) { setShown(step); return; }
    const timer = setTimeout(() => setShown(step), 360);
    return () => clearTimeout(timer);
  }, [step]);
  const pinkCount = shown >= 1 ? counts.approvals[0] : counts.employers[0];
  const pinkWidth = Math.ceil(pinkCount / grid.rows) * grid.pitch;
  const goldStart = counts.approvals.slice(0, largeBins[0]).reduce((a, b) => a + b, 0);
  const goldEnd = counts.approvals.reduce((a, b) => a + b, 0);
  const goldLeft = Math.floor(goldStart / grid.rows) * grid.pitch;
  const goldWidth = Math.ceil(goldEnd / grid.rows) * grid.pitch - goldLeft;
  const other = shown === 2;
  const share = other ? largeSponsors.approvalShare : shown === 1 ? single.approval_share_percent : single.employer_share_percent;

  return <figure className="sponsor-dots">
    <ChartMeta source="USCIS Employer Data Hub" href={single.source_url} period="FY2025 · Oct 2024–Sep 2025" unit={`Employers (1 per dot), then approved new petitions (${counts.perDot} per dot)`} />
    <div className="dots-steps">
      {steps.map((s, i) => <div key={s.label} className={`dots-card ${step === i ? "active" : ""}`} data-step={i} ref={el => { cardRefs.current[i] = el; }}>
        <p><span>{i + 1} / {steps.length}</span>{s.text}</p>
      </div>)}
    </div>
    <div className="dots-sticky" ref={stickyRef}>
      <div className="dots-stage" ref={boxRef}>
        <div aria-hidden="true" className={`dots-bracket on ${other ? "gold" : ""}`} style={other ? { left: goldLeft, width: Math.max(goldWidth, 40) } : { left: 0, width: Math.max(pinkWidth, 40) }}>
          <b>{share.toFixed(1)}%</b><span>{shown >= 1 ? "of approvals" : "of employers"}{other ? ` · ${largeSponsors.count} sponsors` : ""}</span>
        </div>
        <canvas ref={canvasRef} style={{ width, height: grid.height }} role="img"
          aria-label={`Dot field. ${number(single.population_employers)} employers, one dot each; ${single.employer_share_percent.toFixed(1)}% had one approval. Counted by approvals, at ${counts.perDot} per dot, those groups hold ${single.approval_share_percent.toFixed(1)}%, while the ${largeSponsors.count} largest sponsors hold ${largeSponsors.approvalShare.toFixed(1)}%.`} />
      </div>
      <figcaption className="dots-key">
        <span><i style={{ background: PINK }} />{shown >= 1 ? "Approvals at employers with exactly one" : "Employers with exactly one approved petition"}</span>
        {other && <span><i style={{ background: GOLD }} />Approvals at the {largeSponsors.count} sponsors with more than 100</span>}
        <span><i style={{ background: BASE }} />{shown >= 1 ? "Approvals at all other employers" : "All other employers"}</span>
        <span>1 dot = {shown >= 1 ? `${counts.perDot} approvals` : "1 employer"}</span>
      </figcaption>
    </div>
  </figure>;
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
