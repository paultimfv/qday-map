import type { Metadata } from "next";
import { Masthead, Footer } from "@/components/Chrome";
import { sources, checks, fmtDate } from "@/lib/data";

export const metadata: Metadata = { title: "Sources", description: "Every source behind the Q-Day Map, with the date it was last checked." };

const STATUS: Record<string, string> = {
  ok: "Re-checked", manual: "Re-checked by hand", reachable: "Loads (live page)", live: "Live query",
  social: "Social post", unreachable: "Blocked automated check", "phrase-missing": "Wording not matched",
};

export default function SourcesPage() {
  const counts = sources.reduce((a, s) => { const k = checks[s.id]?.status ?? "none"; a[k] = (a[k] ?? 0) + 1; return a; }, {} as Record<string, number>);
  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-[1240px] px-5 pb-16 md:px-8">
        <h1 className="pt-10 text-[44px] leading-tight font-medium tracking-[-0.02em]">Sources</h1>
        <p className="measure mt-3 text-ink-2">
          Numbers match the superscripts across the site. A script loads each page and checks it still contains the key phrase behind the
          claim; X posts and pages that block automated requests are checked by hand.
        </p>
        <p className="data mt-4 text-[14px] text-ink-2">
          {sources.length} sources. {(counts.ok ?? 0) + (counts.manual ?? 0) + (counts.reachable ?? 0)} re-checked, {counts.social ?? 0} social posts, {(counts.unreachable ?? 0) + (counts["phrase-missing"] ?? 0)} still to re-check.
        </p>
        <ol className="data mt-8 border-t border-ink-3 text-[14px]">
          {sources.map((s, i) => {
            const c = checks[s.id];
            return (
              <li key={s.id} id={`s${i + 1}`} className="grid grid-cols-[36px_1fr] gap-x-3 border-b border-rule py-2.5 md:grid-cols-[36px_1fr_180px_200px]">
                <span className="text-ink-3">{i + 1}</span>
                <span><a href={s.url} target="_blank" rel="noreferrer" className="font-medium">{s.title}</a><span className="block text-ink-2">{s.publisher}</span></span>
                <span className="col-start-2 text-ink-2 md:col-start-auto">{s.published === "live" ? "Live" : fmtDate(s.published)}, {s.kind}</span>
                <span className="col-start-2 text-ink-2 md:col-start-auto">{STATUS[c?.status ?? ""] ?? "Not checked"}{c?.checked ? `, ${fmtDate(c.checked)}` : ""}</span>
              </li>
            );
          })}
        </ol>
      </main>
      <Footer />
    </>
  );
}
