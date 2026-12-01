import { useMemo, useRef, useState } from "react";
import { packSiblings, packEnclose } from "d3";
import { COLORS, clamp01, ease, fmt, rgba, useCanvas } from "../canvas";
import { sponsors } from "../data";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
// Display names for the 501+ group. USCIS lists Amazon under 3 filing entities; the galaxy draws them
// as 1 company star so no company appears twice (counts stay exact, see `merged`).
const NAMES = {
  "AMAZON COM SERVICES LLC": "Amazon", "AMAZON DEVELOPMENT CENTER U S INC": "Amazon", "AMAZON WEB SERVICES INC": "Amazon",
  "META PLATFORMS INC": "Meta", "MICROSOFT CORPORATION": "Microsoft", "GOOGLE LLC": "Google",
  "TATA CONSULTANCY SERVICES LIMITED": "Tata Consultancy", "APPLE INC": "Apple", "ERNST AND YOUNG U S LLP": "Ernst & Young",
  "INTEL CORPORATION": "Intel", "NVIDIA CORPORATION": "Nvidia", "JPMORGAN CHASE AND CO": "JPMorgan Chase",
};
const BANDS = [
  { key: "one", label: "Exactly 1 approval", test: (s) => s === 1 },
  { key: "few", label: "2–10 approvals", test: (s) => s > 1 && s <= 10 },
  { key: "many", label: "11+ approvals", test: (s) => s > 10 },
];

/**
 * Every named FY2025 H-1B sponsor as a star. "Count sponsors": one star per employer, the vast outer
 * halo filed for 1 person. "Weight by visas": star area = new approvals; a handful of giants dominate.
 * Click a ring (or a giant) to focus it.
 */
export default function Galaxy({ active }) {
  const [mode, setMode] = useState("sponsors");
  const [tried, setTried] = useState(false);
  const [band, setBand] = useState(null);
  const [pin, setPin] = useState(null);
  const [hover, setHover] = useState(null);
  const anim = useRef({ m: 0, target: 0 });

  const layout = useMemo(() => {
    // Merge same-company entities among the named giants; everything else stays one star per group.
    const merged = new Map();
    const rest = [];
    for (const d of sponsors.list) {
      const name = d.name ? NAMES[d.name] ?? d.name : null;
      if (name) merged.set(name, { size: (merged.get(name)?.size ?? 0) + d.size, name, entities: (merged.get(name)?.entities ?? 0) + 1 });
      else rest.push(d);
    }
    const list = [...merged.values(), ...rest].sort((a, b) => b.size - a.size);
    const N = list.length;
    const TOP = 400;
    const DENSITY = 0.8;
    const circles = list.map((d) => ({ r: Math.sqrt(d.size) }));
    const core = circles.slice(0, TOP);
    packSiblings(core);
    const enc = packEnclose(core);
    let cum = enc.r * enc.r * DENSITY;
    for (let i = TOP; i < N; i += 1) {
      const c = circles[i];
      const rho = Math.sqrt((cum + c.r * c.r / 2) / DENSITY);
      c.x = enc.x + Math.cos(i * GOLDEN) * rho;
      c.y = enc.y + Math.sin(i * GOLDEN) * rho;
      cum += c.r * c.r;
    }
    const outer = Math.sqrt(cum / DENSITY);
    const stars = list.map((d, i) => ({
      ...d,
      ar: Math.sqrt((i + 0.5) / N),
      at: i * GOLDEN,
      bx: (circles[i].x - enc.x) / outer,
      by: (circles[i].y - enc.y) / outer,
      br: circles[i].r / outer,
      tone: d.size >= 501 ? 3 : d.size > 10 ? 2 : d.size > 1 ? 1 : 0,
      band: BANDS.findIndex((b) => b.test(d.size)),
    }));
    const counts = BANDS.map((b) => sponsors.list.filter((d) => b.test(d.size)));
    return { stars, giants: [...merged.values()], bandCounts: counts.map((c) => c.length), bandVisas: counts.map((c) => c.reduce((s, d) => s + d.size, 0)) };
  }, []);
  anim.current.target = mode === "approvals" ? 1 : 0;
  const pointer = useRef(null);
  const placed = useRef({ giants: [], R: 1, cx: 0, cy: 0 });

  const ref = useCanvas((ctx, w, h, t, dt) => {
    const a = anim.current;
    a.m += (a.target - a.m) * Math.min(1, dt / 260);
    const m = ease(clamp01(a.m));
    const born = clamp01(t / 1800);
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w * 0.34, h * 0.46);
    const rot = t * 0.000025;
    ctx.clearRect(0, 0, w, h);
    const { stars } = layout;
    const shown = Math.floor(stars.length * born);
    const giants = [];
    for (let i = 0; i < shown; i += 1) {
      const d = stars[i];
      const twist = d.at + rot + d.ar * 2.6;
      const ax = Math.cos(twist) * d.ar;
      const ay = Math.sin(twist) * d.ar;
      const x = cx + (ax + (d.bx - ax) * m) * R;
      const y = cy + (ay + (d.by - ay) * m) * R;
      const r0 = d.tone === 3 ? 2.6 : d.tone === 2 ? 0.9 : 0.6;
      const r = r0 + (d.br * R - r0) * m;
      const dimmed = band !== null && d.band !== band;
      const alpha = [0.35, 0.6, 0.9, 1][d.tone] * (dimmed ? 0.12 : 1);
      ctx.fillStyle = d.tone === 3 ? rgba(COLORS.sig, alpha) : rgba(band !== null && !dimmed ? COLORS.sig : COLORS.ink, band !== null && !dimmed ? Math.max(alpha, 0.7) : alpha);
      if (r < 1.3) ctx.fillRect(x - r, y - r, r * 2, r * 2);
      else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (d.tone === 3) giants.push({ x, y, r, d });
    }
    placed.current = { giants, R, cx, cy };
    if (m > 0.6) {
      ctx.font = "600 11px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const g of giants) {
        if (g.r < 18) continue;
        ctx.fillStyle = rgba([4, 7, 13], (m - 0.6) / 0.4);
        ctx.fillText(g.d.name.toUpperCase().slice(0, Math.floor(g.r / 4.2)), g.x, g.y);
      }
    }
    if (m < 0.35) {
      const fade = (1 - m / 0.35) * born;
      const N = stars.length;
      const many = stars.filter((d) => d.size > 10).length;
      const some = stars.filter((d) => d.size > 1).length;
      ctx.font = "600 11px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      [[Math.sqrt(many / N), 2], [Math.sqrt(some / N), 1], [1, 0]].forEach(([rr, b], j) => {
        const on = band === b;
        ctx.strokeStyle = rgba(on ? COLORS.sig : COLORS.ink, (on ? 0.9 : 0.35) * fade);
        ctx.beginPath();
        ctx.arc(cx, cy, rr * R + 3, 0, Math.PI * 2);
        ctx.stroke();
        const ang = 0.2 + j * 0.17;
        const lx = cx + Math.cos(ang) * (rr * R + 3);
        const ly = cy + Math.sin(ang) * (rr * R + 3);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(cx + R + 30, ly);
        ctx.stroke();
        ctx.fillStyle = rgba(on ? COLORS.sig : COLORS.ink, fade);
        const caption = `${BANDS[b].label.toUpperCase()} · ${fmt(layout.bandCounts[b])} GROUPS`;
        if (cx + R + 36 + ctx.measureText(caption).width <= w) ctx.fillText(caption, cx + R + 36, ly);
      });
    }
    const p = pointer.current;
    if (p && m > 0.6) {
      const hit = giants.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < Math.max(6, g.r));
      if ((hit?.d.name ?? null) !== (hover?.name ?? null)) setHover(hit ? hit.d : null);
    }
    return true;
  }, active, [layout, mode, band]);

  const onClick = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    const { giants, R, cx, cy } = placed.current;
    if (mode === "approvals") {
      const hit = giants.find((g) => Math.hypot(g.x - x, g.y - y) < Math.max(6, g.r));
      setPin(hit ? hit.d : null);
      return;
    }
    const rr = Math.hypot(x - cx, y - cy) / R;
    const N = layout.stars.length;
    const many = Math.sqrt(layout.stars.filter((d) => d.size > 10).length / N);
    const some = Math.sqrt(layout.stars.filter((d) => d.size > 1).length / N);
    const next = rr > 1.05 ? null : rr <= many ? 2 : rr <= some ? 1 : 0;
    setBand((cur) => (cur === next ? null : next));
  };

  const shownGiant = pin ?? hover;
  const total = sponsors.total;
  const giantSum = layout.giants.reduce((s, d) => s + d.size, 0);
  return (
    <div className="viz-stage galaxy">
      <div className="canvas-frame">
        <canvas
          ref={ref}
          onClick={onClick}
          onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); pointer.current = { x: e.clientX - b.left, y: e.clientY - b.top }; }}
          onPointerLeave={() => { pointer.current = null; setHover(null); }}
          aria-label={`FY2025 initial H-1B petition approvals. Each star is one named employer group. ${fmt(layout.bandCounts[0])} of ${fmt(sponsors.list.length)} groups had exactly 1 approval. ${mode === "approvals" ? "Star area shows each group's number of approvals." : "The rings group employers by their number of approvals."}`}
          role="img"
        />
      </div>
      <div className="galaxy-ui">
        <div className={`seg ${tried ? "" : "pulse"}`} role="group" aria-label="How to display initial H-1B petition approvals">
          <button type="button" aria-pressed={mode === "sponsors"} onClick={() => { setMode("sponsors"); setPin(null); }}>Count groups</button>
          <button type="button" aria-pressed={mode === "approvals"} onClick={() => { setMode("approvals"); setTried(true); setBand(null); }}>Size by approvals</button>
        </div>
        <span className="try">{mode === "sponsors" ? (tried ? "Click a ring to isolate it" : "Click a ring, then try size by approvals") : "Click a giant to name it"}</span>
        <span className="label">1 star = 1 employer group</span>
      </div>
      <div className="galaxy-readout" aria-live="polite" aria-atomic="true">
        {mode === "approvals" && shownGiant ? (
          <>
            <span className="stat-sm sig">{fmt(shownGiant.size)}</span>
            <span className="label"><b>{shownGiant.name}</b> initial H-1B petition approvals{shownGiant.entities > 1 ? ` (${shownGiant.entities} filing entities combined)` : ""}</span>
          </>
        ) : mode === "approvals" ? (
          <>
            <span className="stat-sm sig">{((giantSum / total) * 100).toFixed(1)}%</span>
            <span className="label">of {fmt(total)} initial petition approvals went to <b>{layout.giants.length} companies</b> with 501+ approvals</span>
          </>
        ) : band !== null ? (
          <>
            <span className="stat-sm sig">{fmt(layout.bandCounts[band])}</span>
            <span className="label">employer groups with <b>{BANDS[band].label.toLowerCase()}</b> · {fmt(layout.bandVisas[band])} approvals between them</span>
          </>
        ) : (
          <>
            <span className="stat-sm">{fmt(layout.bandCounts[0])}</span>
            <span className="label">of {fmt(sponsors.list.length)} named employer groups had <b>1 initial petition approved</b></span>
          </>
        )}
      </div>
      <ul className="sr-only" aria-label="Companies with at least 501 initial H-1B petition approvals">
        {layout.giants.map((g) => <li key={g.name}>{g.name}, {fmt(g.size)} initial petition approvals.</li>)}
      </ul>
    </div>
  );
}
