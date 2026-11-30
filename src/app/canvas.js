import { useEffect, useRef, useState } from "react";

/**
 * Runs `frame(ctx, w, h, t, dt)` every animation frame while `running`; the canvas tracks its
 * parent's size at device-pixel resolution. `frame` may return false to stop until the next change.
 */
export function useCanvas(frame, running, deps = []) {
  const ref = useRef(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    const start = last;
    const size = () => {
      const box = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, box.width);
      h = Math.max(1, box.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.dpr = dpr;
    };
    const tick = (now) => {
      const dt = Math.min(48, now - last);
      last = now;
      const keep = frameRef.current(ctx, w, h, now - start, dt);
      if (running && keep !== false) raf = requestAnimationFrame(tick);
    };
    size();
    const observer = new ResizeObserver(() => {
      size();
      if (!running) frameRef.current(ctx, w, h, performance.now() - start, 0);
    });
    observer.observe(canvas.parentElement);
    if (running) raf = requestAnimationFrame(tick);
    else frameRef.current(ctx, w, h, 0, 0);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, ...deps]);
  return ref;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!q) return undefined;
    setReduced(q.matches);
    const on = (e) => setReduced(e.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return reduced;
}

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const fmt = (n) => Math.round(n).toLocaleString("en-US");

export const COLORS = {
  ink: [236, 235, 230],
  dim: [154, 153, 147],
  sig: [79, 155, 255],
  alarm: [255, 75, 43],
};
export const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/** Corner-bracket reticle around a point, with a mono label. */
export function reticle(ctx, x, y, size, color, text, align = "left", plate = null) {
  const s = size;
  const k = s * 0.45;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.moveTo(x + dx * s, y + dy * s - dy * k);
    ctx.lineTo(x + dx * s, y + dy * s);
    ctx.lineTo(x + dx * s - dx * k, y + dy * s);
  }
  ctx.stroke();
  if (text) {
    ctx.fillStyle = color;
    ctx.font = "500 10.5px 'JetBrains Mono', monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = align;
    const tx = align === "left" ? x + s + 8 : x - s - 8;
    if (plate) {
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = plate;
      ctx.fillRect(align === "left" ? tx - 6 : tx - tw - 6, y - 10, tw + 12, 20);
      ctx.fillStyle = color;
    }
    ctx.fillText(text, tx, y);
  }
}
