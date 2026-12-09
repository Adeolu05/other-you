import { UNIVERSES } from "@/lib/personas";

// Shapes only: these hint at the result. No numbers are shown until a real wallet loads.
const SHAPES = {
  reality: "M0 30 L20 32 L40 28 L60 31 L80 29 L100 30",
  diamond: "M0 30 L20 26 L40 34 L60 14 L80 22 L100 8",
  oracle: "M0 30 L20 24 L40 20 L60 12 L80 8 L100 4",
};

export default function GhostCards() {
  return (
    <div aria-hidden="true" className="relative hidden h-[22rem] w-80 lg:block">
      {UNIVERSES.map((u, i) => (
        <div
          key={u.key}
          className="ghost-card absolute w-72 rounded-3xl border border-[#f2efe8]/10 bg-[#141413]/80 p-5 backdrop-blur"
          style={{ top: `${i * 6.5}rem`, left: `${i * 1.5}rem`, animationDelay: `${i * 0.9}s` }}
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: u.color }} />
            <span className="text-sm font-medium" style={{ color: u.color }}>
              {u.name}
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className="font-serif text-3xl text-[#f2efe8]/40">$ ? ? ?</span>
            <svg viewBox="0 0 100 40" className="h-8 w-24">
              <path d={SHAPES[u.key]} fill="none" stroke={u.color} strokeWidth="2.5" strokeOpacity="0.8" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}
