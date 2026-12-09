/**
 * The product idea as a background: one timeline that forks into three.
 * Pure SVG + CSS. Travelling sparks are hidden for reduced-motion users.
 */
const PATHS = [
  { d: "M 860 470 C 980 470, 1060 300, 1240 230 S 1480 120, 1600 90", color: "#f9c74f", dur: "6s" },
  { d: "M 860 470 C 980 470, 1080 400, 1260 420 S 1480 330, 1600 350", color: "#4cc9f0", dur: "7.5s" },
  { d: "M 860 470 C 980 470, 1100 520, 1280 520 S 1500 560, 1600 560", color: "#ff5a5f", dur: "9s" },
];

export default function Timelines() {
  return (
    <svg
      aria-hidden="true"
      className="timelines-mask pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
      viewBox="0 0 1600 600"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <filter id="glow" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="trunk" x1="0" x2="1">
          <stop offset="0" stopColor="#f2efe8" stopOpacity="0" />
          <stop offset="1" stopColor="#f2efe8" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      {/* the single past */}
      <path d="M 0 470 L 860 470" stroke="url(#trunk)" strokeWidth="2" fill="none" className="timeline-draw" />
      <circle cx="860" cy="470" r="5" fill="#f2efe8" className="timeline-fork" />

      {/* three futures */}
      {PATHS.map((p, i) => (
        <g key={p.color} filter="url(#glow)">
          <path
            id={`tl-${i}`}
            d={p.d}
            stroke={p.color}
            strokeWidth="2"
            strokeOpacity="0.55"
            fill="none"
            pathLength={1}
            className="timeline-draw"
            style={{ animationDelay: `${0.6 + i * 0.25}s` }}
          />
          <g className="hidden motion-safe:inline">
            <circle r="3.5" fill={p.color}>
              <animateMotion dur={p.dur} repeatCount="indefinite" begin={`${1.8 + i * 0.4}s`}>
                <mpath href={`#tl-${i}`} />
              </animateMotion>
            </circle>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Compact fork for phones, shown under the hero buttons. */
export function MiniFork() {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 90" className="mt-8 h-20 w-full sm:hidden">
      <path d="M 0 45 L 110 45" stroke="#f2efe8" strokeOpacity="0.4" strokeWidth="2" fill="none" />
      <circle cx="110" cy="45" r="4" fill="#f2efe8" className="timeline-fork" />
      <path d="M 110 45 C 170 45, 220 10, 360 6" stroke="#f9c74f" strokeWidth="2" fill="none" pathLength={1} className="timeline-draw" />
      <path d="M 110 45 C 170 45, 230 40, 360 42" stroke="#4cc9f0" strokeWidth="2" fill="none" pathLength={1} className="timeline-draw" style={{ animationDelay: "0.2s" }} />
      <path d="M 110 45 C 170 45, 230 80, 360 84" stroke="#ff5a5f" strokeWidth="2" fill="none" pathLength={1} className="timeline-draw" style={{ animationDelay: "0.4s" }} />
    </svg>
  );
}
