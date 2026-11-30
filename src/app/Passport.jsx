import { useId, useMemo, useRef } from "react";
import Portrait from "./Portrait";

function hypotrochoid(cx, cy, R, r, d, scale, steps = 1400) {
  const turns = r / gcd(Math.round(R), Math.round(r));
  let path = "";
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2 * turns;
    const x = cx + scale * ((R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t));
    const y = cy + scale * ((R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t));
    path += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return path;
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }

function Guilloche({ tint, seed }) {
  const paths = useMemo(() => {
    const k = seed * 0.7;
    return [
      hypotrochoid(108, 30, 50, 13 + (seed % 3), 22 + k, 0.62),
      hypotrochoid(108, 30, 47, 11 + (seed % 2), 30, 0.5),
      hypotrochoid(20, 92, 60, 17, 26, 0.55),
    ];
  }, [seed]);
  const waves = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    let d = "";
    for (let x = 0; x <= 142; x += 2) d += `${x ? "L" : "M"}${x} ${(48 + i * 3.6 + Math.sin(x / 9 + i * 0.7 + seed) * 2.2).toFixed(2)}`;
    return d;
  }), [seed]);
  return (
    <svg className="pp-guilloche" viewBox="0 0 142 100" preserveAspectRatio="none" aria-hidden="true">
      {waves.map((d, i) => <path key={i} d={d} stroke={tint} strokeOpacity="0.09" strokeWidth="0.25" fill="none" />)}
      {paths.map((d, i) => <path key={`g${i}`} d={d} stroke={tint} strokeOpacity={i === 2 ? 0.1 : 0.2} strokeWidth="0.18" fill="none" />)}
    </svg>
  );
}

/**
 * An entry/exit stamp in the style of a U.S. port-of-entry stamp (not a copy of one): double frame,
 * port code, date, class, worn ink. `bright` is for the dark story pages.
 */
export function Stamp({ person, className = "", bright = false }) {
  const id = useId().replace(/:/g, "");
  const s = person.stampInfo;
  const ink = s.kind === "admitted" ? (bright ? "#4f9bff" : "#2b4fb3") : (bright ? "#ff4b2b" : "#b5281a");
  return (
    <svg viewBox="0 0 220 150" className={className} role="img" aria-label={`Stamp: ${s.word}, ${s.port}, ${s.date}`}>
      <defs>
        <filter id={`ink${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={person.id.length} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="d" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.25" result="holes" />
          <feComposite in="d" in2="holes" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#ink${id})`} fill="none" stroke={ink}>
        <path d="M14 6 H206 L214 14 V136 L206 144 H14 L6 136 V14 Z" strokeWidth="4" />
        <rect x="16" y="16" width="188" height="118" strokeWidth="1.4" />
        <line x1="16" y1="44" x2="204" y2="44" strokeWidth="1.4" />
        <line x1="16" y1="104" x2="204" y2="104" strokeWidth="1.4" />
        <line x1="82" y1="104" x2="82" y2="134" strokeWidth="1.4" />
        <line x1="150" y1="104" x2="150" y2="134" strokeWidth="1.4" />
        <g fill={ink} stroke="none" style={{ font: "700 12px var(--mono)", letterSpacing: "0.18em" }}>
          <text x="110" y="35" textAnchor="middle">U.S. IMMIGRATION</text>
          <text x="110" y={s.word.length > 9 ? 83 : 86} textAnchor="middle" style={{ font: `800 ${s.word.length > 9 ? 23 : 30}px var(--mono)`, letterSpacing: "0.08em" }}>{s.word}</text>
          <text x="49" y="124" textAnchor="middle" style={{ font: "700 13px var(--mono)" }}>{s.port}</text>
          <text x="116" y="124" textAnchor="middle" style={{ font: "700 10.5px var(--mono)", letterSpacing: "0.06em" }}>{s.date}</text>
          <text x="177" y="124" textAnchor="middle" style={{ font: "700 11px var(--mono)", letterSpacing: "0.04em" }}>{s.cls}</text>
          <text x="30" y="57" style={{ font: "700 8px var(--mono)", letterSpacing: "0.2em" }}>★ ★ ★</text>
          <text x="190" y="57" textAnchor="end" style={{ font: "700 8px var(--mono)", letterSpacing: "0.1em" }}>{s.officer}</text>
        </g>
      </g>
    </svg>
  );
}

const mrz = (p) => [
  `P<${p.code}${p.name.toUpperCase()}`.padEnd(44, "<"),
  `${p.code}F1${"0".repeat(5)}${p.id.length}<STATUS<PENDING`.padEnd(42, "<") + "06",
];

export default function Passport({ person, index, done, next, scanning, onOpen }) {
  const ref = useRef(null);
  const move = (e) => {
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    el.style.setProperty("--tilt-y", `${(x - 0.5) * 14}deg`);
    el.style.setProperty("--tilt-x", `${(0.5 - y) * 10}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const leave = () => {
    ref.current?.style.setProperty("--tilt-x", "0deg");
    ref.current?.style.setProperty("--tilt-y", "0deg");
  };
  const [l1, l2] = mrz(person);
  return (
    <div className={`pp-wrap ${done ? "is-done" : ""} ${next ? "is-next" : ""}`}>
      <button
        ref={ref}
        type="button"
        className={`pp ${scanning ? "is-scanning" : ""}`}
        style={{ "--page": person.page, "--tint": person.tint, "--glow": person.glow }}
        onPointerMove={move}
        onPointerLeave={leave}
        onClick={onOpen}
        aria-label={`Open ${person.name}'s story${done ? " again (viewed)" : ""}: ${person.born}, ${person.country}`}
      >
        <span className="pp-inner">
          <Guilloche tint={person.tint} seed={index + 2} />
          <div className="pp-head">
            <span>PASSPORT · PASSEPORT</span>
            <b>{person.country.toUpperCase()}</b>
          </div>
          <div className="pp-body">
            <div className="pp-photo"><Portrait person={person} /></div>
            <dl className="pp-fields">
              <div><dt>Type / Code</dt><dd>P · {person.code}</dd></div>
              <div><dt>Name</dt><dd>{person.name}</dd></div>
              <div><dt>Nationality</dt><dd>{person.nationality}</dd></div>
              <div><dt>Place of birth</dt><dd>{person.born}</dd></div>
              <div><dt>U.S. degree</dt><dd>{person.study}</dd></div>
            </dl>
            <div className="pp-side">
              <div className="pp-ghost"><Portrait person={person} ghost /></div>
              <Stamp person={person} className="pp-stamp" />
            </div>
          </div>
          <div className="pp-mrz" aria-hidden="true">{l1}<br />{l2}</div>
          <div className="pp-holo" />
          <div className="pp-veil" />
          <div className="pp-scan" />
        </span>
      </button>
      <div className="pp-caption">
        <span className="label">0{index + 1} · <b>{person.born}</b></span>
        {done ? <span className="label viewed-tag">Viewed</span> : <span className="try">Click to open</span>}
      </div>
    </div>
  );
}
