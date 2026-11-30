import { useMemo, useRef } from "react";
import { COLORS, clamp01, ease, reticle, rgba, seeded, useCanvas } from "../canvas";
import { lotteryTotals } from "../facts";

const PER = 100; // one dot = 100 registrations
const S = Math.round(lotteryTotals.selected / PER);
const N = Math.round(lotteryTotals.registrations / PER);

/**
 * Six cap seasons, every registration at one density so area is honest.
 * stage 0: dust · 1: the selected assemble · 2: everyone else floods in · 3: the three · 4+: dimmed backdrop.
 */
export default function Flood({ stage }) {
  const rand = useMemo(() => seeded(2027), []);
  const dots = useMemo(() => Array.from({ length: N }, (_, i) => ({ sel: i < S, sx: rand(), sy: rand(), d: rand(), cell: 0 })), [rand]);
  const grid = useRef({ w: 0, h: 0, cells: [] });
  const stageAt = useRef({ stage: -1, t: 0 });

  const ref = useCanvas((ctx, w, h, t) => {
    // Grid sized so all N dots tile the screen; selected take the cells nearest the centre.
    if (grid.current.w !== w || grid.current.h !== h) {
      const s = Math.sqrt((w * h) / N);
      const cols = Math.ceil(w / s);
      const rows = Math.ceil(h / s);
      const cells = [];
      for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
        const x = (c + 0.5) * (w / cols);
        const y = (r + 0.5) * (h / rows);
        cells.push({ x, y, k: Math.max(Math.abs(x - w / 2) / w, Math.abs(y - h / 2) / h * 1.15) });
      }
      cells.sort((a, b) => a.k - b.k);
      grid.current = { w, h, cells, size: Math.max(1.4, s * 0.42) };
    }
    if (stageAt.current.stage !== stage) stageAt.current = { stage, t };
    const since = (t - stageAt.current.t) / 1000;
    const { cells, size } = grid.current;
    ctx.clearRect(0, 0, w, h);
    const dim = stage >= 4 ? 0.3 : 1;
    const me = { aaryan: null, santino: null, marco: null };
    for (let i = 0; i < N; i += 1) {
      const p = dots[i];
      const cell = cells[i] ?? cells[cells.length - 1];
      let x = p.sx * w;
      let y = p.sy * h;
      let a = 0.12;
      let col = COLORS.dim;
      if (p.sel && stage >= 1) {
        const k = stage === 1 ? ease(clamp01((since - p.d * 0.9) / 1.2)) : 1;
        x += (cell.x - x) * k;
        y += (cell.y - y) * k;
        a = 0.25 + 0.7 * k;
        col = COLORS.sig;
      } else if (!p.sel && stage >= 2) {
        const k = stage === 2 ? ease(clamp01((since - p.d * 1.4) / 1.1)) : 1;
        const fromX = p.sx < 0.5 ? -20 : w + 20;
        x = fromX + (cell.x - fromX) * k;
        y = p.sy * h + (cell.y - p.sy * h) * k;
        a = 0.85 * k;
        col = COLORS.alarm;
      } else if (stage >= 1) {
        a = 0.04;
      } else {
        x += Math.sin(t / 2400 + p.d * 9) * 6;
        y += Math.cos(t / 3100 + p.d * 7) * 6;
      }
      if (i === S - 120) me.aaryan = { x, y };
      if (i === S - 1500) me.santino = { x, y };
      if (i === N - 2200) me.marco = { x, y };
      ctx.fillStyle = rgba(col, a * dim);
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    if (stage === 3) {
      const k = clamp01(since / 0.8);
      const plate = rgba([7, 8, 10], 0.92 * k);
      for (const [p, color, label] of [[me.aaryan, COLORS.sig, "AARYAN · STAYED"], [me.santino, COLORS.ink, "SANTINO · SELECTED, THEN LEFT"], [me.marco, COLORS.alarm, "MARCO · NOT SELECTED"]]) {
        ctx.fillStyle = plate;
        ctx.fillRect(p.x - 16, p.y - 16, 32, 32);
        ctx.fillStyle = rgba(color, k);
        ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
        reticle(ctx, p.x, p.y, 12, rgba(color, k), label, p.x > w * 0.6 ? "right" : "left", plate);
      }
    }
    return true;
  }, true, [stage, dots]);

  return <canvas ref={ref} className="flood" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
}
