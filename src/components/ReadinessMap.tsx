"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { scaleLog } from "d3-scale";

export type MapPoint = {
  slug: string; name: string; ticker: string | null; stage: number | null; value: number | null;
  stageLabel: string; note: string; category: string;
};

const ROWS: { key: number | null; label: string }[] = [
  { key: 5, label: "5  Live on mainnet" },
  { key: 4, label: "4  Testnet or implementation" },
  { key: 3, label: "3  Formal proposal" },
  { key: 2, label: "2  Research or discussion" },
  { key: 1, label: "1  No public plan" },
  { key: null, label: "Not yet assessed" },
];
const DANGER_VALUE = 1e10;

function fmt(n: number) {
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(n >= 1e11 ? 0 : 1)}B`;
  return `$${(n / 1e6).toFixed(0)}M`;
}

export default function ReadinessMap({ points }: { points: MapPoint[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1100);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  const mobile = w < 640;
  const rowH = mobile ? 74 : 84;
  const top = 8;
  const axisH = 30;
  const padR = mobile ? 14 : 30;
  const padL = mobile ? 10 : 16;
  const h = top + ROWS.length * rowH + axisH;
  const x = useMemo(() => scaleLog().domain([8e7, 2e12]).range([padL, w - padR]).clamp(true), [w, padL, padR]);
  const fs = mobile ? 12 : 13;
  const charW = fs * 0.5;

  const layout = useMemo(() => {
    const out: Record<string, { cx: number; cy: number; lx: number; ly: number; anchor: "start" | "middle" | "end"; label: string }> = {};
    const labels: Record<string, string> = {};
    ROWS.forEach((row, ri) => {
      const cy = top + ri * rowH + rowH * 0.58;
      const pts = points.filter((p) => p.stage === row.key && p.value != null).sort((a, b) => a.value! - b.value!);
      const rowLabelW = (ROWS[ri].label.length + 1) * charW;
      const nv = points.filter((p) => p.stage === row.key && p.value == null);
      const nvText = nv.length ? (mobile ? `+${nv.length} without a token` : `No token: ${nv.map((p) => p.name).join(", ")}`) : "";
      const tiers: [number, number][][] = [[], [], [[0, rowLabelW], [w - padR - nvText.length * charW - 8, w]]];
      const tierY = [cy - 13, cy + 22, cy - 27];
      for (const p of pts) {
        const cx = x(p.value!);
        const fit = (label: string) => {
          const tw = label.length * charW + 6;
          let anchor: "start" | "middle" | "end" = "middle";
          let l = cx - tw / 2;
          if (l < 2) { anchor = "start"; l = cx - 6; }
          if (l + tw > w - 2) { anchor = "end"; l = cx + 6 - tw; }
          const r = l + tw;
          const t = tiers.findIndex((iv) => iv.every(([a, b]) => r < a || l > b));
          return { t, l, r, anchor, label };
        };
        let f = fit(p.name);
        if (f.t < 0 && p.ticker) f = fit(p.ticker);
        if (f.t < 0) f = { ...f, t: 1 };
        const { t, l, r, anchor, label } = f;
        tiers[t].push([l, r]);
        const lx = anchor === "middle" ? cx : anchor === "start" ? cx - 6 : cx + 6;
        labels[p.slug] = label;
        out[p.slug] = { cx, cy, lx, ly: tierY[t], anchor, label };
      }
    });
    return out;
  }, [points, x, rowH, w, charW, mobile, padR]);

  const ticks = [1e8, 1e9, 1e10, 1e11, 1e12];
  const tickLabel = (t: number) => (t >= 1e12 ? "$1T" : t >= 1e9 ? `$${t / 1e9}B` : `$${t / 1e6}M`);
  const dangerX = x(DANGER_VALUE);
  const dangerTop = top + 2 * rowH;
  const hp = hover ? points.find((p) => p.slug === hover) : null;
  const hl = hover ? layout[hover] : null;

  return (
    <div ref={wrap} className="relative select-none" onMouseLeave={() => setHover(null)}>
      <svg width={w} height={h} role="img" aria-labelledby="map-title map-desc" className="block overflow-visible">
        <title id="map-title">Exposure versus readiness</title>
        <desc id="map-desc">Each chain or issuer is placed by its readiness stage (rows) and the market value of its asset (horizontal, log scale). The hatched area marks over $10 billion at stake with no testnet yet.</desc>
        <defs>
          <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--warn)" strokeOpacity="0.22" strokeWidth="2" />
          </pattern>
        </defs>
        <rect x={dangerX} y={dangerTop} width={w - padR - dangerX + padR} height={(ROWS.length - 2) * rowH} fill="url(#hatch)" />
        <text x={w - padR} y={top + ROWS.length * rowH - 8} textAnchor="end" className="data" fontSize={fs - 1} fill="var(--warn)">
          {mobile ? "Over $10B, no testnet" : "Over $10B at stake and no testnet yet"}
        </text>
        {ROWS.map((row, ri) => {
          const y0 = top + ri * rowH;
          const cy = y0 + rowH * 0.58;
          const novalue = points.filter((p) => p.stage === row.key && p.value == null);
          return (
            <g key={ri}>
              <line x1={0} x2={w} y1={y0} y2={y0} stroke="var(--rule)" />
              <line x1={padL} x2={w - padR} y1={cy} y2={cy} stroke="var(--rule)" strokeDasharray="1 4" />
              <text x={0} y={y0 + 15} className="data" fontSize={fs} fill="var(--ink-2)" style={{ whiteSpace: "pre" }}>
                {row.label}
              </text>
              {novalue.length > 0 && (
                <text x={w - padR} y={y0 + 15} textAnchor="end" className="data" fontSize={fs - 1} fill="var(--ink-3)">
                  {mobile ? `+${novalue.length} without a token` : `No token: ${novalue.map((p) => p.name).join(", ")}`}
                </text>
              )}
            </g>
          );
        })}
        <line x1={0} x2={w} y1={top + ROWS.length * rowH} y2={top + ROWS.length * rowH} stroke="var(--ink-3)" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={top} y2={top + ROWS.length * rowH} stroke="var(--rule)" strokeOpacity={0.6} />
            <text x={x(t)} y={top + ROWS.length * rowH + 18} textAnchor="middle" className="data" fontSize={fs - 1} fill="var(--ink-3)">
              {tickLabel(t)}
            </text>
          </g>
        ))}
        {points.filter((p) => p.value != null).map((p) => {
          const L = layout[p.slug];
          if (!L) return null;
          const active = hover === p.slug;
          return (
            <Link key={p.slug} href={`/e/${p.slug}`} aria-label={`${p.name}: ${p.stageLabel}, ${fmt(p.value!)} at stake`}
              onMouseEnter={() => setHover(p.slug)} onFocus={() => setHover(p.slug)} onBlur={() => setHover(null)}>
              <circle cx={L.cx} cy={L.cy} r={16} fill="transparent" />
              {p.stage == null ? (
                <circle cx={L.cx} cy={L.cy} r={6.5} fill="var(--paper)" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="2.5 2" />
              ) : (
                <circle cx={L.cx} cy={L.cy} r={active ? 8.5 : 7} fill={`var(--s${p.stage})`} stroke="var(--paper)" strokeWidth={2} />
              )}
              <text x={L.lx} y={L.ly} textAnchor={L.anchor} className="data" fontSize={fs} fontWeight={active ? 600 : 500}
                fill="var(--ink)" paintOrder="stroke" stroke="var(--paper)" strokeWidth={3} strokeLinejoin="round">
                {L.label}
              </text>
            </Link>
          );
        })}
      </svg>
      {hp && hl && (
        <div
          className="data pointer-events-none absolute z-20 w-[min(300px,85vw)] rounded-[4px] border border-rule bg-paper p-3 text-[13px] leading-snug shadow-[0_6px_24px_-12px_rgba(0,0,0,0.35)]"
          style={{ left: Math.min(Math.max(hl.cx - 150, 0), w - 300), top: hl.cy + 26 }}
          role="status"
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[15px] font-semibold">{hp.name}</span>
            <span className="text-ink-2">{hp.value != null ? fmt(hp.value) : "TBD"}</span>
          </div>
          <div className="mt-0.5 text-ink-2">{hp.stageLabel}</div>
          <p className="mt-2 text-ink">{hp.note}</p>
        </div>
      )}
    </div>
  );
}
