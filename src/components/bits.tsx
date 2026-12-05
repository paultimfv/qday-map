import Link from "next/link";
import { sourceById, sources, checks, STAGES, type Stage, fmtDate } from "@/lib/data";

const indexOf = Object.fromEntries(sources.map((s, i) => [s.id, i + 1]));

export function Cite({ ids }: { ids: string[] }) {
  if (!ids?.length) return null;
  return (
    <span className="whitespace-nowrap">
      {ids.map((id, i) => {
        const s = sourceById[id];
        if (!s) return null;
        const c = checks[id];
        const tip = `${s.publisher}, “${s.title}” (${s.published === "live" ? "live" : fmtDate(s.published)})${c?.checked ? ` · checked ${fmtDate(c.checked)}` : ""}`;
        return (
          <a key={id} href={s.url} target="_blank" rel="noreferrer" className="src" title={tip} aria-label={`Source: ${tip}`}>
            {indexOf[id]}{i < ids.length - 1 ? "," : ""}
          </a>
        );
      })}
    </span>
  );
}

export function StageChip({ stage, long = false }: { stage: Stage | null; long?: boolean }) {
  if (stage == null)
    return (
      <span className="data inline-flex items-center gap-1.5 text-[13px] text-ink-2">
        <span className="inline-block h-[11px] w-[11px] rounded-full border border-dashed border-ink-3" aria-hidden />
        Not assessed
      </span>
    );
  return (
    <span className="data inline-flex items-center gap-1.5 text-[13px]">
      <span
        className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] px-1 text-[11px] font-semibold"
        style={{ background: `var(--s${stage})`, color: `var(--s-ink-${stage})` }}
        aria-hidden
      >
        {stage}
      </span>
      <span>{long ? STAGES[stage].name : STAGES[stage].short}</span>
    </span>
  );
}

export function StageLegend() {
  return (
    <ol className="data flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2" aria-label="Readiness stages">
      {([1, 2, 3, 4, 5] as Stage[]).map((s) => (
        <li key={s}><StageChip stage={s} long /></li>
      ))}
      <li><StageChip stage={null} /></li>
    </ol>
  );
}

export function Section({ id, title, lede, children, wide = false }: { id: string; title: string; lede?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <section id={id} className="scroll-mt-16 border-t border-rule py-12 md:py-16">
      <div className={wide ? "" : ""}>
        <h2 className="text-[28px] leading-tight font-medium tracking-[-0.01em] md:text-[34px]">
          <a href={`#${id}`} className="no-underline hover:underline">{title}</a>
        </h2>
        {lede && <div className="measure mt-3 text-ink-2">{lede}</div>}
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function EntityLink({ slug, children }: { slug: string; children: React.ReactNode }) {
  return <Link href={`/e/${slug}`} className="underline decoration-rule hover:decoration-ink">{children}</Link>;
}
