import { useId } from "react";

// Head-and-shoulders passport photographs, drawn as vectors (viewBox 100 x 128).
const HAIR = {
  // Black, thick, swept up and back with a soft wave.
  swept: (c) => (
    <>
      <path d="M28.6 54 C26.6 36 33 21.5 47.5 19.6 C57.5 18.3 67.6 21.8 71 31.5 C73.4 38.6 72.6 46 71.2 54 C70 45.6 67.4 39.6 61.6 36.6 C55 35.4 46.6 36.4 39.6 34.6 C34.6 38.4 30.8 45.2 28.6 54 Z" fill={c} />
      <path d="M37.5 34.8 C42 26.6 53.8 24.4 62.8 29.6 C66 31.6 67.4 34.4 67.6 37 C63.4 33 56.6 31.2 49.4 32.2 C44.8 32.8 40.8 34 37.5 34.8 Z" fill={c} />
      <path d="M44 27 C50 24.4 58 25 63 28.2" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </>
  ),
  // Brown, tousled, side part.
  tousled: (c) => (
    <>
      <path d="M29.2 51.6 C27.8 35 35 22.6 49.4 21.6 C62.6 20.8 71.6 29 71.4 42.6 L71 52.2 C69.8 44 67.6 38.2 62.6 34.8 C57 37.8 46.4 37 38.4 33.8 C34 37.6 30.8 43.6 29.2 51.6 Z" fill={c} />
      <path d="M36.8 34.4 C43 30.4 53 30.2 61.2 34.4 C66.4 37 68.4 40.6 69.2 44.4 C65.4 39.6 59.6 36.8 52.2 36.2 C46.6 35.8 41 35.6 36.8 34.4 Z" fill={c} />
      <path d="M41 28.6 C47 25.4 55 25.6 61.6 29.2 M46 31 C51 29.2 56 29.6 60 31.6" stroke="#f2d2a4" strokeOpacity="0.28" strokeWidth="0.9" fill="none" strokeLinecap="round" />
    </>
  ),
  // Black, short and close-cropped with a clean hairline.
  cropped: (c) => (
    <>
      <path d="M30.4 47.6 C29.8 33 38 23.8 50 23.8 C62 23.8 70.2 33 69.6 47.6 C68.4 40.6 64.6 35 58.6 33.2 C54.6 32.2 45.4 32.2 41.4 33.2 C35.4 35 31.6 40.6 30.4 47.6 Z" fill={c} />
      <path d="M33 40 C38 30 62 30 67 40" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="5" fill="none" />
    </>
  ),
};

export default function Portrait({ person, ghost = false }) {
  const id = useId().replace(/:/g, "");
  const { skin, hair, hairStyle, shirt, eye } = person.look;
  return (
    <svg viewBox="0 0 100 128" role={ghost ? undefined : "img"} aria-label={ghost ? undefined : `Passport photograph of ${person.name}`} aria-hidden={ghost || undefined}>
      <defs>
        <linearGradient id={`bg${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e4e2dc" />
          <stop offset="1" stopColor="#c9c7c0" />
        </linearGradient>
        <linearGradient id={`shade${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.16" />
          <stop offset="0.38" stopColor="#000" stopOpacity="0" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
        <radialGradient id={`light${id}`} cx="0.42" cy="0.36" r="0.55">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <pattern id={`dots${id}`} width="1.6" height="1.6" patternUnits="userSpaceOnUse">
          <circle cx="0.8" cy="0.8" r="0.32" fill="#000" fillOpacity="0.09" />
        </pattern>
        <clipPath id={`head${id}`}>
          <path d="M50 25 C63 25 70 35 70 50 C70 62 67 72 61 79 C57 83.5 53.5 85 50 85 C46.5 85 43 83.5 39 79 C33 72 30 62 30 50 C30 35 37 25 50 25 Z" />
        </clipPath>
      </defs>
      <rect width="100" height="128" fill={`url(#bg${id})`} />
      {/* shoulders, jacket, shirt */}
      <path d="M0 128 L0 113 C5 101 21 95.5 33.5 92.4 L42 90.2 L58 90.2 L66.5 92.4 C79 95.5 95 101 100 113 L100 128 Z" fill={shirt} />
      <path d="M42 90.2 L50 108 L58 90.2 L55.4 89 L50 99 L44.6 89 Z" fill="#eeede8" />
      <path d="M33.5 92.4 L44 112 L42 90.2 Z M66.5 92.4 L56 112 L58 90.2 Z" fill="#000" fillOpacity="0.18" />
      {/* neck */}
      <path d="M41.5 71 L41.5 91 C45.5 96 54.5 96 58.5 91 L58.5 71 Z" fill={skin.shade} />
      <path d="M41.5 80 C45 86 55 86 58.5 80 L58.5 76 C55 81 45 81 41.5 76 Z" fill="#000" fillOpacity="0.14" />
      {/* ears */}
      <ellipse cx="30.6" cy="57" rx="3.4" ry="6.4" fill={skin.shade} />
      <ellipse cx="69.4" cy="57" rx="3.4" ry="6.4" fill={skin.shade} />
      {/* face */}
      <path d="M50 25 C63 25 70 35 70 50 C70 62 67 72 61 79 C57 83.5 53.5 85 50 85 C46.5 85 43 83.5 39 79 C33 72 30 62 30 50 C30 35 37 25 50 25 Z" fill={skin.base} />
      <g clipPath={`url(#head${id})`}>
        <rect x="28" y="24" width="44" height="62" fill={`url(#shade${id})`} />
        <rect x="28" y="24" width="44" height="62" fill={`url(#light${id})`} />
        <path d="M33 70 C38 82 46 86 50 86 C54 86 62 82 67 70 C63 78 57 82.5 50 82.5 C43 82.5 37 78 33 70 Z" fill="#000" fillOpacity="0.1" />
        {person.look.stubble && <path d="M36 66 C39 79 45 84.5 50 84.5 C55 84.5 61 79 64 66 C60 71.5 57 72.6 54 71.4 C51.6 70.6 48.4 70.6 46 71.4 C43 72.6 40 71.5 36 66 Z" fill={hair} fillOpacity="0.22" />}
      </g>
      {/* brows */}
      <path d="M37.6 49.2 C40.6 47 44.4 46.8 47.2 48" stroke={hair} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      <path d="M52.8 48 C55.6 46.8 59.4 47 62.4 49.2" stroke={hair} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      {/* eyes */}
      {[42.6, 57.4].map((x) => (
        <g key={x}>
          <path d={`M${x - 3.4} 54.4 C${x - 1.6} 52.4 ${x + 1.6} 52.4 ${x + 3.4} 54.4 C${x + 1.6} 55.8 ${x - 1.6} 55.8 ${x - 3.4} 54.4 Z`} fill="#efe9e1" />
          <circle cx={x} cy="54.3" r="1.45" fill={eye} />
          <circle cx={x + 0.5} cy="53.8" r="0.38" fill="#fff" fillOpacity="0.85" />
          <path d={`M${x - 3.6} 54.2 C${x - 1.6} 51.9 ${x + 1.6} 51.9 ${x + 3.6} 54.2`} stroke="#1a120d" strokeWidth="0.75" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {/* nose */}
      <path d="M50.4 55.5 C50 59.8 48.8 63.4 47.6 65.4 C48.8 66.9 51.4 67.1 52.8 66" stroke={skin.dark} strokeWidth="0.95" fill="none" strokeLinecap="round" />
      <path d="M46.4 65.6 C47.4 67.2 52.8 67.4 54 65.6" stroke={skin.dark} strokeOpacity="0.5" strokeWidth="0.7" fill="none" strokeLinecap="round" />
      {/* mouth */}
      <path d="M44.4 72.6 C47.2 71.6 52.8 71.6 55.6 72.6 C53 74.9 47 74.9 44.4 72.6 Z" fill={skin.lip} />
      <path d="M44.4 72.6 C47.4 73.6 52.6 73.6 55.6 72.6" stroke={skin.dark} strokeWidth="0.6" fill="none" strokeLinecap="round" />
      {HAIR[hairStyle](hair)}
      <rect width="100" height="128" fill={`url(#dots${id})`} />
    </svg>
  );
}
