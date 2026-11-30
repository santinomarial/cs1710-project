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
      {waves.map((d, i) => <path key={i} d={d} stroke={tint} strokeOpacity="0.07" strokeWidth="0.25" fill="none" />)}
      {paths.map((d, i) => <path key={`g${i}`} d={d} stroke={tint} strokeOpacity={i === 2 ? 0.08 : 0.16} strokeWidth="0.18" fill="none" />)}
    </svg>
  );
}

export function Stamp({ text, tone = "alarm", sub = "U.S. IMMIGRATION", className = "", bright = false }) {
  const id = useId().replace(/:/g, "");
  const color = tone === "sig" ? (bright ? "#c8ff35" : "#5f8500") : (bright ? "#ff4b2b" : "#c8321b");
  return (
    <svg viewBox="0 0 120 120" className={className} aria-label={`Stamp: ${text}`} role="img">
      <defs><path id={`arc${id}`} d="M13 60 A47 47 0 0 1 107 60" /></defs>
      <g fill="none" stroke={color} strokeWidth="2.4" opacity="0.92">
        <circle cx="60" cy="60" r="57" />
        <circle cx="60" cy="60" r="42" strokeWidth="1" />
      </g>
      <text fill={color} style={{ font: "600 7.6px var(--mono)", letterSpacing: "0.24em" }}>
        <textPath href={`#arc${id}`} startOffset="50%" textAnchor="middle">{sub}</textPath>
      </text>
      <rect x="6" y="50" width="108" height="22" fill={color} />
      <text x="60" y="65.5" textAnchor="middle" fill={bright ? "#07080a" : "#f4f1ea"} style={{ font: "700 10.5px var(--mono)", letterSpacing: "0.14em" }}>
        {text.toUpperCase()}
      </text>
      <text x="60" y="90" textAnchor="middle" fill={color} style={{ font: "600 8px var(--mono)", letterSpacing: "0.2em" }}>★ ★ ★</text>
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
        style={{ "--page": person.page, "--tint": person.tint }}
        onPointerMove={move}
        onPointerLeave={leave}
        onClick={onOpen}
        aria-label={`Open ${person.name}'s story${done ? " again" : ""}: ${person.born}, ${person.country}`}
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
            <Stamp text={person.stamp} tone={person.tone} className="pp-stamp" />
          </div>
        </div>
        <div className="pp-mrz" aria-hidden="true">{l1}<br />{l2}</div>
        <div className="pp-holo" />
        <div className="pp-scan" />
        </span>
      </button>
      <div className="pp-caption">
        <span className="label">0{index + 1} · <b>{person.born}</b></span>
        <span className="label">{done ? <b>Viewed</b> : next ? <span className="sig">Open</span> : "Unopened"}</span>
      </div>
    </div>
  );
}
