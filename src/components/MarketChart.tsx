"use client";
import { useState } from "react";
import { scaleLinear, scaleTime } from "d3-scale";
import { line } from "d3-shape";
import { useWidth } from "./useWidth";

type Pt = { t: string; v: number };
type Mark = { date: string; label: string };

export default function MarketChart({ series, marks }: { series: Pt[]; marks: Mark[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(800);
  const [hi, setHi] = useState<number | null>(null);
  const h = 300, m = { t: 58, r: 16, b: 26, l: 52 };
  const d = series.map((p) => ({ ...p, date: new Date(p.t + "T00:00:00Z") }));
  const x = scaleTime().domain([d[0].date, d.at(-1)!.date]).range([m.l, w - m.r]);
  const vs = d.map((p) => p.v);
  const y = scaleLinear().domain([Math.floor(Math.min(...vs) / 5000) * 5000, Math.ceil(Math.max(...vs) / 5000) * 5000]).range([h - m.b, m.t]);
  const path = line<(typeof d)[number]>().x((p) => x(p.date)).y((p) => y(p.v))(d) ?? "";
  const ticks = y.ticks(4);
  const hp = hi != null ? d[hi] : null;
  const onMove = (ev: React.PointerEvent<SVGSVGElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    const t = x.invert(ev.clientX - r.left).getTime();
    let best = 0;
    d.forEach((p, i) => { if (Math.abs(p.date.getTime() - t) < Math.abs(d[best].date.getTime() - t)) best = i; });
    setHi(best);
  };
  const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fd = (dt: Date) => `${M[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
  return (
    <div ref={ref} className="relative">
      <svg width={w} height={h} onPointerMove={onMove} onPointerLeave={() => setHi(null)} role="img" aria-label="Bitcoin price over the last 60 days with quantum news events marked" className="touch-pan-y">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end" className="data" fontSize={11.5} fill="var(--ink-3)">${(t / 1000).toFixed(0)}k</text>
          </g>
        ))}
        {x.ticks(w < 600 ? 4 : 8).map((t) => (
          <text key={+t} x={x(t)} y={h - 8} textAnchor="middle" className="data" fontSize={11.5} fill="var(--ink-3)">{fd(t)}</text>
        ))}
        {marks.map((mk, i) => {
          const mx = x(new Date(mk.date + "T12:00:00Z"));
          return (
            <g key={i}>
              <line x1={mx} x2={mx} y1={m.t - 46 + i * 15} y2={h - m.b} stroke="var(--warn)" strokeWidth={1} strokeDasharray="3 3" />
              <text x={mx - 4} y={m.t - 42 + i * 15} textAnchor="end" className="data" fontSize={12} fill="var(--warn)">{mk.label}</text>
            </g>
          );
        })}
        <path d={path} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
        {hp && (
          <g>
            <line x1={x(hp.date)} x2={x(hp.date)} y1={m.t} y2={h - m.b} stroke="var(--ink-3)" />
            <circle cx={x(hp.date)} cy={y(hp.v)} r={4.5} fill="var(--ink)" stroke="var(--paper)" strokeWidth={2} />
          </g>
        )}
      </svg>
      {hp && (
        <div className="data pointer-events-none absolute rounded-[4px] border border-rule bg-paper px-2.5 py-1.5 text-[13px] shadow-[0_6px_24px_-12px_rgba(0,0,0,0.35)]"
          style={{ left: Math.min(x(hp.date) + 10, w - 130), top: y(hp.v) - 44 }}>
          <span className="text-ink-2">{fd(hp.date)}</span> <span className="font-semibold">${Math.round(hp.v).toLocaleString("en-US")}</span>
        </div>
      )}
    </div>
  );
}
