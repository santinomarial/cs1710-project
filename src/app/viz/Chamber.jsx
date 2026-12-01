import { useEffect, useMemo, useRef, useState } from "react";
import { COLORS, clamp01, ease, fmt, reticle, rgba, seeded, useCanvas, useReducedMotion } from "../canvas";
import { lottery, USCIS_REGISTRATION } from "../facts";

const PER = 200; // one particle = 200 eligible registrations
const CHARGE_MS = 1500;

function build(fy, outcome, storyYear) {
  const d = lottery.find((y) => y.fy === fy);
  const n = Math.round(d.registrations / PER);
  const k = Math.round(d.selected / PER);
  const rand = seeded(fy * 131);
  const ps = Array.from({ length: n }, () => {
    const r = Math.sqrt(0.18 + rand() * 0.82); // annulus, uniform by area
    return { r, a: rand() * Math.PI * 2, w: 0.09 / Math.pow(r, 1.5), delay: rand() * 0.7, jit: rand() - 0.5, sel: false, me: false };
  });
  const me = storyYear ? Math.floor(n * 0.37) : -1;
  if (me >= 0) { ps[me].me = true; ps[me].r = 0.78; }
  const order = ps.map((_, i) => i).filter((i) => i !== me).sort((a, b) => ps[a].delay - ps[b].delay || a - b);
  const winners = order.slice(0, outcome === "win" && me >= 0 ? k - 1 : k);
  if (outcome === "win" && me >= 0) winners.push(me);
  winners.forEach((i, j) => { ps[i].sel = true; ps[i].slot = j / winners.length; });
  return { d, n, k, ps, me };
}

/**
 * The H-1B lottery as an accretion disk. Press to run the draw: selected registrations lift into
 * a halo, the rest go dark. The story character's registration is tracked with a reticle.
 * `outcome` fixes only the composite character's ticket, never the real totals.
 */
export default function Chamber({ active, storyYear, outcome, who, autoplay = false, explore = true, onResult }) {
  const reduced = useReducedMotion();
  const [fy, setFy] = useState(storyYear);
  const [phase, setPhase] = useState("idle");
  const [charge, setCharge] = useState(0);
  const [tried, setTried] = useState(false);
  const sim = useMemo(() => build(fy, outcome, fy === storyYear), [fy, outcome, storyYear]);
  const clock = useRef({ start: 0, done: 0, spin: 0 });
  const isStory = fy === storyYear;

  useEffect(() => { setPhase("idle"); setCharge(0); }, [fy]);
  useEffect(() => {
    if (!active || !autoplay || phase !== "idle" || !isStory) return undefined;
    const t = setTimeout(() => run(), 1100);
    return () => clearTimeout(t);
  });

  const run = () => {
    if (phase === "charge") return;
    clock.current.start = performance.now();
    setPhase("charge");
  };

  const ref = useCanvas((ctx, w, h, t, dt) => {
    const now = performance.now();
    const c = clock.current;
    let p = 0;
    if (phase === "charge") {
      p = clamp01((now - c.start) / (reduced ? 1 : CHARGE_MS));
      if (p >= 1 && phase === "charge") {
        c.done = now;
        setPhase("done");
        if (isStory) onResult?.(outcome);
      }
      if (Math.abs(p - charge) > 0.04) setCharge(p);
    }
    const speed = 1 + 7 * p * p;
    c.spin += (dt / 1000) * speed;
    const cx = w * 0.58;
    const cy = h * 0.6;
    const R = Math.min(w * 0.36, h * 0.95);
    const tilt = 0.36;
    const haloY = cy - Math.min(h * 0.36, R * 0.55);
    const haloR = R * 0.42;
    const since = phase === "done" ? (now - c.done) / 1000 : 0;

    ctx.clearRect(0, 0, w, h);
    // core
    ctx.strokeStyle = rgba(phase === "charge" ? COLORS.sig : COLORS.ink, 0.12 + 0.5 * p);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, R * 0.16, R * 0.16 * tilt, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (const k of [0.45, 0.72, 1.02]) {
      ctx.strokeStyle = rgba(COLORS.ink, 0.05);
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * k, R * k * tilt, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (phase === "done") {
      ctx.strokeStyle = rgba(COLORS.sig, 0.25 * clamp01(since));
      ctx.beginPath();
      ctx.ellipse(cx, haloY, haloR, haloR * tilt, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    let mx = 0;
    let my = 0;
    for (const q of sim.ps) {
      const a = q.a + q.w * c.spin * 6;
      const depth = Math.sin(a);
      let x = cx + Math.cos(a) * q.r * R;
      let y = cy + depth * q.r * R * tilt;
      let alpha = 0.32 + 0.38 * (depth + 1) / 2 + 0.3 * p;
      let col = COLORS.ink;
      if (phase === "done") {
        const k = ease(clamp01((since - q.delay) / 1.3));
        if (q.sel) {
          const ha = q.slot * Math.PI * 2 + c.spin * 0.25;
          const hx = cx + Math.cos(ha) * (haloR + q.jit * 10);
          const hy = haloY + Math.sin(ha) * (haloR + q.jit * 10) * tilt;
          x += (hx - x) * k;
          y += (hy - y) * k;
          col = COLORS.sig;
          alpha = 0.55 + 0.45 * k;
        } else {
          alpha *= 1 - 0.72 * k;
          col = COLORS.dim;
        }
      }
      if (q.me) {
        mx = x;
        my = y;
        continue;
      }
      ctx.fillStyle = rgba(col, alpha);
      ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
    if (sim.me >= 0) {
      const lost = phase === "done" && !sim.ps[sim.me].sel && since > 0.8;
      const won = phase === "done" && sim.ps[sim.me].sel;
      const color = lost ? rgba(COLORS.alarm, 1) : won ? rgba(COLORS.sig, 1) : rgba(COLORS.ink, 1);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(mx, my, 3, 0, Math.PI * 2);
      ctx.fill();
      reticle(ctx, mx, my, 11, color, who.toUpperCase(), mx > w * 0.7 ? "right" : "left");
    }
    return true;
  }, active, [sim, phase, isStory]);

  const odds = (sim.d.selected / sim.d.registrations) * 100;
  const maxOdds = Math.max(...lottery.map((d) => d.selected / d.registrations));
  return (
    <div className="viz-stage chamber">
      <div className="canvas-frame">
        <canvas ref={ref} aria-hidden="true" />
      </div>
      <div className="chamber-stats">
        <div className="odds" aria-live="polite">
          <span className="label">Chance of being selected · <b>FY{fy}</b></span>
          <span className="stat-sm">{odds.toFixed(1)}%</span>
        </div>
        <span className="label">Registrations <b>{fmt(sim.d.registrations)}</b></span>
        <span className="label">Selected <b>{fmt(sim.d.selected)}</b></span>
        <span className="label">1 particle = {PER} registrations</span>
      </div>
      {phase === "done" && isStory && (
        <p className={`verdict ${outcome === "win" ? "sig" : "alarm"}`} role="status">
          {outcome === "win" ? "Selected" : "Not selected"}
        </p>
      )}
      <div className="chamber-ui">
        <button type="button" className="draw-btn" onClick={run} disabled={phase === "charge"} style={{ "--p": `${(phase === "done" ? 1 : charge) * 100}%` }}>
          <b />
          <span>{phase === "idle" ? "Run the draw" : phase === "charge" ? "Drawing" : "Run again"}</span>
        </button>
        {explore && (
          <div className="years-wrap">
            <span className="try">{tried ? "The odds change every year" : "Change the year to see the odds swing"}</span>
            <div className={`years ${tried || phase !== "done" ? "" : "pulse"}`} role="group" aria-label="Cap season">
              {lottery.map((d) => {
                const o = d.selected / d.registrations;
                return (
                  <button key={d.fy} type="button" aria-pressed={d.fy === fy} onClick={() => { setTried(true); setFy(d.fy); }}
                    aria-label={`FY${d.fy}: ${(o * 100).toFixed(1)} percent selected`}>
                    <i style={{ "--h": `${(o / maxOdds) * 100}%` }} />
                    <span style={{ position: "relative" }}>FY{String(d.fy).slice(2)}</span>
                    <small>{Math.round(o * 100)}%</small>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <p className="sr-only">
        FY{fy}: {fmt(sim.d.registrations)} eligible registrations, {fmt(sim.d.selected)} selected. Source: USCIS, {USCIS_REGISTRATION}
      </p>
    </div>
  );
}
