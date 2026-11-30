import { useEffect, useRef, useState } from "react";
import "./PartDivider.css";

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// A full-screen page between the story's parts: one number, one sentence.
// The number counts up and the sentence fades in the first time the page is reached.
export default function PartDivider({ part, title, figure, next, photo, children }) {
  const ref = useRef(null);
  const target = figure == null ? null : String(figure);
  const value = target ? Number(target.replace(/[^0-9.]/g, "")) : 0;
  const [shown, setShown] = useState(target);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    if (reduced() || !("IntersectionObserver" in window)) { setArrived(true); return; }
    const el = ref.current;
    if (el.getBoundingClientRect().top < window.innerHeight * .4) { setArrived(true); return; }
    if (target) setShown(target.replace(/[0-9]/g, "0"));
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setArrived(true);
      if (!target) return;
      const start = performance.now(), duration = 1300;
      const tick = now => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        setShown(t < 1 ? Math.round(value * eased).toLocaleString("en-US") : target);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: .45 });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  return <div ref={ref} className={`part-divider ${arrived ? "arrived" : ""} ${target ? "" : "no-figure"} ${photo ? "has-photo" : ""}`} role="region" aria-label={`Part ${part}: ${title}`}>
    {photo && <><img className="part-photo" src={photo.src} alt="" loading="lazy" decoding="async" style={{ objectPosition: photo.position ?? "50% 50%" }}/><div className="part-shade"/></>}
    <div className="part-inner">
      <p className="part-kicker"><span>Part {part}</span>{title}</p>
      {target && <strong className="part-figure"><span aria-hidden="true">{shown}</span><span className="sr-only">{target}</span></strong>}
      <p className="part-text">{children}</p>
    </div>
    {photo && <p className="part-credit">{photo.credit}</p>}
    {next && <p className="part-next" aria-hidden="true"><span>↓</span>{next}</p>}
  </div>;
}
