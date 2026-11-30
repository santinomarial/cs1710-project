import { useEffect, useState } from "react";

export const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Scroll-driven steps: the step is the last marker whose measured point has risen above `line()`.
// It is read from scroll position on every frame, so fast scrolling in either direction can't skip a step.
export function useScrollStep(markers, line, measure = el => el.getBoundingClientRect().top) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = line();
      let next = 0;
      markers.current.forEach((el, i) => { if (el && measure(el) < y) next = i; });
      setStep(next);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return step;
}

// Scroll so a marker sits where its step becomes active.
export function scrollToMarker(el, offset = .5) {
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * offset + 2;
  window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}
