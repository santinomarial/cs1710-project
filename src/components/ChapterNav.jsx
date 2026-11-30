import { useEffect, useRef, useState } from "react";
import "./ChapterNav.css";

const groups = [
  ["Opening", [["opening", "Who sponsors?"]]],
  ["Part 1 · The students", [["atlas", "Where they study"], ["fields", "What they study"], ["growth", "OPT growth"], ["opt-employers", "OPT employers"]]],
  ["Part 2 · The sponsors", [["employers", "Employer distribution"], ["industries", "Industries"], ["geography", "Sponsor states"], ["comparison", "Employers on both lists"]]],
  ["Part 3 · What it means", [["implications", "Policy implications"], ["sources", "Sources & methods"]]],
];

const chapters = groups.flatMap(([, entries]) => entries);

export default function ChapterNav() {
  const [active, setActive] = useState(chapters[0][0]);
  const [inside, setInside] = useState(true);
  const [open, setOpen] = useState(false);
  const rail = useRef(null);
  const toggle = useRef(null);
  const progress = useRef(null);

  useEffect(() => {
    const sections = chapters.map(([id]) => document.getElementById(id));
    let frame;
    const update = () => {
      frame = undefined;
      const boundary = rail.current.getBoundingClientRect().bottom + 20;
      const current = sections.findLast(section => section.getBoundingClientRect().top <= boundary);
      setActive(current?.id ?? chapters[0][0]);
      // Top links light up only while their section is on screen, not across the next Part's opener.
      setInside(Boolean(current) && current.getBoundingClientRect().bottom > boundary);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.current?.style.setProperty("--progress", max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    function schedule() {
      if (frame === undefined) frame = requestAnimationFrame(update);
    }
    // Chart controls can change a chapter's height without a scroll event.
    const observer = new ResizeObserver(schedule);
    sections.forEach(section => observer.observe(section));
    window.addEventListener("scroll", schedule, { passive: true });
    update();
    return () => {
      window.removeEventListener("scroll", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = event => { if (!rail.current.contains(event.target)) close(); };
    const escape = event => {
      if (event.key === "Escape") { close(); toggle.current.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("hashchange", close);
    // Scrolling the page away from the menu closes it, so it doesn't ride along over the story.
    const startY = window.scrollY;
    const scrolled = () => { if (Math.abs(window.scrollY - startY) > 60) close(); };
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      window.removeEventListener("scroll", scrolled);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("hashchange", close);
    };
  }, [open]);

  return <header className="story-rail" ref={rail}>
    <div className="rail-masthead">
      <a className="rail-brand" href="#top" onClick={() => setOpen(false)}>
        <i className="rail-mark" aria-hidden="true"/><span>Beyond the usual names</span>
      </a>
      <span className="rail-credit">Harvard CS1710</span>
      <nav className="quick-chapters" aria-label="Featured chapters">
        {[["atlas", "Students"], ["employers", "Sponsors"], ["implications", "What it means"], ["sources", "Sources"]].map(([id, label]) => <a key={id} href={`#${id}`} aria-current={inside && active === id ? "location" : undefined}>{label}</a>)}
      </nav>
      <button className="rail-toggle" ref={toggle} aria-expanded={open} aria-controls="chapter-menu" onClick={() => setOpen(!open)}>
        <span aria-hidden="true">{open ? "×" : "☰"}</span> Chapters <small>{chapters.findIndex(([id]) => id === active) + 1}/{chapters.length}</small>
      </button>
    </div>
    <i className="rail-progress" ref={progress} aria-hidden="true"/>
    <nav id="chapter-menu" className="rail-links" data-open={open} aria-label="Story chapters">
      {groups.map(([name,entries]) => <div className="rail-group" key={name}>
        <h2>{name}</h2>
        <ul>{entries.map(([id, label]) => <li key={id}><a href={`#${id}`} aria-current={active === id ? "location" : undefined}
          onClick={() => { if(open) {setOpen(false);document.getElementById(id)?.focus({preventScroll:true});} }}>
          {label}
        </a></li>)}</ul>
      </div>)}
    </nav>
  </header>;
}
