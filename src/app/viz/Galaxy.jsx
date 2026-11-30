import { useMemo, useRef, useState } from "react";
import { packSiblings, packEnclose } from "d3";
import { COLORS, clamp01, ease, fmt, rgba, useCanvas } from "../canvas";
import { sponsors } from "../data";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const short = (name) => name
  .replace(/\b(LLC|INC|CORPORATION|LIMITED|LLP|CO|U S|COM SERVICES|SERVICES)\b/g, "")
  .replace(/\s+AND\s*$/, "").replace(/\s+/g, " ").trim()
  .toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Each star represents a named FY2025 employer group with an initial H-1B petition approval.
 * The weighted view scales its area by the group's number of approvals.
 */
export default function Galaxy({ active }) {
  const [mode, setMode] = useState("sponsors");
  const [hover, setHover] = useState(null);
  const anim = useRef({ m: 0, target: 0, born: 0 });
  const layout = useMemo(() => {
    const { list, total } = sponsors;
    const N = list.length;
    // Exact circle packing for the 400 largest; the long tail continues on an area-preserving spiral.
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
    return list.map((d, i) => ({
      ...d,
      ar: Math.sqrt((i + 0.5) / N),
      at: i * GOLDEN,
      bx: (circles[i].x - enc.x) / outer,
      by: (circles[i].y - enc.y) / outer,
      br: circles[i].r / outer,
      tone: d.size >= 501 ? 3 : d.size > 10 ? 2 : d.size > 1 ? 1 : 0,
      total,
    }));
  }, []);
  anim.current.target = mode === "approvals" ? 1 : 0;
  const pointer = useRef(null);
  const placed = useRef([]);

  const ref = useCanvas((ctx, w, h, t, dt) => {
    const a = anim.current;
    a.m += (a.target - a.m) * Math.min(1, dt / 260);
    const m = ease(clamp01(a.m));
    const born = clamp01(t / 1800);
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.46;
    const rot = t * 0.000025;
    ctx.clearRect(0, 0, w, h);
    const fills = [rgba(COLORS.ink, 0.3), rgba(COLORS.ink, 0.55), rgba(COLORS.ink, 0.85), rgba(COLORS.sig, 0.95)];
    const shown = Math.floor(layout.length * born);
    const giants = [];
    for (let i = 0; i < shown; i += 1) {
      const d = layout[i];
      const twist = d.at + rot + d.ar * 2.6;
      const ax = Math.cos(twist) * d.ar;
      const ay = Math.sin(twist) * d.ar;
      const x = cx + (ax + (d.bx - ax) * m) * R;
      const y = cy + (ay + (d.by - ay) * m) * R;
      const r0 = d.tone === 3 ? 2.6 : d.tone === 2 ? 0.9 : 0.6;
      const r = r0 + (d.br * R - r0) * m;
      ctx.fillStyle = fills[d.tone];
      if (r < 1.3) ctx.fillRect(x - r, y - r, r * 2, r * 2);
      else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (d.tone === 3) giants.push({ x, y, r, d });
    }
    placed.current = giants;
    if (m < 0.35) {
      // Band labels: the one-approval halo, the 2–10 belt, the 11+ core.
      const fade = (1 - m / 0.35) * born;
      const N = layout.length;
      const many = layout.filter((d) => d.size > 10).length;
      const some = layout.filter((d) => d.size > 1).length;
      ctx.font = "500 10px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      [[Math.sqrt(many / N), "11+ APPROVALS", many], [Math.sqrt(some / N), "2–10", some - many], [1, "EXACTLY 1", N - some]].forEach(([rr, label, count], j) => {
        ctx.strokeStyle = rgba(COLORS.ink, 0.18 * fade);
        ctx.beginPath();
        ctx.arc(cx, cy, rr * R + 3, 0, Math.PI * 2);
        ctx.stroke();
        const caption = `${label} · ${fmt(count)} GROUPS`;
        const captionX = cx + R + 36;
        if (captionX + ctx.measureText(caption).width > w) return;
        const ang = -0.5 - j * 0.12;
        const lx = cx + Math.cos(ang) * (rr * R + 3);
        const ly = cy + Math.sin(ang) * (rr * R + 3);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(cx + R + 30, ly);
        ctx.stroke();
        ctx.fillStyle = rgba(j === 2 ? COLORS.ink : COLORS.dim, fade);
        ctx.fillText(caption, captionX, ly);
      });
    }
    if (m > 0.6) {
      ctx.font = "500 10px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const g of giants) {
        if (g.r < 16) continue;
        ctx.fillStyle = rgba([10, 12, 6], 0.9 * (m - 0.6) / 0.4);
        ctx.fillText(short(g.d.name).toUpperCase().slice(0, Math.floor(g.r / 4)), g.x, g.y);
      }
    }
    const p = pointer.current;
    if (p) {
      const hit = giants.find((g) => Math.hypot(g.x - p.x, g.y - p.y) < Math.max(6, g.r));
      if ((hit?.d.name ?? null) !== (hover?.name ?? null)) setHover(hit ? hit.d : null);
    }
    return true;
  }, active, [layout, mode]);

  const ones = layout.filter((d) => d.size === 1).length;
  const giants = layout.filter((d) => d.size >= 501);
  const giantSum = giants.reduce((s, d) => s + d.size, 0);
  return (
    <div className="viz-stage galaxy">
      <div className="canvas-frame">
        <canvas
          ref={ref}
          onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); pointer.current = { x: e.clientX - b.left, y: e.clientY - b.top }; }}
          onPointerLeave={() => { pointer.current = null; setHover(null); }}
          aria-label={`FY2025 initial H-1B petition approvals. Each star is one named employer group. ${fmt(ones)} of ${fmt(layout.length)} groups had exactly one approval. ${mode === "approvals" ? "Star area shows each group's number of approvals." : "The bands group employers by their number of approvals."}`}
          role="img"
        />
      </div>
      <div className="galaxy-ui">
        <div className="years" role="group" aria-label="How to display initial H-1B petition approvals">
          <button type="button" aria-pressed={mode === "sponsors"} onClick={() => setMode("sponsors")}>Count groups</button>
          <button type="button" aria-pressed={mode === "approvals"} onClick={() => setMode("approvals")}>Size by approvals</button>
        </div>
        <span className="label">1 star = 1 employer group</span>
      </div>
      <div className="galaxy-readout" aria-live="polite" aria-atomic="true">
        {hover ? (
          <>
            <span className="label sig">{hover.name}</span>
            <span className="label"><b>{fmt(hover.size)}</b> initial H-1B petition approvals</span>
          </>
        ) : mode === "sponsors" ? (
          <>
            <span className="stat-sm">{fmt(ones)}</span>
            <span className="label">of {fmt(layout.length)} named employer groups had <b>one initial petition approved</b></span>
          </>
        ) : (
          <>
            <span className="stat-sm sig">{fmt(giants.length)}</span>
            <span className="label">groups with 501+ approvals accounted for <b>{((giantSum / layout[0].total) * 100).toFixed(1)}%</b> of {fmt(layout[0].total)} initial petition approvals</span>
          </>
        )}
      </div>
      <ul className="sr-only" aria-label="Employer groups with at least 501 initial H-1B petition approvals">
        {giants.map((group) => <li key={group.name}>{group.name}, {fmt(group.size)} initial petition approvals.</li>)}
      </ul>
    </div>
  );
}
