import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const SEGMENTS = 30;

export function Meter({ meter }) {
  if (!meter) return null;
  const on = Math.round(Math.max(0, Math.min(1, meter.fraction)) * SEGMENTS);
  return (
    <div className={`meter tone-${meter.tone ?? "calm"}`} role="status" aria-live="polite">
      <div className="meter-row">
        <span className="label">{meter.label}</span>
        <span className="meter-value" key={meter.value}>{meter.value}</span>
      </div>
      <div className="meter-bar" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, i) => <i key={i} className={i < on ? "on" : ""} />)}
      </div>
      {meter.hint && <p className="meter-hint">{meter.hint}</p>}
    </div>
  );
}

/**
 * Full-screen pages. One wheel gesture, swipe or key press moves exactly one page.
 * pages: [{ key, meter?, render(active, deck) }]; deck = { next, go, index, setMeter }.
 */
export default function Deck({ pages, top, onExit, backdrop, label }) {
  const [index, setIndex] = useState(0);
  const [wipe, setWipe] = useState({ n: 0, dir: "down" });
  const [override, setOverride] = useState(null);
  const lockUntil = useRef(0);
  const acc = useRef(0);
  const indexRef = useRef(0);
  indexRef.current = index;

  const go = useCallback((target) => {
    const next = Math.max(0, Math.min(pages.length - 1, target));
    if (next === indexRef.current) return;
    lockUntil.current = performance.now() + 950;
    setWipe((w) => ({ n: w.n + 1, dir: next > indexRef.current ? "down" : "up" }));
    setOverride(null);
    setIndex(next);
  }, [pages.length]);
  const step = useCallback((d) => go(indexRef.current + d), [go]);

  useEffect(() => {
    const onWheel = (e) => {
      const now = performance.now();
      if (now < lockUntil.current) {
        // Trackpad inertia keeps firing; extend the lock until the gesture is over.
        lockUntil.current = Math.max(lockUntil.current, now + 140);
        acc.current = 0;
        return;
      }
      acc.current += e.deltaY;
      if (Math.abs(acc.current) > 38) {
        step(acc.current > 0 ? 1 : -1);
        acc.current = 0;
      }
    };
    const onKey = (e) => {
      const tag = e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (["ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && tag !== "BUTTON")) { e.preventDefault(); step(1); }
      else if (["ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); step(-1); }
      else if (e.key === "Escape" && onExit) onExit();
    };
    let y0 = null;
    const onStart = (e) => { y0 = e.touches[0].clientY; };
    const onEnd = (e) => {
      if (y0 === null) return;
      const dy = y0 - e.changedTouches[0].clientY;
      y0 = null;
      if (Math.abs(dy) > 55 && performance.now() > lockUntil.current) step(dy > 0 ? 1 : -1);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [step, onExit]);

  const deck = useMemo(() => ({ next: () => step(1), go, index, setMeter: setOverride }), [step, go, index]);
  const meter = override ?? pages[index]?.meter ?? null;

  return (
    <div className="deck" aria-label={label}>
      {backdrop && <div className="deck-backdrop">{backdrop(index)}</div>}
      {pages.map((p, i) => (
        <section
          key={p.key}
          className={`page ${i === index ? "is-active" : ""} ${i < index ? "is-before" : ""}`}
          aria-hidden={i !== index}
          inert={i !== index}
          aria-label={`Page ${i + 1} of ${pages.length}`}
        >
          {Math.abs(i - index) <= 1 && p.render(i === index, deck)}
        </section>
      ))}
      <div key={wipe.n} className={`deck-wipe ${wipe.n ? `go-${wipe.dir}` : ""}`} />
      <div className="hud">
        {top?.(index, pages.length)}
        <Meter meter={meter} />
        <nav className="rail" aria-label="Pages">
          {pages.map((p, i) => (
            <button key={p.key} type="button" aria-current={i === index ? "step" : undefined} aria-label={`Go to page ${i + 1}`} onClick={() => go(i)}>
              <i />
            </button>
          ))}
        </nav>
        <div className="scroll-hint" style={{ opacity: index === 0 ? 1 : 0 }} aria-hidden="true">
          <span className="label">Scroll</span>
          <i />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">Page {index + 1} of {pages.length}</p>
    </div>
  );
}
