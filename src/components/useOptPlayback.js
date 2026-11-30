import { useEffect, useState } from "react";

import { useChartInView } from "./ChartPrimitives";

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useOptPlayback(end, interval, chartRef) {
  const visible = useChartInView(chartRef);
  const [position, setPosition] = useState(() => reducedMotion() ? end : 0);
  const [playing, setPlaying] = useState(() => !reducedMotion() && !document.hidden);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(end, position + 1);
      setPosition(next);
      if (next === end) setPlaying(false);
    }, interval);
    function stop() {
      if (document.hidden || reducedMotion()) setPlaying(false);
    }
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    document.addEventListener("visibilitychange", stop);
    preference.addEventListener("change", stop);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", stop);
      preference.removeEventListener("change", stop);
    };
  }, [playing, position, end, interval, visible]);

  function seek(index) {
    setPosition(index);
    setPlaying(false);
  }
  function toggle() {
    if (!playing && position === end) setPosition(0);
    setPlaying(!playing);
  }
  function restart(newEnd) {
    setPosition(reducedMotion() ? newEnd : 0);
    setPlaying(!reducedMotion() && !document.hidden);
  }
  return { position, playing, seek, toggle, restart };
}
