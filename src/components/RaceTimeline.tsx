"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";

export type TLEvent = { date: string; title: string; short?: string; lane: string; key?: boolean; future?: boolean; href: string };
export type TLEstimate = { who: string; claim: string; from: number; to: number; kind: string; href: string };

const LANES = [
  { key: "crypto", label: "Crypto efforts" },
  { key: "threat", label: "Quantum hardware and attack estimates" },
  { key: "policy", label: "Standards and government deadlines" },
];
const TODAY = 2026 + (340 / 365);

function toYear(d: string) {
  const [y, m = "7", day = "15"] = d.split("-");
  return +y + (+m - 1) / 12 + (+day - 1) / 365;
}
function fmtDate(d: string) {
  const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [y, m, day] = d.split("-");
  if (!m) return y;
  return day ? `${M[+m - 1]} ${+day}, ${y}` : `${M[+m - 1]} ${y}`;
}

export default function RaceTimeline({ events, estimates }: { events: TLEvent[]; estimates: TLEstimate[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [vw, setVw] = useState(1100);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setVw(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const w = Math.max(vw, 860);
  useEffect(() => {
    const el = scroller.current;
    if (el && w > vw) el.scrollLeft = (w - vw) * 0.55;
  }, [w, vw]);

  const laneH = 140;
  const top = 26;
  const estRow = 20;
  const estTop = top + LANES.length * laneH + 34;
  const h = estTop + estimates.length * estRow + 16;
  const x = useMemo(() => scaleLinear().domain([2010, 2024, 2026, 2027.25, 2040]).range([8, w * 0.12, w * 0.26, w * 0.5, w - 12]), [w]);
  const fs = 12.5;

  const placed = useMemo(() => {
    return LANES.map((lane, li) => {
      const base = top + li * laneH + laneH - 22;
      const evs = events.map((e, i) => ({ ...e, i, xx: x(toYear(e.date)) })).filter((e) => e.lane === lane.key).sort((a, b) => a.xx - b.xx);
      // stack dots that collide: up to 6 high, then wrap into columns toward the past
      const dots: { i: number; cx: number; cy: number }[] = [];
      let anchorX = -99, k = 0;
      for (const e of evs) {
        if (e.xx - anchorX < 6) k++; else { k = 0; anchorX = e.xx; }
        const col = Math.floor(k / 6), row = k % 6;
        dots.push({ i: e.i, cx: anchorX - col * 8, cy: base - row * 8 });
      }
      // labels for key events, tiered upward
      const tiers: [number, number][][] = [[], [], [], []];
      const labels: { i: number; x: number; y: number; dotY: number; text: string }[] = [];
      for (const e of evs.filter((e) => e.key && e.short)) {
        const text = e.short!;
        const tw = text.length * fs * 0.48 + 8;
        const l = e.xx - 3, r = l + tw;
        let t = tiers.findIndex((iv) => iv.every(([a, b]) => r < a || l > b));
        if (t < 0) continue;
        tiers[t].push([l, r]);
        const d = dots.find((d) => d.i === e.i)!;
        labels.push({ i: e.i, x: d.cx, y: base - 60 - t * 17, dotY: d.cy, text });
      }
      return { lane, li, dots, labels };
    });
  }, [events, x]);

  const yearTicks = [2010, 2015, 2020, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038, 2039];
  const he = hover != null ? events[hover] : null;
  const heX = he ? x(toYear(he.date)) : 0;

  return (
    <div>
      <div ref={scroller} className="relative overflow-x-auto overflow-y-visible pb-2 [scrollbar-width:thin]">
        <div className="relative" style={{ width: w }} onMouseLeave={() => setHover(null)}>
          <svg width={w} height={h} role="img" aria-label="Timeline from 2010 to 2039 with crypto efforts, threat milestones, deadlines and Q-Day estimates" className="block">
            <defs>
              <pattern id="hatch-est" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="6" stroke="var(--warn)" strokeWidth="2.5" />
              </pattern>
            </defs>
            {/* future shade */}
            <rect x={x(TODAY)} y={top} width={w - x(TODAY)} height={h - top} fill="var(--panel)" opacity={0.55} />
            {yearTicks.map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={top} y2={h - 8} stroke="var(--rule)" strokeOpacity={t === 2024 ? 1 : 0.55} strokeDasharray={t === 2024 ? "3 3" : undefined} />
                <text x={x(t) + 3} y={estTop - 14} className="data" fontSize={11.5} fill="var(--ink-3)">{t === 2010 ? "2010" : t >= 2024 ? `’${String(t).slice(2)}` : t}</text>
              </g>
            ))}
            {placed.map(({ lane, li, dots, labels }) => (
              <g key={lane.key}>
                <line x1={0} x2={w} y1={top + li * laneH} y2={top + li * laneH} stroke="var(--rule)" />
                <text x={8} y={top + li * laneH + 16} className="data" fontSize={fs} fill="var(--ink-2)">{lane.label}</text>
                {labels.map((l) => (
                  <g key={l.i} className="cursor-pointer" onMouseEnter={() => setHover(l.i)}>
                    <line x1={l.x} x2={l.x} y1={l.y + 3} y2={l.dotY - 5} stroke="var(--ink-3)" strokeWidth={1} />
                    <text x={l.x - 3} y={l.y} className="data" fontSize={fs} fill="var(--ink)" fontWeight={500}>{l.text}</text>
                  </g>
                ))}
                {dots.map((d) => {
                  const e = events[d.i];
                  return (
                    <a key={d.i} href={e.href} target={e.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"
                      onMouseEnter={() => setHover(d.i)} onFocus={() => setHover(d.i)} aria-label={`${fmtDate(e.date)}: ${e.title}`}>
                      <circle cx={d.cx} cy={d.cy} r={9} fill="transparent" />
                      <circle cx={d.cx} cy={d.cy} r={hover === d.i ? 5 : 3.6}
                        fill={e.future ? "var(--paper)" : "var(--ink)"} stroke="var(--ink)" strokeWidth={e.future ? 1.6 : 0} />
                    </a>
                  );
                })}
              </g>
            ))}
            <line x1={0} x2={w} y1={top + LANES.length * laneH} y2={top + LANES.length * laneH} stroke="var(--rule)" />
            {/* today */}
            <line x1={x(TODAY)} x2={x(TODAY)} y1={20} y2={h - 8} stroke="var(--ink)" strokeWidth={1.5} />
            <text x={x(TODAY)} y={14} textAnchor="middle" className="data" fontSize={fs} fontWeight={600} fill="var(--ink)">Today</text>
            {/* estimates */}
            <text x={x(2010)} y={estTop + 4} className="data" fontSize={fs} fill="var(--ink-2)">When Q-Day could arrive, by who says so</text>
            {estimates.map((e, i) => {
              const y = estTop + 14 + i * estRow;
              const x0 = x(e.from), x1 = x(e.to + 1);
              const ai = e.kind === "ai";
              return (
                <a key={i} href={e.href} target="_blank" rel="noreferrer" aria-label={`${e.who}: ${e.claim}`}>
                  <rect x={x0} y={y - 4} width={Math.max(x1 - x0, 6)} height={8} rx={2}
                    fill={ai ? "url(#hatch-est)" : "var(--warn)"} opacity={ai ? 1 : 0.85} />
                  <text x={x1 > w - 330 ? x0 - 6 : x1 + 6} textAnchor={x1 > w - 330 ? "end" : "start"} y={y + 4} className="data" fontSize={fs} fill="var(--ink)">
                    {e.who}<tspan fill="var(--ink-2)">: {e.claim}</tspan>
                  </text>
                </a>
              );
            })}
          </svg>
          {he && (
            <div className="data pointer-events-none absolute z-20 w-[280px] rounded-[4px] border border-rule bg-paper p-3 text-[13px] leading-snug shadow-[0_6px_24px_-12px_rgba(0,0,0,0.35)]"
              style={{ left: Math.min(Math.max(heX - 140, 0), w - 284), top: top + (["crypto", "threat", "policy"].indexOf(he.lane) + 1) * laneH - 10 }}>
              <div className="text-ink-2">{fmtDate(he.date)}{he.future ? " (planned)" : ""}</div>
              <div className="mt-1 text-ink">{he.title}</div>
            </div>
          )}
        </div>
      </div>
      <div className="data mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-ink-2">
        <span className="inline-flex items-center gap-2"><svg width="10" height="10"><circle cx="5" cy="5" r="3.6" fill="var(--ink)" /></svg>Happened</span>
        <span className="inline-flex items-center gap-2"><svg width="10" height="10"><circle cx="5" cy="5" r="3.6" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.6" /></svg>Planned or target</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block h-2 w-5 rounded-[2px] bg-warn opacity-85" />Quantum hardware estimate</span>
        <span className="inline-flex items-center gap-2"><svg width="20" height="8"><rect width="20" height="8" rx="2" fill="url(#hatch-est)" /></svg>AI-found shortcut (speculative)</span>
        <span>2010 to 2024 is compressed</span>
      </div>
    </div>
  );
}
