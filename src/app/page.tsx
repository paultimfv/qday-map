import Link from "next/link";
import { Masthead, Footer } from "@/components/Chrome";
import { Cite, Section, StageLegend, EntityLink, StageChip } from "@/components/bits";
import ReadinessMap, { type MapPoint } from "@/components/ReadinessMap";
import RaceTimeline from "@/components/RaceTimeline";
import { FallingEstimates, RoadmapsVsNeed } from "@/components/ThreatCharts";
import MarketChart from "@/components/MarketChart";
import EntityTable, { type Row } from "@/components/EntityTable";
import {
  entities, entityBySlug, events, voices, estimates, resources, hardware, signatures, exposure, unknowns, market,
  STAGES, sourceById, valueAtStake, fmtUsd, fmtDate, fmtNum, etDate, lastVerified, nextTarget, categories, type Stage, EXPOSURE_LABEL, ROTATION_LABEL,
} from "@/lib/data";

const href = (ids: string[]) => (ids[0] ? sourceById[ids[0]]?.url ?? "#" : "#");

export default function Home() {
  const holders = entities.filter((e) => ["Custody", "Exchange", "Wallet"].includes(e.category));
  const points: MapPoint[] = entities.filter((e) => !holders.includes(e)).map((e) => ({
    slug: e.slug, name: e.name, ticker: e.ticker, stage: e.stage, value: valueAtStake(e), category: e.category,
    stageLabel: e.stage ? `Stage ${e.stage}: ${STAGES[e.stage].name}` : "Not yet assessed", note: e.stageNote,
  }));
  const live = entities.filter((e) => e.stage === 5).length;
  const atRisk = entities.filter((e) => (e.stage ?? 0) < 4 && (valueAtStake(e) ?? 0) >= 1e10);
  const atRiskValue = atRisk.reduce((a, e) => a + (valueAtStake(e) ?? 0), 0);
  const btcPrice = market.market.bitcoin?.price;
  const ethPrice = market.market.ethereum?.price;
  const risq = exposure.btc[0];

  const recent = events.filter((e) => !("future" in e && e.future) && e.date >= "2026-11-27").reverse();
  const tlEvents = events.map((e) => ({ date: e.date, title: e.title, short: e.short, lane: e.lane, key: e.key, future: e.future, href: e.entity ? `/e/${e.entity}` : href(e.sources) }));
  const tlEstimates = estimates.named.map((e) => ({ ...e, href: href(e.sources) }));
  const needLow = Math.min(...resources.filter((r) => r.target === "ECC-256" && r.logical && r.year > 2025).map((r) => r.logical!));
  const needHigh = Math.max(...resources.filter((r) => r.target === "ECC-256" && r.logical && r.year > 2025).map((r) => r.logical!));
  const maxBtc = 7.5e6;
  const schnorr = 64;
  const maxSig = Math.max(...signatures.map((s) => s.sig));
  // Share of each chain's native value that sits under a post-quantum signature today.
  // No post-quantum signature on mainnet → 0. Post-quantum from launch → all of it. Opt-in → somewhere in between, not published.
  const secured = entities
    .filter((e) => ["L1", "L2"].includes(e.category) && valueAtStake(e))
    .map((e) => {
      const v = valueAtStake(e)!;
      const share: number | null = e.usable?.level === "native" ? 1 : e.usable?.level === "opt-in" ? null : 0;
      return { e, v, share };
    })
    .sort((a, b) => b.v - a.v);
  const secTotal = secured.reduce((a, x) => a + x.v, 0);
  const secLow = secured.reduce((a, x) => a + (x.share ?? 0) * x.v, 0);
  const secHigh = secured.reduce((a, x) => a + (x.share ?? 1) * x.v, 0);
  const pctFmt = (n: number) => (n === 0 ? "0%" : n < 0.001 ? "<0.1%" : `${(n * 100).toFixed(1)}%`);
  const optIn = secured.filter((x) => x.share === null);
  const STANCE = ["", "Act now", "Urgent", "Measured", "Calm", "Skeptical of the alarm"];

  const rows: Row[] = entities.map((e) => {
    const nt = nextTarget(e);
    const v = valueAtStake(e);
    const lv = lastVerified(e.sources);
    return {
      slug: e.slug, name: e.name, category: e.category, stage: e.stage, stageShort: e.stage ? STAGES[e.stage as Stage].short : "TBD",
      approach: e.pqApproach.join("; "), migration: e.migration, difficulty: e.difficulty, value: v, valueLabel: fmtUsd(v),
      next: nt ? `${nt.label}, ${fmtDate(nt.date)}` : "", nextDate: nt?.date ?? "", nextHref: nt ? href(nt.sources) : null,
      stageHref: e.sources[0] ? href(e.sources) : null,
      keys: e.keyExposure ? EXPOSURE_LABEL[e.keyExposure.level] : "", rotate: e.rotation ? ROTATION_LABEL[e.rotation.level] : "", verified: lv ? fmtDate(lv) : e.sources.length ? "Social posts only" : "TBD",
    };
  });

  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-[1240px] px-5 md:px-8">
        {/* Hero */}
        <section id="map" className="scroll-mt-16 pt-10 pb-12 md:pt-14">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
            <h1 className="text-[40px] leading-[1.02] font-medium tracking-[-0.025em] md:text-[64px]">
              Who&rsquo;s ready if crypto&rsquo;s signatures break
            </h1>
            <div className="measure self-end text-[17px] text-ink-2 md:text-[18px]">
              <p>
                On December 2 the NSA told US agencies to move to post-quantum cryptography now, after AI labs disclosed findings that affect
                some cryptography in use today.<Cite ids={["nsa-release"]} /> The same day CISA said the findings are not an immediate and
                widespread threat.<Cite ids={["cisa-joint"]} /> What was found is not public.
              </p>
              <p className="mt-3">
                This map tracks how far each chain, issuer and custodian has got toward signatures that survive a quantum computer or an
                AI-found shortcut, against how much value sits on it.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
            <p className="data text-[15px]">
              {points.filter((p) => p.stage === 5).length} of {points.length} chains, issuers and protocols are live on mainnet. {fmtUsd(atRiskValue)} sits on {atRisk.length} assets worth over $10B with no testnet yet.
            </p>
            <p className="data text-[13px] text-ink-3">Market values from CoinGecko, {fmtDate(etDate(market.asOf))}. Tap a dot for detail.</p>
          </div>
          <div className="mt-5">
            <ReadinessMap points={points} />
          </div>
          <div className="mt-4"><StageLegend /></div>
        </section>

        {/* This week + unknowns */}
        <section id="changed" className="scroll-mt-16 grid gap-12 border-t border-rule py-12 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:py-16">
          <div>
            <h2 className="text-[28px] leading-tight font-medium tracking-[-0.01em] md:text-[34px]">What changed</h2>
            <p className="mt-2 text-ink-2">Since November 27.</p>
            <ol className="mt-6 space-y-0">
              {recent.map((e, i) => (
                <li key={i} className="grid grid-cols-[64px_1fr] gap-3 border-b border-rule py-3 text-[16px] leading-snug">
                  <span className="data pt-0.5 text-[13px] text-ink-3">{fmtDate(e.date).replace(", 2026", "")}</span>
                  <span>
                    {e.entity ? <EntityLink slug={e.entity}>{e.title}</EntityLink> : e.title}
                    <Cite ids={e.sources} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="text-[28px] leading-tight font-medium tracking-[-0.01em] md:text-[34px]">What nobody knows yet</h2>
            <div className="mt-6">
              {unknowns.map((u, i) => (
                <details key={i} className="group border-b border-rule py-3" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 text-[19px] font-medium">
                    {u.q}
                    <span className="data text-[13px] font-normal text-ink-3 group-open:hidden">{u.positions.length} positions</span>
                  </summary>
                  <ul className="mt-3 space-y-2">
                    {u.positions.map((p, j) => (
                      <li key={j} className="grid gap-x-4 text-[16px] leading-snug md:grid-cols-[1fr_200px]">
                        <span>{p.side}<Cite ids={p.sources} /></span>
                        <span className="data text-[13px] text-ink-2">{p.who}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="data mt-3 text-[13px] text-ink-2">Would settle it: {u.settles}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <Section id="secured" title="Value under a post-quantum signature"
          lede={<>Supporting a post-quantum signature is not the same as using one. This counts how much of each chain&rsquo;s value actually sits under one today.</>}>
          <div className="grid gap-12 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>*]:min-w-0">
            <div>
              <p className="data text-[13px] text-ink-2">Share of {fmtUsd(secTotal)} across {secured.length} chains</p>
              <p className="mt-1 text-[56px] leading-none font-medium tracking-[-0.03em]">{secHigh / secTotal < 0.01 ? `<${Math.ceil((secHigh / secTotal) * 1000) / 10}%` : pctFmt(secHigh / secTotal)}</p>
              <p className="measure mt-4 text-[16px]">
                At least {fmtUsd(secLow)} (QRL, post-quantum since launch) and at most {fmtUsd(secHigh)}, if every coin on {optIn.map((x) => x.e.name).join(", ").replace(/, ([^,]*)$/, " and $1")} had moved to its opt-in post-quantum account. None of the three publishes how many have.
              </p>
              <p className="measure mt-4 text-[16px] text-ink-2">
                The other {fmtUsd(secTotal - secHigh)} has no post-quantum signature it can use on mainnet. Stages count the feature; this counts the coins.
              </p>
            </div>
            <ul className="data border-t border-ink-3 text-[14px]">
              {secured.map(({ e, v, share }) => (
                <li key={e.slug} className="grid grid-cols-[minmax(0,1fr)_64px_92px] items-center gap-3 border-b border-rule py-2 md:grid-cols-[130px_72px_1fr_150px]">
                  <Link href={`/e/${e.slug}`} className="truncate font-semibold no-underline hover:underline">{e.name}</Link>
                  <span className="text-right text-ink-2">{fmtUsd(v)}</span>
                  <span className="relative hidden h-3 overflow-hidden rounded-[2px] bg-panel md:block" aria-hidden>
                    {share === 1 && <span className="absolute inset-0" style={{ background: "var(--s5)" }} />}
                    {share === null && <span className="absolute inset-0 opacity-50" style={{ background: "repeating-linear-gradient(135deg, var(--ink-3) 0 3px, transparent 3px 7px)" }} />}
                  </span>
                  <span className={`text-right text-[12.5px] ${share === 0 ? "text-ink-3" : "text-ink"}`}>
                    {share === 1 ? "All of it" : share === null ? <>Opt-in, no count<Cite ids={e.usable!.sources} /></> : "None"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        <Section id="race" title="The race, 2010 to 2039"
          lede={<>Filled dots happened; open dots are targets.</>}>
          <RaceTimeline events={tlEvents} estimates={tlEstimates} />
        </Section>

        <Section id="threat" title="Qubits needed vs qubits planned"
          lede={<>Each new estimate needs fewer qubits to break the elliptic curves behind Bitcoin and Ethereum. Roadmap targets are company plans, not delivered machines.</>}>
          <div className="grid gap-12 md:grid-cols-2 [&>*]:min-w-0">
            <div>
              <h3 className="text-[20px] font-medium">Physical qubits needed to break a key</h3>
              <p className="data mt-1 mb-3 text-[13px] text-ink-2">Published estimates, log scale</p>
              <FallingEstimates data={resources.map((r) => ({ ...r, href: href(r.sources) }))} />
            </div>
            <div>
              <h3 className="text-[20px] font-medium">Logical qubits on company roadmaps</h3>
              <p className="data mt-1 mb-3 text-[13px] text-ink-2">Demonstrated and targeted, log scale</p>
              <RoadmapsVsNeed data={hardware.map((d) => ({ ...d, href: href(d.sources) }))} needLow={needLow} needHigh={needHigh} />
            </div>
          </div>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            <div>
              <h3 className="text-[20px] font-medium">Expert survey</h3>
              <p className="data mt-1 text-[13px] text-ink-2">{estimates.survey.who}, {estimates.survey.year}<Cite ids={estimates.survey.sources} /></p>
              <dl className="data mt-4 space-y-3">
                {estimates.survey.rows.map((r) => (
                  <div key={r.horizon}>
                    <dt className="text-[13px] text-ink-2">{r.horizon}, chance of a quantum computer that breaks today&rsquo;s crypto</dt>
                    <dd className="mt-1 flex items-center gap-3">
                      <span className="relative block h-2.5 flex-1 rounded-[2px] bg-panel">
                        <span className="absolute inset-y-0 rounded-[2px] bg-warn" style={{ left: `${r.low}%`, width: `${r.high - r.low}%` }} />
                      </span>
                      <span className="w-16 text-right text-[15px] font-medium">{r.low}–{r.high}%</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h3 className="text-[20px] font-medium">Largest key broken so far</h3>
              <p className="mt-3 text-[16px]">
                A 15-bit elliptic-curve key, on publicly accessible quantum hardware, in April 2026.<Cite ids={["qday-prize"]} /> Bitcoin and
                Ethereum keys are 256-bit.
              </p>
            </div>
            <div>
              <h3 className="text-[20px] font-medium">The AI side</h3>
              <p className="mt-3 text-[16px]">
                Anthropic&rsquo;s November 30 papers give a quantum algorithm for lattice problems; its authors and an independent analysis say it is not
                practical.<Cite ids={["anthropic-lattice", "anthropic-joint"]} /> The finding behind the NSA warning is a different one and has not been published.
                <Cite ids={["nsa-release", "valsorda"]} />
              </p>
            </div>
          </div>
        </Section>

        <Section id="exposure" title="Coins with their public key already on-chain"
          lede={<>A coin can be attacked at rest once its public key is visible. On Bitcoin that depends on the address type and on whether the address was reused. Estimates differ by date and method, so all of them are shown.</>}>
          <div className="grid gap-12 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] [&>*]:min-w-0">
            <div>
              <h3 className="text-[20px] font-medium">Bitcoin exposed, by who counted it</h3>
              <ul className="data mt-5 space-y-5">
                {exposure.btc.map((b, i) => (
                  <li key={i}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-[14px]">
                      <span className="font-semibold">{b.who}<Cite ids={b.sources} /></span>
                      <span className="text-ink-2">
                        {b.btc ? `${(b.btc / 1e6).toFixed(2)}M BTC, ` : ""}{b.lowerBound ? "at least " : ""}{b.pct}% of supply, {fmtDate(b.date)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex h-3.5 w-full overflow-hidden rounded-[2px] bg-panel" aria-hidden>
                      {b.type ? (
                        <>
                          <span className="h-full bg-warn" style={{ width: `${(b.type / maxBtc) * 100}%` }} />
                          <span className="h-full w-[2px] bg-paper" />
                          <span className="h-full bg-ink-2" style={{ width: `${((b.reuse ?? 0) / maxBtc) * 100}%` }} />
                        </>
                      ) : b.reuse ? (
                        <>
                          <span className="h-full bg-ink-3 opacity-60" style={{ width: `${((b.btc! - b.reuse) / maxBtc) * 100}%` }} />
                          <span className="h-full w-[2px] bg-paper" />
                          <span className="h-full bg-ink-2" style={{ width: `${(b.reuse / maxBtc) * 100}%` }} />
                        </>
                      ) : (
                        <span className={`h-full bg-ink-3 ${b.lowerBound ? "opacity-40" : "opacity-60"}`} style={{ width: `${((b.btc ?? (b.pct / 100) * 20.12e6) / maxBtc) * 100}%` }} />
                      )}
                    </div>
                    <p className="mt-1 text-[12.5px] text-ink-3">{b.method}</p>
                  </li>
                ))}
              </ul>
              <div className="data mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
                <span className="inline-flex items-center gap-2"><span className="inline-block h-3 w-4 rounded-[2px] bg-warn" />By address type: needs a protocol change</span>
                <span className="inline-flex items-center gap-2"><span className="inline-block h-3 w-4 rounded-[2px] bg-ink-2" />By address reuse: owners can fix by moving coins</span>
                <span className="inline-flex items-center gap-2"><span className="inline-block h-3 w-4 rounded-[2px] bg-ink-3 opacity-60" />Split not given</span>
              </div>
            </div>
            <div className="space-y-8">
              <div>
                <p className="data text-[13px] text-ink-2">Latest Bitcoin count, at today&rsquo;s price</p>
                <p className="mt-1 text-[34px] leading-none font-medium tracking-[-0.02em]">{btcPrice ? fmtUsd(risq.btc! * btcPrice) : "TBD"}</p>
                <p className="data mt-2 text-[14px] text-ink-2">{fmtNum(risq.btc!)} BTC × ${fmtNum(Math.round(btcPrice ?? 0))}<Cite ids={["risq-btc", "coingecko"]} /></p>
              </div>
              <div>
                <p className="data text-[13px] text-ink-2">Ethereum</p>
                <p className="mt-1 text-[17px]">
                  {(exposure.eth.eth / 1e6).toFixed(2)}M ETH ({exposure.eth.pct}%) sits in accounts that have shown their key
                  {ethPrice ? `, about ${fmtUsd(exposure.eth.eth * ethPrice)} today` : ""}.<Cite ids={["risq-eth", "coingecko"]} />
                </p>
              </div>
              <div>
                <p className="data text-[13px] text-ink-2">Solana</p>
                <p className="mt-1 text-[17px]">Every address is the public key itself, so every account is exposed until users register a post-quantum key.<Cite ids={["anza-pq"]} /></p>
              </div>
              <div>
                <p className="data text-[13px] text-ink-2">Largest exposed Bitcoin addresses</p>
                <ul className="data mt-2 space-y-1 text-[14px]">
                  {exposure.topBtc.map((t) => (
                    <li key={t.label} className="flex justify-between gap-3 border-b border-rule py-1"><span>{t.label}</span><span>{fmtNum(Math.round(t.btc))} BTC</span></li>
                  ))}
                </ul>
                <p className="data mt-1 text-[12.5px] text-ink-3">Project Eleven labels<Cite ids={["risq-btc"]} /></p>
              </div>
            </div>
          </div>
          <ul className="mt-10 grid gap-6 border-t border-rule pt-8 md:grid-cols-3">
            {exposure.facts.map((f, i) => (<li key={i} className="text-[16px]">{f.text}<Cite ids={f.sources} /></li>))}
          </ul>
        </Section>

        <Section id="custody" title="Exchanges, custodians and wallets"
          lede={<>Most coins are held through an exchange, a custodian or a wallet, and none of them can sign post-quantum transactions until the chain accepts them. What they can do now: keep public keys hidden, test post-quantum signing, and ship devices that can take new algorithms by update.</>}>
          <ul className="border-t border-ink-3">
            {holders.slice().sort((x, y) => (y.stage ?? 0) - (x.stage ?? 0) || x.name.localeCompare(y.name)).map((e) => (
              <li key={e.slug} className="grid gap-x-6 gap-y-1 border-b border-rule py-4 md:grid-cols-[200px_190px_1fr]">
                <div>
                  <Link href={`/e/${e.slug}`} className="text-[18px] leading-tight font-semibold no-underline hover:underline">{e.name}</Link>
                  <span className="data ml-2 text-[13px] text-ink-3">{e.category}</span>
                </div>
                <div><StageChip stage={e.stage} long /></div>
                <p className="measure text-[16px] leading-snug">{e.stageNote}<Cite ids={e.sources} /></p>
              </li>
            ))}
          </ul>
          <p className="data mt-3 text-[13px] text-ink-3">For exchanges, custodians and wallets, stage 4 means post-quantum signing tested or built into products, and stage 5 would mean customer assets protected by post-quantum signatures today. None are there yet.</p>
        </Section>

        <Section id="cost" title="What a post-quantum signature costs in bytes"
          lede={<>Post-quantum signatures are 10 to more than 250 times larger than today&rsquo;s, which is the main cost of migrating: more block space, higher fees, slower verification.</>}>
          <div className="data overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[14px]">
              <thead className="border-b border-ink-3 text-[13px] text-ink-2">
                <tr>
                  <th className="py-2 pr-4 text-left font-medium">Scheme</th>
                  <th className="py-2 pr-4 text-left font-medium">Family</th>
                  <th className="w-[45%] py-2 pr-4 text-left font-medium">Signature size</th>
                  <th className="py-2 pr-4 text-right font-medium">vs Schnorr</th>
                  <th className="py-2 text-left font-medium">Chosen by</th>
                </tr>
              </thead>
              <tbody>
                {signatures.map((s) => (
                  <tr key={s.scheme} className="border-b border-rule">
                    <td className="py-2 pr-4 font-semibold whitespace-nowrap">{s.scheme}<Cite ids={s.sources} /></td>
                    <td className="py-2 pr-4 text-ink-2">{s.family}</td>
                    <td className="py-2 pr-4">
                      <div className="flex items-center gap-3">
                        <span className="block h-3 rounded-r-[3px]" style={{ width: `${Math.max((s.sig / maxSig) * 100, 0.6)}%`, background: s.pq ? "var(--ink)" : "var(--ink-3)" }} />
                        <span className="whitespace-nowrap">{fmtNum(s.sig)} B</span>
                      </div>
                    </td>
                    <td className="py-2 pr-4 text-right">{s.pq ? `${Math.round(s.sig / schnorr)}×` : "1×"}</td>
                    <td className="py-2 text-ink-2">
                      {s.usedBy.length ? s.usedBy.map((u, i) => (<span key={u}>{i > 0 && ", "}<Link href={`/e/${u}`} className="no-underline hover:underline">{entityBySlug[u]?.name ?? u}</Link></span>)) : "None tracked"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="voices" title="Who’s saying what"
          lede={<>Paraphrased; each links to the original.</>}>
          <div className="grid gap-px overflow-hidden rounded-[4px] border border-rule bg-rule md:grid-cols-5">
            {[1, 2, 3, 4, 5].map((s) => (
              <div key={s} className="bg-paper p-4">
                <h3 className="data flex items-center gap-2 text-[14px] font-semibold">
                  <span className="relative block h-1.5 w-12 shrink-0 rounded-full bg-panel">
                    <span className="absolute top-1/2 block h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-ink" style={{ left: `calc(${(s - 1) * 25}% - 5px)` }} />
                  </span>
                  {STANCE[s]}
                </h3>
                <ul className="mt-4 space-y-5">
                  {voices.filter((v) => v.stance === s).map((v) => (
                    <li key={v.person}>
                      <div className="text-[16px] leading-tight font-semibold">{v.person}</div>
                      <div className="data text-[13px] text-ink-2">{v.affiliation}, {fmtDate(v.date).replace(", 2026", "")}</div>
                      <p className="mt-1.5 text-[15px] leading-snug">{v.view}<Cite ids={v.sources} /></p>
                      {v.disclosure && <p className="data mt-1 text-[12.5px] text-ink-3">Disclosure: {v.disclosure}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section id="market" title="How the market took it"
          lede={<>Bitcoin, last 60 days. Marks show timing only.</>}>
          <MarketChart series={market.btcSeries} marks={[
            { date: "2026-11-30", label: "Lattice papers" },
            { date: "2026-12-02", label: "NSA advisory" },
            { date: "2026-12-03", label: "Code Red, dev letter" },
            { date: "2026-12-08", label: "EF war mode" },
          ]} />
          <p className="data mt-2 text-[13px] text-ink-3">Daily close, CoinGecko<Cite ids={["coingecko"]} /></p>
        </Section>

        <Section id="grid" title="All entities">
          <EntityTable rows={rows} categories={categories} />
        </Section>
      </main>
      <Footer />
    </>
  );
}
