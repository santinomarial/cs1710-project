import { useEffect, useRef, useState } from "react";
import "./PartDivider.css";

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// A full-screen page between the story's parts: one number, one sentence.
// The number and sentence rise into place the first time the page is reached.
export default function PartDivider({ part, title, figure, next, photo, children }) {
  const ref = useRef(null);
  const target = figure == null ? null : String(figure);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    if (reduced() || !("IntersectionObserver" in window)) { setArrived(true); return; }
    const el = ref.current;
    if (el.getBoundingClientRect().top < window.innerHeight * .4) { setArrived(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setArrived(true);
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={`part-divider ${arrived ? "arrived" : ""} ${target ? "" : "no-figure"} ${photo ? "has-photo" : ""}`} role="region" aria-label={`Part ${part}: ${title}`}>
    {photo && <><img className="part-photo" src={photo.src} alt="" loading="lazy" decoding="async" style={{ objectPosition: photo.position ?? "50% 50%" }}/><div className="part-shade"/></>}
    <div className="part-inner">
      <p className="part-kicker"><span>Part {part}</span>{title}</p>
      {target && <strong className="part-figure">{target}</strong>}
      <p className="part-text">{children}</p>
    </div>
    {photo && <p className="part-credit">{photo.credit}</p>}
    {next && <p className="part-next" aria-hidden="true"><span>↓</span>{next}</p>}
  </div>;
}
