import type { Metadata } from "next";
import { Masthead, Footer } from "@/components/Chrome";
import { StageChip } from "@/components/bits";
import { type Stage } from "@/lib/data";

export const metadata: Metadata = { title: "Method", description: "How readiness stages, value at stake and verification work on the Q-Day Map." };

const DEF: Record<Stage, string> = {
  1: "No public post-quantum plan found.",
  2: "Public research, a working group or a stated intent, but no specification.",
  3: "A written specification: a BIP, EIP, SIMD, ZIP, BEP or a published design with dates.",
  4: "Code running on a devnet, testnet or test cluster, or shipped in software that chains must still turn on.",
  5: "A post-quantum signature option users or apps can use on mainnet today. Not necessarily the default, and not necessarily covering consensus.",
};

export default function Method() {
  return (
    <>
      <Masthead />
      <main className="mx-auto max-w-[1240px] px-5 pb-16 md:px-8">
        <div className="measure">
          <h1 className="pt-10 text-[44px] leading-tight font-medium tracking-[-0.02em]">Method</h1>
          <h2 className="mt-10 text-[24px] font-medium">Readiness stages</h2>
          <p className="mt-2 text-ink-2">Each entity gets the furthest stage reached by any protocol-level post-quantum signature work for user assets. The note beside each stage says what is and isn&rsquo;t covered.</p>
          <dl className="mt-4">
            {([1, 2, 3, 4, 5] as Stage[]).map((s) => (
              <div key={s} className="grid gap-2 border-b border-rule py-3 md:grid-cols-[220px_1fr]">
                <dt><StageChip stage={s} long /></dt>
                <dd className="text-[16px]">{DEF[s]}</dd>
              </div>
            ))}
            <div className="grid gap-2 border-b border-rule py-3 md:grid-cols-[220px_1fr]">
              <dt><StageChip stage={null} /></dt>
              <dd className="text-[16px]">Not researched yet. Shown so large holdings with an unknown status stay visible.</dd>
            </div>
          </dl>
          <h2 className="mt-10 text-[24px] font-medium">Value at stake</h2>
          <p className="mt-2">The market value of the chain&rsquo;s native asset, or a stablecoin&rsquo;s supply, from CoinGecko at the time shown. It is a rough proxy: it leaves out other tokens on the chain and the value in bridges. Exposed-coin counts for Bitcoin and Ethereum are shown separately.</p>
          <h2 className="mt-10 text-[24px] font-medium">Sources and checks</h2>
          <p className="mt-2">Every value links to a source. Primary sources (official blogs, specs, papers, government releases) are preferred; news and X posts are labeled. Where sources disagree, both are shown. A script re-loads each source and confirms the key phrase is still there; the date of the last successful check is shown per entity. Anything without a source shows as TBD.</p>
          <h2 className="mt-10 text-[24px] font-medium">History</h2>
          <p className="mt-2">Every market value fetch is appended with its date and query, so trends build up over time. A weekly run refreshes values and writes a short summary of what moved.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
