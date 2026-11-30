import { useEffect, useMemo, useRef, useState } from "react";
import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { places } from "../facts";
import { fmt } from "../canvas";

const SIZE = 600;
const countries = feature(world, world.objects.countries).features;
const HOME = "728"; // South Sudan
const DEST = "840"; // United States
const EARTH_KM = 6371;

/**
 * Santino's journey on an orthographic globe: it turns from Juba to the U.S. while the great-circle
 * route draws itself. Drag to spin it yourself.
 */
export default function Globe({ active }) {
  const [rot, setRot] = useState([-places.juba.lon, -places.juba.lat]);
  const [k, setK] = useState(0); // route progress 0–1
  const drag = useRef(null);
  const raf = useRef(0);
  const from = [places.juba.lon, places.juba.lat];
  const to = [places.lincoln.lon, places.lincoln.lat];
  const km = Math.round((geoDistance(from, to) * EARTH_KM) / 10) * 10;

  useEffect(() => {
    if (!active) { setK(0); setRot([-places.juba.lon, -places.juba.lat]); return undefined; }
    const mid = geoInterpolate(from, to);
    let t0 = 0;
    const loop = (t) => {
      if (!t0) t0 = t;
      const p = Math.min(1, Math.max(0, (t - t0 - 700) / 4200));
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const c = mid(e * 0.5); // end on the route midpoint, where Juba and Lincoln are both visible
      if (!drag.current) setRot([-c[0], -c[1] * 0.8]);
      setK(e);
      if (p < 1) raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const { path, projection } = useMemo(() => {
    const projection = geoOrthographic().scale(SIZE * 0.44).translate([SIZE / 2, SIZE / 2]).rotate(rot).clipAngle(90);
    return { projection, path: geoPath(projection) };
  }, [rot]);

  const route = useMemo(() => {
    const interp = geoInterpolate(from, to);
    const n = Math.max(2, Math.round(80 * k));
    return { type: "LineString", coordinates: Array.from({ length: n }, (_, i) => interp((i / (n - 1)) * k)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);

  const point = (p) => {
    const visible = geoDistance([p.lon, p.lat], [-rot[0], -rot[1]]) < Math.PI / 2;
    return visible ? projection([p.lon, p.lat]) : null;
  };
  const juba = point(places.juba);
  const lincoln = point(places.lincoln);

  const onDown = (e) => { drag.current = { x: e.clientX, y: e.clientY, r: rot }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e) => {
    if (!drag.current) return;
    const d = drag.current;
    setRot([d.r[0] + (e.clientX - d.x) * 0.35, Math.max(-60, Math.min(60, d.r[1] - (e.clientY - d.y) * 0.35))]);
  };
  const onUp = () => { drag.current = null; };

  return (
    <div className="viz-stage globe">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        role="img" aria-label={`Globe showing Santino's journey from Juba, South Sudan, to Lincoln, Nebraska: about ${fmt(km)} kilometres.`}>
        <defs>
          <radialGradient id="atmo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0.86" stopColor="#4f9bff" stopOpacity="0" />
            <stop offset="0.93" stopColor="#4f9bff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#4f9bff" stopOpacity="0" />
          </radialGradient>
          <filter id="route-glow"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE * 0.5} fill="url(#atmo)" />
        <path d={path({ type: "Sphere" })} fill="#0c0f14" stroke="rgba(236,235,230,0.25)" />
        <path d={path(geoGraticule10())} fill="none" stroke="rgba(236,235,230,0.07)" strokeDasharray="1 3" />
        {countries.map((c) => (
          <path key={c.id ?? c.properties.name} d={path(c) || undefined}
            fill={c.id === HOME ? "#4f9bff" : c.id === DEST ? "rgba(236,235,230,0.26)" : "rgba(236,235,230,0.1)"}
            stroke="rgba(236,235,230,0.22)" strokeWidth="0.4" />
        ))}
        <path d={path(route) || undefined} fill="none" stroke="#4f9bff" strokeWidth="5" opacity="0.5" filter="url(#route-glow)" />
        <path d={path(route) || undefined} fill="none" stroke="#ecebe6" strokeWidth="1.6" strokeDasharray="5 4" />
        {juba && (
          <g transform={`translate(${juba[0]},${juba[1]})`}>
            <circle r="5" fill="#4f9bff" />
            <circle r="12" fill="none" stroke="#4f9bff" opacity="0.6"><animate attributeName="r" values="5;18;5" dur="2.4s" repeatCount="indefinite" /></circle>
            <text x="10" y="-10" fill="#ecebe6" style={{ font: "500 12px var(--mono)", letterSpacing: "0.14em" }}>JUBA</text>
          </g>
        )}
        {lincoln && k > 0.95 && (
          <g transform={`translate(${lincoln[0]},${lincoln[1]})`}>
            <circle r="5" fill="#ecebe6" />
            <text x="10" y="-10" fill="#ecebe6" style={{ font: "500 12px var(--mono)", letterSpacing: "0.14em" }}>LINCOLN, NE</text>
          </g>
        )}
      </svg>
      <div className="globe-cap">
        <span className="stat-sm">{fmt(km * Math.min(1, k * 1.02))} km</span>
        <span className="label">Juba → Lincoln, as the crow flies · <b>drag to spin</b></span>
      </div>
    </div>
  );
}
