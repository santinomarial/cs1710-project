import { useMemo } from "react";
import { COLORS, clamp01, ease, fmt, reticle, rgba, seeded, useCanvas } from "../canvas";
import { origins } from "../facts";

const PER = 10; // one dot = 10 students
const LAYOUT = {
  IND: { x: 0.25, y: 0.5 },
  CHN: { x: 0.56, y: 0.42 },
  GBR: { x: 0.79, y: 0.3 },
  ITA: { x: 0.86, y: 0.56 },
  SSD: { x: 0.74, y: 0.8 },
};
const NAMES = { aaryan: "AARYAN", marco: "MARCO", santino: "SANTINO" };

/**
 * International students in the U.S., 2025/26, by place of origin (Open Doors). Each dot is 10 students;
 * clusters condense out of the rest of the world's dust.
 */
export default function Origins({ active, focus = "SSD" }) {
  const dots = useMemo(() => {
    const rand = seeded(77);
    const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
    const out = [];
    const named = origins.places.reduce((s, p) => s + p.students, 0);
    const maxN = origins.places[0].students / PER;
    for (const p of origins.places) {
      const n = Math.round(p.students / PER);
      const spread = 0.17 * Math.sqrt(n / maxN) + 0.004;
      for (let i = 0; i < n; i += 1) {
        out.push({ c: p.id, tx: LAYOUT[p.id].x + gauss() * spread * 0.62, ty: LAYOUT[p.id].y + gauss() * spread, sx: rand(), sy: rand(), d: rand() * 0.6 });
      }
    }
    const rest = Math.round((origins.total - named) / PER);
    // Everyone else: a soft nebula, densest in the middle, fading out before the edges.
    for (let i = 0; i < rest; i += 1) out.push({ c: "ROW", tx: 0.5 + gauss() * 0.2, ty: 0.5 + gauss() * 0.2, sx: rand(), sy: rand(), d: rand() * 0.6 });
    return out;
  }, []);

  const ref = useCanvas((ctx, w, h, t) => {
    const k = clamp01(t / 2600);
    const dpr = ctx.dpr ?? 1;
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    const img = ctx.createImageData(W, H);
    const buf = img.data;
    const S = Math.min(w, h);
    const ox = (w - S * 1.55) / 2;
    const scaleX = S * 1.55;
    for (const p of dots) {
      const e = ease(clamp01((k - p.d * 0.5) / 0.6));
      const fx = p.c === "ROW" ? p.tx * w : ox + p.tx * scaleX;
      const fy = p.c === "ROW" ? p.ty * h : p.ty * h;
      const x = (p.sx * w + (fx - p.sx * w) * e) * dpr;
      const y = (p.sy * h + (fy - p.sy * h) * e) * dpr;
      const xi = x | 0;
      const yi = y | 0;
      if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
      const hi = p.c === focus;
      const col = hi ? COLORS.sig : p.c === "ROW" ? COLORS.dim : COLORS.ink;
      const a = p.c === "ROW" ? 60 : p.c === "IND" || p.c === "CHN" ? 90 : 230;
      const size = hi ? 2 * dpr : dpr;
      for (let dy = 0; dy < size; dy += 1) {
        for (let dx = 0; dx < size; dx += 1) {
          const j = ((yi + dy) * W + xi + dx) * 4;
          if (j >= buf.length) continue;
          buf[j] = col[0];
          buf[j + 1] = col[1];
          buf[j + 2] = col[2];
          buf[j + 3] = Math.min(255, buf[j + 3] + a);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    if (k > 0.75) {
      const alpha = clamp01((k - 0.75) / 0.25);
      for (const p of origins.places) {
        const x = ox + LAYOUT[p.id].x * scaleX;
        const y = LAYOUT[p.id].y * h;
        const big = p.id === "IND" || p.id === "CHN";
        const lbl = `${p.name.toUpperCase()} · ${fmt(p.students)}${p.who ? ` · ${NAMES[p.who]}` : ""}`;
        const color = p.id === focus ? rgba(COLORS.sig, alpha) : rgba(COLORS.ink, alpha * (big ? 0.7 : 0.9));
        if (big) {
          ctx.fillStyle = color;
          ctx.font = "500 10.5px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText(lbl, x, y + S * 0.17 * Math.sqrt(p.students / origins.places[0].students) * h / S + 26);
        } else {
          reticle(ctx, x, y, p.id === "SSD" ? 16 : 26, color, lbl, x > w * 0.82 ? "right" : "left");
        }
      }
    }
    return k < 1;
  }, active, [dots, focus]);

  return (
    <div className="viz-stage origins">
      <canvas ref={ref} role="img" aria-label={`International students in the U.S., ${origins.year}: India ${fmt(339435)}, China ${fmt(254458)}, United Kingdom ${fmt(11277)}, Italy ${fmt(6822)}, South Sudan ${fmt(128)}.`} />
    </div>
  );
}
