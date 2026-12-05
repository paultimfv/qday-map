"use client";
import { useState } from "react";
import { scaleLinear, scaleLog } from "d3-scale";
import { useWidth } from "./useWidth";

type Est = { target: string; year: number; who: string; logical: number | null; physical: number | null; note: string; href: string; hardware?: string };
type HW = { company: string; year: number; logical: number; status: string; label: string; href: string };

const fmtQ = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : `${n}`);

function Tip({ x, y, w, children }: { x: number; y: number; w: number; children: React.ReactNode }) {
  return (
    <div className="data pointer-events-none absolute z-20 w-[240px] rounded-[4px] border border-rule bg-paper p-2.5 text-[13px] leading-snug shadow-[0_6px_24px_-12px_rgba(0,0,0,0.35)]"
      style={{ left: Math.min(Math.max(x - 120, 0), w - 240), top: y + 14 }}>{children}</div>
  );
}

export function FallingEstimates({ data }: { data: Est[] }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hi, setHi] = useState<number | null>(null);
  const h = 320, m = { t: 14, r: 16, b: 28, l: 44 };
  const pts = data.filter((d) => d.physical);
  const x = scaleLinear().domain([2018.5, 2027]).range([m.l, w - m.r]);
  const y = scaleLog().domain([1e4, 3e7]).range([h - m.b, m.t]);
  const series = ["RSA-2048", "ECC-256"];
  const hp = hi != null ? pts[hi] : null;
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHi(null)}>
      <svg width={w} height={h} role="img" aria-label="Physical qubits needed to break RSA-2048 and 256-bit elliptic curves, by year of estimate, log scale">
        {[1e4, 1e5, 1e6, 1e7].map((t) => (
          <g key={t}>
            <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end" className="data" fontSize={11.5} fill="var(--ink-3)">{fmtQ(t)}</text>
          </g>
        ))}
        {[2019, 2021, 2023, 2025, 2027].map((t) => (
          <text key={t} x={x(t)} y={h - 8} textAnchor="middle" className="data" fontSize={11.5} fill="var(--ink-3)">{t}</text>
        ))}
        {series.map((s) => {
          const p = pts.filter((d) => d.target === s && !d.hardware).sort((a, b) => a.year - b.year);
          return <polyline key={s} points={p.map((d) => `${x(d.year)},${y(d.physical!)}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray={s === "RSA-2048" ? "5 4" : undefined} />;
        })}
        {pts.map((d, i) => {
          const ecc = d.target === "ECC-256";
          const cx = x(d.year), cy = y(d.physical!);
          const right = cx < w * 0.6;
          return (
            <a key={i} href={d.href} target="_blank" rel="noreferrer" onMouseEnter={() => setHi(i)} onFocus={() => setHi(i)} aria-label={`${d.who}: ${fmtQ(d.physical!)} physical qubits for ${d.target}`}>
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
              {d.hardware ? (
                <rect x={cx - 5} y={cy - 5} width={10} height={10} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2} transform={`rotate(45 ${cx} ${cy})`} />
              ) : (
                <circle cx={cx} cy={cy} r={5.5} fill={ecc ? "var(--ink)" : "var(--paper)"} stroke="var(--ink)" strokeWidth={2} />
              )}
              <text x={right ? cx + 10 : cx - 10} y={cy + (d.hardware ? 16 : -9)} textAnchor={right ? "start" : "end"} className="data" fontSize={12.5} fill="var(--ink)" paintOrder="stroke" stroke="var(--paper)" strokeWidth={3}>
                {d.who.split(" (")[0]}: {fmtQ(d.physical!)}
              </text>
            </a>
          );
        })}
      </svg>
      <div className="data mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
        <span className="inline-flex items-center gap-2"><svg width="26" height="10"><line x1="0" x2="26" y1="5" y2="5" stroke="var(--ink)" strokeWidth="2" /><circle cx="13" cy="5" r="4" fill="var(--ink)" /></svg>256-bit elliptic curve (Bitcoin, Ethereum)</span>
        <span className="inline-flex items-center gap-2"><svg width="26" height="10"><line x1="0" x2="26" y1="5" y2="5" stroke="var(--ink)" strokeWidth="2" strokeDasharray="5 4" /><circle cx="13" cy="5" r="4" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" /></svg>RSA-2048</span>
        <span className="inline-flex items-center gap-2"><svg width="12" height="12"><rect x="2" y="2" width="8" height="8" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" transform="rotate(45 6 6)" /></svg>Trapped-ion design (slower clock)</span>
      </div>
      {hp && (
        <Tip x={x(hp.year)} y={y(hp.physical!)} w={w}>
          <div className="font-semibold">{hp.who}</div>
          <div className="text-ink-2">{hp.target}, {Math.floor(hp.year)}</div>
          <div className="mt-1">{hp.note}</div>
        </Tip>
      )}
    </div>
  );
}

export function RoadmapsVsNeed({ data, needLow, needHigh }: { data: HW[]; needLow: number; needHigh: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hi, setHi] = useState<number | null>(null);
  const h = 320, m = { t: 14, r: 16, b: 28, l: 44 };
  const x = scaleLinear().domain([2025.5, 2030.5]).range([m.l, w - m.r]);
  const y = scaleLog().domain([8, 1.2e5]).range([h - m.b, m.t]);
  const cos = Array.from(new Set(data.map((d) => d.company)));
  const hp = hi != null ? data[hi] : null;
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHi(null)}>
      <svg width={w} height={h} role="img" aria-label="Logical qubits demonstrated and targeted by IBM and IonQ against the 1,200 to 1,457 logical qubits estimated to break secp256k1">
        <rect x={m.l} width={w - m.l - m.r} y={y(needHigh)} height={Math.max(y(needLow) - y(needHigh), 3)} fill="var(--warn)" opacity={0.85} />
        <text x={m.l + 4} y={y(needHigh) - 6} className="data" fontSize={12.5} fill="var(--warn)">Needed to break secp256k1: 1,200 to 1,457 logical qubits</text>
        {[10, 100, 1000, 10000, 100000].map((t) => (
          <g key={t}>
            <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end" className="data" fontSize={11.5} fill="var(--ink-3)">{fmtQ(t)}</text>
          </g>
        ))}
        {[2026, 2027, 2028, 2029, 2030].map((t) => (
          <text key={t} x={x(t)} y={h - 8} textAnchor="middle" className="data" fontSize={11.5} fill="var(--ink-3)">{t}</text>
        ))}
        {cos.map((c) => {
          const p = data.filter((d) => d.company === c).sort((a, b) => a.year - b.year);
          const last = p.at(-1)!;
          return (
            <g key={c}>
              <polyline points={p.map((d) => `${x(d.year)},${y(d.logical)}`).join(" ")} fill="none" stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="2 3" />
              <text x={x(last.year) - 8} y={y(last.logical) - 10} textAnchor="end" className="data" fontSize={13} fontWeight={600} fill="var(--ink)">{c}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const cx = x(d.year), cy = y(d.logical);
          const demo = d.status === "demonstrated";
          return (
            <a key={i} href={d.href} target="_blank" rel="noreferrer" onMouseEnter={() => setHi(i)} onFocus={() => setHi(i)} aria-label={`${d.company} ${d.year}: ${d.logical} logical qubits, ${demo ? "demonstrated" : "target"}`}>
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
              {d.company === "IBM"
                ? <rect x={cx - 5} y={cy - 5} width={10} height={10} fill={demo ? "var(--ink)" : "var(--paper)"} stroke="var(--ink)" strokeWidth={2} />
                : <circle cx={cx} cy={cy} r={5.5} fill={demo ? "var(--ink)" : "var(--paper)"} stroke="var(--ink)" strokeWidth={2} />}
              <text x={cx + 9} y={cy + 16} className="data" fontSize={12} fill="var(--ink-2)" paintOrder="stroke" stroke="var(--paper)" strokeWidth={3}>{fmtQ(d.logical)}</text>
            </a>
          );
        })}
      </svg>
      <div className="data mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
        <span className="inline-flex items-center gap-2"><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--ink)" /></svg>Demonstrated</span>
        <span className="inline-flex items-center gap-2"><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" /></svg>Company target</span>
        <span>Square is IBM, circle is IonQ</span>
      </div>
      {hp && (
        <Tip x={x(hp.year)} y={y(hp.logical)} w={w}>
          <div className="font-semibold">{hp.company}, {hp.year}</div>
          <div className="text-ink-2">{hp.status === "demonstrated" ? "Demonstrated" : "Company target"}</div>
          <div className="mt-1">{fmtQ(hp.logical)} logical qubits. {hp.label}</div>
        </Tip>
      )}
    </div>
  );
}
