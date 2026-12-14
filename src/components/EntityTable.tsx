"use client";
import { useMemo, useState } from "react";
import Link from "next/link";

export type Row = {
  slug: string; name: string; category: string; stage: number | null; stageShort: string; approach: string;
  migration: string; difficulty: string; value: number | null; valueLabel: string; next: string; nextDate: string; nextHref: string | null;
  stageHref: string | null; verified: string; keys: string; rotate: string;
};
type Key = "name" | "category" | "stage" | "value" | "nextDate";

export default function EntityTable({ rows, categories }: { rows: Row[]; categories: string[] }) {
  const [sort, setSort] = useState<{ k: Key; dir: 1 | -1 }>({ k: "value", dir: -1 });
  const [cat, setCat] = useState<string | null>(null);
  const shown = useMemo(() => {
    const r = rows.filter((x) => !cat || x.category === cat);
    return r.sort((a, b) => {
      const av = a[sort.k], bv = b[sort.k];
      if (av == null && bv == null) return 0;
      if (av == null || av === "") return 1;
      if (bv == null || bv === "") return -1;
      return (av < bv ? -1 : av > bv ? 1 : 0) * sort.dir;
    });
  }, [rows, sort, cat]);
  const H = ({ k, children, className = "" }: { k: Key; children: React.ReactNode; className?: string }) => (
    <th scope="col" className={`py-2 pr-4 text-left font-medium ${className}`} aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button className="hover:text-ink" onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : k === "value" || k === "stage" ? -1 : 1 }))}>
        {children}{sort.k === k ? (sort.dir === 1 ? " ↑" : " ↓") : ""}
      </button>
    </th>
  );
  return (
    <div>
      <div className="data mb-4 flex flex-wrap gap-2 text-[13px]" role="group" aria-label="Filter by category">
        {[null, ...categories].map((c) => (
          <button key={c ?? "all"} onClick={() => setCat(c)} aria-pressed={cat === c}
            className={`rounded-[3px] border px-2.5 py-1 ${cat === c ? "border-ink bg-ink text-paper" : "border-rule text-ink-2 hover:border-ink-3"}`}>
            {c ?? "All"}
          </button>
        ))}
      </div>
      <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <table className="data w-full min-w-[1080px] border-collapse text-[14px]">
          <thead className="border-b border-ink-3 text-[13px] text-ink-2">
            <tr>
              <H k="name">Name</H>
              <H k="category">Type</H>
              <H k="stage">Readiness</H>
              <th scope="col" className="py-2 pr-4 text-left font-medium">Post-quantum approach</th>
              <th scope="col" className="py-2 pr-4 text-left font-medium">Keys exposed</th>
              <th scope="col" className="py-2 pr-4 text-left font-medium">Change keys in place</th>
              <H k="value" className="text-right">At stake</H>
              <H k="nextDate">Next target</H>
              <th scope="col" className="py-2 text-left font-medium">Checked</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.slug} className="border-b border-rule align-top hover:bg-panel/60">
                <td className="py-2.5 pr-4 font-semibold"><Link href={`/e/${r.slug}`} className="no-underline hover:underline">{r.name}</Link></td>
                <td className="py-2.5 pr-4 text-ink-2">{r.category}</td>
                <td className="py-2.5 pr-4 whitespace-nowrap">
                  {r.stage ? (
                    <a href={r.stageHref ?? `/e/${r.slug}`} target={r.stageHref ? "_blank" : undefined} rel="noreferrer" className="inline-flex items-center gap-1.5 no-underline hover:underline">
                      <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] px-1 text-[11px] font-semibold" style={{ background: `var(--s${r.stage})`, color: `var(--s-ink-${r.stage})` }}>{r.stage}</span>
                      {r.stageShort}
                    </a>
                  ) : <span className="text-ink-3">TBD</span>}
                </td>
                <td className="max-w-[260px] py-2.5 pr-4">{r.approach || <span className="text-ink-3">TBD</span>}</td>
                <td className="py-2.5 pr-4 text-ink-2">{r.keys || <span className="text-ink-3">{r.category === "L1" || r.category === "L2" ? "TBD" : "n/a"}</span>}</td>
                <td className="py-2.5 pr-4 text-ink-2">{r.rotate || <span className="text-ink-3">{r.category === "L1" || r.category === "L2" ? "TBD" : "n/a"}</span>}</td>
                <td className="py-2.5 pr-4 text-right">{r.valueLabel === "TBD" ? <span className="text-ink-3">n/a</span> : r.valueLabel}</td>
                <td className="py-2.5 pr-4">
                  {r.next ? (r.nextHref ? <a href={r.nextHref} target="_blank" rel="noreferrer" className="no-underline hover:underline">{r.next}</a> : r.next) : <span className="text-ink-3">None published</span>}
                </td>
                <td className="py-2.5 whitespace-nowrap text-ink-3">{r.verified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
