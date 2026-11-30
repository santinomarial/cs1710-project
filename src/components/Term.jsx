import { useEffect, useId, useRef, useState } from "react";
import "./Term.css";

// Plain-language definitions for the terms a newcomer meets first.
export const glossary = {
  opt: ["OPT", "Optional Practical Training: up to 12 months of work in their field for international students after they graduate, or up to three years for STEM graduates."],
  stem: ["STEM OPT", "A 24-month extension of OPT for graduates in science, technology, engineering and math."],
  h1b: ["H-1B", "A U.S. work visa for skilled jobs. An employer must sponsor the worker by filing a petition."],
  petition: ["Petition", "The application an employer files with USCIS to hire a worker on an H-1B visa."],
  initial: ["New approval", "Also called an initial approval: an approved petition for a new H-1B job: a first-time hire or an added second job. Renewals and job changes are not counted. These count petitions, not people."],
  employer: ["Employer group", "USCIS groups an employer’s petitions by its name and part of its tax ID. We call each group a sponsor. One company can appear as more than one group."],
  fy: ["Fiscal year", "The federal year runs October to September. FY2025 is October 2024 to September 2025."],
  uscis: ["USCIS", "U.S. Citizenship and Immigration Services, the agency that approves H-1B petitions."],
  ice: ["ICE / SEVIS", "The Department of Homeland Security system that tracks international students, including who works on OPT."],
};

// An inline term with a definition that opens on hover, focus or tap.
// The definition lives directly under <body>, so animated or transformed sections can't offset it,
// and it stays out of the layout until it opens, then sits inside the screen edges.
export default function Term({ k, children }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const word = useRef(null);
  const tip = useRef(null);
  const [label, text] = glossary[k];

  useEffect(() => {
    const el = document.createElement("span");
    el.id = id;
    el.setAttribute("role", "tooltip");
    el.className = "term-tip";
    const b = document.createElement("b");
    b.textContent = `${label}.`;
    el.append(b, ` ${text}`);
    document.body.appendChild(el);
    tip.current = el;
    return () => el.remove();
  }, [id, label, text]);

  useEffect(() => {
    const el = tip.current;
    if (!el) return;
    if (!open) { el.classList.remove("open"); el.removeAttribute("style"); return; }
    el.classList.toggle("on-dark", Boolean(word.current.closest(".dark-section, .cover-scroll, .part-divider") && !word.current.closest(".story-primer")));
    el.classList.add("open");
    const w = word.current.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, w.left + w.width / 2 - t.width / 2), window.innerWidth - t.width - 8);
    const top = w.top - t.height - 10 > 64 ? w.top - t.height - 8 : w.bottom + 8;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    // A fixed-position definition would drift on scroll, so close it instead.
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, { passive: true, once: true });
    return () => window.removeEventListener("scroll", close);
  }, [open]);

  return <span className="term" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button ref={word} type="button" className="term-word" aria-describedby={id} aria-expanded={open}
      onClick={() => setOpen(o => !o)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>{children ?? label}</button>
  </span>;
}
