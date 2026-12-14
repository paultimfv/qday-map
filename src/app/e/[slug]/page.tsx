import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { Masthead, Footer } from "@/components/Chrome";
import { Cite, StageChip } from "@/components/bits";
import { entities, entityBySlug, events, sourceById, checks, STAGES, valueAtStake, fmtUsd, fmtDate, lastVerified, market, etDate, type Stage, type Fact, EXPOSURE_LABEL, ROTATION_LABEL, USABLE_LABEL } from "@/lib/data";

export function generateStaticParams() {
  return entities.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/e/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const e = entityBySlug[slug];
  if (!e) return {};
  const stage = e.stage ? `Stage ${e.stage}, ${STAGES[e.stage].name.toLowerCase()}` : "Not yet assessed";
  return { title: `${e.name} post-quantum readiness`, description: `${stage}. ${e.stageNote}` };
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-rule py-3 md:grid-cols-[200px_1fr] md:gap-6">
      <dt className="data text-[14px] text-ink-2">{k}</dt>
      <dd className="text-[17px] leading-snug">{children}</dd>
    </div>
  );
}

function FactRow<L extends string>({ k, f, labels }: { k: string; f?: Fact<L>; labels: Record<L, string> }) {
  return (
    <Row k={k}>
      {f ? <><span className="font-medium">{labels[f.level]}</span><Cite ids={f.sources} /><span className="block text-[15px] text-ink-2">{f.note}</span></> : <span className="text-ink-3">TBD</span>}
    </Row>
  );
}

const CHAIN = new Set(["L1", "L2"]);

const STATUS: Record<string, string> = {
  ok: "Re-checked: page loads and states it", manual: "Re-checked by hand", reachable: "Page loads (live dashboard)", live: "Live query",
  social: "Social post, from research notes", unreachable: "Could not load automatically", "phrase-missing": "Loaded, wording not matched",
};

export default async function EntityPage({ params }: PageProps<"/e/[slug]">) {
  const { slug } = await params;
  const e = entityBySlug[slug];
  if (!e) notFound();
  const v = valueAtStake(e);
  const evs = events.filter((x) => x.entity === slug).reverse();
  const lv = lastVerified(e.sources);
  const tbd = <span className="text-ink-3">TBD</span>;
  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-[1240px] px-5 pb-16 md:px-8">
        <p className="data pt-8 text-[14px] text-ink-2"><Link href="/#map" className="no-underline hover:underline">Q-Day Map</Link> / {e.category}</p>
        <div className="mt-3 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
          <div>
            <h1 className="text-[44px] leading-[1.02] font-medium tracking-[-0.025em] md:text-[60px]">{e.name}</h1>
            <p className="measure mt-4 text-[18px] text-ink-2">{e.stageNote}</p>
          </div>
          <div className="self-end">
            <ol className="flex" aria-label="Readiness stage">
              {([1, 2, 3, 4, 5] as Stage[]).map((s) => {
                const reached = e.stage != null && s <= e.stage;
                const here = e.stage === s;
                return (
                  <li key={s} className="relative flex-1">
                    <div className="flex items-center">
                      <span className={`h-[3px] flex-1 ${s === 1 ? "opacity-0" : ""}`} style={{ background: reached ? `var(--s${e.stage})` : "var(--rule)" }} />
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 text-[12px] data font-semibold"
                        style={{ background: reached ? `var(--s${e.stage})` : "var(--paper)", borderColor: reached ? `var(--s${e.stage})` : "var(--rule)", color: reached ? `var(--s-ink-${e.stage})` : "var(--ink-3)" }}
                        aria-current={here ? "step" : undefined}>{s}</span>
                      <span className={`h-[3px] flex-1 ${s === 5 ? "opacity-0" : ""}`} style={{ background: e.stage != null && s < e.stage ? `var(--s${e.stage})` : "var(--rule)" }} />
                    </div>
                    <div className={`data mt-2 px-1 text-center text-[12px] leading-tight ${here ? "font-semibold text-ink" : "text-ink-3"}`}>{STAGES[s].short}</div>
                  </li>
                );
              })}
            </ol>
            {e.stage == null && <p className="data mt-3 text-center text-[14px] text-ink-2">Not yet assessed</p>}
          </div>
        </div>

        <div className="mt-12 grid gap-12 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <dl className="border-t border-ink-3">
            <Row k="Readiness"><StageChip stage={e.stage} long /><Cite ids={e.sources.slice(0, 3)} /></Row>
            <Row k="Value at stake">{v != null ? <>{fmtUsd(v)} <span className="data text-[14px] text-ink-2">market value of {e.ticker}, {fmtDate(etDate(market.asOf))}</span><Cite ids={["coingecko"]} /></> : <span className="text-ink-3">No token value tracked</span>}</Row>
            <Row k="Signatures today">{e.schemes.join(", ") || tbd}</Row>
            {!e.keyExposure && <Row k="Exposure">{e.exposure === "TBD" ? tbd : e.exposure}</Row>}
            {CHAIN.has(e.category) && <>
              <FactRow k="Public keys exposed" f={e.keyExposure} labels={EXPOSURE_LABEL} />
              <FactRow k="Change keys in place" f={e.rotation} labels={ROTATION_LABEL} />
              <FactRow k="Post-quantum usable today" f={e.usable} labels={USABLE_LABEL} />
            </>}
            <Row k="Post-quantum approach">{e.pqApproach.length ? e.pqApproach.join("; ") : tbd}</Row>
            {e.plan?.length ? (
              <Row k="Proposals">
                <ul className="space-y-2.5">{e.plan.map((p) => (
                  <li key={p.label}><span className="font-medium">{p.label}</span> <span className="data text-[13px] text-ink-2">{p.status}</span><Cite ids={p.sources} /><span className="block text-[15px] text-ink-2">{p.note}</span></li>
                ))}</ul>
              </Row>
            ) : null}
            <Row k="Migration model">{e.migration}{e.migrationNote && <span className="block text-[15px] text-ink-2">{e.migrationNote}</span>}</Row>
            <Row k="Who has to agree">{e.difficulty}{e.difficultyNote && <span className="block text-[15px] text-ink-2">{e.difficultyNote}</span>}</Row>
            <Row k="People driving it">{e.people.length ? e.people.join(", ") : tbd}</Row>
            <Row k="Targets">
              {e.targets.length ? (
                <ul className="space-y-1">{e.targets.map((t) => (<li key={t.label}><span className="data text-[15px]">{fmtDate(t.date)}</span>, {t.label}<Cite ids={t.sources} /></li>))}</ul>
              ) : <span className="text-ink-3">None published</span>}
            </Row>
            <Row k="Last verified">{lv ? fmtDate(lv) : <span className="text-ink-3">{e.sources.length ? "Sources are social posts, not yet re-checked by hand" : "TBD"}</span>}</Row>
          </dl>
          <div className="space-y-10">
            <div>
              <h2 className="text-[22px] font-medium">Timeline</h2>
              {evs.length ? (
                <ol className="mt-3">
                  {evs.map((x, i) => (
                    <li key={i} className="grid grid-cols-[96px_1fr] gap-3 border-b border-rule py-2.5 text-[16px] leading-snug">
                      <span className="data text-[13px] text-ink-3">{fmtDate(x.date)}</span>
                      <span>{x.title}{x.future && <span className="data text-[13px] text-ink-3"> (planned)</span>}<Cite ids={x.sources} /></span>
                    </li>
                  ))}
                </ol>
              ) : <p className="mt-3 text-ink-3">No dated events yet.</p>}
            </div>
            <div>
              <h2 className="text-[22px] font-medium">Sources</h2>
              <ul className="mt-3 space-y-3">
                {e.sources.map((id) => {
                  const s = sourceById[id];
                  const c = checks[id];
                  return (
                    <li key={id} className="text-[15px] leading-snug">
                      <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                      <span className="data block text-[13px] text-ink-2">{s.publisher}, {s.published === "live" ? "live" : fmtDate(s.published)}. {STATUS[c?.status ?? ""] ?? "Not checked"}{c?.checked ? ` ${fmtDate(c.checked)}` : ""}.</span>
                    </li>
                  );
                })}
                {!e.sources.length && <li className="text-ink-3">No sources yet. Status stays TBD until one is found.</li>}
              </ul>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
