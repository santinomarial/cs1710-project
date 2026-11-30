import { useEffect, useMemo, useRef } from "react";
import { employerDistribution, number } from "../data";
import { dotCounts, gridFor, particles } from "../dotField";
import { useChartWidth } from "./ChartPrimitives";
import { useScrollStep } from "./useScrollStep";
import "./SponsorDots.css";

const PINK = "#ff8993";
const BASE = "#6f9fe8";
const ALT = "#89b7ff";
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Every named employer group as one dot; then the same field counted in approvals.
export default function SponsorDots() {
  const { bins } = employerDistribution;
  const single = bins[0];
  const counts = useMemo(() => dotCounts(bins, 4), [bins]);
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

  const state = useRef({ view: 0, pink: 0 });
  const targetHeight = width < 560 ? Math.max(150, Math.min(230, window.innerHeight * .3)) : 320;
  const grid = useMemo(() => gridFor(Math.max(totalE, counts.approvals.reduce((a, b) => a + b, 0)), width, targetHeight), [totalE, counts, width, targetHeight]);

  const steps = [
    { label: "Every sponsor", text: <><b>{number(single.population_employers)}</b> named employer groups received an initial H-1B approval in FY{single.fiscal_year}. Each dot is one group.</> },
    { label: "One approval", text: <><b className="pink">{number(single.employer_count)}</b> of them, <b className="pink">{single.employer_share_percent.toFixed(1)}%</b>, received exactly one approval.</> },
    { label: "Count approvals", text: <>Now each dot is <b>{counts.perDot} approvals</b> instead. The same single-approval groups hold <b className="pink">{single.approval_share_percent.toFixed(1)}%</b> of the {number(single.population_initial_approvals)} approvals.</> },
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
    const { view, pink } = state.current;
    const size = grid.size;
    for (let bin = 0; bin < counts.employers.length; bin++) {
      const color = bin === 0 ? mix(BASE, PINK, pink) : (view > .5 && bin % 2 ? ALT : BASE);
      ctx.fillStyle = color;
      for (const p of byBin[bin]) {
        const alpha = (p.inE ? 1 - view : 0) + (p.inA ? view : 0);
        if (alpha < .02) continue;
        const [x0, y0] = grid.at(p.iE), [x1, y1] = grid.at(p.iA);
        ctx.globalAlpha = alpha;
        ctx.fillRect(x0 + (x1 - x0) * view, y0 + (y1 - y0) * view, size, size);
      }
    }
    ctx.globalAlpha = 1;
  };

  // Animate toward the chosen step.
  useEffect(() => {
    const target = { view: step === 2 ? 1 : 0, pink: step >= 1 ? 1 : 0 };
    if (reduced()) { state.current = target; draw(); return; }
    const from = { ...state.current };
    const start = performance.now(), duration = 1100;
    let frame;
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      state.current = { view: from.view + (target.view - from.view) * e, pink: from.pink + (target.pink - from.pink) * e };
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step, width, grid]);

  const choose = i => {
    const box = cardRefs.current[i]?.firstChild;
    if (!box) return;
    const r = box.getBoundingClientRect();
    const target = r.top + r.height / 2 + window.scrollY - window.innerHeight * .5;
    window.scrollTo({ top: target, behavior: reduced() ? "auto" : "smooth" });
  };
  const pinkCount = step === 2 ? counts.approvals[0] : counts.employers[0];
  const pinkWidth = Math.ceil(pinkCount / grid.rows) * grid.pitch;
  const share = step === 2 ? single.approval_share_percent : single.employer_share_percent;

  return <figure className="sponsor-dots">
    <div className="dots-steps">
      {steps.map((s, i) => <div key={s.label} className={`dots-card ${step === i ? "active" : ""}`} data-step={i} ref={el => { cardRefs.current[i] = el; }}>
        <p><span>{i + 1} / {steps.length}</span>{s.text}</p>
      </div>)}
    </div>
    <div className="dots-sticky" ref={stickyRef}>
      <div className="dots-controls segmented" role="group" aria-label="Jump to a step">
        {steps.map((s, i) => <button key={s.label} type="button" aria-pressed={step === i} onClick={() => choose(i)}><span>{i + 1}</span>{s.label}</button>)}
      </div>
      <div className="dots-stage" ref={boxRef}>
        <div className={`dots-bracket ${step >= 1 ? "on" : ""}`} style={{ width: Math.max(pinkWidth, 40) }}>
          <b>{share.toFixed(1)}%</b><span>{step === 2 ? "of approvals" : "of groups"}</span>
        </div>
        <canvas ref={canvasRef} style={{ width, height: grid.height }} role="img"
          aria-label={`Dot field. ${number(single.population_employers)} employer groups, one dot each; ${single.employer_share_percent.toFixed(1)}% had one approval. Counted by approvals, at ${counts.perDot} per dot, those groups hold ${single.approval_share_percent.toFixed(1)}%.`} />
      </div>
      <figcaption className="dots-key">
        <span><i style={{ background: PINK }} />Groups with exactly one initial approval</span>
        <span><i style={{ background: BASE }} />All other groups</span>
        <span>1 dot = {step === 2 ? `${counts.perDot} approvals` : "1 employer group"}</span>
      </figcaption>
    </div>
  </figure>;
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
